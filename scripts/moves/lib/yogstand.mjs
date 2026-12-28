// Йога стоя: общее для поз. Корпус задан углами, стопы стоят на месте, таз находится из длины ног и центра тяжести, руки ставятся точно.
// Мир: y вверх, пол y = 0, лицом к +z; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5, tempo } from './kit.mjs';
import { SIDES, X, Y, Z, cm, flip, flipQ, other, sign } from './body.mjs';
import { cycle } from './cycle.mjs';
import { track } from './flow-keys.mjs';
import { armTo, bones, wristOf } from './flow-limbs.mjs';
import { MAT, arc, armSpan, armState, between, chest, footTurn, holding, inLine, leaving, legSpan, longHand, part, stance, yogaMat } from './asana-pose.mjs';

/** Верх коврика. */
export const F = MAT.thick;
export const say = (v) => v.toArray().map(cm).join(' '), mm = (v) => (v * 1000).toFixed(1);
/** Вектор стороны s: v задан для правой (x < 0). */
export const own = (s, v) => (s === 'r' ? v : flip(v));
/** Передняя поверхность одного бедра по отдельным мышцам: иначе загорается и связка другой ноги. */
export const quads = (s, k) => Object.fromEntries(['rectus_femoris', 'vastus_lateralis', 'vastus_medialis', 'vastus_intermedius'].map((m) => [`${m}@${s}`, k]));

// ---------- корпус ----------
const list = (v, n) => (Array.isArray(v) ? v : Array(n).fill(v ?? 0));
const full = (d) => ({
  yaw: [d.yaw ?? 0], pitch: [d.pitch ?? 0], roll: [d.roll ?? 0], hip: list(d.hip, 3), flex: list(d.flex, 5), side: list(d.side, 5), turn: list(d.turn, 5),
  nod: list(d.nod, 3), tilt: list(d.tilt, 3), look: list(d.look, 3), r: list(d.r ?? d.girdle, 2), l: list(d.l ?? d.girdle, 2),
});
/**
 * Корпус между двумя позами: k = 0 — A, 1 — B. Поза — { yaw, pitch, roll — поворот, наклон вперёд и крен всего тела; hip: [вперёд, вбок, поворот] — таз;
 * flex, side, turn — позвоночник (число или пять снизу вверх); nod, tilt, look — шея (число или три); girdle или r, l: [вперёд, вверх] — лопатки }.
 * own — свой ход у отдельных величин, например { turn: 0.3 }; air — вдох: верх спины чуть расправляется, плечи чуть поднимаются.
 */
export function posture(b, A, B = A, k = 0, own = {}, air = 0) {
  const a = full(A), z = full(B), v = Object.fromEntries(Object.keys(a).map((n) => [n, a[n].map((x, i) => lerp(x, z[n][i], own[n] ?? k))]));
  [b.yaw] = v.yaw; [b.pitch] = v.pitch; [b.roll] = v.roll;
  b.pelvis = { flexion: v.hip[0], side_bend: v.hip[1], rotation: v.hip[2] };
  b.spine = { flexion: v.flex.map((x, i) => x - (i > 1 ? 0.35 * air : 0)), side_bend: v.side, rotation: v.turn };
  b.neck = { flexion: v.nod, side_bend: v.tilt, rotation: v.look };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: v[s][0], elevation: v[s][1] + 0.7 * air });
  return v;
}
/** Поворот участка тела от прямой стойки: им переводятся в мир направления, заданные для стоящего человека. */
export function turnOf(b, name = 'spine_05', w = b.world()) {
  const q = (m) => new THREE.Quaternion().setFromRotationMatrix(m), i = b.id(name);
  return q(w[i]).multiply(q(b.fig.pose({}).world[i]).invert());
}
/** Горка: 0 у a и у z, 1 посередине, без рывков. */
export const hump = (x, a = 0, z = 1) => (x <= a || x >= z ? 0 : Math.sin((Math.PI * (x - a)) / (z - a)) ** 2);

// ---------- ноги ----------
/** Где голеностоп стопы, которая так стоит: считается один раз, с низко опущенным тазом — тогда нога наверняка достаёт. */
export function ankle(b, s, place) {
  const was = b.shift.clone(), leg = b.leg[s];
  b.hipsAt(V(s === 'r' ? -place.x : place.x, 0.5, place.z)); b.step(s, place);
  const a = b.joint('foot_' + s);
  b.shift.copy(was); b.leg[s] = leg;
  return a;
}
/**
 * Стоять на ноге s: стопа — place (см. Body.step), колено согнуто на knee, центр тяжести — над x и z (null — не важно).
 * more() ставит остальное — свободную ногу и руки: они тоже весят. Возвращает опорную ногу.
 */
