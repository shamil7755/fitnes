// Неподвижная картинка из готового движения: одна поза вместо повтора.
import { tempo } from './kit.mjs';

/** Ритм одной позы. */
export const ONE = tempo([{ id: 'hold', dur: 0.2 }]);
/** Номер кадра: 'top' — конец усилия (u = 1), 'low' — растянутое положение (u = 0), число 0…1 — доля пути u. */
export function frameAt(res, where = 'top') {
  const want = where === 'top' ? 1 : where === 'low' ? 0 : where;
  let best = 0, far = Infinity;
  res.frames.forEach((f, i) => { const d = Math.abs(res.tempo.u(f.t ?? i / 15, 'r') - want); if (d < far - 1e-9) { far = d; best = i; } });
  return best;
}
/** Одна поза движения res: всё, что записано по кадрам (штанга, рукояти, рычаги, tracks), берётся из того же кадра i. more — что заменить в extra (gear, levels, …). */
export function freeze(res, i = frameAt(res), more = {}) {
  const n = res.frames.length, one = (v) => (Array.isArray(v) && v.length === n && n > 3 ? [v[i], v[i], v[i]] : v);
  const extra = Object.fromEntries(Object.entries(res.extra).map(([k, v]) => [k, k === 'gear' || k === 'levels' ? v : k === 'tracks' && v ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, one(b)])) : one(v)]));
  return { ...res, frames: [res.frames[i], res.frames[i], res.frames[i]], tempo: ONE, extra: { ...extra, ...more } };
}
/** Поза, где правая половина тела взята из кадра a, а левая — из кадра b (корпус в них должен быть одинаковым). parts — какие суставы брать из b. */
export const mix = (fig, a, b, parts = /_l$/) => ({ ...a, q: a.q.map((q, i) => (parts.test(fig.rig.joints[i].name) ? b : a).q[i].clone()) });
