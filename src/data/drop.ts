// Удаление, после которого можно передумать: строки уходят сразу, а «Отменить» возвращает их на прежнее место.
import { db, type Day, type DayItem, type Exercise, type Measure, type Photo, type Program, type WorkSet } from './db';
import { undo } from '../toast';

export interface Rows { programs?: Program[]; days?: Day[]; dayItems?: DayItem[]; sets?: WorkSet[]; measures?: Measure[]; photos?: Photo[] }

export async function drop(rows: Rows, title: string, text?: string) {
  const names = (Object.keys(rows) as (keyof Rows)[]).filter((n) => rows[n]!.length), tables = names.map((n) => db.table(n));
  if (!names.length) return;
  const twice = await db.transaction('rw', tables, async () => {
    if (!(await db.table(names[0]).get(rows[names[0]]![0].id))) return true; // нажали дважды: строки уже нет
    await Promise.all(names.map((n) => db.table(n).bulkDelete(rows[n]!.map((r) => r.id))));
    return false;
  });
  if (twice) return;
  undo(title, () => db.transaction('rw', tables, () => Promise.all(names.map((n) => db.table(n).bulkPut(rows[n]!)))), text);
}

/** Программа вместе с её днями и упражнениями в них. */
export async function dropProgram(p: Program) {
  const days = await db.days.where('programId').equals(p.id).toArray();
  await drop({ programs: [p], days, dayItems: await db.dayItems.where('dayId').anyOf(days.map((d) => d.id)).toArray() }, 'Программа удалена', p.name);
}
/** Своё упражнение: уходит из списков и из программ. Подходы остаются в результатах, поэтому с ними оно только прячется. */
export async function dropExercise(e: Exercise) {
  const items = await db.dayItems.filter((i) => i.exerciseId === e.id).toArray(), used = (await db.sets.where('exerciseId').equals(e.id).count()) > 0;
  const tables = [db.exercises, db.dayItems], loose: DayItem[] = [];
  // Удаляем последнее в суперсете — предыдущее нельзя оставлять связанным: следующим за ним окажется чужое упражнение.
  for (const dayId of new Set(items.map((i) => i.dayId))) {
    const list = await db.dayItems.where('dayId').equals(dayId).sortBy('order');
    list.forEach((x, i) => {
      if (!x.link || x.exerciseId === e.id) return;
      let j = i + 1, whole = true;
      for (; list[j]?.exerciseId === e.id; j++) whole = whole && !!list[j].link;
      if (j > i + 1 && (!whole || !list[j])) loose.push(x);
    });
  }
  await db.transaction('rw', tables, async () => {
    await db.dayItems.bulkDelete(items.map((i) => i.id));
    for (const x of loose) await db.dayItems.update(x.id, { link: undefined });
    await (used ? db.exercises.update(e.id, { gone: true, fav: undefined }) : db.exercises.delete(e.id));
  });
  undo('Упражнение удалено', () => db.transaction('rw', tables, async () => { await db.exercises.put(e); await db.dayItems.bulkPut(items); for (const x of loose) await db.dayItems.update(x.id, { link: true }); }), used ? `${e.name}. Записанные подходы остались в результатах.` : e.name);
}
export async function dropDay(d: Day) {
  await drop({ days: [d], dayItems: await db.dayItems.where('dayId').equals(d.id).toArray() }, 'День удалён', d.name);
}
