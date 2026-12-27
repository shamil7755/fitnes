import * as THREE from 'three';
import { SHAFT, loaded } from './free';
import { SIDES, type Kit } from './kit';

// Снаряды: шраги и тяжёлые становые. Толстый гриф и плинты под блины.

/** Толстый гриф: одна гладкая труба радиуса r от торца до торца, блины надеты прямо на неё. plates — блины с одной стороны, кг. */
export interface ThickBar { kind: 'thickbar'; r: number; plates: number[] }
/** Два плинта под блинами: top — верх, inner — ближний к человеку край от середины, width — вдоль грифа, depth и z — глубина и середина вдоль z. Блины стоят в неглубоком ложе и не скатываются. */
export interface PullBlocks { kind: 'pullblocks'; top: number; inner: number; width: number; depth: number; z: number }

export function thickbar(k: Kit, g: ThickBar) {
  const moving = new THREE.Group(), { inner, sleeve } = SHAFT, end = inner + 0.022 + sleeve;
  k.group.add(moving);
  k.rod(moving, k.mat('steel'), g.r, inner * 2, 0, 0, 0, 40);
  // торцы закрыты заглушками
  for (const s of SIDES) k.rod(moving, k.mat('rubber', s), g.r * 0.94, 0.008, s * (end + 0.001), 0, 0, 32);
  loaded(k, moving, g.plates, inner, sleeve);
}

export function pullblocks(k: Kit, g: PullBlocks) {
  const { group, box, mat } = k, skin = 0.014, rows = Math.max(2, Math.round((g.top - skin) / 0.095)), h = (g.top - skin) / rows;
  for (const s of SIDES) {
    const x = s * (g.inner + g.width / 2), F = mat('frame', s), R = mat('rubber', s), P = mat('plate', s);
    for (let i = 0; i < rows; i++) {
      const y = i * h;
      // ящик стоит на ящике: внизу у каждого тонкий тёмный шов
      box(group, R, g.width - 0.016, 0.008, g.depth - 0.016, x, y + 0.004, g.z, 0.003);
      box(group, P, g.width, h - 0.008, g.depth, x, y + 0.008 + (h - 0.008) / 2, g.z, 0.008);
      // прорези для рук: спереди, сзади и снаружи
      for (const e of SIDES) box(group, R, 0.12, 0.026, 0.004, x, y + h * 0.58, g.z + e * (g.depth / 2 + 0.0004), 0.0015);
      box(group, R, 0.004, 0.026, 0.14, x + s * (g.width / 2 + 0.0004), y + h * 0.58, g.z, 0.0015);
    }
    // резина сверху и бортики, которые не дают штанге укатиться
    box(group, R, g.width - 0.006, skin, g.depth - 0.006, x, g.top - skin / 2, g.z, 0.005);
    for (const e of SIDES) box(group, F, g.width - 0.02, 0.03, 0.03, x, g.top + 0.013, g.z + e * (g.depth / 2 - 0.022), 0.008);
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Shrugs2Gear = ThickBar | PullBlocks;
export const SHRUGS2 = { thickbar, pullblocks };
