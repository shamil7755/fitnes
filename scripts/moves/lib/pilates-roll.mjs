// Скручивание вверх позвонок за позвонком: корпус отрывается от коврика по частям — голова, лопатки, рёбра, поясница, таз, — ноги лежат.
import { V, lerp, rad } from './kit.mjs';
import { cm } from './body.mjs';
import { contact, hold, lay, layText, legFlat, trunkOf } from './pilates-supine.mjs';

/** Плавная ступенька от a до c. */
export const step = (w, a, c) => { const x = Math.min(1, Math.max(0, (w - a) / (c - a))); return x * x * (3 - 2 * x); };
/** Ровный ход с плавным началом и концом: r — доля пути на разгон и на торможение. */
export const glide = (x, r = 0.3) => {
  const v = 1 / (1 - r), f = (t) => v * r * ((t / r) ** 3 - (t / r) ** 4 / 2), y = Math.min(1, Math.max(0, x));
  return y < r ? f(y) : y > 1 - r ? 1 - f(1 - y) : v * (y - r / 2);
};

/** Когда сгибается каждый сустав позвоночника снизу вверх, шея и таз — доли пути: сначала шея, последним поднимается таз. */
const BEND = [[0.42, 0.76], [0.36, 0.68], [0.28, 0.6], [0.2, 0.5], [0.12, 0.4]], NECK = [0.03, 0.27], PELVIS = [0.28, 1];

/**
 * Весь путь от «лёжа» (w = 0) до «сидя, наклонившись к ногам» (w = 1): позы корпуса через равные доли пути. Пока сустав не дошёл до своей очереди, всё, что ниже, лежит на коврике.
 * curve и neck — изгиб наверху, ° по суставам, sit — наклон таза наверху, °. Возвращает { poses, lying }: lying — как лежат ноги.
 */
export function peel(b, { top, curve, neck, sit, inward, turnout, knots = 60, sink = [9, 6] }, log) {
  const flat = lay(b, { top, down: [1, 1, 1, 0.8, 0.8, 0.8, 1, 1, 1, 0.8, 0.3, 0.1, 1], spine: [0, 2, 3, 1, -3], rest: true });
  log?.(`лёжа: наклон ${b.pitch.toFixed(1)}°, изгиб ${flat.spine.map((v) => v.toFixed(1)).join(' ')}, шея ${flat.neck[0].toFixed(1)}°, ${layText(b, top)}, таз ${cm(b.hips().y)} см`);
  const lying = legFlat(b, 'r', { top, inward, turnout });
  log?.(`ноги лежат: колено ${lying.knee.toFixed(1)}°, голеностоп ${lying.ankle.toArray().map(cm).join(' ')}, бедро над ковриком ${lying.thigh.toFixed(0)} мм`);
  b.mirror('r', ['leg']);
  const poses = [];
  for (let i = 0; i <= knots; i++) {
    const w = i / knots;
    b.pitch = lerp(flat.pitch, sit, glide((w - PELVIS[0]) / (PELVIS[1] - PELVIS[0]), 0.35));
    b.spine = { ...b.spine, flexion: flat.spine.map((v, j) => lerp(v, curve[j], step(w, ...BEND[j]))) }; b.neck = { ...b.neck, flexion: flat.neck.map((v, j) => lerp(v, neck[j], step(w, ...NECK))) };
    for (let k = 0; k < 3; k++) { hold(b, lying); b.shift.y -= contact(b, top) + lerp(...sink, step(w, 0.3, 0.7)) / 1000; }
    hold(b, lying);
    poses.push(trunkOf(b));
    if (log && i % 6 === 0) log(`  ${w.toFixed(2)}: наклон ${b.pitch.toFixed(0)}°, изгиб ${b.spine.flexion.map((v) => v.toFixed(0)).join(' ')}, ${layText(b, top)}, таз ${b.hips().toArray().map(cm).join(' ')}`);
  }
  return { poses, lying };
}
/** Поза между посчитанными: плавная кривая через соседние точки. */
export function along(b, poses, w) {
  const n = poses.length - 1, x = Math.min(n - 1e-9, Math.max(0, w * n)), i = Math.floor(x), t = x - i, P = (k) => poses[Math.min(n, Math.max(0, k))];
  const c = [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2], mix = (f) => c.reduce((s, v, k) => s + v * f(P(i - 1 + k)), 0);
  b.pitch = mix((p) => p.pitch); b.shift.set(0, mix((p) => p.shift.y), mix((p) => p.shift.z));
  b.spine = { ...b.spine, flexion: [0, 1, 2, 3, 4].map((j) => mix((p) => p.spine[j])) }; b.neck = { ...b.neck, flexion: [0, 1, 2].map((j) => mix((p) => p.neck[j])) };
  return b;
}
/**
 * Ровный шаг: w от доли времени x (0…1), при которой точки points(w) → [[вес, точка], …] проходят путь с одинаковой скоростью, а начало и конец плавные (ease — доля разгона).
 */
export function evenly(points, { n = 120, ease = 0.3 } = {}) {
  const sum = [0];
  for (let i = 1, was = points(0); i <= n; i++) { const now = points(i / n); sum.push(sum.at(-1) + now.reduce((s, [k, p], j) => s + k * p.distanceTo(was[j][1]), 0) + 1e-6); was = now; }
  return (x) => { const want = glide(x, ease) * sum[n], i = Math.min(n, Math.max(1, sum.findIndex((v) => v >= want - 1e-12))); return (i - 1 + (want - sum[i - 1]) / (sum[i] - sum[i - 1])) / n; };
}
/** Направление рук: a — от горизонтали вперёд, ° (180 — за головой, 90 — вверх), out — в стороны, °. Возвращает направление, тыл кисти и куда смотрит локоть. */
export const armLine = (a, out) => {
  const s = Math.sin(rad(a)), c = Math.cos(rad(a)), o = Math.sin(rad(out)), i = Math.cos(rad(out));
  return { dir: V(-o, i * s, i * c), back: V(0, c, -s), pole: V(-1, 0.1 * c, -0.1 * s) };
};
