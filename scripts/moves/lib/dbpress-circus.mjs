// Цирковая гантель: двумя руками с пола на плечо, подсед и толчок одной рукой, назад на плечо и двумя руками на пол.
// Тело и гантель идут каналами через узлы по времени, центр тяжести вместе с гантелью — над серединой стоп.
// Рукоять стоит вдоль стоп, ладони друг к другу: пока гантель летит на плечо, она переворачивается, и передняя голова оказывается за плечом.
import * as THREE from 'three';
import { gripFor } from './grip.mjs';
import { openHand } from './hands.mjs';
import { legLength } from './jumps-air.mjs';
import { root } from './solve.mjs';
import { onChest } from './squat-body.mjs';
import { fast, shifted } from './swings.mjs';
import { arm } from './dbpress.mjs';
import { Doll, V, X, Y, cm, flip, lerp, mix, rad, ride, round, s5, spin } from './dbpress-rig.mjs';

/** Размеры гантели: r — рукоять, half — половина рукояти между головами, head и thick — радиус и толщина головы, м. Такие же получает снаряд circusbell. */
export const CIRCUS = { kg: 30, r: 0.025, half: 0.1, head: 0.125, thick: 0.1 };
const HANDS = 0.047, copy = (a) => ({ ...a, quat: a.quat.clone() }), p3 = (v) => v.toArray().map(cm).join(' ');
/** Направление рукояти от большого пальца к мизинцу: phi 0 — вдоль стоп назад, 90 — вниз, 180 — вперёд (голова за плечом); psi — разворот вокруг вертикали. */
const axisOf = (phi, psi) => V(0, -Math.sin(rad(phi)), -Math.cos(rad(phi))).applyQuaternion(spin(Y, psi));
const NUM = ['knee', 'lean', 'heel', 'flex', 'side', 'turn', 'nod', 'tilt', 'face', 'rx', 'ry', 'rz', 'phi', 'psi', 'slide', 'hx', 'pr', 'up', 'prL', 'upL', 'ax', 'ay', 'az', 'bx', 'by', 'bz', 'wrist'];

