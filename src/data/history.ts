// Тренировки по дням: что сделано и сколько это заняло. Время законченной тренировки записано, а у прежних, до версии 0.61,
// считается по первому и последнему подходу.
import type { Book } from './book';
import type { Exercise, Training, WorkSet } from './db';
import { iso } from './dates';
import { lifted } from './lift';
import { sharesOf } from '../body/works';

export interface Trained {
  date: string;
  sets: WorkSet[];
  /** Минут; нет — неизвестно: подходы записали позже, задним числом. */
  minutes?: number;
  /** День программы, если занимались по ней. */
  name?: string;
  dayId?: number;
  light?: boolean;
}

function minutesOfDay(date: string, sets: WorkSet[], rows: Training[]) {
  if (rows.length) return Math.max(1, Math.round(rows.reduce((s, r) => s + r.to - r.from, 0) / 60000));
  const live = sets.map((x) => x.createdAt).filter((t) => iso(new Date(t)) === date || iso(new Date(t - 6 * 3600000)) === date).sort((a, b) => a - b);
  // Перерыв от двух часов — уже другая тренировка или подход, записанный позже.
  const span = live.reduce((n, t, i) => (i && t - live[i - 1] < 2 * 3600000 ? n + t - live[i - 1] : n), 0);
  return span >= 60000 && span < 6 * 3600000 ? Math.round(span / 60000) : undefined;
}

let from: Book | undefined, done: Trained[] = [];
/** Все тренировки, новые — первыми. */
export function trained(book: Book): Trained[] {
  if (from === book) return done;
  const days = new Map<string, WorkSet[]>(), rows = new Map<string, Training[]>();
  for (const x of book.sets) { const l = days.get(x.date); if (l) l.push(x); else days.set(x.date, [x]); }
  for (const r of book.workouts) rows.set(r.date, [...(rows.get(r.date) ?? []), r]);
  from = book;
  done = [...days].map(([date, sets]) => {
    const r = rows.get(date) ?? [], named = r.filter((x) => x.name);
    return { date, sets, minutes: minutesOfDay(date, sets, r), name: [...new Set(named.map((x) => x.name))].join(', ') || undefined, dayId: named.at(-1)?.dayId, light: r.some((x) => x.light) || undefined };
  }).reverse();
  return done;
}

/** Подходы на каждую группу мышц, от большего к меньшему. Разминочные не считаются. */
export function groupSets(sets: WorkSet[], byId: Map<number, Exercise>) {
  const acc = new Map<string, number>();
  for (const x of sets) {
    const e = byId.get(x.exerciseId);
    if (e && !x.warm) for (const [g, v] of Object.entries(sharesOf(e))) acc.set(g, (acc.get(g) ?? 0) + v);
  }
  return [...acc].map(([group, sets]) => ({ group, sets })).sort((a, b) => b.sets - a.sets);
}
/** Поднято за эти подходы, кг. */
export const kgOf = (book: Book, sets: WorkSet[]) => lifted(sets, book.byId, book.on);
/** Чем занимались, если дня программы нет: две-три главные группы мышц. */
export const mainGroups = (book: Book, sets: WorkSet[], count = 3) => groupSets(sets, book.byId).slice(0, count).map((x) => x.group);
