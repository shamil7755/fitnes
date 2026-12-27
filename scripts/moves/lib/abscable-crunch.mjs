// Скручивания с канатом: кулаки не двигаются относительно груди, вниз их ведёт корпус.
import * as THREE from 'three';
import { lerp } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo, flip } from './body.mjs';
import { lengthOf, overBody } from './abscable-rope.mjs';

/** Прибавить к пяти суставам позвоночника по порядку: k — доля. bow — [[начало, конец], …]. */
export const bowed = (bow, k) => bow.map(([a, c]) => lerp(a, c, k));

/** Точки и направления правой стороны, заданные для фигуры в покое, едут вместе с верхом груди; у левой — отражение. */
export function riding(b) {
  const home = b.fig.joint(b.fig.pose({}).world, 'spine_05');
  return () => {
    const m = b.world()[b.id('spine_05')], q = new THREE.Quaternion().setFromRotationMatrix(m), own = (s, v) => (s === 'r' ? v.clone() : flip(v));
    return { p: (s, v) => own(s, v).sub(home).applyMatrix4(m), d: (s, v) => own(s, v).applyQuaternion(q) };
  };
}

/**
 * Поставить правый кулак к груди и отразить: spot — место рукояти, dir — от большого пальца к мизинцу, palm — куда смотрит ладонь, pole — локоть (всё для фигуры в покое).
 * Дальше руки едут вместе с грудью сами.
 */
export function holdAtChest(b, { spot, dir, palm, pole, wrist = 0, lim }, iters = 200, log) {
  const c = riding(b)(), P = c.p('r', spot), D = c.d('r', dir).normalize(), M = c.d('r', palm).normalize(), L = c.d('r', pole);
  let best = { error: Infinity };
  for (const twist of [60, 0, -60]) {
    b.aimAt('r', P.clone().addScaledVector(L.clone().normalize(), 0.075), L, twist);
    const e = b.reach('r', (h) => [at(h.hold, P, 3000), along(h.dir, D, 57), along(h.palm, M, 20), elbowTo(h, L, 120)], { iters, wrist, stiff: 5, lim: { hand: [-40, 40], ...lim } });
    log?.(`  проба ${twist}: ошибка ${e.error.toFixed(1)}, локоть ${b.hand('r').elbow.toArray().map(cm).join(' ')}, ${b.text()}`);
    if (e.error < best.error) best = { error: e.error, arm: { ...b.arm.r, quat: b.arm.r.quat.clone() } };
  }
  b.arm.r = best.arm;
  b.mirror('r', ['arm']);
  return { error: best.error, P };
}

/**
 * Канат на обоих плечах, ролик сзади: outs — { r, l }, где пряди выходят из кулаков, long — длина пряди. Каждая ложится на своё плечо, за шеей они сходятся у карабина.
 * Возвращает { knot, strand: { r, l } }.
 */
export function yoked(skin, outs, wheel, r, long = 0.42) {
  const mid = outs.r.clone().add(outs.l).multiplyScalar(0.5), knot = mid.clone().addScaledVector(wheel.clone().sub(mid).normalize(), long * 0.85);
  let strand;
  for (let i = 0; i < 14; i++) {
    strand = Object.fromEntries(SIDES.map((s) => [s, overBody(skin, outs[s], knot, r * 1.05)]));
    const last = Object.fromEntries(SIDES.map((s) => [s, strand[s].at(-2)])), used = SIDES.reduce((k, s) => k + (lengthOf(strand[s]) - strand[s].at(-1).distanceTo(last[s])) / 2, 0);
    const c = last.r.clone().add(last.l).multiplyScalar(0.5), half = last.r.distanceTo(last.l) / 2, left = Math.max(0.05, long - used);
    knot.lerp(c.addScaledVector(wheel.clone().sub(c).normalize(), Math.sqrt(Math.max(0.0009, left * left - half * half))), i < 10 ? 0.6 : 1);
  }
  strand = Object.fromEntries(SIDES.map((s) => [s, overBody(skin, outs[s], knot, r * 1.05)]));
  return { knot, strand };
}
