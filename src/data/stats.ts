import type { Exercise, WorkSet } from './db';
import { addDays, today, weekStart } from './dates';
import { musclesOf } from './catalog';

export const tonnage = (sets: WorkSet[]) => sets.reduce((s, x) => s + x.reps * x.weight, 0);

export const workoutDates = (sets: WorkSet[]) => [...new Set(sets.map((s) => s.date))].sort();

export function sinceDays(sets: WorkSet[], days: number) {
  const from = addDays(today(), -(days - 1));
  return sets.filter((s) => s.date >= from);
}

/** Сколько разных упражнений в каждой тренировке, в сумме. */
export const exerciseCount = (sets: WorkSet[]) => new Set(sets.map((s) => `${s.date}|${s.exerciseId}`)).size;

export function musclesFor(sets: WorkSet[], byId: Map<number, Exercise>) {
  return [...new Set(sets.flatMap((s) => musclesOf(byId.get(s.exerciseId)?.groups ?? [])))];
}

/** Доля подходов по группам мышц: главная группа упражнения — вес 1, остальные — 0,5. */
export function groupShare(sets: WorkSet[], byId: Map<number, Exercise>) {
  const acc = new Map<string, number>();
  for (const s of sets) {
    const groups = byId.get(s.exerciseId)?.groups ?? [];
    groups.forEach((g, i) => acc.set(g, (acc.get(g) ?? 0) + (i === 0 ? 1 : 0.5)));
  }
  const total = [...acc.values()].reduce((a, b) => a + b, 0) || 1;
  return [...acc.entries()].map(([g, v]) => ({ group: g, share: v / total })).sort((a, b) => b.share - a.share);
}

/** Нагрузка по мышцам 0…1 (самая нагруженная = 1) — для яркости подсветки. */
export function muscleLevels(sets: WorkSet[], byId: Map<number, Exercise>) {
  const acc: Record<string, number> = {};
  for (const { group, share } of groupShare(sets, byId)) for (const m of musclesOf([group])) acc[m] = Math.max(acc[m] ?? 0, share);
  const max = Math.max(0, ...Object.values(acc)) || 1;
  for (const m in acc) acc[m] /= max;
  return acc;
}

/** Тоннаж по неделям за последние n недель, от старой к текущей. */
export function weeklyTonnage(sets: WorkSet[], n = 8) {
  const thisWeek = weekStart(today());
  const weeks = Array.from({ length: n }, (_, i) => addDays(thisWeek, -7 * (n - 1 - i)));
  const sums = new Map(weeks.map((w) => [w, 0]));
  for (const s of sets) {
    const w = weekStart(s.date);
    if (sums.has(w)) sums.set(w, sums.get(w)! + s.reps * s.weight);
  }
  return weeks.map((w) => ({ week: w, value: sums.get(w)! }));
}
