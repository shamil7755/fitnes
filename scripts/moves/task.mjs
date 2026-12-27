// Задание помощнику: node scripts/moves/task.mjs <пакет> [--done]
// Печатает упражнения пакета (scripts/moves/packs.json): номер, название, снаряд, описание, мышцы, есть ли готовая поза для картинки
// и какие похожие движения уже сделаны — их расчёт можно взять за основу. --done — только чего ещё не хватает.
import fs from 'node:fs';
import path from 'node:path';
import { reader } from './lib/vite.mjs';

const [pack] = process.argv.slice(2).filter((a) => !a.startsWith('--')), left = process.argv.includes('--done'), list = JSON.parse(fs.readFileSync('scripts/moves/packs.json', 'utf8'))[pack];
if (!list) throw new Error(`нет пакета ${pack}`);
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const server = await reader(), load = (f) => server.ssrLoadModule(`/src/${f}`);
const [{ MOVES }, { STILLS }, { SEED_EXERCISES }, { EXTRA }, { default: catalog }, { default: roles }] = await Promise.all(['body/moves/index.ts', 'body/stills.ts', 'data/catalog.ts', 'data/extra.ts', 'data/exercises.json', 'body/roles.json'].map(load));
await server.close();
const rows = new Map([...SEED_EXERCISES.map((e) => [e.name, { name: e.name, groups: e.groups, gear: '', about: '' }]), ...catalog.map(([n, name, groups, gear, about]) => [String(n), { name, groups, gear, about }]), ...EXTRA.map((r, i) => [String(90000 + i), { name: r[0], groups: r[1], gear: r[2], about: r[3] }])]);
const role = new Map(Object.entries(roles).flatMap(([r, ids]) => ids.map((n) => [String(n), r])));
// где лежит расчёт: файл пакета, в котором есть строка '<id>'
const files = fs.readdirSync('scripts/moves').filter((f) => f.endsWith('.mjs') && !f.startsWith('_')).map((f) => [f, fs.readFileSync(path.join('scripts/moves', f), 'utf8')]);
const home = (id) => files.find(([f, t]) => f === `${id}.mjs` || (t.includes('export const moves') && t.includes(`'${id}'`)))?.[0] ?? '?', pose = (n) => files.find(([f, t]) => f.startsWith('still-') && new RegExp(`['"]?s?${n}['"]?\\s*[:(]`).test(t))?.[0];
const words = (s) => new Set(s.toLowerCase().replace(/ё/g, 'е').split(/[^а-яa-z0-9]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 6)));
const done = Object.entries(MOVES).map(([key, m]) => { const e = rows.get(key); return e && { id: m.id, name: e.name, gear: e.gear, groups: e.groups, w: words(e.name) }; }).filter(Boolean);
console.log(`Пакет ${pack}: ${list.length} упражнений. id движения — n<номер>, файлы: scripts/moves/${pack}.mjs, src/body/moves/${pack}.ts, src/body/gear/${pack}.ts\n`);
for (const n of list) {
  const e = rows.get(String(n)), have = MOVES[n]; if (left && have) continue;
  const w = words(e.name), near = done.map((d) => ({ d, k: [...w].filter((x) => d.w.has(x)).length * 2 + (d.gear === e.gear ? 1 : 0) + (d.groups[0] === e.groups[0] ? 0.5 : 0) })).filter((x) => x.k >= 2).sort((a, b) => b.k - a.k).slice(0, 4);
  console.log(`n${n} — ${e.name}${have ? '  [ГОТОВО]' : ''}\n   снаряд: ${e.gear || '—'}; мышцы: ${role.get(String(n)) ?? e.groups.join()}${STILLS[n] ? `; поза для картинки: ${pose(n) ?? 'still-*.mjs'}` : ''}\n   ${e.about}\n   похожие: ${near.map(({ d }) => `${d.id} «${d.name}» (${home(d.id)})`).join('; ') || '—'}\n`);
}
process.exit(0);
