// Все записи в памяти: подходы, упражнения из них, замеры и тренировки. Главная, итоги, графики и рекорды смотрят на одну и ту же
// книгу: из базы она читается один раз и обновляется сама, пока на неё смотрит хоть один экран.
import { liveQuery } from 'dexie';
import { useSyncExternalStore } from 'react';
import { db, KEGEL_CATALOG_ID, type Exercise, type Measure, type Training, type WorkSet } from './db';
import { weightOn, type BodyOn } from './lift';

export interface Book {
  /** Подходы силовых и остальных тренировок по порядку. Упражнения Кегеля — не тренировка, они отдельно. */
  sets: WorkSet[];
  kegel: WorkSet[];
  /** Упражнения, которые встречаются в подходах. */
  byId: Map<number, Exercise>;
  measures: Measure[];
  /** Законченные тренировки: со скольки и до скольки. */
  workouts: Training[];
  /** Вес тела на дату. */
  on: BodyOn;
}

async function read(): Promise<Book> {
  const [all, measures, workouts] = await Promise.all([db.sets.toArray(), db.measures.toArray(), db.workouts.toArray()]);
  const byId = new Map((await db.exercises.bulkGet([...new Set(all.map((x) => x.exerciseId))])).flatMap((e) => (e ? [[e.id, e] as const] : [])));
  all.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
  const pelvic = (x: WorkSet) => byId.get(x.exerciseId)?.catalogId === KEGEL_CATALOG_ID;
  return { sets: all.filter((x) => !pelvic(x)), kegel: all.filter(pelvic), byId, measures, workouts, on: weightOn(measures) };
}

let book: Book | undefined, stop: (() => void) | undefined;
const ls = new Set<() => void>();
function watch(l: () => void) {
  ls.add(l);
  if (!stop) {
    const sub = liveQuery(read).subscribe({ next: (b) => { book = b; ls.forEach((x) => x()); }, error: (e) => console.error('Записи не прочитались', e) });
    stop = () => sub.unsubscribe();
  }
  return () => {
    ls.delete(l);
    // Экран сменился: новый подпишется в тот же миг, и перечитывать всё незачем.
    setTimeout(() => { if (!ls.size) { stop?.(); stop = undefined; } }, 1000);
  };
}
/** Пока записи читаются в первый раз — undefined. */
export const useBook = () => useSyncExternalStore(watch, () => book);
