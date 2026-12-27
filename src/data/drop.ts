// Удаление, после которого можно передумать: строки уходят сразу, а «Отменить» возвращает их на прежнее место.
import { db, type Day, type DayItem, type Measure, type Photo, type Program, type WorkSet } from './db';
import { undo } from '../toast';

export interface Rows { programs?: Program[]; days?: Day[]; dayItems?: DayItem[]; sets?: WorkSet[]; measures?: Measure[]; photos?: Photo[] }

export async function drop(rows: Rows, title: string, text?: string) {
  const names = (Object.keys(rows) as (keyof Rows)[]).filter((n) => rows[n]!.length), tables = names.map((n) => db.table(n));
  if (!names.length) return;
  await db.transaction('rw', tables, () => Promise.all(names.map((n) => db.table(n).bulkDelete(rows[n]!.map((r) => r.id)))));
  undo(title, () => db.transaction('rw', tables, () => Promise.all(names.map((n) => db.table(n).bulkPut(rows[n]!)))), text);
}

/** Программа вместе с её днями и упражнениями в них. */
export async function dropProgram(p: Program) {
  const days = await db.days.where('programId').equals(p.id).toArray();
  await drop({ programs: [p], days, dayItems: await db.dayItems.where('dayId').anyOf(days.map((d) => d.id)).toArray() }, 'Программа удалена', p.name);
}
export async function dropDay(d: Day) {
  await drop({ days: [d], dayItems: await db.dayItems.where('dayId').equals(d.id).toArray() }, 'День удалён', d.name);
}
