// Игры с мячом: шаги в любую сторону, полёт мяча по законам физики, кисти на мяче и на ракетке.
// В отличие от gait.mjs и walks-drill.mjs здесь человек действительно ходит по площадке: у каждой стопы свой список следов (когда и куда встала), корпус идёт
// по своей кривой, а нога подстраивается: на опоре стопа стоит на месте и перекатывается на носок, когда ноги не хватает; в воздухе идёт по гладкой кривой.
// Если путь длинный, камера едет вместе с человеком (cam): тогда назад едет земля и всё, что на ней стоит.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, Y, along, at, cm, elbowTo, flip, flipQ, spin } from './body.mjs';
import { rolling } from './gait.mjs';
import { clamped } from './walks-drill.mjs';
import { curve } from './jumps-air.mjs';
import { minimize } from './solve.mjs';

export const G = 9.81;
const mod = (t, T) => ((t % T) + T) % T, soft = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** Плавный переход от 0 к 1 за отрезок [a, b]; bump — поднялось за [a, b], опустилось за [c, d]. */
export const ease = (t, a, b) => soft((t - a) / (b - a));
export const bump = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));
/** Куда смотрит угол a: 0 — вперёд (+z), плюс — к левой руке. */
export const heading = (a) => V(Math.sin(rad(a)), 0, Math.cos(rad(a)));

/** Замкнутая гладкая кривая через узлы [[t, число или [x, y, …]], …] с периодом T: скорость и ускорение нигде не прыгают. */
export function round3(knots, T) {
  const k = [...knots].sort((a, b) => a[0] - b[0]), many = Array.isArray(k[0][1]), n = k.length;
  if (n === 1) return () => k[0][1];
  // три круга подряд: у краёв среднего уже не видно, что кривая не бесконечная
  const line = (get) => { const list = [-1, 0, 1].flatMap((c) => k.map((p) => [p[0] + c * T, get(p[1])])); return clamped(list, 0, 0); };
  const f = many ? k[0][1].map((_, i) => line((v) => v[i])) : line((v) => v), at = (t) => k[0][0] + mod(t - k[0][0], T);
  return many ? (t) => f.map((g) => g(at(t))) : (t) => f(at(t));
}

/** То же, но кривая никогда не перелетает узлы: для направлений ладони и неравномерных узлов. */
export function calm(knots, T) {
  const k = [...knots].sort((a, b) => a[0] - b[0]);
  if (!Array.isArray(k[0][1])) return curve(k, T);
  const f = k[0][1].map((_, i) => curve(k.map(([t, v]) => [t, v[i]]), T));
  return (t) => f.map((g) => g(t));
}
/** Игра, в которой вторая половина круга — отражение первой: H — полкруга. sym — одинаково для обеих сторон, anti — с другим знаком. Узлы — на [0, H). */
export const halves = (H) => ({ sym: (k) => round3(k, H), anti: (k) => round3([...k, ...k.map(([t, v]) => [t + H, -v])], 2 * H) });
/** Следы левой стопы по следам правой: то же самое, но отражённое и на полкруга позже. */
export function mirrored(list, H, D = 0) { // D — на сколько человек уходит вперёд за весь круг
  const T = 2 * H, k = (v) => (v === undefined ? v : -v), h = (f) => (typeof f === 'function' ? (t) => -f(t - H) : k(f));
  return list.map((f) => ({ ...f, on: f.on + H, off: f.off + H, x: -f.x, z: f.z + D / 2, h: h(f.h), swing: f.swing?.map((s) => ({ ...s, h: k(s.h), face: k(s.face), ...(s.at ? { at: [-s.at[0], s.at[1], s.at[2] + D / 2] } : {}), ...(s.x ? { x: -s.x } : {}) })) }))
    .map((f) => (f.on >= T - 1e-9 ? { ...f, on: f.on - T, off: f.off - T, z: f.z - D, swing: f.swing?.map((s) => (s.at ? { ...s, at: [s.at[0], s.at[1], s.at[2] - D] } : s)), h: typeof f.h === 'function' ? ((g) => (t) => g(t + T))(f.h) : f.h } : f)).sort((a, b) => a.on - b.on);
}

