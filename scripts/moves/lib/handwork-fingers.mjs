// Пальцы, подогнанные под необычные предметы: толстую рукоять, ступицу блина, резинку на кончиках.
// Все точки — в осях правой кисти (начало — запястье), углы подбираются один раз.
import * as THREE from 'three';
import { GRIP, V, rad, round } from './kit.mjs';
import { minimize } from './solve.mjs';
import { FINGERS, axes, skin } from './grips-fingers.mjs';

const NAMES = FINGERS.flatMap((f) => [1, 2, 3].map((k) => `${f}_0${k}`)), THUMB = ['thumb_01', 'thumb_02', 'thumb_03'];
const FLEX_LIM = FINGERS.flatMap(() => [[-20, 92], [0, 105], [-5, 72]]), THUMB_LIM = [[-20, 45], [-8, 58], [-18, 42], [-8, 60], [-8, 60]];
/** 12 сгибов пальцев, 5 углов большого и, если есть, 4 разведения → углы суставов. */
export const fingersOf = (x, fan) => ({
  ...Object.fromEntries(NAMES.map((n, i) => [n, i % 3 ? { flexion: x[i] } : { flexion: x[i], spread: fan[i / 3] }])),
  thumb_01: { flexion: x[12], abduction: x[13], rotation: x[14] }, thumb_02: { flexion: x[15] }, thumb_03: { flexion: x[16] },
});
/** Кожа фаланг в осях кисти при таких углах пальцев: имя → числа подряд. В joints, если он дан, кладутся места последних суставов. */
export function phalanges(fig, angles, step = 2, joints = null) {
  const { world } = fig.pose(angles), inv = world[fig.rig.index.get('hand_r')].clone().invert(), out = {}, v = V(0, 0, 0);
  if (joints) for (const f of [...FINGERS, 'thumb']) joints[f] = V(0, 0, 0).setFromMatrixPosition(world[fig.rig.index.get(f + '_03_r')]).applyMatrix4(inv);
  for (const [k, p] of Object.entries(skin(fig, step))) { const { P } = fig.surface(world, p); for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv); P[i] = v.x; P[i + 1] = v.y; P[i + 2] = v.z; } out[k] = P; }
  return out;
}
const least = (P, f) => { let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, f(P[i], P[i + 1], P[i + 2])); return m; };
/** От кожи до цилиндра радиуса r с осью через c вдоль d, мм. */
export const toRod = (P, c, d, r) => (Math.sqrt(least(P, (x, y, z) => { const a = x - c.x, b = y - c.y, e = z - c.z, k = a * d.x + b * d.y + e * d.z; return a * a + b * b + e * e - k * k; })) - r) * 1000;

/**
 * Кулак на толстой рукояти радиуса r (м): место рукояти в ладони подбирается вместе с пальцами, поэтому она никуда не вдавлена глубоко. slant — наискось, °.
 * Возвращает { grip, offset, slant } для Body.
 */
