// Разминка перед рабочим весом и какие блины надеть на гриф.
import type { Exercise } from './db';
import { restKind } from './kind';
import { fromMass, toMass, type Settings } from './settings';

/** Блины и грифы, которые есть почти в каждом зале. */
const PLATES = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] };
export const BARS = { kg: [20, 15, 10, 7], lb: [45, 35, 25, 15] };

type Ex = Pick<Exercise, 'name' | 'equipment' | 'bar'>;
/** Вес собирают блинами на грифе. */
export const onBar = (e: Ex) => /штанга|гриф|смит/i.test(e.equipment) && !/блок|гриф-камень/i.test(e.equipment);
/** Гриф в единицах настроек: выбрал человек — как выбрал, иначе обычный для такого снаряда. */
export function barOf(e: Ex, s: Settings): number {
  const v = e.bar === undefined ? 0 : toMass(e.bar, s);
  if (v) return BARS[s.mass].find((b) => Math.abs(b - v) < 1) ?? Math.round(v * 2) / 2; // 45 фунтов — это те же 20 кг
  const [full, , small] = BARS[s.mass];
  return /ez|w-гриф|изогнут/i.test(e.equipment + e.name) ? small : full;
}

/** Блины на одну сторону. left — сколько не набралось: такого веса из этих блинов не собрать. */
export function platesOf(total: number, bar: number, s: Settings): { side: number[]; left: number } {
  let rest = Math.max(0, (total - bar) / 2);
  const side: number[] = [];
  for (const p of PLATES[s.mass]) while (rest >= p - 1e-6) { side.push(p); rest -= p; }
  return { side, left: Math.round(rest * 200) / 100 };
}

/** Разминочный подход: вес в кг. */
export interface Step { kg: number; reps: number }
/** Лёгкие подходы перед рабочим весом: у тяжёлых упражнений — 40, 60 и 80 %, у остальных хватит одного. */
export function warmSteps(e: Exercise, kg: number, s: Settings): Step[] {
  const bar = onBar(e) ? barOf(e, s) : 0, top = toMass(kg, s), step = bar ? (s.mass === 'kg' ? 2.5 : 5) : s.mass === 'kg' ? (top <= 12 ? 1 : 2) : 5;
  const plan: [number, number][] = restKind(e) === 'heavy' ? [[0.4, 10], [0.6, 5], [0.8, 3]] : [[0.5, 12]];
  const out: Step[] = [];
  for (const [part, reps] of plan) {
    const v = Math.max(bar || step, bar + Math.round((top * part - bar) / step) * step);
    if (v < top * 0.92 && toMass(out.at(-1)?.kg ?? 0, s) < v - 1e-6) out.push({ kg: fromMass(v, s), reps });
  }
  return out;
}
