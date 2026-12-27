// «Назад» на Android: кнопка или жест телефона закрывает окно, потом экран, потом ведёт на Главную, и только с неё — из дневника.
// Телефон смотрит в историю браузера, поэтому записей в ней всегда столько, сколько шагов назад можно сделать.
// На iPhone этого нет: лишние записи включили бы там жест Safari, который мешает свайпу дневника.
import { closeTop, openCount, watchOpen } from './components/Popup';

const on = /Android/.test(navigator.userAgent);
/** screens — сколько экранов можно закрыть, up — закрыть верхний; going — возвращаемся по истории сами. */
let screens = 0, up = () => {}, going = 0, soon = 0;
const have = () => (history.state as { fitnes?: number } | null)?.fitnes ?? 0, want = () => screens + openCount();

function sync() {
  if (going) return;
  const h = have(), w = want();
  for (let i = h + 1; i <= w; i++) history.pushState({ fitnes: i }, '');
  if (w < h) {
    going = window.setTimeout(() => { going = 0; }, 1500); // вдруг телефон не ответит
    history.go(w - h);
  }
}
/** Сверить историю, когда экран уже нарисован. */
const later = (ms = 0) => { clearTimeout(soon); soon = window.setTimeout(sync, ms); };
if (on) {
  watchOpen(() => later());
  window.addEventListener('popstate', () => {
    let wait = 0;
    // Окно закрывается не сразу, а плавно: сверять, пока оно не ушло, рано — в историю попала бы лишняя запись.
    if (going) { clearTimeout(going); going = 0; } else if (want() > have()) { if (closeTop()) wait = 800; else up(); }
    later(wait);
  });
}
export function setBack(n: number, close: () => void) {
  screens = n;
  up = close;
  if (on) later();
}