// ---------- мяч ----------
/** Свободный полёт из p0 (в момент t0) в p1 (в момент t1): где мяч и с какой скоростью. */
export function flight(t0, p0, t1, p1) {
  const T = t1 - t0, v0 = p1.clone().sub(p0).divideScalar(T); v0.y += G * T / 2;
  return { from: t0, to: t1, at: (t) => { const x = t - t0, p = p0.clone().addScaledVector(v0, x); p.y -= G * x * x / 2; return p; }, v0, v1: v0.clone().add(V(0, -G * T, 0)), top: p0.y + Math.max(0, v0.y) ** 2 / (2 * G) };
}
/** Мяч едет по прямой из p0 в p1; k — какая доля начальной скорости остаётся к концу (трение). */
export function roll(t0, p0, t1, p1, k = 1) {
  const T = t1 - t0, d = p1.clone().sub(p0), u = 2 / (1 + k); // средняя скорость — единица
  return { from: t0, to: t1, at: (t) => { const x = (t - t0) / T; return p0.clone().addScaledVector(d, u * (x - (1 - k) * x * x / 2)); }, v0: d.clone().multiplyScalar(u / T), v1: d.clone().multiplyScalar(u * k / T) };
}
/** Мяч в руке или у стопы: плавно от p0 до p1 с заданными скоростями на концах; via — точки по дороге [[t, V], …]. */
export function carry(t0, p0, v0, t1, p1, v1, via = []) {
  const f = ['x', 'y', 'z'].map((a) => clamped([[t0, p0[a]], ...via.map(([t, p]) => [t, p[a]]), [t1, p1[a]]], v0[a], v1[a]));
  return { from: t0, to: t1, at: (t) => V(...f.map((g) => g(t))), v0, v1 };
}
/** Отскок от вертикальной стены z = zw (это — середина мяча): из p0 в p1; e — сколько скорости остаётся после удара. Возвращает два полёта. */
export function offWall(t0, p0, t1, p1, zw, e = 0.8) {
  const a = (zw - p0.z), b = (zw - p1.z) / e, tw = t0 + (t1 - t0) * a / (a + b), h = tw - t0, k = t1 - tw;
  // вдоль стены скорость не меняется: высота и бок находятся из неё
  const y = (() => { // y_w = p0.y + v*h + g h²/2 (v — у стены), p1.y = y_w + v*k − g k²/2
    const v = (p1.y - p0.y - G * h * h / 2 + G * k * k / 2) / (h + k); return p0.y + v * h + G * h * h / 2; })();
  const w = V(lerp(p0.x, p1.x, h / (h + k)), y, zw);
  return [flight(t0, p0, tw, w), flight(tw, w, t1, p1)];
}
/** Путь мяча из кусков, идущих подряд; T — период. turn(t) — угловая скорость мяча, рад/с (Vector3). */
export function ballWay(parts, T, { turn = () => V(0, 0, 0), fps = 60 } = {}) {
  const at = (t) => { for (const u of [t, t + T, t - T]) { const p = parts.find((s) => u >= s.from - 1e-9 && u <= s.to + 1e-9); if (p) return p.at(u); } throw new Error(`мяч нигде: ${t}`); };
  const n = Math.round(T * fps) * 4, dt = T / n, q = [new THREE.Quaternion()];
  for (let i = 0; i < n; i++) { const w = turn((i + 0.5) * dt), a = w.length() * dt; q.push(a ? new THREE.Quaternion().setFromAxisAngle(w.clone().normalize(), a).multiply(q[i]) : q[i].clone()); }
  // к концу круга мяч должен повернуться так же, как в начале: разница незаметно раздаётся всем кадрам
  const back = q[n].clone().invert(), one = new THREE.Quaternion();
  if (back.w < 0) back.set(-back.x, -back.y, -back.z, -back.w);
  const turned = (t) => { const x = mod(t, T) / dt, i = Math.min(n - 1, Math.floor(x)); return q[i].clone().slerp(q[i + 1], x - i).multiply(one.clone().slerp(back, (i + x - i) / n)); };
  return { at, turned, track: (t, off = V(0, 0, 0)) => { const p = at(mod(t, T)).sub(off), r = turned(t); return [round(p.x), round(p.y), round(p.z), ...r.toArray().map((v) => round(v, 1e5))]; } };
}

