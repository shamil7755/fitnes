// Пакет womband: короткая петля над коленями — на готовых движениях и сидя на краю стула.
import { V, deg, lerp, rad } from './kit.mjs';
import { SIDES, cm, xyz } from './body.mjs';
import { ring, strap } from './bands-ring.mjs';
import { seatOn } from './hipmob-seat.mjs';
import { bisect } from './yoga4.mjs';

/** Петля чуть выше колен: лежит на коже обоих бёдер. */
export const kneeLoop = (b, { above = 0.09, width = 0.05, tight = 1.15 } = {}) => strap('knee', SIDES.map((s) => ring(b, s, 'thigh', { above })), { width, tight });

/** То же для готового повтора (выпады, где каждый кадр ставит своя функция): сечение кожи снимается в кадре at. */
export function loopOn(b, res, { at = 0, ...more }, log) {
  const still = Object.assign(Object.create(b), { world: () => res.frames[at].world }), loop = kneeLoop(still, more), rows = res.frames.map((f) => loop.tracks(f.world));
  const tracks = Object.fromEntries(Object.keys(rows[0]).map((k) => [k, rows.map((r) => r[k])]));
  res.extra.tracks = { ...res.extra.tracks, ...tracks };
  res.extra.gear = [...res.extra.gear, loop.gear(tracks, log)];
  loop.drift(res.frames, log);
  return res;
}

/** Одинаковые покачивания подряд без остановок: 0 — нижняя точка, 1 — верхняя. */
export const pulses = (n, beat) => ({ total: n * beat, phases: [{ id: 'hold', from: 0, to: n * beat }], u: (t) => 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / beat) });

/**
 * Сидя на сиденье, стопы стоят на месте, а колени расходятся: at(u) — насколько колено наружу от середины, м. Таз не двигается.
 * Возвращает body(u) → { r, l }: сгиб колен и не достаёт ли нога.
 */
export function kneesApart(b, { top, seat, feet, x: [shut, open] }, log) {
  const legs = (a) => b.steps({ r: { ...feet, pole: V(-Math.sin(rad(a)), Math.cos(rad(a)), 0.35) }, l: { ...feet, pole: V(Math.sin(rad(a)), Math.cos(rad(a)), 0.35) } });
  seatOn(b, { top, seat }, () => legs(0));
  const find = (x) => bisect((a) => { legs(a); return -b.joint('shin_r').x - x; }, -30, 80), [from, to] = [find(shut), find(open)];
  log(`колени от середины ${cm(shut)} → ${cm(open)} см: поворот ноги ${from.toFixed(1)} → ${to.toFixed(1)}°, таз ${xyz(b.hips())}`);
  return (u) => legs(lerp(from, to, u));
}
/** Куда смотрит бедро, если глядеть сверху: ° наружу от «вперёд». */
export const thighOut = (b, s = 'r') => { const h = b.joint('thigh_' + s), k = b.joint('shin_' + s); return deg(Math.atan2(Math.abs(k.x) - Math.abs(h.x), k.z - h.z)); };
