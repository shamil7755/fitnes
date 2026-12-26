// Какие упражнения остались без анимации: node scripts/moves/still-list.mjs [раздел …] — «номер название | снаряд» по разделам.
// Не показывает те, у которых анимация есть, повторяет другую (same.ts), запланирована (TASKS.md) или уже есть неподвижная картинка.
import fs from 'node:fs';
import { reader } from './lib/vite.mjs';

const want = process.argv.slice(2), server = await reader();
const [{ MOVES }, { SAME }, { GROUPS }, { EXTRA }, { STILLS }] = await Promise.all(['body/moves/index', 'body/moves/same', 'data/catalog', 'data/extra', 'body/stills'].map((f) => server.ssrLoadModule(`/src/${f}.ts`)));
await server.close();
const all = [...JSON.parse(fs.readFileSync('src/data/exercises.json', 'utf8')), ...EXTRA.map((r, i) => [90000 + i, ...r])];
const plan = new Set([...fs.readFileSync('scripts/moves/TASKS.md', 'utf8').matchAll(/(?:^|· )(\d+) (?:[a-z]|—|same)/gm)].map((m) => +m[1]));
let sum = 0;
for (const g of GROUPS) {
  const own = all.filter((r) => r[2][0] === g.id), left = own.filter(([k]) => !MOVES[k] && !SAME[k] && !plan.has(k)), n = Math.ceil(left.length * 0.3);
  if (!own.length || (want.length && !want.includes(g.id))) continue;
  sum += n;
  console.log(`\n## ${g.id} ${g.name}: всего ${own.length}, без анимации ${left.length}, 30 % = ${n}, с картинкой ${left.filter(([k]) => STILLS[k]).length}`);
  if (want.length) for (const r of left) if (!STILLS[r[0]]) console.log(`${r[0]} ${r[1]} | ${r[3]}`);
}
console.log(`\nвсего 30 %: ${sum}`);
