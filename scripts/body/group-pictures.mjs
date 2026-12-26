// Картинки групп мышц из 3D-фигуры, что на главной: node scripts/body/group-pictures.mjs [группа … | pair]
//   public/groups/<группа>-<тема>.webp — для списка категорий и упражнений без своей картинки; ракурсы и мышцы — src/body/groupShots.ts;
//   public/pair/body-<тема>.webp и public/pair/<часть>-<тема>.webp — фигура спереди и сзади и отдельно каждая подсвеченная часть:
//     приложение кладёт нужные части поверх фигуры (src/body/MusclePicture.tsx).
// Без имён рисует всё, лишние файлы убирает.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { studio } from '../moves/lib/serve.mjs';

const only = process.argv.slice(2), GROUPS = path.resolve('public/groups'), PAIR = path.resolve('public/pair');
const SIZE = 288; // в списке упражнений картинка 96 точек, у экрана телефона их втрое больше
const HIGH = 660; // фигура в итогах дня — 220
/** Точки RGBA → webp. */
const save = (file, w, h, data, quality) => new Promise((ok, fail) => {
  const p = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-c:v', 'libwebp', '-pix_fmt', 'yuva420p', '-quality', quality, '-compression_level', '6', '-frames:v', '1', '-update', '1', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  p.on('error', fail).on('exit', (code) => (code ? fail(new Error(`ffmpeg: ${file}`)) : ok()));
  p.stdin.end(Buffer.from(data, 'base64'));
});

const { server, browser, page: SCENE, close } = await studio('scripts/body/pictures.html');
try {
  const { GROUP_SHOTS, PAIR_ASPECT } = await server.ssrLoadModule('/src/body/groupShots.ts');
  const { MUSCLES_3D } = await server.ssrLoadModule('/src/body/muscles3d.ts');
  const { THEMES } = await server.ssrLoadModule('/src/data/settings.ts');
  const { GROUPS: list } = await server.ssrLoadModule('/src/data/catalog.ts');
  for (const g of list) if (!GROUP_SHOTS[g.id]) throw new Error(`нет ракурса для группы ${g.id} (${g.name})`);
  // У групп без мышц картинка общая — all.
  const groups = Object.entries(GROUP_SHOTS).filter(([id, s]) => (id === 'all' || s.muscles.length) && (!only.length || only.includes(id)));
  const parts = !only.length || only.includes('pair') ? ['body', ...new Set(Object.values(MUSCLES_3D).map(([, part]) => part))] : [];
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('ОШИБКА', e.message));
  await page.goto(SCENE);
  await page.waitForFunction(() => window.ready || window.failed, null, { timeout: 60000 });
  const failed = await page.evaluate(() => window.failed);
  if (failed) throw new Error(failed);
  const W = 2 * Math.round((HIGH * PAIR_ASPECT) / 2), jobs = [], made = new Set();
  for (const dir of [GROUPS, PAIR]) fs.mkdirSync(dir, { recursive: true });
  for (const { id: theme } of THEMES) {
    for (const [id, shot] of groups) {
      const file = path.join(GROUPS, `${id}-${theme}.webp`);
      jobs.push(save(file, SIZE, SIZE, await page.evaluate((a) => window.group(...a), [theme, shot, SIZE]), 82));
      made.add(file);
    }
    for (const part of parts) {
      const file = path.join(PAIR, `${part}-${theme}.webp`);
      jobs.push(save(file, W, HIGH, await page.evaluate((a) => window.pair(...a), [theme, part === 'body' ? null : part, W, HIGH]), 80));
      made.add(file);
    }
    await Promise.all(jobs);
  }
  if (!only.length) for (const dir of [GROUPS, PAIR]) for (const f of fs.readdirSync(dir)) if (!made.has(path.join(dir, f))) fs.rmSync(path.join(dir, f));
  for (const dir of [GROUPS, PAIR]) {
    const all = fs.readdirSync(dir).map((f) => fs.statSync(path.join(dir, f)).size);
    console.log(path.relative('.', dir), '—', all.length, 'файлов,', (all.reduce((a, b) => a + b, 0) / 1024).toFixed(0), 'КБ');
  }
} finally { await close(); }
