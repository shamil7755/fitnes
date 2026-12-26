// Руки, сложенные перед грудью: правая — в кулаке, левая накрывает его ладонью и обхватывает пальцами.
// Как лежит одна кисть на другой, находит расчёт: пальцы сгибаются, пока не лягут на кулак, и не заходят в него.
import * as THREE from 'three';
import { V, rad } from './kit.mjs';
import { flip } from './body.mjs';
import { gripFor } from './grip.mjs';
import { minimize } from './solve.mjs';

const HAND = '(hand|index_0\\d|middle_0\\d|ring_0\\d|little_0\\d|thumb_0\\d)', FINGERS = ['index', 'middle', 'ring', 'little'];
/** Оси кисти в позе покоя (рука висит, ладонь вперёд): куда смотрят пальцы, тыльная сторона, большой палец. */
const AXES = (() => { const f = V(-0.2, -0.95, 0.24).normalize(), b = V(-0.162, -0.26, -0.952); b.addScaledVector(f, -b.dot(f)).normalize(); return { f, b, t: b.clone().cross(f) }; })();

/** Расстояние до поверхности (минус — внутри) на сетке с шагом h: поверхность — треугольники P, F. */
function field(P, F, h = 0.0025, pad = 0.02) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i] - pad); hi[i % 3] = Math.max(hi[i % 3], P[i] + pad); }
  const n = lo.map((v, k) => Math.ceil((hi[k] - v) / h) + 1), at = (x, y, z) => (z * n[1] + y) * n[0] + x, D = new Float32Array(n[0] * n[1] * n[2]).fill(pad);
  const tri = new THREE.Triangle(), p = V(0, 0, 0), q = V(0, 0, 0), cross = new Map();
  for (let i = 0; i < F.length; i += 3) {
    const [a, b, c] = [tri.a, tri.b, tri.c].map((v, k) => v.fromArray(P, F[i + k] * 3)), from = [], to = [];
    for (let k = 0; k < 3; k++) { const m = [a, b, c].map((v) => v.getComponent(k)); from.push(Math.max(0, Math.floor((Math.min(...m) - pad - lo[k]) / h))); to.push(Math.min(n[k] - 1, Math.ceil((Math.max(...m) + pad - lo[k]) / h))); }
    for (let z = from[2]; z <= to[2]; z++) for (let y = from[1]; y <= to[1]; y++) for (let x = from[0]; x <= to[0]; x++) {
      p.set(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h);
      const d = tri.closestPointToPoint(p, q).distanceTo(p), k = at(x, y, z);
      if (d < D[k]) D[k] = d;
    }
    // где прямые вдоль x пересекают поверхность и в какую сторону: по ним видно, что внутри
    const nx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y);
    if (Math.abs(nx) < 1e-14) continue;
    for (let z = from[2]; z <= to[2]; z++) for (let y = from[1]; y <= to[1]; y++) {
      const py = lo[1] + y * h + 1.3e-6, pz = lo[2] + z * h + 2.1e-6, u = ((py - a.y) * (c.z - a.z) - (pz - a.z) * (c.y - a.y)) / nx, v = ((b.y - a.y) * (pz - a.z) - (b.z - a.z) * (py - a.y)) / nx;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const k = z * n[1] + y;
      (cross.get(k) ?? cross.set(k, []).get(k)).push([a.x + u * (b.x - a.x) + v * (c.x - a.x), nx > 0 ? 1 : -1]);
    }
  }
  for (const [k, list] of cross) {
    list.sort((a, b) => a[0] - b[0]);
    let e = 0, inside = 0;
    for (let x = 0; x < n[0]; x++) { while (e < list.length && list[e][0] < lo[0] + x * h) { inside -= list[e][1]; e++; } if (inside > 0) D[k * n[0] + x] *= -1; }
  }
  return (v) => {
    const c = [0, 1, 2].map((k) => (v.getComponent(k) - lo[k]) / h), i = c.map(Math.floor);
    if (i.some((a, k) => a < 0 || a >= n[k] - 1)) return pad;
    const [fx, fy, fz] = c.map((a, k) => a - i[k]);
    let s = 0;
    for (let e = 0; e < 8; e++) { const [x, y, z] = [e & 1, (e >> 1) & 1, e >> 2]; s += D[at(i[0] + x, i[1] + y, i[2] + z)] * (x ? fx : 1 - fx) * (y ? fy : 1 - fy) * (z ? fz : 1 - fz); }
    return s;
  };
}

