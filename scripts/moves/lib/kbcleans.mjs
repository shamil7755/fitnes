// Гири и гантели от пола до груди и над голову: взятия, толчки, рывки. Тело и руки идут каналами через узлы по времени,
// центр тяжести вместе со снарядами — над серединой стоп. Рукоять задана от плеча, поворот кисти — вокруг предплечья.
// Шар висит под рукоятью, пока рука не пройдёт под неё, а потом лежит на тыльной стороне предплечья и сквозь руку не проходит.
import * as THREE from 'three';
import { mixFingers, onSphere } from './balls.mjs';
import { KNURL } from './elbow.mjs';
import { gripFor } from './grip.mjs';
import { openHand } from './hands.mjs';
import { legLength } from './jumps-air.mjs';
import { minimize, root } from './solve.mjs';
import { onChest, stance } from './squat-body.mjs';
import { fast, shifted, toBall } from './swings.mjs';
import { Doll, V, along, at, cm, deg, elbowTo, flip, lerp, rad, ride, round, s5 } from './dbpress-rig.mjs';

/** Гиря: радиус шара, его середина и дно под рукоятью, половина ширины дужки, м — как KETTLEBELLS в src/body/gear/squats2.ts. */
export const KETTLE = { 8: { ball: 0.078, drop: 0.144, low: 0.214, half: 0.056 }, 12: { ball: 0.088, drop: 0.156, low: 0.236, half: 0.06 }, 16: { ball: 0.096, drop: 0.166, low: 0.253, half: 0.063 }, 20: { ball: 0.104, drop: 0.175, low: 0.27, half: 0.064 }, 24: { ball: 0.111, drop: 0.182, low: 0.284, half: 0.065 } };
/** Гиря с широкой дужкой под обе ладони — как SWINGBELLS в src/body/gear/swings.ts; гантель: половина размера головы (столько от пола до рукояти) и её длина, рукоять между головами. */
const WIDE = { 12: { ball: 0.09, drop: 0.162, low: 0.243, half: 0.09 }, 16: { ball: 0.099, drop: 0.172, low: 0.261, half: 0.09 } }, HEX = { 8: [0.05, 0.062], 10: [0.054, 0.068], 12: [0.058, 0.074], 16: [0.065, 0.082], 20: [0.071, 0.09], 24: [0.076, 0.097] }, ROD = 0.128;
const DOWN = V(0, -1, 0), UP = V(0, 1, 0), clone = (v) => v.clone(), p3 = (v) => v.toArray().map(cm).join(' '), copy = (a) => ({ ...a, quat: a.quat.clone(), fixed: a.fixed?.clone() });
/** Для правой руки — как есть, для левой — отражение. */
const own = (s) => (s === 'r' ? clone : flip);

/**
 * Каналы тела: сгиб колен (у более прямой ноги), наклон, пятки, изгибы спины и шеи, на сколько центр тяжести впереди середины стоп, таз вбок сверх равновесия, стопы над полом (подскок), м.
 * Каждая стопа ещё отдельно, от места в стойке: rx, rz, ry — наружу, вперёд и вверх, м; rh — пятка выше второй, rw — носок наружу, °; у левой — lx, lz, ly, lh, lw (ножницы, шаг).
 */
const BODY = ['knee', 'lean', 'heel', 'flex', 'side', 'turn', 'nod', 'tilt', 'face', 'over', 'sway', 'air', ...['r', 'l'].flatMap((s) => ['x', 'y', 'z', 'h', 'w'].map((n) => s + n))];
/**
 * Каналы рабочей руки, всё как для правой: x, y, z — рукоять от плечевого сустава (x — к середине), roll — поворот кисти вокруг предплечья (0 — хват сверху, 90 — большой палец
 * вперёд или к плечу, 180 — ладонь вверх), flat — рукоять лежит ровно, как на полу (0…1), px, py, pz — куда смотрит локоть, wrist — наклон кисти, slant — рукоять в ладони наискось, °,
 * open — пальцы приоткрыты (0…1), tug — шар тянет вдоль руки, а не вниз (0…1), pr, up — лопатка вперёд и вверх, stand — гиря зажата и стоит дном вверх (0…1, только с firm),
 * palm — вместо рукояти на раскрытой ладони лежит шар (0…1): тогда x, y, z — середина шара, nx, ny, nz — куда смотрит ладонь, ax, ay, az — от большого пальца к мизинцу;
 * rope — рука натянута, как верёвка (0…1): x, y, z задают только направление от плеча, а длина — вся прямая рука;
 * lead — шар летит по инерции, а не висит (0…1): тогда его угол вокруг рукояти — ang, ° (0 — дальше по руке, 90 — у тыльной стороны кисти, дальше — к предплечью).
 */
