// Крупные планы сразу многих упражнений на одном листе с подписями — один запуск вместо десяти:
//   node scripts/moves/close.mjs <файл.png> <id>[@время,время]=<ракурс>,<ракурс> … [--size=360] [--cols=4]
// Ракурс — как в shoot.mjs: az:el или az:el:x:y:z:dist (точка и расстояние). Несколько упражнений с одинаковыми ракурсами — через «+»:
//   node scripts/moves/close.mjs .shots/hands.png n47+n49@0,1.5=60:15:-0.27:0.85:-0.12:1.5,-50:25:0.17:0.57:0:1.5 n102@0=90:10
import fs from 'node:fs';
import path from 'node:path';
import { show, studio } from './lib/serve.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), [out, ...specs] = args.filter((a) => !a.startsWith('--')), size = Number(opt.size ?? 360);
const jobs = specs.flatMap((s) => {
  const [, ids, times = '0', views] = /^([^@=]+)(?:@([^=]+))?=(.+)$/.exec(s) ?? [];
  if (!views) throw new Error(`не понял «${s}»: нужно <id>@<время>=<ракурсы>`);
  return ids.split('+').map((id) => ({ id, times: times.split(',').map(Number), views: views.split(',').map((v) => v.split(':').map(Number)) }));
});
const { browser, page: SCENE, close } = await studio(), shots = [];
try {
  const queue = [...jobs.entries()];
  await Promise.all([1, 2].slice(0, jobs.length).map(async () => {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    page.on('pageerror', (e) => console.log('ОШИБКА', e.message));
    for (let job = queue.shift(); job; job = queue.shift()) {
      const [n, { id, times, views }] = job, failed = await show(page, SCENE, { id }), row = shots[n] = [];
      if (failed) { console.log(`${id}: ${failed}`); continue; }
      for (const [az, el, x, y, z, dist] of views) for (const t of times) {
        await page.evaluate((a) => window.shot(...a), [az, el, t, dist ? [x, y, z] : undefined, dist]);
        row.push([`${id} · ${az}:${el} · ${t} с`, await page.screenshot()]);
      }
    }
    await page.close();
  }));
  const all = shots.flat(), cols = Math.min(Number(opt.cols ?? 4), all.length), p = await browser.newPage({ viewport: { width: cols * size, height: Math.ceil(all.length / cols) * (size + 20) } });
  await p.setContent(`<body style="margin:0;background:#111;color:#fff;font:600 13px/20px sans-serif;display:grid;grid-template-columns:repeat(${cols},${size}px)">${all.map(([name, b]) => `<div><div style="height:20px;overflow:hidden">&nbsp;${name}</div><img style="display:block" width=${size} height=${size} src="data:image/png;base64,${b.toString('base64')}"></div>`).join('')}`);
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  await p.screenshot({ path: out });
  console.log(`${out}: ${all.length} кадров`);
} finally { await close(); }
