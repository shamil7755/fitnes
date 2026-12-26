// Идущая тренировка: какой день программы делают и что в нём уже сделано. Хранится рядом с настройками, чтобы пережить перезапуск.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type DayItem, type Exercise, type WorkSet } from './db';
import { exerciseCount, tonnage } from './stats';
import { fmt, getSettings, massLabel, toMass } from './settings';
import { today } from './dates';
import { timer } from './timer';
import { signal } from '../sound';
import { toast } from '../toast';

/** dayId — день программы, date — когда начали, at — во сколько. */
export interface Workout { dayId: number; date: string; at: number }

/** FIN — отметка прежних версий: дата, когда нажали «Завершить». */
const KEY = 'fitnes.workout', FIN = 'fitnes.finished', FIN_AT = 'fitnes.finishedAt';
const ls = new Set<() => void>();
let raw = '', now: Workout | null = null;
/** Начатая вчера и забытая тренировка сегодня уже не идёт. */
function read() {
  let s = '';
  try { s = localStorage.getItem(KEY) ?? ''; } catch { /* хранилище недоступно */ }
  if (s !== raw) { raw = s; try { now = s ? JSON.parse(s) : null; } catch { now = null; } }
  return now?.date === today() ? now : null;
}
function write(w: Workout | null) {
  try { if (w) localStorage.setItem(KEY, JSON.stringify(w)); else localStorage.removeItem(KEY); } catch { /* хранилище недоступно */ }
  ls.forEach((l) => l());
}
const watch = (l: () => void) => (ls.add(l), () => ls.delete(l));
export const useWorkout = () => useSyncExternalStore(watch, read);

/** Подходы, сделанные до этого времени, относятся к прошлой тренировке того же дня. */
export const doneAt = () => Number(localStorage.getItem(FIN_AT) ?? 0) || (localStorage.getItem(FIN) === today() ? Infinity : 0);
/** Подходы, которые входят в нынешнюю тренировку. */
export const current = (sets: WorkSet[]) => { const t = today(), from = doneAt(); return sets.filter((x) => x.date === t && x.createdAt > from); };

export function startWorkout(dayId: number) {
  localStorage.removeItem(FIN);
  write({ dayId, date: today(), at: Date.now() });
}

/** Минут с начала тренировки: с нажатия «Начать» или с первого подхода — что было раньше. */
export function minutesOf(sets: WorkSet[], w: Workout | null) {
  const from = Math.min(w?.at ?? Infinity, ...sets.map((x) => x.createdAt).filter((t) => t >= new Date().setHours(0, 0, 0, 0)));
  return Number.isFinite(from) ? Math.max(1, Math.round((Date.now() - from) / 60000)) : 0;
}

/** Закончить тренировку. false — ни одного подхода не было: просто закрываем, без итога. */
export async function finishWorkout() {
  const sets = current(await db.sets.where('date').equals(today()).toArray()), minutes = minutesOf(sets, read());
  timer.reset();
  if (sets.length) {
    const s = getSettings();
    localStorage.removeItem(FIN);
    localStorage.setItem(FIN_AT, String(Date.now()));
    signal('workoutEnd');
    toast('Тренировка завершена', `${minutes} мин, упражнений: ${exerciseCount(sets)}, тоннаж ${fmt(toMass(tonnage(sets), s), 0)} ${massLabel(s)}. Восстанавливайтесь: белок и сон.`, 'win', 7000);
  }
  write(null);
  return sets.length > 0;
}

/** Сколько подходов в плане: «3 подхода по 8–12» → 3, «3–4 подхода» → 3, «4x10» → 4. Не указано — хватит одного. */
export function planSets(plan: string) {
  const m = /(\d+)(?:\s*[–—-]\s*\d+)?\s*(?:подход|сет|[xх×*]\s*\d)/i.exec(plan);
  return Math.min(20, Math.max(1, Number(m?.[1] ?? 1)));
}

export interface Task { it: DayItem; ex?: Exercise; need: number; done: number }

/** Упражнения дня по порядку и сколько подходов в каждом уже сделано. */
export function useTasks(dayId: number | undefined): Task[] | undefined {
  const w = useWorkout(), from = doneAt();
  return useLiveQuery(async () => {
    if (dayId === undefined) return [];
    const list = await db.dayItems.where('dayId').equals(dayId).sortBy('order');
    const [exs, sets] = await Promise.all([db.exercises.bulkGet(list.map((i) => i.exerciseId)), db.sets.where('date').equals(today()).toArray()]);
    const left = new Map<number, number>(), last = new Map(list.map((it) => [it.exerciseId, it.id]));
    for (const x of current(sets)) left.set(x.exerciseId, (left.get(x.exerciseId) ?? 0) + 1);
    return list.map((it, i) => {
      // Одно упражнение стоит в дне дважды — подходы сначала идут в первое.
      const need = planSets(it.plan), have = left.get(it.exerciseId) ?? 0, done = last.get(it.exerciseId) === it.id ? have : Math.min(have, need);
      left.set(it.exerciseId, have - done);
      return { it, ex: exs[i], need, done };
    });
  }, [dayId, w, from]);
}

/** Следующее упражнение после i: сначала ниже по списку, потом пропущенные выше. */
export const nextTask = (tasks: Task[], i: number) => [...tasks.slice(i + 1), ...tasks.slice(0, Math.max(0, i))].find((t) => t.ex && t.done < t.need);

/** Время на экране идёт само: перерисовка раз в полминуты. */
export function useMinute() {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set((n) => n + 1), 30000); return () => clearInterval(t); }, []);
}
