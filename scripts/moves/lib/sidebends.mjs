// Наклоны и повороты стоя: стопы на полу, таз почти на месте, наклон делят позвонки, центр тяжести (вместе с грузом) — над опорой.
// Правая сторона — x < 0. Углы — в градусах, длины — в метрах; доля c от −1 до 1: плюс — работает правая сторона.
import * as THREE from 'three';
import { V, deg, lerp, rad, s5, tempo } from './kit.mjs';
import { Body, SIDES, X, Y, Z, at, cm, elbowTo, flip, flipQ, other, sign, spin, taking, xyz } from './body.mjs';
import { armTo, bones, legBy, footing as soles } from './flow-limbs.mjs';
import { sway } from './lunge-kit.mjs';
import { weight } from './plankwork.mjs';
import { SHIN, THIGH, arc, footTurn } from './yoga-floor.mjs';
import { minimize, root } from './solve.mjs';

export const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);
export const side = (s, v) => (s === 'r' ? v.clone() : flip(v));
export const sideQ = (s, q) => (s === 'r' ? q : flipQ(q));
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
/** Доля пути между a и c: плавно, со стоянкой на концах. */
export const part = (t, a, c) => s5(clamp01((t - a) / (c - a)));
export const sum = (a) => a.reduce((s, v) => s + v, 0);

/** Как наклон вбок делят позвонки снизу вверх: больше всего — поясница и низ груди. */
export const BEND = [0.9, 1.15, 1.2, 1.05, 0.7];
/** Как поворот делят позвонки: поясница почти не поворачивается, грудь — сильнее всего. */
export const TURN = [0.45, 0.7, 1.15, 1.35, 1.35];
export const spread = (share, a) => share.map((k) => (k * a) / 5);

/** Стопа, стоящая на полу: { x, z, yaw, phi — подъём пятки } → { p, q, toes } для своей стороны. */
export const spotOf = (b, s, foot) => soles(b.fig).place(s, { z: 0, ...foot });
/**
 * Пятка разгруженной стопы в поочерёдном упражнении (ритм — taking из body.mjs, нога поднимается на отрезке up): за dur секунд до отрыва она плавно поднимается на носок,
 * после касания так же опускается. Возвращает (t, s) → подъём пятки, °.
 */
export function heels(rhythm, { up = 14, dur = 0.36 } = {}) {
  const T = rhythm.total, own = Object.fromEntries(SIDES.map((s) => { const list = rhythm.phases.filter((p) => p.side === s && p.id !== 'touch'), first = list.find((p) => p.id === 'up'), last = list.find((p) => p.id === 'down'); return [s, { from: first.from, long: (last.to - first.from + T) % T }]; }));
  return (t, s) => { const { from, long } = own[s], x = (((t - from + dur) % T) + T) % T - dur; return up * (x < 0 ? s5(1 + x / dur) : x <= long ? 1 : 1 - s5(clamp01((x - long) / dur))); };
}
/** Стопа разворачивается на подушечке: пятка поднята на phi и уходит в сторону, подушечка стоит там же, где стояла у стопы foot. yaw — куда теперь смотрит носок. */
export function pivoted(b, s, foot, { yaw, phi }) {
  const from = spotOf(b, s, foot).ball, now = spotOf(b, s, { ...foot, yaw, phi }), d = from.clone().sub(now.ball).setY(0);
  return { ...now, p: now.p.add(d), ball: from };
}
/** Ось колена стоящей ноги: колено смотрит туда же, куда носок. */
const hinge = (s, yaw) => { const a = side(s, V(Math.cos(rad(yaw)), 0, Math.sin(rad(yaw)))); return s === 'l' ? a.negate() : a; };
const hipOf = (b, s) => { const w = b.world(); return { M: w[b.rig.joints[b.id('thigh_' + s)].parent], H: b.joint('thigh_' + s, w) }; };
export const onSpot = (b, s, spot, yaw = 8) => legBy(b, s, { ...spot, axis: hinge(s, yaw) }, hipOf(b, s).M);