export function thickFist(fig, r, slant, log) {
  const A = axes(fig, slant), fan = FINGERS.map((f) => GRIP[f + '_01'].spread ?? 0), k = 0.014 / (0.6 * r + 0.4 * 0.014);
  const x0 = [...NAMES.map((n) => GRIP[n].flexion * k), 0, 34, 6, 14, 24, 0, 0], home = A.offset.clone().addScaledVector(A.out, r - 0.014 + 0.004);
  const look = (x) => { const c = home.clone().addScaledVector(A.out, x[17] / 1000).addScaledVector(A.tip, x[18] / 1000), P = phalanges(fig, fingersOf(x, fan)); return { c, gap: Object.fromEntries(Object.entries(P).map(([n, p]) => [n, toRod(p, c, A.along, r)])) }; };
  const { x, cost } = minimize(x0, (x) => {
    const { gap } = look(x), e = [(gap.hand + 3) * (gap.hand < -3 ? 1.6 : 0.8)];
    for (const f of FINGERS) for (const [j, w, t] of [[1, 0.35, -1.5], [2, 0.8, -2.5], [3, 1, -2.5]]) { const d = gap[`${f}_0${j}`] - t; e.push(d < 0 ? d * 1.6 : d * w); }
    for (const [n, w, t] of [[THUMB[0], 0, -3], [THUMB[1], 0.8, -2.5], [THUMB[2], 1, -2.5]]) { const d = gap[n] - t; e.push(d < 0 ? d * 1.6 : d * w); }
    return [...e, ...x.map((v, i) => (v - x0[i]) * (i < 12 ? 0.05 : i < 17 ? 0.04 : 0.02))];
  }, [...FLEX_LIM, ...THUMB_LIM, [-12, 20], [-25, 40]], { h: 0.15, iters: 80 });
  const { c, gap } = look(x);
  log?.(`кулак на рукояти ${(r * 2000).toFixed(0)} мм: ошибка ${Math.sqrt(cost).toFixed(1)}, рукоять из ладони на ${x[17].toFixed(1)}, к кончикам на ${x[18].toFixed(1)} мм, ладонь ${gap.hand.toFixed(1)}; ${FINGERS.map((f, i) => `${x.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(0)).join('/')} (${[1, 2, 3].map((j) => gap[`${f}_0${j}`].toFixed(1)).join(' ')})`).join(', ')}; большой ${x.slice(12, 17).map((v) => v.toFixed(0)).join('/')} (${THUMB.map((n) => gap[n].toFixed(1)).join(' ')})`);
  return { grip: fingersOf(x, fan), offset: c.toArray(), slant };
}

/**
 * Захват кончиками пальцев короткого круглого выступа сверху: четыре пальца с одной стороны, большой с другой, ладонь над ним.
 * r, high — радиус и высота выступа, m; under — насколько кончики не достают до плоскости, из которой он выходит, мм; x0 — с чего начинать (сгибы пальцев, большой палец).
 * step — через сколько ° вокруг выступа стоят пальцы, evenly — насколько это важно; toe — на сколько ° большой палец смещён от точки напротив их середины; from — готовое начало (x прошлого подбора); tilt — на сколько ° отвес отвёрнут от пальцев в сторону ладони, center — где середина основания: [к кончикам, из ладони, к мизинцу], мм — с этих мест подбор начинается.
 * Возвращает { grip, offset, slant, up, front }: offset — середина основания выступа, up и front (от большого пальца к остальным) — направления в осях кисти.
 */