/** keys — узлы: t, stop и числа NUM (не названные берутся из прошлого узла); release и grab — [от, до], когда левая рука отпускает и снова берёт рукоять. */
export function circus(fig, log, { keys, phases, release, grab, feet, share = 0.35, levels, first = 0 }) {
  const slant = 22, b = new Doll(fig, { ...gripFor(fig, CIRCUS.r, slant, log), slant }), soft = openHand(fig, { spread: 0, curl: [22, 26, 14] }).fingers, mid = b.arch(feet), total = keys.at(-1).t;
  const J = (n) => b.joint(n), feetAt = (heel) => ({ ...feet, heel });
  b.trunk({ spine: [0, 0, 0], neck: [0, 0, 0] }); b.hipsAt(V(0, 0.87, 0));
  const ref = onChest(b, J('upper_arm_r'));
  let z = mid - 0.05;
  /** Корпус и ноги: колени согнуты в среднем на v.knee, C() — где сейчас середина гантели. */
  const body = (v, C) => {
    b.q = null; b.pitch = v.lean;
    Object.assign(b.arm.r, { protraction: v.pr, elevation: v.up }); Object.assign(b.arm.l, { protraction: v.prL, elevation: v.upL });
    b.trunk({ spine: [v.flex, v.side, v.turn], neck: [v.nod, v.tilt, v.face] });
    const f = feetAt(v.heel), d = legLength(b, v.knee);
    let legs;
    const set = (q) => {
      b.hipsAt(V(v.hx, b.hips().y, q));
      for (let i = 0; i < 2; i++) {
        legs = b.steps(f);
        const y = ['r', 'l'].map((s) => { const h = J('thigh_' + s), a = J('foot_' + s); return a.y + Math.sqrt(Math.max(1e-6, d * d - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y; });
        b.shift.y += (y[0] + y[1]) / 2;
      }
      legs = b.steps(f);
    };
    z = root((q) => { set(q); return b.com([[share, C()]]).z - mid; }, z, z + 0.004, 1e-6);
    set(z);
    return legs;
  };
  const rel = (v) => { const c = ref().add(V(v.rx, v.ry, v.rz)); return c.setY(Math.max(c.y, CIRCUS.head)); }, handle = (v) => { const c = rel(v), d = axisOf(v.phi, v.psi); return { c, d, r: c.clone().addScaledVector(d, v.slide) }; };
  const pole = (v, s) => (s === 'r' ? V(v.ax, v.ay, v.az) : V(v.bx, v.by, v.bz));
  const right = (v, o) => { const h = handle(v); return arm(b, 'r', { p: h.r, axis: h.d, pole: pole(v, 'r'), wrist: v.wrist, k: 60, free: 0, hard: 90 }, { iters: 60, ...o }); };
  /** Где рукоять на самом деле: гантель сидит в правой руке. */
  const held = (v) => { const h = b.hand('r'); return { d: h.dir.clone().normalize(), c: h.hold.clone().addScaledVector(h.dir, -v.slide) }; };
  const left = (v, o, at) => { const { c, d } = at ?? held(v), p = c.clone().addScaledVector(d, -HANDS); return { p, r: arm(b, 'l', { p: flip(p), axis: flip(d), pole: pole(v, 'l'), wrist: -4, k: 60, free: 0, hard: 90 }, { iters: 60, ...o }) }; };

  // ---------- узлы: у пола колени согнуты так, чтобы прямые руки доставали до рукояти; ниже бёдер руки прямые ----------
  let last = {};
  const full = keys.map((k) => (last = { ...last, stop: false, free: false, floor: undefined, hang: undefined, ...k })), LONG = 0.565;
  const far = (v, s) => { const h = handle(v); return (s === 'r' ? h.r : h.c.clone().addScaledVector(h.d, -HANDS)).distanceTo(J('upper_arm_' + s)); };
  const settle = () => {
    for (const v of full) {
      if (v.floor) {
        const C = V(0, CIRCUS.head, mid + v.floor), try1 = (k) => { v.knee = k; for (let i = 0; i < 3; i++) body(v, () => C); const q = C.clone().sub(ref()); [v.rx, v.ry, v.rz] = q.toArray(); return Math.max(far(v, 'r'), far(v, 'l')) - LONG; };
        try1(root(try1, v.knee, v.knee + 3, 1e-5, 14));
      } else if (v.hang !== undefined) { // прямые руки: hang — где гантель вдоль, от середины стоп
        const place = (y) => { const q = V(0, y, mid + v.hang).sub(ref()); [v.rx, v.ry, v.rz] = q.toArray(); return Math.max(far(v, 'r'), far(v, 'l')) - LONG; };
        for (let i = 0; i < 4; i++) { body(v, () => V(0, 0.5, mid + v.hang)); place(root(place, J('upper_arm_r').y - 0.54, J('upper_arm_r').y - 0.53, 1e-5)); }
      }
    }
    return ride(full.map((v) => [v.t, NUM.map((n) => v[n] ?? 0), ...(v.stop ? [NUM.map(() => 0)] : [])]));
  };
  let go = settle();
  const at = (t) => { const l = go(t); return Object.fromEntries(NUM.map((n, i) => [n, l[i]])); };

  // ---------- свободная левая рука: чуть в стороне, для равновесия ----------
  body({ ...full.find((k) => k.free), }, () => rel(full.find((k) => k.free)));
  b.aim('l', { u: V(0.5, -1, 0.02), m: V(-0.3, 0, 1), bend: 24, twist: 6 });
  const FREE = copy(b.arm.l), bent = (a, c, k) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(c)])].map((n) => [n, Object.fromEntries(['flexion', 'abduction', 'rotation'].map((x) => [x, lerp(a[n]?.[x] ?? 0, c[n]?.[x] ?? 0, k)]))]));
  const grasp = b.fingers.l;
  const on = (t) => (t <= release[0] || t >= grab[1] ? 1 : t < release[1] ? 1 - s5((t - release[0]) / (release[1] - release[0])) : t > grab[0] ? s5((t - grab[0]) / (grab[1] - grab[0])) : 0);
  /** Отпуская, левая кисть ещё немного идёт за рукоятью и отстаёт от неё; возвращаясь — ждёт там, куда рукоять придёт. */
  const LAG = 0.2, lag = (x) => LAG * (1 - Math.exp(-x / LAG)), near = (t) => (t < grab[0] ? release[0] + lag(t - release[0]) : grab[1] - lag(grab[1] - t));
  let LEFT = null;
  const place = (t) => {
    const v = at(t);
    let legs, r, l = null;
    for (let i = 0; i < 2; i++) { legs = body(v, () => rel(v)); r = right(v); }
    const g = on(t);
    if (g > 0) {
      b.arm.l = { ...copy(LEFT), protraction: v.prL, elevation: v.upL };
      l = g < 1 ? left(at(near(t)), {}, handle(at(near(t)))) : left(v); LEFT = copy(b.arm.l);
      if (g < 1) { const m = Object.fromEntries(['elbow', 'supination', 'hand', 'deviation'].map((n) => [n, lerp(FREE[n], LEFT[n], g)])); b.arm.l = { ...LEFT, ...m, quat: mix(FREE.quat, LEFT.quat, g), protraction: v.prL * g, elevation: v.upL * g }; }
    } else b.arm.l = { ...copy(FREE), protraction: v.prL, elevation: v.upL };
    b.fingers.l = g >= 1 ? grasp : bent(soft, grasp, s5(Math.max(0, (g - 0.55) / 0.45)));
    return { v, legs, r, l, g };
  };

  // начало: гантель на полу, обе руки прямые
  const v0 = full[0];
  body(v0, () => rel(v0));
  for (const s of ['r', 'l']) {
    let best = null;
    for (const twist of [-60, -20, 20, 60]) {
      const h = s === 'r' ? handle(v0).r : held(v0).c.addScaledVector(held(v0).d, -HANDS), P = pole(v0, s);
      b.aimAt(s, h.clone().add(V(s === 'r' ? -0.02 : 0.02, 0.075, 0)), s === 'r' ? P : flip(P), twist);
      const e = s === 'r' ? right(v0, { iters: 250 }) : left(v0, { iters: 250 }).r;
      if (!best || e.error < best.e) best = { e: e.error, a: copy(b.arm[s]) };
    }
    b.arm[s] = best.a; if (s === 'l') LEFT = copy(best.a);
    log(`рука ${s} у пола: ошибка ${best.e.toFixed(1)}, ${b.text(s)}`);
  }
  go = settle(); // теперь руки держат гантель, и центр тяжести считается вместе с ними
  for (const v of full) { const { legs, r, l } = place(v.t), h = b.hand('r'); log(`${v.t.toFixed(2)} ${v.name ?? ''}: колени ${legs.map((x) => x.knee.toFixed(0)).join('/')}, таз ${p3(b.hips())}, плечо п ${p3(h.shoulder)}, рукоять ${p3(h.hold)}, локоть ${p3(h.elbow)}, гантель ${p3(held(v).c)}, ошибки ${r.error.toFixed(1)} ${l ? l.r.error.toFixed(1) : '—'}; п ${b.text('r')}; л ${b.text('l')}`); }

  const rows = [], bar = (v) => { const { c, d } = held(v), e = X.clone().negate().applyQuaternion(spin(Y, v.psi)), zz = e.addScaledVector(d, -e.dot(d)).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, zz.clone().cross(d), zz)); return [...c.toArray().map((x) => round(x)), ...q.toArray().map((x) => round(x, 1e5))]; };
  const rhythm = shifted({ total, phases, u: () => 0 }, first);
  const low = { y: 1, s: 0 }, top = { y: -1, t: 0 };
  let was = null;
  const res = fast(b, log, {
    rhythm, levels, gear: () => [{ kind: 'circusbell', ...CIRCUS }],
    pose: (_, t) => {
      const s = (t + first) % total, r = place(s), h = b.hand('r'), bell = bar(r.v);
      if (was && was[3] * bell[3] + was[4] * bell[4] + was[5] * bell[5] + was[6] * bell[6] < 0) for (let k = 3; k < 7; k++) bell[k] = -bell[k];
      was = bell; if (bell[1] > top.y) Object.assign(top, { y: bell[1], t });
      const off = r.l && r.g === 1 ? b.hand('l').hold.distanceTo(r.l.p) * 1000 : 0;
      rows.push(`${s.toFixed(2)} к ${r.legs.map((l) => l.knee.toFixed(0)).join('/')} гантель ${p3(V(...bell))} φ ${r.v.phi.toFixed(0)} п локоть ${b.arm.r.elbow.toFixed(0)} суп ${b.arm.r.supination.toFixed(0)} кисть ${b.arm.r.hand.toFixed(0)}/${b.arm.r.deviation.toFixed(0)} ош ${r.r.error.toFixed(1)}; л ${b.arm.l.elbow.toFixed(0)} ${b.arm.l.supination.toFixed(0)} ${b.arm.l.hand.toFixed(0)}/${b.arm.l.deviation.toFixed(0)} съехала ${off.toFixed(1)}`);
      for (const e of [1, -1]) { const d = held(r.v).d, y = bell[1] + d.y * e * (CIRCUS.half + CIRCUS.thick / 2) - CIRCUS.head * Math.hypot(d.x, d.z) - (Math.abs(d.y) * CIRCUS.thick) / 2; if (y < low.y) Object.assign(low, { y, s }); }
      return { tracks: { bell }, at: { r: V(...bell).addScaledVector(held(r.v).d, r.v.slide), ...(r.l && r.g === 1 ? { l: r.l.p } : {}) } };
    },
  });
  log(`гантель ниже всего над полом: ${cm(low.y)} см на ${low.s.toFixed(2)} с`);
  log('ход: ' + rows.slice(-Math.round(total * 30)).filter((_, i) => i % 4 === 0).join('\n     '));
  res.extra.fit = [Number(top.t.toFixed(2))]; // выше всего гантель бывает не в конце подъёма, а в этот миг: пусть и тогда не выходит из кадра
  return res;
}
