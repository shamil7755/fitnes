// Жим с цепями и резиной, пуловеры со штангой, протракция лопаток: как цепь ложится на пол, дуга прямых рук, подъём плеч.
import { V, lerp, round } from './kit.mjs';

// ---------- цепь на полу ----------
/** Шаг тяжёлой цепи, высота середины лежащего звена и дуга, по которой цепь огибает втулку и карабин, м — как в src/body/gear/chainbench.ts. */
const LINK = 0.044, LIE = 0.0185, OVER = 0.047, IN_SNAP = 0.022;
/** Случайные, но всегда одинаковые числа −1…1. */
const dice = (seed) => { let s = (seed * 9301 + 49297) % 233280; return () => { s = (s * 9301 + 49297) % 233280; return (s / 233280) * 2 - 1; }; };
/** Какую долю своей длины проходит вперёд змейка, курс которой качается на ±w радиан, и обратно: на сколько качать курс ради такой доли. */
const forward = (w) => { let s = 0; for (let i = 0; i < 48; i++) s += Math.cos(w * Math.sin(((i + 0.5) / 48) * Math.PI)); return s / 48; };
const swing = (share) => { let lo = 0, hi = 2.3; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (forward(m) > share) lo = m; else hi = m; } return (lo + hi) / 2; };

/**
 * Путь одного конца цепи по полу. hang — откуда он уходит вниз, по кадрам: пока это место опускается и сдвигается, звенья ложатся змейкой под ним.
 * links — звеньев в конце, turn — сколько метров из них лежит на втулке или карабине; shift — полоса [x, z] в стороне от подвеса,
 * tail — куда уходит часть, которая лежит всегда: сдвиг на метр цепи; under — уже лежащая рядом цепь: поверх неё звенья ложатся выше.
 */
