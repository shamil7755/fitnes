// Рекорды: вес, повторения с тем же весом, сила (вес на один раз) и сумма за тренировку; у планки — время, у бега — расстояние
// и темп, у гравитрона — чем меньше помощь, тем лучше. Разминочные подходы не считаются.
import type { Exercise, WorkSet } from './db';
import { forTime, loadOf } from './kind';
import { distText, lasts, liftedText, madeBy, massText, repsText, setText } from './say';
import type { Settings } from './settings';

/** Меньше этого — не прибавка, а пересчёт из фунтов в килограммы. */
const EPS = 0.1;
/** Сила: какой вес человек поднял бы один раз (формула Эпли). После 12 повторений она завышает — не считаем. */
export const power = (reps: number, kg: number) => (reps < 1 || reps > 12 || kg <= 0 ? 0 : reps === 1 ? kg : kg * (1 + reps / 30));
const powerOf = (x: WorkSet) => power(x.reps, x.weight);

export interface Feat { kind: 'weight' | 'reps' | 'power' | 'time' | 'dist' | 'pace'; text: string }
/** Новый подход — рекорд? prev — остальные подходы этого упражнения. Первая тренировка рекордов не ставит: сравнивать не с чем. */
export function judge(prev: WorkSet[], x: WorkSet, e: Exercise, s: Settings): Feat | null {
  const old = prev.filter((p) => !p.warm && p.id !== x.id && madeBy(p, e) === madeBy(x, e));
  if (x.warm || !old.some((p) => p.date < x.date)) return null;
  const by = madeBy(x, e);
  if (by === 'time') {
    const times = old.filter((p) => p.sec && p.weight >= x.weight - EPS).map((p) => p.sec!), fast = forTime(e), best = times.length ? (fast ? Math.min(...times) : Math.max(...times)) : 0;
    return best && (fast ? x.sec! < best : x.sec! > best) ? { kind: 'time', text: `${lasts(x.sec!)}, раньше ${lasts(best)}` } : null;
  }
  if (by === 'dist') {
    const far = Math.max(0, ...old.map((p) => p.dist ?? 0));
    if (x.dist! > far * 1.001 && far) return { kind: 'dist', text: `${distText(x.dist!, s)}, раньше ${distText(far, s)}` };
    const same = old.filter((p) => p.sec && p.dist! >= x.dist! * 0.99).sort((a, b) => a.sec! / a.dist! - b.sec! / b.dist!)[0];
    return same && x.sec && x.sec / x.dist! < (same.sec! / same.dist!) * 0.998 ? { kind: 'pace', text: `${setText(x, e, s)}, раньше ${setText(same, e, s)}` } : null;
  }
  if (loadOf(e) === 'assist') {
    const least = Math.min(...old.map((p) => p.weight));
    if (x.weight < least - EPS) return { kind: 'weight', text: `${x.weight ? `помощь ${massText(x.weight, s)}` : 'без помощи'}, раньше ${massText(least, s)}` };
    const reps = Math.max(0, ...old.filter((p) => p.weight <= x.weight + EPS).map((p) => p.reps));
    return x.weight <= least + 10 && reps && x.reps > reps ? { kind: 'reps', text: `${repsText(x.reps)}${x.weight ? ` с помощью ${massText(x.weight, s)}` : ' без помощи'}, раньше ${reps}` } : null;
  }
  const top = Math.max(0, ...old.map((p) => p.weight));
  if (x.weight > top + EPS && (top > 0 || loadOf(e) === 'body')) return { kind: 'weight', text: `${top ? massText(x.weight, s) : `+${massText(x.weight, s)}`}, раньше ${top ? massText(top, s) : 'без веса'}` };
  // Повторения сравниваем с тем же весом и тяжелее; лёгкие разминочные веса рекордами не считаем.
  const near = old.filter((p) => Math.abs(p.weight - x.weight) <= EPS), reps = Math.max(0, ...old.filter((p) => p.weight >= x.weight - EPS).map((p) => p.reps));
  if (near.length && x.reps > reps && (loadOf(e) === 'body' || x.weight >= top * 0.7)) return { kind: 'reps', text: `${repsText(x.reps)}${x.weight ? ` с ${massText(x.weight, s)}` : ''}, раньше ${reps}` };
  const strong = Math.max(0, ...old.map(powerOf)), now = powerOf(x);
  return loadOf(e) === 'weight' && strong && now > strong + 0.25 && liftedText(now, s) !== liftedText(strong, s) ? { kind: 'power', text: `на один раз вышло бы ≈ ${liftedText(now, s)}, раньше ≈ ${liftedText(strong, s)}` } : null;
}

export interface Bests {
  /** Самый большой вес (у гравитрона — самая маленькая помощь). */
  weight?: WorkSet;
  reps?: WorkSet;
  power?: { x: WorkSet; kg: number };
  /** Сумма за тренировку, кг. */
  day?: { date: string; kg: number };
  time?: WorkSet;
  dist?: WorkSet;
  pace?: WorkSet;
}
const best = <T,>(list: T[], of: (x: T) => number): T | undefined => list.reduce<T | undefined>((a, x) => (a === undefined || of(x) > of(a) ? x : a), undefined);
/** Лучшее за всё время. Из равных — первый: рекорд тот, кто был раньше. */
export function bestsOf(sets: WorkSet[], e: Exercise): Bests {
  const list = sets.filter((x) => !x.warm).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt), of = (k: string) => list.filter((x) => madeBy(x, e) === k), reps = of('reps'), load = loadOf(e), out: Bests = {};
  const time = of('time'), dist = of('dist');
  if (time.length) out.time = best(time, (x) => (forTime(e) ? -(x.sec || Infinity) : (x.sec ?? 0)));
  if (dist.length) { out.dist = best(dist, (x) => x.dist ?? 0); out.pace = best(dist.filter((x) => x.sec && x.dist), (x) => x.dist! / x.sec!); }
  if (!reps.length) return out;
  if (load === 'assist') out.weight = best(reps, (x) => -x.weight * 1000 + x.reps);
  else if (reps.some((x) => x.weight > 0)) out.weight = best(reps, (x) => x.weight * 1000 + x.reps);
  if (load !== 'weight' || !out.weight) out.reps = best(reps, (x) => x.reps * 1000 + (load === 'assist' ? -x.weight : x.weight));
  if (load === 'weight') {
    const p = best(reps, powerOf);
    if (p && powerOf(p)) out.power = { x: p, kg: powerOf(p) };
    const days = new Map<string, number>();
    for (const x of reps) days.set(x.date, (days.get(x.date) ?? 0) + x.reps * x.weight);
    const d = best([...days], ([, kg]) => kg);
    if (d && d[1]) out.day = { date: d[0], kg: d[1] };
  }
  return out;
}
