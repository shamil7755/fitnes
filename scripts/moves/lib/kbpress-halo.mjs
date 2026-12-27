// Гало: гиря вверх дном в двух руках идёт вокруг неподвижной головы. Кисти держат бока дужки, шар — со стороны больших пальцев: впереди он над кистями, за головой висит под ними.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { SIDES, X, along, at, cm, flip, flipQ, other } from './body.mjs';
import { curve } from './jumps-air.mjs';

/** Гири: половина ширины дужки, радиус шара, его середина под рукоятью, радиус дужки, м (KETTLEBELLS в src/body/gear/squats2.ts). */
const BELLS = { 8: { half: 0.056, ball: 0.078, drop: 0.144, r: 0.015 }, 12: { half: 0.06, ball: 0.088, drop: 0.156, r: 0.016 }, 16: { half: 0.063, ball: 0.096, drop: 0.166, r: 0.0165 } };
/** Боковины дужки: hold — середина правой кисти в осях гири (начало — середина рукояти, шар — по −y), dir — рукоять кисти от большого пальца к мизинцу. */
export function horns(kg) {
  const g = BELLS[kg], foot = g.half * 0.86, tall = g.drop - Math.sqrt(g.ball ** 2 - foot ** 2), low = tall / 2;
  return { ...g, low, tall, hold: V(-g.half + (g.half - foot) / 2, -low, 0), dir: V(-(g.half - foot), tall, 0).normalize() };
}
const say = (p) => p.toArray().map(cm).join(' '), over = (x, k) => Math.max(0, Math.abs(x) - k), own = (s, v) => (s === 'r' ? v.clone() : flip(v));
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
const FREE = ['elbow', 'supination', 'hand', 'deviation', 'protraction', 'elevation'], still = { flexion: 0, abduction: 0, rotation: 0, fixed: undefined };
/** Рука между двумя положениями, отражение руки, среднее нескольких положений с весами [[рука, вес], …]. */
const blend = (a, c, t) => ({ ...a, ...Object.fromEntries(FREE.map((n) => [n, lerp(a[n], c[n], t)])), quat: a.quat.clone().slerp(c.quat, t), ...still });
const mirrored = (a) => ({ ...a, quat: flipQ(a.quat) });
function mean(list) {
  const sum = list.reduce((s, [, w]) => s + w, 0), q = new THREE.Quaternion(0, 0, 0, 0), q0 = list[0][0].quat;
  for (const [a, w] of list) { const k = (a.quat.dot(q0) < 0 ? -w : w) / sum; q.set(q.x + a.quat.x * k, q.y + a.quat.y * k, q.z + a.quat.z * k, q.w + a.quat.w * k); }
  return { ...list[0][0], ...Object.fromEntries(FREE.map((n) => [n, list.reduce((s, [a, w]) => s + a[n] * w, 0) / sum])), quat: q.normalize(), ...still };
}

/**
 * Половина круга: s от 0 (перед грудью) через правое ухо (0,5) до положения за головой (1). path — списки узлов [s, значение, крутизна] для curve: x, y, z — середина между кистями от середины плеч, м;
 * tip — куда смотрит шар: 0 — вверх, 90 — назад, 180 — вниз, °; roll — наклон дужки, °: дальняя (левая) кисть выше. near и far — ближняя и дальняя рука: { protraction, elevation } — лопатка, elbow — [[s, [x, y, z]], …] — где локоть от середины плеч, м (x < 0 — своя сторона): к нему рука тянется мягко.
 * Возвращает { at(s, side), pace(k) }: at ставит руки и гирю для правой (side = 1) и левой (−1) стороны; руки посчитаны заранее, поэтому поза зависит только от s. pace — доля пути → s, при которой гиря и локти идут с ровной скоростью.
 */
