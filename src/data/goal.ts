// Цель на сегодня: по прошлой тренировке и плану. Сначала прибавляются повторения, а когда верхняя граница взята во всех
// подходах — вес. После перерыва — легче, на лёгкой неделе — вдвое меньше подходов.
import type { Exercise, WorkSet } from './db';
import { bodyShare, forTime, loadOf, trackOf } from './kind';
import type { Plan, Span } from './plan';
import { distText, kilos, lasts, madeBy, massText, repsText, some } from './say';
import { fromMass, toMass, type Settings } from './settings';
import { parseIso } from './dates';

export interface Aim { reps: number; weight: number; sec?: number; dist?: number }
export interface Goal { sets: Aim[]; head: string; text: string }

const and = (list: (string | number)[]) => (list.length < 2 ? String(list[0] ?? '') : `${list.slice(0, -1).join(', ')} и ${list.at(-1)}`);
const inSets = (n: number) => (n === 1 ? 'в подходе' : n === 2 ? 'в обоих подходах' : n === 3 ? 'во всех трёх подходах' : n === 4 ? 'во всех четырёх подходах' : 'во всех подходах');
/** Наименьшая прибавка, кг: у гантелей ряд идёт через 2 кг, на лёгких весах — через 1. */
export function stepOf(e: Exercise, kg: number, s: Settings) {
  const body = loadOf(e) === 'body';
  if (s.mass === 'lb') return fromMass(body || toMass(kg, s) < 25 ? 2.5 : 5, s);
  return body ? 2.5 : kg < 10 ? 1 : /гантел/i.test(e.equipment + e.name) ? 2 : 2.5;
}
const near = (kg: number, step: number, s: Settings) => { const u = toMass(step, s); return fromMass(Math.max(u, Math.round(toMass(kg, s) / u) * u), s); };
/** Рабочие подходы, не больше чем в плане (count): без разминочных, даже если их не отметили, — они заметно легче. */
export function working(list: WorkSet[], e: Exercise, count = Infinity) {
  const real = list.filter((x) => !x.warm), top = Math.max(0, ...real.map((x) => x.weight));
  if (real.length <= count && count < Infinity) return real;
  const heavy = loadOf(e) === 'weight' && top ? real.filter((x) => x.weight >= top * 0.8) : real;
  if (heavy.length <= count) return heavy;
  const sign = loadOf(e) === 'assist' ? 1 : -1, keep = new Set([...heavy].sort((a, b) => sign * (a.weight - b.weight)).slice(0, count));
  return heavy.filter((x) => keep.has(x));
}
/** Границы повторений, если в плане их нет: привычный диапазон, в котором человек и так работает. */
function usualSpan(reps: number[]): Span {
  const lo = Math.min(...reps), hi = Math.max(...reps);
  return [[3, 5], [5, 8], [6, 10], [8, 12], [10, 15], [15, 20], [20, 30]].map(([a, b]) => ({ lo: a, hi: b })).find((x) => lo >= x.lo && hi <= x.hi) ?? { lo, hi: Math.max(hi, lo + 3) };
}
const daysAgo = (date: string, today: string) => Math.round((parseIso(today).getTime() - parseIso(date).getTime()) / 864e5);

/**
 * last — подходы прошлой тренировки по порядку, date — её дата; их может не быть. plan — разобранный план дня. often — сколько
 * подходов человек делает обычно: если прошлая тренировка пришлась на лёгкую неделю, её половина — не образец.
 */
