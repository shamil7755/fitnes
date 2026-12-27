// Растяжка на коврике: сидя с одной прямой ногой, с двумя прямыми, продольный шпагат.
import * as THREE from 'three';
import { bisect, floorText, layLeg, lieDown, matUnder, skinText, table } from '../stretch2.mjs';
import { X, Y, Z, flip, flipQ, spin } from './body.mjs';
import { V, deg, rad } from './kit.mjs';
import { legShell } from './stretch2-skin.mjs';
import { shinDown } from './yoga-floor.mjs';

/** Верх коврика. */
export const F = 0.012;
/** Чем сидят. */
const seatOf = (b) => b.patch('butt', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.68 && p[1] < 1.0 && p[2] < 0.08);

/** Сесть: ягодицы чуть вдавлены в коврик, таз над z. legs() ставит ноги. Возвращает высоту таза. */
export function seatDown(b, legs, z = 0, from = 0.11) {
  let y = from;
  for (let i = 0; i < 4; i++) { b.hipsAt(V(0, y, z)); legs(); y += F - 0.004 - b.gap(seatOf(b), Y, 0); }
  b.hipsAt(V(0, y, z)); legs();
  return y;
}

/**
 * Сидя: правая нога прямая, носок вверх; левая согнута — стопа стоит на наружном ребре, подошва прижата к правому бедру изнутри, колено лежит на коврике.
 * shape(u, …) ставит корпус (u = 1 — самый глубокий наклон). Возвращает body(u, …): поставить всё тело, ноги с места не сходят.
 */
export function seatedFour(b, shape, { point = 8, bend = 5 } = {}, log) {
  const w0 = b.fig.pose({}).world, a0 = b.fig.joint(w0, 'foot_l'), t0 = b.fig.joint(w0, 'toes_l'), yaw0 = deg(Math.atan2(t0.x - a0.x, t0.z - a0.z));
  const sole = b.patch('sole l', /^(foot|toes)_l$/), low = b.patch('low leg l', /^(shin(_ease\d)?_l|thigh_ease2_l|thigh_l)$/, (p) => p[1] < 0.6), calf = b.patch('calf r', /^(shin(_ease\d)?_r)$/);
  const turn = spin(Y, 8).multiply(spin(Z, -84)).multiply(spin(Y, -yaw0)), left = { x: 0.065, y: 0.055, z: 0.3, k: -0.1 };
  let heel;
  const legs = () => {
    const l = layLeg(b, 'r', { x: 0.1, bend, point, roll: 6, z: heel }), put = () => b.legTo('l', { p: V(left.x, left.y, left.z), q: turn, pole: V(1, left.k, 0.15) });
    heel ??= l.z;
    return { r: l, l: put(), put };
  };
  // место левой стопы: ребро на коврике, подошва на бедре, колено на коврике
  const settle = () => {
    for (let i = 0; i < 3; i++) {
      const { put } = legs(), shell = legShell(b, 'r', { face: Y }), v = V(0, 0, 0);
      left.y -= b.gap(sole, Y, F) + 0.003; put();
      left.x = bisect((x) => { left.x = x; put(); const P = b.surface(sole); let g = 1; for (let j = 0; j < P.length; j += 3) g = Math.min(g, shell.gap(v.set(P[j], P[j + 1], P[j + 2]))); return g + 0.002; }, -0.02, 0.16);
      left.k = bisect((k) => { left.k = k; put(); return b.gap(low, Y, F) + 0.003; }, 0.5, -0.9);
    }
  };
  // пятка стоит так, чтобы в растяжке икра только касалась коврика
  const plantHeel = () => { heel = undefined; const h = b.joint('thigh_r'); heel = bisect((z) => { heel = z; legs(); return b.gap(calf, Y, F) + 0.004; }, h.z + 0.79, h.z + 0.821); legs(); };
  const seat = (u) => { shape(u); return [seatDown(b, legs)]; };
  seat(1); plantHeel(); settle(); seat(1); plantHeel(); settle(); plantHeel();
  const sitting = table(6, seat);
  log?.(`пятка z ${(heel * 100).toFixed(1)}, левая стопа ${[left.x, left.y, left.z].map((v) => (v * 100).toFixed(1)).join(' ')}`);
  return (u, ...rest) => { shape(u, ...rest); b.hipsAt(V(0, sitting(u)[0], 0)); return legs(); };
}

/**
 * Шпагат: правая нога впереди, прямая, скользит пяткой по коврику; левая сзади — колено и голень лежат на коврике, бедро идёт от колена к тазу.
 * a — на сколько ° левое бедро отклонено от отвеса (10 — таз над коленом, 85 — бедро почти лежит), z — где левое колено, rise — его сустав над ковриком;
 * bend, point, roll, x — правая нога, back — левое колено от середины, drop — оттянутость задней стопы. Таз ставится сам. Возвращает обе ноги.
 */
export function splitLegs(b, { a, z, rise = 0.042, bend = 4, point = 14, roll = 4, x = 0.075, back = 0.09, drop = 27 }) {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a));
  for (let i = 0; i < 2; i++) { const w = b.world(), h = b.hips(w), t = b.joint('thigh_l', w), L = Math.sqrt(0.4223 ** 2 - (t.x - back) ** 2); b.hipsAt(V(h.x, h.y - t.y + F + rise + L * c, h.z - t.z + z + L * s)); }
  const front = layLeg(b, 'r', { x, bend, point, roll }), g = shinDown(b.fig, { x: back, z, drop, knee: rise + 0.002, ankle: 0.033 });
  // колено всегда смотрит вниз: у почти прямой ноги направление «таз — колено» уже ничего не значит, и нога крутилась бы вокруг себя
  const rear = b.legTo('l', { p: flip(g.A), q: flipQ(g.q), toes: flipQ(g.toes), pole: V(0, -1, 0) });
  return { front, rear: { ...rear, off: b.joint('shin_l').distanceTo(flip(g.K)) * 1000 } };
}
/**
 * На какой высоте должен стоять сустав левого колена, чтобы кожа колена вдавилась в коврик на sink. a — отклонение бедра от отвеса, как в splitLegs, set(rise) ставит ноги.
 * Выше прямой «таз — голеностоп» колено не поднимается: иначе нога согнулась бы в обратную сторону.
 */
export function kneeRise(b, set, a, sink = 0.004) {
  const skin = b.patch('колено l снизу', /^(shin|thigh)(_ease\d)?_l$/, (p, n) => n[2] > 0.2 && p[1] < 0.5 && p[1] > 0.3), top = Math.min(0.12, 0.033 + 0.3995 * Math.sin(rad(88.4 - a))), f = (r) => { set(r); return b.gap(skin, Y, F) + sink; };
  return f(top) <= 0 ? top : bisect(f, 0.015, top, 12);
}
export { THREE, X, Y, Z, bisect, flip, flipQ, floorText, layLeg, lieDown, matUnder, rad, skinText, table };
