// «Что пора тренировать»: сколько дней отдыхает каждая крупная мышца. Мелкие (шея, предплечья, трапеция, поясница, внутренняя
// сторона бедра) работают вместе с крупными, и напоминать о них отдельно незачем.
import type { Book } from './book';
import { parseIso, today } from './dates';
import { GROUP_MUSCLES, sharesOf, type Levels } from '../body/works';

export const DUE_GROUPS = ['chest', 'lats', 'shoulders', 'biceps', 'triceps', 'quads', 'hams', 'glutes', 'calves', 'abs'];
export interface Due { group: string; /** Полных дней с последней нагрузки; нет — ни разу. */ days?: number }

export const daysAgo = (date: string) => Math.round((parseIso(today()).getTime() - parseIso(date).getTime()) / 864e5);

/** Дольше отдыхает — раньше в списке; мышцы, которых ещё не тренировали, — первыми. */
export function dueOf({ sets, byId }: Book): Due[] {
  const load = new Map<string, number>(), last = new Map<string, string>();
  for (const x of sets) {
    const e = byId.get(x.exerciseId);
    if (!e || x.warm) continue;
    for (const [g, v] of Object.entries(sharesOf(e))) {
      const key = `${x.date}|${g}`, n = (load.get(key) ?? 0) + v;
      load.set(key, n);
      // Один случайный подход или лёгкая помощь — ещё не тренировка мышцы.
      if (n >= 1.5) last.set(g, x.date);
    }
  }
  return DUE_GROUPS.map((group) => { const d = last.get(group); return { group, days: d === undefined ? undefined : daysAgo(d) }; }).sort((a, b) => (b.days ?? 1e6) - (a.days ?? 1e6));
}
/** Два дня мышца восстанавливается, а через неделю без нагрузки светится ярче всех. */
export const ready = ({ days }: Due) => (days === undefined ? 1 : Math.min(1, Math.max(0, (days - 2) / 5)));
export function dueLevels(list: Due[]): Levels {
  const out: Levels = {};
  for (const d of list) { const v = ready(d); if (v) for (const m of GROUP_MUSCLES[d.group]) out[m] = v; }
  return out;
}
