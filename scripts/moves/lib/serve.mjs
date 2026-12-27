// Сервер и браузер для снимков. Страница со сценой собирается в один файл, упражнения на ней меняются без перезагрузки.
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { turn } from './queue.mjs';
import { pageCode, reader, viteServer } from './vite.mjs';

// Копия проекта в .claude/worktrees берёт библиотеки из основной папки.
const home = path.resolve(createRequire(import.meta.url).resolve('three'), '../../../..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };

/** Раздаёт папку проекта, public и библиотеки; code — готовые файлы вместо тех, что на диске. */
async function site(code) {
  const server = http.createServer(async (q, r) => {
    const url = decodeURIComponent(new URL(q.url, 'http://x').pathname), type = TYPES[path.extname(url)] ?? 'application/octet-stream';
    const from = url.startsWith('/node_modules/') ? home : process.cwd(), send = (body) => r.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }).end(body);
    if (code[url]) return send(code[url]);
    for (const dir of [from, path.resolve('public')]) {
      const file = path.join(dir, url);
      if (file.startsWith(dir + path.sep)) try { return send(await readFile(file)); } catch { /* в другой папке */ }
    }
    return r.writeHead(404).end();
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => new Promise((ok) => { server.close(ok); server.closeAllConnections(); }) };
}

/** Очередь, сервер и браузер сразу; scene — страница со сценой, page — её адрес, server.ssrLoadModule читает исходники приложения, close — закрыть всё. */
export async function studio(scene = 'scripts/moves/page.html') {
  await turn('draw');
  // Облегчённый браузер (без окна) рисует на той же видеокарте, снимки те же до байта, а процессора берёт на треть меньше. Нет его — обычный Chrome.
  const args = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'], launch = () => chromium.launch({ args }).catch(() => chromium.launch({ channel: 'chrome', args }));
  if (scene === 'scripts/moves/page.html') {
    const [code, server, browser] = await Promise.all([pageCode('scripts/moves/page.mjs'), reader(), launch()]), own = await site({ '/scripts/moves/page.mjs': code });
    return { server, browser, page: `${own.url}${scene}`, close: async () => { await browser.close(); await own.close(); } };
  }
  const server = await viteServer({ server: { port: 0, host: '127.0.0.1', fs: { allow: [process.cwd(), home] } }, optimizeDeps: { entries: [scene] } });
  await server.listen();
  const browser = await launch();
  return { server, browser, page: `${server.resolvedUrls.local[0]}${scene}`, close: async () => { await browser.close(); await server.close(); } };
}

/** Во сколько страниц снимать n упражнений: каждая страница заново загружает фигуру, поэтому на короткий список хватает одной. */
export const pages = (n) => Array.from({ length: Math.max(1, Math.min(n, n > 4 ? 2 : 1)) });

/** Показать упражнение на странице: { id, theme, card, margin, dir }. Первый раз она открывается, дальше меняется только показ. Возвращает ошибку или null. */
export async function show(page, scene, what) {
  if (page.url().startsWith(scene)) await page.evaluate((o) => { window.show(o); }, Object.fromEntries(Object.entries(what).map(([k, v]) => [k, String(v)])));
  else await page.goto(`${scene}?${new URLSearchParams(what)}`);
  await page.waitForFunction(() => window.ready || window.failed, null, { timeout: 90000 });
  return page.evaluate(() => window.failed);
}
