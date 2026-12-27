import { SIDES, type Kit } from './kit';

// Снаряды: ягодицы: мостики и отведения.

/** Штыри под ленту на стойках силовой рамы: x — от середины, y — высота оси, r — радиус; торчат от грани стойки z на long м (плюс — вперёд, к ступням). */
export interface BandPins { kind: 'bandpins'; x: number; y: number; z: number; r: number; long: number }

const POST = 0.07; // стойка рамы, как в barsquat.ts

export function bandpins(k: Kit, g: BandPins) {
  const e = Math.sign(g.long), end = g.z + g.long;
  for (const s of SIDES) {
    const S = k.mat('steel', s), R = k.mat('rubber', s);
    // хомут на стойке, штырь и бортик, чтобы лента не соскочила
    k.box(k.group, R, POST + 0.016, 0.07, POST + 0.016, s * g.x, g.y, g.z - e * POST / 2, 0.006);
    k.bar(k.group, S, [s * g.x, g.y, g.z], [s * g.x, g.y, end], g.r, 28);
    k.bar(k.group, R, [s * g.x, g.y, end], [s * g.x, g.y, end + e * 0.012], g.r * 1.75, 28);
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Hips2Gear = BandPins;
export const HIPS2 = { bandpins };
