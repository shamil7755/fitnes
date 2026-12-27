import Dexie, { type EntityTable } from 'dexie';
import { SEED_EXERCISES } from './catalog';
import { EXTRA } from './extra';

export interface Exercise {
  id: number;
  name: string;
  groups: string[];
  equipment: string;
  howTo: string;
  custom: boolean;
  /** Номер в каталоге; у своих и стартовых упражнений нет. */
  catalogId?: number;
  /** Язык описания техники, если не русский. */
  howLang?: 'en';
  /** Чем меряют подход, если человек поменял сам: повторения, время, расстояние. */
  track?: 'reps' | 'time' | 'dist';
  /** Свой отдых после подхода, с; 0 — таймер не нужен. Нет — как у похожих упражнений. */
  rest?: number;
  /** Заметка к упражнению: настройка тренажёра, хват. */
  memo?: string;
  /** Вес грифа, кг, если он не обычный. */
  bar?: number;
  /** Своё упражнение убрали, но подходы в нём остались: в списках не показываем. */
  gone?: boolean;
  /** Когда добавили в избранное; нет — не в избранном. */
  fav?: number;
}

export interface WorkSet {
  id: number;
  exerciseId: number;
  date: string;
  reps: number;
  weight: number;
  /** RPE 0–11, шаг 0,5: 10 — отказ, 9 — оставался 1 повтор. У старых подходов нет. */
  rpe?: number;
  /** Сколько длился, с: планка, бег. */
  sec?: number;
  /** Расстояние, м. */
  dist?: number;
  /** Разминочный: не считается ни в рекордах, ни в плане. */
  warm?: boolean;
  comment: string;
  createdAt: number;
}

export interface Program {
  id: number;
  name: string;
  order: number;
  /** Когда добавили: раньше это было видно по порядку, а перестановка его меняет. */
  at?: number;
}

export interface Day {
  id: number;
  programId: number;
  name: string;
  note: string;
  order: number;
}

export interface DayItem {
  id: number;
  dayId: number;
  exerciseId: number;
  plan: string;
  order: number;
  /** Без отдыха переходить к следующему упражнению дня: суперсет. */
  link?: boolean;
}

/** Законченная тренировка: дата начала, со скольки и до скольки. */
export interface Training {
  id: number;
  date: string;
  from: number;
  to: number;
  dayId?: number;
  name?: string;
  /** Лёгкая неделя. */
  light?: boolean;
}

export interface Measure {
  id: number;
  kind: string;
  date: string;
  value: number;
}

export interface Photo {
  id: number;
  date: string;
  /** Сжатое фото JPEG. */
  blob: Blob;
  note: string;
}

export const db = new Dexie('fitnes') as Dexie & {
  exercises: EntityTable<Exercise, 'id'>;
  sets: EntityTable<WorkSet, 'id'>;
  programs: EntityTable<Program, 'id'>;
  days: EntityTable<Day, 'id'>;
  dayItems: EntityTable<DayItem, 'id'>;
  measures: EntityTable<Measure, 'id'>;
  photos: EntityTable<Photo, 'id'>;
  workouts: EntityTable<Training, 'id'>;
};

db.version(1).stores({
  exercises: '++id, name',
  sets: '++id, exerciseId, date',
  programs: '++id, order',
  days: '++id, programId',
  dayItems: '++id, dayId',
  measures: '++id, kind, date',
});

db.version(2).stores({ exercises: '++id, name, catalogId' });
db.version(3).stores({ photos: '++id, date' });
db.version(4).stores({ workouts: '++id, date' });

/** Версия каталога: при смене обновляем названия и технику по catalogId, добавляем новые упражнения. */
const CATALOG_VERSION = 12;
const CATALOG_KEY = 'fitnes.catalog';

type Row = [number, string, string[], string, string, number];

/** Каталог (~2700 упражнений) — догружается один раз и обновляется при новой версии. */
export async function ensureCatalog() {
  const have = Number(localStorage.getItem(CATALOG_KEY) ?? 0);
  const count = await db.exercises.where('catalogId').between(0, 90000, true, false).count();
  if (count > 0 && have >= CATALOG_VERSION) return;
  const rows = (await import('./exercises.json')).default as unknown as Row[];
  const toEx = ([catalogId, name, groups, equipment, howTo]: Row) => ({ name, groups, equipment, howTo, custom: false, catalogId }) as Exercise;
  if (count === 0) {
    // Порциями и с передышкой: каждая запись заставляет экраны читать базу заново, и без паузы они ждали бы до конца загрузки.
    // Прервётся на середине — остальное добавит следующий запуск (ветка ниже).
    for (let i = 0; i < rows.length; i += 150) {
      await db.exercises.bulkAdd(rows.slice(i, i + 150).map(toEx));
      await new Promise((r) => setTimeout(r, 40));
    }
  } else {
    const byId = new Map(rows.map((r) => [r[0], r]));
    // йога, пилатес и для девушек лежат отдельно, но обновляться должны вместе с каталогом
    EXTRA.forEach(([name, groups, equipment, howTo], i) => byId.set(90000 + i, [90000 + i, name, groups, equipment, howTo, 0]));
    await db.transaction('rw', db.exercises, async () => {
      const known = new Set<number>();
      await db.exercises.where('catalogId').aboveOrEqual(0).modify((e) => {
        known.add(e.catalogId!);
        const r = byId.get(e.catalogId!);
        if (!r) return;
        e.name = r[1];
        e.groups = r[2];
        e.equipment = r[3];
        e.howTo = r[4];
        delete e.howLang;
      });
      await db.exercises.bulkAdd(rows.filter((r) => !known.has(r[0])).map(toEx));
    });
  }
  localStorage.setItem(CATALOG_KEY, String(CATALOG_VERSION));
}

