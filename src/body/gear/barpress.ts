import * as THREE from 'three';
import { SIDES, type Kit } from './kit';

// Снаряды: жимы штанги, резины и блоков над головой.

/** Гимнастическая палка в двух руках: r — радиус, half — половина длины, м. Место — tracks.bar: [высота, z], как у штанги. */
export interface PressStick { kind: 'pressstick'; r: number; half: number }

export function pressstick(k: Kit, g: PressStick) {
  const o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  // деревянная палка с тонкими кольцами слоёв и резиновыми наконечниками
  k.rod(o, k.mat('pad'), g.r, g.half * 2 - 0.04, 0);
  for (const s of SIDES) {
    k.rod(o, k.mat('rubber'), g.r + 0.0022, 0.045, s * (g.half - 0.0225));
    k.rod(o, k.mat('steel'), g.r + 0.0009, 0.006, s * (g.half - 0.05));
  }
  k.poses.push(({ bar }) => { if (bar) o.position.set(0, bar[0], bar[1]); });
  k.reach.push(({ bar }) => (bar ? SIDES.map((s) => new THREE.Vector3(s * g.half, bar[0], bar[1])) : []));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type BarpressGear = PressStick;
export const BARPRESS = { pressstick };
