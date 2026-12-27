// Какие мышцы и насколько работают в каждом упражнении с анимацией → src/body/levels.json: по нему Главная и итоги считают
// подходы и подсвечивают фигуру. Берёт levels из рассчитанных движений (src/body/moves/*.json).
// Запускать после того, как добавили или пересчитали упражнение: node scripts/moves/levels.mjs
import fs from 'node:fs';
import path from 'node:path';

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
const file = path.join(root, 'src/body/levels.json');
fs.writeFileSync(file, JSON.stringify({ muscles: used, moves }) + '\n');
console.log(`Упражнений: ${Object.keys(moves).length}, мышц: ${used.length}, ${(fs.statSync(file).size / 1024).toFixed(0)} КБ`);
