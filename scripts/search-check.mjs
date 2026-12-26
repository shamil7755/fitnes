// Проверка поиска без браузера: node scripts/search-check.mjs [запрос…]
import fs from 'node:fs';
import { reader } from './moves/lib/vite.mjs';

const server = await reader();
const [S, { CONCEPTS }, { TWINS }, { EXTRA }, { SEED_EXERCISES, GROUPS }, { moveOf }, { stillOf }, { PLANS, finder }] = await Promise.all(['data/search', 'data/words', 'data/twins', 'data/extra', 'data/catalog', 'body/moves/index', 'body/stills', 'data/plans'].map((f) => server.ssrLoadModule(`/src/${f}.ts`)));
await server.close();
const rows = [...SEED_EXERCISES.map((e) => [undefined, e.name, e.groups, e.equipment]), ...JSON.parse(fs.readFileSync('src/data/exercises.json', 'utf8')), ...EXTRA.map((r, i) => [90000 + i, ...r])];
rows.push([99000, 'Упражнения Кегеля', ['pelvic'], 'Без снаряда']);
const list = rows.map(([catalogId, name, groups, equipment], i) => ({ id: i + 1, catalogId, name, groups, equipment, howTo: '', custom: false })).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
const by = new Map(list.map((e) => [e.catalogId ?? e.name, e])), bad = [];
const find = (q, id = 'all') => { const r = S.search(list, id, q); return { ...r, all: [...r.top, ...r.rest] }; };
const must = (ok, text) => ok || bad.push(text);

if (process.argv.length > 2) {
  for (const q of process.argv.slice(2)) {
    const [text, id = 'all'] = q.split('@'), t = performance.now(), r = find(text, id), h = S.hints(list, id, text);
    console.log(`\n«${text}» ${id === 'all' ? '' : `в ${id} `}— ${r.all.length}${r.near ? ' (похожие)' : ''}, ${(performance.now() - t).toFixed(0)} мс\n  ${r.all.slice(0, 7).map((e) => e.name + (r.as.has(e.id) ? ` {${r.as.get(e.id)}}` : '')).join('; ')}\n  [${h.map((x) => x.label).join('] [')}]`);
  }
  process.exit();
}

// Готовые программы: каждое упражнение есть, не спрятано как повтор и с картинкой, в дне не повторяется.
const inPlan = finder(list);
for (const p of PLANS) for (const d of p.days) {
  must(new Set(d.items.map((x) => x[0])).size === d.items.length, `${p.name}, ${d.name}: упражнение дважды`);
  for (const [ref] of d.items) { const e = inPlan(ref); must(e, `${p.name}: нет упражнения ${ref}`); if (e) { must(!(ref in TWINS), `${p.name}: ${e.name} — повтор`); must(moveOf(e) || stillOf(e), `${p.name}: у «${e.name}» нет картинки`); } }
}
if (process.env.PLANS) for (const p of PLANS) for (const d of p.days) console.log(`${p.name} / ${d.name}: ${d.items.map(([r, t]) => inPlan(r)?.name + ' — ' + t).join('; ')}`);

for (const [a, b] of Object.entries(TWINS)) {
  const x = by.get(+a), y = by.get(b);
  must(x && y, `повтор ${a} → ${b}: нет такого`); if (!x || !y) continue;
  must(!(b in TWINS), `повтор ${a} → ${b}: тот сам повтор`);
  must(moveOf(y) || !moveOf(x), `${x.name} → ${y.name}: анимация есть только у спрятанного`);
  must(moveOf(y) || stillOf(y) || !stillOf(x), `${x.name} → ${y.name}: картинка есть только у спрятанного`);
  must(find(x.name).all.slice(0, 5).includes(y), `по «${x.name}» нет «${y.name}» среди первых пяти`);
}
for (const e of list) {
  if (e.catalogId in TWINS) continue;
  const r = find(e.name), at = (r.top.includes(e) ? r.top : r.rest).indexOf(e);
  must(at >= 0 && at < 5, `«${e.name}»: своё название на месте ${at + 1}`);
  for (const g of e.groups.filter((g) => GROUPS.some((x) => x.id === g))) if (e.id % 7 === 0) must(find('', g).all.includes(e), `${e.name}: пропало из ${g}`);
}
for (const c of CONCEPTS) {
  must(find(c.label).all.length > 0, `подсказка «${c.label}» ничего не находит`);
  must(!S.hints(list, 'all', c.label).some((h) => h.label === c.label), `подсказка «${c.label}» предлагает сама себя`);
  for (const s of c.says) must(find(s).all.some((e) => c.test(e.name.toLowerCase().replace(/ё/g, 'е'), e)), `«${s}» не приводит к «${c.label}»`);
}
// Каждая подсказка что-то находит и сужает список — на два шага вглубь.
let steps = 0;
for (const [q0, id] of [['', 'all'], ...CONCEPTS.map((c) => [c.label, 'all']), ...GROUPS.map((g) => ['', g.id]), ['де', 'all'], ['пле', 'all'], ['ганте', 'all'], ['жим г', 'all'], ['мах', 'shoulders']]) {
  const one = S.hints(list, id, q0);
  must(one.length <= 12, `«${q0}»: подсказок ${one.length}`);
  for (const h of one) {
    const n = find(h.q, id); steps++;
    must(n.all.length && !n.near, `«${q0}» → «${h.q}»: пусто`);
    const two = S.hints(list, id, h.q);
    must(two.length <= 12, `«${h.q}»: подсказок ${two.length}`);
    for (const k of two.slice(0, 4)) { const m = find(k.q, id); steps++; must(m.all.length && !m.near, `«${h.q}» → «${k.q}»: пусто`); }
  }
}
console.log(`упражнений ${list.length}, повторов ${Object.keys(TWINS).length}, понятий ${CONCEPTS.length}, шагов по подсказкам ${steps}`);
console.log(bad.length ? `НЕ ТАК: ${bad.length}\n${bad.slice(0, 60).join('\n')}` : 'ВСЁ РАБОТАЕТ');
process.exit(bad.length ? 1 : 0);
