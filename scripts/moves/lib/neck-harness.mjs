// Упряжь на голове: ленты по коже черепа и груз на цепи под ней. Ленты — в осях сустава головы, цепь висит в мире.
import { V, lerp, rad, round } from './kit.mjs';

/** Лента по точкам на коже: середина и нормаль у каждой точки (десятые доли мм и тысячные). w — ширина, t — толщина, м. */
const ribbon = (w, t, spots, closed = false) => ({ w, t, ...(closed ? { closed } : {}), pts: spots.flatMap(({ p, n }) => [...p.clone().addScaledVector(n, 0.0004).toArray().map((v) => Math.round(v * 1e4)), ...n.toArray().map((v) => Math.round(v * 1e3))]) });
const row = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/**
 * Обод вокруг головы (front и back — его высота на лбу и на затылке), две ленты через макушку и язычки по бокам (азимут side), на концах которых висят кольца.
 * hook — где кольцо справа. Лежат ленты вплотную: концы тонких спрятаны под ободом.
 */
export function harness(S, { front = 0.092, back = 0.052, side = 74, low = 0.026 }) {
  const level = (az) => lerp(back, front, (1 + Math.cos(rad(az))) / 2);
  const over = (from, a, b) => { const d = (az, y) => S.at(az, y).p.sub(S.mid).normalize(), p = d(from, level(from) + a), q = d(from + 180, level(from + 180) + b), up = V(0, 1, 0); return row(24, (k) => S.along(k < 0.5 ? p.clone().lerp(up, k * 2) : up.clone().lerp(q, k * 2 - 1))); };
  // к концу язычок чуть отходит от кожи: цепь висит рядом со щекой, а не по ней
  const tab = row(8, (k) => { const { p, n } = S.at(side, lerp(level(side), low, k)); return { p: p.addScaledVector(n, 0.007 * k * k), n }; }), end = tab.at(-1), hook = end.p.clone().addScaledVector(end.n, 0.005);
  const flipped = tab.map(({ p, n }) => ({ p: p.clone().setX(-p.x), n: n.clone().setX(-n.x) }));
  const band = Array.from({ length: 48 }, (_, i) => S.at(i * 7.5, level(i * 7.5)));
  return { hook, straps: [ribbon(0.034, 0.006, band, true), ribbon(0.026, 0.003, over(0, 0, 0)), ribbon(0.026, 0.0042, over(90, 0, 0)), ribbon(0.022, 0.003, tab), ribbon(0.022, 0.003, flipped)] };
}
/** Упряжь для приложения: drop — от колец до места, где на цепи висит блин. */
export const harnessGear = (h, { kg, drop }) => ({ kind: 'harness', kg, straps: h.straps, hook: h.hook.toArray().map((v) => round(v)), drop });
