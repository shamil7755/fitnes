// Картинки упражнений без анимации: node scripts/moves/still.mjs <id …> — поза из stills.mjs, вид из src/body/stills.ts → public/stills/<id>-<тема>.webp.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { studio } from './lib/serve.mjs';

const only = process.argv.slice(2), OUT = path.resolve('public/stills'), TMP = path.join(OUT, `_${process.pid}.png`); // своё имя: картинки разных упражнений можно делать одновременно
fs.mkdirSync(OUT, { recursive: true });
execFileSync(process.execPath, ['scripts/moves/bake.mjs', ...only, '--out=.stills'], { stdio: 'inherit' }); // позы приложению не нужны, поэтому в .stills, вне git
const { server, browser, page: SCENE, close } = await studio();
try {
  const { STILLS } = await server.ssrLoadModule('/src/body/stills.ts');
  const themes = [...fs.readFileSync('src/data/settings.ts', 'utf8').matchAll(/\{ id: '(\w+)', name: '[^']+', bg:/g)].map((m) => m[1]);
  const page = await browser.newPage({ viewport: { width: 400, height: 400 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.log('ОШИБКА', e.message));
  for (const m of Object.values(STILLS)) {
    if (only.length && !only.includes(m.id)) continue;
    const { az, el } = m.view;
    await page.goto(`${SCENE}?id=${m.id}&dir=.stills&card=0&margin=0.01`);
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
} finally { await close(); fs.rmSync(TMP, { force: true }); }
