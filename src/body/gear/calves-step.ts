import * as THREE from 'three';
import { SIDES, type Kit } from './kit';

// Подставка под носки: отдельная и у тренажёров для икр.

/** Подставка под носки: y — верх, z — где кончается ровная часть: дальше край закруглён вниз, и пятки могут опускаться ниже. width — ширина, deep — длина вперёд. */
export interface CalfBlock { kind: 'calfblock'; y: number; z: number; width: number; deep: number }

/** Радиус скругления у края под подушечками стоп, м. */
const EDGE = 0.02;

/** Площадка под носки: скруглённый край и рифлёная резина сверху. thick — толщина. */
export function toeStep(k: Kit, to: THREE.Object3D, { y, z, width, deep, thick = 0.05 }: { y: number; z: number; width: number; deep: number; thick?: number }) {
  const { box, rod, mat } = k, R = mat('rubber');
  box(to, mat('frame'), width, thick - 0.006, deep, 0, y - 0.006 - (thick - 0.006) / 2, z + deep / 2, 0.004);
  box(to, mat('plate'), width - 0.008, 0.006, deep - 0.006, 0, y - 0.005, z + deep / 2, 0.002);
  rod(to, R, EDGE, width + 0.006, 0, y - EDGE, z, 32);
  const n = Math.floor((deep - 0.02) / 0.024);
  for (let i = 0; i < n; i++) box(to, R, width - 0.012, 0.008, 0.016, 0, y - 0.004, z + 0.012 + i * 0.024, 0.002);
}

/** Низкая подставка на полу: под штангу и гантели. */
export function calfblock(k: Kit, g: CalfBlock) {
  const { group, box, mat } = k, F = mat('frame'), R = mat('rubber');
  toeStep(k, group, { y: g.y, z: g.z, width: g.width, deep: g.deep });
  // две опоры во всю длину на резиновых башмаках: подставка не опрокидывается, когда вес у самого края
  for (const s of SIDES) {
    box(group, F, 0.05, g.y - 0.05, g.deep - 0.02, s * (g.width / 2 - 0.045), (g.y - 0.05) / 2 + 0.008, g.z + g.deep / 2, 0.006);
    box(group, R, 0.064, 0.016, g.deep, s * (g.width / 2 - 0.045), 0.009, g.z + g.deep / 2, 0.005);
  }
}

/** Подставка тренажёра: площадка на двух брусках, под ними поперечины на резиновых опорах. Верх поперечин — 6 см от пола. */
export function stepBase(k: Kit, { y, z, width, deep, wide }: { y: number; z: number; width: number; deep: number; wide: number }) {
  const { group, box, feet, mat } = k, F = mat('frame'), thick = 0.046, low = 0.0615;
  toeStep(k, group, { y, z, width, deep, thick });
  for (const s of SIDES) box(group, F, 0.05, y - thick - low, deep - 0.03, s * (width / 2 - 0.05), (y - thick + low) / 2, z + deep / 2 + 0.005, 0.005);
  for (const at of [z + 0.05, z + deep - 0.045]) { box(group, F, wide, 0.055, 0.07, 0, 0.034, at); feet(group, [[-wide / 2 + 0.005, 0, at], [wide / 2 - 0.005, 0, at]], 0.05, 0.082); }
}
