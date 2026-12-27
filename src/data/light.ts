// Лёгкая неделя: те же веса, вдвое меньше подходов. Предлагаем, когда человек занимается без перерыва полтора-два месяца,
// — усталость копится незаметно, а сила после такой недели обычно растёт.
import { useSyncExternalStore } from 'react';
import { addDays, today, weekStart } from './dates';
import type { Trained } from './history';

/** until — последний день лёгкой недели, later — раньше этого дня не предлагать. */
interface Light { until?: string; later?: string }
const KEY = 'fitnes.light', ls = new Set<() => void>();
let st: Light = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Light; } catch { return {}; } })();
function set(p: Light) {
  st = p;
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* хранилище недоступно */ }
  ls.forEach((l) => l());
}
const read = () => st;
export const useLight = () => useSyncExternalStore((l) => (ls.add(l), () => ls.delete(l)), read);
/** Идёт ли сейчас лёгкая неделя. */
export const isLight = () => !!st.until && st.until >= today();
/** Семь дней начиная с сегодняшнего. */
export const startLight = () => set({ until: addDays(today(), 6), later: addDays(today(), 35) });
export const stopLight = () => set({ ...st, until: undefined });
export const lightLater = () => set({ ...st, later: addDays(today(), 7) });

/** Сколько полных недель подряд, до нынешней, человек занимался не меньше двух раз и без лёгкой недели. */
export function weeksInRow(list: Trained[]): number {
  const weeks = new Map<string, { days: number; light: boolean }>();
  for (const t of list) { const w = weekStart(t.date), x = weeks.get(w) ?? { days: 0, light: false }; weeks.set(w, { days: x.days + 1, light: x.light || !!t.light }); }
  let n = 0;
  for (let w = addDays(weekStart(today()), -7); ; w = addDays(w, -7)) { const x = weeks.get(w); if (!x || x.days < 2 || x.light) return n; n++; }
}
/** Пора ли предложить лёгкую неделю. */
export const lightDue = (list: Trained[]) => !isLight() && !(st.later && st.later > today()) && weeksInRow(list) >= 6;