export function pinchHub(fig, { r, high, under = 3, press = 2.4, step = 27, toe = 0, evenly = 0.12, tilt = 57, fan = [-9, -2, 5, 12], fingers, thumb, center = [99, 57, -28], from = null }, log) {
  const A = axes(fig, 0), mid = V(0, 0, 0), TIPS = FINGERS.map((f) => f + '_03');
  const frame = (x) => {
    const a = rad(x[21]), s = rad(x[22]), down = A.tip.clone().multiplyScalar(Math.cos(a) * Math.cos(s)).addScaledVector(A.out, Math.sin(a) * Math.cos(s)).addScaledVector(A.along, Math.sin(s)).normalize();
    const front = A.out.clone().negate().addScaledVector(down, A.out.dot(down)).normalize(), side = down.clone().cross(front); // front — туда, где четыре пальца
    if (side.dot(A.along) < 0) side.negate();
    return { up: down.clone().negate(), down, front, side, c: mid.clone().addScaledVector(A.tip, x[23] / 1000).addScaledVector(A.out, x[24] / 1000).addScaledVector(A.along, x[25] / 1000) };
  };
  const look = (x) => {
    const F = frame(x), P = phalanges(fig, fingersOf(x, x.slice(17, 21))), out = {};
    for (const [n, p] of Object.entries(P)) {
      let gap = Infinity, low = Infinity, where = 0;
      for (let i = 0; i < p.length; i += 3) {
        const X = p[i] - F.c.x, Y = p[i + 1] - F.c.y, Z = p[i + 2] - F.c.z, h = X * F.up.x + Y * F.up.y + Z * F.up.z, f = X * F.front.x + Y * F.front.y + Z * F.front.z, s = X * F.side.x + Y * F.side.y + Z * F.side.z, q = Math.hypot(f, s) - r;
        const d = h > high ? (q > 0 ? Math.hypot(q, h - high) : h - high) : Math.max(q, h - high);
        if (d < gap) { gap = d; where = Math.atan2(s, f); }
        low = Math.min(low, h);
      }
      out[n] = { gap: gap * 1000, low: low * 1000, where: where * 180 / Math.PI };
    }
    return { F, P, out };
  };
  const x0 = from ?? [...fingers.flat(), ...thumb, ...fan, tilt, 0, ...center];
  const { x, cost } = minimize(x0, (x) => {
    const { out } = look(x), e = [];
    TIPS.forEach((n, i) => { const o = out[n]; e.push(o.gap + press, (o.low - under) * (o.low < under ? 1 : 0.35), (o.where - (i - 1.5) * step) * evenly); });
    const t = out.thumb_03, w = t.where < 0 ? t.where + 360 : t.where;
    e.push(t.gap + press, (t.low - under) * (t.low < under ? 1 : 0.35), (w - 180 - toe) * evenly);
    for (const n of ['hand', ...FINGERS.flatMap((f) => [f + '_01', f + '_02']), 'thumb_01', 'thumb_02']) e.push(Math.min(0, out[n].gap - 2) * 1.4);
    // соседние пальцы не проходят друг сквозь друга и сгибаются похоже
    for (let j = 1; j < 4; j++) for (const [k, q] of [[0, 0.06], [1, 0.05], [2, 0.05]]) e.push((x[j * 3 + k] - x[j * 3 - 3 + k] - (x0[j * 3 + k] - x0[j * 3 - 3 + k])) * q);
    return [...e, ...x.map((v, i) => (v - x0[i]) * (i < 12 ? 0.05 : i < 17 ? 0.04 : i < 21 ? 0.1 : i < 23 ? 0.08 : 0.01))];
  }, [...FLEX_LIM, ...THUMB_LIM, ...FINGERS.map(() => [-22, 24]), [-20, 90], [-30, 30], [20, 200], [-40, 120], [-80, 60]], { h: 0.15, iters: 120 });
  const { F, out } = look(x);
  log?.(`захват выступа ${(r * 2000).toFixed(0)}×${(high * 1000).toFixed(0)} мм: ошибка ${Math.sqrt(cost).toFixed(1)}, отвес от пальцев на ${x[21].toFixed(0)}°, вбок на ${x[22].toFixed(0)}°, середина от запястья ${x.slice(23, 26).map((v) => v.toFixed(0)).join(' ')} мм; ${FINGERS.map((f, i) => `${x.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(0)).join('/')} веер ${x[17 + i].toFixed(0)} (кожа ${out[f + '_03'].gap.toFixed(1)}, низ ${out[f + '_03'].low.toFixed(1)}, на ${out[f + '_03'].where.toFixed(0)}°)`).join(', ')}; большой ${x.slice(12, 17).map((v) => v.toFixed(0)).join('/')} (кожа ${out.thumb_03.gap.toFixed(1)}, низ ${out.thumb_03.low.toFixed(1)}, на ${out.thumb_03.where.toFixed(0)}°); остальное не ближе ${['hand', ...FINGERS.flatMap((f) => [f + '_01', f + '_02']), 'thumb_01', 'thumb_02'].map((n) => `${n} ${out[n].gap.toFixed(0)}`).join(', ')}`);
  return { grip: fingersOf(x, x.slice(17, 21)), offset: F.c.toArray(), slant: 0, up: F.up, front: F.front, x };
}

