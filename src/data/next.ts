// Какая тренировка следующая. Дни программы идут по кругу: после последнего сделанного — следующий по порядку.
import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useBook, type Book } from './book';
import { addDays, parseIso, today } from './dates';
import { db, type Day, type DayItem, type Exercise, type Program } from './db';
import { trained } from './history';
import { trackOf } from './kind';
import { parsePlan } from './plan';
import { useSettings } from './settings';
import { restFor } from './timer';

export interface DayInfo {
  day: Day;
  items: { it: DayItem; ex?: Exercise }[];
  /** Сколько всего подходов и сколько это займёт минут. */
  sets: number;
  minutes: number;
  /** Когда этот день делали последний раз. */
  last?: string;
  /** Он следующий по кругу. */
  next: boolean;
}
export interface Course { program: Program; days: DayInfo[]; /** По этой программе занимаются сейчас. */ current: boolean }
interface Tables { programs: Program[]; days: Day[]; items: DayItem[]; exs: Map<number, Exercise> }

const WARM = 7;
/** Примерное время: подход, отдых после него и минута, чтобы подойти к снаряду. */
export function minutesFor(items: { it: Pick<DayItem, 'plan' | 'link'>; ex?: Exercise }[]): number {
  let sec = 0;
  for (const [i, { it, ex }] of items.entries()) {
    if (!ex) continue;
    const p = parsePlan(it.plan), work = p.dist ? (p.dist / 1000) * 360 : p.sec ? (p.sec.lo + p.sec.hi) / 2 : trackOf(ex) === 'time' && !p.reps ? 45 : 40;
    sec += p.sets * (work + (it.link && i < items.length - 1 ? 10 : restFor(ex))) + 60;
  }
  return sec ? Math.max(5, Math.round((sec / 60 + WARM) / 5) * 5) : 0;
}

/** Когда делали каждый день программы. Раньше 0.61 это не записывалось — узнаём день по упражнениям. */
function lastDates(book: Book, t: Tables): Map<number, string> {
  const out = new Map<number, string>(), plan = t.days.map((d) => ({ id: d.id, ids: new Set(t.items.filter((i) => i.dayId === d.id).map((i) => i.exerciseId)) })).filter((d) => d.ids.size), since = addDays(today(), -180);
  for (const { date, sets, dayId } of trained(book)) {
    let id = dayId;
    if (id === undefined && date >= since) {
      const did = new Set(sets.map((x) => x.exerciseId));
      let best = 0.5;
      for (const d of plan) { const hit = [...d.ids].filter((x) => did.has(x)).length / Math.max(d.ids.size, did.size); if (hit > best) { best = hit; id = d.id; } }
    }
    if (id !== undefined && !out.has(id)) out.set(id, date); // тренировки идут от новых к старым
  }
  return out;
}

function courses(book: Book, t: Tables): Course[] {
  const last = lastDates(book, t), real = new Map<number, number[]>();
  for (const x of trained(book)) if (x.dayId !== undefined && x.minutes && x.minutes >= 10 && x.minutes <= 240 && !x.light) real.set(x.dayId, [...(real.get(x.dayId) ?? []), x.minutes]);
  const list = t.programs.map((program) => {
    const days = t.days.filter((d) => d.programId === program.id).sort((a, b) => a.order - b.order).map((day): DayInfo => {
      const items = t.items.filter((i) => i.dayId === day.id).sort((a, b) => a.order - b.order).map((it) => ({ it, ex: t.exs.get(it.exerciseId) })), was = real.get(day.id)?.slice(0, 3);
      return { day, items, sets: items.reduce((s, x) => s + parsePlan(x.it.plan).sets, 0), last: last.get(day.id), next: false, minutes: was ? Math.max(5, Math.round(was.reduce((a, b) => a + b, 0) / was.length / 5) * 5) : minutesFor(items) };
    });
    // Следующий — после последнего сделанного; пустые дни пропускаем.
    const at = days.reduce((a, d, i) => (d.last && (a < 0 || d.last >= days[a].last!) ? i : a), -1);
    const next = days.map((_, i) => days[(at + 1 + i) % days.length]).find((d) => d.items.length);
    if (next) next.next = true;
    return { program, days, current: false, when: at < 0 ? '' : days[at].last! };
  });
  // Занимаются по той, что делали последней. Новую, добавленную после последней тренировки, скорее всего, хотят начать.
  const fresh = book.sets.reduce((m, x) => Math.max(m, x.createdAt), 0), ready = list.filter((c) => c.days.some((d) => d.items.length));
  const since = (p: Program) => p.at ?? p.order; // порядок новой программы — время, когда её добавили; после перестановки оно в at
  const used = ready.filter((c) => c.when).sort((a, b) => b.when.localeCompare(a.when))[0], added = fresh ? ready.filter((c) => !c.when && since(c.program) > fresh).sort((a, b) => since(b.program) - since(a.program))[0] : undefined;
  const now = added ?? used ?? ready[0];
  if (now) now.current = true;
  return list;
}

/** Все программы с днями: что в них, когда делали и какой день следующий. */
export function useCourses(): Course[] | undefined {
  const book = useBook(), s = useSettings();
  const t = useLiveQuery(async (): Promise<Tables> => {
    const [programs, days, items] = await Promise.all([db.programs.orderBy('order').toArray(), db.days.toArray(), db.dayItems.toArray()]);
    const exs = await db.exercises.bulkGet([...new Set(items.map((i) => i.exerciseId))]);
    return { programs, days, items, exs: new Map(exs.flatMap((e) => (e ? [[e.id, e] as const] : []))) };
  });
  return useMemo(() => (book && t ? courses(book, t) : undefined), [book, t, s.restHeavy, s.restLight]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Ближайший день тренировки по отметкам в «Звуках и уведомлениях»; сегодня уже занимались — следующий после. Не отмечали — неизвестно. */
export function nextDate(remind: number[], trainedToday: boolean): string | undefined {
  if (!remind.length) return undefined;
  for (let i = trainedToday ? 1 : 0; i < 8; i++) { const d = addDays(today(), i); if (remind.includes((parseIso(d).getDay() + 6) % 7)) return d; }
  return undefined;
}