export function poise(b, s, place, knee, { x = null, z = null }, more = () => {}, times = 14) {
  const long = legSpan(b, knee, s), a = (place.ankle ??= ankle(b, s, place));
  for (let i = 0; i < times; i++) {
    b.step(s, place); more();
    const c = b.com(), dx = x === null ? 0 : x - c.x, dz = z === null ? 0 : z - c.z;
    b.shift.x += dx; b.shift.z += dz;
    const h = b.joint('thigh_' + s), dy = a.y + Math.sqrt(Math.max(0.02, long * long - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y;
    b.shift.y += dy;
    if (i && Math.abs(dx) + Math.abs(dz) + Math.abs(dy) < 2e-6) break;
  }
  const leg = b.step(s, place);
  more();
  return leg;
}
/** Середина опорной стопы: над ней стоит центр тяжести. */
export const over = (b, s, place) => V((s === 'r' ? -1 : 1) * place.x, 0, 0).add(V((s === 'r' ? -1 : 1) * Math.sin(rad(place.yaw ?? 0)), 0, Math.cos(rad(place.yaw ?? 0))).multiplyScalar(b.arch({ z: 0, yaw: 0 }))).add(V(0, 0, place.z ?? 0));

// ---------- руки ----------
/** Рука между положениями A и B, по дороге отклоняется к C (снимки armState): k = 0 — A, 1 — B. */
export function swerve(b, s, A, C, B, k) {
  between(b, s, A, C, k); const p = armState(b, s);
  between(b, s, C, B, k); const q = armState(b, s);
  return between(b, s, p, q, k);
}
/** Рука плавно проходит вдоль нескольких положений (снимки armState): k = 0 — первое, 1 — последнее, к промежуточным только тянется. */
export function glide(b, s, states, k) {
  let list = states;
  while (list.length > 1) list = list.slice(1).map((B, i) => { between(b, s, list[i], B, k); return armState(b, s); });
  return between(b, s, list[0], list[0], 0);
}
/** Плавный ход чисел через точки [[доля 0…1, [числа]], …]: в начале и в конце — остановка, промежуточные проходятся не останавливаясь. */
export const course = (keys) => track(keys.map(([at, v], i) => ({ from: at, to: at, v, via: i > 0 && i < keys.length - 1 })), 3);
/** Рука s по направлениям в осях груди: aim — от плеча к запястью, m — куда сгибается локоть, bend — на сколько; twist и straight — как в inLine. */
export const reachOut = (b, s, aim, m, o = {}) => { const C = chest(b); return inLine(b, s, C.dir(own(s, aim)), C.dir(own(s, m)), o); };
/** Пальцы между двумя наборами углов: k = 0 — A, 1 — B. */
export const fingersAt = (A, B, k) => Object.fromEntries([...new Set([...Object.keys(A), ...Object.keys(B)])].map((f) => { const p = A[f] ?? {}, q = B[f] ?? {}; return [f, Object.fromEntries([...new Set([...Object.keys(p), ...Object.keys(q)])].map((n) => [n, lerp(p[n] ?? 0, q[n] ?? 0, k)]))]; }));
/** Рука — точно в место { p, q }; pole — куда смотрит локоть. */
export function arm(b, s, { p, q }, pole, log, name = '', opts = {}) {
  const r = armTo(b, s, { p, q, pole }, opts);
  if (log) { const [f, d] = wristOf(b, s); log(`рука ${s} ${name}: локоть ${r.bend.toFixed(0)}°, предплечье ${r.supination.toFixed(0)}°, запястье ${f.toFixed(0)}° и ${d.toFixed(0)}° к мизинцу${r.miss > 0.5 ? `, НЕ ДОСТАЁТ ${r.miss.toFixed(0)} мм` : ''}`); }
  return r;
}
/** Поворот кисти: ладонь лежит на плоскости с нормалью n (от плоскости к кисти), пальцы — вдоль dir (мир, для любой стороны). */
export const palmOn = (H, s, n, dir) => (s === 'r' ? H.turn(n, dir) : flipQ(H.turn(flip(n), flip(dir))));
/** Ладонь лежит на полу или на блоке: x — от середины наружу, z — вдоль, top — высота опоры, yaw — пальцы наружу. */
export const palmAt = (H, s, { x, z, yaw = 0, top = F }) => ({ p: own(s, V(-x, top + H.lift - 0.001, z)), q: palmOn(H, s, Y, own(s, V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))))) });
/**
 * Руки в замке C (clasp или outward): замок стоит от середины плеч вдоль d так далеко, чтобы локти были согнуты на bend °; q — его поворот, pole — куда смотрит правый локоть.
 * q и pole — в мире. state помнит прошлый кадр.
 */
