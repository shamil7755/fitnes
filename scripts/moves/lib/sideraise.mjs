// Махи в стороны: руки идут по участкам пути — в сторону, вперёд, из стороны вперёд на весу — и останавливаются там, где нужно. Опоры для свободной руки.
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { Y, along, at, cm, elbowTo, flip, flipQ } from './body.mjs';
import { cycle } from './cycle.mjs';
import { openHand, planted } from './hands.mjs';
import { reachOut } from './delts-raise.mjs';

/**
 * Участки пути правой руки: k = 0 — начало, 1 — конец. Возвращают { d — от плеча к запястью, bend — сгиб локтя, axis — рукоять от большого пальца к мизинцу, pole — куда смотрит локоть, girdle — лопатка [вперёд, вверх] }.
 * Начала и концы участков совпадают, поэтому их можно ставить друг за другом: side и ahead начинаются у боков, front — перед бёдрами; ahead и front кончаются руками вперёд, sweep ведёт оттуда в стороны.
 */
const SIDE = { low: 11, top: 90, turn: [22, 14] }, LAT = 0.06;
/** В сторону: low и top — на сколько рука поднята от отвеса, turn — на сколько она впереди корпуса внизу и наверху, °; pinky — на сколько мизинец наверху выше большого пальца. */
export const side = ({ low = SIDE.low, top = SIDE.top, turn = SIDE.turn, bend = 14, pinky = 0.12 } = {}) => (k) => ({
  d: reachOut(lerp(low, top, k), lerp(turn[0], turn[1], k)), bend, axis: V(-lerp(0.2, 0.36, k), lerp(0, pinky, k), -1), pole: V(lerp(-0.6, 0, k), lerp(0, 0.45, k), -1), girdle: [2, lerp(-2, 0, k)],
});
/** Вперёд от боков: рука идёт в своей плоскости. palm — ладони поворачиваются вниз, иначе большие пальцы остаются сверху. */
export const ahead = ({ top = 90, bend = 14, palm = true } = {}) => {
  const d0 = reachOut(SIDE.low, SIDE.turn[0]), wide = -d0.x / Math.hypot(d0.y, d0.z), a0 = deg(Math.atan2(d0.z, -d0.y)), f0 = deg(Math.atan2(0.2, 1));
  return (k) => {
    const a = rad(lerp(a0, top, k)), f = rad(lerp(f0, palm ? 90 : 16, k));
    return { d: V(-lerp(wide, palm ? LAT : 0.1, k), -Math.cos(a), Math.sin(a)), bend, axis: V(-Math.sin(f), -Math.cos(f) * Math.sin(a) - (palm ? 0.12 * k : 0), -Math.cos(f) * Math.cos(a)), pole: palm ? V(lerp(-0.6, -1, k), lerp(0, -0.35, k), lerp(-1, 0, k)) : V(-0.6, -Math.sin(a), -Math.cos(a)), girdle: [lerp(2, 6, k), lerp(-2, 0, k)] };
  };
};
/** Вперёд от бёдер: ладони всё время вниз, внизу гантели висят перед ногами. */
export const front = ({ low = 15.5, top = 90, bend = 14 } = {}) => (k) => { const a = rad(lerp(low, top, k)); return { d: V(-lerp(0.02, LAT, k), -Math.cos(a), Math.sin(a)), bend, axis: V(-1, lerp(0, -0.12, k), lerp(-0.25, 0, k)), pole: V(-1, lerp(0, -0.35, k), lerp(-0.5, 0, k)), girdle: [lerp(4, 6, k), lerp(-2, 0, k)] }; };
/** На весу: из положения «руки вперёд» в стороны на той же высоте. */
export const sweep = ({ bend = 14, pinky = 0.12 } = {}) => {
  const from = deg(Math.atan2(1, LAT)), f1 = deg(Math.atan2(0.36, 1));
  return (k) => { const a = rad(lerp(from, SIDE.turn[1], k)), f = rad(lerp(90, f1, k)); return { d: V(-Math.cos(a), 0, Math.sin(a)), bend, axis: V(-Math.sin(f), lerp(-0.12, pinky, k), -Math.cos(f)), pole: V(-1, -0.35, 0).lerp(V(0, 0.45, -1), k), girdle: [lerp(6, 2, k), 0] }; };
};

