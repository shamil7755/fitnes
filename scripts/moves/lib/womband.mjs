// Пакет womband: короткая петля над коленями — на готовых движениях и сидя на краю стула.
import * as THREE from 'three';
import { lay } from '../../../src/body/gear/bands.ts';
import { V, deg, lerp, rad } from './kit.mjs';
import { SIDES, cm, xyz } from './body.mjs';
import { ring, strap } from './bands-ring.mjs';
import { seatOn } from './hipmob-seat.mjs';
import { Skin } from './stretch-touch.mjs';
import { bisect } from './yoga4.mjs';

/** Расстояние от нуля до многоугольника [x, z] в сторону [dx, dz]. */
export function reachTo(poly, dx, dz) {
  let far = 0;
  poly.forEach(([ax, az], i) => {
    const [bx, bz] = poly[(i + 1) % poly.length], ex = bx - ax, ez = bz - az, d = dx * ez - dz * ex;
    if (Math.abs(d) < 1e-12) return;
    const t = (ax * ez - az * ex) / d, u = (ax * dz - az * dx) / d;
    if (t > far && u >= -1e-9 && u <= 1 + 1e-9) far = t;
  });
  return far;
}
/**
 * То же, что ring из bands-ring.mjs, но сечение вмещает кожу во всех позах worlds: мышца под лентой за повтор меняет форму и не должна выпирать сквозь неё.
 * less — на сколько мм сечение всё же меньше самого широкого: столько скрывает толщина ленты, зато она меньше отстаёт от кожи в остальных позах.
 */
export function ringOver(b, worlds, side, limb, { less = 3, ...more }) {
  const rings = worlds.map((w) => ring(Object.assign(Object.create(b), { world: () => w }), side, limb, more)), [base] = rings, n = base.skin.r[0].length, ang = (i) => (i / n) * Math.PI * 2;
  const place = (o) => { const p = o.pose(worlds[0]); return new THREE.Matrix4().compose(V(...p), new THREE.Quaternion(...p.slice(3)), V(1, 1, 1)); }, inv = place(base).invert();
  const polys = rings.map((o) => { const m = inv.clone().multiply(place(o)); return o.skin.r.map((row) => row.map((v, i) => { const q = V(Math.sin(ang(i)) * v, 0, Math.cos(ang(i)) * v).divideScalar(1000).applyMatrix4(m); return [q.x, q.z]; })); });
  const r = base.skin.r.map((row, k) => row.map((_, i) => { const all = polys.map((p) => reachTo(p[k], Math.sin(ang(i)), Math.cos(ang(i))) * 1000), mean = all.reduce((x, y) => x + y, 0) / all.length; return Math.round(Math.max(mean, Math.max(...all) - less) * 10) / 10; }));
  return { ...base, skin: { ...base.skin, r } };
}

/** Петля чуть выше колен: лежит на коже обоих бёдер. worlds — позы, по которым снято сечение (без них — нынешняя). */
export const kneeLoop = (b, { above = 0.09, width = 0.05, tight = 1.15, worlds = [b.world()], ...more } = {}) => strap('knee', SIDES.map((s) => ringOver(b, worlds, s, 'thigh', { above, ...more })), { width, tight });
/** Несколько поз движения body(u) — для ringOver. */
export const poses = (b, body, list = [0, 0.25, 0.5, 0.75, 1]) => list.map((u) => { body(u); return b.world(); });

