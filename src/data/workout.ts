// Идущая тренировка: с какого дня программы, когда началась и когда был последний подход. Хранится рядом с настройками, чтобы
// пережить перезапуск. Она одна и через полночь — по дате начала, а забытая закрывается сама, когда подходов нет два часа.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, KEGEL_CATALOG_ID, type DayItem, type Exercise, type Training, type WorkSet } from './db';
import { exerciseCount } from './stats';
import { getSettings } from './settings';
import { today } from './dates';
import { timer } from './timer';
import { parsePlan } from './plan';
import { signal } from '../sound';
import { toast } from '../toast';
import { liftedText, setsText, timesText } from './say';
import { lifted, weightOn } from './lift';
import { isLight } from './light';

/** date — дата начала, at — когда начали, last — последний подход; swaps — замены упражнений на сегодня: строка дня → упражнение. */
export interface Workout { dayId?: number; date: string; at: number; last: number; swaps?: Record<number, number>; light?: boolean }

const KEY = 'fitnes.workout', GAP = 2 * 3600000;
/** Отметки прежних версий: когда нажали «Завершить». */
const FIN = 'fitnes.finished', FIN_AT = 'fitnes.finishedAt';
const ls = new Set<() => void>();
let raw = '', kept: Workout | null = null;
/** Что записано, даже если срок вышел. */
function stored() {
  let s = '';
  try { s = localStorage.getItem(KEY) ?? ''; } catch { /* хранилище недоступно */ }
  if (s !== raw) {
    raw = s;
    try { kept = s ? JSON.parse(s) : null; } catch { kept = null; }
    if (kept && !kept.last) kept.last = kept.at; // начата в версии до 0.61
  }
  return kept;
}
const read = () => { const w = stored(); return w && Date.now() - w.last < GAP ? w : null; };
function write(w: Workout | null) {
  try { if (w) localStorage.setItem(KEY, JSON.stringify(w)); else localStorage.removeItem(KEY); } catch { /* хранилище недоступно */ }
  ls.forEach((l) => l());
}
const watch = (l: () => void) => (ls.add(l), () => ls.delete(l));
export const useWorkout = () => useSyncExternalStore(watch, read);
export const workoutNow = read;
/** Каким днём записывать новый подход: идёт тренировка — днём её начала, даже после полуночи. */
export const workDate = () => read()?.date ?? today();

/** Подходы, которые входят в нынешнюю тренировку. */
export const current = (sets: WorkSet[], w = read()) => (w ? sets.filter((x) => x.date === w.date && x.createdAt >= w.at) : []);

const easy = () => (isLight() ? { light: true } : {});
export function startWorkout(dayId: number) {
  const w = read(), now = Date.now();
  // Уже что-то записали без программы — тренировка та же, теперь у неё есть день.
  write(w && w.dayId === undefined ? { ...w, dayId, last: now } : { dayId, date: today(), at: now, last: now, ...easy() });
}
/** Записан подход: тренировка идёт (или началась с него). true — это её первый подход. */
export function touchWorkout(at: number) {
  const w = read();
  write(w ? { ...w, last: at } : { date: today(), at, last: at, ...easy() });
  return !w;
}
/** Подход отменили: если тренировка началась с него, её и не было. */
export async function untouch() {
  const w = read();
  if (w && w.dayId === undefined && !current(await strength(w.date), w).length) write(null);
}
export const changeWorkout = (p: Partial<Workout>) => { const w = read(); if (w) write({ ...w, ...p }); };

/** Подходы дня без Кегеля: он тренировкой не считается. */
async function strength(date: string) {
  const kegel = (await db.exercises.where('catalogId').equals(KEGEL_CATALOG_ID).first())?.id;
  return (await db.sets.where('date').equals(date).toArray()).filter((x) => x.exerciseId !== kegel);
}

/** Минут с начала тренировки. */
export const minutesOf = (w: Workout | null) => (w ? Math.max(1, Math.round((Date.now() - w.at) / 60000)) : 0);

