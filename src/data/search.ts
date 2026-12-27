// Все упражнения в памяти и поиск по ним. Из базы список читается один раз на всё приложение, а не при каждом
// открытии раздела и не на каждую букву запроса. Поменяется база — обновится сам.
import { useSyncExternalStore } from 'react';
import { liveQuery } from 'dexie';
import { db, type Exercise } from './db';
import { GROUPS } from './catalog';
import { POPULAR } from './popular';
import { TWINS } from './twins';
import { CONCEPTS, type Concept, type Kind } from './words';
import { moveOf } from '../body/moves';
import { stillOf } from '../body/stills';

let all: Exercise[] | undefined;
let reading = false;
const ls = new Set<() => void>();
/** Упражнения, по которым есть подходы: повторы среди них не прячем — человек ищет их под привычным названием. */
let used = new Set<number>();

function watch(l: () => void) {
  ls.add(l);
  if (!reading) {
    reading = true;
    const failed = (e: unknown) => { reading = false; console.error('Список упражнений не прочитался', e); }; // следующий экран попробует ещё раз
    liveQuery(async () => (await db.sets.orderBy('exerciseId').uniqueKeys()) as number[]).subscribe((ids) => {
      if (ids.length === used.size && ids.every((id) => used.has(id))) return;
      used = new Set(ids);
      if (all) { all = [...all]; ls.forEach((x) => x()); }
    }, failed);
    liveQuery(async () => (await db.exercises.orderBy('name').toArray()).filter((e) => !e.gone)).subscribe((list) => { all = list; ls.forEach((x) => x()); }, failed);
  }
  return () => ls.delete(l);
}

/** Все упражнения по алфавиту. Пока список читается — undefined. */
export const useExercises = () => useSyncExternalStore(watch, () => all);

// ── Слова ──

/** Строчными, «ё» как «е», вместо знаков — пробелы: «молотки» в кавычках находятся и без них. */
const plain = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я\d]+/g, ' ').trim();
const split = (s: string) => plain(s).split(' ').filter(Boolean);
/** Слова, у которых окончание отрезать нельзя: «стоя» превратилась бы в «стопу» и «стол». */
const WHOLE = new Set(['стоя', 'поза', 'боку', 'полу']);
const ENDING = /(иями|ями|ами|ием|ией|ого|его|ому|ему|ах|ях|ам|ям|ов|ев|ей|ой|ий|ый|ая|яя|ое|ее|ые|ие|ия|ию|ии|ью|ым|им|ом|ем|ых|их|ую|юю|[аяоеиыуюьй])$/;
/** Слово без окончания: «приседание», «приседаний» и «приседания» — одно и то же. */
const stem = (w: string) => { if (WHOLE.has(w) || w.length < 4) return w; const s = w.replace(ENDING, ''); return s.length > 2 ? s : w; };
interface Word { w: string; s: string }
const toWords = (s: string): Word[] => split(s).map((w) => ({ w, s: stem(w) }));
/** Слово t из названия подходит под слово запроса q; q могли ещё не дописать. */
const fits = (t: Word, q: Word) => t.w.startsWith(q.w) || t.s === q.s || (q.s.length > 4 && t.w.startsWith(q.s));

/** Слова, которые ничего не уточняют. */
const EMPTY = new Set('на с со в во для к ко у и или из от по за под при упражнение упражнения упражнений мышца мышцы мышц мышцу качать накачать прокачать прокачка как делать the for with on of and exercise exercises'.split(' '));

