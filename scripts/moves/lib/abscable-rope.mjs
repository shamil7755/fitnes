// Канат в двух кулаках на стойке, которая стоит сбоку или сзади: где карабин, куда смотрят кулаки и какой длины трос.
import { V, round } from './kit.mjs';
import { SIDES, at, elbowTo } from './body.mjs';
import { wheelAt } from './cablats2-more.mjs';

const LONG = 0.26, OUT = 0.05, HOOK = 0.09, WHEEL = 0.045; // прядь, выход из кулака и карабин — как у rope в cable.ts

/** Канат по кулакам: hands — { r, l } с полями hold и dir (как у Body.hand). Возвращает, где выходят пряди, карабин и конец троса. */
export function roped(wheel, hands) {
  const outs = Object.fromEntries(SIDES.map((s) => [s, hands[s].hold.clone().addScaledVector(hands[s].dir, -OUT)])), mid = outs.r.clone().add(outs.l).multiplyScalar(0.5), d = wheel.clone().sub(mid).normalize();
  const knot = mid.addScaledVector(d, Math.sqrt(Math.max(0.0009, LONG * LONG - outs.r.distanceToSquared(outs.l) / 4)));
  return { outs, knot, end: knot.clone().addScaledVector(d, HOOK), d, kink: Object.fromEntries(SIDES.map((s) => [s, hands[s].dir.angleTo(outs[s].clone().sub(knot)) * 57.3])) };
}
/**
 * Куда поставить кулаки: mid — точка между ними, apart — направление от правого к левому, half — половина расстояния между ними.
 * Кулаки встают поперёк троса, пряди одной длины, канат выходит из кулака прямо: { p: { r, l }, axis: { r, l }, knot }.
 */
export function fists(wheel, mid, apart, half) {
  const d = wheel.clone().sub(mid).normalize(), n = apart.clone().addScaledVector(d, -apart.dot(d)).normalize(), knot = mid.clone().addScaledVector(d, Math.sqrt((LONG + OUT) ** 2 - half * half));
  const p = { r: mid.clone().addScaledVector(n, -half), l: mid.clone().addScaledVector(n, half) };
  return { p, axis: { r: p.r.clone().sub(knot).normalize(), l: p.l.clone().sub(knot).normalize() }, knot };
}
/** Поставить кулаки на канат: он гибкий, поэтому у большого пальца может чуть изгибаться (bend — насколько это важно, free — какой изгиб не мешает, °), а запястье остаётся прямым. pole, rest — { r, l }: куда смотрят локти, свои условия. */
export function hold(b, { p, axis }, { pole, k = 160, bend = 0.3, free = 0, turn = -95, roll = 0.3, rest = {}, lim, stiff = 6 }, iters = 40) {
  const out = {};
  for (const s of SIDES) out[s] = b.reach(s, (h) => [at(h.hold, p[s], 5000), Math.max(0, h.dir.angleTo(axis[s]) * 57.3 - free) * bend, elbowTo(h, pole[s], k), (h.a.deviation - 10) * 0.4, (h.a.supination - turn) * roll, rest[s]?.(h) ?? 0], { iters, stiff, lim: { hand: [-32, 32], ...lim } }).error;
  return out;
}
/**
 * Натянутый канат поверх тела: кратчайшая линия от a до b в отвесной плоскости через них, которая огибает кожу part сверху на расстоянии r.
 * Возвращает точки: первая — a, последняя — b; если тело не мешает, это прямая.
 */
export function overBody({ P, N }, a, b, r) {
  const e1 = b.clone().sub(a), L = e1.length(), side = e1.divideScalar(L).clone().cross(V(0, 1, 0)).normalize(), e2 = side.clone().cross(e1), pts = [[0, 0]], q = V(0, 0, 0), n = V(0, 0, 0);
  for (let i = 0; i < P.length; i += 3) {
    n.set(N[i], N[i + 1], N[i + 2]);
    const up = n.dot(e2);
    if (up < 0.3) continue;
    q.set(P[i], P[i + 1], P[i + 2]).addScaledVector(n, r).sub(a);
    const t = q.dot(side);
    if (Math.abs(t) > 0.012) continue;
    const s = q.dot(e1), h = q.dot(e2) + (t * n.dot(side)) / up; // сечение кожи самой плоскостью, а не ближайшая к ней вершина
    if (h > 0 && s > 0.004 && s < L - 0.02) pts.push([s, h]);
  }
  pts.push([L, 0]);
  pts.sort((x, y) => x[0] - y[0] || y[1] - x[1]);
  const top = [];
  for (const c of pts) { while (top.length > 1) { const [o, p] = top.slice(-2); if ((p[0] - o[0]) * (c[1] - o[1]) - (p[1] - o[1]) * (c[0] - o[0]) >= 0) top.pop(); else break; } top.push(c); }
  return top.map(([s, h]) => a.clone().addScaledVector(e1, s).addScaledVector(e2, h));
}
/** Длина ломаной и точка на ней в way метрах от начала. */
export const lengthOf = (line) => line.slice(1).reduce((s, p, i) => s + p.distanceTo(line[i]), 0);
export function pointAt(line, way) {
  for (let i = 1; i < line.length; i++) { const d = line[i].distanceTo(line[i - 1]); if (way <= d || i === line.length - 1) return line[i - 1].clone().lerp(line[i], d ? way / d : 0); way -= d; }
  return line[0].clone();
}
/** n точек через равные промежутки. */
export const evenly = (line, n) => { const L = lengthOf(line); return Array.from({ length: n }, (_, i) => pointAt(line, (L * i) / (n - 1))); };
/**
 * Канат через плечо: outs — { r, l }, где пряди выходят из кулаков. Сначала — общая линия к ролику, на ней карабин, потом каждая прядь до него.
 * Возвращает { knot, strand: { r, l } — точки прядей, rest — трос от карабина до ролика }.
 */
export function shouldered(skin, outs, wheel, r) {
  const mid = outs.r.clone().add(outs.l).multiplyScalar(0.5), half = outs.r.distanceTo(outs.l) / 2, line = overBody(skin, mid, wheel, r * 1.6);
  let way = Math.sqrt(LONG * LONG - half * half), knot, strand;
  for (let i = 0; i < 4; i++) { // карабин там, где кончаются пряди: они огибают плечо каждая по-своему
    knot = pointAt(line, way);
    strand = Object.fromEntries(SIDES.map((s) => [s, overBody(skin, outs[s], knot, r * 1.05)]));
    way = Math.max(0.05, way + LONG - (lengthOf(strand.r) + lengthOf(strand.l)) / 2);
  }
  return { knot, strand, rest: overBody(skin, knot, wheel, r * 1.6) };
}
/** Стойка siderope для приложения: ends — концы троса у карабина по кадрам. */
export const sideRope = (post, ends, more = {}) => { const w = wheelAt(post); return { kind: 'siderope', ...post, line: round(Math.min(...ends.map((p) => Math.sqrt(p.distanceToSquared(w) - WHEEL ** 2)))), ...more }; };
/** Прядь для tracks: по две точки в каждом пути (семь чисел и больше приложение считает местом с поворотом). */
export const threads = (name, line, n = 10) => { const p = evenly(line, n); return Object.fromEntries(Array.from({ length: n / 2 }, (_, i) => [name + i, [...p[i * 2].toArray(), ...p[i * 2 + 1].toArray()].map((v) => round(v))])); };
export { HOOK };