const HAND = ['x', 'y', 'z', 'roll', 'flat', 'px', 'py', 'pz', 'wrist', 'slant', 'open', 'tug', 'pr', 'up', 'stand', 'palm', 'nx', 'ny', 'nz', 'ax', 'ay', 'az', 'rope', 'lead', 'ang'];
/** Каналы свободной руки (для левой, в мире): куда смотрит плечо, куда сгибается предплечье, сгиб локтя, разворот, лопатка. */
const FREE = ['ux', 'uy', 'uz', 'mx', 'my', 'mz', 'bend', 'twist', 'pr', 'up'];

/** Направление рукояти от большого пальца к мизинцу (для правой руки): f — куда идёт предплечье, roll — см. HAND, lay — на сколько ° её конец у мизинца ближе к локтю. */
export function axisOn(f, roll, lay = 0) {
  const e0 = V(-1, 0, 0).addScaledVector(f, f.x).normalize(), e1 = f.clone().cross(e0);
  return e0.multiplyScalar(Math.cos(rad(roll))).addScaledVector(e1, Math.sin(rad(roll))).multiplyScalar(Math.cos(rad(lay))).addScaledVector(f, -Math.sin(rad(lay)));
}

/**
 * hands: 'r' — работает правая, левая свободна; 'm' — обе одинаково (левая — отражение); 'rl' — каждая по-своему; 'one' — обе ладони на одной гире. gear: kettlebell, swingbell (широкая дужка) или dumbbells.
 * keys — узлы: { t, name, stop, числа BODY, r: { числа HAND }, l: { числа HAND или FREE } }; не названное берётся из прошлого узла (as — из узла с этим именем); рука, о которой ничего не сказано, остаётся прямой или на полу, как была. У руки ещё можно указать
 *   (свободная рука между узлами, где о ней сказано, идёт плавно и стоит только на остановках);
 *   floor: [x, z] — гиря стоит на полу (x — от середины к своей стороне, z — от середины стоп): колени сгибаются так, чтобы прямая рука достала до рукояти;
 *   long: доля — рука прямая: y находится сам по x и z; level: y рукояти от пола, м (снаряд летит сам, а тело уходит под него); speed: [x, y, z] — скорость рукояти от плеча в этом узле, м/с (null — как получится).
 * phases — отрезки повтора, first — с какого момента цикл начинается; firm — ручка зажата намертво, шар вокруг кисти не ходит.
 * air — [[отпустили, поймали], …]: гиря летит сама по параболе и переворачивается; между двумя полётами она лежит шаром на ладони, rest — как она там повёрнута: { ball: куда от рукояти шар, axis: вдоль рукояти }.
 * calm — [[с, по, сколько], …]: в этих отрезках корпус и углы рабочей руки сглаживаются по времени (сколько — ширина, с, обычно 0.03; к краям сходит на нет): быстрый переворот
 *   или подсед идёт без рывка за один кадр. Снаряд в руке идёт за кистью.
 * Возвращает то же, что cycle.
 */