const LAYOUT = new Map([...'qwertyuiop[]asdfghjkl;\'zxcvbnm,.`'].map((x, i) => [x, 'йцукенгшщзхъфывапролджэячсмитьбюе'[i]]));
const BACK = new Map([...LAYOUT].map(([a, b]) => [b, a]));
const swap = (s: string, by: Map<string, string>) => [...s.toLowerCase()].map((x) => by.get(x) ?? x).join('');
const TRANSLIT: [RegExp, string][] = [[/shch|sch/g, 'щ'], [/zh|j/g, 'ж'], [/kh/g, 'х'], [/ts/g, 'ц'], [/ch/g, 'ч'], [/c(?=[iey])/g, 'ц'], [/sh/g, 'ш'], [/yu|iu/g, 'ю'], [/ya|ia/g, 'я'], [/yo/g, 'е'], [/iya/g, 'ия'], [/([aeiou])y/g, '$1й'],
  ...Object.entries({ a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'к', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'кс', y: 'ы', z: 'з' }).map(([a, b]) => [new RegExp(a, 'g'), b] as [RegExp, string])];
/** «tyaga» → «тяга», «zhim» → «жим». */
const russian = (w: string) => TRANSLIT.reduce((s, [a, b]) => s.replace(a, b), w.replace(/iya/g, 'ия').replace(/([bvgdzklmnprstf])ya/g, '$1я'));

// ── Понятия ──

const SAYS = CONCEPTS.map((c) => ({ c, says: c.says.map(toWords).map((p) => p.filter((x) => !EMPTY.has(x.w) || p.length === 1)) }));
/** Формы вроде «ногами», «на плечах» говорят о том, как делают упражнение, а не о том, что качают. */
const ABOUT_POSE = /(ами|ями|ой|ью|ах|ях|ою)$/;

/** Понятия, которые начинаются в запросе со слова i, и сколько слов они занимают. */
function named(q: Word[], i: number): { c: Concept; n: number }[] {
  const found = new Map<Concept, number>();
  for (const { c, says } of SAYS) for (const p of says) {
    if (p.length > q.length - i) continue;
    // Недописанным бывает последнее слово запроса; остальные — целиком, но в любом падеже.
    const ok = p.every((t, k) => { const w = q[i + k], last = i + k === q.length - 1; return t.w === w.w || (t.s === w.s && !(c.kind === 'muscle' && p.length === 1 && ABOUT_POSE.test(w.w))) || (w.w.length > (last ? 1 : 3) && t.w.startsWith(w.w)); });
    if (ok && p.length > (found.get(c) ?? 0)) found.set(c, p.length);
  }
  return [...found].map(([c, n]) => ({ c, n }));
}

/** Часть запроса: одно слово или словосочетание, за которым стоит понятие. */
interface Unit { words: Word[]; also: Word[]; concepts: Set<Concept>; /** Словосочетание по одному слову: «тяга грудь» — это и «тяга к груди», и тяга на грудь. */ parts: Unit[] }

const parse = (text: string) => unitsOf(toWords(text).filter((x) => !EMPTY.has(x.w)));
function unitsOf(q: Word[]): Unit[] {
  const units: Unit[] = [];
  for (let i = 0; i < q.length;) {
    const hits = named(q, i), n = Math.max(1, ...hits.map((h) => h.n)), words = q.slice(i, i + n);
    const also = words.filter((x) => /[a-z]/.test(x.w)).map((x) => { const w = russian(x.w); return { w, s: stem(w) }; });
    const concepts = new Set(hits.filter((h) => h.n === n).map((h) => h.c));
    if (also.length === n && !concepts.size) named(also, 0).filter((h) => h.n === n).forEach((h) => concepts.add(h.c));
    units.push({ words, also, concepts, parts: n > 1 ? words.flatMap((w) => unitsOf([w])) : [] });
    i += n;
  }
  return units;
}

// ── Подготовленный список ──

