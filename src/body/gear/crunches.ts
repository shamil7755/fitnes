import { SIDES, type Kit } from './kit';

// Снаряды: скручивания и подъёмы корпуса.

/**
 * Упор для ног на присоске: основание стоит на полу между стопами, мягкая поперечина прижимает подъёмы стоп.
 * bar — ось поперечины [высота, z], r — радиус накладки, half — половина длины.
 */
export interface Footbar { kind: 'footbar'; bar: [number, number]; r: number; half: number }

export function footbar(k: Kit, g: Footbar) {
  const { group, rod, bar, beam, knob, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), [y, z] = g.bar;
  // присоска: широкий резиновый край, купол и рычаг, которым её прижимают
  const disk = (r: number, y0: number, y1: number, m: typeof F) => bar(group, m, [0, y0, z], [0, y1, z], r, 48);
  disk(0.074, 0, 0.008, R);
  disk(0.066, 0.008, 0.018, R);
  disk(0.052, 0.018, 0.04, F);
  disk(0.03, 0.04, 0.052, F);
  beam(group, R, [0, 0.036, z + 0.03], [0, 0.03, z + 0.115], 0.026, 0.01, 0.004);
  // стойка из двух труб: внутренняя выдвигается, фиксатор держит высоту
  const mid = Math.max(0.09, y - 0.045);
  bar(group, F, [0, 0.05, z], [0, mid, z], 0.0165, 28);
  bar(group, S, [0, mid, z], [0, y, z], 0.0125, 24);
  knob(group, [0, mid - 0.014, z + 0.014], [0, mid - 0.014, z + 0.042], 0.014);
  // поперечина с мягкими накладками
  rod(group, S, 0.0115, 2 * g.half + 0.016, 0, y, z);
  for (const e of SIDES) {
    bar(group, mat('pad'), [e * 0.03, y, z], [e * g.half, y, z], g.r, 40);
    for (const [a, b] of [[0.024, 0.03], [g.half, g.half + 0.006]]) bar(group, R, [e * a, y, z], [e * b, y, z], g.r * 0.9, 40);
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CrunchesGear = Footbar;
export const CRUNCHES = { footbar };
