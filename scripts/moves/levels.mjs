// Какие мышцы и насколько работают в каждом упражнении с анимацией → src/body/levels.json: по нему Главная и итоги считают
// подходы и подсвечивают фигуру. Берёт levels из рассчитанных движений (src/body/moves/*.json).
// И у кого вообще есть показ → src/body/list.json: пакет → номер упражнения → имя показа (src/body/shows.ts).
// Запускать после того, как добавили или пересчитали упражнение: node scripts/moves/levels.mjs; с --check — только сверить.
import fs from 'node:fs';
import path from 'node:path';
import { reader } from './lib/vite.mjs';

const root = path.resolve(import.meta.dirname, '../..'), dir = path.join(root, 'src/body/moves');
const text = fs.readFileSync(path.join(root, 'src/body/muscles3d.ts'), 'utf8');
const from = text.indexOf('{', text.indexOf('MUSCLES_3D:')), MUSCLES = JSON.parse(text.slice(from, text.indexOf('\n};', from) + 2)); // мышца → [название, часть плоской фигуры]
const byPart = {};
for (const [m, [, part]] of Object.entries(MUSCLES)) (byPart[part] ??= []).push(m);

const all = {}, unknown = new Set();
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  const { levels = {} } = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), own = {}, part = {};
  for (const [key, v] of Object.entries(levels)) {
    const k = key.split('@')[0]; // правая и левая сторона — одна мышца
    if (MUSCLES[k]) own[k] = Math.max(own[k] ?? 0, v);
    else if (byPart[k]) part[k] = Math.max(part[k] ?? 0, v);
    else unknown.add(k);
  }
  const out = {};
  for (const [p, v] of Object.entries(part)) for (const m of byPart[p]) out[m] = v;
  Object.assign(out, own); // названа сама мышца — это точнее, чем часть тела
  all[f.slice(0, -5)] = out;
}
if (unknown.size) throw new Error('Неизвестные мышцы: ' + [...unknown].join(', '));

// Пара знаков на мышцу: которая по списку и уровень от 1 до 20 (шаг 0,05).
const used = Object.keys(MUSCLES).filter((m) => Object.values(all).some((l) => l[m] > 0)), SIGN = (i) => String.fromCharCode(i + 35 + (i + 35 >= 92 ? 1 : 0));
const moves = Object.fromEntries(Object.entries(all).map(([id, l]) => [id, used.flatMap((m, i) => (l[m] > 0 ? [SIGN(i) + SIGN(Math.max(1, Math.round(l[m] * 20)))] : [])).join('')]));

// Список показов: из текстов всех пакетов.
const server = await reader(), packs = fs.readdirSync(dir).filter((f) => f.endsWith('.ts') && !['index.ts', 'same.ts', 'types.ts'].includes(f)).map((f) => f.slice(0, -3)).sort();
const texts = await Promise.all(packs.map(async (p) => [p, (await server.ssrLoadModule(`/src/body/moves/${p}.ts`))[p]])), list = {}, home = new Map(), bad = [];
// Снаряды двух пакетов с одним именем: второй молча подменил бы первый.
const gears = fs.readdirSync(path.join(root, 'src/body/gear')).filter((f) => f.endsWith('.ts') && !['index.ts', 'stills.ts'].includes(f)), makers = new Map();
(await Promise.all(gears.map((f) => server.ssrLoadModule(`/src/body/gear/${f}`)))).forEach((m, i) => {
  for (const [name, own] of Object.entries(m)) if (/^[A-Z][A-Z0-9]+$/.test(name) && own && typeof own === 'object') for (const [kind, make] of Object.entries(own)) {
    if (typeof make !== 'function') continue;
    if (makers.has(kind) && makers.get(kind)[0] !== make) bad.push(`снаряд ${kind}: есть и в ${makers.get(kind)[1]}, и в ${gears[i]}`);
    makers.set(kind, [make, gears[i]]);
  }
});
await server.close();
for (const [pack, own] of texts) {
  if (!own) { bad.push(`${pack}.ts: список называется не так, как файл`); continue; }
  for (const [key, { id }] of Object.entries(own)) {
    if (home.has(key)) bad.push(`${key}: тексты и в ${home.get(key)}.ts, и в ${pack}.ts`);
    if (!(id in moves)) bad.push(`${key}: движение ${id} не рассчитано`);
    home.set(key, pack);
    (list[pack] ??= {})[key] = id;
  }
}
const said = new Set(Object.values(list).flatMap((own) => Object.values(own)));
for (const id of Object.keys(moves)) if (!said.has(id)) bad.push(`${id}: движение есть, а текстов нет`);
if (bad.length) throw new Error('Показы собраны не до конца:\n  ' + bad.join('\n  '));

const check = process.argv.includes('--check'), old = [];
for (const [name, data] of [['levels', { muscles: used, moves }], ['list', list]]) {
  const file = path.join(root, `src/body/${name}.json`), text = JSON.stringify(data) + '\n';
  if (check) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== text) old.push(`${name}.json`); } else fs.writeFileSync(file, text);
  console.log(`${name}.json: ${(Buffer.byteLength(text) / 1024).toFixed(0)} КБ`);
}
console.log(`Показов: ${said.size}, мышц: ${used.length}, снарядов: ${makers.size}`);
if (old.length) { console.error(`НЕТ: ${old.join(' и ')} не совпадает с показами — запустите node scripts/moves/levels.mjs`); process.exit(1); }
process.exit(0);
