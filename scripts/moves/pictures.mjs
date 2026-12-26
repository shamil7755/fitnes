// Картинки упражнений для списка: node scripts/moves/pictures.mjs [id …]
// Первый ракурс и верхняя точка движения, прозрачный фон, свой файл для каждой темы: public/moves/<id>-<тема>.webp.
// Та же картинка видна в окне с техникой, пока грузится фигура: кадр совпадает с началом показа
// (поля у картинки меньше, поэтому в styles.css она там чуть уменьшена: .move-stage > img).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const only = process.argv.slice(2), OUT = path.resolve('public/moves'), TMP = path.join(OUT, `_${process.pid}.png`); // своё имя: картинки разных упражнений можно делать одновременно
fs.mkdirSync(OUT, { recursive: true });
const server = await createServer({ configFile: path.resolve('vite.config.ts'), server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const { MOVES } = await server.ssrLoadModule('/src/body/moves/index.ts');
  const themes = [...fs.readFileSync('src/data/settings.ts', 'utf8').matchAll(/\{ id: '(\w+)', name: '[^']+', bg:/g)].map((m) => m[1]);
  const page = await browser.newPage({ viewport: { width: 300, height: 300 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.log('ОШИБКА', e.message));
  for (const m of Object.values(MOVES)) {
    if (only.length && !only.includes(m.id)) continue;
    const { az, el } = m.views[0].view;
    await page.goto(`${server.resolvedUrls.local[0]}scripts/moves/page.html?id=${m.id}&card=0&margin=0.01`);
    await page.waitForFunction(() => window.ready || window.failed, null, { timeout: 60000 });
    const failed = await page.evaluate(() => window.failed);
    if (failed) throw new Error(failed);
    for (const theme of themes) {
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme); // показ сам перекрасится
      await page.waitForTimeout(80);
      await page.evaluate((a) => window.shot(...a), [az, el, 0]);
      await page.screenshot({ path: TMP, omitBackground: true });
      const file = path.join(OUT, `${m.id}-${theme}.webp`);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', TMP, '-c:v', 'libwebp', '-pix_fmt', 'yuva420p', '-quality', '82', '-compression_level', '6', file]);
      console.log(path.relative('.', file), (fs.statSync(file).size / 1024).toFixed(1), 'КБ');
    }
  }
} finally { await browser.close(); await server.close(); fs.rmSync(TMP, { force: true }); }
