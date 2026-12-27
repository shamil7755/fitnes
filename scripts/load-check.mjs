// Нагрузка на мышцы без браузера: одно правило для подходов, веса и процентов. node scripts/load-check.mjs
import { reader } from './moves/lib/vite.mjs';
const el = () => ({ style: {}, dataset: {}, setAttribute() {}, append() {}, classList: { add() {}, remove() {} }, addEventListener() {} });
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window ??= globalThis;
globalThis.addEventListener ??= () => {};
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
globalThis.document ??= { documentElement: el(), body: el(), head: el(), createElement: el, addEventListener() {}, querySelector: () => null, visibilityState: 'visible' };
globalThis.Audio ??= class { setAttribute() {} addEventListener() {} play() { return Promise.resolve(); } pause() {} load() {} };
const server = await reader();
const [H, W, { SEED_EXERCISES }, { EXTRA }, S, ST, D, { default: catalog }] = await Promise.all(['data/history.ts', 'body/works.ts', 'data/catalog.ts', 'data/extra.ts', 'data/say.ts', 'data/stats.ts', 'data/dates.ts', 'data/exercises.json'].map((f) => server.ssrLoadModule(`/src/${f}`)));
await server.close();

const rows = [...SEED_EXERCISES.map((e) => [undefined, e.name, e.groups, e.equipment]), ...catalog, ...EXTRA.map((r, i) => [90000 + i, ...r])];
const all = rows.map(([catalogId, name, groups, equipment], i) => ({ id: i + 1, catalogId, name, groups, equipment, howTo: '', custom: false })), byId = new Map(all.map((e) => [e.id, e])), byName = new Map(all.map((e) => [e.name, e]));
const bad = [], must = (ok, t) => ok || bad.push(t), few = (l) => `${l.slice(0, 5).map((e) => e.name).join('; ')}${l.length > 5 ? ` и ещё ${l.length - 5}` : ''}`;
const now = D.today(), set = (name, reps, weight, more) => ({ id: Math.random(), exerciseId: byName.get(name).id, date: now, reps, weight, comment: '', createdAt: 0, ...more });
const book = (sets, body) => ({ sets, kegel: [], byId, measures: [], workouts: [], on: () => body }), total = (l) => l.reduce((n, r) => n + r.kg, 0);

// Правило: главной — целый подход, помогающей — половина, вес делится в той же доле.
let b = book([set('Жим штанги лёжа', 1, 100)]), text = H.loadOn(b, b.sets).map((r) => `${r.group} ${r.sets} ${r.kg}`).sort().join(', ');
must(text === 'chest 1 50, shoulders 0.5 25, triceps 0.5 25', `жим лёжа 1×100: ${text}`);
const front = H.partLoad(b, b.sets, 'front_deltoids'), back = H.partLoad(b, b.sets, 'back_deltoids');
must(front.sets === 0.5 && front.kg === 25 && !back.sets, `дельты в жиме лёжа: спереди ${front.kg} кг, сзади ${back.kg} кг`);
const mix = [set('Жим штанги лёжа', 8, 80), set('Приседания со штангой на плечах', 5, 100), set('Подтягивания', 8, 10), set('Планка', 0, 0, { sec: 60 }), set('Жим штанги лёжа', 10, 40, { warm: true }), set('Поза голубя', 0, 0, { sec: 60 })];
b = book(mix, 80);
must(Math.abs(total(H.loadOn(b, mix)) - H.kgOf(b, mix)) < 1e-6, `по мышцам ${total(H.loadOn(b, mix))} кг, поднято ${H.kgOf(b, mix)} кг`);
// Обычная неделя — среднее по неделям с тренировками; раньше не занимались — сравнивать не с чем.
b = book([...[4, 3, 1].map((w) => ({ ...set('Жим штанги лёжа', 10, 100), date: D.addDays(now, -7 * w) })), set('Жим штанги лёжа', 10, 150)]);
must(H.usualWeek(b).get('chest') === 500, `обычная неделя груди: ${H.usualWeek(b).get('chest')}`);
must(!H.usualWeek(book([set('Жим штанги лёжа', 10, 100)])).size, 'обычная неделя без прошлых записей');
must([0.5, 1, 3.5, 5, 21].map(S.setsText).join() === '0,5 подхода,1 подход,3,5 подхода,5 подходов,21 подход', `склонение: ${[0.5, 1, 3.5, 5, 21].map(S.setsText)}`);

// Каталог: у каждого силового есть главная мышца, несиловые подходов не дают, а фигура и числа говорят одно и то же.
const strong = all.filter(W.isStrength), soft = all.filter((e) => !W.isStrength(e)), lit = (e, g) => W.GROUP_MUSCLES[g].some((m) => (W.worksOf(e)[m] ?? 0) >= 0.4);
let l = strong.filter((e) => !Object.values(W.sharesOf(e)).includes(1)); must(!l.length, `без главной мышцы: ${few(l)}`);
l = soft.filter((e) => Object.keys(W.sharesOf(e)).length); must(!l.length, `несиловые с подходами: ${few(l)}`);
l = strong.filter((e) => W.LOAD_GROUPS.some((g) => !!W.sharesOf(e)[g] !== lit(e, g))); must(!l.length, `фигура и числа расходятся: ${few(l)}`);
// Раздел каталога говорит то же, что фигура: первой стоит главная мышца, и ни одна главная не пропущена. «Внутренняя и внешняя поверхность бедра» — и для отведения, где главные ягодицы.
const own = (e) => [...new Set(e.groups.map((g) => ({ obliques: 'abs', abductors: 'glutes' })[g] ?? g))].filter((g) => W.LOAD_GROUPS.includes(g)), mains = (e) => W.LOAD_GROUPS.filter((g) => W.sharesOf(e)[g] === 1);
l = strong.filter((e) => own(e).length && !mains(e).includes(own(e)[0]) && !(own(e)[0] === 'adductors' && mains(e).includes('glutes'))); must(!l.length, `первый раздел — не главная мышца: ${few(l)}`);
l = strong.filter((e) => own(e).length && mains(e).some((g) => !own(e).includes(g) && !(g === 'glutes' && own(e).includes('adductors')))); must(!l.length, `главной мышцы нет в разделах: ${few(l)}`);
for (const name of ['Поза голубя', 'Ходьба']) { b = book([set(name, 0, 0, { sec: 600 })]); must(H.mainGroups(b, b.sets).length && Object.keys(ST.muscleLevels(b.sets, byId)).length, `${name}: день без названия или без подсветки`); }

console.log(bad.length ? bad.join('\n') + `\nОшибок: ${bad.length}` : `Нагрузка считается верно: силовых ${strong.length}, несиловых ${soft.length}`);
process.exit(bad.length ? 1 : 0);
