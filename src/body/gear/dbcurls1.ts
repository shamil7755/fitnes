import * as THREE from 'three';
import { incline, type Incline } from './free';
import type { Kit } from './kit';

// Снаряды: сгибания с гантелями, часть первая.

/** Наклонная скамья, за спинкой которой стоят: x — её середина (рука лежит на правой половине подушки, корпус — левее). Размеры — как у incline. */
export interface SpotBench extends Omit<Incline, 'kind' | 'adjust'> { kind: 'spotbench'; x: number }

export function spotbench(k: Kit, { x, ...g }: SpotBench) {
  const group = new THREE.Group();
  group.position.x = x;
  k.group.add(group);
  incline({ ...k, group }, { ...g, kind: 'incline' });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Dbcurls1Gear = SpotBench;
export const DBCURLS1 = { spotbench };
