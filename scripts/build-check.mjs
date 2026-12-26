// Подбор упражнений без браузера: node scripts/build-check.mjs [show]
import fs from 'node:fs';
import { reader } from './moves/lib/vite.mjs';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const server = await reader();
const [B, { EXTRA }, { SEED_EXERCISES }, { TWINS }, { moveOf }, { stillOf }] = await Promise.all(['data/builder', 'data/extra', 'data/catalog', 'data/twins', 'body/moves/index', 'body/stills'].map((f) => server.ssrLoadModule(`/src/${f}.ts`)));
await server.close();
const rows = [...SEED_EXERCISES.map((e) => [undefined, e.name, e.groups, e.equipment]), ...JSON.parse(fs.readFileSync('src/data/exercises.json', 'utf8')), ...EXTRA.map((r, i) => [90000 + i, ...r])];
const all = rows.map(([catalogId, name, groups, equipment], i) => ({ id: i + 1, catalogId, name, groups, equipment, howTo: '', custom: false }));
const bad = [], must = (ok, t) => ok || bad.push(t), base = { kit: [], muscles: B.MUSCLES.map((m) => m.id), accent: [], days: 1, per: 1, sets: 3, picks: {}, goal: 'mass' };
const cases = { 'зал': { where: 'gym', kit: B.kitFor('gym') }, 'дома, ничего': { where: 'home' }, 'дома, мебель и бутылки': { where: 'home', kit: ['bottles', 'backpack', 'chair', 'sofa', 'table', 'door', 'mat'] }, 'дома, гантели и турник': { where: 'home', kit: ['dumbbells', 'bar', 'band', 'chair', 'mat'] }, 'улица': { where: 'street', kit: ['bar', 'dips', 'bench'], level: 'novice' } };
for (const [name, c] of Object.entries(cases)) for (const m of base.muscles) {
  const a = { ...base, ...c }, list = B.offers(all, m, a);
  if (process.argv[2]) console.log(`\n${name} / ${m} (${list.length}): ${list.slice(0, 13).map((e) => e.name).join('; ')}`);
  must(new Set(list).size === list.length, `${name}, ${m}: повтор в списке`);
  for (const e of list) { must(!(e.catalogId in TWINS), `${name}: ${e.name} — повтор`); must(!B.lacks(e, a).length, `${name}: ${e.name} не подходит`); }
  const pic = list.map((e) => !!(moveOf(e) || stillOf(e))); must(pic.lastIndexOf(true) < 0 || !pic.slice(0, Math.min(10, pic.filter(Boolean).length)).includes(false), `${name}, ${m}: без картинки раньше, чем с картинкой`);
  if (c.where === 'gym' && !['neck', 'adductors', 'traps', 'forearm'].includes(m)) must(list.length >= 20, `${name}, ${m}: всего ${list.length}`);
}
for (const m of ['yoga', 'pilates', 'stretch']) { const l = B.offers(all, m, { ...base, where: 'home', goal: m, kit: ['mat'] }); must(l.length >= 40, `${m}: ${l.length}`); if (process.argv[2]) console.log(`\n${m} (${l.length}): ${l.slice(0, 12).map((e) => e.name).join('; ')}`); }

// Каждый тренажёр: снят — его упражнений нет; что именно он убирает.
for (const id of B.kitFor('gym')) { const full = { ...base, where: 'gym', kit: B.kitFor('gym') }, less = { ...full, kit: full.kit.filter((x) => x !== id) }, gone = all.filter((e) => !(e.catalogId in TWINS) && !B.lacks(e, full).length && B.lacks(e, less).length); if (process.argv[2]) console.log(`\nнет «${id}» (${gone.length}): ${gone.slice(0, 14).map((e) => e.name).join('; ')}`); must(gone.length || ['band', 'mini', 'tube'].includes(id), `${id}: ничего не убирает`); }

// Чередование: просили одно, выбрали три — три тренировки, в каждой своё; кто выбран один раз, повторяется.
const g = { ...base, where: 'gym', kit: B.kitFor('gym'), muscles: ['quads', 'chest'] }, q = B.offers(all, 'quads', g).slice(0, 3).map((e) => e.id), ch = B.offers(all, 'chest', g).slice(0, 1).map((e) => e.id);
const r = B.assemble(all, { ...g, picks: { quads: q, chest: ch } });
must(r.days.length === 3 && r.days.every((d, i) => d.items.map((x) => x.e.id).join() === [q[i], ch[0]].join()), 'чередование по одному');
const r2 = B.assemble(all, { ...g, per: 2, picks: { quads: q, chest: ch } }); must(r2.days.length === 2 && r2.days[1].items.filter((x) => x.muscle === 'quads').map((x) => x.e.id).join() === [q[2], q[0]].join(), 'чередование по два');
// Сплит: каждая мышца ровно в одном дне, дней сколько просили.
for (const set of [base.muscles, ['quads', 'hams', 'triceps'], ['quads', 'hams', 'glutes', 'adductors', 'calves'], ['abs'], B.preset('all', 'any'), B.preset('top', 'any'), B.preset('low', 'woman')]) for (const days of [1, 2, 3, 4, 5]) {
  const d = B.splitDays({ ...base, muscles: set, days });
  must(d.length === Math.min(days, set.length) && d.flatMap((x) => x.muscles).sort().join() === [...set].sort().join() && d.every((x) => x.name), `сплит ${set}/${days}: ${JSON.stringify(d)}`);
  if (process.argv[2]) console.log(set.length, days, d.map((x) => x.name).join(' | '));
}
for (const minutes of [30, 45, 60, 90]) { const a = { ...base, where: 'gym', kit: B.kitFor('gym'), muscles: B.preset('all', 'any'), minutes }; if (process.argv[2]) console.log(minutes, 'мин →', B.perOf(a), 'на мышцу, выйдет', B.minutesOfDay(a, B.perOf(a) * 9)); }
console.log(bad.length ? `НЕ ТАК: ${bad.length}\n${[...new Set(bad)].slice(0, 60).join('\n')}` : 'ВСЁ РАБОТАЕТ'); process.exit(bad.length ? 1 : 0);