/**
 * Кулак и ладонь на нём: { fist, palm, rel } — углы пальцев правой и левой кисти и место левой кисти в осях правой.
 */
export function claspOf(fig, log) {
  if (fig._clasp) return fig._clasp;
  const { grip: fist } = gripFor(fig, 0.009, 8), J = (n) => fig.rig.index.get(n);
  Object.assign(fist, { thumb_01: { flexion: 4, abduction: 4, rotation: 11 }, thumb_02: { flexion: 14 }, thumb_03: { flexion: 28 } });
  // правая кисть в кулаке, вместе с запястьем, — в её собственных осях
  const right = fig.select(new RegExp(`^(${HAND.slice(1, -1)}|radius|radius_ease\\d)_r$`), (p) => p[1] < 0.87), at = new Int32Array(fig.count).fill(-1), F = [];
  right.ids.forEach((v, i) => { at[v] = i; });
  for (let i = 0; i < fig.index.length; i += 3) { const t = [0, 1, 2].map((k) => at[fig.index[i + k]]); if (t.every((k) => k >= 0)) F.push(...t); }
  const local = (world, part, name) => { const { P } = fig.surface(world, part), m = world[J(name)].clone().invert(), v = V(0, 0, 0); for (let i = 0; i < P.length; i += 3) v.fromArray(P, i).applyMatrix4(m).toArray(P, i); return P; };
  const dist = field(local(fig.pose(Object.fromEntries(Object.entries(fist).map(([k, a]) => [k + '_r', a]))).world, right, 'hand_r'), F);
  // левая кисть: участки, которые должны лечь на кулак
  const left = fig.select(new RegExp(`^${HAND}_l$`), undefined, 0.6), own = left.ids.map((v) => { let b = 0; for (let k = 1; k < 4; k++) if (fig.W[v * 4 + k] > fig.W[v * 4 + b]) b = k; return fig.rig.joints[fig.J[v * 4 + b]].name.slice(0, -2); });
  const groups = {};
  own.forEach((n, i) => { (groups[n] ??= []).push(i); });
  const L = Object.fromEntries(Object.entries(AXES).map(([k, v]) => [k, flip(v)]));
  // начало: ладонь смотрит на костяшки, пальцы — на тыльную сторону кулака, большие пальцы рядом
  const basis = (f, b, t) => new THREE.Matrix4().makeBasis(f, b, t), M0 = basis(AXES.b, AXES.f, AXES.t).multiply(basis(L.f, L.b, L.t).invert());
  const names = FINGERS.flatMap((f) => [1, 2, 3].map((k) => `${f}_0${k}`)), start = FINGERS.flatMap(() => [48, 38, 18]);
  const fingers = (x) => ({
    ...Object.fromEntries(names.map((n, i) => [n, { flexion: x[6 + i], ...(n.endsWith('1') ? { spread: x[18 + Math.floor(i / 3)] } : {}) }])),
    thumb_01: { flexion: x[22], abduction: x[23], rotation: x[24] }, thumb_02: { flexion: x[25] }, thumb_03: { flexion: x[26] },
  });
  const place = (x) => new THREE.Matrix4().makeTranslation(...V(0, 0, 0).addScaledVector(AXES.f, x[0]).addScaledVector(AXES.b, x[1]).addScaledVector(AXES.t, x[2])).multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(x[3]), rad(x[4]), rad(x[5]))))).multiply(M0);
  const gaps = (x) => {
    const P = local(fig.pose(Object.fromEntries(Object.entries(fingers(x)).map(([k, a]) => [k + '_l', a]))).world, left, 'hand_l'), m = place(x), v = V(0, 0, 0), d = new Float32Array(left.ids.length);
    for (let i = 0; i < d.length; i++) d[i] = dist(v.fromArray(P, i * 3).applyMatrix4(m)) * 1000;
    return d;
  };
  const x0 = [0.135, -0.062, 0.004, 0, 0, 0, ...start, 2, -2, -6, -10, 0, 25, 11, 10, 20];
  const near = (d, list, k = 5) => { const s = list.map((i) => d[i]).sort((a, b) => a - b).slice(0, k); return s.reduce((a, v) => a + v, 0) / k; };
  const cost = (x) => {
    const d = gaps(x), e = [near(d, groups.hand, 24) * 0.9];
    for (const f of FINGERS) for (const k of [1, 2, 3]) e.push(near(d, groups[`${f}_0${k}`]) * [0.25, 0.6, 0.8][k - 1]);
    for (const k of [2, 3]) e.push(near(d, groups[`thumb_0${k}`]) * 0.5);
    // внутрь кулака заходить нельзя
    for (const list of Object.values(groups)) { let s = 0; for (const i of list) if (d[i] < -0.6) s += (d[i] + 0.6) ** 2; e.push(Math.sqrt(s + 1e-9) * 1.6); }
    x.forEach((v, i) => e.push((v - x0[i]) * (i < 3 ? 60 : i < 6 ? 0.06 : i < 18 ? 0.018 : i < 22 ? 0.15 : 0.03)));
    // соседние пальцы согнуты похоже: ни один не торчит и не скручен в кольцо
    for (let i = 6; i < 15; i++) e.push((x[i] - x[i + 3]) * 0.07);
    for (let i = 18; i < 21; i++) e.push((x[i] - x[i + 1] - 4) * 0.25);
    return e;
  };
  const lim = [[0.1, 0.17], [-0.12, 0], [-0.05, 0.05], ...Array(3).fill([-40, 40]), ...FINGERS.flatMap(() => [[-5, 95], [0, 100], [0, 65]]), ...Array(4).fill([-14, 14]), [-20, 40], [-5, 55], [-15, 35], [-5, 55], [-5, 65]];
  let r = minimize(x0, cost, lim, { h: 0.0008, iters: 6 });
  // длины — в метрах, углы — в градусах: шаг производной свой, поэтому углы считаются отдельно крупнее
  const scale = x0.map((_, i) => (i < 3 ? 1e-3 : 1)), un = (y) => y.map((v, i) => v * scale[i]);
  r = minimize(r.x.map((v, i) => v / scale[i]), (y) => cost(un(y)), lim.map((l, i) => l.map((v) => v / scale[i])), { h: 0.05, iters: 120 });
  const x = un(r.x), d = gaps(x);
  log?.(`сложенные руки: ладонь до кулака ${near(d, groups.hand, 24).toFixed(1)} мм, пальцы ${FINGERS.map((f) => [1, 2, 3].map((k) => near(d, groups[`${f}_0${k}`]).toFixed(1)).join('/')).join(' ')}, большой ${[2, 3].map((k) => near(d, groups[`thumb_0${k}`]).toFixed(1)).join('/')}, глубже всего ${Math.min(...d).toFixed(1)} мм`);
  log?.(`   углы: ${names.map((n, i) => x[6 + i].toFixed(0)).join(' ')} | разведение ${x.slice(18, 22).map((v) => v.toFixed(0)).join(' ')} | большой ${x.slice(22).map((v) => v.toFixed(0)).join(' ')} | сдвиг ${x.slice(0, 3).map((v) => (v * 100).toFixed(1)).join(' ')} см, поворот ${x.slice(3, 6).map((v) => v.toFixed(0)).join(' ')}°`);
  return (fig._clasp = { fist, palm: fingers(x), rel: place(x) });
}

