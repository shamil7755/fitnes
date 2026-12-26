import * as THREE from 'three';
import { loaded, SHAFT } from './free';
import { SIDES, type Kit } from './kit';

// Снаряды: приседания.

/**
 * Машина Смита: гриф ходит только отвесно, по двум направляющим; где он сейчас — в bar: [высота, z]. z — где он ходит, half — направляющая от середины,
 * height — верх рамы, plates — блины с одной стороны, кг, stop — верх страховочных упоров.
 * block — платформа под носки: [высота, край у пяток z, дальний край z, ширина].
 */
export interface Smith { kind: 'smith'; z: number; half: number; height: number; plates: number[]; stop: number; block?: [number, number, number, number] }

const POST = 0.07;

export function smith(k: Kit, g: Smith) {
  const { group, box, bar, beam, rod, knob, feet, mat } = k, { r } = SHAFT, x = g.half, top = g.height;
  const rail = g.z - 0.052, post = rail - 0.105, back = g.z - 0.54, front = g.z + 0.56; // направляющая, стойка за ней, концы опоры
  for (const s of SIDES) {
    const F = mat('frame', s), S = mat('steel', s), R = mat('rubber', s);
    // опора на полу, стойка, вынос над направляющей и подкос сзади
    box(group, F, POST, 0.055, front - back, s * x, 0.034, (front + back) / 2);
    feet(group, [[s * x, 0, back + 0.01], [s * x, 0, front - 0.01]], 0.084, 0.05, s);
    box(group, F, POST, top - 0.05, 0.08, s * x, top / 2 + 0.025, post);
    box(group, F, POST, POST, rail - post + 0.09, s * x, top - POST / 2, (rail + post) / 2 + 0.005);
    box(group, R, POST + 0.004, POST + 0.004, 0.014, s * x, top - POST / 2, rail + 0.056, 0.006);
    beam(group, F, [s * x, 0.66, post - 0.02], [s * x, 0.05, back + 0.06], 0.05, 0.055);
    // направляющая с отбойниками внизу и вверху
    bar(group, S, [s * x, 0.055, rail], [s * x, top - 0.04, rail], 0.0135);
    bar(group, R, [s * x, 0.06, rail], [s * x, 0.125, rail], 0.027);
    bar(group, R, [s * x, top - 0.105, rail], [s * x, top - 0.07, rail], 0.027);
    // пальцы, на которые вешают гриф: через каждые 11 см
    for (let y = 0.42; y < top - 0.18; y += 0.11) {
      bar(group, S, [s * (x - 0.03), y, post + 0.008], [s * (x - 0.078), y, post + 0.008], 0.008, 16);
      bar(group, S, [s * (x - 0.074), y, post + 0.008], [s * (x - 0.08), y, post + 0.008], 0.0125, 18);
    }
    // страховочный упор: муфта на направляющей с фиксатором
    box(group, F, 0.062, 0.05, 0.062, s * x, g.stop - 0.037, rail, 0.01);
    bar(group, R, [s * x, g.stop - 0.012, rail], [s * x, g.stop, rail], 0.029, 28);
    knob(group, [s * x, g.stop - 0.037, rail + 0.03], [s * x, g.stop - 0.037, rail + 0.052], 0.018, s);
  }
  box(group, mat('frame'), x * 2, 0.055, POST, 0, 0.034, back + 0.075);
  box(group, mat('frame'), x * 2, POST, 0.06, 0, top - POST / 2, post);

  // гриф: каретки на направляющих, крюки повёрнуты от пальцев — гриф снят
  const o = new THREE.Group(), dz = rail - g.z, hook = x - 0.056;
  group.add(o);
  rod(o, mat('steel'), r, (x + 0.09) * 2, 0);
  for (const s of SIDES) {
    const F = mat('frame', s), R = mat('rubber', s);
    rod(o, mat('knurl'), r + 0.0004, 0.2, s * 0.24);
    rod(o, mat('knurl'), r + 0.0004, 0.13, s * 0.41);
    bar(o, F, [s * x, -0.068, dz], [s * x, 0.068, dz], 0.03, 32);
    for (const e of SIDES) bar(o, R, [s * x, e * 0.068, dz], [s * x, e * 0.075, dz], 0.027, 28);
    box(o, F, 0.05, 0.056, 0.074, s * x, 0, dz / 2 + 0.008, 0.012);
    rod(o, F, 0.025, 0.024, s * hook, 0, 0, 32);
    beam(o, F, [s * hook, 0.012, -0.004], [s * hook, 0.098, -0.034], 0.014, 0.032, 0.006);
    beam(o, F, [s * hook, 0.084, -0.036], [s * hook, 0.116, 0.012], 0.014, 0.024, 0.006);
  }
  loaded(k, o, g.plates, x + 0.08, 0.2);

  if (g.block) {
    // платформа под носки: корпус, сверху резина с рёбрами, чтобы стопа не скользила
    const [h, z0, z1, w] = g.block, d = z1 - z0, z = (z0 + z1) / 2;
    box(group, mat('plate'), w, h - 0.014, d, 0, (h - 0.014) / 2 + 0.003, z, 0.012);
    box(group, mat('rubber'), w - 0.004, 0.014, d - 0.004, 0, h - 0.0095, z, 0.006);
    for (let i = 0; i < 7; i++) box(group, mat('rubber'), w - 0.04, 0.006, 0.014, 0, h - 0.003, z0 + 0.024 + i * ((d - 0.048) / 6), 0.003);
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type SquatGear = Smith;
export const SQUAT = { smith };
