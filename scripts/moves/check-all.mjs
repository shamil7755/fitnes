// Проверить в собранном приложении сразу много упражнений (npx vite build && npx vite preview --port 5181):
//   node scripts/moves/check-all.mjs <папка> <имя движения или номер в каталоге …> [--webkit=2] [--jobs=4] [--times=1]
// Раздел и название находит сам, темы чередует; первые webkit упражнений проверяет ещё и в движке Safari.
// Снимки и протокол каждой проверки — в своей папке.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { reader } from './lib/vite.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), [out, ...what] = args.filter((a) => !a.startsWith('--'));
const server = await reader();
const [{ MOVES }, { SAME }, { GROUPS, SEED_EXERCISES }, { EXTRA }] = await Promise.all(['body/moves/index', 'body/moves/same', 'data/catalog', 'data/extra'].map((f) => server.ssrLoadModule(`/src/${f}.ts`)));
await server.close();
const book = new Map([...SEED_EXERCISES.map((e) => [e.name, [e.name, e.groups]]), ...JSON.parse(fs.readFileSync('src/data/exercises.json', 'utf8')).map((r) => [String(r[0]), [r[1], r[2]]]), ...EXTRA.map((r, i) => [String(90000 + i), [r[0], r[1]]])]);
const byId = new Map(Object.entries(MOVES).map(([key, m]) => [m.id, key])), themes = ['night', 'day', 'ember', 'violet', 'rose'], bad = [];
const jobs = what.map((w, i) => {
  const key = byId.get(w) ?? w, e = book.get(key);
  if (!e || !(key in MOVES || SAME[key] in MOVES)) { bad.push(w); console.log(`НЕТ такого упражнения или анимации: ${w}`); return []; }
  const job = { dir: path.join(out, w), theme: themes[i % themes.length], engine: 'chrome', name: e[0], group: GROUPS.find((g) => g.id === e[1][0]).name };
  return i < (opt.webkit ?? 0) ? [job, { ...job, dir: `${job.dir}-webkit`, engine: 'webkit' }] : [job];
}).flat();
const run = async ({ dir, theme, engine, name, group }) => {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const text = await new Promise((done) => execFile(process.execPath, ['scripts/moves/check-app.mjs', dir, theme, engine, group, name, opt.times ?? '1'], { timeout: 240000, maxBuffer: 1e8 }, (e, a, b) => done(`${a}${b}${e ? `\nСБОЙ ${e.message.slice(0, 300)}` : ''}`)));
  fs.writeFileSync(path.join(dir, 'log.txt'), text);
  const yes = (text.match(/^ДА/gm) ?? []).length, no = text.match(/^НЕТ.*/gm) ?? [], calm = text.includes('Ошибок в консоли нет') && !text.includes('СБОЙ'), good = calm && !no.length && yes > 8;
  if (!good) bad.push(name);
  console.log(`${good ? 'ДА ' : 'НЕТ'} ${group}: ${name} (${theme}${engine === 'webkit' ? ', Safari' : ''}) — ${yes} ДА, ${no.length} НЕТ${good ? '' : `\n     ${no.join('; ')} ${calm ? '' : text.trim().split('\n').slice(-2).join(' ').slice(0, 400)}`}`);
};
await Promise.all(Array.from({ length: Number(opt.jobs ?? 4) }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await run(j); }));
console.log(bad.length ? `\nНЕ ГОТОВО: ${bad.join('; ')}` : '\nВСЁ РАБОТАЕТ');
process.exit(bad.length ? 1 : 0);
