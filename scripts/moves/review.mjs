// Листы для быстрой проверки готовой пачки: node scripts/moves/review.mjs <папка> <id …|пакет> [--size=300] [--per=4]
// На каждое упражнение — название и две строки по три ракурса: начало повтора и самая далёкая от него поза. На листе — четыре упражнения.
import fs from 'node:fs';
import path from 'node:path';
import { studio } from './lib/serve.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), size = Number(opt.size ?? 300), per = Number(opt.per ?? 4);
const packs = JSON.parse(fs.readFileSync('scripts/moves/packs.json', 'utf8')), [out, ...rest] = args.filter((a) => !a.startsWith('--'));
const ids = rest.flatMap((a) => (packs[a] ? packs[a].map((n) => `n${n}`) : [a])).filter((id) => fs.existsSync(`src/body/moves/${id}.json`) || console.log(`${id}: движения нет`));
fs.mkdirSync(out, { recursive: true });
/** Время кадра, больше всего не похожего на первый. */
const far = (id) => {
  const m = JSON.parse(fs.readFileSync(`src/body/moves/${id}.json`, 'utf8')), n = m.joints.length, keys = new Int16Array(Uint8Array.from(Buffer.from(m.keys, 'base64')).buffer);
  let best = 0, at = 0;
  for (let i = 1; i < m.count; i++) {
    let sum = 0;
    for (let k = 0; k < n; k++) { let d = 0; for (let e = 0; e < 4; e++) d += (keys[k * 4 + e] * keys[(i * n + k) * 4 + e]) / 32767 ** 2; sum += 1 - Math.min(1, Math.abs(d)); }
    if (m.path) sum += Math.hypot(...m.path[i].map((v, e) => v - m.path[0][e]));
    if (sum > best) { best = sum; at = i; }
  }
  return (at / m.count) * m.duration;
};
const { server, browser, page: SCENE, close } = await studio();
try {
  const [{ MOVES }, { default: catalog }] = await Promise.all(['/src/body/moves/index.ts', '/src/data/exercises.json'].map((f) => server.ssrLoadModule(f))), names = new Map(catalog.map((e) => [String(e[0]), e[1]]));
  const info = new Map(Object.entries(MOVES).map(([key, m]) => [m.id, { ...m, title: `${key} ${names.get(key) ?? key}` }])), cards = new Map(), queue = [...ids];
  await Promise.all([1, 2, 3].map(async () => {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    page.on('pageerror', (e) => console.log('ОШИБКА', e.message));
    for (let id = queue.shift(); id; id = queue.shift()) {
      const m = info.get(id), rows = [];
      await page.goto(`${SCENE}?id=${id}&theme=&margin=0.03`);
      await page.waitForFunction(() => window.ready || window.failed, null, { timeout: 90000 });
      const failed = await page.evaluate(() => window.failed);
      if (failed) { console.log(`${id}: ${failed}`); continue; }
      for (const t of [0, far(id)]) { const row = []; for (const { view: { az, el, at, dist } } of m?.views ?? [{ view: { az: 35, el: 12 } }, { view: { az: 90, el: 6 } }, { view: { az: 0, el: 6 } }]) { await page.evaluate((a) => window.shot(...a), [az, el, t, at, dist]); row.push(await page.screenshot()); } rows.push(row); }
      cards.set(id, { title: m?.title ?? id, rows });
    }
    await page.close();
  }));
  const ok = ids.filter((id) => cards.has(id));
  for (let i = 0; i < ok.length; i += per) {
    const p = await browser.newPage({ viewport: { width: size * 6 + 12, height: (size * 2 + 26) * Math.ceil(Math.min(per, ok.length - i) / 2) } });
    await p.setContent(`<body style="margin:0;background:#111;color:#fff;font:600 15px/26px sans-serif;display:grid;grid-template-columns:1fr 1fr;column-gap:12px">${ok.slice(i, i + per).map((id) => `<div><div style="height:26px;overflow:hidden">&nbsp;${cards.get(id).title}</div>${cards.get(id).rows.map((r) => `<div style="display:flex;height:${size}px">${r.map((b) => `<img width=${size} height=${size} src="data:image/png;base64,${b.toString('base64')}">`).join('')}</div>`).join('')}</div>`).join('')}`);
    const file = path.join(out, `${opt.name ?? 'review'}-${1 + i / per}.png`); await p.screenshot({ path: file }); await p.close(); console.log(file, ok.slice(i, i + per).join(' '));
  }
} finally { await close(); }
