// Единый таймер отдыха и секундомер: идёт, пока открыто приложение, на любом экране.
import { useSyncExternalStore } from 'react';
import { getSettings } from './settings';
import { pauseTrack, signal, startTrack, stopTrack, trackPlays } from '../sound';
import { toast } from '../toast';
import { tipFor } from './tips';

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

/** Дорожка с сигналами идёт вровень с таймером отдыха — благодаря ей сигнал слышно и при выключенном экране. */
function syncTrack() {
  if (st.mode === 'timer' && st.running) startTrack(remaining(), st.soonFired ? 0 : getSettings().soonSeconds * 1000, { pause: timer.pause, play: timer.start });
  else if (st.mode === 'timer' && st.elapsed > 0 && st.elapsed < st.total) pauseTrack();
  else stopTrack();
}

const HINT = 'fitnes.lockSoundHint';
/** Один раз предупредить, что ради сигнала музыка других приложений останавливается. */
function musicHint() {
  const s = getSettings();
  if (!s.lockSound || !s.sound || localStorage.getItem(HINT)) return;
  localStorage.setItem(HINT, '1');
  setTimeout(() => toast('Сигнал отдыха слышно и при выключенном экране', 'Музыка из других приложений при этом останавливается. Изменить: Ещё → Звуки и уведомления.', 'info', 7000, false), 4000);
}

export const timer = {
  running: () => st.running,
  /** Настройки звука поменялись посреди отдыха. */
  sync: syncTrack,
  start() {
    if (st.running) return;
    if (st.mode === 'timer' && st.elapsed >= st.total) st.elapsed = 0;
    set({ running: true, startedAt: Date.now(), soonFired: st.mode === 'timer' && st.total - st.elapsed <= getSettings().soonSeconds * 1000 });
    syncTrack();
  },
  pause() { if (st.running) { set({ running: false, elapsed: nowMs() }); syncTrack(); } },
  reset() { set({ running: false, elapsed: 0, soonFired: false }); syncTrack(); },
  mode(m: TimerState['mode']) { set({ mode: m, running: false, elapsed: 0, soonFired: false }); syncTrack(); },
  setRest(sec: number) { set({ total: sec * 1000, elapsed: 0, running: false, soonFired: false }); syncTrack(); },
  /** Запуск отдыха после подхода. groups — мышцы упражнения: совет (если включён) только про них. */
  rest(groups: string[] = []) {
    const s = getSettings();
    set({ mode: 'timer', total: s.restSeconds * 1000, elapsed: 0, running: true, startedAt: Date.now(), soonFired: s.restSeconds <= s.soonSeconds });
    syncTrack();
    musicHint();
    const t = s.restTips && Date.now() - lastTip > 180000 ? tipFor(groups) : null;
    if (t) {
      lastTip = Date.now();
      // Совет — через пару секунд, чтобы не наложиться на «рекорд» или «начало тренировки».
      setTimeout(() => toast(t.title, t.text, 'tip', 9000, getSettings().pushTips), 4000);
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
    signal('restSoon', trackPlays());
    toast(`Через ${Math.ceil(left / 1000)} сек — подход`, 'Подходите к снаряду и настраивайтесь.', 'info', 4000, getSettings().pushRest);
  }
  if (left <= 0) {
    set({ running: false, elapsed: st.total });
    signal('restEnd', trackPlays());
    toast('Отдых закончился', 'Начинайте следующий подход.', 'win', 5000, getSettings().pushRest);
  }
}, 200);
