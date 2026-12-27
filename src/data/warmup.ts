// Разминка под день: минута ходьбы на месте, чтобы согреться, и пять плавных движений для тех суставов, которые сегодня нагрузят
// больше всего. Движения отобраны вручную по описаниям и картинкам: без прыжков, рывков и долгой растяжки — перед силовой она ни к чему.
import { sharesOf } from '../body/works';
import type { Exercise } from './db';
import { loadOf, trackOf } from './kind';

/** id — номер упражнения в каталоге, text — сколько делать. */
export interface Warm { id: number; text: string }

/** В том порядке, в каком их делают: согреться, на полу, стоя, в шаге. */
const MOVES: Warm[] = [
  { id: 1386, text: '1 минута' }, // ходьба или бег на месте
  { id: 90005, text: '8 раз' }, // кошка-корова
  { id: 100608, text: '8 раз в каждую сторону' }, // «нитка в иголку»
  { id: 100605, text: '10 раз' }, // подъём рук T лёжа
  { id: 100610, text: '10 раз' }, // наклон таза лёжа
  { id: 100651, text: 'по 8 раз' }, // повороты и кивки головой
  { id: 663, text: '10 раз вперёд и 10 раз назад' }, // круги плечами
  { id: 100195, text: '10 раз назад и 10 раз вперёд' }, // большие круги руками
  { id: 873, text: '10 кругов в каждую сторону' }, // круги запястьями
  { id: 100644, text: '8 раз в каждую сторону' }, // боковые наклоны
  { id: 770, text: '8 кругов каждой ногой' }, // вращения бедром
  { id: 100233, text: '10 раз каждой ногой' }, // колено к стене
  { id: 20, text: '10 кругов каждой ногой' }, // круги стопами
  { id: 293, text: '10 раз каждой ногой' }, // махи вперёд
  { id: 673, text: '10 раз каждой ногой' }, // махи в сторону
  { id: 100631, text: '20 шагов' }, // ходьба на пятках
  { id: 100200, text: '8 раз каждой ногой' }, // колено к груди
  { id: 100203, text: '8 раз каждой ногой' }, // выпад с поворотом
];
/** Какие мышцы сегодня работают и насколько это важно для разминки. */
type By = Record<string, number>;
const PUSH: By = { chest: 1, shoulders: 1, triceps: 0.5 }, PULL: By = { lats: 1, traps: 1, biceps: 0.5, forearm: 0.5 };
/** Что греть: ids — движения, важные первыми. У жимов и тяг одни и те же плечи, поэтому верх тела — одна строка, а движения для него свои. */
const TOP = { by: { ...PUSH, ...PULL }, push: [663, 100195, 90005, 100605, 873], pull: [663, 100195, 90005, 100644, 100608] };
const AREAS: { by: By; ids: number[] }[] = [
  { by: { quads: 1, glutes: 0.5, adductors: 0.5 }, ids: [770, 100233, 293, 100203, 673] }, // приседания, выпады: таз и голеностоп
  { by: { hams: 1, lowerback: 0.5, glutes: 0.5 }, ids: [90005, 293, 770, 100200, 100610] }, // наклоны: таз и поясница
  { by: { calves: 0.5 }, ids: [100233, 20, 100631] },
  { by: { abs: 0.3 }, ids: [90005, 100644, 100610] },
  { by: { neck: 1 }, ids: [100651, 663] },
];
const COUNT = 5, SPARE = [90005, 663, 770, 100195, 293];

/** Движения разминки. Пусто — она не нужна: день и так из растяжки, йоги или упражнений Кегеля. */
export function warmFor(list: { ex: Exercise; sets: number }[]): Warm[] {
  const work = list.filter(({ ex }) => !['stretch', 'mobility', 'yoga', 'pelvic'].includes(ex.groups[0]));
  if (!work.length) return [];
  const load = (by: By) => Math.sqrt(work.reduce((sum, { ex, sets }) => { const w = sharesOf(ex); return sum + sets * Math.max(0, ...Object.entries(by).map(([g, k]) => (w[g] ?? 0) * k)); }, 0));
  const areas = [{ by: TOP.by, ids: load(PUSH) >= load(PULL) ? TOP.push : TOP.pull }, ...AREAS].map(({ by, ids }) => ({ load: load(by), ids, taken: 0 })).filter((a) => a.load);
  // Движения делятся между частями тела по нагрузке, но не напрямую: иначе к двум жимам и приседаниям вышло бы четыре движения для плеч и одно для ног.
  const got = new Set<number>(), free = (ids: number[]) => ids.find((x) => !got.has(x));
  while (got.size < COUNT) {
    const best = areas.filter((a) => free(a.ids)).reduce<(typeof areas)[0] | null>((m, a) => (m && m.load / (2 * m.taken + 1) >= a.load / (2 * a.taken + 1) ? m : a), null);
    if (best) best.taken++;
    got.add(free(best?.ids ?? SPARE)!);
  }
  return MOVES.filter(({ id }, i) => !i || got.has(id));
}
/** Есть упражнение с весом: перед первым тяжёлым нужны лёгкие подходы. */
export const hasWeight = (list: Exercise[]) => list.some((e) => trackOf(e) === 'reps' && loadOf(e) === 'weight');
