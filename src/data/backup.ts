// Резервная копия: сохранить в файл, проверить чужой файл до записи, восстановить и вернуть как было.
import Dexie, { type EntityTable } from 'dexie';
import { db, ensureCatalog, ensureExtra, ensureKegel, exportAll, importAll } from './db';
import { answer } from './builder';
import { fullDate, today } from './dates';

export type Copy = Awaited<ReturnType<typeof exportAll>>;
type Table = 'exercises' | 'sets' | 'programs' | 'days' | 'dayItems' | 'measures';

/** Записи, которые были до восстановления из файла, — в отдельной базе, чтобы ошибка с файлом их не задела. */
const before = new Dexie('fitnes-before') as Dexie & { copies: EntityTable<{ id: number; at: number; data: Copy }, 'id'> };
before.version(1).stores({ copies: 'id' });

/** Отдать все записи файлом. Возвращает, что сказать человеку. */
export async function saveCopy(): Promise<string> {
  let file: File;
  try {
    file = new File([JSON.stringify(await exportAll())], `дневник-тренировок-${fullDate(today())}.json`, { type: 'application/json' });
  } catch (e) {
    return `Не получилось прочитать записи: ${(e as Error).message}`;
  }
  // На телефоне — системное окно: видно, куда сохраняется файл, и понятно, сохранился ли он.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'Готово. Копия там, куда вы её отправили.';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'Копия не сохранена: окно закрыли.';
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return `Файл «${file.name}» передан на скачивание. Проверьте, что он появился в «Загрузках» или «Файлах».`;
}

// ── Проверка файла ──

const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const key = (x: unknown) => num(x) && Number.isInteger(x) && x > 0;
const text = (x: unknown) => (typeof x === 'string' ? x : '');
const day = (x: unknown) => typeof x === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x);
type Row = Record<string, unknown>;
/** Годная строка (недостающее дополнено) или null. */
const RULES: Record<Table, (r: Row) => Row | null> = {
  exercises: (r) => (key(r.id) && text(r.name) && Array.isArray(r.groups) ? { ...r, groups: r.groups.filter((g) => typeof g === 'string'), equipment: text(r.equipment), howTo: text(r.howTo), custom: !!r.custom } : null),
  sets: (r) => (key(r.id) && key(r.exerciseId) && day(r.date) && num(r.reps) && r.reps >= 0 && num(r.weight) ? { ...r, comment: text(r.comment), createdAt: num(r.createdAt) ? r.createdAt : new Date(`${r.date}T12:00`).getTime() } : null),
  programs: (r) => (key(r.id) && text(r.name) ? { ...r, order: num(r.order) ? r.order : 0 } : null),
  days: (r) => (key(r.id) && key(r.programId) && text(r.name) ? { ...r, note: text(r.note), order: num(r.order) ? r.order : 0 } : null),
  dayItems: (r) => (key(r.id) && key(r.dayId) && key(r.exerciseId) ? { ...r, plan: text(r.plan), order: num(r.order) ? r.order : 0 } : null),
  measures: (r) => (key(r.id) && text(r.kind) && day(r.date) && num(r.value) ? r : null),
};

/** Что в файле. bad — сколько строк испорчено: они не восстановятся. Файл не подходит — ошибка с объяснением. */
export function readCopy(raw: string): { copy: Copy; bad: number } {
  let file: Row;
  try { file = JSON.parse(raw); } catch { throw new Error('Файл повреждён, или это не копия дневника.'); }
  if (file?.app !== 'fitnes') throw new Error('Это не копия дневника тренировок.');
  if (num(file.version) && file.version > 1) throw new Error('Копия сделана в более новой версии дневника. Сначала обновите приложение: Ещё → Настройки.');
  if (!Array.isArray(file.exercises) || !Array.isArray(file.sets) || !file.exercises.length) throw new Error('В файле нет записей дневника: он обрезан или повреждён.');
  let bad = 0;
  const out: Row = { app: 'fitnes', version: 1, exportedAt: text(file.exportedAt) };
  for (const [name, rule] of Object.entries(RULES)) {
    const list = Array.isArray(file[name]) ? (file[name] as Row[]) : [];
    out[name] = list.flatMap((r) => { const ok = r && typeof r === 'object' ? rule(r) : null; if (!ok) bad++; return ok ?? []; });
  }
  if (!(out.exercises as Row[]).length) throw new Error('В файле нет записей дневника: он обрезан или повреждён.');
  return { copy: out as Copy, bad };
}

export interface Sum { days: number; sets: number; programs: number; measures: number; last: string }
export const sumOf = ({ sets, programs, measures }: Pick<Copy, 'sets' | 'programs' | 'measures'>): Sum => {
  const dates = [...new Set(sets.map((x) => x.date))].sort();
  return { days: dates.length, sets: sets.length, programs: programs.length, measures: measures.length, last: dates.at(-1) ?? '' };
};
export const sumNow = async () => sumOf({ sets: await db.sets.toArray(), programs: await db.programs.toArray(), measures: await db.measures.toArray() });

// ── Восстановление ──

async function replace(data: Copy) {
  await importAll(data);
  // Копия могла быть сделана в старой версии: каталог дополняется, как при обновлении. Начатая тренировка и отметки опроса — из прежних записей.
  for (const k of ['fitnes.catalog', 'fitnes.workout', 'fitnes.finished', 'fitnes.finishedAt']) localStorage.removeItem(k);
  answer({ picks: {} });
  await ensureCatalog();
  await ensureExtra();
  await ensureKegel();
}
/** Заменить записи на записи из файла. Прежние остаются про запас. */
export async function restore(data: Copy) {
  const now = await exportAll();
  try {
    await before.copies.put({ id: 1, at: Date.now(), data: now });
  } catch {
    throw new Error('Не хватает места, чтобы придержать нынешние записи. Сначала сохраните их в файл.');
  }
  await replace(data);
}
/** Что было до последнего восстановления. */
export const keptCopy = async () => { const k = await before.copies.get(1); return k && { at: k.at, sum: sumOf(k.data) }; };
/** Вернуть прежние записи; нынешние становятся прежними — передумать можно ещё раз. */
export async function putBack() {
  const k = await before.copies.get(1);
  if (k) await restore(k.data);
}
