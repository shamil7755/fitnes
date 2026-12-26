// Сидя на торце скамьи: носки на подставке, вес на бёдрах у коленей.
import { V, round } from './kit.mjs';
import { Y, along, at, cm, elbowTo, flip, flipQ, toLine } from './body.mjs';
import { sit } from './base.mjs';
import { ankleAt, onBall, range } from './calves-raise.mjs';

export const SEAT = { top: 0.45, width: 0.29, length: 0.95, thick: 0.075, edge: 0.09 };
export const seatBench = () => ({ kind: 'bench', top: SEAT.top, width: SEAT.width, length: SEAT.length, thick: SEAT.thick, from: round(SEAT.edge - SEAT.length), alone: true });

/** Поставить стопу s на носок с наклоном подошвы tilt; колено смотрит вперёд и вверх. */
export function toePress(b, s, place, tilt) {
  const f = onBall(b.fig, place, tilt), pole = f.dir.clone().add(Y), k = s === 'r' ? [(v) => v, (q) => q] : [flip, flipQ];
  return { ...b.legTo(s, { p: k[0](f.p), q: k[1](f.q), pole: k[0](pole), toes: k[1](f.toes) }), tilt };
}

/** Сесть и найти ход стопы: возвращает legs(k) — 0 внизу, 1 на носках. sides — какие ноги работают, остальные стоят на полу. */
export function seated(b, { place, lean = 6, sides = ['r', 'l'], rest, turn = [22, -40] }, log) {
  const feet = { x: place.x - 0.012, z: place.z - 0.114, y: place.y, yaw: place.yaw };
  sit(b, { top: SEAT.top, z: 0, lean, spine: [1, 1, 1, 0, 0], neck: [-1, -2, -2], feet: { r: feet, l: sides.includes('l') ? feet : rest }, seat: [-0.17, SEAT.edge - 0.02], half: 0.13, sink: 0.015 }, log);
  const set = (tilt) => { let r; for (const s of sides) r = toePress(b, s, place, tilt); return r; }, tilt = range(b, turn, set, log);
  return (k) => set(tilt(k));
}

/**
 * Гантель стоит торцом на бедре: share — место от таза до колена, tall — от торца до середины рукояти, sink — насколько вдавлена.
 * Возвращает place(world) → { c, n }: середина рукояти и направление гантели вверх, вслед за бедром.
 */
export function onThighEnd(b, s, { share, tall, radius, sink = 0.007 }, log) {
  const w = b.world(), hip = b.joint('thigh_' + s, w), d = b.joint('shin_' + s, w).sub(hip), p = hip.clone().addScaledVector(d, share);
  d.normalize();
  const n = Y.clone().addScaledVector(d, -d.y).normalize(), P = b.surface(b.patch('thigh ' + s, new RegExp(`^(thigh|shin)(_ease\\d)?_${s}$`)), w), v = V(0, 0, 0);
  let top = 0;
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(p); const h = v.dot(n); if (v.addScaledVector(n, -h).length() < radius) top = Math.max(top, h); }
  log?.(`бедро ${s}: кожа в ${cm(top)} см над его осью, гантель стоит в ${cm(p.distanceTo(b.joint('shin_' + s, w)))} см от колена`);
  const m = w[b.id('thigh_' + s)].clone().invert(), c0 = p.addScaledVector(n, top + tall - sink).applyMatrix4(m), n0 = n.transformDirection(m);
  return (world = b.world()) => { const k = world[b.id('thigh_' + s)]; return { c: c0.clone().applyMatrix4(k), n: n0.clone().transformDirection(k) }; };
}
/** Рука держит стоящую гантель за рукоять, большим пальцем вверх. */
export function holdUp(b, s, spot, { pole, iters = 50, wrist = 0 }) {
  const { c, n } = spot(), axis = n.clone().negate();
  return { ...b.reach(s, (h) => [at(h.hold, c), along(h.dir, axis), elbowTo(h, pole, 120)], { iters, wrist }), c };
}
/** Высота грифа (или валика радиуса r), который лежит на бёдрах в месте z. */
export function onLapBar(b, z, r, sink) {
  const thighs = b.patch('thighs', /^(thigh|shin)/);
  let y = 0.9;
  for (let i = 0; i < 40; i++) y -= toLine(b.surface(thighs), V(-0.2, y, z), V(0.2, y, z)).gap - r + sink;
  return y;
}
export { ankleAt };