function heap({ links, turn = 0, hang, shift = [0, 0], tail, wave = 0.17, seed = 1, under = [] }, log) {
  const L = links * LINK - turn, all = hang.map((p) => ({ s: L - (p.y - LIE) - 0.015, x: p.x + shift[0], z: p.z + shift[1] })).sort((a, b) => a.s - b.s);
  const spots = all.filter((p, i) => !i || p.s - all[i - 1].s > 1e-4), a = spots[0], e = spots.at(-1), near = spots.findLast((p) => p.s < e.s - 0.06) ?? a, end = [(e.x - near.x) / (e.s - near.s), (e.z - near.z) / (e.s - near.s)];
  // где должна лежать цепь на длине s от свободного конца
  const mid = (s) => {
    if (s <= a.s) return [a.x + tail[0] * (a.s - s), a.z + tail[1] * (a.s - s)];
    if (s >= e.s) return [e.x + end[0] * (s - e.s), e.z + end[1] * (s - e.s)];
    const i = spots.findIndex((p) => p.s >= s), p = spots[i - 1], q = spots[i], k = (s - p.s) / (q.s - p.s);
    return [lerp(p.x, q.x, k), lerp(p.z, q.z, k)];
  };
  const ds = 0.0055, n = Math.ceil((e.s + 0.05) / ds), i0 = Math.round(a.s / ds), P = [], rnd = dice(seed);
  const go = (dir) => {
    let [x, z] = mid(a.s), f = Math.PI / 2, long = wave, sway = 1, half = 0;
    if (dir > 0) P[i0] = [x, z];
    for (let i = i0; dir > 0 ? i < n : i > 0; i += dir) {
      const s = (i + dir / 2) * ds, [x1, z1] = mid(s - 0.03), [x2, z2] = mid(s + 0.03), v = [(x2 - x1) / 0.06, (z2 - z1) / 0.06];
      const w = swing(Math.min(0.93, Math.hypot(...v))) * sway, a = Math.atan2(v[0], v[1]) + w * Math.sin(f);
      x += Math.sin(a) * ds * dir; z += Math.cos(a) * ds * dir;
      f += (dir * ds * Math.PI * 2) / long;
      // каждый изгиб чуть другой: длиннее или короче, круче или положе
      const h = Math.floor(f / Math.PI - 0.5);
      if (h !== half) { half = h; long = wave * (1 + 0.2 * rnd()); sway = 1 + 0.12 * rnd(); }
      P[i + dir] = [x, z];
    }
  };
  go(1); go(-1);
  // змейка в среднем идёт там, где надо
  const off = P.map(([x, z], i) => { const [a, b] = mid(i * ds); return [x - a, z - b]; }), r = Math.round(wave / ds / 2);
  const flat = P.map(([x, z], i) => { let sx = 0, sz = 0, c = 0; for (let j = Math.max(0, i - r); j <= Math.min(n, i + r); j++) { sx += off[j][0]; sz += off[j][1]; c++; } return [x - sx / c, z - sz / c]; });
  // где цепь ложится поверх уже лежащей, звенья приподняты
  const bump = (d) => (d < 0.034 ? 0.022 * Math.sqrt(1 - (d / 0.034) ** 2) : 0), Yy = [];
  flat.forEach(([x, z], i) => {
    let y = LIE;
    for (let j = 0; j < i - 0.07 / ds; j++) { const d = Math.hypot(x - flat[j][0], z - flat[j][1]); if (d < 0.034) y = Math.max(y, Yy[j] + bump(d)); }
    for (const [a, h, b] of under) { const d = Math.hypot(x - a, z - b); if (d < 0.034) y = Math.max(y, h + bump(d)); }
    Yy.push(y);
  });
  for (let i = 1; i < Yy.length; i++) Yy[i] = Math.max(Yy[i], Yy[i - 1] - ds * 0.6);
  for (let i = Yy.length - 2; i >= 0; i--) Yy[i] = Math.max(Yy[i], Yy[i + 1] - ds * 0.6);
  const away = Math.max(...flat.map(([x, z], i) => { const [a, b] = mid(i * ds); return Math.hypot(x - a, z - b); }));
  log?.(`цепь: ${links} звеньев, лежит от ${round(a.s, 100)} до ${round(e.s, 100)} м, змейка отходит на ${round(away * 100, 10)} см, верх кучки ${round(Math.max(...Yy) * 100, 10)} см`);
  return flat.map(([x, z], i) => [round(x, 1000), round(Yy[i], 1000), round(z, 1000)]).filter((_, i) => i % 4 === 0 || i === flat.length - 1);
}
/** Цепи на втулках: x — место от середины грифа, drop — длина основной цепи (0 — тяжёлая перекинута прямо через втулку), lie — сколько метров каждого конца лежит на полу, когда гриф наверху. */
export function chains(bar, { x, drop = 0, lie = 0.26 }, log) {
  const R = drop ? IN_SNAP : OVER, turn = (R * Math.PI) / 2, top = Math.max(...bar.map(([y]) => y)) - drop - LIE, links = Math.ceil((top + turn + lie + 0.015) / LINK);
  const hang = (e) => bar.map(([y, z]) => V(-x, y - drop, z + e * R)), near = heap({ links, turn, hang: hang(-1), shift: [0.034, -0.01], tail: [0.12, -0.5], seed: 3 }, log);
  const far = heap({ links, turn, hang: hang(1), shift: [-0.042, 0.01], tail: [-0.42, -0.24], seed: 8, under: near }, log);
  return { kind: 'barchains', x, drop, links, floor: [far, near] };
}
/** Цепь на рукояти блока: hang — низ карабина по кадрам, lie — сколько метров лежит на полу, когда руки наверху. */
export function handleChain(hang, { lie = 0.28, tail, seed = 5 }, log) {
  const links = Math.ceil((Math.max(...hang.map((p) => p.y)) - LIE + lie + 0.015) / LINK);
  return { links, floor: heap({ links, hang, tail, seed }, log) };
}
/** Низ карабина на рукояти блока — как в src/body/gear/chainbench.ts: скоба отклонена от отвеса к голове на lean °. */
export function hookOf(h, lean) {
  const a = (lean * Math.PI) / 180, y = V(0, -Math.cos(a), -Math.sin(a));
  y.addScaledVector(h.dir, -y.dot(h.dir)).normalize();
  return h.hold.clone().addScaledVector(h.dir, 0.009).addScaledVector(y, 0.2335);
}

// ---------- облегчающая резина ----------
/** Петли на перекладине рамы и на грифе: beam — перекладина [высота, z] и её радиус, x — место петли от середины. Гриф для лент — в tracks.loopR и loopL. */
const ACROSS = [0, 0, -Math.SQRT1_2, Math.SQRT1_2]; // ось опоры (местная y) — поперёк тела
export const loopTracks = (p, x) => ({ loopR: [-x, round(p.y), round(p.z), ...ACROSS].map((v) => round(v, 1e5)), loopL: [x, round(p.y), round(p.z), ...ACROSS].map((v) => round(v, 1e5)) });
export const loops = (x, { beam: [y, z], r, bar = 0.014, width = 0.034, thick = 0.0048, rest }) => ['R', 'L'].map((s) => ({ kind: 'band', loop: true, over: [{ at: [s === 'R' ? -x : x, y, z, ...ACROSS].map((v) => round(v, 1e5)), r }, { track: `loop${s}`, r: bar }], width, thick, rest }));
