import * as THREE from 'three';
import { calfblock, toeStep, type CalfBlock } from './calves-step';
import { SIDES, type Kit } from './kit';

// Снаряды: икры и стопы.

/** Низкая доска под носки, лежит прямо на полу: y — верх, z — край под пятками, width — ширина, deep — длина вперёд. */
export interface ToeBoard { kind: 'toeboard'; y: number; z: number; width: number; deep: number }

export function toeboard(k: Kit, g: ToeBoard) {
  toeStep(k, k.group, { ...g, thick: g.y - 0.004 });
  // нескользящие полоски снизу
  for (const s of SIDES) k.box(k.group, k.mat('rubber'), 0.05, 0.012, g.deep - 0.03, s * (g.width / 2 - 0.05), 0.006, g.z + g.deep / 2, 0.003);
}

/** Такая же подставка под носки, как calfblock, но сдвинута вбок на x: под одну ногу. */
export interface ToeStep extends Omit<CalfBlock, 'kind'> { kind: 'toestep'; x: number }

export function toestep(k: Kit, g: ToeStep) {
  const group = new THREE.Group();
  group.position.x = g.x;
  k.group.add(group);
  calfblock({ ...k, group }, { ...g, kind: 'calfblock' });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Calves2Gear = ToeBoard | ToeStep;
export const CALVES2 = { toeboard, toestep };