/** Стопа, если голень идёт вдоль shin, а ось колена — axis (для правой): point — насколько вытянут носок, °. */
function footAlong(b, shin, axis, point) {
  const f = shin.clone().cross(axis).normalize(), c = Math.cos(rad(point)), k = Math.sin(rad(point));
  return footTurn(b.fig, f.clone().multiplyScalar(c).addScaledVector(shin, k), shin.clone().multiplyScalar(-c).addScaledVector(f, k));
}
/**
 * Нога от пола (k = 0) до поднятого положения (k = 1). free: { thigh, shin — направления бедра и голени в мире, point — носок } — для правой ноги, у левой отражаются.
 * out, fold — на полпути колено уходит наружу, пятка поднимается сильнее. Стопа сначала отрывается, потом уходит в сторону: пока k < off, она почти над своим местом.
 * Ниже пола (floor) она не опускается: нога чуть приподнимается целиком.
 */
export function raised(b, s, spot, free, k, { yaw = 8, floor = 0, clear = 0.003, out = 0, fold = 0, toes = 8, off = 0.6, hop = 0.03 } = {}) {
  const r0 = onSpot(b, s, spot, yaw);
  if (k <= 0) return { ...r0, up: 0 };
  const { M, H } = hipOf(b, s), w = b.world(), K = b.joint('shin_' + s, w), A = b.joint('foot_' + s, w), h = (4 * k * (1 - k)) ** 1.5, ax0 = hinge('r', yaw);
  const t = arc(side(s, K.clone().sub(H)), free.thigh, k).add(V(-out * h, 0, 0)).normalize(), g = arc(side(s, A.clone().sub(K)), free.shin, k).add(V(0, fold * h, 0)).normalize();
  const axis = t.clone().cross(g), kf = k ** 1.4;
  axis.addScaledVector(ax0, 0.3 * (1 - Math.min(1, axis.length())) ** 2).normalize();
  const q1 = sideQ(s, footAlong(b, g, axis, free.point ?? 25)), curl = q1.clone().multiply(new THREE.Quaternion().setFromAxisAngle(X, rad(toes)));
  const p = side(s, t.clone().multiplyScalar(THIGH).addScaledVector(g, SHIN)).add(H), a = side(s, axis), x = clamp01(k / off), go = x * x * (3 - 2 * x);
  p.x = lerp(spot.p.x, p.x, go); p.z = lerp(spot.p.z, p.z, go); p.y += hop * Math.sin(Math.PI * k) ** 2;
  if (s === 'l') a.negate();
  const put = () => legBy(b, s, { p, q: spot.q.clone().slerp(q1, kf), toes: spot.toes.clone().slerp(curl, kf), axis: a }, M);
  let r = put();
  const low = b.gap(b.patch('стопа ' + s, new RegExp(`^(foot|toes|shin)_${s}`)), Y, floor), want = Math.min(1, k * 60) * clear;
  if (low < want) { p.y += want - low; r = put(); }
  return { ...r, up: Math.max(low, want) };
}

/**
 * Поставить таз: центр тяжести — над точкой (x, z), колено опорной ноги согнуто на knee °. legs() ставит обе ноги, share — какая доля веса на левой ноге (0…1):
 * от неё зависит, по какой ноге считается высота таза. feet — { r, l }, куда встают голеностопы. load() — грузы [[доля массы тела, точка], …].
 * hipX — таз стоит на этом месте по x, а центр тяжести держится только вперёд-назад (наклоны, где таз не уходит в сторону).
 */
export function poised(b, { x = 0, z, knee = 9, share = 0.5, feet, legs, load = () => [], laps = 7, hipX = null }) {
  const long = bones(b.fig, 'leg', 'r').span(knee);
  let res, c;
  for (let i = 0; i < laps; i++) {
    const w = b.world(), y = Object.fromEntries(SIDES.map((s) => { const H = b.joint('thigh_' + s, w), A = feet[s].p; return [s, A.y + Math.sqrt(Math.max(1e-6, long * long - (H.x - A.x) ** 2 - (H.z - A.z) ** 2)) - H.y]; }));
    b.shift.y += lerp(y.r, y.l, share);
    res = legs();
    c = b.com(load());
    b.shift.x += hipX === null ? x - c.x : hipX - b.hips().x; b.shift.z += z - c.z;
  }
  res = legs();
  return { legs: res, com: c };
}

