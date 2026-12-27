// Тренировки по дням: что сделано и сколько это заняло. Время законченной тренировки записано, а у прежних, до версии 0.61,
// считается по первому и последнему подходу.
import type { Book } from './book';
import type { Training, WorkSet } from './db';
import { addDays, iso, parseIso, today } from './dates';
import { lifted } from './lift';
import { rolesOf, shareOf, sharesOf } from '../body/works';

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

/** Поднято за эти подходы, кг. */
export const kgOf = (book: Book, sets: WorkSet[]) => lifted(sets, book.byId, book.on);

/** Нагрузка на группу мышц: подходы и вес. */
export interface Load { group: string; sets: number; kg: number }
/**
 * Нагрузка на каждую группу мышц, от большей к меньшей, одним правилом: главной — 1, помогающей — 0,5. Вес подхода делится между ними
 * в той же доле: жим лёжа 100 кг — груди 50, трицепсу и плечам по 25. Разминочные и несиловые подходы не считаются.
 * all — считать и несиловые: когда других не было, видно хотя бы, какие мышцы работали.
 */
export function loadOn(book: Book, sets: WorkSet[], all = false): Load[] {
  const acc = new Map<string, Load>();
  for (const x of sets) {
    const e = book.byId.get(x.exerciseId);
    if (!e || x.warm) continue;
    const roles = Object.entries(all ? rolesOf(e) : sharesOf(e)), sum = roles.reduce((n, [, v]) => n + v, 0), kg = kgOf(book, [x]);
    for (const [group, v] of roles) {
      const row = acc.get(group) ?? { group, sets: 0, kg: 0 };
      row.sets += v;
      row.kg += (kg * v) / sum;
      acc.set(group, row);
    }
  }
  return [...acc.values()].sort((a, b) => b.sets - a.sets || b.kg - a.kg);
}
/** Сколько подходов и веса досталось одной части фигуры. */
export function partLoad(book: Book, sets: WorkSet[], part: string) {
  let n = 0, kg = 0;
  for (const x of sets) {
    const e = book.byId.get(x.exerciseId), v = e && !x.warm ? shareOf(e, part) : 0;
    if (!v) continue;
    n += v;
    kg += (kgOf(book, [x]) * v) / Object.values(sharesOf(e!)).reduce((a, b) => a + b, 0);
  }
  return { sets: n, kg };
}
/** Обычная неделя каждой группы мышц, кг: среднее по тем из четырёх прошлых недель, когда занимались с весом. Таких не было — пусто. */
export function usualWeek(book: Book): Map<string, number> {
  const to = addDays(today(), -7), from = addDays(to, -27), end = parseIso(to).getTime(), old = book.sets.filter((x) => x.date <= to && x.date >= from && kgOf(book, [x]) > 0);
  const weeks = new Set(old.map((x) => Math.floor(Math.round((end - parseIso(x.date).getTime()) / 864e5) / 7))).size;
  return new Map(weeks ? loadOn(book, old).map((l) => [l.group, l.kg / weeks]) : []);
}

/** Чем занимались, если дня программы нет: две-три главные группы мышц, а без силовых — разделы: «Йога», «Кардио». */
export function mainGroups(book: Book, sets: WorkSet[], count = 3) {
  const load = loadOn(book, sets);
  if (load.length) return load.slice(0, count).map((x) => x.group);
  const n = new Map<string, number>();
  for (const x of sets) { const g = book.byId.get(x.exerciseId)?.groups[0]; if (g) n.set(g, (n.get(g) ?? 0) + 1); }
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, count).map(([g]) => g);
}
