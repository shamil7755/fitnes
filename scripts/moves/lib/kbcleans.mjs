// Гири и гантели от пола до груди и над голову: взятия, толчки, рывки. Тело и руки идут каналами через узлы по времени,
// центр тяжести вместе со снарядами — над серединой стоп. Рукоять задана от плеча, поворот кисти — вокруг предплечья.
// Шар висит под рукоятью, пока рука не пройдёт под неё, а потом лежит на тыльной стороне предплечья и сквозь руку не проходит.
import * as THREE from 'three';
import { gripFor } from './grip.mjs';
import { openHand } from './hands.mjs';
import { legLength } from './jumps-air.mjs';
import { minimize, root } from './solve.mjs';
import { onChest, stance } from './squat-body.mjs';
import { fast, shifted, toBall } from './swings.mjs';
import { Doll, V, along, at, cm, deg, elbowTo, flip, lerp, rad, ride, round, s5 } from './dbpress-rig.mjs';

/** Гиря: радиус шара, его середина и дно под рукоятью, м — как KETTLEBELLS в src/body/gear/squats2.ts. */
export const KETTLE = { 8: { ball: 0.078, drop: 0.144, low: 0.214 }, 12: { ball: 0.088, drop: 0.156, low: 0.236 }, 16: { ball: 0.096, drop: 0.166, low: 0.253 }, 20: { ball: 0.104, drop: 0.175, low: 0.27 }, 24: { ball: 0.111, drop: 0.182, low: 0.284 } };
const DOWN = V(0, -1, 0), UP = V(0, 1, 0), clone = (v) => v.clone(), p3 = (v) => v.toArray().map(cm).join(' '), copy = (a) => ({ ...a, quat: a.quat.clone(), fixed: a.fixed?.clone() });
/** Для правой руки — как есть, для левой — отражение. */
const own = (s) => (s === 'r' ? clone : flip);

/** Каналы тела: сгиб колен, наклон, пятки, изгибы спины и шеи, на сколько центр тяжести впереди середины стоп, таз вбок сверх равновесия. */
const BODY = ['knee', 'lean', 'heel', 'flex', 'side', 'turn', 'nod', 'tilt', 'face', 'over', 'sway'];
/**
 * Каналы рабочей руки, всё как для правой: x, y, z — рукоять от плечевого сустава (x — к середине), roll — поворот кисти вокруг предплечья (0 — хват сверху, 90 — большой палец
 * вперёд или к плечу, 180 — ладонь вверх), flat — рукоять лежит ровно, как на полу (0…1), px, py, pz — куда смотрит локоть, wrist — наклон кисти, slant — рукоять в ладони наискось, °,
 * open — пальцы приоткрыты (0…1), tug — шар тянет вдоль руки, а не вниз (0…1), pr, up — лопатка вперёд и вверх, stand — гиря зажата и стоит дном вверх (0…1, только с firm).
 */
const HAND = ['x', 'y', 'z', 'roll', 'flat', 'px', 'py', 'pz', 'wrist', 'slant', 'open', 'tug', 'pr', 'up', 'stand'];
/** Каналы свободной руки (для левой, в мире): куда смотрит плечо, куда сгибается предплечье, сгиб локтя, разворот, лопатка. */
const FREE = ['ux', 'uy', 'uz', 'mx', 'my', 'mz', 'bend', 'twist', 'pr', 'up'];

/** Направление рукояти от большого пальца к мизинцу (для правой руки): f — куда идёт предплечье, roll — см. HAND, lay — на сколько ° её конец у мизинца ближе к локтю. */
export function axisOn(f, roll, lay = 0) {
  const e0 = V(-1, 0, 0).addScaledVector(f, f.x).normalize(), e1 = f.clone().cross(e0);
  return e0.multiplyScalar(Math.cos(rad(roll))).addScaledVector(e1, Math.sin(rad(roll))).multiplyScalar(Math.cos(rad(lay))).addScaledVector(f, -Math.sin(rad(lay)));
}

/**
 * hands: 'r' — работает правая, левая свободна; 'm' — обе одинаково (левая — отражение); 'rl' — каждая по-своему.
 * keys — узлы: { t, name, stop, числа BODY, r: { числа HAND }, l: { числа HAND или FREE } }; не названное берётся из прошлого узла (as — из узла с этим именем); рука, о которой ничего не сказано, остаётся прямой или на полу, как была. У руки ещё можно указать
 *   floor: [x, z] — гиря стоит на полу (x — от середины к своей стороне, z — от середины стоп): колени сгибаются так, чтобы прямая рука достала до рукояти;
 *   long: доля — рука прямая: y находится сам по x и z; speed: [x, y, z] — скорость рукояти от плеча в этом узле, м/с (null — как получится).
 * phases — отрезки повтора, first — с какого момента цикл начинается; firm — ручка зажата намертво, шар вокруг кисти не ходит. Возвращает то же, что cycle.
 */
