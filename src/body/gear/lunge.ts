import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: платформа для зашагиваний.

/**
 * Платформа из стальной трубы с резиновым верхом: top — высота, width — вдоль x, depth — вдоль z, at — где середина верха [x, z].
 * Ножки книзу расходятся, а сзади стоят отвесно: оттуда на платформу шагают.
 */
export interface StepBox { kind: 'stepbox'; top: number; width: number; depth: number; at?: [number, number] }

export function stepbox(k: Kit, g: StepBox) {
  const { box, beam, mat } = k, F = mat('frame'), R = mat('rubber'), group = new THREE.Group(), w = g.width / 2, d = g.depth / 2, skin = 0.016;
  k.group.add(group);
  group.position.set(g.at?.[0] ?? 0, 0, g.at?.[1] ?? 0);
  // верх: стальной лист с резиной, поперёк — нескользящие полосы
  box(group, R, g.width, skin, g.depth, 0, g.top - skin / 2, 0, 0.007);
  const rows = 7;
  for (let i = 0; i < rows; i++) box(group, mat('plate'), g.width - 0.07, 0.004, 0.014, 0, g.top - 0.0012, -d + 0.05 + (i * (g.depth - 0.1)) / (rows - 1), 0.0015);
  box(group, F, g.width - 0.012, 0.034, g.depth - 0.012, 0, g.top - skin - 0.017, 0, 0.006);
  // ножка: от угла под листом до пола; t = 0 — наверху, 1 — внизу
  const under = g.top - skin - 0.034, leg = (s: number, f: number, t: number): P3 => [s * (w - 0.036 + 0.052 * t), under + (0.02 - under) * t, f * (d - 0.036) + (f > 0 ? 0.052 * t : 0)];
  const rung = (y: number) => (under - y) / (under - 0.02);
  for (const s of SIDES) {
    for (const f of SIDES) { beam(group, F, leg(s, f, -0.02), leg(s, f, 1), 0.04, 0.04, 0.006); const [x, , z] = leg(s, f, 1); box(group, R, 0.054, 0.034, 0.054, x, 0.017, z, 0.01); }
    beam(group, F, leg(s, -1, rung(0.11)), leg(s, 1, rung(0.11)), 0.03, 0.03, 0.005);
  }
  for (const f of SIDES) beam(group, F, leg(-1, f, rung(0.11)), leg(1, f, rung(0.11)), 0.03, 0.03, 0.005);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type LungeGear = StepBox;
export const LUNGE = { stepbox };
