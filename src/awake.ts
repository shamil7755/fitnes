// Экран не гаснет, пока дневник открыт. Заодно от этого зависят сигналы отдыха:
// когда экран гаснет, iPhone замораживает приложение и таймер вместе с ним.
import { getSettings, subscribeSettings } from './data/settings';

let lock: WakeLockSentinel | null = null;
let asking = false;
let holders = 0;
let error = '';

/** released — надёжнее события: после сворачивания оно может прийти позже, чем мы проснёмся. */
const held = () => !!lock && !lock.released;
const wanted = () => (getSettings().awake || holders > 0) && document.visibilityState === 'visible';

/**
 * Попросить не гасить экран. iPhone разрешает это только из касания, но после первого разрешения —
 * и без него (например, при возврате в приложение). Поэтому пробуем на каждом касании, пока не выйдет.
 */
async function ask() {
  if (held() || asking || !wanted() || !('wakeLock' in navigator)) return;
  asking = true;
  try {
    const got = await navigator.wakeLock.request('screen');
    error = '';
    lock = got;
    // Система сама снимает запрет, когда приложение свернули или разрядилась батарея.
    got.addEventListener('release', () => { if (lock === got) lock = null; setTimeout(ask, 1000); });
    if (!wanted()) drop();
  } catch (e) {
    error = (e as Error).name;
  } finally {
    asking = false;
  }
}

function drop() {
  lock?.release().catch(() => {});
  lock = null;
}

export function watchAwake() {
  ask();
  // Настоящим касанием iPhone считает click и touchend, а pointerdown — нет.
  for (const ev of ['click', 'touchend'] as const) window.addEventListener(ev, ask, { capture: true, passive: true });
  document.addEventListener('visibilitychange', ask);
  subscribeSettings(() => (wanted() ? ask() : drop()));
}

/** Держать экран включённым независимо от настройки (подход Кегеля). Возвращает «отпустить». */
export function holdAwake() {
  holders++;
  ask();
  return () => { holders--; if (!wanted()) drop(); };
}

/** Состояние словами — для проверки в настройках. */
export function awakeInfo(): { ok: boolean; text: string } {
  if (!('wakeLock' in navigator)) return { ok: false, text: 'этот телефон не умеет: нужна iOS 18.4 или новее' };
  if (held()) return { ok: true, text: 'не гаснет, пока открыт дневник' };
  if (!getSettings().awake) return { ok: false, text: 'гаснет как обычно — выключено в настройках' };
  return { ok: false, text: error ? `телефон не разрешил (${error})` : 'ещё не включилось — коснитесь экрана' };
}
