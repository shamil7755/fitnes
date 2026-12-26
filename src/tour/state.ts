// Обучение: что человек уже видел (хранится рядом с настройками, в резервную копию, как и они, не входит)
// и что показывается сейчас.
import { useSyncExternalStore } from 'react';
import { hasOwnData } from '../data/db';
import { busy, target } from './place';
import { TOURS, type Step, type TourId } from './texts';

/**
 * auto — обучение открывается само: у нового человека или после «Показать обучение заново»;
 * seen — какие обучения уже были, looks — в каких упражнениях техника уже раскрывалась сама.
 */
interface Saved { auto: boolean; seen: TourId[]; looks: string[] }

const KEY = 'fitnes.tour';
/** В скольких первых упражнениях техника раскрывается сама. */
const LOOKS = 3;

function load(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return s && { auto: s.auto === true, seen: s.seen ?? [], looks: s.looks ?? [] };
  } catch {
    return null;
  }
}
let saved = load();
function save(patch: Partial<Saved>) {
  saved = { auto: false, seen: [], looks: [], ...saved, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    /* хранилище недоступно — помним до перезапуска */
  }
}

/** Первый запуск после установки или обновления: само обучение открывается только у того, у кого ещё нет своих записей. */
export async function greet() {
  if (!saved) save({ auto: !(await hasOwnData()) });
}
/** Человек уже знаком с приложением: само ничего не открывается. */
export const known = () => save({ auto: false });

/** Пора ли показать обучение само. */
export const due = (id: TourId) => !!saved?.auto && !saved.seen.includes(id);
const seen = (id: TourId) => { if (due(id)) save({ seen: [...saved!.seen, id] }); };

/** Сколько раз подряд показ не загрузился: после трёх неудач до перезапуска больше не пробуем, чтобы окно не мелькало. */
let fails = 0;
export const lookFailed = () => { fails++; };
/** Раскрыть ли технику этого упражнения саму. */
export const lookDue = (move: string) => !!saved?.auto && fails < 3 && saved.looks.length < LOOKS && !saved.looks.includes(move);
export const looked = (move: string) => { if (lookDue(move)) save({ looks: [...saved!.looks, move] }); };

// ---------- что показывается сейчас ----------
/** from — кнопка, с которой начали: после обучения фокус вернётся к ней. */
export interface Run { id: TourId; steps: Step[]; n: number; from?: HTMLElement }
let run: Run | null = null, n = 0;
const ls = new Set<() => void>();
const set = (r: Run | null) => { run = r; ls.forEach((l) => l()); };
export const useRun = () => useSyncExternalStore((l) => (ls.add(l), () => ls.delete(l)), () => run);

/** Что вырезать на этом шаге; пусто — элемента сейчас нет. */
export function targetOf({ at, or }: Step) {
  const own = at ? target(at) : [];
  return own.length || !or ? own : target(or);
}

/** Начать обучение. Шаги про то, чего сейчас нет на экране, пропускаются. false — показать пока нечего или открыто окно. */
export function startTour(id: TourId, from?: HTMLElement) {
  if (run || busy()) return false;
  const steps = TOURS[id].filter((s) => s.tab || targetOf(s).length > 0);
  if (!steps.length) return false;
  set({ id, steps, n: ++n, from });
  return true;
}
export function endTour() {
  if (run) seen(run.id);
}
export const closeTour = () => set(null);

/** «Показать обучение заново»: всё, как при первом запуске. Записи о тренировках не трогает. */
export function resetTours() {
  fails = 0;
  save({ auto: true, seen: [], looks: [] });
  startTour('welcome');
}