/** Упражнения Кегеля — отдельный экран с программами под таймер. */
export const KEGEL_CATALOG_ID = 99000;
/** Старые карточки Кегеля из общего каталога (убраны в 0.18): их подходы переносим в новую карточку. */
const OLD_KEGEL = [1639, 100378];

export async function ensureKegel() {
  let id = (await db.exercises.where('catalogId').equals(KEGEL_CATALOG_ID).first())?.id;
  if (id === undefined)
    id = (await db.exercises.add({ name: 'Упражнения Кегеля', groups: ['pelvic'], equipment: 'Без снаряда', custom: false, catalogId: KEGEL_CATALOG_ID,
      howTo: 'Сожмите мышцы тазового дна, как будто останавливаете мочеиспускание, и подтяните вверх; затем полностью расслабьте. Ягодицы, бёдра и пресс не напрягайте, дышите свободно.' } as Exercise)) as number;
  const old = (await db.exercises.where('catalogId').anyOf(OLD_KEGEL).primaryKeys()) as number[];
  if (!old.length) return;
  const to = id;
  await db.transaction('rw', db.exercises, db.sets, db.dayItems, async () => {
    await db.sets.where('exerciseId').anyOf(old).modify({ exerciseId: to });
    await db.dayItems.filter((d) => old.includes(d.exerciseId)).modify({ exerciseId: to });
    await db.exercises.bulkDelete(old);
  });
}

/** Йога, пилатес и упражнения для девушек — номера каталога с 90000. */
export async function ensureExtra() {
  const have = new Set(await db.exercises.where('catalogId').between(90000, 99000).uniqueKeys());
  if (have.size >= EXTRA.length) return;
  await db.exercises.bulkAdd(EXTRA.flatMap(([name, groups, equipment, howTo], i) => (have.has(90000 + i) ? [] : [{ name, groups, equipment, howTo, custom: false, catalogId: 90000 + i } as Exercise])));
}

const FIRST_PROGRAM = 'Всё тело: начало';

/** Есть ли у человека свои записи: подходы, замеры, фото, свои упражнения, новые или изменённые программы. */
export async function hasOwnData() {
  const [sets, measures, photos, programs, days, items] = await Promise.all([
    db.sets.count(), db.measures.count(), db.photos.count(), db.programs.toArray(), db.days.toArray(), db.dayItems.toArray(),
  ]);
  // Готовая программа — два дня и пять упражнений; порядок у них 0, 1, 2, а у добавленного человеком — время добавления.
  const untouched = programs.length === 1 && programs[0].name === FIRST_PROGRAM && days.length === 2 && items.length === 5 && [...programs, ...days, ...items].every((x) => x.order < 10);
  if (sets || measures || photos || !untouched) return true;
  // Каталог ещё не загружен — это самый первый запуск, своих упражнений быть не может.
  return !!localStorage.getItem(CATALOG_KEY) && (await db.exercises.filter((e) => e.custom).count()) > 0;
}

db.on('populate', async (tx) => {
  const ids = (await tx.table('exercises').bulkAdd(
    SEED_EXERCISES.map(({ slug: _s, ...e }) => ({ ...e, custom: false })),
    { allKeys: true },
  )) as number[];
  const programId = (await tx.table('programs').add({ name: FIRST_PROGRAM, order: 0 })) as number;
  const dayA = (await tx.table('days').add({ programId, name: 'День А', note: 'Разминка 5–10 минут перед первым упражнением.', order: 0 })) as number;
  const dayB = (await tx.table('days').add({ programId, name: 'День Б', note: 'Отдых между подходами 1,5–2 минуты.', order: 1 })) as number;
  const plan = '3 подхода по 8–12 повторений';
  await tx.table('dayItems').bulkAdd([
    { dayId: dayA, exerciseId: ids[1], plan, order: 0 },
    { dayId: dayA, exerciseId: ids[0], plan, order: 1 },
    { dayId: dayA, exerciseId: ids[3], plan: '3 подхода до отказа', order: 2 },
    { dayId: dayB, exerciseId: ids[2], plan: '3 подхода по 5–8 повторений', order: 0 },
    { dayId: dayB, exerciseId: ids[4], plan, order: 1 },
  ]);
});

export async function exportAll() {
  const [exercises, sets, programs, days, dayItems, measures, workouts] = await Promise.all([
    db.exercises.toArray(),
    db.sets.toArray(),
    db.programs.toArray(),
    db.days.toArray(),
    db.dayItems.toArray(),
    db.measures.toArray(),
    db.workouts.toArray(),
  ]);
  return { app: 'fitnes', version: 2, exportedAt: new Date().toISOString(), exercises, sets, programs, days, dayItems, measures, workouts };
}

/** Заменить все записи разом: не получилось — остаются прежние. Файл проверяет backup.ts. */
export async function importAll(data: Awaited<ReturnType<typeof exportAll>>) {
  await db.transaction('rw', [db.exercises, db.sets, db.programs, db.days, db.dayItems, db.measures, db.workouts], async () => {
    await Promise.all([db.exercises.clear(), db.sets.clear(), db.programs.clear(), db.days.clear(), db.dayItems.clear(), db.measures.clear(), db.workouts.clear()]);
    await db.exercises.bulkPut(data.exercises);
    await db.sets.bulkPut(data.sets);
    await db.programs.bulkPut(data.programs);
    await db.days.bulkPut(data.days);
    await db.dayItems.bulkPut(data.dayItems);
    await db.measures.bulkPut(data.measures);
    await db.workouts.bulkPut(data.workouts ?? []); // копия, отложенная версией до 0.61, учёта тренировок не знала
  });
}