/**
 * Поочерёдно стоять то на одной, то на другой ноге (ритм — taking из body.mjs: up — нога поднимается, top, down, touch — обе стопы на полу).
 * trunk(k, t) ставит корпус, free(k) — поднятое положение ноги (см. raised). Центр тяжести идёт за опорой, как у перевёрнутого маятника, пятка перед отрывом поднимается, после касания опускается.
 * Возвращает { body(k, w, x, heel) — поза по долям, at(t) — поза в этот момент }; w: 1 — вес на левой ноге, −1 — на правой.
 */
export function stepper(b, { foot, spot, z }, { rhythm, trunk, free, knee = 10, load, how, rate = 3.3 }) {
  const lean = weight(rhythm, 0), heel = heels(rhythm), to = (p) => (p.side === 'r' ? foot.x : -foot.x);
  const go = sway(rhythm.phases.filter((p) => p.id !== 'touch').flatMap((p) => [[p.from, to(p)], [p.to - 1e-6, to(p)]]), rhythm.total, rate);
  const body = (k, w, x, up = { r: 0, l: 0 }, t = 0) => {
    trunk(k, t);
    const F = free(k), own = Object.fromEntries(SIDES.map((s) => [s, spotOf(b, s, { ...foot, phi: up[s] })]));
    return poised(b, { x, z, knee, share: (1 + w) / 2, feet: spot, load, legs: () => Object.fromEntries(SIDES.map((s) => [s, raised(b, s, own[s], F, k[s], { yaw: foot.yaw, ...how })])) });
  };
  const at = (t) => { const k = { r: rhythm.u(t, 'r'), l: rhythm.u(t, 'l') }, w = lean(t); return { ...body(k, w, go(t), { r: heel(t, 'r'), l: heel(t, 'l') }, t), k, w }; };
  return { body, at };
}

/** Рука держит рукоять точно: hold — её середина, along — направление от большого пальца к мизинцу, palm — куда смотрит ладонь, pole — куда смотрит локоть; всё в мире, для своей стороны. */
export function gripTo(b, s, { hold, along, palm, pole }, opts) {
  const G = b.holds.r, frame = (x, n) => { const u = x.clone().normalize(), z = u.clone().cross(n).normalize(); return new THREE.Matrix4().makeBasis(u, z.clone().cross(u).normalize(), z); };
  const q = turnOf(frame(side(s, along), side(s, palm)).multiply(frame(G.along, G.palm).invert())), p = side(s, hold).sub(G.at.clone().applyQuaternion(q));
  return armTo(b, s, { p: side(s, p), q: sideQ(s, q), pole }, opts);
}

/** Обе стопы стоят: { foot, spot — куда, z — середина стоп, legs() — поставить ноги }. */
export function feetOn(b, foot) {
  const spot = Object.fromEntries(SIDES.map((s) => [s, spotOf(b, s, foot)]));
  return { foot, spot, z: b.arch({ z: 0, yaw: foot.yaw }), legs: () => Object.fromEntries(SIDES.map((s) => [s, onSpot(b, s, spot[s], foot.yaw)])) };
}
/** Колени и промах ног — для отчёта. */
export const legText = (legs) => `колени ${SIDES.map((s) => legs[s].knee.toFixed(0)).join(' ')}°${SIDES.map((s) => (legs[s].miss > 0.05 ? ` НОГА ${s} НЕ ДОСТАЁТ ${legs[s].miss.toFixed(1)} мм` : '')).join('')}`;

export { Body, SIDES, THREE, V, X, Y, Z, arc, at, cm, deg, elbowTo, flip, flipQ, lerp, minimize, other, rad, root, s5, sign, spin, taking, tempo, xyz };
