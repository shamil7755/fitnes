import * as THREE from 'three';
import type { Kit } from '../kit';

/** Слайдеры под ладонями: круглые диски, at — где их середина [x, z], thick — толщина. */
export interface Sliders { kind: 'sliders'; at: [number, number][]; r: number; thick: number }

function sliders(k: Kit, g: Sliders) {
  for (const [x, z] of g.at) {
    k.add(k.group, new THREE.CylinderGeometry(g.r, g.r, g.thick * 0.55, 48), k.mat('rubber'), x, g.thick * 0.275, z);
    k.add(k.group, new THREE.CylinderGeometry(g.r * 0.9, g.r * 0.97, g.thick * 0.5, 48), k.mat('frame'), x, g.thick * 0.75, z);
  }
}
export const GEAR = { sliders };
