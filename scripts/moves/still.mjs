// Картинки упражнений без анимации → public/stills/<имя>-<тема>.webp. Позы — still-<пакет>.mjs, вид — src/body/stills/<пакет>.ts.
//   node scripts/moves/still.mjs <пакет | номер …> --look   быстрый взгляд: одна тема, лист .stills/look/<…>.png (по 5 в ряд, порядок печатается)
//   node scripts/moves/still.mjs <номер> --close=az:el:x:y:z:dist,…   крупный план (кисти, стопы) → .stills/close/<номер>.png
//   node scripts/moves/still.mjs <пакет | номер …>           готовые картинки во всех темах
//   --baked — позы уже посчитаны, рисовать сразу
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { studio } from './lib/serve.mjs';

const args = process.argv.slice(2), what = args.filter((a) => !a.startsWith('--')), look = args.includes('--look'), close = args.find((a) => a.startsWith('--close='))?.slice(8).split(',').map((s) => s.split(':').map(Number));
const packs = JSON.parse(fs.readFileSync('scripts/moves/still-packs.json', 'utf8')), nums = what.flatMap((w) => packs[w] ?? [Number(w)]);
if (!nums.length) throw new Error('какой пакет или номер?');
const OUT = path.resolve('public/stills'), WORK = path.resolve('.stills'), dir = path.join(WORK, `tmp-${process.pid}`);
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(dir, { recursive: true });
const idsOf = (S) => nums.filter((n) => { if (!S[n]) console.log(`НЕТ записи ${n} в src/body/stills`); return S[n]; });
if (!args.includes('--baked')) {
  const { reader } = await import('./lib/vite.mjs'), r = await reader(), { STILLS } = await r.ssrLoadModule('/src/body/stills.ts');
  await r.close();
  const ids = idsOf(STILLS).map((n) => STILLS[n].id);
  if (ids.length) execFileSync(process.execPath, ['scripts/moves/bake.mjs', ...ids, '--out=.stills'], { stdio: 'inherit' }); // позы приложению не нужны, поэтому в .stills, вне git
}
const { server, browser, page: SCENE, close: end } = await studio();
const tile = (files, out, cols, w) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap((f) => ['-i', f]), '-filter_complex', `${files.map((_, i) => `[${i}]scale=${w}:-2,setsar=1[s${i}]`).join(';')};${files.length > 1 ? `${files.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * w}_${Math.floor(i / cols) * w}`).join('|')}:fill=black` : '[s0]null'}`, '-frames:v', '1', out]);
try {
  const { STILLS } = await server.ssrLoadModule('/src/body/stills.ts'), show = idsOf(STILLS);
  const themes = [...fs.readFileSync('src/data/settings.ts', 'utf8').matchAll(/\{ id: '(\w+)', name: '[^']+', bg:/g)].map((m) => m[1]);
  const page = await browser.newPage({ viewport: { width: 400, height: 400 }, deviceScaleFactor: look ? 1 : 2 });
  page.on('pageerror', (e) => console.log('ОШИБКА', e.message));
  const shots = [];
  for (const n of show) {
    const m = STILLS[n], { az, el, at, dist } = m.view, draft = look || close;
    await page.goto(`${SCENE}?id=${m.id}&dir=.stills&card=${draft ? 1 : 0}&margin=0.01${draft ? '&theme=night' : ''}`);
    await page.waitForFunction(() => window.ready || window.failed, null, { timeout: 60000 });
    const failed = await page.evaluate(() => window.failed);
    if (failed) { console.log(`ОШИБКА ${n}: ${failed}`); process.exitCode = 1; continue; }
    if (draft) {
      for (const [i, v] of (close ?? [null]).entries()) {
        await page.evaluate((a) => window.shot(...a), v ? [v[0], v[1], 0, v.length > 3 ? v.slice(2, 5) : undefined, v[5]] : [az, el, 0, at, dist]);
        const f = path.join(dir, `${n}-${i}.png`);
        await page.screenshot({ path: f });
        shots.push(f);
      }
      continue;
    }
    const sizes = [];
    for (const theme of themes) {
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme); // показ сам перекрасится
      await page.waitForTimeout(80);
      await page.evaluate((a) => window.shot(...a), [az, el, 0, at, dist]);
      const png = path.join(dir, 'one.png'), file = path.join(OUT, `${m.id}-${theme}.webp`);
      await page.screenshot({ path: png, omitBackground: true });
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-c:v', 'libwebp', '-pix_fmt', 'yuva420p', '-quality', '82', '-compression_level', '6', file]);
      sizes.push((fs.statSync(file).size / 1024).toFixed(0));
    }
    console.log(`${n} ${m.id}: ${sizes.join(' ')} КБ`);
  }
  if (shots.length) {
    const to = path.join(WORK, close ? 'close' : 'look');
    fs.mkdirSync(to, { recursive: true });
    const per = close ? 9 : 15;
    for (let i = 0; i < shots.length; i += per) {
      const out = path.join(to, `${what.join('-').slice(0, 60)}${shots.length > per ? `-${i / per + 1}` : ''}.png`), part = shots.slice(i, i + per);
      tile(part, out, close ? 3 : 5, close ? 400 : 360);
      console.log(out, '—', part.map((f) => path.basename(f, '.png').replace(/-0$/, '')).join(' '));
    }
  }
} finally { await end(); fs.rmSync(dir, { recursive: true, force: true }); }
