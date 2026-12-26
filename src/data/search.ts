// Все упражнения в памяти и поиск по ним. Из базы список читается один раз на всё приложение, а не при каждом
// открытии раздела и не на каждую букву запроса. Поменяется база — обновится сам.
import { useSyncExternalStore } from 'react';
import { liveQuery } from 'dexie';
import { db, type Exercise } from './db';
import { GROUPS } from './catalog';
import { POPULAR } from './popular';
import { moveOf } from '../body/moves';
import { stillOf } from '../body/stills';

let all: Exercise[] | undefined;
let reading = false;
const ls = new Set<() => void>();

function watch(l: () => void) {
  ls.add(l);
  if (!reading) {
    reading = true;
    liveQuery(() => db.exercises.orderBy('name').toArray()).subscribe(
      (list) => { all = list; ls.forEach((x) => x()); },
      (e) => { reading = false; console.error('Список упражнений не прочитался', e); }, // следующий экран попробует ещё раз
    );
  }
  return () => ls.delete(l);
}

/** Все упражнения по алфавиту. Пока список читается — undefined. */
export const useExercises = () => useSyncExternalStore(watch, () => all);

/** Строчными, «ё» как «е», вместо знаков — пробелы: «молотки» в кавычках находятся и без них. */
const plain = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я\d-]+/g, ' ').trim();
/** Слова через дефис — в обоих видах: находятся и «т-гриф», и «хип траст». */
const words = (s: string) => ` ${plain(s)}${s.includes('-') ? ` ${plain(s).replace(/-/g, ' ')}` : ''}`;
/** Слово без окончания: «приседание» находит и «приседания». */
const stem = (w: string) => { const s = w.replace(/[аеиоуыэюяйь]+$/, ''); return s.length > 2 ? s : w; };

let ready: { of: Exercise[]; rows: { e: Exercise; name: string; text: string }[] } | null = null;
/** Список, подготовленный для поиска: считается один раз, пока упражнения не поменялись. */
function rowsOf(of: Exercise[]) {
  if (ready?.of !== of) ready = { of, rows: of.map((e) => { const name = words(e.name); return { e, name, text: name + words(e.equipment) }; }) };
  return ready.rows;
}

/** Популярные всех категорий: с них начинаются результаты поиска по всему списку. */
const ANY = [...new Set(['all', ...GROUPS.map((g) => g.id)].flatMap((id) => POPULAR[id] ?? []))];

/**
 * Упражнения категории id ('all' — все) по запросу q: top — популярные, rest — остальные.
 * Слова запроса идут в любом порядке и ищутся в названии и снаряде. Сначала те, у кого название с них начинается,
 * потом — у кого они внутри названия, потом — совпадения посреди слова и по снаряду.
 */
export function search(list: Exercise[], id: string, q: string) {
  const query = plain(q).split(' ').filter(Boolean).map((w) => ({ w, start: ` ${stem(w)}` }));
  const popular = new Map((id === 'all' && query.length ? ANY : POPULAR[id] ?? []).map((key, i) => [key, i]));
  const top: { e: Exercise; n: number }[] = [], rest: typeof top = [];
  for (const { e, name, text } of rowsOf(list)) {
    if (id !== 'all' && !e.groups.includes(id)) continue;
    if (!query.every((x) => text.includes(x.w) || text.includes(x.start))) continue;
    const fit = (query.every((x) => name.includes(x.start)) ? 0 : 2) + (query.some((x) => name.startsWith(x.start)) ? 0 : 1);
    const pop = popular.get(e.catalogId ?? e.name);
    if (pop !== undefined) top.push({ e, n: fit * 1000 + pop }); // в порядке списка POPULAR
    // Сначала главная мышца, потом помощники; с картинкой → свои и стартовые → классика из free-exercise-db (номера < 880) → вариации из wger.
    else rest.push({ e, n: (id !== 'all' && e.groups[0] !== id ? 100 : 0) + fit * 10 + (e.catalogId === undefined ? 0 : e.catalogId < 880 ? 1 : 2) - (moveOf(e) || stillOf(e) ? 5 : 0) });
  }
  const sorted = (l: typeof top) => l.sort((a, b) => a.n - b.n).map((x) => x.e);
  return { top: sorted(top), rest: sorted(rest) };
}
