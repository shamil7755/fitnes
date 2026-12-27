// Таймер отдыха и секундомер: идут, пока открыто приложение, на любом экране. Это два разных счёта: отдых после подхода
// не сбрасывает секундомер. Перезапуск их не стирает — время хранится рядом с настройками.
import { useSyncExternalStore } from 'react';
import type { Exercise } from './db';
import { getSettings } from './settings';
import { restKind } from './kind';
import { pauseTrack, signal, startTrack, stopTrack, trackPlays } from '../sound';
import { toast } from '../toast';
import { tipFor } from './tips';

/** Счёт: elapsed — накоплено до последнего запуска, мс. */
export interface Count { running: boolean; elapsed: number; startedAt: number }
export interface Rest extends Count {
  /** Длительность отдыха, мс. */
  total: number;
  soonFired: boolean;
}
export type Mode = 'timer' | 'watch';
interface State {
  /** Что показывает большой таймер. */
  mode: Mode;
  rest: Rest;
  watch: Count;
}

const KEY = 'fitnes.timer', ZERO: Count = { running: false, elapsed: 0, startedAt: 0 };
const nowMs = (c: Count) => (c.running ? c.elapsed + Date.now() - c.startedAt : c.elapsed);
export const passed = nowMs;
export const remaining = (r: Rest) => r.total - nowMs(r);

function load(): State {
  const s: State = { mode: 'timer', rest: { ...ZERO, total: 90000, soonFired: false }, watch: ZERO };
  try {
    const old = JSON.parse(localStorage.getItem(KEY) ?? 'null') as State | null;
    if (!old?.rest?.total) return s;
    // Отдых закончился, пока приложение было закрыто: сигналить уже не о чем.
    const rest = old.rest.running && remaining(old.rest) <= 0 ? { ...old.rest, running: false, elapsed: 0, soonFired: false } : old.rest;
    return { mode: old.mode === 'watch' ? 'watch' : 'timer', rest, watch: old.watch ?? ZERO };
  } catch { return s; }
}
let st = load(), lastTip = 0;
const ls = new Set<() => void>(), sub = (l: () => void) => (ls.add(l), () => ls.delete(l));
function set(p: Partial<State>, keep = true) {
  st = { ...st, ...p };
  if (keep) try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* хранилище недоступно */ }
  ls.forEach((l) => l());
}
const rest = (p: Partial<Rest>, keep = true) => set({ rest: { ...st.rest, ...p } }, keep);

export const useRest = () => useSyncExternalStore(sub, () => st.rest);
export const useWatch = () => useSyncExternalStore(sub, () => st.watch);
export const useMode = () => useSyncExternalStore(sub, () => st.mode);

/** Дорожка с сигналами идёт вровень с таймером отдыха — благодаря ей сигнал слышно и при выключенном экране. */
function syncTrack() {
  const r = st.rest;
  if (r.running) startTrack(remaining(r), r.soonFired ? 0 : getSettings().soonSeconds * 1000, { pause: () => timer.pause('timer'), play: () => timer.start('timer') });
  else if (r.elapsed > 0 && r.elapsed < r.total) pauseTrack();
  else stopTrack();
}
// После перезапуска звук включится с первым касанием: без него телефон не даёт.
if (st.rest.running) window.addEventListener('click', () => syncTrack(), { capture: true, once: true });

const HINT = 'fitnes.lockSoundHint';
/** Один раз предупредить, что ради сигнала музыка других приложений останавливается. */
function musicHint() {
  const s = getSettings();
  if (!s.lockSound || !s.sound || localStorage.getItem(HINT)) return;
  localStorage.setItem(HINT, '1');
  setTimeout(() => toast('Сигнал отдыха слышно и при выключенном экране', 'Музыка из других приложений при этом останавливается. Изменить: Ещё → Звуки и уведомления.', 'info', 7000, false), 4000);
}

/** Сколько отдыхать после этого упражнения, с; 0 — таймер не запускаем. */
export function restFor(e: Exercise): number {
  if (e.rest !== undefined) return e.rest;
  const s = getSettings(), k = restKind(e);
  return k === 'heavy' ? s.restHeavy : k === 'light' ? s.restLight : k === 'short' ? 30 : 0;
}

export const timer = {
  /** Идёт ли отдых. */
  resting: () => st.rest.running,
  /** Настройки звука поменялись посреди отдыха. */
  sync: syncTrack,
  start(m: Mode) {
    if (m === 'watch') { if (!st.watch.running) set({ watch: { ...st.watch, running: true, startedAt: Date.now() } }); return; }
    const r = st.rest;
    if (r.running) return;
    const elapsed = r.elapsed >= r.total ? 0 : r.elapsed;
    rest({ running: true, startedAt: Date.now(), elapsed, soonFired: r.total - elapsed <= getSettings().soonSeconds * 1000 });
    syncTrack();
  },
  pause(m: Mode) {
    if (m === 'watch') { if (st.watch.running) set({ watch: { running: false, elapsed: nowMs(st.watch), startedAt: 0 } }); return; }
    if (st.rest.running) { rest({ running: false, elapsed: nowMs(st.rest) }); syncTrack(); }
  },
  reset(m: Mode) {
    if (m === 'watch') return set({ watch: ZERO });
    rest({ running: false, elapsed: 0, soonFired: false });
    syncTrack();
  },
  /** Показать отдых или секундомер: сам счёт от этого не меняется. */
  show(mode: Mode) { set({ mode }); },
  /** Другая длительность: идущий отдых продолжается с тем, что уже прошло. */
  setRest(sec: number) {
    const total = Math.max(5, sec) * 1000;
    rest(st.rest.running && nowMs(st.rest) < total ? { total, soonFired: false } : { total, running: false, elapsed: 0, soonFired: false });
    syncTrack();
  },
  /** Запуск отдыха после подхода. sec = 0 — отдых этому упражнению не нужен. Совет (если включён) — только про его мышцы. */
  rest(sec: number, groups: string[] = []) {
    if (sec <= 0) return;
    const s = getSettings();
    set({ mode: 'timer', rest: { total: sec * 1000, elapsed: 0, running: true, startedAt: Date.now(), soonFired: sec <= s.soonSeconds } });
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
  if (!st.rest.running && !st.watch.running) return;
  // Новый объект — иначе React считает, что ничего не изменилось, и цифры замирают.
  set({ rest: st.rest.running ? { ...st.rest } : st.rest, watch: st.watch.running ? { ...st.watch } : st.watch }, false);
  if (!st.rest.running) return;
  const left = remaining(st.rest), soon = getSettings().soonSeconds * 1000;
  if (!st.rest.soonFired && soon > 0 && left <= soon && left > 0) {
    rest({ soonFired: true });
    signal('restSoon', trackPlays());
    toast(`Через ${Math.ceil(left / 1000)} сек — подход`, 'Подходите к снаряду и настраивайтесь.', 'info', 4000, getSettings().pushRest);
  }
  if (left <= 0) {
    rest({ running: false, elapsed: st.rest.total });
    signal('restEnd', trackPlays());
    toast('Отдых закончился', 'Начинайте следующий подход.', 'win', 5000, getSettings().pushRest);
  }
}, 200);