export function goalOf(e: Exercise, last: WorkSet[], date: string, today: string, plan: Plan | undefined, s: Settings, light = false, often?: number): Goal | null {
  const track = trackOf(e), load = loadOf(e), done = working(last, e, plan?.known ? plan.sets : undefined), easy = light ? ' Лёгкая неделя: подходов вдвое меньше, до отказа не доводите.' : '';
  const half = (n: number) => (light ? Math.max(1, Math.ceil(n / 2)) : n);
  if (!done.length) {
    if (!plan || track === 'dist' || !(plan.reps || (track === 'time' && plan.sec))) return null; // план в секундах, а считают повторения — цели нет
    if (track === 'time' && forTime(e)) return null;
    if (track === 'time') return { sets: Array(half(plan.sets)).fill({ reps: 0, weight: 0, sec: plan.sec?.lo ?? 30 }), head: `Первый раз: держите ${lasts(plan.sec?.lo ?? 30)}.`, text: 'Закончите чуть раньше, чем поедет техника, — дальше будем прибавлять.' };
    const r = plan.reps!, span = r.lo === r.hi ? repsText(r.lo) : `${r.lo}–${repsText(r.hi)}`;
    return { sets: Array(half(plan.sets)).fill({ reps: r.lo, weight: 0 }), head: load === 'body' ? `Первый раз: ${span}.` : 'Первый раз: подберите вес.', text: load === 'body' ? 'Делайте чисто и оставьте 1–2 повторения в запасе. Не выходит — возьмите вариант полегче.' : `Нужен такой, с которым выйдет ${span} и останется ещё 2 в запасе.` };
  }
  const by = madeBy(done[0], e), n = half(plan?.known ? plan.sets : (often ?? done.length)), at = (i: number) => done[Math.min(i, done.length - 1)], fill = <T,>(f: (x: WorkSet, i: number) => T) => Array.from({ length: n }, (_, i) => f(at(i), i));
  const away = daysAgo(date, today);
  if (by === 'dist') {
    const far = Math.max(...done.map((x) => x.dist ?? 0));
    if (light) return { sets: [{ reps: 0, weight: 0, dist: far }], head: `Лёгкая неделя: ${distText(far, s)} в спокойном темпе.`, text: 'Без рекордов: усталость должна уйти.' };
    const x = done.reduce((a, b) => ((b.dist ?? 0) > (a.dist ?? 0) ? b : a)), want = plan?.dist && plan.dist > (x.dist ?? 0) * 1.02 ? plan.dist : undefined;
    return { sets: [{ reps: 0, weight: 0, dist: want ?? x.dist, sec: want ? undefined : x.sec }], head: want ? `Цель на сегодня: ${distText(want, s)}.` : x.sec ? `Цель: ${distText(x.dist!, s)} быстрее, чем за ${lasts(x.sec)}.` : `Цель: больше, чем ${distText(x.dist!, s)}.`, text: 'Прибавляйте понемногу: до 10 % в неделю.' };
  }
  if (by === 'time' && forTime(e)) {
    const best = Math.min(...done.map((x) => x.sec || Infinity));
    return { sets: fill((x) => ({ reps: 0, weight: x.weight, sec: x.sec })), head: light ? 'Лёгкая неделя: без рекордов.' : `Цель: быстрее, чем за ${lasts(best)}.`, text: light ? 'Сделайте в спокойном темпе.' : 'Начните ровно, ускоряйтесь к концу.' };
  }
  if (by === 'time') {
    const top = plan?.sec?.hi ?? Infinity, low = Math.min(...done.map((x) => x.sec ?? 0)), step = low >= 120 ? 15 : low >= 60 ? 10 : 5;
    const sets = fill((x) => ({ reps: 0, weight: x.weight, sec: away >= 21 ? Math.max(10, Math.round((x.sec! * 0.8) / 5) * 5) : !light && x.sec === low && x.sec! < top ? Math.min(top, x.sec! + step) : x.sec! }));
    return { sets, head: `Цель на сегодня: ${and(sets.map((x) => lasts(x.sec!)))}.`, text: (away >= 21 ? 'После перерыва — чуть легче.' : light ? 'Время прежнее.' : low >= top ? 'Верхняя граница взята: усложните вариант или добавьте подход.' : 'Самые короткие подходы — чуть дольше, чем в прошлый раз.') + easy };
  }
  const reps = done.map((x) => x.reps), top = Math.max(...done.map((x) => x.weight)), share = bodyShare(e);
  const span = plan?.reps ?? usualSpan(reps), lo = span.lo;
  if (!plan?.reps && load === 'body' && !top) span.hi = Math.max(span.hi, 12); // вес к подтягиваниям — не раньше двенадцати
  const want = (i: number) => plan?.each?.[Math.min(i, plan.each.length - 1)] ?? span.hi;
  const step = load === 'assist' ? (s.mass === 'lb' ? fromMass(10, s) : 5) : stepOf(e, top, s), lighter = (kg: number) => Math.max(step, Math.min(near(kg * 0.9, step, s), kg - step)), heavier = (kg: number) => (load === 'assist' ? Math.max(0, kg - step) : kg + step);
  const kg = (list: Aim[]) => { const w = [...new Set(list.map((x) => x.weight))], t = w.length > 1 ? `${and(w.slice(0, -1).map((x) => kilos(x, s)).concat(massText(w.at(-1)!, s)))}` : massText(w[0], s); return load === 'assist' ? `помощь ${t}` : load === 'body' ? `свой вес + ${t}` : t; };
  const say = (list: Aim[], text: string): Goal => ({ sets: list, head: list.some((x) => x.weight) ? `Сегодня ${kg(list)}, цель ${and(list.map((x) => x.reps))}.` : `Цель на сегодня: ${and(list.map((x, i) => (i === list.length - 1 ? repsText(x.reps) : x.reps)))}.`, text: text + easy });
  if (away >= 21) {
    const weeks = some(Math.round(away / 7), 'неделя', 'недели', 'недель'), w = (x: WorkSet) => (x.weight && load === 'weight' ? lighter(x.weight) : load === 'assist' ? x.weight + step : x.weight);
    return say(fill((x) => ({ weight: w(x), reps: Math.max(1, x.weight ? Math.min(x.reps, Math.max(lo, 1)) : Math.round(x.reps * 0.8)) })), `Перерыв ${weeks}: начните легче, через пару тренировок вернётесь к прежнему.`);
  }
  if (light) return say(fill((x) => ({ weight: x.weight, reps: x.reps })), top ? 'Вес прежний.' : 'Повторения прежние.');
  const all = done.length >= Math.min(n, 2) && reps.every((r, i) => r >= want(i));
  if (all && (load === 'assist' || top > 0 || share === 1)) {
    const less = load === 'assist', sets = fill((x, i) => ({ weight: heavier(x.weight), reps: plan?.each ? want(i) : lo }));
    if (less && !top) return say(fill((x) => ({ weight: 0, reps: x.reps })), 'Помощь больше не нужна — переходите к обычному варианту.');
    return say(sets, `В прошлый раз вышло ${plan?.each ? 'всё по плану' : span.hi} ${inSets(done.length)} — пора ${less ? 'убавить помощь на' : 'прибавить'} ${massText(step, s)}.`);
  }
  if (load === 'weight' && top > step + 0.01 && Math.max(...reps) < lo - 1) return say(fill((x) => ({ weight: lighter(x.weight), reps: lo })), `В прошлый раз не вышло и ${repsText(lo)}: возьмите легче и сделайте чисто.`);
  const low = Math.min(...reps), open = load !== 'assist' && !top && share !== 1; // вес не записан: резинка или своё тело
  const sets = fill((x, i) => ({ weight: x.weight, reps: x.reps === low && (open || x.reps < want(i)) ? x.reps + 1 : x.reps }));
  return say(sets, open ? 'Самым слабым подходам — ещё по одному повторению.' : `Когда выйдет ${plan?.each ? 'всё по плану' : span.hi} ${inSets(n)}, ${load === 'assist' ? 'убавьте помощь на' : 'прибавьте'} ${massText(step, s)}.`);
}
