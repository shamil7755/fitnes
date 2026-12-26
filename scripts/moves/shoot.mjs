// Снимки упражнения для проверки: node scripts/moves/shoot.mjs bench-press <папка> [--theme=day] [--views=35:25,90:5:0:0.7:0:1.2] [--times=0,2.2] [--size=720x560]
// Показывает ровно то, что увидит приложение (src/body/stage.ts), ракурсы — поворот:высота в градусах
// и, для крупного плана, точка x:y:z и расстояние.
import path from 'node:path';
import fs from 'node:fs';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=')]; }));
const [id, out] = args.filter((a) => !a.startsWith('--'));
const [w, h] = (opt.size ?? '720x560').split('x').map(Number);
const views = (opt.views ?? '35:25').split(',').map((v) => v.split(':').map(Number)), times = (opt.times ?? '0').split(',').map(Number);
fs.mkdirSync(out, { recursive: true });
const server = await createServer({ configFile: path.resolve('vite.config.ts'), server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(opt.scale ?? 1) });
  page.on('pageerror', (e) => console.log('ОШИБКА', e.message));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)));
  for (const theme of (opt.theme ?? '').split(',')) {
    await page.goto(`${base}scripts/moves/page.html?id=${id}&theme=${theme}&card=${opt.card ?? 1}&margin=${opt.margin ?? 0.04}`);
    await page.waitForFunction(() => window.ready || window.failed, null, { timeout: 60000 });
    const failed = await page.evaluate(() => window.failed);
    if (failed) throw new Error(failed);
    for (const [az, el, x, y, z, dist] of views) for (const t of times) {
      await page.evaluate((a) => window.shot(...a), [az, el, t, dist ? [x, y, z] : undefined, dist]);
      await page.screenshot({ path: path.join(out, `${opt.prefix ?? ''}${theme ? theme + '-' : ''}${String(views.findIndex((v) => v[0] === az && v[1] === el && v[5] === dist && v[2] === x)).padStart(2, '0')}_${az}-${el}-${t}.png`), omitBackground: opt.card === '0' });
    }
  }
} finally { await browser.close(); await server.close(); }
