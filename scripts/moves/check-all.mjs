// Проверить в собранном приложении сразу много упражнений (npx vite build && npx vite preview --port 5181):
//   node scripts/moves/check-all.mjs <папка> <имя движения или номер в каталоге …> [--webkit=2] [--jobs=4] [--times=1] [--more]
// Раздел и название находит сам, темы чередует; первые webkit упражнений проверяет ещё и в движке Safari.
// Упражнения одной темы идут подряд в одном браузере (по PART штук): каталог раскладывается один раз на всех, а не на каждое.
// Если браузер закрылся или завис, эти упражнения проверяются ещё раз (об этом сказано в строке); --more — продолжить прерванную проверку
// той же сборки: пропустить упражнения, у которых в папке уже лежит хороший протокол. Снимки и протокол каждой проверки — в своей папке.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { reader } from './lib/vite.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), [out, ...what] = args.filter((a) => !a.startsWith('--'));
const server = await reader();
const [{ MOVES }, { SAME }, { GROUPS, SEED_EXERCISES }, { EXTRA }] = await Promise.all(['body/moves/index', 'body/moves/same', 'data/catalog', 'data/extra'].map((f) => server.ssrLoadModule(`/src/${f}.ts`)));
await server.close();
const book = new Map([...SEED_EXERCISES.map((e) => [e.name, [e.name, e.groups]]), ...JSON.parse(fs.readFileSync('src/data/exercises.json', 'utf8')).map((r) => [String(r[0]), [r[1], r[2]]]), ...EXTRA.map((r, i) => [String(90000 + i), [r[0], r[1]]])]);
const byId = new Map(Object.entries(MOVES).map(([key, m]) => [m.id, key])), themes = ['night', 'day', 'ember', 'violet', 'rose'], bad = [];
const PART = 12, APP = fileURLToPath(new URL('./check-app.mjs', import.meta.url)), times = opt.times ?? '1';
const jobs = what.map((w, i) => {
  const key = byId.get(w) ?? w, e = book.get(key);
  if (!e || !(key in MOVES || SAME[key] in MOVES)) { bad.push(w); console.log(`НЕТ такого упражнения или анимации: ${w}`); return []; }
  const job = { dir: path.join(out, w), times, theme: themes[i % themes.length], engine: 'chrome', name: e[0], group: GROUPS.find((g) => g.id === e[1][0]).name };
  return i < (opt.webkit ?? 0) ? [job, { ...job, dir: `${job.dir}-webkit`, engine: 'webkit' }] : [job];
}).flat();
/** Что получилось с одним упражнением. */
const read = (text) => {
  const yes = (text.match(/^ДА/gm) ?? []).length, no = text.match(/^НЕТ.*/gm) ?? [], calm = text.includes('Ошибок в консоли нет') && !text.includes('СБОЙ');
  return { yes, no, calm, good: calm && !no.length && yes > 8, broke: !no.length && text.includes('СБОЙ') };
};
const again = [], tell = (j, text) => {
  const { yes, no, calm, good, broke } = read(text), why = calm ? '' : text.trim().split('\n').slice(-2).join(' ').slice(0, 400);
  if (broke && !j.second) { again.push({ ...j, second: why }); console.log(`--- ${j.group}: ${j.name} — ещё раз: ${why}`); return; }
  if (!good) bad.push(j.name);
  console.log(`${good ? 'ДА ' : 'НЕТ'} ${j.group}: ${j.name} (${j.theme}${j.engine === 'webkit' ? ', Safari' : ''}${j.second ? ', со второго раза' : ''}) — ${yes} ДА, ${no.length} НЕТ${good ? '' : `\n     ${no.join('; ')} ${why}`}`);
};
/** Проверить часть упражнений в одном браузере: о каждом рассказать сразу, как закончено. */
const run = (part, i) => new Promise((done) => {
  const list = path.join(out, `part-${i}.json`), left = new Map(part.map((j) => [j.dir, j]));
  for (const j of part) { fs.rmSync(j.dir, { recursive: true, force: true }); fs.mkdirSync(j.dir, { recursive: true }); }
  fs.writeFileSync(list, JSON.stringify(part));
  const p = spawn(process.execPath, [APP, '--many', list]), late = setTimeout(() => p.kill(), 240e3 + 60e3 * part.length);
  let line = '', rest = '';
  p.stderr.on('data', (d) => { rest += d; });
  p.stdout.setEncoding('utf8').on('data', (d) => {
    const all = (line + d).split('\n');
    line = all.pop();
    for (const dir of all) {
      const j = left.get(dir);
      if (j) { left.delete(dir); tell(j, fs.readFileSync(path.join(dir, 'log.txt'), 'utf8')); } else rest += `${dir}\n`;
    }
  });
  p.on('close', (code) => { clearTimeout(late); for (const j of left.values()) tell(j, `${rest}\nСБОЙ браузер закрылся раньше времени (${code})`); done(); });
});
// каталог у Safari — свой для каждого раздела, поэтому там каждое упражнение отдельно
const done = (j) => { try { return read(fs.readFileSync(path.join(j.dir, 'log.txt'), 'utf8')).good; } catch { return false; } }, todo = 'more' in opt ? jobs.filter((j) => !done(j)) : jobs;
if (todo.length < jobs.length) console.log(`Уже проверено раньше: ${jobs.length - todo.length}, осталось ${todo.length}`);
const parts = todo.filter((j) => j.engine === 'webkit').map((j) => [j]);
for (const theme of themes) { const own = todo.filter((j) => j.engine !== 'webkit' && j.theme === theme), n = Math.ceil(own.length / PART); for (let k = 0; k < n; k++) parts.push(own.filter((_, i) => i % n === k)); }
parts.sort((a, b) => b.length - a.length);
fs.mkdirSync(out, { recursive: true });
let next = 0;
const all = () => Promise.all(Array.from({ length: Number(opt.jobs ?? 4) }, async () => { while (next < parts.length) { const i = next++; await run(parts[i], i); } }));
await all();
if (again.length) { parts.push(...again.splice(0).map((j) => [j])); await all(); }
console.log(bad.length ? `\nНЕ ГОТОВО: ${bad.join('; ')}` : '\nВСЁ РАБОТАЕТ');
process.exit(bad.length ? 1 : 0);
