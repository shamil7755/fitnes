// Сервер и браузер для снимков. Копия проекта в .claude/worktrees берёт библиотеки из основной папки, поэтому она тоже открыта.
import path from 'node:path';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { turn } from './queue.mjs';

const home = path.resolve(createRequire(import.meta.url).resolve('three'), '../../../..');

/** Очередь, сервер и браузер сразу; url — адрес страницы со сценой, close — закрыть всё. */
export async function studio() {
  await turn('draw');
  const server = await createServer({ configFile: path.resolve('vite.config.ts'), server: { port: 0, host: '127.0.0.1', fs: { allow: [process.cwd(), home] } }, logLevel: 'error' });
  await server.listen();
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  return { server, browser, page: `${server.resolvedUrls.local[0]}scripts/moves/page.html`, close: async () => { await browser.close(); await server.close(); } };
}
