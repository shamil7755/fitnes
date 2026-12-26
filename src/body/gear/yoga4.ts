import type { Kit } from './kit';

// Снаряды: йога сидя и лёжа.

/** Плед, сложенный в несколько слоёв: опора под плечи. y — на чём лежит, thick — высота стопки, z — середина. */
export interface Plaid { kind: 'plaid'; width: number; length: number; thick: number; y: number; z: number; layers?: number }

function plaid(k: Kit, g: Plaid) {
  const n = g.layers ?? 3, h = g.thick / n;
  // слои чуть разной длины: видно, что ткань сложена
  for (let i = 0; i < n; i++) {
    const less = (n - 1 - i) % 2 ? 0.014 : 0;
    k.box(k.group, k.mat(i % 2 ? 'cord' : 'rubber'), g.width - less, h, g.length - less, 0, g.y + h * (i + 0.5), g.z, h * 0.45);
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Yoga4Gear = Plaid;
export const YOGA4 = { plaid };
