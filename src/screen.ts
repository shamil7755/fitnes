// Замеры экрана для строки диагностики в Настройках.
// Саму полосу снизу на iPhone убирает правило в styles.css (корень во весь экран в режиме приложения).

export const isStandalone = () =>
  matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export interface ScreenInfo {
  standalone: boolean;
  /** Высота экрана телефона. */
  screen: number;
  /** Высота окна, которую сообщает система. */
  window: number;
  /** Высота страницы (корня). */
  page: number;
  /** Сколько на самом деле занимает слой во всё окно. */
  fixed: number;
  /** Отступы под строку состояния и полоску «Домой». */
  top: number;
  bottom: number;
}

let last: ScreenInfo | null = null;
export const screenInfo = () => last;

function measure() {
  const d = document.createElement('div');
  d.style.cssText =
    'position:fixed;inset:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
  document.body.appendChild(d);
  const cs = getComputedStyle(d);
  last = {
    standalone: isStandalone(),
    screen: screen.height,
    window: window.innerHeight,
    page: Math.round(document.documentElement.getBoundingClientRect().height),
    fixed: Math.round(d.getBoundingClientRect().height),
    top: Math.round(parseFloat(cs.paddingTop) || 0),
    bottom: Math.round(parseFloat(cs.paddingBottom) || 0),
  };
  d.remove();
}

export function watchScreen() {
  measure();
  for (const ev of ['resize', 'orientationchange', 'pageshow']) window.addEventListener(ev, measure);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && measure());
  // iOS растягивает окно не сразу, а через полсекунды–секунду после запуска.
  setTimeout(measure, 1500);
}
