import { useSyncExternalStore } from 'react';

export interface Settings {
  mass: 'kg' | 'lb';
  length: 'cm' | 'in';
  distance: 'km' | 'mi';
  sound: boolean;
  vibrate: boolean;
  restSeconds: number;
  /** Дни недели напоминания: 0 — понедельник … 6 — воскресенье. */
  remindDays: number[];
  theme: ThemeId;
  /** Звук на каждое событие. */
  sounds: Record<SoundEvent, SoundId>;
  /** За сколько секунд до конца отдыха предупредить (0 — не предупреждать). */
  soonSeconds: number;
  volume: number;
  /** Щелчки колеса прокрутки и кнопок. */
  clicks: boolean;
  /** Запускать таймер отдыха после записи подхода. */
  autoRest: boolean;
  timerStyle: TimerStyle;
  /** Советы во время отдыха — только по мышцам текущего упражнения. */
  restTips: boolean;
  /** Совет дня на главной. */
  homeTip: boolean;
  /** Советы уведомлением, когда приложение свёрнуто. */
  pushTips: boolean;
  /** «Скоро подход» и «Отдых закончился» уведомлением, когда приложение свёрнуто. */
  pushRest: boolean;
  /** Цели по замерам: вид замера → значение (кг или см). */
  goals: Record<string, number>;
  /** Экран не гаснет, пока открыт дневник. */
  awake: boolean;
  /** Сигналы слышно всегда: и при выключенном экране, и в беззвучном режиме. Цена — останавливается чужая музыка. */
  lockSound: boolean;
  /** Таймер в карточке упражнения развёрнут (кнопка с часами). */
  exTimer: boolean;
}

export type SoundEvent = 'restEnd' | 'restSoon' | 'workoutStart' | 'workoutEnd' | 'record' | 'goal';
export type SoundId = 'triple' | 'chime' | 'bell' | 'soft' | 'gong' | 'whistle' | 'fanfare' | 'pop' | 'none';
export type TimerStyle = 'ring' | 'digits' | 'bar' | 'fill';
export const SOUND_EVENTS: { id: SoundEvent; name: string; sub: string }[] = [
  { id: 'restSoon', name: 'Скоро конец отдыха', sub: 'Пора подходить к снаряду' },
  { id: 'restEnd', name: 'Отдых закончился', sub: 'Начинайте подход' },
  { id: 'workoutStart', name: 'Начало тренировки', sub: 'Первый подход за день' },
  { id: 'workoutEnd', name: 'Конец тренировки', sub: 'Кнопка «Завершить» на главной' },
  { id: 'record', name: 'Новый рекорд', sub: 'Больший вес в упражнении' },
  { id: 'goal', name: 'Цель достигнута', sub: 'Вес тела или объём по замерам' },
];
export const SOUNDS: { id: SoundId; name: string }[] = [
  { id: 'triple', name: 'Три сигнала' },
  { id: 'chime', name: 'Перезвон' },
  { id: 'bell', name: 'Колокол' },
  { id: 'soft', name: 'Мягкий' },
  { id: 'gong', name: 'Гонг' },
  { id: 'whistle', name: 'Свисток' },
  { id: 'fanfare', name: 'Фанфары' },
  { id: 'pop', name: 'Щелчок' },
  { id: 'none', name: 'Без звука' },
];

export type ThemeId = 'night' | 'ember' | 'violet' | 'rose' | 'day';
export const THEMES: { id: ThemeId; name: string; bg: string; card: string; accent: string }[] = [
  { id: 'night', name: 'Ночные графики', bg: '#0e1828', card: '#16233a', accent: '#4fd8f5' },
  { id: 'ember', name: 'Угли', bg: '#16100d', card: '#221813', accent: '#ff8a4c' },
  { id: 'violet', name: 'Фиалка', bg: '#130f22', card: '#1d1833', accent: '#b49cff' },
  { id: 'rose', name: 'Пион', bg: '#1a0f17', card: '#271722', accent: '#ff7eb3' },
  { id: 'day', name: 'День', bg: '#eef2f7', card: '#ffffff', accent: '#0a84c6' },
];

const KEY = 'fitnes.settings';
const DEFAULTS: Settings = { mass: 'kg', length: 'cm', distance: 'km', sound: true, vibrate: true, restSeconds: 90, remindDays: [], theme: 'night',
  sounds: { restSoon: 'soft', restEnd: 'triple', workoutStart: 'chime', workoutEnd: 'fanfare', record: 'fanfare', goal: 'bell' },
  soonSeconds: 15, volume: 0.8, clicks: true, autoRest: true, timerStyle: 'ring', restTips: false, homeTip: false, pushTips: false, pushRest: true, goals: {}, awake: true, lockSound: true, exTimer: false,
};

function load(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { ...DEFAULTS, ...saved, sounds: { ...DEFAULTS.sounds, ...saved.sounds } };
  } catch {
    return DEFAULTS;
  }
}

let current = load();
const listeners = new Set<() => void>();

export function setSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* хранилище недоступно — настройки живут до перезапуска */
  }
  listeners.forEach((l) => l());
}

export function useSettings() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => current,
  );
}

export const getSettings = () => current;
export const subscribeSettings = (l: () => void) => (listeners.add(l), () => listeners.delete(l));

const LB = 2.20462;
const IN = 2.54;

export const massLabel = (s: Settings) => (s.mass === 'kg' ? 'кг' : 'фунт');
export const lengthLabel = (s: Settings) => (s.length === 'cm' ? 'см' : 'дюйм');

export const toMass = (kg: number, s: Settings) => (s.mass === 'kg' ? kg : kg * LB);
export const fromMass = (v: number, s: Settings) => (s.mass === 'kg' ? v : v / LB);
export const toLength = (cm: number, s: Settings) => (s.length === 'cm' ? cm : cm / IN);
export const fromLength = (v: number, s: Settings) => (s.length === 'cm' ? v : v * IN);

export const fmt = (n: number, digits = 1) =>
  n.toLocaleString('ru-RU', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