async function close(w: Workout, to: number) {
  write(null); // сразу: пока читается база, закрыть её могут попросить ещё раз
  const sets = current(await strength(w.date), w), times = sets.map((x) => x.createdAt).sort((a, b) => a - b);
  if (!sets.length) return null;
  // Начатая в старой версии не знает, когда был последний подход: дотягиваем конец по самим подходам, пока между ними меньше двух часов.
  const from = Math.min(w.at, times[0]), end = times.reduce((m, t) => (t - m < GAP ? Math.max(m, t) : m), to), day = w.dayId === undefined ? undefined : await db.days.get(w.dayId);
  const row = { date: w.date, from, to: Math.max(end, from + 60000), ...(day ? { dayId: day.id, name: day.name } : {}), ...(w.light ? { light: true } : {}) } as Training;
  await db.workouts.add(row);
  return { row, sets };
}

/** Закончить тренировку. Возвращает её дату; пусто — ни одного подхода не было, просто закрываем. */
export async function finishWorkout(): Promise<string> {
  const w = read();
  timer.reset('timer');
  const done = w && (await close(w, Date.now()));
  if (!done) return '';
  const { row } = done, real = done.sets.filter((x) => !x.warm), sets = real.length ? real : done.sets, s = getSettings(), [exs, bw] = await Promise.all([db.exercises.bulkGet([...new Set(sets.map((x) => x.exerciseId))]), db.measures.where('kind').equals('weight').toArray()]);
  const byId = new Map(exs.flatMap((e) => (e ? [[e.id, e] as const] : []))), kg = lifted(sets, byId, weightOn(bw));
  signal('workoutEnd');
  toast('Тренировка завершена', `${Math.round((row.to - row.from) / 60000)} мин, ${timesText(exerciseCount(sets))}, ${setsText(sets.length)}${kg ? `, поднято ${liftedText(kg, s)}` : ''}. Восстанавливайтесь: белок и сон.`, 'win', 7000);
  return row.date;
}

/** Забытая тренировка: закрыть временем последнего подхода. Зовут при запуске, возвращении и раз в минуту. */
export async function settle() {
  const w = stored();
  if (w && Date.now() - w.last >= GAP) await close(w, w.last);
}
/** Первый запуск после обновления с версии до 0.61: подходы, сделанные только что, — идущая тренировка. */
export async function adopt() {
  if (localStorage.getItem('fitnes.adopted')) return;
  localStorage.setItem('fitnes.adopted', '1');
  const fin = Number(localStorage.getItem(FIN_AT) ?? 0), ended = localStorage.getItem(FIN) === today();
  localStorage.removeItem(FIN);
  localStorage.removeItem(FIN_AT);
  if (ended) return;
  const w = stored(), sets = (await strength(today())).filter((x) => x.createdAt > fin), times = sets.map((x) => x.createdAt);
  if (!times.length || (w && w.date !== today())) return;
  // Утренняя и вечерняя — разные тренировки: идём от последнего подхода назад, пока перерывы меньше двух часов.
  const last = Math.max(...times), start = times.sort((a, b) => b - a).reduce((m, t) => (m - t < GAP ? t : m), last);
  if (Date.now() - last < GAP) write({ ...(w ? { dayId: w.dayId } : {}), date: today(), at: w && start - w.at < GAP ? Math.min(w.at, start) : start, last });
}
export function keepWorkout() {
  const check = () => void settle().catch(() => {});
  void adopt().catch(() => {}).then(check);
  setInterval(check, 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { check(); ls.forEach((l) => l()); } });
}

/** Сколько подходов в плане: «3 подхода по 8–12» → 3. Не указано — хватит одного. */
export const planSets = (plan: string) => parsePlan(plan).sets;

export interface Task {
  it: DayItem;
  /** Что делаем: упражнение из плана или замена на сегодня. */
  ex?: Exercise;
  /** Заменено на сегодня. */
  swapped?: boolean;
  need: number;
  done: number;
}