interface Row { e: Exercise; name: Word[]; kit: Word[]; twins: { name: string; words: Word[]; key: number }[]; has: Set<Concept>; pic: boolean; hiddenBy?: Exercise }
const keyOf = (e: Exercise) => e.catalogId ?? e.name;
let ready: { of: Exercise[]; rows: Row[]; byId: Map<number, Row> } | null = null;
/** Список, подготовленный для поиска: считается один раз, пока упражнения не поменялись. */
function prepare(of: Exercise[]) {
  if (ready?.of === of) return ready;
  const byKey = new Map(of.filter((e) => !e.custom).map((e) => [keyOf(e), e]));
  const rows = of.map((e): Row => {
    const n = e.name.toLowerCase().replace(/ё/g, 'е'), to = e.custom || e.catalogId === undefined ? undefined : byKey.get(TWINS[e.catalogId]);
    return { e, name: toWords(e.name), kit: toWords(e.equipment), twins: [], has: new Set(CONCEPTS.filter((c) => c.test(n, e))), pic: !!(moveOf(e) || stillOf(e)), hiddenBy: used.has(e.id) ? undefined : to };
  });
  const byId = new Map(rows.map((r) => [r.e.id, r]));
  for (const r of rows) {
    const to = r.e.custom || r.e.catalogId === undefined ? undefined : byKey.get(TWINS[r.e.catalogId]);
    if (to) byId.get(to.id)!.twins.push({ name: r.e.name, words: r.name, key: r.e.catalogId! });
  }
  return (ready = { of, rows, byId });
}
/** Видно ли упражнение в категории: повтор прячется там, где есть то, с чем он совпадает. */
const visible = (r: Row, id: string) => (id === 'all' || r.e.groups.includes(id)) && !(r.hiddenBy && (id === 'all' || r.hiddenBy.groups.includes(id)));

/** Сколько упражнений в категории видит человек. */
export const countIn = (list: Exercise[], id: string) => prepare(list).rows.filter((r) => visible(r, id)).length;
/** Другие названия этого же упражнения. */
export const alsoCalled = (list: Exercise[], id: number) => {
  const r = prepare(list).byId.get(id), own = plain(r?.e.name ?? '');
  return [...new Map((r?.twins ?? []).filter((t) => plain(t.name) !== own).map((t) => [plain(t.name), t.name])).values()];
};

// ── Поиск ──

/** Популярные всех категорий: с них начинаются результаты поиска по всему списку. */
const ANY = [...new Set(['all', ...GROUPS.map((g) => g.id)].flatMap((id) => POPULAR[id] ?? []))];

/** Насколько часть запроса подходит упражнению: 0 — название, 1 — смысл, 2 — снаряд или вторая мышца, 3 — кусок слова; -1 — нет. */
function grade(u: Unit, r: Row, name: Word[]): number {
  const whole = gradeWhole(u, r, name);
  if (whole >= 0 || !u.parts.length) return whole;
  const each = u.parts.map((p) => gradeWhole(p, r, name));
  return Math.min(...each) < 0 ? -1 : Math.max(1, ...each);
}
function gradeWhole(u: Unit, r: Row, name: Word[]): number {
  const inside = (set: Word[], q: Word[]) => q.length > 0 && q.every((x) => set.some((t) => fits(t, x)));
  const muscles = [...u.concepts].filter((c) => c.kind === 'muscle'), literal = inside(name, u.words) || (u.also.length === u.words.length && inside(name, u.also));
  if (muscles.length) {
    // Мышцу спрашивают ради упражнений на неё: сначала те, где она главная, потом названия с этим словом, потом помощники.
    if (muscles.some((c) => r.has.has(c) && c.test('', { ...r.e, groups: r.e.groups.slice(0, 1) }))) return 0;
    if (literal) return 1;
    if (muscles.some((c) => r.has.has(c))) return 2;
  }
  if (literal) return 0;
  for (const c of u.concepts) if (r.has.has(c)) return 1;
  if (inside(r.kit, u.words)) return 2;
  return u.words.every((x) => x.w.length > 2 && name.some((t) => t.w.includes(x.w))) ? 3 : -1;
}

export interface Found {
  top: Exercise[];
  rest: Exercise[];
  /** Под каким другим названием нашлось: id упражнения → это название. */
  as: Map<number, string>;
  /** Точного совпадения нет, показаны ближайшие. */
  near: boolean;
}

