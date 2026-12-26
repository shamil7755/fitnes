// Пилатес лёжа на спине: спина правда лежит на коврике — столько, сколько должна, — остальное округляется и поднимается.
// Голова — к −z, лицом вверх; z = 0 — тазобедренные суставы: таз по коврику не скользит.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { SIDES, at, elbowTo, facing, flip, flipQ, sign } from './body.mjs';
import { minimize } from './solve.mjs';

const UP = V(0, 1, 0);

/** Полосы спины снизу вверх: [название, от, до (высота тела в покое, м), насколько вдавлены в коврик, мм]. */
const BANDS = [
  ['ягодицы', 0.72, 0.79, 5], ['таз', 0.79, 0.85, 6], ['крестец', 0.85, 0.91, 5], ['поясница', 0.91, 0.96, 2], ['поясница', 0.96, 1.01, 2], ['поясница', 1.01, 1.06, 2],
  ['рёбра', 1.06, 1.11, 3], ['рёбра', 1.11, 1.16, 4], ['лопатки', 1.16, 1.21, 4], ['лопатки', 1.21, 1.26, 4], ['плечи', 1.26, 1.31, 3], ['плечи', 1.31, 1.37, 2], ['затылок', 1.46, 1.62, 4],
];
const HEAD = BANDS.length - 1;
/** Часть каждой второй-третьей точки: для касания хватает, а считается быстрее. */
const thin = (part, k = 3) => {
  const ids = part.ids.filter((_, i) => i % k === 0), take = (a, n) => { const o = new a.constructor(ids.length * n); for (let i = 0; i < ids.length; i++) for (let e = 0; e < n; e++) o[i * n + e] = a[i * k * n + e]; return o; };
  return { ids, P: take(part.P, 3), N: take(part.N, 3), J: take(part.J, 4), W: take(part.W, 4) };
};
const strips = (b) => (b.part.strips ??= BANDS.map(([, a, c]) => thin(b.fig.select(/^(pelvis|spine|scapula|clavicle|thigh|neck|head|upper_arm)/, (p, n) => n[2] < -0.3 && p[1] >= a && p[1] < c && Math.abs(p[0]) < 0.13))));
/** Насколько каждая полоса спины выше пола, мм. */
export const heights = (b, world = b.world()) => strips(b).map((p) => { const P = b.surface(p, world); let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]); return m * 1000; });

/** Ягодицы и бёдра снизу: на них сидят, когда таз поднят. */
const seat = (b) => (b.part.seatPart ??= thin(b.fig.select(/^(pelvis|thigh)/, (p) => p[1] > 0.45 && p[1] < 1.0)));
/**
 * Лечь: down — какие полосы спины лежат (по списку выше, 0…1), spine и neck — желаемый изгиб, ° по суставам. Наклон таза, высота и изгиб подбираются так, чтобы
 * лежащее касалось коврика (top — его верх, м), а поднятое держало свой изгиб. stiff — насколько твёрдо держится изгиб. rest — затылок лежит: шея подбирается.
 * lean — [наклон таза, °, насколько твёрдо он держится]: нужен, когда таз сам отрывается от коврика. from — с какой позы начинать подбор.
 * legs() — поставить ноги, если они лежат на коврике, а таз двигается: тогда и место таза задают они (hold).
 */