export function ring(b, log, { kg, path, near, far, body, gap = 0.004, pull = 150, N = 80 }) {
  const H = horns(kg), M = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), C = Object.fromEntries(Object.entries(path).map(([k, v]) => [k, curve(v)]));
  const of = (g) => ({ protraction: curve(g.protraction), elevation: curve(g.elevation), elbow: ((c) => (s) => V(...c.map((f) => f(s))))([0, 1, 2].map((i) => curve(g.elbow.map(([s, p]) => [s, p[i]])))) });
  const G = { r: of(near), l: of(far) };
  const full = b.surface(b.patch('голова с шеей', /^(head|neck)/)), skull = [];
  for (let i = 0; i < full.length; i += 3 * 7) skull.push(full[i], full[i + 1], full[i + 2]);
  /** Гиря, у которой середина между кистями в c (от середины плеч), шар смотрит на tip, дужка наклонена на roll. */
  const bell = (c, tip, roll) => {
    const t = rad(tip), r = rad(roll), d = V(0, Math.cos(t), -Math.sin(t)), x = X.clone().multiplyScalar(Math.cos(r)).addScaledVector(d.clone().cross(X), -Math.sin(r)).normalize(), y = d.clone().negate();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))), at = c.clone().add(M);
    return { c: at, p: at.clone().addScaledVector(y, H.low), q, x, d };
  }, circle = (s) => bell(V(C.x(s), C.y(s), C.z(s)), C.tip(s), C.roll(s));
  const RAD = { upper: 0.05, elbow: 0.043, wrist: 0.031, hand: 0.036 };
  /** Чего не хватает руке до просвета с головой, м. */
  const clash = (h) => {
    const up = h.shoulder.clone().lerp(h.elbow, 0.45), mid = h.elbow.clone().lerp(h.wrist, 0.45);
    return [segment(skull, up, h.elbow) - RAD.upper, segment(skull, h.elbow, mid) - RAD.elbow, segment(skull, mid, h.wrist) - RAD.wrist, segment(skull, h.wrist, h.hold) - RAD.hand];
  };
  /** Что нужно руке s на гире B: место, направление боковины, локоть у E (от середины плеч, как для правой руки). */
  const want = (s, B, E) => {
    const P = own(s, H.hold).applyQuaternion(B.q).add(B.p), A = own(s, H.dir).applyQuaternion(B.q), inner = B.x.clone().multiplyScalar(s === 'r' ? 1 : -1), Q = own(s, E).add(M);
    /** Насколько ладонь сбилась вокруг боковины дужки: 0 — смотрит точно на другую ладонь, °. */
    const slip = (h) => deg(Math.atan2(h.palm.clone().cross(inner).dot(A), h.palm.dot(inner))), free = (h) => clash(h).map((g) => Math.min(0, g - gap) * 1500);
    return { P, A, slip, keep: (h) => [at(h.hold, P, 2000), free(h)], errors: (h) => { const k = slip(h); return [at(h.hold, P, 2000), along(h.dir, A, 40), k * 0.08, over(k, 30) * 0.6, over(h.a.hand, 28) * 0.8, over(h.a.deviation - 4, 22) * 0.8, free(h), at(h.elbow, Q, pull)]; } };
  };
  const rest = (s) => { for (const k of SIDES) Object.assign(b.arm[k], { protraction: G[k].protraction(s), elevation: G[k].elevation(s) }); body?.(s); };
  const look = (k, w) => { const h = b.hand(k); return { slip: w.slip(h), tilt: deg(Math.acos(Math.min(1, h.dir.dot(w.A)))), miss: h.hold.distanceTo(w.P) * 1000, gaps: clash(h), elbow: h.elbow.clone().sub(M), hold: h.hold.clone(), arm: { ...b.arm[k], quat: b.arm[k].quat.clone() } }; };
  const text = (k, o) => `${k}: мимо ${o.miss.toFixed(1)} мм, до головы ${o.gaps.map((g) => (g * 1000).toFixed(0)).join('/')} мм, ладонь ${o.slip.toFixed(0)}°, дужка в кулаке ${o.tilt.toFixed(0)}°, локоть ${o.arm.elbow.toFixed(0)}° (${say(o.elbow)}), запястье ${o.arm.hand.toFixed(0)}/${o.arm.deviation.toFixed(0)}, супинация ${o.arm.supination.toFixed(0)}`;
  // впереди руки сложены, локти вниз; дальше по шагам вокруг головы
  const solve = (s) => { const B = circle(s), out = {}; rest(s); for (const k of SIDES) { const w = want(k, B, G[k].elbow(s)); b.reach(k, w.errors, { iters: 80, wrist: 0, stiff: 1.2, calm: 0.02, lim: { hand: [-40, 40] } }); out[k] = look(k, w); } return out; };
  rest(0);
  for (const k of SIDES) b.aimAt(k, want(k, circle(0), V(0, 0, 0)).P.clone().add(V(0, -0.03, -0.07)), V(0, -1, 0), 0);
  for (let i = 0; i < 12; i++) solve(0);
  let table = [];
  for (let i = 0; i <= N; i++) { let r; for (let k = 0; k < (i % N ? 2 : 8); k++) r = solve(i / N); table.push(r); }
  /** Руки в месте i таблицы; за её краями круг продолжается на другой стороне — там руки меняются ролями. */
  const arm = (k, i) => (i < 0 ? mirrored(table[-i][other(k)].arm) : i > N ? mirrored(table[2 * N - i][other(k)].arm) : table[i][k].arm);
  /** Чуть поправить руку, чтобы кисть лежала точно на дужке. */
  const settle = (k, a, w) => { b.arm[k] = a; for (let i = 0; i < 2; i++) b.reach(k, (h) => [at(h.hold, w.P, 3000)], { iters: 30, wrist: b.arm[k].hand, stiff: 0.5, calm: 0.05, lim: { hand: [-42, 42] } }); return w.P; };
  /** Сгладить путь рук и снова отвести их от головы; last — только сгладить. */
  const smooth = (sigma, last = false) => {
    const R = Math.ceil(2.5 * sigma), next = table.map((_, i) => Object.fromEntries(SIDES.map((k) => [k, mean([0, ...Array.from({ length: R }, (_, j) => [j + 1, -j - 1]).flat()].map((j) => [arm(k, i + j), Math.exp(-0.5 * (j / sigma) ** 2)]))])));
    table = next.map((o, i) => { const s = i / N, B = circle(s), out = {}; rest(s); for (const k of SIDES) { const w = want(k, B, G[k].elbow(s)); if (last) settle(k, o[k], w); else { b.arm[k] = o[k]; b.reach(k, w.keep, { iters: 40, wrist: o[k].hand, stiff: 0.5, calm: 0.2, lim: { hand: [-40, 40] } }); } out[k] = look(k, w); } return out; });
  };
  smooth(N / 14); smooth(N / 18); smooth(N / 14, true);
  // ровный ход: где локоть переходит через лоб, гиря идёт медленнее, где руки почти стоят — быстрее
  const pace = (() => {
    const cost = Array.from({ length: N }, (_, i) => SIDES.reduce((a, k) => a + table[i + 1][k].hold.distanceTo(table[i][k].hold) / 0.25 + table[i + 1][k].elbow.distanceTo(table[i][k].elbow) / 0.5, 1.2 / N)), at = (i) => cost[i < 0 ? -i - 1 : i >= N ? 2 * N - 1 - i : i];
    const soft = cost.map((_, i) => { let a = 0, w = 0; for (let j = -12; j <= 12; j++) { const k = Math.exp(-0.5 * (j / (N / 15)) ** 2); a += k * at(i + j); w += k; } return a / w; }), sum = [0];
    for (const c of soft) sum.push(sum.at(-1) + c);
    return (k) => { const x = Math.min(1, Math.max(0, k)) * sum[N], i = Math.min(N, Math.max(1, sum.findIndex((c) => c >= x - 1e-9))); return (i - 1 + (x - sum[i - 1]) / (sum[i] - sum[i - 1])) / N; };
  })();
  for (let i = 0; i <= N; i += N / 10) { log(`s ${(i / N).toFixed(1)}: гиря ${say(circle(i / N).c.sub(M))}`); for (const k of SIDES) log('   ' + text(k, table[i][k])); }
  for (const k of SIDES) log(`${k}: ближе всего к голове ${(Math.min(...table.flatMap((o) => o[k].gaps)) * 1000).toFixed(0)} мм, запястье ${Math.min(...table.map((o) => o[k].arm.hand)).toFixed(0)}…${Math.max(...table.map((o) => o[k].arm.hand)).toFixed(0)}, вбок ${Math.min(...table.map((o) => o[k].arm.deviation)).toFixed(0)}…${Math.max(...table.map((o) => o[k].arm.deviation)).toFixed(0)}, локоть за шаг до ${cm(Math.max(...table.slice(1).map((o, i) => o[k].elbow.distanceTo(table[i][k].elbow))))} см`);
  return {
    M, H, C, table, bell, want, look, text, rest, settle, pace,
    /** Поставить руки и гирю: s — место на половине круга, side — 1 справа, −1 слева. */
    at(s, side = 1) {
      const B = circle(s), P = {}, x = Math.min(N - 1e-6, Math.max(0, s * N)), i = Math.floor(x);
      rest(s);
      for (const k of SIDES) P[k] = settle(k, blend(table[i][k].arm, table[i + 1][k].arm, x - i), want(k, B, V(0, 0, 0)));
      if (side > 0) return { hold: P, bell: B };
      const { r, l } = b.arm;
      b.arm.r = mirrored(l); b.arm.l = mirrored(r);
      return { hold: { r: flip(P.l), l: flip(P.r) }, bell: { ...B, c: flip(B.c), p: flip(B.p), q: flipQ(B.q), d: flip(B.d) } };
    },
  };
}