interface Hit { r: Row; n: number; missed: number; as?: string }

function match(rows: Row[], id: string, units: Unit[], loose: boolean): Hit[] {
  const hits: Hit[] = [], asked = units.flatMap((u) => u.words.map((x) => x.s)).join(' '), need = loose ? Math.max(1, Math.ceil(units.length / 2)) : units.length;
  for (const r of rows) {
    if (!visible(r, id)) continue;
    let best: Hit | undefined;
    for (const t of [undefined, ...r.twins]) {
      const name = t ? t.words : r.name;
      let n = 0, got = 0;
      for (const u of units) { const g = grade(u, r, name); if (g >= 0) { got++; n += g; } else if (!loose) break; }
      if (got < need) continue;
      if (units.length && !fits(name[0] ?? { w: '', s: '' }, units[0].words[0])) n += 0.5;
      if (asked && asked === name.filter((x) => !EMPTY.has(x.w)).map((x) => x.s).join(' ')) n = -1; // назвали дословно
      const hit: Hit = { r, n, missed: units.length - got, as: t && units.some((u) => grade(u, r, r.name) < 0 || grade(u, r, r.name) > grade(u, r, name)) ? t.name : undefined };
      if (!best || hit.missed < best.missed || (hit.missed === best.missed && hit.n < best.n)) best = hit;
    }
    if (best) hits.push(best);
  }
  if (!loose) return hits;
  const least = Math.min(...hits.map((h) => h.missed));
  return hits.filter((h) => h.missed === least);
}

/** Разница в буквах: замена, пропуск, лишняя буква или соседние местами. Больше max — не считаем. */
function distance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let two: number[] = [], one = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(one[j] + 1, cur[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], two[j - 2] + 1);
    }
    two = one; one = cur;
  }
  return one[b.length];
}
let vocabulary: { of: Row[]; words: Map<string, number> } | null = null;
/** Опечатка: ближайшее известное слово; если известное и так — оно само. */
function corrected(w: string, rows: Row[]) {
  if (vocabulary?.of !== rows) {
    const words = new Map<string, number>(), add = (x: Word, k: number) => words.set(x.w, (words.get(x.w) ?? 0) + k);
    rows.forEach((r) => r.name.forEach((x) => add(x, 1)));
    SAYS.forEach(({ says }) => says.flat().forEach((x) => add(x, 20)));
    vocabulary = { of: rows, words };
  }
  const { words } = vocabulary, max = w.length > 7 ? 2 : w.length > 3 ? 1 : 0;
  if (!max || EMPTY.has(w)) return w;
  let best = w, least = max + 1, often = 0;
  for (const [x, k] of words) {
    if (x.startsWith(w)) return w;
    const d = Math.min(distance(w, x, max), x.length > w.length ? distance(w, x.slice(0, w.length), max) + 0.1 : 9);
    if (d < least || (d === least && k > often)) { best = x; least = d; often = k; }
  }
  return least <= max + 0.1 ? best : w;
}

interface Answer { units: Unit[]; hits: Hit[]; near: boolean; text: string }
let last: { of: Exercise[]; id: string; q: string; a: Answer } | null = null;
/** Запрос → подходящие упражнения. Не нашлось — пробуем другую раскладку, опечатки и, наконец, совпадение не всех слов. */
function answer(list: Exercise[], id: string, q: string): Answer {
  if (last?.of === list && last.id === id && last.q === q) return last.a;
  const { rows } = prepare(list);
  const exact = (text: string): Answer => { const units = parse(text); return { units, hits: match(rows, id, units, false), near: false, text }; };
  let a = exact(q);
  if (!a.hits.length && a.units.length) {
    const fixed = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[a-zа-я]+/g, (w) => { const x = corrected(w, rows); return x === w && /[a-z]/.test(w) ? corrected(russian(w), rows) : x; });
    const tries = [/[a-z]/i.test(q) ? swap(q, LAYOUT) : swap(q, BACK), fixed(q)].filter((t) => t !== q);
    a = tries.map(exact).find((x) => x.hits.length) ?? a;
    if (!a.hits.length) {
      const units = parse(fixed(q));
      if (units.length > 1) a = { units, hits: match(rows, id, units, true), near: true, text: q };
    }
  }
  last = { of: list, id, q, a };
  return a;
}

