// Повтор, в котором каждый кадр ставит своя функция: подходит, когда двигается всё тело.
const OWN = ['bar', 'lever', 'grip', 'gripL']; // эти пути приложение знает по именам, остальные лежат в tracks

/**
 * pose(u, t) ставит тело (u = 1 — наверху, 0 — внизу) и возвращает { tracks, at } — см. Body.repeat.
 * Первый круг — разгон: повтор должен кончаться той же позой, с которой начался.
 */
export function cycle(b, log, { rhythm, pose, levels, gear, grips = '', warm = true }) {
  const n = Math.round(rhythm.total * 15);
  if (warm) for (let i = 0; i < n; i++) pose(rhythm.u(i / 15, 'r'), i / 15);
  const { frames, tracks } = b.repeat(rhythm, (t) => pose(rhythm.u(t, 'r'), t), { log, grips });
  const own = {}, more = {};
  for (const [k, v] of Object.entries(tracks)) (OWN.includes(k) ? own : more)[k] = v;
  return { frames, tempo: rhythm, extra: { ...own, ...(Object.keys(more).length ? { tracks: more } : {}), levels, gear: gear(frames, tracks) } };
}
/** Кадр, в котором тело ниже всего (k = 0) или выше всего (k = 1). */
export const edge = ({ frames, tempo }, k) => frames.reduce((p, f) => ((k ? tempo.u(f.t, 'r') > tempo.u(p.t, 'r') : tempo.u(f.t, 'r') < tempo.u(p.t, 'r')) ? f : p));