export function locked(b, C, { d, q, bend, pole, poleL = null }, state = {}) {
  const B = bones(b.fig, 'arm', 'r').span(bend);
  let r;
  for (let i = 0; i < 14; i++) {
    const S = Object.fromEntries(SIDES.map((s) => [s, b.joint('upper_arm_' + s)])), M = S.r.clone().add(S.l).multiplyScalar(0.5), k = state.k ?? 0.5;
    // обе руки согнуты одинаково в среднем: корпус может быть наклонён вбок
    const need = SIDES.map((s) => { const c = C[s].p.clone().applyQuaternion(q).add(M).sub(S[s]), t = c.dot(d); return -t + Math.sqrt(Math.max(0, t * t - c.lengthSq() + B * B)); }), next = (need[0] + need[1]) / 2;
    r = SIDES.map((s) => armTo(b, s, { p: C[s].p.clone().applyQuaternion(q).add(M).addScaledVector(d, next), q: q.clone().multiply(C[s].q), pole: s === 'r' ? pole : poleL ?? flip(pole) }));
    state.k = next;
    if (Math.abs(next - k) < 1e-7 && i > 1) break;
  }
  for (const s of SIDES) b.fingers[s] = C[s].fingers;
  return r;
}

// ---------- повтор ----------
/** Ритм позы: удержание, выход, пауза, вход. */
export const pace = (o) => tempo(holding(o));
/** Тот же кадр в зеркале: правая сторона становится левой. */
export function mirrored(fig, f) {
  const { rig } = fig, twin = (fig._twin ??= rig.joints.map((j) => rig.index.get(j.name.replace(/_(r|l)$/, (_, s) => (s === 'r' ? '_l' : '_r')))));
  const q = rig.joints.map((j) => flipQ(f.q[twin[j.i]])), shift = flip(f.shift);
  return { ...f, q, shift, world: rig.world(q, shift) };
}
/**
 * Обе стороны в одном повторе: res — готовый повтор одной стороны (удержание, выход, пауза, вход), вторая половина — его зеркало.
 * Поза в паузе должна быть симметричной. sides — [сторона первой половины, второй], если мышцы работают по очереди.
 */
export function bothSides(fig, res, log, sides = null) {
  const { frames, tempo: one } = res, n = frames.length, up = one.phases.find((p) => p.id === 'up'), iu = Math.round(up.from * 15), glass = frames.map((f) => mirrored(fig, f));
  const all = [...frames.slice(0, iu), ...glass.slice(iu), ...glass.slice(0, iu), ...frames.slice(iu)].map((f, i) => ({ ...f, t: i / 15 }));
  const T = one.total, at = (p, from, side) => ({ id: p.id, from: round(from), to: round(from + p.to - p.from), ...(side ? { side } : {}) }), first = one.phases.filter((p) => p.id !== 'up');
  const [a, z] = sides ?? [null, null], phases = [...first.map((p) => at(p, p.from, a)), at(up, up.from, z), ...first.map((p) => at(p, p.from + T, z)), at(up, up.from + T, a)];
  let gap = 0, jump = 0;
  const { rig } = fig, pos = (f, j) => V(0, 0, 0).setFromMatrixPosition(f.world[j.i]);
  for (const j of rig.joints) { gap = Math.max(gap, pos(frames[iu], j).distanceTo(pos(glass[iu], j))); all.forEach((f, i) => { const p = pos(f, j), q = pos(all[(i + 1) % all.length], j), r = pos(all[(i + 2) % all.length], j); jump = Math.max(jump, p.add(r).addScaledVector(q, -2).length()); }); }
  log(`обе стороны: ${(2 * T).toFixed(1)} с, в паузе стороны расходятся на ${mm(gap)} мм, самый резкий сдвиг ${mm(jump)} мм (${n} кадров на сторону)`);
  return { ...res, frames: all, tempo: { total: round(2 * T), phases, u: one.u } };
}
export { MAT, SIDES, THREE, V, X, Y, Z, arc, armSpan, armState, armTo, between, bones, chest, cm, cycle, deg, flip, flipQ, footTurn, inLine, leaving, legSpan, lerp, longHand, other, part, rad, round, s5, sign, stance, tempo, wristOf, yogaMat };