/**
 * Пальцы раскрываются «чашей»: середины последних фаланг всех пяти стоят на окружности, которая растёт, а сами фаланги смотрят от ладони — на них держится резинка.
 * closed и open — кисть со сведёнными и раскрытыми пальцами, к которой они стремятся: { fingers, thumb, fan, tilt, center } (см. pinchHub); radii — радиус окружности в этих положениях, м;
 * steps — через сколько ° на ней стоят четыре пальца (большой — напротив них); lean — насколько фаланги могут наклоняться к её середине, °.
 * Возвращает fingers(v): v — от 0 (сведены) до 1 (раскрыты).
 */
export function cupping(fig, { closed, open, radii, steps, lean = 24, n = 6 }, log) {
  const pack = (o) => [...o.fingers.flat(), ...o.thumb, ...o.fan, o.tilt, 0, ...o.center], from = pack(closed), goal = pack(open), like = (v) => from.map((a, k) => a + (goal[k] - a) * v);
  const A = axes(fig, 0), TIPS = [...FINGERS, 'thumb'], rows = [], mean = (P) => { const c = V(0, 0, 0); for (let i = 0; i < P.length; i += 3) { c.x += P[i]; c.y += P[i + 1]; c.z += P[i + 2]; } return c.multiplyScalar(3 / P.length); };
  const look = (x) => {
    const a = rad(x[21]), s = rad(x[22]), down = A.tip.clone().multiplyScalar(Math.cos(a) * Math.cos(s)).addScaledVector(A.out, Math.sin(a) * Math.cos(s)).addScaledVector(A.along, Math.sin(s)).normalize(), front = A.out.clone().negate().addScaledVector(down, A.out.dot(down)).normalize(), side = down.clone().cross(front);
    if (side.dot(A.along) < 0) side.negate();
    const c = V(0, 0, 0).addScaledVector(A.tip, x[23] / 1000).addScaledVector(A.out, x[24] / 1000).addScaledVector(A.along, x[25] / 1000), J = {}, P = phalanges(fig, fingersOf(x, x.slice(17, 21)), 2, J);
    return TIPS.map((f) => {
      const m = mean(P[f + '_03']), d = m.clone().sub(J[f]).normalize(), p = m.sub(c), u = p.dot(front), w = p.dot(side), q = Math.hypot(u, w), k = 180 / Math.PI;
      return { r: q * 1000, at: Math.atan2(w, u) * k, high: -p.dot(down) * 1000, tip: Math.asin(d.dot(down)) * k, lean: Math.asin(-(d.dot(front) * u + d.dot(side) * w) / q) * k, askew: Math.asin((d.dot(side) * u - d.dot(front) * w) / q) * k };
    });
  };
  for (let i = 0; i <= n; i++) {
    const v = i / n, R = (radii[0] + (radii[1] - radii[0]) * v) * 1000, step = steps[0] + (steps[1] - steps[0]) * v, now = like(v), was = rows[i - 1], before = like(v - 1 / n);
    const { x, cost } = minimize(was ? was.map((a, k) => a + now[k] - before[k]) : from, (x) => {
      const e = [];
      look(x).forEach((o, k) => { let d = o.at - (k < 4 ? (k - 1.5) * step : 180); d -= Math.round(d / 360) * 360; e.push(o.r - R, rad(d) * R * 0.6, o.high * 0.5, Math.max(0, o.lean - lean) * 0.4, o.askew * 0.12); });
      return [...e, ...x.map((a, k) => (a - now[k]) * (k < 12 ? 0.1 : k < 17 ? 0.07 : k < 21 ? 0.1 : k < 23 ? 0.03 : 0.02))];
    }, [...FLEX_LIM, ...THUMB_LIM, ...FINGERS.map(() => [-24, 26]), [-20, 110], [-30, 30], [0, 200], [-40, 140], [-90, 60]], { h: 0.15, iters: 80 });
    rows.push(x);
    log?.(`чаша ${v.toFixed(2)}: ошибка ${Math.sqrt(cost).toFixed(1)}, ось от пальцев на ${x[21].toFixed(0)}°; ${look(x).map((o, k) => `${TIPS[k]} ${(k < 4 ? x.slice(k * 3, k * 3 + 3) : x.slice(12, 17)).map((a) => a.toFixed(0)).join('/')}${k < 4 ? ` веер ${x[17 + k].toFixed(0)}` : ''} (${o.r.toFixed(0)} мм на ${o.at.toFixed(0)}°, выше на ${o.high.toFixed(0)}, внутрь на ${o.lean.toFixed(0)}°, вбок на ${o.askew.toFixed(0)}°)`).join(', ')}`);
  }
  return (v) => {
    const t = Math.min(n - 1e-6, Math.max(0, v * n)), i = Math.floor(t), k = t - i, at = (j) => rows[Math.min(n, Math.max(0, j))];
    const x = rows[0].map((_, j) => { const [a, b, c, d] = [at(i - 1)[j], at(i)[j], at(i + 1)[j], at(i + 2)[j]]; return b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a))); });
    return fingersOf(x, x.slice(17, 21));
  };
}