// ---------- руки ----------
/** Поворот правой кисти, при котором рукоять (или мяч) лежит вдоль along (от большого пальца к мизинцу), а ладонь смотрит на palm. */
export function handQ(b, s, along, palm) {
  const x = along.clone().normalize(), y = palm.clone().addScaledVector(x, -palm.dot(x)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))).multiply(own(b, s).invert());
}
/** Оси рукояти внутри кисти. У левой руки — такой же правый базис, посчитанный по её ладони. */
function own(b, s) {
  const h = b.holds[s], x = h.along.clone().normalize(), y = h.palm.clone().addScaledVector(x, -h.palm.dot(x)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
}
/** Запястье — в точке p, кисть повёрнута как q (мир), локоть смотрит в сторону pole. Предплечье поворачивается так, чтобы запястье было прямее. Возвращает, насколько оно согнуто, °. */
export function wristTo(b, s, p, q, pole) {
  const J = b.rig.joints[b.id('radius_' + s)], axis = J.dof.find(([n]) => n === 'supination')[1], goal = p.clone();
  let sup = -80, off = 0;
  for (let i = 0; i < 3; i++) {
    b.aimAt(s, within(b, s, goal), pole, 0);
    b.arm[s].supination = sup; b.arm[s].fixed = undefined;
    b.plant(s, q);
    const f = b.arm[s].fixed, a = deg(2 * Math.atan2(f.x * axis.x + f.y * axis.y + f.z * axis.z, f.w)), turn = a > 180 ? a - 360 : a < -180 ? a + 360 : a;
    sup = Math.min(8, Math.max(-178, sup + turn));
    b.arm[s].supination = sup;
    off = b.plant(s, q) * 0 + deg(2 * Math.acos(Math.min(1, Math.abs(b.arm[s].fixed.w))));
    goal.add(p).sub(b.joint('hand_' + s));
  }
  const e = { bend: off, miss: b.joint('hand_' + s).distanceTo(p) * 1000 };
  (b.log ??= []).push({ s, t: b.now ?? 0, ...e });
  return e;
}
/** Середина того, что в руке (мяч, рукоять), — в точке c, along и palm — как у handQ. */
export function holdAt(b, s, c, along, palm, pole) {
  const q = handQ(b, s, along, palm);
  return wristTo(b, s, c.clone().sub(b.holds[s].at.clone().applyQuaternion(q)), q, pole);
}
/**
 * То же подбором всех углов руки сразу: место — точно, а поворот кисти и локоть — насколько позволяют суставы. Для больших размахов, где заранее не знаешь, куда ляжет локоть.
 * soft — насколько важен поворот (1 — обычно); начинает с прошлого кадра, поэтому идёт плавно.
 */
export function reachHold(b, s, c, along_, palm, pole, { soft = 1, wrist = 0, elbow = 60, lim, exact = false } = {}) {
  const was = (b.memory ??= {})[s], now = b.arm[s];
  const solve = (n) => { let r; const goal = within(b, s, c, 0.6, 0.004); for (let i = 0; i < n; i++) r = b.reach(s, (h) => [at(h.hold, goal, 3000), along(h.dir, along_, 22 * soft), along(h.palm, palm, 22 * soft), elbowTo(h, pole, elbow)], { wrist, lim: { hand: [-72, 62], deviation: [-26, 34], ...lim }, iters: 40 }); return r.error; };
  if (was) { b.arm[s] = { ...was, protraction: now.protraction, elevation: now.elevation, fixed: undefined }; solve(1); }
  else {
    // первый раз: от нынешнего положения руки, от точного решения и от нескольких обычных — что ближе к задуманному
    const side = { protraction: now.protraction, elevation: now.elevation }, tries = [() => { b.arm[s] = { ...now, fixed: undefined }; }, () => holdAt(b, s, c, along_, palm, pole), ...[[30, 20, 90, -80], [70, 20, 60, -40], [110, 25, 70, -100], [20, 10, 60, -150]].map(([flexion, abduction, el, supination]) => () => b.setArm(s, { flexion, abduction, rotation: -15, elbow: el, supination, hand: 0, deviation: 0, ...side }))];
    let best;
    for (const f of exact ? [tries[1]] : tries) { f(); const error = solve(3); if (!best || error < best.error * 0.97) best = { error, arm: { ...b.arm[s], quat: b.arm[s].quat.clone() } }; }
    b.arm[s] = best.arm;
  }
  const h = b.hand(s);
  (b.log ??= []).push({ s, t: b.now ?? 0, bend: Math.abs(b.arm[s].hand), miss: h.hold.distanceTo(c) * 1000, turn: Math.max(deg(h.dir.angleTo(along_)), deg(h.palm.angleTo(palm))) });
  b.memory[s] = armOf(b, s); b.memory[s].hand = h.a.hand; b.memory[s].deviation = h.a.deviation;
}
/** Не дальше длины руки: точка мягко подтягивается к плечу. */
function within(b, s, p, max = 0.512, w = 0.006) {
  const h = b.joint('upper_arm_' + s), v = p.clone().sub(h), d = v.length();
  return h.addScaledVector(v, (max - w * Math.log(1 + Math.exp((max - d) / w))) / d);
}
/**
 * Раскрытая кисть на мяче радиуса r: каждая фаланга ложится на шар. spread — разведение пальцев, lift — на сколько ладонь не достаёт до мяча, м.
 * Возвращает { grip, offset } для Body: держим «середину мяча».
 */
export function onSphere(fig, r, { spread = [-13, -4, 5, 15], lift = 0.006, thumb = [10, 42, 0, 8, 8] } = {}, log) {
  const palm = fig.meta.anchors.palm_r, out = V(...palm.back).negate().normalize(), part = (n) => fig.select(new RegExp(`^${n}_r$`)), J = fig.rig.index.get('hand_r'), names = ['index', 'middle', 'ring', 'little'], grip = {};
  const gap = (w, p, c) => { const { P } = fig.surface(w, p); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return (m - r) * 1000; };
  const at = V(...palm.offset), w0 = fig.pose({}).world, hand = part('hand');
  // ладонь: мяч придвинут к ней так, чтобы между ними остался просвет lift
  for (let i = 0; i < 12; i++) at.addScaledVector(out, lift - gap(w0, hand, at.clone().applyMatrix4(w0[J])) / 1000);
  const solve = (parts, x0, set, lim, keep) => { const own = parts.map(part).filter((p) => p.ids.length), f = (x) => { Object.assign(grip, set(x)); const w = fig.pose(Object.fromEntries(Object.entries(grip).map(([k, v]) => [k + '_r', v]))).world, c = at.clone().applyMatrix4(w[J]); return own.map((p, i) => { const g = gap(w, p, c); return (g + 0.5) * (g < -1 ? 2 : [0.35, 0.7, 1][i]); }).concat(x.map((v, i) => (v - x0[i]) * keep)); }, m = minimize(x0, f, lim, { h: 0.2 }); f(m.x); return m; };
  names.forEach((n, i) => solve([1, 2, 3].map((k) => `${n}_0${k}`), [18, 22, 14], (x) => ({ [n + '_01']: { flexion: x[0], spread: spread[i] }, [n + '_02']: { flexion: x[1] }, [n + '_03']: { flexion: x[2] } }), [[-15, 70], [2, 60], [2, 40]], 0.03));
  solve(['thumb_01', 'thumb_02', 'thumb_03'], thumb, (x) => ({ thumb_01: { flexion: x[0], abduction: x[1], rotation: x[2] }, thumb_02: { flexion: x[3] }, thumb_03: { flexion: x[4] } }), [[-25, 40], [0, 62], [-20, 20], [-8, 40], [-8, 45]], 0.05);
  if (log) { const w = fig.pose(Object.fromEntries(Object.entries(grip).map(([k, v]) => [k + '_r', v]))).world, c = at.clone().applyMatrix4(w[J]); log(`кисть на мяче, просвет, мм: ${['hand', ...[...names, 'thumb'].flatMap((n) => [1, 2, 3].map((k) => `${n}_0${k}`))].map((n) => `${n} ${gap(w, part(n), c).toFixed(1)}`).join(', ')}`); }
  return { grip, offset: at.toArray() };
}
/** Кисть, заданная по-человечески (для правой руки): куда смотрит ладонь и куда — пальцы. Для левой — отражение. Возвращает along и palm для holdAt. */
export function facingHand(s, palm, fingers) {
  const p = palm.clone().normalize(), f = fingers.clone().addScaledVector(p, -fingers.dot(p)).normalize(), a = p.clone().cross(f);
  return s === 'r' ? [a, p] : [flip(a), flip(p)];
}
/** Запомнить руку, чтобы потом смешать: кисть хранится поворотом. */
export function armOf(b, s) {
  b.rebase(s);
  const a = b.arm[s];
  return { ...a, quat: a.quat.clone(), fixed: a.fixed?.clone() ?? b.rig.compose(b.id('hand_' + s), { flexion: a.hand, deviation: a.deviation }) };
}
/** Рука углами, как у setArm, сразу в виде для смешивания. */
export const free = (b, s, a) => armOf(b.setArm(s, a), s);
/** Между двумя положениями руки: k = 0 — первое, 1 — второе. */
export function mixArm(b, s, A, B, k) {
  const o = { ...A, quat: A.quat.clone().slerp(B.quat, k), fixed: A.fixed.clone().slerp(B.fixed, k) };
  for (const n of ['elbow', 'supination', 'protraction', 'elevation']) o[n] = lerp(A[n], B[n], k);
  b.arm[s] = o;
}
/** Пальцы между двумя позами. */
export const mixFingers = (A, B, k) => Object.fromEntries(Object.keys({ ...A, ...B }).map((n) => [n, Object.fromEntries([...new Set([...Object.keys(A[n] ?? {}), ...Object.keys(B[n] ?? {})])].map((d) => [d, lerp(A[n]?.[d] ?? 0, B[n]?.[d] ?? 0, k)]))]));

// ---------- корпус ----------
/** Повернуть голову к точке p (мир): шея делит поворот на три сустава и не гнётся дальше предела. share — какую часть поворота берёт голова. */
export function look(b, p, { share = 1, yaw = 62, up = 42, down = 40 } = {}) {
  b.neck = {};
  const w = b.world(), head = b.joint('head', w), chest = new THREE.Quaternion().setFromRotationMatrix(w[b.id('spine_05')]).invert(), d = p.clone().sub(head).applyQuaternion(chest);
  // цель почти над макушкой или под подбородком: «вправо» и «влево» там меняются местами за один кадр — голова только запрокидывается, а не поворачивается
  const cap = (x, m) => m * Math.tanh(x / m), tall = deg(Math.atan2(Math.abs(d.y), Math.hypot(d.x, d.z))), side = 1 - soft((tall - 62) / 20);
  const a = cap(deg(Math.atan2(d.x, d.z)) * share, yaw) * side, e = deg(Math.atan2(-d.y, Math.hypot(d.x, d.z))) * share;
  b.neck = { rotation: a / 3, flexion: (e > 0 ? cap(e, down) : cap(e, up)) / 3 };
}

// ---------- ноги ----------
/**
 * Человек, который ходит по площадке. spec:
 *   total — секунд в повторе, fps; advance — на сколько он продвинулся за повтор (Vector3), cam(t) — где камера: всё показывается относительно неё;
 *   hips(t) — середина между тазобедренными суставами, posture(t, b) — задаёт b.yaw, b.pitch, b.pelvis, b.spine, b.neck;
 *   feet: { r, l } — следы по порядку: { on, off, x, z, h, land, flat, rise, lift, swing } —
 *     моменты касания и отрыва (off может быть больше total), где подушечка стопы, h — куда смотрит носок (° в мире, можно функцией времени), land — наклон стопы при касании
 *     (плюс — на пятку), flat — за сколько секунд она ложится, rise — за сколько до отрыва поднимается пятка, lift — на сколько °;
 *     swing — мах после этого следа, ключи по порядку: { k: доля маха, thigh, knee, pitch, side, h } — углы бедра и колена (бедро — от отвеса вперёд, side — стопа наружу, м), или
 *     { k, up, pitch, h } — стопа на высоте up над полом на полпути, или { k, at: [x, y, z], pitch, roll, h, pole } — голеностоп точно в этой точке;
 *   from — с какого момента начинается показ (он виден на картинке);
 *   arms(t, b) — руки; gear(frames), levels, phases, tracks(t) — остальное.
 */
export function player(fig, log, spec) {
  const { total: T, fps = 30, advance = V(0, 0, 0), cam = () => V(0, 0, 0), hips, posture, feet, arms = () => {}, tracks = () => ({}), levels, gear, phases = [{ id: 'hold', dur: T }], ball, body = {}, ground = 0, reach = 0.012, start, from = 0, warm = true } = spec;
  const b = new Body(fig, body), R = rolling(fig), J = (n) => fig.rig.joints[fig.rig.index.get(n)].offset, l1 = J('shin_r').length(), l2 = J('foot_r').length(), full = l1 + l2;
  start?.(b);
  const lost = { mm: 0, t: 0 }, warn = (mm, t, s) => { if (mm > lost.mm) Object.assign(lost, { mm, t, s }); };
  // взгляд (look) зависит от того, где стоит тело: корпус — на место — и ещё раз корпус, иначе голова смотрит из прошлого кадра
  const trunk = (t) => { posture(t, b); b.hipsAt(hips(t)); posture(t, b); };
  const hipOf = (t, s) => { trunk(t); return b.joint('thigh_' + s); };
  const memo = new Map(), hip = (t, s) => { const k = `${s}${t.toFixed(6)}`; if (!memo.has(k)) memo.set(k, hipOf(t, s)); return memo.get(k); };
  const headOf = (f, t) => (typeof f.h === 'function' ? f.h(t) : f.h ?? 0);
  /** Голеностоп стопы, катящейся вокруг своей подушечки: a — наклон (носок вверх — плюс). */
  const ankleOn = (f, a, h) => { const [z, y] = R.at(a, 0), d = heading(h); return V(f.x, ground + (f.y ?? 0) + y - 0.0015, f.z).addScaledVector(d, z - R.ball[0]); };
  const stand = (f, s, t) => {
    const H = hip(t, s), h = headOf(f, t), land = f.land ?? -14, flat = f.flat ?? 0.09, rise = f.rise ?? 0.14, lift = f.lift ?? 30, u = (t - f.on) / flat;
    let a = u < 1 ? land * (1 - u) ** 2 * (1 + 2 * u) : 0;
    const v = (t - f.off + rise) / rise;
    if (v > 0) a -= lift * v * v;
    if (f.keep) a -= f.keep * soft(u) * (1 - soft(v)); // бег на носках: пятка до пола не доходит
    // ноги не хватает — пятка поднимается сама, и начинает это заранее
    const far = (x) => ankleOn(f, x, h).distanceTo(H), d = far(a), m = full - reach, w = 0.006, goal = -w * Math.log(Math.exp((m - d) / w) + 1) + m;
    // (если таз не впереди стопы, а позади, подъём пятки не помогает — тогда нужен другой шаг)
    if (d > goal + 1e-5 && H.clone().sub(ankleOn(f, a, h)).dot(heading(h)) > 0.02 && far(Math.min(a, 0) - 12) < d - 0.002) {
      let lo = Math.min(a, 0), hi = -62;
      if (far(lo) > goal) { if (far(hi) > goal) lo = hi; else for (let i = 0; i < 40; i++) { const c = (lo + hi) / 2; if (far(c) > goal) lo = c; else hi = c; } a = a > 0 ? a + lo : lo; }
    }
    warn((far(a) - full) * 1000, t, s);
    return { ankle: ankleOn(f, a, h), a, e: a < 0 ? -a : 0, h, roll: f.roll ?? 0, H, up: false };
  };
  // мах: между следами голеностоп считается от тазобедренного сустава — таз поднимается, и нога вместе с ним
  const list = {}, moved = (f, k) => ({ ...f, on: f.on + k * T, off: f.off + k * T, x: f.x + k * advance.x, z: f.z + k * advance.z, base: f });
  for (const s of SIDES) {
    const own = feet[s], all = [-1, 0, 1, 2].flatMap((k) => own.map((f) => moved(f, k)));
    // функция времени в h относится к своему кругу
    all.forEach((f) => { if (typeof f.h === 'function') { const g = f.h, by = f.on - f.base.on; f.h = (t) => g(t - by); } });
    list[s] = all.map((f, i) => {
      const n = all[i + 1];
      if (!n || n.on <= f.off + 1e-6 || f.off > 1.6 * T || n.on < -0.6 * T) return { f, n };
      const d = 1e-3, A = stand(f, s, f.off), A0 = stand(f, s, f.off - d), B = stand(n, s, n.on), B1 = stand(n, s, n.on + d), len = n.on - f.off, side = s === 'r' ? -1 : 1;
      const rel = (q) => q.ankle.clone().sub(q.H), va = rel(A).sub(rel(A0)).divideScalar(d), vb = rel(B1).sub(rel(B)).divideScalar(d), nodes = [];
      vb.y -= n.drop ?? 0.4; // стопа опускается на пол, а не подъезжает к нему по касательной
      for (const key of f.swing ?? [{ k: 0.45, up: 0.07 }]) {
        const t = f.off + key.k * len, H = hip(t, s), near = lerp(A.h, B.h, soft(key.k)), h = key.h ?? near;
        let r;
        if (key.at) r = V(...key.at).add(V(f.x - f.base.x, 0, f.z - f.base.z)).sub(H);
        else if (key.thigh !== undefined) {
          trunk(t);
          const y = key.face ?? b.yaw, th = rad(key.thigh), sh = rad(key.thigh - key.knee), fw = heading(y), out = heading(y + 90).multiplyScalar(side * (key.side ?? 0));
          r = V(0, -l1 * Math.cos(th) - l2 * Math.cos(sh), 0).addScaledVector(fw, l1 * Math.sin(th) + l2 * Math.sin(sh)).add(out);
        } else {
          const p = A.ankle.clone().lerp(B.ankle, soft(key.k) * 0.5 + key.k * 0.5), a = key.pitch ?? lerp(A.a, B.a, key.k) - 8;
          if (key.x) p.x += key.x; if (key.z) p.z += key.z;
          p.y = ground + key.up + R.low(a, 4); r = p.sub(H);
        }
        nodes.push({ t, r, a: key.pitch, roll: key.roll ?? 0, h: key.h, pole: key.pole, vel: key.vel });
      }
      const ch = (get, a, c, va0 = 0, vb0 = 0) => { const k = nodes.map((o) => [o.t, get(o)]).filter(([, v]) => v !== undefined); return clamped([[f.off, a], ...k, [n.on, c]], va0, vb0); };
      const xyz = ['x', 'y', 'z'].map((c) => ch((o) => o.r[c], rel(A)[c], rel(B)[c], va[c], vb[c]));
      const a = ch((o) => o.a, A.a, B.a, (A.a - A0.a) / d, (B1.a - B.a) / d), h = ch((o) => o.h, A.h, B.h), ro = ch((o) => o.roll, f.roll ?? 0, n.roll ?? 0), pole = ch((o) => o.pole ?? 0, 0, 0);
      const air = (t) => { const u = (t - f.off) / len, e = lerp(lerp(A.e, 4, soft(u / 0.4)), B.e, soft((u - 0.65) / 0.35)); return { rel: V(...xyz.map((g) => g(t))), a: a(t), e, h: h(t), roll: ro(t), pole: pole(t), up: true, u }; };
      return { f, n, air };
    });
  }
  const leg = (t, s) => {
    for (const { f, n, air } of list[s]) {
      if (t >= f.on - 1e-9 && t <= f.off + 1e-9) return stand(f, s, t);
      if (n && t > f.off && t < n.on) return air(t);
    }
    throw new Error(`нет ноги ${s} для ${t}`);
  };
  const low = { mm: 0, t: 0 };
  const legs = (t) => {
    const out = {};
    for (const s of SIDES) {
      const g = leg(t, s), H = b.joint('thigh_' + s), left = s === 'l';
      let p = g.ankle?.clone();
      if (g.up) {
        // нога не длиннее самой себя: у прямой ноги кривая мягко подтягивается к суставу
        const L = g.rel.length(), most = full - 0.004; p = g.rel.clone().multiplyScalar(Math.min(1, (most - 0.006 * Math.log(1 + Math.exp((most - L) / 0.006))) / L)).add(H);
        // стопа не уходит в пол: у самой земли кривая мягко приподнимается
        const free = p.y - ground - R.low(g.a, g.e), k = 0.004;
        if (free < 0.02) { const lift = k * Math.log(1 + Math.exp((0.001 - free) / k)) * Math.min(1, 12 * g.u * (1 - g.u)); p.y += lift; if (free < low.mm) Object.assign(low, { mm: free, t, s }); }
      }
      const dir = heading(g.h), axis = Y.clone().cross(dir).normalize(), hh = left ? -g.h : g.h;
      const base = spin(Y, R.yaw + hh), flat = left ? flipQ(base) : base, tip = (a) => { const q = new THREE.Quaternion().setFromAxisAngle(axis, rad(-a)); if (g.roll) q.premultiply(new THREE.Quaternion().setFromAxisAngle(dir, rad(g.roll * (left ? -1 : 1)))); return q.multiply(flat); };
      const diff = mod(g.h - b.yaw + 180, 360) - 180, pole = heading(b.yaw + diff * 0.62 + (g.pole ?? 0) * (left ? 1 : -1));
      const r = b.legTo(s, { p, q: tip(g.a), toes: tip(g.a + g.e), pole });
      warn(r.miss, t, s);
      out[s] = { ...g, ankle: p, knee: r.knee };
    }
    return out;
  };
  const place = (t) => { trunk(t); return legs(t); };
  const pose = (t) => { b.now = t; const l = place(t); arms(t, b, l); return l; };
  const api = { b, pose, place, leg, R, l1, l2 };
  const way = ball?.(api), off = (t) => cam(t);
  api.way = way;
  if (way && arms) { for (let i = 0; i < 6; i++) pose(from); if (warm) delete b.memory; for (let i = warm ? Math.round(0.8 * fps) : -1; i >= 0; i--) pose(from - i / fps); } // разгон: круг смыкается без рывка
  const rhythm = { total: T, phases: (() => { let x = 0; return phases.map((p) => ({ ...p, dur: undefined, from: round(x), to: round(x += p.dur) })); })(), u: () => 1 };
  rhythm.phases.forEach((p) => delete p.dur);
  if (Math.abs(Math.round(T * fps) / fps - T) > 1e-6) throw new Error(`повтор ${T} с не делится на кадры`);
  b.log = [];
  const reads = [], out = b.repeat(rhythm, (at) => {
    const t = from + at, l = pose(t), c = off(t); reads.push(l);
    b.shift.sub(c);
    return { tracks: { ...(way ? { ball: way.track(t, c) } : {}), ...tracks(t, b, c) } };
  }, { fps, log, grips: spec.grips ?? '' });
  if (lost.mm > 0.5) log(`НОГА НЕ ДОСТАЁТ ${lost.mm.toFixed(1)} мм на ${lost.t.toFixed(2)} с (${lost.s})`);
  if (low.mm < -0.003) log(`мах ниже пола на ${(-low.mm * 1000).toFixed(0)} мм на ${low.t.toFixed(2)} с (${low.s})`);
  for (const s of SIDES) {
    const own = b.log.filter((e) => e.s === s); if (!own.length) continue;
    const m = own.reduce((a, e) => (e.miss > a.miss ? e : a)), w = own.reduce((a, e) => (e.bend > a.bend ? e : a)), short = own.filter((e) => e.miss > 3);
    log(`кисть ${s}: запястье согнуто до ${w.bend.toFixed(0)}° (${w.t.toFixed(2)} с), не достаёт до ${m.miss.toFixed(1)} мм (${m.t.toFixed(2)} с)${short.length ? `; больше 3 мм: ${[...new Set(short.map((e) => `${e.t.toFixed(2)}:${e.miss.toFixed(0)}`))].slice(0, 24).join(' ')}` : ''}${own[0].turn !== undefined ? `; поворот не выдержан до ${Math.max(...own.map((e) => e.turn ?? 0)).toFixed(0)}° (${own.reduce((a, e) => (e.turn > a.turn ? e : a)).t.toFixed(2)} с)` : ''}`);
  }
  // проверки: колени, скольжение и глубина стоп, просвет до мяча
  const knee = (s) => reads.map((l) => l[s].knee), most = (a) => `${Math.min(...a).toFixed(0)}–${Math.max(...a).toFixed(0)}`;
  log(`колени ${most(knee('r'))} и ${most(knee('l'))}°, таз ${cm(Math.min(...out.frames.map((f) => fig.joint(f.world, 'thigh_r').y)))}–${cm(Math.max(...out.frames.map((f) => fig.joint(f.world, 'thigh_r').y)))} см`);
  slide(fig, out.frames, { fps, ground, off: (t) => off(from + t) }, log);
  if (way) touch(fig, out.frames, out.tracks.ball, spec.r, fps, log, from);
  const own = {}, more = {};
  for (const [k, v] of Object.entries(out.tracks)) (['bar', 'lever', 'grip', 'gripL'].includes(k) ? own : more)[k] = v;
  return { frames: out.frames, tempo: rhythm, api, extra: { fps, ...own, ...(Object.keys(more).length ? { tracks: more } : {}), levels, gear: gear(out.frames, out.tracks), ...(spec.fit ? { fit: spec.fit } : {}) } };
}

/** Скользит ли стопа по земле и не уходит ли в неё. */
function slide(fig, frames, { fps, ground, off }, log) {
  const n = frames.length;
  for (const s of SIDES) {
    const part = fig.select(new RegExp(`^(foot|toes)_${s}`)), start = new Map();
    let slip = 0, deep = 0, when = 0, at = 0;
    for (let i = 0; i < n; i++) {
      const { P } = fig.surface(frames[i].world, part), c = off(i / fps);
      for (let v = 0; v < part.ids.length; v++) {
        const y = P[v * 3 + 1] - ground, x = P[v * 3] + c.x, z = P[v * 3 + 2] + c.z;
        if (y < deep) { deep = y; when = i / fps; }
        if (y > 0) { start.delete(v); continue; }
        const w = start.get(v);
        if (!w) start.set(v, [x, z]); else { const d = Math.hypot(x - w[0], z - w[1]); if (d > slip) { slip = d; at = i / fps; } }
      }
    }
    log(`стопа ${s}: скользит до ${(slip * 1000).toFixed(1)} мм (${at.toFixed(2)} с), утоплена до ${(-deep * 1000).toFixed(1)} мм (${when.toFixed(2)} с)`);
  }
}
/** Где мяч касается тела и не заходит ли в него: просвет между мячом и кожей по кадрам, мм. */
export function touch(fig, frames, ball, r, fps, log, from = 0) {
  const own = (v) => { let b = 0; for (let k = 1; k < 4; k++) if (fig.W[v * 4 + k] > fig.W[v * 4 + b]) b = k; return fig.rig.joints[fig.J[v * 4 + b]].name; };
  const list = frames.map((f, i) => {
    const { P } = fig.surface(f.world), [x, y, z] = ball[i];
    let m = Infinity, w = 0;
    for (let v = 0; v < P.length; v += 3) { const d = (P[v] - x) ** 2 + (P[v + 1] - y) ** 2 + (P[v + 2] - z) ** 2; if (d < m) { m = d; w = v / 3; } }
    return { t: from + i / fps, gap: (Math.sqrt(m) - r) * 1000, name: own(w), y: y - r };
  });
  const deep = list.filter((e) => e.gap < -4), near = list.filter((e, i) => e.gap < 12 && e.gap <= list[(i + 1) % list.length].gap && e.gap <= list[(i + list.length - 1) % list.length].gap);
  log(`мяч касается: ${near.slice(0, 14).map((e) => `${e.t.toFixed(2)} с ${e.name} ${e.gap.toFixed(1)}`).join(', ')}`);
  if (deep.length) log(`МЯЧ В ТЕЛЕ: ${deep.slice(0, 16).map((e) => `${e.t.toFixed(2)} с ${e.name} ${e.gap.toFixed(0)} мм`).join(', ')}`);
  const under = Math.min(...list.map((e) => e.y));
  if (under < -0.002) log(`мяч ниже пола на ${(-under * 1000).toFixed(0)} мм`);
}
/** Мяч радиуса r прижат к коже P вдоль направления n через точку c: где его середина; sink — насколько кожа вдавлена. */
export function onSkin(P, c, n, r, sink = 0.003) {
  const v = V(0, 0, 0);
  let best = -Infinity;
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(c); const s = v.dot(n), d = v.lengthSq() - s * s; if (d < r * r) best = Math.max(best, s + Math.sqrt(r * r - d)); }
  return c.clone().addScaledVector(n, best - sink);
}
/** Скорость куска пути в момент t. */
export const speedAt = (part, t, d = 1e-4) => { const a = Math.max(part.from, t - d), c = Math.min(part.to, t + d); return part.at(c).sub(part.at(a)).divideScalar(c - a); };
/** Путь площадки по кругу: gone — сколько пройдено, loop — длина круга. */
export const turned = (gone, loop) => { const a = 2 * Math.PI * gone / loop; return [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)]; };
/** Точки, которые должны поместиться в кадр вместе с человеком: самые дальние места мяча. */
export function seen(track, r) {
  const out = [];
  for (const k of [0, 1, 2]) for (const s of [-1, 1]) { const p = track.reduce((a, c) => (s * c[k] > s * a[k] ? c : a)); out.push([0, 1, 2].map((i) => round(p[i] + (i === k ? s * r : 0), 1e3))); }
  return out;
}
export { V, Body, SIDES, cm, flip, minimize };