// ---------- стойки ----------
/** Обе стороны подряд без зеркала: w идёт от 1 (первая сторона) через 0 к −1 и обратно. sides — какая сторона светится сначала, какая потом. */
export function seesaw(o, sides = ['l', 'r']) {
  const half = holding(o), rhythm = tempo([...half, ...half]), T = rhythm.total / 2;
  rhythm.phases = rhythm.phases.map((p, i) => (p.id === 'touch' ? p : { ...p, side: sides[(i < 4 ? 0 : 1) ^ (p.id === 'up' ? 1 : 0)] }));
  return { rhythm, state(t) {
    const x = ((t % (2 * T)) + 2 * T) % (2 * T), first = x < T, p = rhythm.phases.find((f) => x < f.to) ?? rhythm.phases.at(-1), k = (x - p.from) / (p.to - p.from), s = first ? 1 : -1;
    return p.id === 'hold' ? { w: s, breath: Math.sin(Math.PI * k) ** 2 } : { w: p.id === 'down' ? s * (1 - s5(k)) : p.id === 'touch' ? 0 : -s * s5(k), breath: 0 };
  } };
}
/**
 * Выпад вдоль коврика, правая нога впереди: длина шага такая, чтобы переднее колено стояло над голеностопом. trunk() ставит корпус; back.heel — задняя пятка поднята.
 * Возвращает { feet, long, set(переднее, заднее, вбок) }: set ставит таз так, чтобы колени были согнуты на столько, вбок — таз к правой ноге, м.
 */
export function stride(b, { bend = 85, straight = 5, front = {}, back = {}, trunk, long = 1.1 }, log) {
  let feet, stand;
  const set = (knee = bend, last = straight, aside = 0) => stand({ r: legSpan(b, knee), l: legSpan(b, last) }, aside);
  for (let i = 0; i < 14; i++) {
    feet = { r: { x: 0.095, z: long / 2, y: F, yaw: 3, ...front }, l: { x: 0.1, z: -long / 2, y: F + (back.heel ? 0.006 : 0), yaw: 3, ...back } };
    trunk(); stand = stance(b, feet); set();
    long += b.joint('shin_r').z - b.joint('foot_r').z;
  }
  set();
  log?.(`шаг ${cm(long)} см, таз ${say(b.hips())}`);
  return { feet, set, long };
}
/** Прямые руки поднимаются вперёд вместе с грудью: f — угол от опущенной руки, ° (180 — вверх), wide — насколько разведены. */
export function raise(b, f, { wide = 0.03, bend = 5, straight = 1 } = {}) {
  const C = chest(b), c = Math.cos(rad(f)), k = Math.sin(rad(f));
  for (const s of SIDES) inLine(b, s, C.dir(own(s, V(-wide, -c, k))), C.dir(V(0, k, c)), { bend, straight });
}
/** Что вышло в этом кадре — для проверки: колени, таз, центр тяжести, переднее колено над голеностопом. */
export function report(b, log, name, legs, s = 'r') {
  const K = b.joint('shin_' + s), A = b.joint('foot_' + s);
  log(`${name}: колени ${SIDES.map((e) => b.leg[e].shin.flexion.toFixed(0)).join(' и ')}°${legs ? `, не достаёт ${legs.map((l) => l.miss.toFixed(1)).join(' и ')} мм` : ''}, таз ${say(b.hips())}, центр тяжести ${say(b.com())}, колено ${s} над голеностопом ${cm(K.x - A.x)} и ${cm(K.z - A.z)} см, плечи ${say(b.joint('upper_arm_r'))} и ${say(b.joint('upper_arm_l'))}`);
}

// ---------- нога на весу ----------
/** Снимок ноги и нога между двумя снимками: k = 0 — A, 1 — B; knee — ещё сгиб колена по дороге, °. */
export const legState = (b, s) => { const l = b.leg[s], q = (o) => o?.quat?.clone() ?? new THREE.Quaternion(); return { thigh: q(l.thigh), knee: l.shin.flexion ?? 0, foot: q(l.foot), toes: q(l.toes) }; };
export function legBetween(b, s, A, B, k, knee = 0) {
  const mix = (n) => ({ quat: A[n].clone().slerp(B[n], k) });
  b.leg[s] = { thigh: mix('thigh'), shin: { flexion: lerp(A.knee, B.knee, k) + knee }, foot: mix('foot'), toes: mix('toes') };
}
