// Новая версия приложения: скачивается сама, пока дневник открыт. Ставится сразу, если экрана ещё не касались,
// иначе — по кнопке в сообщении: посреди тренировки страница сама не перезагружается.
import { toast } from './toast';

let reg: ServiceWorkerRegistration | undefined;
/** Экрана уже касались в этот запуск. */
let touched = false;
/** Когда позвали другую версию и сделал ли это человек кнопкой: как только она включится — перезагрузить страницу. */
let moving = 0, asked = false;
let checked = Date.now();

/** Перезагрузок подряд, с паузами меньше минуты. Сама страница делает не больше трёх: по кругу ходить не должна. */
const streak = () => {
  try {
    const [at, n] = JSON.parse(sessionStorage.getItem('fitnes.reloads') ?? '[0,0]') as [number, number];
    return Date.now() - at < 60000 ? n : 0;
  } catch { return 3; }
};
function reload() {
  try { sessionStorage.setItem('fitnes.reloads', JSON.stringify([Date.now(), streak() + 1])); } catch { /* хранилище недоступно */ }
  location.reload();
}
/** Можно перейти на новую версию без вопроса: человек её попросил или ещё ничего не делал. */
const free = () => asked || (!touched && streak() < 3);

/** Какая сборка внутри этого sw.js; прежние (до 0.60) не отвечают. */
const buildOf = (w: ServiceWorker) => new Promise<string | undefined>((ok) => {
  const c = new MessageChannel(), t = setTimeout(ok, 2000);
  c.port1.onmessage = (e) => { clearTimeout(t); ok(e.data); };
  w.postMessage('build', [c.port2]);
});
const go = (w: ServiceWorker) => {
  moving = Date.now();
  w.postMessage('go');
  // Прежний sw.js ещё чем-то занят — браузер ждёт его до пяти минут. Перезагрузка обрывает ожидание сразу.
  setTimeout(() => { if (free() && streak() < 3) reload(); }, 4000);
};
/** Перейти: сразу или, если человек уже чем-то занят, — кнопкой в сообщении. */
function offer(run: () => void) {
  if (free()) return run();
  toast('Вышла новая версия', 'Обновление займёт пару секунд, записи останутся.', 'info', 15000, false, { label: 'Обновить', run: () => { asked = true; run(); } });
}

/** Скачалась и ждёт своей очереди. */
async function found(w: ServiceWorker) {
  if ((await buildOf(w)) === __BUILD_TIME__) return w.postMessage('go'); // эта же версия уже на экране
  offer(() => go(w));
}
/** Новая версия уже включена (из другой вкладки или на прошлом запуске), а на экране — прежняя. */
async function behind(w: ServiceWorker) {
  const b = await buildOf(w);
  if (b && b > __BUILD_TIME__) offer(reload);
}
const settled = (w: ServiceWorker) => new Promise<boolean>((ok) => {
  const look = () => { if (w.state === 'redundant') ok(false); else if (w.state !== 'installing') ok(true); };
  w.addEventListener('statechange', look);
  look();
});

/** Проверить, нет ли новой версии. Без интернета — тихо ничего. */
const check = () => { checked = Date.now(); return reg?.update().catch(() => {}); };

export function watchUpdates() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  for (const ev of ['pointerdown', 'keydown'] as const) window.addEventListener(ev, () => { touched = true; }, { capture: true, once: true });
  const sw = navigator.serviceWorker;
  sw.addEventListener('controllerchange', () => {
    if (Date.now() - moving < 15000 && free()) reload();
    else if (sw.controller) void behind(sw.controller);
  });
  const start = () => sw.register('./sw.js', { updateViaCache: 'none' }).then((r) => {
    reg = r;
    if (r.waiting && sw.controller) void found(r.waiting);
    else if (sw.controller && !r.installing) void behind(sw.controller);
    r.addEventListener('updatefound', () => {
      const w = r.installing, first = !sw.controller;
      if (w && !first) void settled(w).then((ok) => { if (ok && w.state === 'installed') void found(w); });
    });
    // Уборка старых файлов — когда запуск уже позади.
    setTimeout(() => void sw.ready.then((x) => x.active?.postMessage('tidy')), 8000);
  }).catch(() => {});
  // Сначала пусть загрузится сама страница.
  if (document.readyState === 'complete') void start(); else window.addEventListener('load', () => void start(), { once: true });
  // Приложение с экрана «Домой» неделями не закрывают: проверяем и при возвращении.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - checked > 30 * 60000) void check(); });
}

/** Кнопка «Обновить»: дождаться новой версии и перейти на неё. false — не скачалась. */
export async function updateNow(): Promise<boolean> {
  if (!reg) { location.reload(); return true; }
  try { await reg.update(); } catch { return false; }
  const w = reg.installing ?? reg.waiting;
  if (!w) return false;
  if (!(await settled(w))) return false;
  asked = true;
  go(w);
  return true;
}