/** Упражнения дня по порядку и сколько подходов в каждом уже сделано. */
export function useTasks(dayId: number | undefined): Task[] | undefined {
  const now = useWorkout(), w = now?.dayId === dayId ? now : null;
  return useLiveQuery(async () => {
    if (dayId === undefined) return [];
    const list = await db.dayItems.where('dayId').equals(dayId).sortBy('order'), ids = list.map((i) => w?.swaps?.[i.id] ?? i.exerciseId);
    const [exs, sets] = await Promise.all([db.exercises.bulkGet(ids), w ? db.sets.where('date').equals(w.date).toArray() : []]);
    const left = new Map<number, number>(), last = new Map(list.map((it, i) => [ids[i], it.id]));
    for (const x of current(sets, w)) if (!x.warm) left.set(x.exerciseId, (left.get(x.exerciseId) ?? 0) + 1);
    return list.map((it, i) => {
      // Одно упражнение стоит в дне дважды — подходы сначала идут в первое.
      const plan = planSets(it.plan), need = w?.light ? Math.max(1, Math.ceil(plan / 2)) : plan, have = left.get(ids[i]) ?? 0, done = last.get(ids[i]) === it.id ? have : Math.min(have, need);
      left.set(ids[i], have - done);
      return { it, ex: exs[i], swapped: ids[i] !== it.exerciseId, need, done };
    });
  }, [dayId, w]);
}

/** Следующее упражнение после i: сначала ниже по списку, потом пропущенные выше. */
export const nextTask = (tasks: Task[], i: number) => [...tasks.slice(i + 1), ...tasks.slice(0, Math.max(0, i))].find((t) => t.ex && t.done < t.need);
/** Суперсет, в котором стоит i-е упражнение: его соседи, связанные «без отдыха». Один в ряду — не суперсет. */
export function roundOf(tasks: Pick<Task, 'it'>[], i: number): [number, number] {
  let a = i, b = i;
  while (a > 0 && tasks[a - 1].it.link) a--;
  while (b < tasks.length - 1 && tasks[b].it.link) b++;
  return [a, b];
}

/**
 * Куда из i-го упражнения суперсета после подхода. done — сколько подходов в нём уже есть. Кто-то в связке отстал — сразу к нему,
 * без отдыха; круг закончен (rest) — отдыхаем и снова к первому. Не суперсет или дальше то же упражнение — undefined.
 */
export function roundStep(tasks: Task[], i: number, done = tasks[i]?.done ?? 0): { t: Task; rest: boolean } | undefined {
  const [a, b] = roundOf(tasks, i);
  if (i < 0 || a === b) return undefined;
  const behind = [...tasks.slice(i + 1, b + 1), ...tasks.slice(a, i)].find((t) => t.ex && t.done < t.need && t.done < done);
  if (behind) return { t: behind, rest: false };
  const left = tasks.slice(a, b + 1).map((t) => ({ t, done: t === tasks[i] ? done : t.done })).filter((x) => x.t.ex && x.done < x.t.need).sort((x, y) => x.done - y.done)[0];
  return left && left.t !== tasks[i] ? { t: left.t, rest: true } : undefined;
}

/** Где упражнение стоит в плане дня: строка, с которой его открыли, а без неё — то же упражнение в идущей тренировке. */
export function usePlace(id: number, dayId?: number, itemId?: number) {
  const w = useWorkout(), day = dayId ?? w?.dayId, tasks = useTasks(day);
  const i = tasks?.findIndex((t) => (dayId !== undefined && itemId !== undefined ? t.it.id === itemId : t.ex?.id === id)) ?? -1;
  return { dayId: day, tasks: tasks ?? [], i, me: tasks?.[i], live: !!w && w.dayId === day && i >= 0, w };
}
export type Place = ReturnType<typeof usePlace>;

/** Время на экране идёт само: перерисовка раз в полминуты. */
export function useMinute() {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set((n) => n + 1), 30000); return () => clearInterval(t); }, []);
}
