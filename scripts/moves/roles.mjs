// Кто в упражнении главный, а кто помогает → src/body/roles.json: по нему считают подходы, вес и проценты на мышцу.
// Проверка — у каждого силового упражнения каталога есть роли, а коды мышц верные: node scripts/moves/roles.mjs
// Дописать или исправить: node scripts/moves/roles.mjs новые.json …, в файле { "номер": "chest|shoulders,triceps" } — слева от черты
// главные, справа помогающие; "-" — упражнение не силовое, хотя и стоит в силовом разделе. У пяти стартовых вместо номера — slug.
import fs from 'node:fs';
import { reader } from './lib/vite.mjs';

const file = 'src/body/roles.json';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const server = await reader(), load = (f) => server.ssrLoadModule(`/src/${f}`);
const [{ LOAD_GROUPS, SOFT }, { SEED_EXERCISES }, { EXTRA }, { default: catalog }] = await Promise.all(['body/works.ts', 'data/catalog.ts', 'data/extra.ts', 'data/exercises.json'].map(load));
await server.close();
const slugs = new Map(SEED_EXERCISES.map((e) => [e.slug, e.name])), rows = [...SEED_EXERCISES.map((e) => [e.name, e.name, e.groups]), ...catalog, ...EXTRA.map((r, i) => [90000 + i, ...r])], names = new Map(rows.map(([id, name]) => [String(id), name]));

const sort = (s) => s.split(',').filter(Boolean).sort((a, b) => LOAD_GROUPS.indexOf(a) - LOAD_GROUPS.indexOf(b)).join();
const all = new Map();
for (const [role, ids] of Object.entries(JSON.parse(fs.readFileSync(file, 'utf8')))) for (const id of ids) all.set(String(id), role);
for (const f of process.argv.slice(2)) for (const [id, role] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')))) all.set(slugs.get(id) ?? id, role === '-' ? role : role.split('|').map(sort).join('|'));

const bad = [];
for (const [id, role] of all) {
  const parts = role.split('|').map((x) => x.split(',').filter(Boolean)), own = parts.flat();
  if (role !== '-' && (parts.length !== 2 || !parts[0].length || new Set(own).size !== own.length || own.some((g) => !LOAD_GROUPS.includes(g)))) bad.push(`${id} ${names.get(id) ?? ''}: ${role}`);
  if (!names.has(id)) bad.push(`${id}: такого упражнения в каталоге нет`);
}
for (const [id, name, groups] of rows) if (!SOFT.includes(groups[0]) && !all.has(String(id))) bad.push(`${id} ${name}: ролей нет`);
if (bad.length) { console.error(bad.slice(0, 40).join('\n') + `\nОшибок: ${bad.length}`); process.exit(1); }

if (process.argv.length > 2) {
  const out = {}; // роли → номера: так файл втрое меньше
  for (const [id, role] of [...all].sort(([a], [b]) => a.localeCompare(b, 'ru', { numeric: true }))) (out[role] ??= []).push(/^\d+$/.test(id) ? Number(id) : id);
  fs.writeFileSync(file, `{\n${Object.entries(out).sort(([, a], [, b]) => b.length - a.length).map(([role, ids]) => `${JSON.stringify(role)}: ${JSON.stringify(ids)}`).join(',\n')}\n}\n`);
}
console.log(`Упражнений с ролями: ${all.size}, из них несиловых ${[...all.values()].filter((r) => r === '-').length}; ${(fs.statSync(file).size / 1024).toFixed(0)} КБ`);
