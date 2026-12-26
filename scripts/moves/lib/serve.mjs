// Сервер и браузер для снимков. Копия проекта в .claude/worktrees берёт библиотеки из основной папки, поэтому она тоже открыта.
import path from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { turn } from './queue.mjs';
import { viteServer } from './vite.mjs';

const home = path.resolve(createRequire(import.meta.url).resolve('three'), '../../../..');

/** Очередь, сервер и браузер сразу; scene — страница со сценой, page — её адрес, close — закрыть всё. */
export async function studio(scene = 'scripts/moves/page.html') {
  await turn('draw');
  const server = await viteServer({ server: { port: 0, host: '127.0.0.1', fs: { allow: [process.cwd(), home] } }, optimizeDeps: { entries: [scene] } });
  await server.listen();
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  return { server, browser, page: `${server.resolvedUrls.local[0]}${scene}`, close: async () => { await browser.close(); await server.close(); } };
}
