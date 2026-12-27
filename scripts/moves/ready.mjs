// Готово ли упражнение к выпуску: node scripts/moves/ready.mjs <id …>
// Проверяет код (tsc), столкновения (clash), не обрезает ли показ край кадра (frame), рывки в один кадр (twitch — только подсказка), тексты, картинки, замыкается ли повтор и не тронуты ли чужие файлы.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFile, execFileSync } from 'node:child_process';
import { reader } from './lib/vite.mjs';

const ids = process.argv.slice(2), need = createRequire(import.meta.url), bad = [];
const say = (ok, text) => { console.log(ok ? 'ДА ' : 'НЕТ', text); if (!ok) bad.push(text); };
const run = (args) => new Promise((done) => execFile(process.execPath, args, { maxBuffer: 1e8 }, (e, out, err) => done({ ok: !e, text: (out + err).trim() })));
const [types, hits, seen, twitch] = await Promise.all([run([path.join(path.dirname(need.resolve('typescript/package.json')), 'bin/tsc'), '--noEmit', '-p', '.']), ...['clash', 'frame', 'twitch'].map((name) => (ids.length ? run([`scripts/moves/${name}.mjs`, ...ids]) : { ok: true, text: '' }))]);
say(types.ok, `код без ошибок${types.ok ? '' : `\n${types.text.slice(0, 3000)}`}`);
console.log(hits.text);
if (!twitch.ok) console.log(`Посмотрите рывки в один кадр (у ударов, прыжков и бросков бывают по делу):\n${twitch.text}`);
say(seen.ok, `всё помещается в кадр${seen.ok ? '' : `\n${seen.text}`}`);

const server = await reader();
const { MOVES } = await server.ssrLoadModule('/src/body/moves/index.ts');
await server.close();
const list = JSON.parse(fs.readFileSync('src/data/exercises.json', 'utf8')), names = new Map(list.map((e) => [String(e[0]), e[1]]));
const themes = [...fs.readFileSync('src/data/settings.ts', 'utf8').matchAll(/\{ id: '(\w+)', name: '[^']+', bg:/g)].map((m) => m[1]);
for (const id of ids) {
  const own = Object.entries(MOVES).filter(([, m]) => m.id === id), file = `src/body/moves/${id}.json`;
  if (!own.length || !fs.existsSync(file)) { say(false, `${id}: ${own.length ? 'движение не рассчитано' : 'нет текстов в src/body/moves'}`); continue; }
  const [key, m] = own[0], move = JSON.parse(fs.readFileSync(file, 'utf8')), n = move.joints.length, wrong = [];
  const known = new Set(move.phases.map((p) => p.id)), told = new Set(m.beats.flatMap((b) => b.phases));
  if (m.views.length !== 3 || m.views[0].name !== 'Общий вид') wrong.push('нужно три ракурса, первый — «Общий вид»');
  if (m.tips.length !== 5) wrong.push(`советов ${m.tips.length}, а нужно 5`);
  if (m.tips.some((t) => t.length > 170)) wrong.push('совет длиннее 170 знаков');
  for (const p of told) if (!known.has(p)) wrong.push(`в подписях есть отрезок ${p}, а в движении нет`);
  for (const p of known) if (!told.has(p)) wrong.push(`отрезок ${p} не попал ни в одну подпись`);
  if (Math.abs(move.phases.at(-1).to - move.duration) > 1e-3) wrong.push('отрезки не закрывают весь повтор');
  // конец повтора должен плавно переходить в начало: последний шаг не больше самого быстрого внутри
  const keys = new Int16Array(Uint8Array.from(Buffer.from(move.keys, 'base64')).buffer), q = (i, k) => [0, 1, 2, 3].map((e) => keys[(i * n + k) * 4 + e] / 32767);
  const step = (a, b) => Math.max(0, ...move.joints.map((_, k) => 2 * Math.acos(Math.min(1, Math.abs(q(a, k).reduce((s, v, e) => s + v * q(b, k)[e], 0)))) * 180 / Math.PI));
  const inside = Math.max(...Array.from({ length: move.count - 1 }, (_, i) => step(i, i + 1))), last = step(move.count - 1, 0);
  if (last > Math.max(2, inside * 1.2)) wrong.push(`повтор не замыкается: ${last.toFixed(1)}° между последним и первым кадром`);
  for (const t of themes) { const p = `public/moves/${id}-${t}.webp`; if (!fs.existsSync(p)) wrong.push(`нет картинки ${t}`); else if (fs.statSync(p).mtimeMs < fs.statSync(file).mtimeMs) wrong.push(`картинка ${t} старее движения`); }
  say(!wrong.length, `${id} — ${names.get(key) ?? key}, ${move.duration.toFixed(1)} с, самый большой поворот сустава за кадр ${inside.toFixed(1)}°${wrong.length ? `: ${wrong.join('; ')}` : ''}`);
}
const changed = execFileSync('git', ['status', '--short', '--untracked-files=all'], { encoding: 'utf8' }).trim();
console.log(changed ? `не сохранено в git:\n${changed}` : 'всё сохранено в git');
console.log(bad.length ? `\nНЕ ГОТОВО: ${bad.length}` : '\nГОТОВО');
process.exit(bad.length ? 1 : 0);
