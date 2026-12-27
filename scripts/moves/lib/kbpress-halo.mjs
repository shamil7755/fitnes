// Гало: гиря вверх дном в двух руках идёт вокруг неподвижной головы. Кисти держат бока дужки, шар — со стороны больших пальцев: впереди он над кистями, за головой висит под ними.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { SIDES, X, along, at, cm, elbowTo, flip, flipQ, other } from './body.mjs';
import { curve } from './jumps-air.mjs';

/** Гири: половина ширины дужки, радиус шара, его середина под рукоятью, радиус дужки, м (KETTLEBELLS в src/body/gear/squats2.ts). */
const BELLS = { 8: { half: 0.056, ball: 0.078, drop: 0.144, r: 0.015 }, 12: { half: 0.06, ball: 0.088, drop: 0.156, r: 0.016 }, 16: { half: 0.063, ball: 0.096, drop: 0.166, r: 0.0165 } };
/** Боковины дужки: hold — середина правой кисти в осях гири (начало — середина рукояти, шар — по −y), dir — рукоять кисти от большого пальца к мизинцу. */
export function horns(kg) {
  const g = BELLS[kg], foot = g.half * 0.86, tall = g.drop - Math.sqrt(g.ball ** 2 - foot ** 2), low = tall / 2;
  return { ...g, low, tall, hold: V(-g.half + (g.half - foot) / 2, -low, 0), dir: V(-(g.half - foot), tall, 0).normalize() };
}
const say = (p) => p.toArray().map(cm).join(' ');
/** Ближайшее место отрезка a–b к точкам P: сколько до них, м. */
function segment(P, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = dx * dx + dy * dy + dz * dz;
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i] - a.x, y = P[i + 1] - a.y, z = P[i + 2] - a.z, k = Math.min(1, Math.max(0, (x * dx + y * dy + z * dz) / l));
    m = Math.min(m, (x - k * dx) ** 2 + (y - k * dy) ** 2 + (z - k * dz) ** 2);
  }
  return Math.sqrt(m);
}

/**
 * Половина круга: s от 0 (перед грудью) через правое ухо (0,5) до положения за головой (1). path — списки узлов [s, значение, крутизна] для curve: x, y, z — середина между кистями от середины плеч, м;
 * tip — куда смотрит шар: 0 — вверх, 90 — назад, 180 — вниз, °; roll — наклон дужки, °: дальняя (левая) кисть выше. near и far — лопатка ближней и дальней руки: { protraction, elevation }, тоже узлами.
 * Возвращает { at(s, side) }: места гири и рук для правой (side = 1) и левой (−1) стороны; руки посчитаны заранее, поэтому поза зависит только от s.
 */
