// Пальцы, подогнанные под необычные предметы: толстую рукоять, ступицу блина, резинку на кончиках.
// Все точки — в осях правой кисти (начало — запястье), углы подбираются один раз.
import { GRIP, V, rad } from './kit.mjs';
import { minimize } from './solve.mjs';
import { FINGERS, axes, skin } from './grips-fingers.mjs';

const NAMES = FINGERS.flatMap((f) => [1, 2, 3].map((k) => `${f}_0${k}`)), THUMB = ['thumb_01', 'thumb_02', 'thumb_03'];
const FLEX_LIM = FINGERS.flatMap(() => [[-20, 92], [0, 105], [-5, 72]]), THUMB_LIM = [[-20, 45], [-8, 58], [-18, 42], [-8, 60], [-8, 60]];
/** 12 сгибов пальцев, 5 углов большого и, если есть, 4 разведения → углы суставов. */
export const fingersOf = (x, fan) => ({
  ...Object.fromEntries(NAMES.map((n, i) => [n, i % 3 ? { flexion: x[i] } : { flexion: x[i], spread: fan[i / 3] }])),
  thumb_01: { flexion: x[12], abduction: x[13], rotation: x[14] }, thumb_02: { flexion: x[15] }, thumb_03: { flexion: x[16] },
});
/** Кожа фаланг в осях кисти при таких углах пальцев: имя → числа подряд. */
export function phalanges(fig, angles, step = 2) {
  const { world } = fig.pose(angles), inv = world[fig.rig.index.get('hand_r')].clone().invert(), out = {}, v = V(0, 0, 0);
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
 * step — через сколько ° вокруг выступа стоят пальцы; toe — на сколько ° большой палец смещён от точки напротив их середины; tilt — на сколько ° отвес отвёрнут от пальцев в сторону ладони, center — где середина основания: [к кончикам, из ладони, к мизинцу], мм — с этих мест подбор начинается.
 * Возвращает { grip, offset, slant, up, front }: offset — середина основания выступа, up и front (от большого пальца к остальным) — направления в осях кисти.
 */
export function pinchHub(fig, { r, high, under = 3, press = 2.4, step = 27, toe = 0, tilt = 57, fan = [-9, -2, 5, 12], fingers, thumb, center = [99, 57, -28] }, log) {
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
  const x0 = [...fingers.flat(), ...thumb, ...fan, tilt, 0, ...center];
  const { x, cost } = minimize(x0, (x) => {
    const { out } = look(x), e = [];
    TIPS.forEach((n, i) => { const o = out[n]; e.push(o.gap + press, (o.low - under) * (o.low < under ? 1 : 0.35), (o.where - (i - 1.5) * step) * 0.12); });
    const t = out.thumb_03, w = t.where < 0 ? t.where + 360 : t.where;
    e.push(t.gap + press, (t.low - under) * (t.low < under ? 1 : 0.35), (w - 180 - toe) * 0.12);
    for (const n of ['hand', ...FINGERS.flatMap((f) => [f + '_01', f + '_02']), 'thumb_01', 'thumb_02']) e.push(Math.min(0, out[n].gap - 2) * 1.4);
    // соседние пальцы не проходят друг сквозь друга и сгибаются похоже
    for (let j = 1; j < 4; j++) for (const [k, q] of [[0, 0.06], [1, 0.05], [2, 0.05]]) e.push((x[j * 3 + k] - x[j * 3 - 3 + k] - (x0[j * 3 + k] - x0[j * 3 - 3 + k])) * q);
    return [...e, ...x.map((v, i) => (v - x0[i]) * (i < 12 ? 0.05 : i < 17 ? 0.04 : i < 21 ? 0.1 : i < 23 ? 0.08 : 0.01))];
  }, [...FLEX_LIM, ...THUMB_LIM, ...FINGERS.map(() => [-22, 24]), [-20, 90], [-30, 30], [20, 200], [-40, 120], [-80, 60]], { h: 0.15, iters: 120 });
  const { F, out } = look(x);
  log?.(`захват выступа ${(r * 2000).toFixed(0)}×${(high * 1000).toFixed(0)} мм: ошибка ${Math.sqrt(cost).toFixed(1)}, отвес от пальцев на ${x[21].toFixed(0)}°, вбок на ${x[22].toFixed(0)}°, середина от запястья ${x.slice(23, 26).map((v) => v.toFixed(0)).join(' ')} мм; ${FINGERS.map((f, i) => `${x.slice(i * 3, i * 3 + 3).map((v) => v.toFixed(0)).join('/')} веер ${x[17 + i].toFixed(0)} (кожа ${out[f + '_03'].gap.toFixed(1)}, низ ${out[f + '_03'].low.toFixed(1)}, на ${out[f + '_03'].where.toFixed(0)}°)`).join(', ')}; большой ${x.slice(12, 17).map((v) => v.toFixed(0)).join('/')} (кожа ${out.thumb_03.gap.toFixed(1)}, низ ${out.thumb_03.low.toFixed(1)}, на ${out.thumb_03.where.toFixed(0)}°); остальное не ближе ${['hand', ...FINGERS.flatMap((f) => [f + '_01', f + '_02']), 'thumb_01', 'thumb_02'].map((n) => `${n} ${out[n].gap.toFixed(0)}`).join(', ')}`);
  return { grip: fingersOf(x, x.slice(17, 21)), offset: F.c.toArray(), slant: 0, up: F.up, front: F.front };
}