/**
 * Упражнения категории id ('all' — все) по запросу q: top — популярные, rest — остальные.
 * Слова идут в любом порядке и могут быть недописаны; ищутся в названии, в других названиях того же упражнения,
 * в снаряде и по смыслу («дельты», «смит», «bench press»). Ближе всего к запросу — выше.
 */
export function search(list: Exercise[], id: string, q: string): Found {
  const { units, hits, near } = answer(list, id, q), muscles = units.flatMap((u) => [...u.concepts].filter((c) => c.kind === 'muscle'));
  const own = id === 'all' && muscles.length ? GROUPS.filter((g) => muscles.some((c) => c.test('', { groups: [g.id] } as Exercise))).flatMap((g) => POPULAR[g.id] ?? []) : [];
  const popular = new Map<number | string, number>();
  [...own, ...(id === 'all' && units.length ? ANY : POPULAR[id] ?? [])].forEach((key, i) => popular.has(key) || popular.set(key, i));
  const top: { e: Exercise; n: number }[] = [], rest: typeof top = [], as = new Map<number, string>();
  for (const { r, n, as: name } of hits) {
    const e = r.e, pop = Math.min(...[keyOf(e), ...r.twins.map((t) => t.key)].map((k) => popular.get(k) ?? Infinity));
    if (name) as.set(e.id, name);
    // Популярные — в порядке списка POPULAR; те, что подходят только краем, туда не берём.
    if (pop < Infinity && !(units.length && n >= 2)) top.push({ e, n: Math.floor(n) * 1000 + (n % 1) * 100 + pop });
    // Сначала главная мышца, потом помощники; с картинкой → свои и стартовые → классика из free-exercise-db (номера < 880) → вариации из wger.
    else rest.push({ e, n: (id !== 'all' && e.groups[0] !== id ? 100 : 0) + n * 10 + (e.catalogId === undefined ? 0 : e.catalogId < 880 ? 1 : 2) - (r.pic ? 5 : 0) });
  }
  const sorted = (l: typeof top) => l.sort((a, b) => a.n - b.n).map((x) => x.e);
  return { top: sorted(top), rest: sorted(rest), as, near };
}

// ── Подсказки ──

export interface Hint { label: string; /** Что станет в строке поиска после нажатия. */ q: string }
const HINTS = 12;
/** Что и сколько предлагать: сначала мышцу и снаряд, а когда снаряд уже назван — положение тела, движение, руки и хват. */
const FIRST: [Kind, number][] = [['muscle', 4], ['tool', 5], ['part', 3], ['move', 5], ['pose', 3]];
const THEN: [Kind, number][] = [['muscle', 3], ['pose', 4], ['move', 4], ['side', 2], ['part', 3], ['grip', 3]];
/** Часть мышцы предлагаем, только когда речь об этой мышце. */
const PART_OF: [RegExp, string][] = [[/дельта/, 'shoulders'], [/груди/, 'chest'], [/пресс|косые/i, 'abs']];

