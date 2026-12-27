import * as THREE from 'three';
import { corners, type Kit, type Sample } from './kit';

// Снаряды: рывки, толчки и махи гирей.

/** Скользящий диск под одной стопой: где его середина на полу — tracks.slide ([x, z]); r — радиус, thick — толщина, м. */
export interface FootGlider { kind: 'footglider'; r: number; thick: number }

export function footglider(k: Kit, g: FootGlider) {
  const o = new THREE.Group(), put = ({ at }: Sample) => { if (at.slide) o.position.set(at.slide[0], 0, at.slide[1]); };
  o.userData.moving = true;
  k.group.add(o);
  k.bar(o, k.mat('plate'), [0, 0, 0], [0, g.thick, 0], g.r, 56, g.r - 0.006);
  k.bar(o, k.mat('rubber'), [0, g.thick - 0.002, 0], [0, g.thick + 0.0006, 0], g.r * 0.8, 56);
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type KbjerksGear = FootGlider;
export const KBJERKS = { footglider };