/**
 * Разгибание рук над головой из положения за головой (s = 1 у круга R): v от 0 до 1. elbow — [[v, [x, y, z]], …] — где правый локоть от середины плеч; angle(v) — наклон предплечья: 0 — назад, 90 — вверх, °; tip(v) — куда смотрит шар.
 * Середина между кистями — на конце предплечий. Руки одинаковые. Возвращает (v) → { hold, bell }.
 */
export function overhead(b, log, R, { elbow, angle, tip, reach = 0.304, move = [4, 12], N = 30 }) {
  const E = [0, 1, 2].map((i) => curve(elbow.map(([v, p]) => [v, p[i]]))), at = (v) => V(...E.map((f) => f(v))), rest = () => Object.assign(b.arm.r, { protraction: move[0], elevation: move[1] });
  const end = (v) => { const e = at(v), a = rad(angle(v)); return V(0, e.y + reach * Math.sin(a), e.z - reach * Math.cos(a)); }, miss = V(0, R.C.y(1), R.C.z(1)).sub(end(0)), turn = R.C.tip(1) - tip(0); // внизу гиря ровно там, куда её привёл круг
  const bell = (v) => R.bell(end(v).addScaledVector(miss, 1 - v), tip(v) + turn * (1 - v), 0);
  R.at(1);
  const first = { ...b.arm.r, quat: b.arm.r.quat.clone() }, table = [];
  for (let i = 0; i <= N; i++) { rest(); const w = R.want('r', bell(i / N), at(i / N)); for (let k = 0; k < (i ? 2 : 6); k++) b.reach('r', w.errors, { iters: 80, wrist: 0, stiff: 1.2, calm: 0.02 }); table.push(R.look('r', w)); }
  // нижнее положение — ровно то, в которое приходит круг
  const from = table[0].arm;
  log(`за головой: круг и разгибание расходятся на ${(2 * deg(Math.acos(Math.min(1, Math.abs(first.quat.dot(from.quat)))))).toFixed(1)}°, гиря сдвинута на ${cm(miss.length())} см и ${turn.toFixed(0)}°`);
  for (let i = 0; i <= N * 0.3; i++) table[i].arm = blend(table[i].arm, first, 1 - s5(i / (N * 0.3)));
  for (let i = 0; i <= N; i += N / 5) log(`вверх ${(i / N).toFixed(1)}: гиря ${say(bell(i / N).c.sub(R.M))}, ${R.text('r', table[i])}`);
  return (v) => {
    const B = bell(v), x = Math.min(N - 1e-6, Math.max(0, v * N)), i = Math.floor(x), P = R.settle('r', blend(table[i].arm, table[i + 1].arm, x - i), R.want('r', B, V(0, 0, 0)));
    b.mirror('r', ['arm']);
    return { hold: { r: P, l: flip(P) }, bell: B };
  };
}
/** Гиря для tracks.bell: середина рукояти и поворот. */
export const track = ({ p, q }) => [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
