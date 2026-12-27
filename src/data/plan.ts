// План упражнения — обычный текст: «3 подхода по 8–12 повторений». Здесь его читают (как бы его ни написали) и пишут обратно
// после нажатия «+» и «−». Слова, которых программа не поняла, остаются на своих местах.
import type { Track } from './kind';
import { some } from './say';

export interface Span { lo: number; hi: number }
export interface Plan {
  /** Сколько подходов делать: из «3–4» — 3, а 4 — в most. */
  sets: number;
  most?: number;
  /** Подходы названы прямо, а не додуманы. */
  known: boolean;
  /** Повторения в подходе. */
  reps?: Span;
  /** Свои повторения у каждого подхода: «12-10-8». */
  each?: number[];
  /** Не повторения, а «вдохов», «шагов»: слово без окончания. */
  unit?: string;
  /** Секунды в подходе. */
  sec?: Span;
  /** Метры; to — верхняя граница: «5–7 км». */
  dist?: number;
  to?: number;
  /** До отказа. */
  fail?: boolean;
  /** Что сказано до плана: «разминка, потом». */
  head?: string;
  /** Что ещё сказано: «на каждую сторону», «медленно». */
  tail: string;
}

const WORDS: [RegExp, string][] = [
  [/(^|[^а-я])(один|одна|одно|одного)(?![а-я])/g, '1'], [/(^|[^а-я])(два|две|двух|пара|пару)(?![а-я])/g, '2'], [/(^|[^а-я])(три|трех|тройка)(?![а-я])/g, '3'],
  [/(^|[^а-я])четыр(?:е|ех)(?![а-я])/g, '4'], [/(^|[^а-я])пять(?![а-я])/g, '5'], [/(^|[^а-я])шесть(?![а-я])/g, '6'], [/(^|[^а-я])семь(?![а-я])/g, '7'], [/(^|[^а-я])восемь(?![а-я])/g, '8'],
  [/(^|[^а-я])девять(?![а-я])/g, '9'], [/(^|[^а-я])десять(?![а-я])/g, '10'], [/(^|[^а-я])двенадцать(?![а-я])/g, '12'], [/(^|[^а-я])пятнадцать(?![а-я])/g, '15'], [/(^|[^а-я])двадцать(?![а-я])/g, '20'],
  [/(^|[^а-я])(?:полторы|полутора)(?![а-я])/g, '1,5'], [/(^|[^а-я])полминуты(?![а-я])/g, '30 сек'], [/(^|[^а-я])полчаса(?![а-я])/g, '30 мин'], [/(^|[^а-я]по )минуте(?![а-я])/g, '1 мин'],
];
/** Одинаковый вид и та же длина: место в этом тексте — то же место в написанном, поэтому лишние буквы становятся пробелами. */
function plain(src: string) {
  const l = src.toLowerCase();
  let t = (l.length === src.length ? l : src).replace(/ё/g, 'е').replace(/[–—−]/g, '-').replace(/[×*]/g, 'x').replace(/(^|[\s\d])х(?=\s*\d)/g, '$1x');
  for (const [r, to] of WORDS) t = t.replace(r, (all: string, before: string) => (before + to).padEnd(all.length));
  return t;
}
const SETS = /(\d+)(?:\s*-\s*(\d+))?\s*(?:рабоч[а-я]*\s+)?(?:(?:подход|сет|сери|круг|раунд)[а-я]*|подх\.?(?![а-я])|раза?(?=\s+по\s*\d)|[xх](?=\s+[а-я]))/;
/** «3x10», «3 по 10», «3/10». Без «заглядывания назад»: Safari до 16.4 его не понимает и не открыл бы всё приложение. */
const CROSS = /(\d+)(?:\s*-\s*(\d+))?\s*(?:x|по|\/(?!\s*\d+\s*\/))\s*(?=\d)/g;
const LINK = /\s*(?:по|x|на|[,:=-])?\s*/y, FAIL = /\s*[,:-]?\s*(?:(?:по|на) )?(?:до отказа|макс(?:имум[а-я]*|\.)?(?![а-я])|сколько (?:сможете|смогу|получится))/y;
const CLOCK = /(\d+):(\d\d)(?!\d)/y, LADDER = /\d+\s*([-,/])\s*\d+(?:\s*\1\s*\d+)*(?:\s*(?:повтор[а-я]*|повт\.?|раза?)(?![а-я]))?/y, SPAN = /(\d+(?:[.,]\d+)?)(?:\s*-\s*(\d+(?:[.,]\d+)?))?/y;
// «5 с» — секунды, а «5 с весом» — нет.
const UNIT = /\s*((?:секунд[а-я]*|сек\.?|"|минут[а-я]*|мин\.?|'|час(?:а|ов)?|км|километр[а-я]*|м|метр[а-я]*|мил[ьия]|повтор[а-я]*|повт\.?|раза?)(?![а-я])|с(?=\s*(?:$|[,.;:()+]|на |в |кажд|и |без |отдых(?!ом))))/y;
const OWN = /\s*(вдох|выдох|шаг|мах|удар|цикл|оборот|поворот|наклон|круг|прыжк?|броск?)(?:а|ов|ок|у)?(?![а-я])/y, MORE = /\s*(\d+)\s*(минут[а-я]*|мин\.?|секунд[а-я]*|сек\.?|с)(?![а-я])/y;
const KG = /\s*(?:кг|килогр|kg|lb|фунт|%|процент|см(?![а-я])|\/\s*\d)|-[а-я]/y, REST = /\s*(?:отдых|пауз|перерыв)[а-я]*(?!\s*[:-]?\s*\d)/y;

const num = (x: string) => Number(x.replace(',', '.'));
const at = (r: RegExp, t: string, i: number) => { r.lastIndex = i; return r.exec(t); };

/** Прочитать с места i, сколько делать в подходе. end — где это кончилось, named — единица названа. */
function amount(t: string, i: number, sets: number): { of: Partial<Plan>; end: number; named?: boolean } | undefined {
  let m = at(CLOCK, t, i);
  if (m) { const sec = +m[1] * 60 + +m[2]; return { of: { sec: { lo: sec, hi: sec } }, end: i + m[0].length }; }
  if ((m = at(LADDER, t, i))) {
    const each = m[0].match(/\d+/g)!.map(Number), end = i + m[0].length, other = at(UNIT, t, end) || at(KG, t, end);
    if (!other && (each.length > 2 || (sets === 2 && (m[1] !== '-' || each[0] > each[1])))) return { of: { each, reps: { lo: Math.min(...each), hi: Math.max(...each) } }, end, named: true };
    if (each.length > 2) return undefined;
  }
  if (!(m = at(SPAN, t, i))) return undefined;
  let lo = num(m[1]), hi = m[2] ? num(m[2]) : lo, end = i + m[0].length;
  if (hi < lo) { if (/\s/.test(m[0])) { hi = lo; end = i + m[1].length; } else [lo, hi] = [hi, lo]; } // «10 - 2 минуты отдых» — не от 2 до 10
  const u = at(UNIT, t, end), own = u ? null : at(OWN, t, end), unit = u?.[1] ?? '';
  end += (u ?? own)?.[0].length ?? 0;
  const k = /^(мин|')/.test(unit) ? 60 : /^час/.test(unit) ? 3600 : /^(с|")/.test(unit) ? 1 : 0, far = /^к/.test(unit) ? 1000 : /^мил/.test(unit) ? 1609.344 : /^м/.test(unit) ? 1 : 0;
  if (k) {
    const more = k > 1 && lo === hi ? at(MORE, t, end) : null, tail = more && !at(REST, t, end + more[0].length) ? +more[1] * (more[2][0] === 'м' ? 60 : 1) : 0;
    if (more && tail) end += more[0].length;
    return at(REST, t, end) ? undefined : { of: { sec: { lo: lo * k + tail, hi: hi * k + tail } }, end, named: true };
  }
  if (far) return { of: { dist: lo * far, ...(hi > lo ? { to: hi * far } : {}) }, end, named: true };
  if (!Number.isInteger(lo) || !Number.isInteger(hi) || (!u && !own && (lo > 200 || at(KG, t, end)))) return undefined;
  return { of: { reps: { lo, hi }, ...(own ? { unit: own[1].replace(/^(прыж|брос)$/, '$1к') } : {}) }, end, named: !!(u ?? own) };
}

export function parsePlan(text: string): Plan {
  const src = text.replace(/\s+/g, ' ').trim(), t = plain(src), p: Plan = { sets: 1, known: false, tail: '' };
  const cross = [...t.matchAll(CROSS)].find((x) => !/\d(\s*\/\s*)?$/.test(t.slice(0, x.index))), m = SETS.exec(t) ?? (cross && +cross[1] <= 12 ? cross : null);
  let a = -1, b = 0; // план занимает в тексте место от a до b
  if (m) {
    p.sets = Math.min(20, Math.max(1, +m[1]));
    if (+(m[2] ?? 0) > p.sets) p.most = Math.min(20, +m[2]);
    p.known = true;
    a = m.index;
    b = a + m[0].length;
    const got = amount(t, b + at(LINK, t, b)![0].length, p.sets), fail = at(FAIL, t, b), first = !got && !fail && a ? amount(t, t.startsWith('по ') ? 3 : 0, p.sets) : undefined;
    if (got) { Object.assign(p, got.of); b = got.end; }
    else if (fail) { p.fail = true; b += fail[0].length; }
    else if (first?.named && /^\s*[x,;-]?\s*$/.test(t.slice(first.end, a))) { Object.assign(p, first.of); a = 0; } // «10 повторений, 3 подхода»
  } else {
    for (const x of t.matchAll(/\d+/g)) {
      const got = amount(t, x.index, 0);
      if (!got || !(got.named || (!x.index && got.end === t.length)) || /(отдых|пауз|перерыв)[а-я]*\s*[:-]?\s*$/.test(t.slice(0, x.index))) continue;
      Object.assign(p, got.of);
      if (p.each) { p.sets = Math.min(20, p.each.length); p.known = true; }
      a = x.index;
      b = got.end;
      break;
    }
    const fail = a < 0 && at(FAIL, t, 0);
    if (fail) { p.fail = true; a = 0; b = fail[0].length; }
  }
  if (a < 0) { if (src) p.tail = `, ${/^[А-ЯЁ][а-яё]/.test(src) ? src[0].toLowerCase() + src.slice(1) : src}`; return p; }
  while (t[b] === ' ' && b < src.length && src[b] !== ' ') b++; // число словом: «десять» длиннее, чем «10»
  if (a) p.head = src.slice(0, a).trim();
  p.tail = src.slice(b).trim();
  return p;
}

/** Слово по последнему числу: «по 3–4 повторения», «по 8–12 повторений». */
const word = (n: number, one: string, few: string, many: string) => some(n, one, few, many).split(' ').at(-1);
const span = (x: Span) => (x.lo === x.hi ? String(x.lo).replace('.', ',') : `${x.lo}–${x.hi}`.replace(/\./g, ','));
/** Обычный текст плана. */
export function planText(p: Plan): string {
  const sets = `${p.most ? `${p.sets}–` : ''}${some(p.most ?? p.sets, 'подход', 'подхода', 'подходов')}`, last = p.reps?.hi ?? 0, tail = p.tail ? `${/^[,.;:!?)]/.test(p.tail) ? '' : ' '}${p.tail}` : '', head = p.head ? `${p.head} ` : '';
  let of = '';
  if (p.fail) of = ' до отказа';
  else if (p.each) of = `: ${p.each.join(', ')} ${word(p.each.at(-1)!, 'повторение', 'повторения', 'повторений')}`;
  else if (p.sec) of = p.sec.hi >= 120 && p.sec.lo % 60 === 0 && p.sec.hi % 60 === 0 ? ` по ${p.sec.lo === p.sec.hi ? some(p.sec.lo / 60, 'минуте', 'минуты', 'минут') : `${p.sec.lo / 60}–${p.sec.hi / 60} ${word(p.sec.hi / 60, 'минуту', 'минуты', 'минут')}`}` : ` по ${span(p.sec)} ${word(p.sec.hi, p.sec.lo === p.sec.hi ? 'секунде' : 'секунду', 'секунды', 'секунд')}`;
  else if (p.dist) { const km = p.dist >= 1000, n = (m: number) => String(km ? Math.round(m / 10) / 100 : Math.round(m)).replace('.', ','); of = ` по ${n(p.dist)}${p.to ? `–${n(p.to)}` : ''} ${km ? 'км' : 'м'}`; }
  else if (p.reps) of = ` по ${p.reps.lo === p.reps.hi ? (p.unit ? some(last, `${p.unit}у`, `${p.unit}а`, `${p.unit}ов`) : some(last, 'повторению', 'повторения', 'повторений')) : `${span(p.reps)} ${p.unit ? word(last, `${p.unit}у`, `${p.unit}а`, `${p.unit}ов`) : word(last, 'повторению', 'повторения', 'повторений')}`}`;
  // «30 минут», «5 км»: подход один, и о нём не говорят.
  if (!p.known && p.sets === 1 && of && !p.fail) return head + of.slice(4).replace(/^(\S*1) минуте/, '$1 минута').replace(/^(\S*1) секунде/, '$1 секунда').replace(/^(\S*1) повторению/, '$1 повторение') + tail;
  return `${head}${sets}${of}${tail}`;
}

const REPS: Span[] = [[1, 1], [2, 2], [3, 3], [3, 5], [5, 5], [4, 6], [5, 8], [6, 8], [6, 10], [8, 10], [8, 12], [10, 12], [10, 15], [12, 15], [12, 20], [15, 20], [20, 20], [20, 25], [20, 30], [25, 30], [30, 40], [50, 50], [60, 60], [80, 80], [100, 100]].map(([lo, hi]) => ({ lo, hi }));
const SECS: Span[] = [[10, 10], [15, 15], [20, 20], [20, 30], [30, 30], [30, 45], [45, 45], [45, 60], [60, 60], [60, 90], [90, 90], [120, 120], [180, 180], [300, 300], [600, 600], [900, 900], [1200, 1200], [1800, 1800], [2700, 2700], [3600, 3600], [5400, 5400], [7200, 7200]].map(([lo, hi]) => ({ lo, hi }));
const FAR = [100, 200, 400, 800, 1000, 1500, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 10000, 12000, 15000, 20000, 21100, 30000, 42200];
/** Соседнее значение в списке. «+» никогда не опускает границы, «−» — не поднимает: после 12 идёт 12–15, а не 10–15. Дальше некуда — остаётся как есть. */
const next = (list: Span[], now: Span, by: 1 | -1) =>
  (by > 0 ? list.find((x) => x.lo >= now.lo && x.hi >= now.hi && x.lo + x.hi > now.lo + now.hi) : list.findLast((x) => x.lo <= now.lo && x.hi <= now.hi && x.lo + x.hi < now.lo + now.hi)) ?? now;
/** Обычный план для упражнения, пока человек не написал свой. */
export const usual = (track: Track): Plan => (track === 'time' ? { sets: 3, known: true, sec: { lo: 30, hi: 45 }, tail: '' } : track === 'dist' ? { sets: 1, known: true, dist: 3000, tail: '' } : { sets: 3, known: true, reps: { lo: 8, hi: 12 }, tail: '' });
export const planFor = (track: Track, count = 3) => (track === 'dist' ? '3 км' : planText({ ...usual(track), sets: count }));

/** «+» и «−» у подходов. Свои повторения у каждого — новому как у последнего. */
export function moreSets(p: Plan, by: 1 | -1): Plan {
  const sets = Math.min(Math.max(10, p.sets), Math.max(1, p.sets + by)), each = p.each && Array.from({ length: sets }, (_, i) => p.each![Math.min(i, p.each!.length - 1)]);
  return { ...p, sets, most: undefined, known: true, each: each && sets > 1 ? each : undefined, reps: each ? { lo: Math.min(...each), hi: Math.max(...each) } : p.reps };
}
/** «+» и «−» у повторений, времени или расстояния. */
export function moreEach(p: Plan, track: Track, by: 1 | -1): Plan {
  const q: Plan = { ...p, each: undefined, fail: undefined };
  if (track === 'dist') { const d = p.dist ?? 0; return { ...q, reps: undefined, sec: undefined, to: undefined, dist: d ? ((by > 0 ? FAR.find((x) => x > d + 1) : FAR.findLast((x) => x < d - 1)) ?? d) : usual('dist').dist }; }
  if (track === 'time') return { ...q, reps: undefined, dist: undefined, sec: p.sec ? next(SECS, p.sec, by) : usual('time').sec };
  if (p.each) { const each = p.each.map((n) => Math.max(1, n + by)); return { ...p, each, reps: { lo: Math.min(...each), hi: Math.max(...each) } }; }
  return { ...q, sec: undefined, dist: undefined, reps: p.reps ? next(REPS, p.reps, by) : usual('reps').reps };
}
/** Что написано между «−» и «+». */
export function eachText(p: Plan, _track?: Track): string {
  if (p.fail) return 'до отказа';
  if (p.each) return p.each.length > 3 ? `${p.each[0]}…${p.each.at(-1)}` : p.each.join(', ');
  return p.reps ? span(p.reps) : p.sec || p.dist ? planText({ ...p, sets: 1, known: false, head: '', tail: '' }).replace(/секунд[а-я]*/, 'с').replace(/минут[а-я]*/, 'мин') : '—';
}