/** То же для готового повтора (выпады, где каждый кадр ставит своя функция): сечение кожи вмещает её во всех кадрах. */
export function loopOn(b, res, more, log) {
  const loop = kneeLoop(b, { worlds: res.frames.filter((_, i) => i % 8 === 0).map((f) => f.world), ...more }), rows = res.frames.map((f) => loop.tracks(f.world));
  const tracks = Object.fromEntries(Object.keys(rows[0]).map((k) => [k, rows.map((r) => r[k])]));
  res.extra.tracks = { ...res.extra.tracks, ...tracks };
  res.extra.gear = [...res.extra.gear, loop.gear(tracks, log)];
  bandSkin(b, res, log);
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

/** Внутри ли тела точка, далёкая от кожи: кожа есть с обеих сторон от неё по всем трём осям (между ногами её нет сверху или спереди). */
function deepIn({ P }, p) {
  const c = p.toArray(), seen = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < P.length; i += 3) for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3; if (Math.hypot(P[i + b] - c[b], P[i + e] - c[e]) < 0.012) seen[a * 2 + (P[i + a] > c[a] ? 1 : 0)] = 1; }
  return seen.every(Boolean);
}
/** Рёбра ленты G в кадре i готового повтора. */
const ribsAt = (G, extra, i) => { const hand = (g) => g && { p: V(...g), q: new THREE.Quaternion(...g.slice(3)) }; return lay(G, { at: Object.fromEntries(Object.entries(extra.tracks ?? {}).map(([k, l]) => [k, l[i]])), grip: hand(extra.grip?.[i]), gripL: hand(extra.gripL?.[i]) }).ribs; };
/** На сколько градусов лента поворачивается вокруг своего хода за один кадр: больше 40–50 — плоскость прыгает (между опорами закрутка около 90° и то в одну сторону, то в другую). */
export function bandTurn({ frames, extra }, log, { gear = extra.gear, name = 'лента' } = {}) {
  const G = gear.find((g) => g.kind === 'band'), edge = (r) => r[4].clone().sub(r[0]).normalize();
  let was = ribsAt(G, extra, frames.length - 1), worst = { a: 0 };
  frames.forEach((f, i) => { const now = ribsAt(G, extra, i); now.forEach((r, k) => { const a = deg(edge(r).angleTo(edge(was[k]))); if (a > worst.a) worst = { a, t: f.t, k }; }); was = now; });
  log(`${name}: поворот за кадр до ${worst.a.toFixed(0)}° (${worst.t?.toFixed(2)} с, ребро ${worst.k})${worst.a > 45 ? ' — ЛЕНТА ПЕРЕВОРАЧИВАЕТСЯ' : ''}`);
  return worst;
}
/**
 * Не режет ли лента тело: самое глубокое место ленты под кожей по кадрам, мм (плюс — снаружи). body — какие части тела сравнивать.
 * Лента на коже даёт несколько миллиметров; больше 5–6 мм внутрь — полоса проходит сквозь мышцу или кожа выпирает из-под неё. Заодно проверяется bandTurn.
 */
export function bandSkin(b, { frames, extra }, log, { gear = extra.gear, body = /^(thigh|shin|pelvis)/, every = 4, name = 'лента' } = {}) {
  const G = gear.find((g) => g.kind === 'band'), part = b.patch(`кожа ${body}`, body), rows = [];
  bandTurn({ frames, extra }, log, { gear, name });
  frames.forEach((f, i) => {
    if (i % every) return;
    const ribs = ribsAt(G, extra, i), skin = new Skin(b.fig.surface(f.world, part));
    let low = Infinity, at = null, n = 0;
    ribs.forEach((r, k) => { for (const p of r) { let d = skin.gap(p.x, p.y, p.z) * 1000; if (d < -20 && !deepIn(skin, p)) d = -d; if (d < -5) n++; if (d < low) { low = d; at = [k, p]; } } });
    rows.push([low, f.t, at, n]);
  });
  const bad = [...rows].sort((p, q) => p[0] - q[0]).slice(0, 5);
  log(`${name} под кожей: ${bad.map(([d, t, [k, p], n]) => `${d.toFixed(0)} мм (${t.toFixed(1)} с, ребро ${k}, ${p.toArray().map(cm).join(' ')}, точек глубже 5 мм — ${n})`).join('; ')}`);
  return rows;
}