export function lay(b, { top, down, spine, neck = [0, 0, 0], stiff = 0.5, rest = false, lean = [-97, 0], from, legs }) {
  const w = (k) => (typeof down === 'function' ? down(k) : down[k] ?? 0), sink = BANDS.map((v) => v[3]), part = lean[1] ? seat(b) : null;
  const put = (x) => { b.pitch = x[0]; b.shift.y = x[1] / 1000; b.spine = { ...b.spine, flexion: x.slice(2, 7) }; b.neck = { ...b.neck, flexion: neck.map((v) => v + x[7]) }; legs?.(); };
  const x0 = from ? [from.pitch, from.shift.y * 1000, ...from.spine, 0] : [lean[0], 0, ...spine, 0];
  put(x0);
  if (!from) x0[1] = top * 1000 - Math.min(...heights(b)) - 5;
  const r = minimize(x0, (x) => {
    put(x);
    const world = b.world(), h = heights(b, world).map((v, k) => v - top * 1000 + sink[k]);
    const e = [...h.map((v, k) => (v < 0 ? v : v * w(k))), ...spine.map((v, i) => (x[2 + i] - v) * stiff), x[7] * (rest ? 0.2 : 50), (x[0] - lean[0]) * lean[1]];
    if (part) { const g = b.gap(part, V(0, 1, 0), top, world) * 1000 + 6; e.push(g * Math.min(1, lean[1])); }
    return e;
  }, [], { h: 0.01, iters: 60 });
  put(r.x);
  if (!legs) { const hip = b.hips(); b.shift.z -= hip.z; b.shift.x -= hip.x; }
  return { ...trunkOf(b), error: Math.sqrt(r.cost) };
}
/** Насколько самая низкая точка спины, таза и бёдер выше коврика, м (минус — вдавлена). */
export const contact = (b, top, world = b.world()) => Math.min(b.gap(seat(b), UP, top, world), ...strips(b).map((p) => b.gap(p, UP, top, world)));
/** Записать позу корпуса и поставить её обратно: между двумя позами можно идти плавно. */
export const trunkOf = (b) => ({ pitch: b.pitch, shift: b.shift.clone(), spine: [...b.spine.flexion], neck: [...b.neck.flexion] });
export function trunkTo(b, p, q = p, k = 0) {
  b.pitch = lerp(p.pitch, q.pitch, k); b.shift.copy(p.shift).lerp(q.shift, k);
  b.spine = { ...b.spine, flexion: p.spine.map((v, i) => lerp(v, q.spine[i], k)) }; b.neck = { ...b.neck, flexion: p.neck.map((v, i) => lerp(v, q.neck[i], k)) };
  return b;
}
/** Что лежит, а что поднято, мм над ковриком (минус — вдавлено). */
export const layText = (b, top) => { const h = heights(b).map((v) => v - top * 1000), out = {}; BANDS.forEach(([n], k) => { (out[n] ??= []).push(h[k]); }); return Object.entries(out).map(([n, v]) => `${n} ${v.map((x) => x.toFixed(0)).join('/')}`).join(', '); };
export { HEAD };

/** Расстояние от тазобедренного сустава до голеностопа, когда колено согнуто на bend °. */
export function legLength(b, bend = 0) {
  const J = (n) => b.rig.joints[b.id(n + '_r')], e = J('shin').dof.find(([n]) => n === 'flexion')[1];
  return J('foot').offset.clone().applyAxisAngle(e, rad(bend)).add(J('shin').offset).length();
}
/** Вытянутый носок: подъём продолжает голень, пальцы чуть подогнуты. */
export const POINT = { foot: { dorsiflexion: -60, inversion: -12 }, toes: { extension: -14 } };
/**
 * Нога в воздухе: dir — от тазобедренного сустава к голеностопу, bend — сгиб колена (2–4° — прямая), pole — куда смотрит колено.
 * foot, toes — стопа относительно голени (по умолчанию носок вытянут).
 */
export function leg(b, s, { dir, bend = 3, pole, foot = POINT.foot, toes = POINT.toes }) {
  const hip = b.joint('thigh_' + s), p = hip.addScaledVector(dir.clone().normalize(), legLength(b, bend));
  const r = b.legTo(s, { p, q: new THREE.Quaternion(), pole }); // стопа ставится углами ниже
  b.leg[s].foot = foot; b.leg[s].toes = toes;
  return r;
}
/**
 * Прямая нога лежит: икра и пятка касаются коврика, носок вытянут. inward — на сколько ° к середине, turnout — колено и носок наружу, °.
 * Возвращает { ankle, foot, knee }: где голеностоп и как повёрнута стопа — чтобы держать их на месте, пока двигается таз (hold).
 */
