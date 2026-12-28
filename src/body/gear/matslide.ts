import * as THREE from 'three';
import { corners, type Kit, type Sample } from './kit';

// Снаряды: слайдеры и скалолазы.

/** Два скользящих диска, под каждой стопой или ладонью свой: где их середины на полу — tracks.slideR и tracks.slideL ([x, z]); r — радиус, thick — толщина, м. */
export interface MatSliders { kind: 'matsliders'; r: number; thick: number }

export function matsliders(k: Kit, g: MatSliders) {
  for (const track of ['slideR', 'slideL']) {
    const o = new THREE.Group(), put = ({ at }: Sample) => { const p = at[track]; if (p) o.position.set(p[0], 0, p[1]); };
    o.userData.moving = true;
    k.group.add(o);
    k.bar(o, k.mat('plate'), [0, 0, 0], [0, g.thick, 0], g.r, 56, g.r - 0.006);
    k.bar(o, k.mat('rubber'), [0, g.thick - 0.002, 0], [0, g.thick + 0.0006, 0], g.r * 0.8, 56);
    k.poses.push(put);
    k.reach.push((s) => { put(s); return corners(o); });
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type MatslideGear = MatSliders;
export const MATSLIDE = { matsliders };
