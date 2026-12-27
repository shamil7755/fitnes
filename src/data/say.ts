// Как показывать подходы словами: «8 повт × 62,5 кг», «12 повт, свой вес», «1:30», «5 км за 28:30» — одинаково на всех экранах.
import { KEGEL_CATALOG_ID, type Exercise, type WorkSet } from './db';
import { fmt, toDist, toMass, type Settings } from './settings';
import { loadOf, trackOf } from './kind';

/** «3 подхода», «5 подходов», «3,5 подхода». */
export const some = (n: number, one: string, few: string, many: string) => `${fmt(n)} ${!Number.isInteger(n) ? few : n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? few : many}`;
export const setsText = (n: number) => some(n, 'подход', 'подхода', 'подходов');
export const repsText = (n: number) => some(n, 'повторение', 'повторения', 'повторений');
export const timesText = (n: number) => some(n, 'упражнение', 'упражнения', 'упражнений');

/** Вес без лишнего округления: 62,25. В фунтах шаг полфунта, поэтому хватает одного знака. */
export const kilos = (kg: number, s: Settings) => fmt(toMass(kg, s), s.mass === 'kg' ? 2 : 1);
/** «62,25 кг», «135 фунтов», «62,5 фунта». */
const withUnit = (t: string, one: string, few: string, many: string) => { const n = Math.abs(Number(t.replace(/\s/g, '').replace(',', '.'))); return Number.isInteger(n) ? `${t} ${some(n, one, few, many).split(' ').at(-1)}` : `${t} ${few}`; };
export const massText = (kg: number, s: Settings) => (s.mass === 'kg' ? `${kilos(kg, s)} кг` : withUnit(kilos(kg, s), 'фунт', 'фунта', 'фунтов'));
/** Число с единицей замера: «78,4 кг», «172,8 фунта», «45 фунтов», «35,4 дюйма». */
export const inUnit = (v: number, unit: string) => (unit === 'фунт' || unit === 'дюйм' ? withUnit(fmt(v), unit, `${unit}а`, `${unit}ов`) : `${fmt(v)} ${unit}`.trim());
/** Поднято за всю тренировку — целые килограммы. */
export const liftedText = (kg: number, s: Settings) => (s.mass === 'kg' ? `${fmt(kg, 0)} кг` : withUnit(fmt(toMass(kg, s), 0), 'фунт', 'фунта', 'фунтов'));
export const signed = (n: number, digits = 2) => `${n > 0 ? '+' : ''}${fmt(n, digits)}`;

const two = (n: number) => String(n).padStart(2, '0');
/** 45 с, 1:30, 1:05:00. */
export function lasts(sec: number) {
  const t = Math.round(sec), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60;
  return t < 60 ? `${t} с` : h ? `${h}:${two(m)}:${two(t % 60)}` : `${m}:${two(t % 60)}`;
}
/** Отдых и таймер: всегда минуты и секунды. */
export const clock = (sec: number) => { const t = Math.round(sec); return `${Math.floor(t / 60)}:${two(t % 60)}`; };
export const distText = (m: number, s: Settings) => (s.distance === 'mi' ? withUnit(fmt(toDist(m, s), 2), 'миля', 'мили', 'миль') : m < 1000 ? `${fmt(m, 0)} м` : `${fmt(m / 1000, 2)} км`);

type Ex = Pick<Exercise, 'name' | 'groups' | 'equipment' | 'howTo' | 'catalogId' | 'track'>;
export type Made = Pick<WorkSet, 'reps' | 'weight' | 'sec' | 'dist' | 'warm'>;
/** Чем измерен этот подход: старые записи с повторениями остаются повторениями, даже если упражнение теперь меряют временем. */
export const madeBy = (x: Made, e?: Ex) => (x.dist ? 'dist' : x.sec ? 'time' : e && trackOf(e) !== 'reps' && !x.reps ? trackOf(e) : 'reps');

/** Подход целиком. */
export function setText(x: Made, e: Ex | undefined, s: Settings): string {
  if (e?.catalogId === KEGEL_CATALOG_ID) return `Сжатий: ${x.reps}`;
  const by = madeBy(x, e), load = e ? loadOf(e) : 'weight', kg = massText(Math.abs(x.weight), s);
  if (by === 'dist') return x.sec ? `${distText(x.dist ?? 0, s)} за ${lasts(x.sec)}` : distText(x.dist ?? 0, s);
  if (by === 'time') return lasts(x.sec ?? 0) + (x.weight ? (load === 'body' ? ` + ${kg}` : ` × ${kg}`) : '');
  if (load === 'assist') return `${x.reps} повт, ${x.weight ? `помощь ${kg}` : 'без помощи'}`;
  if (load === 'body') return `${x.reps} повт, свой вес${x.weight ? ` + ${kg}` : ''}`;
  return x.weight ? `${x.reps} повт × ${kg}` : `${x.reps} повт`;
}
/** Коротко, для плиток и списков: «8 × 62,5», «12», «45 с». */
export function setShort(x: Made, e: Ex | undefined, s: Settings): string {
  const by = madeBy(x, e), load = e ? loadOf(e) : 'weight', kg = kilos(Math.abs(x.weight), s);
  if (by === 'dist') return distText(x.dist ?? 0, s);
  if (by === 'time') return lasts(x.sec ?? 0) + (x.weight ? ` × ${kg}` : '');
  if (!x.weight) return String(x.reps);
  return load === 'assist' ? `${x.reps} (−${kg})` : load === 'body' ? `${x.reps} (+${kg})` : `${x.reps} × ${kg}`;
}
/** Все подходы дня одной строкой: «92,5 кг × 8, 9, 9», «свой вес × 7, 8, 8», «45 с, 45 с». */
export function lineOf(list: Made[], e: Ex | undefined, s: Settings): string {
  if (!list.length) return '';
  const same = list.every((x) => madeBy(x, e) === 'reps' && x.weight === list[0].weight), load = e ? loadOf(e) : 'weight', w = list[0].weight;
  if (!same) return list.map((x) => (madeBy(x, e) === 'dist' ? setText(x, e, s) : setShort(x, e, s))).join(', ');
  const reps = list.map((x) => x.reps).join(', ');
  if (load === 'assist') return `${w ? `помощь ${massText(w, s)}` : 'без помощи'} × ${reps}`;
  if (load === 'body') return `свой вес${w ? ` + ${massText(w, s)}` : ''} × ${reps}`;
  return w ? `${massText(w, s)} × ${reps}` : `${reps} повт`;
}
