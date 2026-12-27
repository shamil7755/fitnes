// Ленты и цепи в тягах и наклонах: петли на грифе, в которые встают стопами, штанга на цепях в раме, лента от шеи между ногами к стойке.
import * as THREE from 'three';
import { V, lerp, round } from './kit.mjs';
import { cm } from './body.mjs';
import { strap } from './bands-ring.mjs';
import { PEGS, caged } from './barsquat.mjs';
import { SHAFT } from './hinge-bar.mjs';

const turned = (x, y, z, deg) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x, y, z), (deg * Math.PI) / 180).toArray().map((v) => round(v, 1e5));
/** Ось опоры ленты (местная y) — вдоль грифа. */
const ALONG = turned(0, 0, 1, -90);

/**
 * Добавить к готовой тяге (поле extra.bar) по петле на каждую ногу: концы петли надеты на гриф по обе стороны голени, середина прижата стопой.
 * inner и outer — места на грифе от середины; foot — как у стоп в расчёте { x, z, yaw }; heel — место ленты вдоль стопы от голеностопа, half — половина прохода под стопой,
 * gap — от середины до каждой из двух полос; tight — растяжение, когда штанга на полу.
 */
export function stepped(move, { inner, outer, foot, heel = 0.01, half = 0.05, gap = 0.016, width = 0.028, tight = 1.06 }, log) {
  const { bar } = move.extra, tracks = { ...move.extra.tracks }, a = (foot.yaw * Math.PI) / 180, add = [];
  for (const [s, side] of [[-1, 'R'], [1, 'L']]) {
    const on = (x) => bar.map(([y, z]) => [round(s * x), y, z, ...ALONG]), q = turned(0, 1, 0, s * foot.yaw);
    const under = (d) => ({ at: [round(s * (foot.x + (heel + d) * Math.sin(a))), 0.004, round((foot.z ?? 0) + (heel + d) * Math.cos(a)), ...q], half });
    tracks[`in${side}`] = on(inner); tracks[`out${side}`] = on(outer);
    add.push(strap(`loop${side}`, [{ track: `in${side}`, r: 0.0147 }, under(gap), { track: `out${side}`, r: 0.0147 }, under(-gap)], { width, thick: 0.0045, tight }).gear(tracks, s < 0 ? log : null));
  }
  move.extra.tracks = tracks;
  move.extra.gear = [...move.extra.gear, ...add];
  return move;
}

// ---------- штанга на цепях ----------
/** Радиус прутка звена и шаг цепи, м — как у снаряда hungchains в src/body/gear/deads4.ts. */
const WIRE = 0.0066, PITCH = 0.0608;
/**
 * Добавить к готовому движению со штангой раму и цепи: петли перекинуты через верхние штыри, в самой нижней точке гриф лежит в них.
 * x — цепи от середины грифа, front и rear — стойки рамы от этой точки вперёд и назад, stop — на сколько страховочные штанги ниже неё.
 */
export function slung(move, { x = 0.507, half = 0.56, front = 0.36, rear = -0.72, stop = 0.2 } = {}, log) {
  const [y, z] = move.extra.bar.reduce((p, q) => (q[0] < p[0] ? q : p)), far = PEGS.high + PEGS.r + WIRE - (y - SHAFT - WIRE), links = Math.round(far / PITCH), pitch = round(far / links, 1e5);
  log?.(`цепи: гриф внизу на ${cm(y)} см, z ${cm(z)}; в половине петли ${links} звеньев, шаг ${(pitch * 1000).toFixed(1)} мм`);
  caged(move, { half, front: round(z + front), rear: round(z + rear), high: [round(z)], stop: round(y - stop) }, log);
  move.extra.gear.push({ kind: 'hungchains', x, peg: [PEGS.high, round(z), PEGS.r], links, pitch });
  return move;
}

// ---------- лента между ногами ----------
/** Нижняя и передняя кромка точек pts от a до c: так ложится натянутая лента, которая огибает тело спереди и снизу. Точки — [z, y]. */
function around(a, c, pts) {
  const d = [c[0] - a[0], c[1] - a[1]], L = Math.hypot(...d), t = [d[0] / L, d[1] / L], n = [-t[1], t[0]]; // n — в сторону от тела: вперёд и вниз
  const side = n[0] * 1 + n[1] * -1 < 0 ? -1 : 1, list = pts.map(([z, y]) => [(z - a[0]) * t[0] + (y - a[1]) * t[1], ((z - a[0]) * n[0] + (y - a[1]) * n[1]) * side]).filter(([s, h]) => s > 0.01 && s < L - 0.01 && h > 0).sort((p, q) => p[0] - q[0]);
  const hull = [[0, 0]];
  for (const p of [...list, [L, 0]]) { while (hull.length > 1 && (hull.at(-1)[1] - hull.at(-2)[1]) * (p[0] - hull.at(-2)[0]) <= (p[1] - hull.at(-2)[1]) * (hull.at(-1)[0] - hull.at(-2)[0])) hull.pop(); hull.push(p); }
  return hull.map(([s, h]) => [a[0] + t[0] * s + n[0] * h * side, a[1] + t[1] * s + n[1] * h * side]);
}

/**
 * Путь правой полосы ленты от кулака from до стойки to [x, y, z]: идёт перед животом, между бёдрами и назад. mid — насколько полоса от середины тела там, где проходит между ног.
 * Возвращает count точек: гуще всего они там, где лента огибает тело. part — кожа рядом с её дорогой.
 */
export function throughLegs(b, part, { from, to, mid, count = 14, step = 0.03, gap = 0.004 }) {
  const { P, N } = b.fig.surface(b.world(), part), pts = [];
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 0.05) { const m = Math.hypot(N[i + 1], N[i + 2]) || 1; pts.push([P[i + 2] + (N[i + 2] / m) * gap, P[i + 1] + (N[i + 1] / m) * gap]); }
  const way = around([from.z, from.y], [to.z, to.y], pts), s = [0];
  for (let i = 1; i < way.length; i++) s.push(s[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  const long = s.at(-1), at2 = (v) => { let i = 1; while (i < s.length - 1 && s[i] < v) i++; const k = (v - s[i - 1]) / (s[i] - s[i - 1]); return [lerp(way[i - 1][0], way[i][0], k), lerp(way[i - 1][1], way[i][1], k)]; };
  // где лента ближе всего к промежности
  const hip = b.hips(), q = b.turn(), G = V(0, -0.1, 0).applyQuaternion(q).add(hip);
  let near = 0, best = Infinity;
  for (let i = 0; i <= 200; i++) { const [z, y] = at2((long * i) / 200), d = Math.hypot(z - G.z, y - G.y); if (d < best) { best = d; near = (long * i) / 200; } }
  const n = count - 2, first = Math.max(0.08, near - (step * (n - 1)) / 2), ease = (v) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
  return { near, long, touch: way.length - 2, points: [from, ...Array.from({ length: n }, (_, i) => {
    const v = first + i * step, [z, y] = at2(v), x = v < near ? lerp(from.x, -mid, ease(v / (near - 0.06))) : lerp(-mid, to.x, (v - near) / (long - near));
    return V(x, y, z);
  }), to] };
}
/** Точки пути — в tracks: по две в каждой записи. */
export const wayTracks = (name, points) => Object.fromEntries(Array.from({ length: Math.ceil(points.length / 2) }, (_, i) => [name + i, [points[2 * i], points[2 * i + 1] ?? points[2 * i]].flatMap((p) => [round(p.x), round(p.y), round(p.z)])]));
