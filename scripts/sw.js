// Работа без интернета. Этот файл — заготовка: scripts/offline.mjs при сборке вписывает BUILD (время сборки) и FILES
// (всё, что нужно для запуска, с отпечатком содержимого) и кладёт готовый sw.js рядом с приложением.
//
// fitnes-app-… — сама программа: складывается целиком при установке, поэтому дневник открывается без сети сразу после
//   первого раза и после обновления. Не скачался хоть один файл — остаётся прежняя версия.
// fitnes-media — картинки, модель и анимации упражнений: складываются по мере показа и переживают обновления.
const BUILD = '__BUILD__';
const FILES = __FILES__;
const APP = `fitnes-app-${BUILD}`, MEDIA = 'fitnes-media';
const BASE = new URL('./', self.location).pathname, LIST = `${BASE}files.json`, STAMPS = `${BASE}media.json`;
const LAZY = /^(moves|stills|groups|pair|models|assets)\//;

const mine = (path) => Object.hasOwn(FILES, path);
const pathOf = (url) => decodeURIComponent(new URL(url).pathname.slice(BASE.length));
/** Не страница входа в чужой Wi-Fi и не «не найдено». */
const sound = (res) => res.ok && res.type === 'basic' && !res.redirected && !/text\/html/.test(res.headers.get('content-type') ?? '');
const hex = (bytes) => [...new Uint8Array(bytes)].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Скачать программу целиком. Что не менялось с прошлой версии — берём из неё; остальное сверяем с отпечатком. */
async function install() {
  const cache = await caches.open(APP), olds = [];
  for (const k of await caches.keys()) {
    if (!k.startsWith('fitnes-app-') || k === APP) continue;
    const c = await caches.open(k), had = await c.match(LIST);
    if (had) olds.push([c, await had.json()]);
  }
  await Promise.all(Object.keys(FILES).map(async (path) => {
    const key = BASE + path;
    if (await cache.match(key)) return; // прошлая попытка оборвалась на середине
    for (const [c, had] of olds) {
      const hit = had[path] === FILES[path] && (await c.match(key));
      if (hit) return cache.put(key, hit);
    }
    const res = await fetch(key, { cache: 'no-cache' }), copy = res.clone();
    if (!res.ok || !hex(await crypto.subtle.digest('SHA-256', await res.arrayBuffer())).startsWith(FILES[path])) throw new Error(`Не скачался ${path}`);
    await cache.put(key, copy);
  }));
  await cache.put(LIST, new Response(JSON.stringify(FILES)));
}

/** Уборка: картинки из хранилища прежних версий переезжают, изменившиеся и ненужные стираются, старая программа удаляется. */
async function tidy() {
  const media = await caches.open(MEDIA), fresh = await (await caches.open(APP)).match(STAMPS);
  if (!fresh) return;
  const now = await fresh.json(), had = await media.match(STAMPS), was = had && (await had.json());
  const stamp = (list, path) => list.pics[path.replace(/-(night|ember|violet|rose|day)\.webp$/, '')] ?? list.files[path];
  const others = (await caches.keys()).filter((k) => k.startsWith('fitnes-') && k !== APP && k !== MEDIA);
  if (others.includes('fitnes-v65')) {
    const old = await caches.open('fitnes-v65');
    for (const req of await old.keys()) {
      const path = pathOf(req.url);
      if (LAZY.test(path) && !mine(path) && stamp(now, path) && !(await media.match(BASE + path))) await media.put(BASE + path, await old.match(req));
    }
  }
  for (const k of others) await caches.delete(k);
  if (was?.id === now.id) return;
  for (const req of await media.keys()) {
    const path = pathOf(req.url);
    if (path !== 'media.json' && (!stamp(now, path) || (was && stamp(was, path) !== stamp(now, path)))) await media.delete(req);
  }
  await media.put(STAMPS, new Response(JSON.stringify(now)));
}

const app = async (path, req) => (await (await caches.open(APP)).match(BASE + path)) ?? fetch(req);

async function lazy(path, req) {
  const media = await caches.open(MEDIA), key = BASE + path, hit = await media.match(key);
  if (hit) return hit;
  // Ещё не убрано после обновления: файл может лежать в хранилище прошлой версии.
  for (const k of await caches.keys()) {
    const old = k.startsWith('fitnes-') && k !== APP && k !== MEDIA && (await (await caches.open(k)).match(key));
    if (old) return old;
  }
  const res = await fetch(req.url, { cache: 'no-cache' });
  if (sound(res)) media.put(key, res.clone()).catch(() => {}); // память кончилась — просто покажем
  return res;
}

self.addEventListener('install', (e) => e.waitUntil(install()));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
// Новая версия ждёт, пока её позовёт страница (src/update.ts): посреди тренировки экран сам не перезагружается.
self.addEventListener('message', (e) => {
  if (e.data === 'build') e.ports[0]?.postMessage(BUILD);
  if (e.data === 'go') self.skipWaiting();
  if (e.data === 'tidy') e.waitUntil(tidy().catch(() => {}));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  const path = pathOf(req.url);
  if (req.mode === 'navigate') { if (!path || path === 'index.html') e.respondWith(app('index.html', req)); return; }
  if (mine(path)) e.respondWith(app(path, req));
  else if (LAZY.test(path)) e.respondWith(lazy(path, req));
});
