// Готов ли пакет неподвижных картинок: node scripts/moves/still-ready.mjs <пакет>
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync, spawnSync } from 'node:child_process';
import { reader } from './lib/vite.mjs';

const [pack] = process.argv.slice(2), nums = JSON.parse(fs.readFileSync('scripts/moves/still-packs.json', 'utf8'))[pack], bad = [];
const say = (ok, text) => { console.log(ok ? 'ДА ' : 'НЕТ', text); if (!ok) bad.push(text); };
const tsc = spawnSync(process.execPath, [path.join(path.dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin/tsc'), '--noEmit', '-p', '.'], { encoding: 'utf8' });
say(!tsc.status, `код без ошибок${tsc.status ? `\n${tsc.stdout.slice(0, 2000)}` : ''}`);
const server = await reader();
const [{ STILLS }, { EXTRA }] = await Promise.all(['body/stills', 'data/extra'].map((f) => server.ssrLoadModule(`/src/${f}.ts`)));
await server.close();
const names = new Map([...JSON.parse(fs.readFileSync('src/data/exercises.json', 'utf8')).map((r) => [r[0], r[1]]), ...EXTRA.map((r, i) => [90000 + i, r[0]])]);
const themes = [...fs.readFileSync('src/data/settings.ts', 'utf8').matchAll(/\{ id: '(\w+)', name: '[^']+', bg:/g)].map((m) => m[1]);
for (const n of nums) {
  const m = STILLS[n], wrong = [];
  if (!m) { say(false, `${n} — ${names.get(n)}: нет записи`); continue; }
  if (!m.alt || m.alt.length < 25 || m.alt.length > 200 || /[a-z]/i.test(m.alt.replace(/TRX|EZ|BOSU/g, ''))) wrong.push('описание alt: одно русское предложение, 25–200 знаков');
  const pose = `.stills/${m.id}.json`;
  for (const t of themes) {
    const p = `public/stills/${m.id}-${t}.webp`;
    if (!fs.existsSync(p)) wrong.push(`нет картинки ${t}`);
    else if (fs.existsSync(pose) && fs.statSync(p).mtimeMs < fs.statSync(pose).mtimeMs) wrong.push(`картинка ${t} старее позы`);
    else if (fs.statSync(p).size < 5000) wrong.push(`картинка ${t} почти пустая`);
  }
  say(!wrong.length, `${n} — ${names.get(n)}${wrong.length ? `: ${wrong.join('; ')}` : ''}`);
}
const changed = execFileSync('git', ['status', '--short', '--untracked-files=all'], { encoding: 'utf8' }).trim();
console.log(changed ? `не сохранено в git:\n${changed.slice(0, 1500)}` : 'всё сохранено в git');
console.log(bad.length ? `\nНЕ ГОТОВО: ${bad.length}` : '\nГОТОВО');
process.exit(bad.length ? 1 : 0);