/** Подсказки к запросу: чем дописать начатое слово и чем уточнить найденное. Не больше двенадцати. */
export function hints(list: Exercise[], id: string, q: string): Hint[] {
  const { units, hits, near, text } = answer(list, id, q), popular = new Set(id === 'all' ? ANY : POPULAR[id] ?? []);
  const starting = (u: Unit) => [...u.concepts].filter((c) => !done(u, c));
  const typing = /[a-zа-яё\d]$/i.test(q), end = units[units.length - 1], out: Hint[] = [], taken = new Set<Concept>();
  // Понятие уже названо целиком (в любом падеже) или слово только начато?
  const done = (u: Unit, c: Concept) => SAYS.find((x) => x.c === c)!.says.some((p) => p.length === u.words.length && p.every((t, i) => t.w === u.words[i].w || t.s === u.words[i].s));
  // Слово ещё не дописано — уточняем так, будто выбрана самая частая его догадка: «дел» → «плечи с гантелями».
  const close = hits.filter((h) => h.n < 2 * Math.max(1, units.length));
  let pool = close.length ? close : hits, base = text.trim();
  const weight = new Map<Concept, number>(), count = new Map<Concept, number>();
  const weigh = () => { weight.clear(); count.clear(); for (const { r } of pool) {
    const w = (popular.has(keyOf(r.e)) ? 12 : 1) + (r.pic ? 1 : 0);
    for (const c of r.has) { if (c.kind === 'muscle' && !c.test('', { ...r.e, groups: r.e.groups.slice(0, 1) })) continue; weight.set(c, (weight.get(c) ?? 0) + w); count.set(c, (count.get(c) ?? 0) + 1); }
  } };
  weigh();
  const byWeight = (a: Concept, b: Concept) => (weight.get(b) ?? 0) - (weight.get(a) ?? 0);
  const put = (c: Concept, text: string) => { taken.add(c); out.push({ label: c.label, q: text }); };

  const said = new Set(units.flatMap((u) => [...u.concepts].filter((c) => done(u, c))));
  if (end && typing && !near) {
    const started = starting(end).filter((c) => weight.has(c)).sort(byWeight);
    const w = plain(text).split(' ').pop()!, before = text.slice(0, text.toLowerCase().replace(/ё/g, 'е').lastIndexOf(w)).replace(/(^|\s)(на|с|со|в|во|для)\s*$/i, '$1');
    // Начатое словосочетание заменяется целиком только когда оно из одного слова: иначе потерялось бы начало.
    if (end.words.length === 1) for (const c of started.slice(0, 4)) put(c, `${before}${before && !/\s$/.test(before) ? ' ' : ''}${before ? c.label[0].toLowerCase() + c.label.slice(1) : c.label} `);
    if (out.length && ![...end.concepts].some((c) => done(end, c))) { base = out[0].q.trim(); said.add(started[0]); pool = pool.filter(({ r }) => r.has.has(started[0])); weigh(); }
  }
  const kinds = new Set([...said].map((c) => c.kind));
  const add = (c: Concept) => put(c, base ? `${base} ${/^(TRX|EZ)/.test(c.label) ? c.label : c.label[0].toLowerCase() + c.label.slice(1)} ` : `${c.label} `);
  const next = CONCEPTS.filter((c) => {
    const n = count.get(c) ?? 0;
    // Подсказка нужна, только если она что-то отсеет; второй снаряд или вторую мышцу не предлагаем.
    if (c.kind === 'part') { const g = PART_OF.find(([x]) => x.test(c.label))![1]; if (id !== g && ![...said].some((m) => m.kind === 'muscle' && m.label !== 'Руки' && m.test('', { groups: [g] } as Exercise))) return false; }
    return n > (pool.length > 12 ? 1 : 0) && n < pool.length * 0.9 && c.label !== 'Средним хватом' && !said.has(c) && !taken.has(c) && !(kinds.has(c.kind) && c.kind !== 'move' && c.kind !== 'pose') && !(id !== 'all' && c.kind === 'muscle')
      && !end?.concepts.has(c) && !(kinds.has('muscle') && c.kind === 'muscle');
  }).sort(byWeight);
  let room = pool.length > 3 ? HINTS - out.length : 0;
  for (const [kind, n] of kinds.has('tool') ? THEN : FIRST) for (const c of next.filter((x) => x.kind === kind).slice(0, Math.min(n, room))) { add(c); room--; }
  return out;
}
