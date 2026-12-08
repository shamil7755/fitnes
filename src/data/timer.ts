// Единый таймер отдыха и секундомер: идёт, пока открыто приложение, на любом экране.
import { useSyncExternalStore } from 'react';
import { getSettings } from './settings';
import { signal } from '../sound';
import { toast } from '../toast';
import { nextTip } from './tips';

export interface TimerState {
  mode: 'watch' | 'timer';
  running: boolean;
  /** Накоплено до последнего запуска, мс. */
  elapsed: number;
  startedAt: number;
  /** Длительность отдыха, мс. */
  total: number;
  soonFired: boolean;
}

let st: TimerState = { mode: 'timer', running: false, elapsed: 0, startedAt: 0, total: getSettings().restSeconds * 1000, soonFired: false };
const ls = new Set<() => void>();
let lastTip = 0;
const set = (p: Partial<TimerState>) => { st = { ...st, ...p }; ls.forEach((l) => l()); };

export const nowMs = (s = st) => (s.running ? s.elapsed + Date.now() - s.startedAt : s.elapsed);
export const remaining = (s = st) => s.total - nowMs(s);

export function useTimer() {
  return useSyncExternalStore((l) => (ls.add(l), () => ls.delete(l)), () => st);
}

export const timer = {
  start() {
    if (st.running) return;
    if (st.mode === 'timer' && st.elapsed >= st.total) st.elapsed = 0;
    set({ running: true, startedAt: Date.now(), soonFired: st.mode === 'timer' && st.total - st.elapsed <= getSettings().soonSeconds * 1000 });
  },
  pause() { if (st.running) set({ running: false, elapsed: nowMs() }); },
  reset() { set({ running: false, elapsed: 0, soonFired: false }); },
  mode(m: TimerState['mode']) { set({ mode: m, running: false, elapsed: 0, soonFired: false }); },
  setRest(sec: number) { set({ total: sec * 1000, elapsed: 0, running: false, soonFired: false }); },
  /** Запуск отдыха после подхода (с советом, если включено). */
  rest() {
    const s = getSettings();
    set({ mode: 'timer', total: s.restSeconds * 1000, elapsed: 0, running: true, startedAt: Date.now(), soonFired: s.restSeconds <= s.soonSeconds });
    if (s.tips && Date.now() - lastTip > 180000) {
      lastTip = Date.now();
      // Совет — через пару секунд, чтобы не наложиться на «рекорд» или «начало тренировки».
      setTimeout(() => {
        const t = nextTip();
        toast(t.title, t.text, 'tip', 9000);
      }, 4000);
    }
  },
};

setInterval(() => {
  if (!st.running) return;
  // Новый объект состояния — иначе React считает, что ничего не изменилось, и цифры замирают.
  set({});
  if (st.mode !== 'timer') return;
  const left = remaining();
  const soon = getSettings().soonSeconds * 1000;
  if (!st.soonFired && soon > 0 && left <= soon && left > 0) {
    set({ soonFired: true });
    signal('restSoon');
    toast(`Через ${Math.ceil(left / 1000)} сек — подход`, 'Подходите к снаряду и настраивайтесь.', 'info', 4000);
  }
  if (left <= 0) {
    set({ running: false, elapsed: st.total });
    signal('restEnd');
    toast('Отдых закончился', 'Начинайте следующий подход.', 'win', 5000);
  }
}, 200);
