import type { Exercise, WorkSet } from './db';
import { addDays, today, weekStart } from './dates';
import { isStrength, worksOf, type Levels } from '../body/works';

export const workoutDates = (sets: WorkSet[]) => [...new Set(sets.map((s) => s.date))].sort();

export function sinceDays(sets: WorkSet[], days: number) {
  const from = addDays(today(), -(days - 1));
  return sets.filter((s) => s.date >= from);
}

/** Сколько разных упражнений в каждой тренировке, в сумме. */
export const exerciseCount = (sets: WorkSet[]) => new Set(sets.map((s) => `${s.date}|${s.exerciseId}`)).size;

/** Нагрузка по мышцам 0…1 (самая нагруженная = 1) — для яркости подсветки. Еле заметная помощь не подсвечивается, а растяжка и кардио — если силовых не было. */
export function muscleLevels(sets: WorkSet[], byId: Map<number, Exercise>): Levels {
  const acc: Levels = {}, hard = sets.filter((x) => { const e = byId.get(x.exerciseId); return !!e && !x.warm && isStrength(e); });
  for (const x of hard.length ? hard : sets) {
    const e = byId.get(x.exerciseId);
    if (e && !x.warm) for (const [m, v] of Object.entries(worksOf(e))) if (v >= 0.3) acc[m] = (acc[m] ?? 0) + v;
  }
  const max = Math.max(0, ...Object.values(acc)) || 1, out: Levels = {};
  for (const [m, v] of Object.entries(acc)) if (v / max >= 0.12) out[m] = v / max;
  return out;
}

/** Поднято по неделям за последние n недель, от старой к текущей. */
export function weekly(sets: WorkSet[], kg: (sets: WorkSet[]) => number, n = 8) {
  const thisWeek = weekStart(today()), weeks = new Map(Array.from({ length: n }, (_, i) => [addDays(thisWeek, -7 * (n - 1 - i)), [] as WorkSet[]]));
  for (const x of sets) weeks.get(weekStart(x.date))?.push(x);
  return [...weeks].map(([week, list]) => ({ week, value: kg(list) }));
}
