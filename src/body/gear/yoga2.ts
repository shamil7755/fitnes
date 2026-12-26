import type { Kit } from './kit';

// Снаряды: йога стоя.

/** Блок для йоги — опора под ладонь. at — середина нижней грани [x, y, z], size — размеры вдоль x, y, z, м (настоящий — 23 × 15 × 10 см). */
export interface YogaBlock { kind: 'yogablock'; at: [number, number, number]; size: [number, number, number] }

export function yogablock(k: Kit, g: YogaBlock) {
  const [x, y, z] = g.at, [w, h, d] = g.size;
  k.box(k.group, k.mat('plate'), w, h, d, x, y + h / 2, z, 0.012);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Yoga2Gear = YogaBlock;
export const YOGA2 = { yogablock };
