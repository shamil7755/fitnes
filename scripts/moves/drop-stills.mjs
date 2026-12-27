// Упражнение получило анимацию — его неподвижная картинка больше не нужна: убрать запись из src/body/stills и пять файлов из public/stills.
//   node scripts/moves/drop-stills.mjs          (после levels.mjs: список анимаций берётся из src/body/list.json)
import fs from 'node:fs';
import path from 'node:path';
import { reader } from './lib/vite.mjs';

const root = path.resolve(import.meta.dirname, '../..'), dir = path.join(root, 'src/body/stills'), pics = path.join(root, 'public/stills');
const server = await reader(), [{ STILLS, STILL_SAME }, { moveOf }] = await Promise.all(['stills', 'shows'].map((f) => server.ssrLoadModule(`/src/body/${f}.ts`)));
await server.close();
const shown = (n) => !!moveOf({ catalogId: +n, name: '' }), extra = Object.keys(STILLS).filter(shown);
for (const [from, to] of Object.entries(STILL_SAME)) if (extra.includes(String(to)) && !shown(from)) { console.log(`${to}: оставляю, этой же картинкой пользуется ${from}`); extra.splice(extra.indexOf(String(to)), 1); }
const gone = new Set(extra), kept = new Set(Object.entries(STILLS).filter(([n]) => !gone.has(n)).map(([, s]) => s.id));
let lines = 0, files = 0;
for (const f of fs.readdirSync(dir)) {
  const file = path.join(dir, f), text = fs.readFileSync(file, 'utf8'), left = text.split('\n').filter((l) => { const n = /^ {2}(\d+): \{/.exec(l)?.[1], out = gone.has(n); if (out) lines++; return !out; }).join('\n');
  if (left !== text) fs.writeFileSync(file, left);
}
for (const n of extra) if (!kept.has(STILLS[n].id)) for (const f of fs.readdirSync(pics).filter((x) => x.replace(/-(night|day|ember|violet|rose)\.webp$/, '') === STILLS[n].id)) { fs.unlinkSync(path.join(pics, f)); files++; }
console.log(`Убрано картинок без движения: ${extra.length} (записей ${lines}, файлов ${files}), осталось ${Object.keys(STILLS).length - extra.length}`);
if (lines !== extra.length) { console.error('НЕТ: записей убрано не столько же — проверьте src/body/stills'); process.exit(1); }
process.exit(0);
