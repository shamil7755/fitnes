import * as THREE from 'three';
import { SIDES, type Kit } from './kit';

// Снаряды: висы и удержания на турнике.

/**
 * Простой турник: две стойки, прикрученные к полу, и перекладина между ними — тело видно со всех сторон, а в леверах ногам ничего не мешает.
 * height — ось перекладины, r — её радиус, half — от середины до стойки, along — перекладина идёт вдоль человека (стойки спереди и сзади).
 */
export interface HighBar { kind: 'highbar'; height: number; r: number; half?: number; along?: boolean }

export function highbar(k: Kit, g: HighBar) {
  const { box, beam, bar, mat } = k, group = new THREE.Group(), h = g.height, half = g.half ?? 0.66, P = 0.07;
  if (g.along) group.rotation.y = -Math.PI / 2;
  k.group.add(group);
  for (const s of SIDES) {
    const own = g.along ? undefined : s, F = mat('frame', own), S = mat('steel', own), x = s * (half + P / 2);
    box(group, F, P, h + 0.055, P, x, (h + 0.055) / 2, 0);
    box(group, mat('rubber', own), P + 0.006, 0.02, P + 0.006, x, h + 0.061, 0, 0.008);
    // плита на полу: четыре болта и косынки
    box(group, F, 0.25, 0.014, 0.34, x, 0.009, 0, 0.005);
    for (const a of SIDES) {
      for (const b of SIDES) bar(group, S, [x + a * 0.095, 0.016, b * 0.14], [x + a * 0.095, 0.028, b * 0.14], 0.013, 16);
      beam(group, F, [x, 0.012, a * 0.15], [x, 0.25, a * 0.03], 0.012, 0.03, 0.004);
    }
    // перекладина зажата в хомуте
    bar(group, F, [s * (half - 0.024), h, 0], [x, h, 0], g.r * 1.9, 28);
  }
  bar(group, mat('steel'), [-half, h, 0], [half, h, 0], g.r, 32);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type BarholdsGear = HighBar;
export const BARHOLDS = { highbar };
