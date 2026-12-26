import * as THREE from 'three';
import { lowcable, type LowCable } from './cablecurls';
import type { Kit, Sample } from './kit';

// Снаряды: вращения плеча, шраги, резина.

/**
 * Блочная стойка сбоку от человека, с одиночной рукоятью в правой руке (та же, что lowcable из cablecurls.ts, но повёрнутая):
 * side — с какой стороны она стоит: 1 — слева (x > 0), −1 — справа; far — как далеко от середины её передняя труба, z — напротив какого места тела ролик, pulley — его высота.
 */
export interface SideCable { kind: 'sidecable'; side: 1 | -1; far: number; z: number; pulley: number; r: number; rope: number }

export function sidecable(k: Kit, g: SideCable) {
  const inner = new THREE.Group(), poses: Kit['poses'] = [], reach: Kit['reach'] = [];
  // стойка собрана лицом к −z: четверть оборота ставит её сбоку, лицом к человеку
  inner.rotation.y = g.side * Math.PI / 2;
  k.group.add(inner);
  const own: LowCable = { kind: 'lowcable', x: -g.side * g.z, z: g.far, pulley: g.pulley, hold: 'handle', r: g.r, rope: g.rope };
  lowcable({ ...k, group: inner, poses, reach }, own);
  const turn = inner.quaternion.clone(), back = turn.clone().invert();
  const local = (s: Sample): Sample => ({ ...s, gripL: undefined, grip: s.grip && { p: s.grip.p.clone().applyQuaternion(back), q: back.clone().multiply(s.grip.q) } });
  k.poses.push((s) => { const own = local(s); poses.forEach((f) => f(own)); });
  k.reach.push((s) => { const own = local(s); return reach.flatMap((f) => f(own)).map((p) => p.applyQuaternion(turn)); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type RotatorsGear = SideCable;
export const ROTATORS = { sidecable };