export function bells(fig, log, { kg = 16, gear = 'kettlebell', hands = 'r', feet, keys, phases, first = 0, levels, slants = [8, 27], firm = false, press = 0.0015, mass = 72, note = 3, air = null, rest = null, calm = [] }) {
  const bar = gear === 'dumbbells', { ball, drop, low, half } = bar ? { ball: HEX[kg][0], drop: 0, low: HEX[kg][0] } : (gear === 'swingbell' ? WIDE : KETTLE)[kg], grips = slants.map((slant) => gripFor(fig, 0.0165, slant, log)), b = new Doll(fig, { ...grips[0], slant: slants[0] });
  const work = hands === 'rl' ? ['r', 'l'] : ['r'], pair = hands === 'm' || hands === 'one', loose = hands === 'r', single = loose || hands === 'one';
  const share = (hands === 'one' ? kg / 2 : kg) / mass, total = keys.at(-1).t, mid = b.arch(feet), J = (n) => b.joint(n), soft = openHand(fig, { spread: 0, curl: [22, 26, 14] }).fingers, bowl = air ? onSphere(fig, ball, {}, log) : null;
  b.trunk({ spine: [0, 0, 0], neck: [0, 0, 0] }); b.hipsAt(V(0, 0.87, 0));
  const ref = { r: onChest(b, J('upper_arm_r')), l: onChest(b, J('upper_arm_l')) };
  b.setArms({ elbow: 5, supination: -80 });
  const LONG = b.hand('r').hold.distanceTo(b.hand('r').shoulder);

  // ---------- каналы ----------
  const names = { r: HAND, l: loose ? FREE : HAND };
  let last = Object.fromEntries(['r', 'l'].map((s) => [s, Object.fromEntries(names[s].map((n) => [n, 0]))]));
  const full = [];
  for (const k of keys) {
    const from = k.as ? full.find((v) => v.name === k.as) : last, hand = (s) => ({ ...from[s], speed: undefined, ...(k.as || !k[s] ? {} : { floor: undefined, long: undefined, level: undefined }), ...k[s] });
    full.push((last = { ...from, stop: false, ...k, name: k.name ?? k.as, r: hand('r'), l: hand('l'), told: !!(k.l || k.as || k.stop) }));
  }
  const blend = full.some((v) => ['rz', 'ry', 'lz', 'ly'].some((n) => v[n])) ? 0.005 : 0; // стопы ходят порознь: роль прямой ноги переходит от одной к другой плавно
  const pack = (v) => [...BODY.map((n) => v[n] ?? 0), ...['r', 'l'].flatMap((s) => names[s].map((n) => v[s][n] ?? 0))];
  /** Скорость рукояти в узле: speed — [x, y, z], м/с (null — как получится); у остальных каналов крутизна подбирается сама. */
  const slopes = (v) => [...BODY.map(() => undefined), ...['r', 'l'].flatMap((s) => names[s].map((n) => { const i = ['x', 'y', 'z'].indexOf(n); return v[s].speed?.[i] ?? undefined; }))];
  const open = (x) => { let i = 0; const v = Object.fromEntries(BODY.map((n) => [n, x[i++]])); for (const s of ['r', 'l']) v[s] = Object.fromEntries(names[s].map((n) => [n, x[i++]])); return v; };

  // ---------- корпус и ноги ----------
  let z = mid - 0.05, sway = 0;
  const spot = (s, c) => ref[s]().add(own(s)(V(c.x, c.y, c.z)));
  const loads = (v) => (pair ? ['r', 'l'] : work).map((s) => [share, spot(s, pair ? v.r : v[s]).add(V(0, -0.8 * drop, 0))]);
  const girdle = (v) => { for (const s of ['r', 'l']) { const c = pair ? v.r : v[s]; Object.assign(b.arm[s], { protraction: c.pr ?? 0, elevation: c.up ?? 0 }); } };
  /** Стопа в этот момент: место в стойке и то, на сколько она от него ушла. */
  const sole = (s, v) => { const g = feet[s], w = v[s + 'w'] ?? 0, n = (k) => v[s + k] ?? 0; return { ...g, x: g.x + n('x'), z: g.z + n('z'), yaw: g.yaw + w, heel: (v.heel ?? 0) + n('h'), y: (v.air ?? 0) + n('y'), pole: w ? g.pole.clone().applyAxisAngle(UP, rad(s === 'r' ? -w : w)) : g.pole }; };
  const body = (v, turns = 2) => {
    b.q = null; b.pitch = v.lean; girdle(v);
    b.trunk({ spine: [v.flex, v.side, v.turn], neck: [v.nod, v.tilt, v.face] });
    const f = { ...feet, r: sole('r', v), l: sole('l', v) }, d = legLength(b, v.knee), mid = (b.arch(f.r) + b.arch(f.l)) / 2;
    let legs;
    const set = (q) => {
      b.hipsAt(V(sway + v.sway, b.hips().y, q));
      for (let i = 0; i < 2; i++) {
        legs = b.steps(f);
        const y = ['r', 'l'].map((s) => { const h = J('thigh_' + s), a = J('foot_' + s); return a.y + Math.sqrt(Math.max(1e-6, d * d - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y; });
        b.shift.y += blend ? -blend * Math.log(Math.exp(-y[0] / blend) + Math.exp(-y[1] / blend)) : Math.min(...y); // колено v.knee — у более прямой ноги
      }
      legs = b.steps(f);
    };
    for (let i = 0; i < turns; i++) {
      z = root((q) => { set(q); return b.com(loads(v)).z - mid - v.over; }, z, z + 0.004, 1e-6);
      if (!pair) sway = 0.35 * (sway - b.com(loads(v)).x); // таз чуть уходит от гири
      set(z);
    }
    return legs;
  };

  // ---------- рука с рукоятью ----------
  const FINGERS = /^(index|middle|ring|little)/;
  /** Хват между «тянет» и «на груди»; open — пальцы приоткрыты. */
  const grasp = (s, c) => {
    const k = (c.slant - slants[0]) / (slants[1] - slants[0]), [A, B] = grips.map((g) => g.grip), o = 1 - 0.32 * c.open, grip = {};
    for (const n of Object.keys(A)) grip[n] = Object.fromEntries(Object.keys(A[n]).map((a) => [a, lerp(A[n][a], B[n][a], k) * (a === 'flexion' && FINGERS.test(n) ? o : 1)]));
    const o1 = grips[0].offset, w = c.palm; // раскрывается ладонь быстрее, чем уходит с рукояти
    b.grasp(w > 1e-4 ? { grip: mixFingers(grip, bowl.grip, s5(Math.min(1, w * 2.2))), offset: o1.map((v, i) => lerp(v, bowl.offset[i], w)), slant: c.slant } : { grip, offset: o1, slant: c.slant }, pair ? ['r', 'l'] : [s]);
  };
  const near = (x, top, w = 0.004) => top - w * Math.log(1 + Math.exp((top - x) / w)); // плавно не больше top
  const goal = (s, c) => { const S = J('upper_arm_' + s), p = spot(s, c), d = p.clone().sub(S), l = d.length(); return S.addScaledVector(d, (c.rope ? lerp(near(l, LONG), LONG * 0.995, c.rope) : near(l, LONG)) / l); };
  const reach = (s, c, o = {}) => {
    grasp(s, c);
    const k = own(s), p = goal(s, c), pole = k(V(c.px, c.py, c.pz)), level = (y) => V(-Math.cos(rad(c.roll)), 0, Math.sign(y) * Math.sin(rad(c.roll)));
    const axis = (h) => { const f = k(h.wrist.clone().sub(h.elbow)).normalize(), A = axisOn(f, c.roll, 19 - 0.95 * c.slant); return k(c.flat > 0 ? A.lerp(level(f.y), c.flat).normalize() : A); };
    const w = c.palm, N = k(V(c.nx, c.ny, c.nz)).normalize(), A = k(V(c.ax, c.ay, c.az)).normalize(), palm = (h) => [along(h.palm, N, 40 * w), along(h.dir, A, 20 * w)];
    const r = b.reach(s, (h) => [at(h.hold, p, 2500), along(h.dir, axis(h), 57 * (1 - w)), w > 1e-4 ? palm(h) : 0, elbowTo(h, pole, 70)], { iters: 40, wrist: c.wrist, lim: { hand: [-45 - 33 * w, 40] }, ...o });
    return { ...r, p };
  };
  /** Шар в осях кисти: угол от «дальше по руке» (0) к тыльной стороне (90) и к предплечью (180). */
  const skin = Object.fromEntries(['r', 'l'].map((s) => [s, b.patch('рука ' + s, new RegExp(`^(hand|forearm|radius|upper_arm)(_ease\\d)?_${s}$`))]));
  const lay = (s, c) => {
    const k = own(s), h = b.hand(s), x = k(h.dir).normalize(), D = k(h.palm).negate(); D.addScaledVector(x, -D.dot(x)).normalize();
    const F = D.clone().cross(x), H = k(h.hold), fore = k(h.wrist.clone().sub(h.elbow)).normalize(), dir = (a) => F.clone().multiplyScalar(Math.cos(rad(a))).addScaledVector(D, Math.sin(rad(a)));
    let a, stop = null;
    if (firm) { const g = fore.clone().lerp(UP, c.stand).normalize(); a = deg(Math.atan2(g.dot(D), g.dot(F))); }
    else {
      const g = DOWN.clone().lerp(fore, c.tug).normalize();
      a = deg(Math.atan2(g.dot(D), g.dot(F))); if (a < -100) a += 360;
      const P = b.surface(skin[s], h.world), m = s === 'r' ? 1 : -1, q = V(0, 0, 0);
      const gap = (t) => { q.copy(H).addScaledVector(dir(t), drop); let e = Infinity; for (let i = 0; i < P.length; i += 3) e = Math.min(e, (P[i] * m - q.x) ** 2 + (P[i + 1] - q.y) ** 2 + (P[i + 2] - q.z) ** 2); return Math.sqrt(e) - ball + press; };
      let lo = 70;
      while (lo < 170 && gap(lo + 5) > 0) lo += 5;
      let hi = lo + 5;
      for (let i = 0; i < 10; i++) { const t = (lo + hi) / 2; if (gap(t) > 0) lo = t; else hi = t; }
      stop = lo; a = near(c.lead ? lerp(a, c.ang, c.lead) : a, stop, 5);
    }
    const d = k(dir(a)), hold = h.hold.clone();
    if (hands === 'one') { hold.x = 0; d.setX(0).normalize(); }
    return { a, stop, ...bellAt(hold.addScaledVector(d, drop), turned(hands === 'one' ? V(-1, 0, 0) : h.dir, d)) };
  };
  /** Поворот гири: axis — вдоль рукояти, d — от неё к шару. */
  const turned = (axis, d) => { const y = d.clone().negate().normalize(), x = axis.clone().addScaledVector(y, -axis.dot(y)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); };
  /** Гиря с серединой шара c и поворотом q: всё, что нужно кадру. */
  const bellAt = (c, q) => { const hold = c.clone().add(V(0, drop, 0).applyQuaternion(q)); return { centre: c, q, hold, track: [...hold.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))] }; };
  const relax = (v) => { const c = v.l; b.aim('l', { u: V(c.ux, c.uy, c.uz), m: V(c.mx, c.my, c.mz), bend: c.bend, twist: c.twist }); Object.assign(b.arm.l, { hand: 0, deviation: 0, fixed: undefined }); };
  const place = (v, o = {}, rounds = 2) => {
    let legs; const got = {};
    for (let i = 0; i < rounds; i++) {
      legs = body(v, i ? 1 : 2);
      for (const s of work) got[s] = reach(s, v[s], o);
      if (pair) b.mirror('r', ['arm']);
      if (loose) relax(v);
    }
    return { legs, got };
  };

  // ---------- узлы: где прямая рука и на сколько согнуты колени у пола ----------
  const settle = () => {
    for (const v of full) {
      for (const s of work) {
        const c = v[s];
        if (c.floor) {
          const [x, dz] = c.floor, C = V(s === 'r' ? -x : x, low, mid + dz);
          const reach1 = (k) => { v.knee = k; for (let i = 0; i < 3; i++) { body(v, 1); const q = own(s)(C.clone().sub(ref[s]())); Object.assign(c, { x: q.x, y: q.y, z: q.z }); } return C.distanceTo(J('upper_arm_' + s)) - LONG * 0.985; };
          reach1(root(reach1, v.knee, v.knee + 3, 1e-5, 16));
        } else if (c.long) for (let i = 0; i < 3; i++) {
          body(v, 1);
          const S = own(s)(J('upper_arm_' + s)), R = own(s)(ref[s]()), dx = R.x + c.x - S.x, dz = R.z + c.z - S.z;
          c.y = S.y - R.y - Math.sqrt(Math.max(0.01, (LONG * c.long) ** 2 - dx * dx - dz * dz));
        } else if (c.level) { body(v); c.y = c.level - ref[s]().y; }
      }
    }
    const way = (keys, cut) => ride(keys.map((v) => [v.t, cut(pack(v)), ...(v.stop ? [cut(pack(v)).map(() => 0)] : v.r.speed || v.l.speed ? [cut(slopes(v))] : [])])), n = BODY.length + HAND.length;
    if (!loose) return way(full, (a) => a);
    const main = way(full, (a) => a.slice(0, n)), free = way(full.filter((v) => v.told), (a) => a.slice(n)); // свободная рука идёт от узла, где о ней сказано, к следующему такому же
    return (t) => [...main(t), ...free(t)];
  };
  if (loose) b.fingers.l = soft;
  let go = settle();
  // начало: рука ставится к рукояти с разными разворотами предплечья, остаётся лучший
  body(full[0]);
  for (const s of work) {
    let best = null;
    for (const twist of [-100, -60, -20, 20, 60, 100]) {
      const c = full[0][s], p = goal(s, c);
      b.aimAt(s, p.clone().add(V(0, c.y > -0.1 ? -0.075 : 0.075, 0)), own(s)(V(c.px, c.py, c.pz)), twist);
      const e = reach(s, c, { iters: 250 });
      if (!best || e.error < best.e) best = { e: e.error, a: copy(b.arm[s]) };
    }
    b.arm[s] = best.a;
    log(`рука ${s} в начале: ошибка ${best.e.toFixed(1)}, ${b.text(s)}; прямая рука до рукояти ${cm(LONG)} см`);
  }
  for (let i = 0; i < 3; i++) place(full[0]);
  go = settle(); // теперь руки держат гири, и центр тяжести считается вместе с ними

  // ---------- быстрые места: сглаживание по времени ----------
  const calmAt = (t) => calm.findIndex(([p, q]) => t > p && t < q);
  /** f(t) — список чисел: среднее вокруг t; у краёв отрезка ширина уменьшается до нуля, и числа из-за краёв не подмешиваются. */
  const soften = (f, t, [p, q, w = 0.03]) => {
    const d = Math.min(w, (t - p) / 2, (q - t) / 2) / 2; let sum = 0, out = null;
    for (let k = -4; k <= 4; k++) { const g = Math.exp(-k * k / 8), v = f(t + k * d); sum += g; out = v.map((x, i) => (out ? out[i] : 0) + g * x); }
    return out.map((x) => x / sum);
  };
  const plan = (t) => { const i = calmAt(t), v = go(t); return i < 0 ? v : [...soften(go, t, calm[i]).slice(0, BODY.length), ...v.slice(BODY.length)]; };
  const BENDS = ['elbow', 'supination', 'hand', 'deviation'], angles = (s) => { const a = b.arm[s]; return [...a.quat.toArray(), ...BENDS.map((n) => a[n])]; };

  let now = 0;
  /** Привести тело к моменту s маленькими шагами: так рука не перескакивает на другое решение. */
  const to = (s) => {
    let way = (s - now + total) % total;
    if (way < total - 0.1) while (way > 0.05) { way -= 1 / 30; place(open(plan((s - way + total) % total))); }
    now = s;
    const v = open(plan(s));
    return { v, ...place(v) };
  };
  const paths = calm.map(([p, q]) => { // углы рук в отрезке, по 100 раз в секунду
    const n = Math.ceil((q - p) * 100), h = (q - p) / n, rows = Object.fromEntries(work.map((s) => [s, []]));
    for (let i = 0; i <= n; i++) {
      to(p + i * h);
      for (const s of work) { const a = angles(s), w = rows[s].at(-1); if (w && a[0] * w[0] + a[1] * w[1] + a[2] * w[2] + a[3] * w[3] < 0) for (let j = 0; j < 4; j++) a[j] = -a[j]; rows[s].push(a); }
    }
    return (s) => (t) => { const x = Math.max(0, Math.min(n - 1e-9, (t - p) / h)), i = Math.floor(x); return rows[s][i].map((v, j) => lerp(v, rows[s][i + 1][j], x - i)); };
  });
  /** Углы рабочих рук в момент t — сглаженные, если он внутри спокойного отрезка. */
  const settleArms = (t) => {
    const i = calmAt(t);
    if (i < 0) return false;
    for (const s of work) {
      const f = paths[i](s), raw = f(t), even = soften(f, t, calm[i]), a = angles(s), m = a[0] * raw[0] + a[1] * raw[1] + a[2] * raw[2] + a[3] * raw[3] < 0 ? -1 : 1, x = a.map((v, j) => v + (j < 4 ? m : 1) * (even[j] - raw[j]));
      b.arm[s] = { ...b.arm[s], quat: new THREE.Quaternion(...x.slice(0, 4)).normalize(), ...Object.fromEntries(BENDS.map((n, j) => [n, x[4 + j]])) };
    }
    if (pair) b.mirror('r', ['arm']);
    return true;
  };

  // ---------- полёт: гиря летит сама, руки её догоняют ----------
  const lie = rest && turned(V(...rest.axis), V(...rest.ball)), arcs = [];
  const laid = () => { const c = b.hand('r').hold.clone(); if (hands === 'one') c.x = 0; return { a: 0, stop: null, ...bellAt(c, lie) }; };
  const inAir = (t) => (air ?? []).findIndex(([p, q]) => t > p + 1e-6 && t < q - 1e-6), onPalm = (t) => !!air && t > air[0][0] + 1e-6 && t < air[1][1] - 1e-6;
  const bell = (h, c, t) => {
    const i = inAir(t);
    if (i < 0) return onPalm(t) ? laid() : lay(h, c);
    const [p, q] = air[i], T = q - p, x = (t - p) / T, { from, to } = arcs[i];
    return { a: 0, stop: null, ...bellAt(from.centre.clone().lerp(to.centre, x).add(V(0, 4.905 * T * T * x * (1 - x), 0)), from.q.clone().slerp(to.q, lerp(x, s5(x), 0.3))) };
  };
  if (air) {
    const [[a0, a1], [b0, b1]] = air, held = (t) => { const { v } = to(t); settleArms(t); return lay('r', v.r); }, still = (t) => { to(t); settleArms(t); return laid(); }, ends = [], speeds = [];
    for (const [when, how, side] of [[a0, held, -1], [a1, still, 1], [b0, still, -1], [b1, held, 1]]) { // side — с какой стороны от этого момента гиря в руке
      const by = how(when + side * 0.02), end = how(when);
      ends.push(end); speeds.push(end.centre.clone().sub(by.centre).multiplyScalar(-side * 50));
    }
    for (const i of [0, 1]) {
      const [p, q] = air[i], T = q - p, from = ends[2 * i], to = ends[2 * i + 1], [v, w] = speeds.slice(2 * i), way = to.centre.clone().sub(from.centre).divideScalar(T), say = (u) => u.toArray().map((n) => n.toFixed(2)).join(' ');
      arcs.push({ from, to });
      log(`полёт ${p}–${q} с: шар ${p3(from.centre)} → ${p3(to.centre)}, поворот ${deg(from.q.angleTo(to.q)).toFixed(0)}°; скорость в начале ${say(way.clone().add(V(0, 4.905 * T, 0)))} (рука вела ${say(v)}), в конце ${say(way.clone().add(V(0, -4.905 * T, 0)))} (рука дальше ведёт ${say(w)})`);
    }
  }

  /** Гантель у пола стоит на грани (они через 60°), а из шести таких поворотов выбран тот, где на картинке списка надпись не вверх ногами. */
  const badge = (frames) => {
    const at0 = b.upright('r', frames[0].world), i = Math.round((total - first) * 30) % frames.length;
    if (!full[0].r.floor) return at0;
    const low = b.upright('r', frames[i].world), side = Math.PI / 3;
    return round(low + Math.round((at0 - low) / side) * side);
  };

  // ---------- кадры ----------
  const rhythm = shifted({ total, phases, u: () => 0 }, first), was = {}, rows = [], seen = [], missed = [];
  const res = fast(b, log, {
    rhythm, levels, grips: bar ? (work.length > 1 ? 'rl' : 'r') : '',
    gear: (frames) => (bar ? [{ kind: 'dumbbells', kg, r: KNURL, spin: badge(frames), ...(loose ? { only: 'r' } : {}) }] : single ? [{ kind: gear, kg }] : [{ kind: 'floorbells', kg, tracks: ['bellR', 'bellL'] }]),
    pose: (_, t) => {
      const s = (t + first) % total, { v, legs, got } = to(s), calmly = settleArms(s), tracks = {}, at2 = {}, info = [], flies = inAir(s) >= 0;
      for (const h of pair && !single ? ['r', 'l'] : work) {
        const c = pair ? v.r : v[h];
        if (got[h] && !flies && !calmly) { at2[h] = got[h].p; missed.push([b.hand(h).hold.distanceTo(got[h].p), s]); }
        if (bar) { const H = b.hand(h); info.push(...[-1, 1].map((e) => [h, { a: 0, stop: null, centre: H.hold.clone().addScaledVector(H.dir, (e * (ROD + HEX[kg][1])) / 2) }])); continue; }
        const l = bell(h, c, s), key = single ? 'bell' : h === 'r' ? 'bellR' : 'bellL', w = was[key], q = l.track;
        if (w && w[3] * q[3] + w[4] * q[4] + w[5] * q[5] + w[6] * q[6] < 0) for (let i = 3; i < 7; i++) q[i] = -q[i];
        was[key] = tracks[key] = q; info.push([h, l]);
      }
      seen.push({ s, balls: info.map(([, l]) => l.centre), holds: info.map(([h]) => b.hand(h).hold), bells: bar ? [] : info.map(([, l]) => l) });
      const past = seen.at(-2), speed = past ? seen.at(-1).holds.map((h, i) => (h.y - past.holds[i].y) * 30) : [];
      let fly = '';
      if (flies) { // кисть, пока гиря летит, не должна задевать ни шар, ни дужку
        const l = info[0][1], P = b.surface(skin.r), H = l.hold, X1 = V(1, 0, 0).applyQuaternion(l.q); let toH = Infinity; const q = V(0, 0, 0);
        for (let i = 0; i < P.length; i += 3) { q.set(P[i], P[i + 1], P[i + 2]).sub(H); toH = Math.min(toH, q.addScaledVector(X1, -Math.max(-0.075, Math.min(0.075, q.dot(X1)))).length()); }
        fly = `\n        летит: рука до шара ${(toBall(P, l.centre, ball) * 1000).toFixed(0)}, до рукояти ${((toH - 0.0165) * 1000).toFixed(0)} мм, рукоять ${p3(H)}`;
      }
      rows.push(`${s.toFixed(2)} к ${legs.map((l) => l.knee.toFixed(0)).join('/')}${legs.some((l) => l.miss > 0.5) ? ' НОГА НЕ ДОСТАЁТ' : ''} накл ${v.lean.toFixed(0)} плечо ${cm(J('upper_arm_r').y)}` + info.map(([h, l], i) => ((pair && h === 'l') || (bar && i % 2) ? '' : ` | ${h} рук ${p3(b.hand(h).hold)} (${speed[i]?.toFixed(1)} м/с) лок ${p3(b.hand(h).elbow)} шар ${l.a.toFixed(0)}/${l.stop?.toFixed(0) ?? '—'}° ${p3(l.centre)} сгиб ${b.arm[h].elbow.toFixed(0)} суп ${b.arm[h].supination.toFixed(0)} кисть ${b.arm[h].hand.toFixed(0)}/${b.arm[h].deviation.toFixed(0)} ош ${got[h]?.error.toFixed(1)}`)).join('') + fly);
      return { tracks, at: at2 };
    },
  });
  const n = res.frames.length, cut = seen.slice(-n), far = missed.slice(-n * work.length).sort((p, q) => q[0] - p[0])[0];
  log(`дальше всего ладонь от рукояти: ${(far[0] * 1000).toFixed(2)} мм на ${far[1].toFixed(2)} с`);
  for (const v of full) log(`узел ${v.t.toFixed(2)} ${v.name ?? ''}: колени ${v.knee.toFixed(0)}, наклон ${v.lean.toFixed(0)}, рукоять от плеча ${work.map((s) => p3(V(v[s].x, v[s].y, v[s].z))).join(' | ')}`);
  const lines = rows.slice(rows.length - n), tight = (r) => Number(r.match(/ош ([\d.]+)/)?.[1]) > 1.5; // каждый note-й кадр, весь полёт и все кадры, где кисть не дотянулась
  log('ход: ' + lines.filter((r, i) => i % note === 0 || r.includes('\n') || tight(r)).join('\n     '));
  // просветы: шар до ног, корпуса, головы, пола и второго шара; предплечье до корпуса
  const parts = { ноги: b.patch('ноги', /^(pelvis|thigh|shin|foot|toes)/), корпус: b.patch('корпус', /^(spine|clavicle|scapula)/), голова: b.patch('голова', /^(head|neck)/), ...(loose ? { 'левая рука': b.patch('левая', /^(upper_arm|forearm|radius|hand)(_ease\d)?_l$/) } : {}) };
  const foot = half * (gear === 'swingbell' ? ball * 0.66 / half : 0.86), neck = -drop + Math.sqrt(Math.max(0, ball * ball - foot * foot)), arch = [[-foot, neck], [-half, 0], [half, 0], [foot, neck]];
  /** От точек тела до дужки гири, м. */
  const toArch = (P, { hold, q }) => {
    const inv = q.clone().invert(), p = V(0, 0, 0); let m = Infinity;
    for (let i = 0; i < P.length; i += 3) {
      p.set(P[i], P[i + 1], P[i + 2]).sub(hold); if (p.lengthSq() > 0.06) continue;
      p.applyQuaternion(inv);
      for (let k = 0; k < 3; k++) { const [[ax, ay], [bx, by]] = [arch[k], arch[k + 1]], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(p.x - ax - t * dx, p.y - ay - t * dy, p.z)); }
    }
    return m - 0.0165;
  };
  const worst = {}, less = (k, g, s) => { const w = (worst[k] ??= [Infinity, 0, []]); if (g < w[0]) { w[0] = g; w[1] = s; } if (g < -0.001) w[2].push(s); };
  res.frames.forEach((f, i) => {
    const { s, balls, bells: held } = cut[i];
    for (const [k, part] of Object.entries(parts)) { const P = b.surface(part, f.world); for (const c of balls) less(k, toBall(P, c, ball), s); for (const l of held) less(`${k} до дужки`, toArch(P, l), s); }
    for (const c of balls) less('пол', c.y - (low - drop), s);
    const near2 = bar ? 2 : 1;
    for (const p of balls.slice(0, near2)) for (const q of balls.slice(near2)) less('второй снаряд', p.distanceTo(q) - 2 * ball, s);
  });
  log('просветы шара, мм: ' + Object.entries(worst).filter(([k, [g]]) => !k.endsWith('дужки') || g < 0.015).map(([k, [g, s, bad]]) => `${k} ${(g * 1000).toFixed(0)} (${s.toFixed(2)} с${bad.length ? `; ЗАХОДИТ ${[...new Set(bad)].map((t) => t.toFixed(2)).join(' ')}` : ''})`).join(', '));
  const top = cut.reduce((m, x, i) => (Math.max(...x.balls.map((c) => c.y)) > Math.max(...cut[m].balls.map((c) => c.y)) ? i : m), 0);
  res.extra.fit = [Number((top / res.extra.fps).toFixed(2))];
  return res;
}
export { V, Doll, minimize, round, s5, stance };
