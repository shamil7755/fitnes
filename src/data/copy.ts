// Копии программ и дней, порядок и связки упражнений. Порядок раньше бывал и номером, и временем добавления, а то и одинаковым —
// поэтому после каждой перестановки список нумеруется заново с нуля, и всё делается по свежим строкам, а не по тем, что на экране.
import { db, type Day, type DayItem, type Program } from './db';
import { undo } from '../toast';

/** «День А» → «День А (копия)», а если такой уже есть — «День А (копия 2)». */
export function copyName(name: string, taken: string[]) {
  const base = name.replace(/ \(копия(?: \d+)?\)$/, '');
  for (let i = 1; ; i++) { const n = `${base} (копия${i > 1 ? ` ${i}` : ''})`; if (!taken.includes(n)) return n; }
}

const daysOf = (programId: number) => db.days.where('programId').equals(programId).sortBy('order');
const itemsOf = (dayId: number) => db.dayItems.where('dayId').equals(dayId).sortBy('order');
/** Строка списка сдвинута на одно место; некуда — null. */
function moved<T extends { id: number }>(rows: T[], id: number, by: -1 | 1) {
  const i = rows.findIndex((r) => r.id === id), j = i + by, out = [...rows];
  if (i < 0 || j < 0 || j >= rows.length) return null;
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}
const numberDays = (rows: Day[]) => Promise.all(rows.map((d, order) => d.order !== order && db.days.update(d.id, { order })));
const numberPrograms = (rows: Program[]) => Promise.all(rows.map((p, order) => p.order !== order && db.programs.update(p.id, { order, ...(p.at === undefined && p.order > 1e12 ? { at: p.order } : {}) })));

export const moveProgram = (id: number, by: -1 | 1) => db.transaction('rw', db.programs, async () => { const rows = moved(await db.programs.orderBy('order').toArray(), id, by); if (rows) await numberPrograms(rows); });
export const moveDay = (d: Day, by: -1 | 1) => db.transaction('rw', db.days, async () => { const rows = moved(await daysOf(d.programId), d.id, by); if (rows) await numberDays(rows); });

export const addDay = (programId: number, name: string) => db.transaction('rw', db.days, async () => (await db.days.add({ programId, name, note: '', order: ((await daysOf(programId)).at(-1)?.order ?? -1) + 1 } as Day)) as number);

async function copyItems(from: number, dayId: number) {
  await db.dayItems.bulkAdd((await itemsOf(from)).map(({ id: _, ...it }, order) => ({ ...it, dayId, order }) as DayItem));
}
/** Два касания подряд — всё равно одна копия. */
let copied = 0;
const twice = () => { const now = Date.now(), soon = now - copied < 800; if (!soon) copied = now; return soon; };
/** Копия дня со всеми упражнениями встаёт сразу после него. Возвращает её номер. */
export const copyDay = async (d: Day) => (twice() ? undefined : db.transaction('rw', db.days, db.dayItems, async () => {
  const days = await daysOf(d.programId), i = days.findIndex((x) => x.id === d.id), { id: _, ...row } = days[i], name = copyName(row.name, days.map((x) => x.name));
  const id = (await db.days.add({ ...row, name, order: i + 1 } as Day)) as number;
  await numberDays([...days.slice(0, i + 1), { ...days[i], id, order: i + 1 }, ...days.slice(i + 1)]);
  await copyItems(d.id, id);
  return id;
}));
/** Копия программы с днями и упражнениями, сразу после неё. */
export const copyProgram = async (p: Program) => (twice() ? undefined : db.transaction('rw', db.programs, db.days, db.dayItems, async () => {
  const all = await db.programs.orderBy('order').toArray(), i = all.findIndex((x) => x.id === p.id), name = copyName(all[i].name, all.map((x) => x.name));
  const id = (await db.programs.add({ name, order: i + 1 } as Program)) as number;
  await numberPrograms([...all.slice(0, i + 1), { id, name, order: i + 1 }, ...all.slice(i + 1)]);
  for (const [order, { id: from, ...row }] of (await daysOf(p.id)).entries()) await copyItems(from, (await db.days.add({ ...row, programId: id, order } as Day)) as number);
  return id;
}));

// ── Упражнения дня ──

/** Список, разбитый на связки «без отдыха»: одиночное упражнение — связка из одного. */
export function chains<T>(list: T[], linked: (x: T) => boolean | undefined): T[][] {
  const out: T[][] = [];
  list.forEach((x, i) => { if (i && linked(list[i - 1])) out.at(-1)!.push(x); else out.push([x]); });
  return out;
}
/** Записать порядок. Без отдыха переходят только внутри связки, а с последнего в ней — некуда. */
const numberItems = (list: DayItem[][]) => {
  let order = -1;
  return Promise.all(list.flatMap((c) => c.map((it, i) => {
    const link = i < c.length - 1 || undefined;
    return ++order !== it.order || link !== it.link ? db.dayItems.update(it.id, { order, link }) : 0;
  })));
};
/** Выше или ниже. Внутри суперсета упражнения меняются местами, а с края переезжает весь суперсет: чужое упражнение в него не попадёт. */
export const moveItem = (it: DayItem, by: -1 | 1) => db.transaction('rw', db.dayItems, async () => {
  const list = chains(await itemsOf(it.dayId), (x) => x.link), c = list.findIndex((x) => x.some((y) => y.id === it.id)), inside = c < 0 ? null : moved(list[c], it.id, by);
  if (inside) list[c] = inside;
  else if (c < 0 || !list[c + by]) return;
  else [list[c], list[c + by]] = [list[c + by], list[c]];
  await numberItems(list);
});
export const linkItem = (it: DayItem, on: boolean) => db.dayItems.update(it.id, { link: on || undefined });

/** Новое упражнение — в конец дня. Если прежнее последнее когда-то было «без отдыха со следующим», это о другом упражнении. */
export const addItem = (dayId: number, exerciseId: number, plan: string) => db.transaction('rw', db.dayItems, async () => {
  const last = (await itemsOf(dayId)).at(-1);
  if (last?.link) await linkItem(last, false);
  return (await db.dayItems.add({ dayId, exerciseId, plan, order: (last?.order ?? -1) + 1 } as DayItem)) as number;
});

/** Убрать упражнение из дня. Если им кончался суперсет, предыдущее больше ни с чем не связано. «Отменить» возвращает и связь. */
export async function dropItem(it: DayItem, name?: string) {
  const back = await db.transaction('rw', db.dayItems, async () => {
    const list = await itemsOf(it.dayId), i = list.findIndex((x) => x.id === it.id), prev = list[i - 1], cut = i > 0 && prev.link && !(it.link && list[i + 1]);
    if (i < 0) return null;
    await db.dayItems.delete(it.id);
    if (cut) await linkItem(prev, false);
    return { row: list[i], prev: cut ? prev : null };
  });
  if (back) undo('Упражнение убрано из дня', () => db.transaction('rw', db.dayItems, async () => { await db.dayItems.put(back.row); if (back.prev) await linkItem(back.prev, true); }), name);
}