export function ring(b, log, { kg, path, near, far, body, pole, gap = 0.004, N = 60 }) {
  const H = horns(kg), M = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), C = Object.fromEntries(Object.entries(path).map(([k, v]) => [k, curve(v)])), girdles = { r: near, l: far };
  const G = Object.fromEntries(Object.entries(girdles).map(([s, g]) => [s, Object.fromEntries(Object.entries(g).map(([k, v]) => [k, curve(v)]))]));
  const full = b.surface(b.patch('голова с шеей', /^(head|neck)/)), skull = [];
  for (let i = 0; i < full.length; i += 3 * 7) skull.push(full[i], full[i + 1], full[i + 2]);
  /** Гиря в месте s правой стороны. */
  const bell = (s) => {
    const t = rad(C.tip(s)), r = rad(C.roll(s)), d = V(0, Math.cos(t), -Math.sin(t)), x = X.clone().multiplyScalar(Math.cos(r)).addScaledVector(d.clone().cross(X), -Math.sin(r)).normalize(), y = d.clone().negate();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))), c = V(C.x(s), C.y(s), C.z(s)).add(M), p = c.clone().addScaledVector(y, H.low);
    return { c, p, q, x, d };
  };
  const own = (s, v) => (s === 'r' ? v.clone() : flip(v)), RAD = { upper: 0.05, elbow: 0.043, wrist: 0.031, hand: 0.036 };
  /** Чего не хватает руке до просвета с головой, м. */
  const clash = (h) => {
    const up = h.shoulder.clone().lerp(h.elbow, 0.45), mid = h.elbow.clone().lerp(h.wrist, 0.45);
    return [segment(skull, up, h.elbow) - RAD.upper, segment(skull, h.elbow, mid) - RAD.elbow, segment(skull, mid, h.wrist) - RAD.wrist, segment(skull, h.wrist, h.hold) - RAD.hand];
  };
  const want = (s, B) => {
    const p = own(s, H.hold), a = own(s, H.dir), P = p.applyQuaternion(B.q).add(B.p), A = a.applyQuaternion(B.q), inner = B.x.clone().multiplyScalar(s === 'r' ? 1 : -1);
    /** Насколько ладонь сбилась вокруг боковины дужки: 0 — смотрит точно на другую ладонь, °. */
    const slip = (h) => deg(Math.atan2(h.palm.clone().cross(inner).dot(A), h.palm.dot(inner)));
    return { P, A, slip, errors: (h) => { const k = slip(h); return [at(h.hold, P, 2000), along(h.dir, A, 57), k * 0.1, Math.max(0, Math.abs(k) - 30) * 0.8, clash(h).map((g) => Math.min(0, g - gap) * 1500), elbowTo(h, own(s, pole(s, B.s)), 14)]; } };
  };
  const rest = (s) => { for (const k of SIDES) Object.assign(b.arm[k], { protraction: G[k].protraction(s), elevation: G[k].elevation(s) }); body?.(s); };
  const solve = (s, iters) => {
    const B = Object.assign(bell(s), { s }), out = {};
    rest(s);
    for (const k of SIDES) { const w = want(k, B), r = b.reach(k, w.errors, { iters, wrist: 0, stiff: 1.2, calm: 0.02, lim: { hand: [-40, 40] } }), h = b.hand(k); out[k] = { error: r.error, slip: w.slip(h), miss: h.hold.distanceTo(w.P) * 1000, gaps: clash(h), h, arm: { ...b.arm[k], quat: b.arm[k].quat.clone() } }; }
    return { B, out };
  };
  // впереди руки сложены, локти вниз; дальше по шагам вокруг головы
  rest(0);
  const B0 = Object.assign(bell(0), { s: 0 });
  for (const k of SIDES) b.aimAt(k, want(k, B0).P.clone().add(V(0, -0.03, -0.07)), own(k, pole(k, 0)), 0);
  for (let i = 0; i < 6; i++) solve(0, 150);
  const table = [];
  for (let i = 0; i <= N; i++) { let r; for (let k = 0; k < (i % N ? 2 : 8); k++) r = solve(i / N, 80); table.push(r); }
  // впереди и за головой руки одинаковы: небольшая разница между ближней и дальней рукой там сходит на нет
  for (const [end, dir] of [[0, 1], [N, -1]]) {
    const { r, l } = table[end].out, m = mirrored(l.arm), apart = 2 * deg(Math.acos(Math.min(1, Math.abs(r.arm.quat.dot(m.quat)))));
    log(`руки ${end ? 'за головой' : 'впереди'} расходятся на ${apart.toFixed(1)}°, локти на ${Math.abs(r.arm.elbow - m.elbow).toFixed(1)}°`);
    const same = blend(r.arm, m, 0.5), twin = mirrored(same);
    for (let i = 0; i <= N * 0.2; i++) { const o = table[end + dir * i].out, w = 1 - s5(i / (N * 0.2)); o.r.arm = blend(o.r.arm, same, w); o.l.arm = blend(o.l.arm, twin, w); }
  }
  for (let i = 0; i <= N; i += N / 10) {
    const { B, out } = table[i];
    log(`s ${(i / N).toFixed(1)}: гиря ${say(B.c.clone().sub(M))}`);
    for (const k of SIDES) { const o = out[k], a = o.arm, turn = 2 * deg(Math.acos(Math.min(1, Math.abs(a.quat.w)))); log(`   ${k}: мимо ${o.miss.toFixed(1)} мм, ошибка ${o.error.toFixed(1)}, до головы ${o.gaps.map((g) => (g * 1000).toFixed(0)).join('/')} мм, ладонь ${o.slip.toFixed(0)}°, локоть ${a.elbow.toFixed(0)}° (${say(o.h.elbow.clone().sub(M))}), запястье ${a.hand.toFixed(0)}/${a.deviation.toFixed(0)}, супинация ${a.supination.toFixed(0)}, плечо повёрнуто на ${turn.toFixed(0)}°`); }
  }
  /** Руки между соседними местами таблицы. */
  const mixed = (k, s) => { const x = Math.min(N - 1e-6, Math.max(0, s * N)), i = Math.floor(x); return blend(table[i].out[k].arm, table[i + 1].out[k].arm, x - i); };
  return {
    M, H, table,
    /** Поставить руки и гирю: s — место на половине круга, side — 1 справа, −1 слева. */
    at(s, side = 1) {
      const B = Object.assign(bell(s), { s }), P = {};
      rest(s);
      for (const k of SIDES) b.arm[k] = mixed(k, s);
      for (const k of SIDES) { const w = want(k, B); for (let i = 0; i < 2; i++) b.reach(k, (h) => [at(h.hold, w.P, 3000), along(h.dir, w.A, 57)], { iters: 30, wrist: b.arm[k].hand, stiff: 0.5, calm: 0.05, lim: { hand: [-42, 42] } }); P[k] = w.P; }
      if (side > 0) return { hold: P, bell: B };
      const { r, l } = b.arm;
      b.arm.r = mirrored(l); b.arm.l = mirrored(r);
      return { hold: { r: flip(P.l), l: flip(P.r) }, bell: { ...B, c: flip(B.c), p: flip(B.p), q: flipQ(B.q), d: flip(B.d) } };
    },
  };
}
/** Рука между двумя положениями, отражение руки. */
const blend = (a, c, t) => ({ ...a, ...Object.fromEntries(['elbow', 'supination', 'hand', 'deviation', 'protraction', 'elevation'].map((n) => [n, lerp(a[n], c[n], t)])), quat: a.quat.clone().slerp(c.quat, t), flexion: 0, abduction: 0, rotation: 0, fixed: undefined });
const mirrored = (a) => ({ ...a, quat: flipQ(a.quat) });
export const track = ({ p, q }) => [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
export { lerp, other, s5 };
