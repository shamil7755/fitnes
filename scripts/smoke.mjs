// Проверка перед публикацией: собранное приложение запускается, записывает подход и открывается без интернета.
//   node scripts/smoke.mjs [папка сборки]
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const root = process.argv[2] ?? 'dist', BASE = '/fitnes/';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer(async (q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  try {
    if (!path.startsWith(BASE)) throw new Error('мимо');
    const file = join(root, path.slice(BASE.length) || 'index.html'), body = await readFile(file);
    r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch { r.writeHead(404, { 'content-type': 'text/html' }).end('<h1>404</h1>'); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}${BASE}`;
const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true, locale: 'ru-RU' })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (/Content Security Policy/.test(m.text())) errors.push(m.text()); });
await page.addInitScript(() => localStorage.setItem('fitnes.tour', localStorage.getItem('fitnes.tour') ?? '{"auto":false}'));

const step = async (name, work) => { try { await work(); console.log('✓', name); } catch (e) { console.error('✗', name, '\n ', e.message.split('\n').slice(0, 6).join('\n  '), '\n ', errors.join('\n  ')); process.exit(1); } };
const see = (text) => page.getByText(text).first().waitFor({ timeout: 20000 });
await step('приложение открылось', async () => { await page.goto(url); await see('Начать первую тренировку'); });
await step('упражнения загрузились', () => page.waitForFunction(() => Number(localStorage.getItem('fitnes.catalog')) > 0, null, { timeout: 60000 }));
await step('программа сохранена для работы без интернета', () => page.waitForFunction(async () => {
  for (const k of await caches.keys()) if (k.startsWith('fitnes-app-') && (await (await caches.open(k)).match(new URL('files.json', location.href).pathname))) return !!navigator.serviceWorker.controller;
  return false;
}, null, { timeout: 60000 }));
await step('подход записан', async () => {
  await page.locator('[data-tour=tab-exercises]').tap();
  await page.locator('[data-tour=ex-search]').fill('жим штанги лёжа');
  await page.locator('[data-tour=gr-pop] .item').first().tap();
  await page.locator('[data-tour=card-add]').tap();
  await see('Записано:');
});
await step('без интернета открывается, подход на месте', async () => {
  await new Promise((ok) => { server.close(ok); server.closeAllConnections(); });
  await page.reload();
  await see('Тренировка идёт');
  await page.locator('[data-tour=tab-exercises]').tap();
  await see('Все упражнения');
});
await step('советы по технике открываются без интернета', async () => {
  await page.locator('[data-tour=ex-search]').fill('приседания со штангой');
  await page.locator('[data-tour=gr-pop] .item').first().tap();
  await page.locator('[data-tour=card-move]').tap();
  await page.locator('.move-tips li').nth(4).waitFor({ timeout: 20000 });
});
await step('ошибок на странице нет', async () => { if (errors.length) throw new Error('есть ошибки'); });
// Без сервера браузер иногда закрывается долго — ждать его незачем.
await Promise.race([browser.close(), new Promise((ok) => setTimeout(ok, 5000))]);
process.exit(0);