export function bells(fig, log, { kg = 16, hands = 'r', feet, keys, phases, first = 0, levels, slants = [8, 27], firm = false, press = 0.0015, mass = 72, note = 3 }) {
  const { ball, drop, low } = KETTLE[kg], grips = slants.map((slant) => gripFor(fig, 0.0165, slant, log)), b = new Doll(fig, { ...grips[0], slant: slants[0] });
  const work = hands === 'r' ? ['r'] : hands === 'm' ? ['r'] : ['r', 'l'], pair = hands === 'm', loose = hands === 'r';
  const share = kg / mass, total = keys.at(-1).t, mid = b.arch(feet), J = (n) => b.joint(n), soft = openHand(fig, { spread: 0, curl: [22, 26, 14] }).fingers;
  b.trunk({ spine: [0, 0, 0], neck: [0, 0, 0] }); b.hipsAt(V(0, 0.87, 0));
  const ref = { r: onChest(b, J('upper_arm_r')), l: onChest(b, J('upper_arm_l')) };
  b.setArms({ elbow: 5, supination: -80 });
  const LONG = b.hand('r').hold.distanceTo(b.hand('r').shoulder);

  // ---------- каналы ----------
  const names = { r: HAND, l: loose ? FREE : HAND };
  let last = { r: {}, l: {} };
  const full = [];
  for (const k of keys) {
    const from = k.as ? full.find((v) => v.name === k.as) : last, hand = (s) => ({ ...from[s], speed: undefined, ...(k.as || !k[s] ? {} : { floor: undefined, long: undefined }), ...k[s] });
    full.push((last = { ...from, stop: false, ...k, name: k.name ?? k.as, r: hand('r'), l: hand('l') }));
  }
  const pack = (v) => [...BODY.map((n) => v[n] ?? 0), ...['r', 'l'].flatMap((s) => names[s].map((n) => v[s][n] ?? 0))];
  /** Скорость рукояти в узле: speed — [x, y, z], м/с (null — как получится); у остальных каналов крутизна подбирается сама. */
  const slopes = (v) => [...BODY.map(() => undefined), ...['r', 'l'].flatMap((s) => names[s].map((n) => { const i = ['x', 'y', 'z'].indexOf(n); return v[s].speed?.[i] ?? undefined; }))];
  const open = (x) => { let i = 0; const v = Object.fromEntries(BODY.map((n) => [n, x[i++]])); for (const s of ['r', 'l']) v[s] = Object.fromEntries(names[s].map((n) => [n, x[i++]])); return v; };

  // ---------- корпус и ноги ----------
  let z = mid - 0.05, sway = 0;
  const spot = (s, c) => ref[s]().add(own(s)(V(c.x, c.y, c.z)));
  const loads = (v) => (pair ? ['r', 'l'] : work).map((s) => [share, spot(s, pair ? v.r : v[s]).add(V(0, -0.8 * drop, 0))]);
  const girdle = (v) => { for (const s of ['r', 'l']) { const c = pair ? v.r : v[s]; Object.assign(b.arm[s], { protraction: c.pr ?? 0, elevation: c.up ?? 0 }); } };
  const body = (v, turns = 2) => {
    b.q = null; b.pitch = v.lean; girdle(v);
    b.trunk({ spine: [v.flex, v.side, v.turn], neck: [v.nod, v.tilt, v.face] });
    const f = { ...feet, r: { ...feet.r, heel: v.heel }, l: { ...feet.l, heel: v.heel } }, d = legLength(b, v.knee);
    let legs;
    const set = (q) => {
      b.hipsAt(V(sway + v.sway, b.hips().y, q));
      for (let i = 0; i < 2; i++) {
        legs = b.steps(f);
        const y = ['r', 'l'].map((s) => { const h = J('thigh_' + s), a = J('foot_' + s); return a.y + Math.sqrt(Math.max(1e-6, d * d - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y; });
        b.shift.y += Math.min(...y); // колено v.knee — у более прямой ноги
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
    b.grasp({ grip, offset: grips[0].offset, slant: c.slant }, pair ? ['r', 'l'] : [s]);
  };
  const near = (x, top, w = 0.004) => top - w * Math.log(1 + Math.exp((top - x) / w)); // плавно не больше top
  const goal = (s, c) => { const S = J('upper_arm_' + s), p = spot(s, c), d = p.clone().sub(S), l = d.length(); return S.addScaledVector(d, near(l, LONG) / l); };
  const reach = (s, c, o = {}) => {
    grasp(s, c);
    const k = own(s), p = goal(s, c), pole = k(V(c.px, c.py, c.pz)), level = (y) => V(-Math.cos(rad(c.roll)), 0, Math.sign(y) * Math.sin(rad(c.roll)));
    const axis = (h) => { const f = k(h.wrist.clone().sub(h.elbow)).normalize(), A = axisOn(f, c.roll, 19 - 0.95 * c.slant); return k(c.flat > 0 ? A.lerp(level(f.y), c.flat).normalize() : A); };
    const r = b.reach(s, (h) => [at(h.hold, p, 2500), along(h.dir, axis(h)), elbowTo(h, pole, 70)], { iters: 40, wrist: c.wrist, lim: { hand: [-45, 40] }, ...o });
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
      stop = lo; a = near(a, stop, 5);
    }
    const d = k(dir(a)), X1 = h.dir.clone().normalize(), Y1 = d.clone().negate(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X1, Y1, X1.clone().cross(Y1)));
    return { a, stop, centre: h.hold.clone().addScaledVector(d, drop), d, track: [...h.hold.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))] };
  };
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
        }
      }
    }
    return ride(full.map((v) => [v.t, pack(v), ...(v.stop ? [pack(v).map(() => 0)] : v.r.speed || v.l.speed ? [slopes(v)] : [])]));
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

  // ---------- кадры ----------
  const rhythm = shifted({ total, phases, u: () => 0 }, first), was = {}, rows = [], seen = [];
  const res = fast(b, log, {
    rhythm, levels, gear: () => (work.length > 1 || pair ? [{ kind: 'floorbells', kg, tracks: ['bellR', 'bellL'] }] : [{ kind: 'kettlebell', kg }]),
    pose: (_, t) => {
      const s = (t + first) % total, v = open(go(s)), { legs, got } = place(v), tracks = {}, at2 = {}, info = [];
      for (const h of pair ? ['r', 'l'] : work) {
        const c = pair ? v.r : v[h], l = lay(h, c), key = work.length > 1 || pair ? (h === 'r' ? 'bellR' : 'bellL') : 'bell', w = was[key], q = l.track;
        if (w && w[3] * q[3] + w[4] * q[4] + w[5] * q[5] + w[6] * q[6] < 0) for (let i = 3; i < 7; i++) q[i] = -q[i];
        was[key] = tracks[key] = q; info.push([h, l]);
        if (got[h]) at2[h] = got[h].p;
      }
      seen.push({ s, balls: info.map(([, l]) => l.centre), holds: info.map(([h]) => b.hand(h).hold) });
      const past = seen.at(-2), speed = past ? seen.at(-1).holds.map((h, i) => (h.y - past.holds[i].y) * 30) : [];
      rows.push(`${s.toFixed(2)} к ${legs.map((l) => l.knee.toFixed(0)).join('/')}${legs.some((l) => l.miss > 0.5) ? ' НОГА НЕ ДОСТАЁТ' : ''} накл ${v.lean.toFixed(0)}` + info.map(([h, l], i) => (pair && h === 'l' ? '' : ` | ${h} рук ${p3(b.hand(h).hold)} (${speed[i]?.toFixed(1)} м/с) лок ${p3(b.hand(h).elbow)} шар ${l.a.toFixed(0)}/${l.stop?.toFixed(0) ?? '—'}° ${p3(l.centre)} сгиб ${b.arm[h].elbow.toFixed(0)} суп ${b.arm[h].supination.toFixed(0)} кисть ${b.arm[h].hand.toFixed(0)}/${b.arm[h].deviation.toFixed(0)} ош ${got[h]?.error.toFixed(1)}`)).join(''));
      return { tracks, at: at2 };
    },
  });
  const n = res.frames.length, cut = seen.slice(-n);
  for (const v of full) log(`узел ${v.t.toFixed(2)} ${v.name ?? ''}: колени ${v.knee.toFixed(0)}, наклон ${v.lean.toFixed(0)}, рукоять от плеча ${work.map((s) => p3(V(v[s].x, v[s].y, v[s].z))).join(' | ')}`);
  log('ход: ' + rows.slice(-n).filter((_, i) => i % note === 0).join('\n     '));
  // просветы: шар до ног, корпуса, головы, пола и второго шара; предплечье до корпуса
  const parts = { ноги: b.patch('ноги', /^(pelvis|thigh|shin|foot|toes)/), корпус: b.patch('корпус', /^(spine|clavicle|scapula)/), голова: b.patch('голова', /^(head|neck)/), ...(loose ? { 'левая рука': b.patch('левая', /^(upper_arm|forearm|radius|hand)(_ease\d)?_l$/) } : {}) };
  const worst = {}, less = (k, g, s) => { const w = (worst[k] ??= [Infinity, 0, []]); if (g < w[0]) { w[0] = g; w[1] = s; } if (g < -0.001) w[2].push(s); };
  res.frames.forEach((f, i) => {
    const { s, balls } = cut[i];
    for (const [k, part] of Object.entries(parts)) { const P = b.surface(part, f.world); for (const c of balls) less(k, toBall(P, c, ball), s); }
    for (const c of balls) less('пол', c.y - (low - drop), s);
    if (balls.length > 1) less('вторая гиря', balls[0].distanceTo(balls[1]) - 2 * ball, s);
  });
  log('просветы шара, мм: ' + Object.entries(worst).map(([k, [g, s, bad]]) => `${k} ${(g * 1000).toFixed(0)} (${s.toFixed(2)} с${bad.length ? `; ЗАХОДИТ ${[...new Set(bad)].map((t) => t.toFixed(2)).join(' ')}` : ''})`).join(', '));
  const top = cut.reduce((m, x, i) => (Math.max(...x.balls.map((c) => c.y)) > Math.max(...cut[m].balls.map((c) => c.y)) ? i : m), 0);
  res.extra.fit = [Number((top / res.extra.fps).toFixed(2))];
  return res;
}
export { V, Doll, minimize, round, s5, stance };
