// Сколько поднято: вес снаряда и та часть тела, которую поднимают вместе с ним (вес тела — из замеров).
import type { Exercise, Measure, WorkSet } from './db';
import { bodyShare, loadOf } from './kind';

/** Вес тела на дату: последний замер до неё, а если раньше не мерили — первый после. Замеров нет — неизвестен. */
export function weightOn(measures: Pick<Measure, 'date' | 'value' | 'kind'>[]) {
  const list = measures.filter((m) => m.kind === 'weight').sort((a, b) => a.date.localeCompare(b.date));
  return (date: string): number | undefined => (list.findLast((m) => m.date <= date) ?? list[0])?.value;
}
export type BodyOn = ReturnType<typeof weightOn>;

/** Килограммы одного повторения. */
export function loadKg(x: Pick<WorkSet, 'weight' | 'date'>, e: Exercise | undefined, on: BodyOn): number {
  if (!e) return x.weight;
  const load = loadOf(e), share = bodyShare(e), body = share ? (on(x.date) ?? 0) : 0;
  if (load === 'assist') return body ? Math.max(0, body - x.weight) : 0;
  return x.weight + share * body;
}
/** Поднято всего: повторения × вес. У планки и бега повторений нет — и считать нечего; разминка в итоги не входит. */
export const lifted = (sets: WorkSet[], byId: Map<number, Exercise>, on: BodyOn) => sets.reduce((s, x) => s + (x.warm || x.sec || x.dist ? 0 : x.reps * loadKg(x, byId.get(x.exerciseId), on)), 0);
