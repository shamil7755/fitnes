import { SIDES, type Kit } from './kit';

// Снаряды: подтягивания воркаута.

/**
 * Перекладина между двумя стойками, которые стоят в одной плоскости с ней: впереди и позади человека пусто, тело может качаться.
 * height — ось, r — радиус, half — от середины до стоек, deep — полозья вперёд и назад, м.
 */
export interface FreeBar { kind: 'freebar'; height: number; r: number; half: number; deep: number }

const POST = 0.07;

export function freebar(k: Kit, g: FreeBar) {
  const { group, box, beam, bar, feet, mat } = k, h = g.height, d = g.deep, up = Math.min(0.5, h * 0.4);
  for (const s of SIDES) {
    const F = mat('frame', s), R = mat('rubber', s), x = s * (g.half + POST / 2);
    box(group, F, POST, h + 0.06, POST, x, (h + 0.06) / 2, 0);
    box(group, R, POST + 0.006, 0.02, POST + 0.006, x, h + 0.066, 0, 0.008);
    // полоз вдоль хода тела и подкосы к стойке
    box(group, F, POST, 0.055, 2 * d, x, 0.034, 0);
    feet(group, [[x, 0, -d], [x, 0, d]], 0.084, 0.05, s);
    for (const e of SIDES) beam(group, F, [x, 0.05, e * (d - 0.12)], [x, up, e * 0.02], 0.04, 0.045);
    bar(group, F, [x - s * (POST / 2 + 0.022), h, 0], [x, h, 0], g.r * 1.9, 28);
  }
  bar(group, mat('steel'), [-g.half, h, 0], [g.half, h, 0], g.r, 32);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CalpullGear = FreeBar;
export const CALPULL = { freebar };
