// Кинолента: весь путь движения, а не только начало и конец. node scripts/moves/strip.mjs <папка> <id …|пакет> [--frames=10] [--size=170] [--per=8] [--view=0]
// На упражнение — одна строка кадров через равное время (первый ракурс; --view — номер другого). По ней видно рывки, лишние петли и потерянный контакт.
import fs from 'node:fs';
import path from 'node:path';
import { pages, show, studio } from './lib/serve.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const size = Number(opt.size ?? 170), per = Number(opt.per ?? 8), count = Number(opt.frames ?? 10), nth = Number(opt.view ?? 0);
const packs = JSON.parse(fs.readFileSync('scripts/moves/packs.json', 'utf8')), [out, ...rest] = args.filter((a) => !a.startsWith('--'));
const ids = rest.flatMap((a) => (packs[a] ? packs[a].map((n) => `n${n}`) : [a])).filter((id) => fs.existsSync(`src/body/moves/${id}.json`) || console.log(`${id}: движения нет`));
fs.mkdirSync(out, { recursive: true });
const { server, browser, page: SCENE, close } = await studio();
try {
  const [{ MOVES }, { default: catalog }] = await Promise.all(['/src/body/moves/index.ts', '/src/data/exercises.json'].map((f) => server.ssrLoadModule(f))), names = new Map(catalog.map((e) => [String(e[0]), e[1]]));
  const info = new Map(Object.entries(MOVES).map(([key, m]) => [m.id, { ...m, title: `${key} ${names.get(key) ?? key}` }])), cards = new Map(), queue = [...ids];
  await Promise.all(pages(ids.length).map(async () => {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    page.on('pageerror', (e) => console.log('ОШИБКА', e.message));
    for (let id = queue.shift(); id; id = queue.shift()) {
      const m = info.get(id), failed = await show(page, SCENE, { id, margin: 0.03 }), row = [];
      if (failed) { console.log(`${id}: ${failed}`); continue; }
      const { duration } = JSON.parse(fs.readFileSync(`src/body/moves/${id}.json`, 'utf8')), { az, el, at, dist } = (m?.views?.[nth] ?? m?.views?.[0])?.view ?? { az: 35, el: 12 };
      for (let i = 0; i < count; i++) { const t = (duration * i) / count; await page.evaluate((a) => window.shot(...a), [az, el, t, at, dist]); row.push([t, await page.screenshot()]); }
      cards.set(id, { title: `${m?.title ?? id} — ${duration.toFixed(1)} с`, row });
    }
    await page.close();
  }));
  const ok = ids.filter((id) => cards.has(id));
  for (let i = 0; i < ok.length; i += per) {
    const some = ok.slice(i, i + per), p = await browser.newPage({ viewport: { width: size * count, height: (size + 20) * some.length } });
    await p.setContent(`<body style="margin:0;background:#111;color:#fff;font:600 13px/20px sans-serif">${some.map((id) => `<div style="height:20px;overflow:hidden">&nbsp;${cards.get(id).title}</div><div style="display:flex;height:${size}px">${cards.get(id).row.map(([, b]) => `<img width=${size} height=${size} src="data:image/png;base64,${b.toString('base64')}">`).join('')}</div>`).join('')}`);
    const file = path.join(out, `${opt.name ?? 'strip'}-${1 + i / per}.png`); await p.screenshot({ path: file }); await p.close(); console.log(file, some.join(' '));
  }
} finally { await close(); }
