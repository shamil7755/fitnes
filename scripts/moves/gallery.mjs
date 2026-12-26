// Листы для проверки сразу нескольких упражнений: node scripts/moves/gallery.mjs <папка> <id …> [--times=0,1.2,2.4] [--views=35:12,90:6] [--size=360] [--theme=day] [--list]
// Без --views берутся ракурсы упражнения из src/body/moves; у каждого упражнения свой файл <папка>/<id>.png: строка — ракурс, столбец — момент.
// --list — один лист с картинками для списка (<папка>/list.png). Один браузер на всё, упражнения снимаются по три сразу.
import path from 'node:path';
import fs from 'node:fs';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=')]; }));
const [out, ...ids] = args.filter((a) => !a.startsWith('--')), list = 'list' in opt, size = Number(opt.size ?? (list ? 300 : 360));
fs.mkdirSync(out, { recursive: true });
const server = await createServer({ configFile: path.resolve('vite.config.ts'), server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const glue = async (rows, w, file) => { // склеить кадры на пустой странице
  const p = await browser.newPage({ viewport: { width: rows[0].length * w, height: rows.length * w } });
  await p.setContent(`<body style="margin:0;background:#111;line-height:0">${rows.map((r) => `<div style="display:flex">${r.map((b) => `<img width=${w} height=${w} src="data:image/png;base64,${b.toString('base64')}">`).join('')}</div>`).join('')}`);
  await p.screenshot({ path: file });
  await p.close();
};
try {
  const { MOVES } = await server.ssrLoadModule('/src/body/moves/index.ts'), info = Object.fromEntries(Object.values(MOVES).map((m) => [m.id, m])), pics = {}, queue = [...ids];
  const work = async () => {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    page.on('pageerror', (e) => console.log('ОШИБКА', e.message));
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('404') && console.log(m.type(), m.text().slice(0, 300)));
    for (let id = queue.shift(); id; id = queue.shift()) {
      const views = list || !opt.views ? (info[id]?.views ?? [{ view: { az: 35, el: 12 } }, { view: { az: 90, el: 6 } }, { view: { az: 0, el: 6 } }]).map((v) => v.view) : opt.views.split(',').map((v) => { const [az, el, x, y, z, dist] = v.split(':').map(Number); return { az, el, ...(dist ? { at: [x, y, z], dist } : {}) }; });
      await page.goto(`${server.resolvedUrls.local[0]}scripts/moves/page.html?id=${id}&theme=${opt.theme ?? ''}&margin=${list ? 0.01 : 0.04}`);
      await page.waitForFunction(() => window.ready || window.failed, null, { timeout: 60000 });
      const failed = await page.evaluate(() => window.failed);
      if (failed) throw new Error(`${id}: ${failed}`);
      const span = await page.evaluate(() => window.move.duration), times = list ? [0] : opt.times ? opt.times.split(',').map(Number) : [0, 0.33, 0.62].map((k) => k * span), rows = [];
      for (const { az, el, at, dist } of list ? views.slice(0, 1) : views) {
        const row = [];
        for (const t of times) { await page.evaluate((a) => window.shot(...a), [az, el, t, at, dist]); row.push(await page.screenshot()); }
        rows.push(row);
      }
      if (list) pics[id] = rows[0][0]; else await glue(rows, size, path.join(out, `${id}.png`));
    }
    await page.close();
  };
  await Promise.all([1, 2, 3].map(work));
  if (list) { const cols = 5, all = ids.map((id) => pics[id]), rows = []; while (all.length) rows.push(all.splice(0, cols)); await glue(rows, size, path.join(out, 'list.png')); }
} finally { await browser.close(); await server.close(); }
