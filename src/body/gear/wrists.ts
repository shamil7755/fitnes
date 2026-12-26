import * as THREE from 'three';
import { SIDES, type Kit } from './kit';
import { loaded, SHAFT } from './free';

// Снаряды: предплечья.

/** Короткая прямая штанга, 1,15 м: такой удобно работать сидя, одними кистями. plates — блины с одной стороны, от тяжёлого к лёгкому, кг. */
export interface ShortBar { kind: 'shortbar'; plates: number[] }

export function shortbar(k: Kit, g: ShortBar) {
  const { rod, mat } = k, { r } = SHAFT, moving = new THREE.Group(), inner = 0.42;
  k.group.add(moving);
  rod(moving, mat('steel'), r, inner * 2, 0);
  // насечка под ладонями, между ними и у втулок — гладкий гриф
  for (const s of SIDES) rod(moving, mat('knurl'), r + 0.0004, 0.23, s * 0.215);
  loaded(k, moving, g.plates, inner, 0.13);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type WristsGear = ShortBar;
export const WRISTS = { shortbar };