/** Дорога: legs — [{ id, dur, way, a, b }]: рука идёт по way от a к b (без b — стоит в a). start — с какой секунды начинается цикл: этот кадр — на картинке. */
export function road(legs, start = 0) {
  let t = 0;
  const list = legs.map((l) => { const from = t; t = round(t + l.dur, 1e6); return { ...l, from, till: t }; }), total = round(t, 1e6), phases = [];
  const add = (id, from, to) => { const last = phases.at(-1); if (last && last.id === id && Math.abs(last.to - from) < 1e-6) last.to = round(to); else phases.push({ id, from: round(from), to: round(to) }); };
  const turned = [...list.filter((l) => l.till > start + 1e-9), ...list.filter((l) => l.from < start - 1e-9)];
  turned.forEach((l, i) => { const back = i >= list.filter((q) => q.till > start + 1e-9).length; const from = back ? l.from + total - start : Math.max(0, l.from - start), to = back ? Math.min(total, l.till + total - start) : l.till - start; add(l.id, from, to); });
  phases.at(-1).to = round(total);
  return { total, phases, u: () => 0, legs: list, at(time) { const x = (((time + start) % total) + total) % total, l = list.find((q) => x < q.till) ?? list.at(-1), k = (x - l.from) / l.dur; return { ...l.way(l.b === undefined ? l.a : lerp(l.a, l.b, s5(k))), leg: l, k }; } };
}

/** Правая рука принимает положение w (см. участки пути); вместо d и bend можно задать плечо и предплечье по отдельности: upper и fore. */
export function limb(b, w, iters = 40, lim) {
  const [f, u, up] = w.girdle ?? [2, -1], n = (v) => v.clone().normalize();
  Object.assign(b.arm.r, { protraction: f, elevation: u, ...(up === undefined ? {} : { upward: up }) }); // поворот лопатки понимает только Girdle
  const line = w.upper ? (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), n(w.upper), 60), along(h.wrist.clone().sub(h.elbow).normalize(), n(w.fore), 60)]
    : (h) => [along(h.wrist.clone().sub(h.shoulder).normalize(), n(w.d), 60), h.a.elbow - w.bend, elbowTo(h, w.pole, 200)];
  return b.reach('r', (h) => [line(h), along(h.dir, n(w.axis))], { wrist: w.wrist ?? 0, stiff: 2, iters, lim: { hand: [-32, 32], ...lim } });
}

/**
 * Повтор по дороге: обе руки одинаково или только правая (one). begin — разворот предплечья для начала подбора в висе (hang — это положение, обычно начало первого участка); если их несколько, берётся тот, с которого рука встала точнее,
 * lead — [участок, от, до], по которым рука приходит оттуда к началу цикла. body(w, t) — поза тела, live(t, w) — дыхание и напряжение поверх неё.
 */
export function fly(b, log, { road: r, hang, lead = [], begin = 0, one = false, body, live, levels, gear, grips = 'r', fit, near }) {
  let worst = 0, when = 0;
  const place = (w, iters, t) => {
    body?.(w, t);
    const e = limb(b, w, iters);
    if (e.error > worst) { worst = e.error; when = t; }
    if (!one) b.mirror('r', ['arm']);
  };
  const h = hang.upper ? { u: hang.upper, m: hang.fore, bend: deg(hang.upper.angleTo(hang.fore)) } : { u: hang.d, m: hang.pole.clone().negate(), bend: hang.bend };
  const tries = [begin].flat().map((twist) => { b.aim('r', { ...h, twist }); for (let i = 0; i < 3; i++) place(hang, 120, 0); return { twist, error: limb(b, hang, 60).error, arm: { ...b.arm.r } }; }), best = tries.reduce((p, q) => (q.error < p.error - 0.05 ? q : p));
  b.arm.r = best.arm;
  if (tries.length > 1) log(`начало: разворот ${best.twist}° (${tries.map((q) => `${q.twist}: ${q.error.toFixed(1)}`).join(', ')})`);
  place(hang, 60, 0);
  for (const [way, from, to] of lead) for (let i = 1; i <= 14; i++) place(way(lerp(from, to, i / 14)), 60, 0);
  worst = 0;
  const res = cycle(b, log, { rhythm: r, levels, gear, grips, pose: (_, t) => { const w = r.at(t); live?.(t, w); place(live ? { ...w, ...live(t, w) } : w, 40, t); } });
  if (fit) res.extra.fit = fit;
  const seen = new Set();
  for (const p of r.phases) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    const f = res.frames[Math.round(p.from * 15) % res.frames.length], q = b.hand('r', f.world), w = q.wrist.clone().sub(q.shoulder);
    log(`${p.id} с ${p.from.toFixed(2)}: плечо ${q.shoulder.toArray().map(cm).join(' ')}, локоть ${q.elbow.toArray().map(cm).join(' ')}, рукоять ${q.hold.toArray().map(cm).join(' ')}, рука поднята на ${deg(Math.acos(-w.y / w.length())).toFixed(0)}°`);
  }
  log(`самая большая ошибка подбора ${worst.toFixed(1)} (${when.toFixed(2)} с), ${b.text()}`);
  near?.(res);
  return res;
}
/** Дуга руки на блоке: от low до out (направления от плеча к запястью) кратчайшим путём; возвращает направление по доле пути. */
export const arc = (low, out) => {
  const a = low.clone().normalize(), b = out.clone().normalize(), all = Math.acos(a.dot(b)), across = b.addScaledVector(a, -b.dot(a)).normalize();
  return (u) => a.clone().multiplyScalar(Math.cos(all * u)).addScaledVector(across, Math.sin(all * u));
};

