// Подгонка под экран iPhone в приложении с экрана «Домой» и замеры для настроек.

export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Безопасные отступы, которые сообщает система (строка состояния сверху, полоска «Домой» снизу). */
export function safeInsets() {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
  document.body.appendChild(d);
  const cs = getComputedStyle(d);
  const r = { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
  d.remove();
  return r;
}

export interface ScreenInfo {
  standalone: boolean;
  screen: number;
  window: number;
  page: number;
  top: number;
  bottom: number;
  /** Сколько снизу уже оставила система — столько не добавляем к панели вкладок. */
  gapBottom: number;
  stretched: boolean;
}

let last: ScreenInfo | null = null;
export const screenInfo = () => last;

/**
 * Две известные ошибки WebKit в приложениях с экрана «Домой»:
 * 1) страница короче окна на высоту строки состояния — внизу пустая полоса; растягиваем до окна;
 * 2) окно короче экрана — система сама оставила место под полоской «Домой», а env(safe-area-inset-bottom)
 *    всё равно его сообщает, и панель вкладок поднимается дважды; вычитаем уже оставленное место.
 */
export function fitScreen() {
  const root = document.documentElement;
  root.style.height = '';
  root.style.removeProperty('--gap-b');
  const standalone = isStandalone();
  const ins = safeInsets();
  const win = window.innerHeight;
  const page = root.clientHeight;
  let stretched = false;
  let gapBottom = 0;
  if (standalone) {
    if (page < win - 1) {
      root.style.height = `${win}px`;
      stretched = true;
    }
    const portrait = win > window.innerWidth;
    const missing = screen.height - win;
    // Страница начинается под строкой состояния (отступ сверху есть) — значит, недостающая часть экрана снизу.
    if (portrait && ins.top > 0 && missing > 0 && missing < 150) {
      gapBottom = missing;
      root.style.setProperty('--gap-b', `${missing}px`);
    }
  }
  last = { standalone, screen: screen.height, window: win, page, top: ins.top, bottom: ins.bottom, gapBottom, stretched };
}

export function watchScreen() {
  fitScreen();
  for (const ev of ['resize', 'orientationchange', 'pageshow']) window.addEventListener(ev, fitScreen);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && fitScreen());
  // iOS иногда сообщает размеры окна не сразу после запуска.
  setTimeout(fitScreen, 300);
  setTimeout(fitScreen, 1200);
}