const ARM = ['flexion', 'abduction', 'rotation', 'elbow', 'supination', 'hand', 'deviation'], LIM = [[-200, 200], [-200, 200], [-200, 200], [20, 145], [-170, 5], [-45, 45], [-20, 28]];
/**
 * Сложить руки: середина сложенных кистей — в точке p, локти смотрят в сторону pole (для правой руки, у левой — отражение).
 * Поворот кистей подбирается сам: такой, при котором запястья прямее всего, а локти стоят одинаково. Плечи и корпус остаются на месте.
 */
export function clasp(b, { p, pole = V(-0.45, -1, 0.1), turn = [0, 0, 0] }, log) {
  const { fig } = b, C = claspOf(fig, log), J = (n) => b.id(n), rel = new THREE.Quaternion().setFromRotationMatrix(C.rel), mid = AXES.f.clone().multiplyScalar(0.098).addScaledVector(AXES.t, 0.02), sides = ['r', 'l'];
  b.fingers.r = C.fist; b.fingers.l = C.palm;
  // начало: предплечья идут снизу-сбоку вперёд и внутрь, большие пальцы сверху
  const f = V(0.7, 0.45, 0.54).normalize(), t = V(0, 0.77, -0.64), bk = f.clone().cross(t).normalize(), M = (a, c, d) => new THREE.Matrix4().makeBasis(a, c, d);
  const Q0 = new THREE.Quaternion().setFromRotationMatrix(M(f, bk, bk.clone().cross(f)).multiply(M(AXES.f, AXES.b, AXES.t).invert()));
  const first = { r: { ...b.arm.r }, l: { ...b.arm.l } }, want = (x) => {
    const Qr = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(x[14]), rad(x[15]), rad(x[16]))).multiply(Q0), Pr = p.clone().sub(mid.clone().applyQuaternion(Qr));
    return { r: { p: Pr, q: Qr }, l: { p: V(0, 0, 0).setFromMatrixPosition(C.rel).applyQuaternion(Qr).add(Pr), q: Qr.clone().multiply(rel) } };
  };
  const set = (x) => sides.forEach((s, k) => { b.arm[s] = { ...first[s], quat: new THREE.Quaternion(), fixed: undefined, ...Object.fromEntries(ARM.map((n, i) => [n, x[k * 7 + i]])) }; });
  const cost = (x) => {
    set(x);
    const w = b.world(), g = want(x), e = [], el = {};
    for (const s of sides) {
      const m = w[J('hand_' + s)], q = new THREE.Quaternion().setFromRotationMatrix(m).invert().premultiply(g[s].q), k = q.w < 0 ? -2 : 2, wr = V(0, 0, 0).setFromMatrixPosition(m), sh = fig.joint(w, 'upper_arm_' + s);
      el[s] = fig.joint(w, 'forearm_' + s);
      e.push((wr.x - g[s].p.x) * 1000, (wr.y - g[s].p.y) * 1000, (wr.z - g[s].p.z) * 1000, q.x * k * 57, q.y * k * 57, q.z * k * 57);
      const l = wr.clone().sub(sh).normalize(), d = (s === 'r' ? pole : flip(pole)).clone(), o = el[s].clone().sub(sh);
      d.addScaledVector(l, -d.dot(l)).normalize(); o.addScaledVector(l, -o.dot(l)).normalize();
      e.push(o.dot(l.clone().cross(d)) * 6);
      const a = b.arm[s];
      e.push(a.hand * 0.12, a.deviation * 0.16, (a.supination + 85) * 0.02);
    }
    const o = flip(el.l).sub(el.r);
    e.push(o.y * 60, o.z * 60, o.x * 60, (x[14] - turn[0]) * 0.02, (x[15] - turn[1]) * 0.02, (x[16] - turn[2]) * 0.02);
    return e;
  };
  const arm0 = [35, 8, -35, 105, -90, 0, 0], r = minimize([...arm0, ...arm0, ...turn], cost, [...LIM, ...LIM, [-70, 70], [-70, 70], [-70, 70]], { h: 0.02, iters: 200 });
  set(r.x);
  const g = want(r.x), out = sides.map((s) => { const miss = b.joint('hand_' + s).distanceTo(g[s].p) * 1000, a = b.arm[s], text = `локоть ${a.elbow.toFixed(0)}, кисть ${a.hand.toFixed(0)}/${a.deviation.toFixed(0)}, поворот ${a.supination.toFixed(0)}`; b.rebase(s); return `${s}: ${text}, не достаёт ${miss.toFixed(1)} мм, довёрнута на ${b.plant(s, g[s].q).toFixed(1)}°, локоть ${b.joint('forearm_' + s).toArray().map((v) => (v * 100).toFixed(0)).join(' ')}`; });
  log?.(`   ${out.join('; ')}; поворот ${r.x.slice(14).map((v) => v.toFixed(0)).join(' ')}`);
  return r;
}
export { AXES };