const legsText = (legs) => `колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°${legs.some((l) => l.miss > 0.5) ? `, НОГА НЕ ДОСТАЁТ ${legs.map((l) => l.miss.toFixed(0)).join('/')} мм` : ''}`;
/** Прямое тело, наклонённое вправо на tilt °: стопы целиком на полу, таз и корпус — на одной линии с ногами. share — какую часть наклона берёт таз, остальное — позвоночник. */
export function tilted(b, { tilt, feet, long = 0.812, share = 0.55, neck = 0.35, pitch = 0 }, log) {
  const a = rad(tilt), mid = b.arch(feet);
  b.pitch = pitch; b.roll = -tilt * share;
  b.spine = { flexion: 0, side_bend: (-tilt * (1 - share)) / 5 }; b.neck = { flexion: 0, side_bend: (tilt * neck) / 3 };
  b.hipsAt(V(-Math.sin(a) * long, 0.06 + Math.cos(a) * long, 0));
  let legs;
  for (let i = 0; i < 6; i++) { legs = b.steps(feet); b.shift.z += mid - b.com().z; }
  legs = b.steps(feet);
  log?.(`наклон ${tilt}°: ${legsText(legs)}, плечи ${['r', 'l'].map((s) => b.joint('upper_arm_' + s).toArray().map(cm).join(' ')).join(' и ')}`);
  return b;
}

/** Левая ладонь лежит на верхнем крае спинки скамьи высотой top, пальцы уходят за край. Скамья ставится туда, где локоть согнут на bend. Возвращает снаряд leanbench. */
export function onBack(b, { top = 0.965, z = 0.16, bend = 18, turn = V(-0.35, 0, 0.94), pole = V(-0.5, -0.3, -1) }, log) {
  const H = openHand(b.fig, { spread: 3, curl: [42, 40, 22] }), dir = turn.clone().normalize(), q = H.turn(Y, dir);
  b.fingers.l = H.fingers;
  let r, x = -b.joint('upper_arm_l').x - 0.3;
  for (let i = 0; i < 14; i++) {
    const p = V(x, top + H.lift - 0.004, z).addScaledVector(dir, -0.078);
    if (!i) b.aimAt('l', flip(p), flip(pole), -60);
    r = planted(b, 'l', { p: flip(p), q: flipQ(q), pole: flip(pole), wrist: -45 });
    x += (bend - b.arm.l.elbow) * 0.0022;
  }
  log?.(`рука на скамье: край в ${cm(-x)} см, ошибка ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}°, ${b.text('l')}`);
  return { kind: 'leanbench', at: [round(-x), z], turn: 0, top };
}

/** Почти прямая левая рука держит поручень вдоль z на высоте y; поручень ставится туда, куда она дотянулась. Возвращает его x. */
export function onRail(b, { y, z, bend = 9, pole = V(0.1, -1, -0.5) }, log) {
  const S = b.joint('upper_arm_l'), P = V(S.x + 0.45, y, z);
  b.aimAt('l', P.clone().add(V(-0.06, 0.05, 0)), pole, -60);
  let e;
  for (let i = 0; i < 4; i++) e = b.reach('l', (h, [dx]) => [at(h.hold, P.clone().add(V(dx * 0.1, 0, 0))), along(h.dir, V(0, 0, -1)), (h.a.elbow - bend) * 3, elbowTo(h, pole, 160)], { extra: [[0, -4, 4]], iters: 150, stiff: 2, lim: { hand: [-32, 32] } });
  log?.(`левая рука на поручне: ${b.hand('l').hold.toArray().map(cm).join(' ')}, ошибка ${e.error.toFixed(2)}, ${b.text('l')}`);
  return b.hand('l').hold.x;
}
export { reachOut };
