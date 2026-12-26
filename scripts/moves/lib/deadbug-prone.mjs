// Планки и четвереньки, где руки и ноги работают по очереди: опорные ладони, стопы и колени стоят точно, свободные рука и нога ведутся направлениями костей.
// Голова — к +z, лицом вниз; правая сторона — x < 0. Верх коврика — F.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { X, Y, flip, flipQ } from './body.mjs';
import { armTo, legBy } from './flow-limbs.mjs';
import { openHand } from './hands.mjs';
import { F, SHIN, THIGH, arc, footTurn } from './yoga-floor.mjs';

export const UPPER = 0.2708, FORE = 0.2476;
export const mat = (z, length = 1.83, width = 0.66) => ({ kind: 'mat', width, length, thick: F, z });
export const side = (s, v) => (s === 'r' ? v : flip(v));
export const sideQ = (s, q) => (s === 'r' ? q : flipQ(q));

/** Свободная мягкая кисть: пальцы почти прямые, вместе. */
const SOFT = { spread: -3, curl: [[8, 10, 12, 14], [12, 14, 16, 18], [8, 10, 10, 12]], thumb: { thumb_01: { flexion: 0, abduction: 2, rotation: 0 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 12 } } };
/** Две кисти: H — ладонь на полу, soft — свободная. between(k) — пальцы между ними. */
export function twoHands(fig, log) {
  const H = openHand(fig, { spread: 5 }, log), soft = openHand(fig, SOFT), names = new Set([...Object.keys(H.fingers), ...Object.keys(soft.fingers)]);
  const mix = (a, b, k) => Object.fromEntries([...names].map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n] ?? {}), ...Object.keys(b[n] ?? {})])].map((c) => [c, lerp(a[n]?.[c] ?? 0, b[n]?.[c] ?? 0, k)]))]));
  return { H, soft, between: (k) => (k <= 0 ? H.fingers : mix(H.fingers, soft.fingers, Math.min(1, k * 1.6))) };
}

/**
 * Рука от опоры (k = 0) до свободного положения (k = 1). palm — { p, q } на полу (для правой); pole — локоть у опорной руки.
 * free: { lift — на сколько м рука короче на полпути (локоть подгибается, ладонь не метёт по коврику); upper, fore — куда смотрят плечо и предплечье; back, dir — куда смотрят тыл кисти и пальцы; pole } — всё для правой руки.
 */
export function armMix(b, s, hands, palm, pole, free, k) {
  b.fingers[s] = hands.between(k);
  if (k <= 0 || !free) return armTo(b, s, { p: side(s, palm.p), q: sideQ(s, palm.q), pole: side(s, pole) }, { straight: -8 });
  const q = palm.q.clone().slerp(hands.soft.turn(free.back, free.dir), k);
  const goal = free.upper.clone().normalize().multiplyScalar(UPPER).addScaledVector(free.fore.clone().normalize(), FORE);
  const p = (S) => { // от плеча к запястью: направление — по дуге, длина — ровно
    const a = palm.p.clone().sub(side(s, S)), l = lerp(a.length(), goal.length(), k) - (free.lift ?? 0.05) * (4 * k * (1 - k)) ** 0.6;
    return side(s, side(s, S).clone().addScaledVector(arc(a, goal, k), l));
  };
  return armTo(b, s, { p, q: sideQ(s, q), pole: side(s, arc(pole, free.pole, k)) }, { straight: -8 });
}

const hipOf = (b, s) => { const w = b.world(); return { M: w[b.rig.joints[b.id('thigh_' + s)].parent], H: b.joint('thigh_' + s, w) }; };
/** Стопа, если голень идёт вдоль shin, а ось колена — axis (для правой): point — насколько вытянут носок, °. */
function footAt(b, shin, axis, point) {
  const f = shin.clone().cross(axis).normalize(), c = Math.cos(rad(point)), k = Math.sin(rad(point));
  return footTurn(b.fig, f.clone().multiplyScalar(c).addScaledVector(shin, k), shin.clone().multiplyScalar(-c).addScaledVector(f, k));
}
/** Бедро и голень на пути от [t0, s0] к [t1, s1]: out — на полпути колено уходит наружу, fold — пятка поднимается к ягодице: так нога проходит над полом под телом. */
export function swing(t0, s0, t1, s1, k, { out = 0, fold = 0 } = {}) {
  const h = (4 * k * (1 - k)) ** 1.5;
  return [arc(t0, t1, k).add(V(-out * h, 0, 0)).normalize(), arc(s0, s1, k).add(V(0, fold * h, 0)).normalize()];
}
/**
 * Нога от опоры (k = 0) до свободного положения (k = 1). spot — { p, q, toes } на полу, для своей стороны; axis0 — ось колена в опоре.
 * free: { thigh, shin — направления бедра и голени, point — носок } — для правой; ось колена — поперёк бедра и голени. out, fold — см. swing. У стоящей на колене ноги в spot есть ещё K — колено.
 * Стопа не заходит в коврик: если надо, вся нога чуть приподнимается.
 */
export function legMix(b, s, spot, free, k, { axis0 = X, out = 0, fold = 0, clear = 0.004, toes = 8 } = {}) {
  const { M, H } = hipOf(b, s), ax0 = side(s, axis0);
  if (s === 'l') ax0.negate();
  const stand = () => (spot.K ? b.legTo(s, { ...spot, pole: spot.K.clone().sub(H) }) : legBy(b, s, { ...spot, axis: ax0 }, M));
  const r0 = stand();
  if (k <= 0 || !free) return r0;
  const w = b.world(), K = b.joint('shin_' + s, w), A = b.joint('foot_' + s, w), [t, h] = swing(side(s, K.clone().sub(H)), side(s, A.clone().sub(K)), free.thigh, free.shin, k, { out, fold });
  const kf = k ** 1.4, axis = t.clone().cross(h), q1 = footAt(b, h, axis.addScaledVector(axis0, 0.3 * (1 - Math.min(1, axis.length())) ** 2).normalize(), free.point ?? 30);
  const p = side(s, t.clone().multiplyScalar(THIGH).addScaledVector(h, SHIN)).add(H), q = spot.q.clone().slerp(sideQ(s, q1), kf), curl = sideQ(s, q1.clone().multiply(new THREE.Quaternion().setFromAxisAngle(X, rad(toes))));
  const a = side(s, axis.clone()); if (s === 'l') a.negate();
  const put = () => legBy(b, s, { p, q, toes: spot.toes.clone().slerp(curl, kf), axis: a }, M);
  let r = put();
  const low = b.gap(b.patch('стопа ' + s, new RegExp(`^(foot|toes|shin)_${s}`)), Y, F);
  const want = Math.min(1, k * 60) * clear;
  if (low < want) { p.y += want - low; r = put(); }
  return { ...r, low, lift: Math.max(0, want - low) };
}
/** На сколько центр тяжести в стороне от линии между опорами a и c (в плане), м; плюс — к +x. */
export function aside(b, a, c) { const m = b.com(), k = (m.z - a.z) / (c.z - a.z); return m.x - lerp(a.x, c.x, k); }
export { F, THIGH, arc };
