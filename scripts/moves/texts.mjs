// Вычитать тексты пачки рядом с описанием из каталога: node scripts/moves/texts.mjs <пакет или id…>
import fs from 'node:fs';
import { reader } from './lib/vite.mjs';

const args = process.argv.slice(2), packs = JSON.parse(fs.readFileSync('scripts/moves/packs.json', 'utf8')), ids = args.flatMap((a) => (packs[a] ? packs[a].map((n) => `n${n}`) : [a]));
const server = await reader(), [{ MOVES }, { EXTRA }, { SEED_EXERCISES }, { default: catalog }, { default: roles }] = await Promise.all(['body/moves/index.ts', 'data/extra.ts', 'data/catalog.ts', 'data/exercises.json', 'body/roles.json'].map((f) => server.ssrLoadModule(`/src/${f}`)));
await server.close();
const rows = new Map([...catalog.map((e) => [String(e[0]), [e[1], e[3], e[4], e[2]]]), ...EXTRA.map((e, i) => [String(90000 + i), [e[0], e[2], e[3], e[1]]]), ...SEED_EXERCISES.map((e) => [e.name, [e.name, e.equipment, e.howTo, e.groups]])]);
for (const id of ids) {
  const [key, m] = Object.entries(MOVES).find(([, x]) => x.id === id) ?? [];
  if (!m) { console.log(`\n■ ${id}: текстов нет ${rows.get(id.slice(1))?.[0] ?? ''}`); continue; }
  const [name, gear, how, groups] = rows.get(key) ?? [key, '', '', []], file = `src/body/moves/${id}.json`, d = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  console.log(`\n■ ${key} ${name} [${gear}] ${groups.join('+')}\n  каталог: ${how}\n  на картинке: ${m.alt}\n  ${m.views.map((v) => `${v.name} ${v.view.az}:${v.view.el}${v.view.at ? '*' : ''}`).join(' | ')} — ${m.beats.map((b) => `${b.text} (${b.phases.join(',')})`).join(' | ')}\n  работают: ${m.works.join(' / ')}`);
  m.tips.forEach((t, i) => console.log(`  ${i + 1}. ${t}`));
  if (d) console.log(`  ${d.duration.toFixed(1)} с, ${[...new Set(d.gear.map((g) => g.kind))].join(', ') || 'без снарядов'}; ${Object.entries(d.levels).filter(([, v]) => v >= 0.35).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}
process.exit(0);