export function legFlat(b, s, { top, inward = 0, turnout = 6, sink = 4 }) {
  const calf = b.patch('calf_' + s, new RegExp(`^shin(_ease\\d)?_${s}`)), heel = b.patch('foot_' + s, new RegExp(`^(foot|toes)_${s}`)), side = (v) => (s === 'r' ? v : flip(v));
  const put = ([angle, bend]) => leg(b, s, { dir: legDir(s, angle, inward), bend, pole: side(V(-Math.sin(rad(turnout)), Math.cos(rad(turnout)), 0)) });
  const r = minimize([-2, 5], (x) => { put(x); const w = b.world(); return [b.gap(calf, UP, top, w) * 1000 + sink, b.gap(heel, UP, top, w) * 1000 + sink * 0.6]; }, [[-15, 5], [1, 20]], { h: 0.02, iters: 30 });
  put(r.x);
  const w = b.world(), m = w[b.id('foot_' + s)];
  return { ankle: b.joint('foot_' + s, w), foot: new THREE.Quaternion().setFromRotationMatrix(m), knee: r.x[1], pole: side(V(-Math.sin(rad(turnout)), Math.cos(rad(turnout)), 0)), thigh: b.gap(b.patch('thighback_' + s, new RegExp(`^thigh(_ease\\d)?_${s}`), (p) => p[1] < 0.72), UP, top, w) * 1000 };
}
/** Обе ноги остаются лежать там, где лежали (lying — от legFlat для правой): голеностопы и стопы на месте, таз двигается так, чтобы колени не сгибались. */
export function hold(b, lying) {
  const hip = b.joint('thigh_r'), { ankle, foot, pole, knee } = lying, l = legLength(b, knee);
  b.shift.z += ankle.z - Math.sqrt(l * l - (hip.y - ankle.y) ** 2 - (hip.x - ankle.x) ** 2) - hip.z;
  const r = b.legTo('r', { p: ankle, q: foot, pole });
  b.leg.r.toes = POINT.toes;
  b.mirror('r', ['leg']);
  return r;
}

/** Направление ноги: angle — от пола, °, inward — на сколько ° к середине тела (для правой; левая отражается). */
export const legDir = (s, angle, inward = 0) => { const a = rad(angle), i = rad(inward), v = V(Math.sin(i), Math.cos(i) * Math.sin(a), Math.cos(i) * Math.cos(a)); return s === 'r' ? v : flip(v); };

/** Ноги вместе: каждая уходит к середине на inward °, колено и носок чуть наружу (turnout °): икры прижаты друг к другу, большие пальцы рядом. */
export const CLOSED = { inward: 2.8, turnout: 5 };
/** Насколько правая нога заходит за середину тела (минус — не достаёт), мм: у сведённых ног мягкие ткани прижаты на 10–15 мм, кости и стопы — около нуля. */
export const overlap = (b, world = b.world()) => Object.fromEntries(Object.entries({ бёдра: /^thigh(_ease\d)?_r/, голени: /^shin(_ease\d)?_r/, стопы: /^(foot|toes)_r/ }).map(([n, re]) => {
  const P = b.surface(b.patch('inner ' + n, re), world);
  let m = -Infinity;
  for (let i = 0; i < P.length; i += 3) m = Math.max(m, P[i]);
  return [n, Math.round(m * 1000)];
}));

/** Рука: запястье в точке p, кисть повёрнута как q (мир), локоть — в сторону pole. exact — довернуть кисть точно. */
export function armTo(b, s, { p, q, pole, turn = 20, k = 150, wrist = 0, stiff = 0.3, exact = false, rest, lim }, { iters, extra } = {}) {
  const r = b.reach(s, (h, x) => [at(h.wrist, p), q ? facing(h.m, q, turn) : 0, pole ? elbowTo(h, pole, k) : 0, rest?.(h, x) ?? 0], { extra, iters, wrist, stiff, lim: { hand: [-75, 60], ...lim } });
  return { ...r, tilt: exact ? b.plant(s, q) : 0 };
}

/** Отчёт: самые низкие точки тела за всё движение по частям, мм над ковриком — ничего не висит и не проходит сквозь пол. */
export function floorReport(b, frames, top, log) {
  const { fig, rig } = b, parts = (b.part.floor ??= Object.entries({ таз: /^(pelvis|thigh)/, спина: /^(spine|scapula|clavicle)/, голова: /^(neck|head)/, плечи: /^upper_arm/, предплечья: /^(forearm|radius)/, кисти: /^(hand|index|middle|ring|little|thumb)/, голени: /^shin/, стопы: /^(foot|toes)/ }).map(([n, re]) => [n, fig.select(re)]));
  const out = parts.map(([n, part]) => {
    let lo = Infinity, hi = -Infinity;
    for (const f of frames) { const P = fig.surface(rig.world(f.q, f.shift), part).P; let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]); lo = Math.min(lo, m); hi = Math.max(hi, m); }
    return `${n} ${((lo - top) * 1000).toFixed(0)}…${((hi - top) * 1000).toFixed(0)}`;
  });
  log(`над ковриком, мм (самая низкая точка: наименьшая…наибольшая за повтор): ${out.join(', ')}`);
}
export { SIDES, deg, flip, flipQ, lerp, sign };