// ---------- кончик пальца как опора для резинки (снаряд band, см. lib/bands-ring.mjs) ----------
const ANGLES = 24;
/** Выпуклая оболочка точек [x, z]. */
function hullOf(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
/** От нуля до оболочки в сторону [dx, dz]. */
function toHull(h, dx, dz) {
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length], ex = b[0] - a[0], ez = b[1] - a[1], d = dx * ez - dz * ex;
    if (Math.abs(d) < 1e-12) continue;
    const t = (a[0] * ez - a[1] * ex) / d, u = (a[0] * dz - a[1] * dx) / d;
    if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9) return t;
  }
  return 0;
}
/**
 * Место для резинки на последней фаланге правой руки: above — от кончика до середины резинки, reach — на сколько вверх и вниз снята кожа, м. Годится для strap из lib/bands-ring.mjs:
 * strap('tip', ['index', 'middle', 'ring', 'little', 'thumb'].map((f) => tipRing(b, f)), { width: 0.007 })
 */
export function tipRing(b, finger, { above = 0.011, reach = 0.006, rows = 5 } = {}) {
  const { fig } = b, bone = `${finger}_03_r`, id = b.id(bone), step = (reach * 2) / (rows - 1), part = b.patch(`tip ${finger}`, new RegExp(`^${finger}_0[23]_r$`));
  const at0 = new Int32Array(fig.count).fill(-1), faces = [];
  part.ids.forEach((v, i) => { at0[v] = i; });
  for (let i = 0; i < fig.index.length; i += 3) { const t = [0, 1, 2].map((k) => at0[fig.index[i + k]]); if (t.every((v) => v >= 0)) faces.push(...t); }
  const w0 = b.world(), J = b.joint(bone, w0), back = J.clone().sub(b.joint(`${finger}_02_r`, w0)).normalize(), { P } = fig.surface(w0, part), v = V(0, 0, 0), all = [];
  for (let i = 0; i < P.length; i += 3) all.push(V(P[i], P[i + 1], P[i + 2]));
  // ось фаланги: от сустава к середине самых дальних точек
  let y = back.clone();
  for (let k = 0; k < 4; k++) { const far = Math.max(...all.map((p) => v.copy(p).sub(J).dot(y))), end = all.filter((p) => v.copy(p).sub(J).dot(y) > far - 0.005), c = V(0, 0, 0); end.forEach((p) => c.add(p)); y = c.multiplyScalar(1 / end.length).sub(J).normalize(); }
  const tip = J.clone().addScaledVector(y, Math.max(...all.map((p) => v.copy(p).sub(J).dot(y))));
  y.negate(); // к суставу
  const z = V(0, 0, 1).transformDirection(w0[id]);
  z.addScaledVector(y, -z.dot(y)).normalize();
  const cut = (world, frame) => {
    const { P: S } = fig.surface(world, part), inv = frame.clone().invert(), q = new Float32Array(S.length);
    for (let i = 0; i < S.length; i += 3) v.set(S[i], S[i + 1], S[i + 2]).applyMatrix4(inv).toArray(q, i);
    return Array.from({ length: rows }, (_, k) => {
      const h = (k - (rows - 1) / 2) * step, pts = [];
      for (let i = 0; i < faces.length; i += 3) for (let e = 0; e < 3; e++) {
        const a = faces[i + e] * 3, c = faces[i + ((e + 1) % 3)] * 3, ya = q[a + 1] - h, yc = q[c + 1] - h;
        if (ya < 0 === yc < 0) continue;
        const t = ya / (ya - yc);
        pts.push([q[a] + (q[c] - q[a]) * t, q[a + 2] + (q[c + 2] - q[a + 2]) * t]);
      }
      return hullOf(pts);
    });
  };
  const radii = (hulls) => hulls.map((h) => Array.from({ length: ANGLES }, (_, i) => { const a = (i / ANGLES) * Math.PI * 2; return toHull(h, Math.sin(a), Math.cos(a)) * 1000; }));
  const basis = new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(tip.addScaledVector(y, above));
  const mid = cut(w0, basis)[(rows - 1) / 2], box = (k) => (Math.min(...mid.map((p) => p[k])) + Math.max(...mid.map((p) => p[k]))) / 2;
  basis.multiply(new THREE.Matrix4().makeTranslation(box(0), 0, box(1)));
  const local = w0[id].clone().invert().multiply(basis), r = radii(cut(w0, basis)).map((row) => row.map((x) => round(x, 10))), at = (world) => world[id].clone().multiply(local);
  return {
    skin: { r, step: round(step, 1e5) },
    pose(world) { const p = V(0, 0, 0), q = new THREE.Quaternion(); at(world).decompose(p, q, V(0, 0, 0)); return [...p.toArray().map((x) => round(x)), ...q.toArray().map((x) => round(x))]; },
    drift(world) { const d = radii(cut(world, at(world))).slice(1, -1).flatMap((row, i) => row.map((x, j) => x - r[i + 1][j])); return [Math.min(...d), Math.max(...d)]; },
  };
}
/** Места резинки на пальцах fingers в нынешней позе: на каждом — такая высота от кончика (в среднем mid, м), чтобы вся резинка лежала в одной плоскости и не шла зигзагом. */
export function tipRings(b, fingers, { mid = 0.012, spare = 0.006 } = {}, log) {
  const W = b.world(), at = fingers.map((f) => { const v = tipRing(b, f, { above: mid }).pose(W); return { p: V(v[0], v[1], v[2]), y: V(0, 1, 0).applyQuaternion(new THREE.Quaternion(v[3], v[4], v[5], v[6])) }; }), shift = at.map(() => 0);
  for (let i = 0; i < 20; i++) {
    const P = at.map(({ p, y }, k) => p.clone().addScaledVector(y, shift[k])), c = P.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / P.length), n = V(0, 0, 0);
    P.forEach((p, k) => n.add(p.clone().sub(c).cross(P[(k + 1) % P.length].clone().sub(c))));
    n.normalize();
    const d = P.map((p, k) => -p.sub(c).dot(n) / at[k].y.dot(n)), even = d.reduce((a, v, k) => a + v + shift[k], 0) / d.length;
    d.forEach((v, k) => { shift[k] = Math.min(spare, Math.max(-spare, shift[k] + v - even)); });
  }
  log?.(`резинка от кончиков пальцев, мм: ${fingers.map((f, k) => `${f} ${((mid + shift[k]) * 1000).toFixed(1)}`).join(', ')}`);
  return fingers.map((f, k) => tipRing(b, f, { above: mid + shift[k] }));
}
