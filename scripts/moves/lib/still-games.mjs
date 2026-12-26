// Игры: ладонь на мяче, ракетка и клюшка в руках, мяч у стопы, груди и лба. Поза целиком — pose из still-martial.mjs.
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, flip, flipQ, xyz } from './body.mjs';
import { minimize } from './solve.mjs';
import { openHand, planted } from './hands.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { pose as whole, skin, swing } from './still-martial.mjs';

/** Поза целиком. swing из still-martial при расчёте левой ноги ставит правую на пол, поэтому правая считается ещё раз, а центр тяжести — уже с ней. */
export function pose(b, spec, log) {
  whole(b, spec, log);
  const { kick = {}, feet = {}, over } = spec;
  if (!kick.l) return b;
  const legs = () => { for (const s of ['l', 'r']) { const r = kick[s] ? swing(b, s, kick[s]) : feet[s] ? b.step(s, feet[s]) : null; if (r?.miss > 0.5) log?.(`${s} НОГА НЕ ДОСТАЁТ ${r.miss.toFixed(0)} мм`); } };
  for (let i = 0; i < 6; i++) { legs(); if (over) { const c = b.com(); b.shift.x += over[0] - c.x; b.shift.z += over[1] - c.z; } }
  legs();
  log?.(`ноги заново: центр тяжести ${xyz(b.com())}, низ ${(b.gap(b.patch('all', /./), Y, 0) * 100).toFixed(1)} см`);
  return b;
}
export const R = { basket: 0.12, volley: 0.105, foot: 0.11 };
export const A = (v) => v.toArray().map((x) => round(x));
const FINGERS = ['index', 'middle', 'ring', 'little'];

/** Рука на мяче радиуса r: пальцы расставлены и лежат на нём, ладонь отстоит от него на lift. c — середина мяча в осях правой кисти. */
export function ballHand(fig, r, { lift = 0.004, spread = [-9, -2, 6, 14], press = 1 } = {}, log) {
  const key = `_ball${r}${lift}${spread}`;
  if (fig[key]) return fig[key];
  const palm = fig.meta.anchors.palm_r, x = V(...palm.along).normalize(), y = V(...palm.back).negate();
  y.addScaledVector(x, -y.dot(x)).normalize();
  const frame = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  const c = V(...palm.offset).addScaledVector(y, r - 0.014 + lift), id = fig.rig.index.get('hand_r'), fingers = {};
  const gap = (part) => { const { world } = fig.pose(fingers), C = c.clone().applyMatrix4(world[id]), { P } = fig.surface(world, part); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - C.x, P[i + 1] - C.y, P[i + 2] - C.z)); return (m - r) * 1000; };
  const text = [];
  for (const [i, f] of FINGERS.entries()) {
    const names = [1, 2, 3].map((k) => `${f}_0${k}`), parts = names.map((n) => fig.select(new RegExp(`^${n}_r$`), undefined, 0.35));
    const set = (v) => names.forEach((n, k) => { fingers[n] = { flexion: v[k], ...(k ? {} : { spread: spread[i] }) }; });
    const s = minimize([12, 16, 8], (v) => { set(v); return parts.map((p, k) => (gap(p) + press) * [0.5, 1, 1][k]).concat(v.map((a, k) => (a - [12, 16, 8][k]) * 0.04)); }, [[-28, 70], [-14, 70], [-12, 45]], { h: 0.3 });
    set(s.x);
    text.push(`${f} ${s.x.map((v) => v.toFixed(0)).join('/')} (${parts.map((p) => gap(p).toFixed(1)).join(' ')})`);
  }
  {
    const names = ['thumb_01', 'thumb_02', 'thumb_03'], parts = names.map((n) => fig.select(new RegExp(`^${n}_r$`))), set = (v) => { fingers.thumb_01 = { flexion: v[0], abduction: v[1], rotation: 0 }; fingers.thumb_02 = { flexion: v[2] }; fingers.thumb_03 = { flexion: v[3] }; };
    const s = minimize([0, 25, 8, 10], (v) => { set(v); return parts.map((p, k) => (gap(p) + press) * [0.2, 0.7, 1][k]).concat(v.map((a, k) => (a - [0, 25, 8, 10][k]) * 0.05)); }, [[-30, 30], [5, 50], [-15, 40], [-15, 40]], { h: 0.3 });
    set(s.x);
    text.push(`большой ${s.x.map((v) => v.toFixed(0)).join('/')} (${parts.map((p) => gap(p).toFixed(1)).join(' ')})`);
  }
  log?.(`ладонь на мяче ${r}: ${text.join('; ')}`);
  return (fig[key] = { fingers, c, frame });
}
/** Поворот правой кисти: ладонь смотрит вдоль y, пальцы — вдоль dir. */
const handTurn = (H, y, dir) => { const Yv = y.clone().normalize(), Zv = dir.clone().addScaledVector(Yv, -dir.dot(Yv)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Yv.clone().cross(Zv), Yv, Zv)).multiply(H.frame.clone().invert()); };

const TWISTS = [-150, -90, -30, 30];
/** Несколько начал подбора: остаётся лучшее. */
export function best(b, s, tries) {
  let top = null;
  for (const f of tries) { const r = f(); if (!top || r.sum < top.r.sum) top = { r, arm: { ...b.arm[s] } }; }
  b.arm[s] = top.arm;
  return top.r;
}
/** Поставить ладонь на мяч: c — середина мяча, n — от неё к ладони, dir — куда пальцы, pole — куда локоть (всё в мире, для своей руки). gap — ладонь ещё не дошла до мяча, м. */
export function onBall(b, s, { c, r, n, dir, pole, hand, gap = 0, lim }, log) {
  const H = ballHand(b.fig, r, hand, log), own = (v) => (s === 'r' ? v.clone() : flip(v)), q = handTurn(H, own(n).negate(), own(dir)), p = own(c).addScaledVector(own(n).normalize(), gap).sub(H.c.clone().applyQuaternion(q));
  b.fingers[s] = H.fingers;
  const P = own(p), Q = s === 'r' ? q : flipQ(q);
  const r1 = best(b, s, TWISTS.map((t) => () => { b.aimAt(s, P, pole, t); const e = planted(b, s, { p: P, q: Q, pole, wrist: -10, k: 25, lim: { hand: [-75, 62], ...lim } }, { iters: 180 }); return { ...e, sum: e.error + 2 * e.tilt }; }));
  log?.(`${s} на мяче: мимо ${(b.joint('hand_' + s).distanceTo(P) * 1000).toFixed(1)} мм, довёрнута ${r1.tilt.toFixed(0)}°, ${b.text(s)}, плечо ${xyz(b.joint('upper_arm_' + s))}`);
  return r1;
}
/** Взять рукоять: p — середина кулака, axis — от большого пальца к мизинцу, face — куда смотрит ладонь (мягко). */
export function grab(b, s, { p, axis, face, hard = 6, pole, lim }, log) {
  const r = best(b, s, [...TWISTS, 80].map((t) => () => {
    b.aimAt(s, p.clone().lerp(b.joint('upper_arm_' + s), 0.12), pole, t);
    const e = b.reach(s, (h) => [at(h.hold, p), along(h.dir, axis, 45), face ? along(h.palm, face, hard) : 0], { iters: 220, stiff: 0.6, lim: { hand: [-45, 45], ...lim } });
    return { ...e, sum: e.error };
  }));
  const h = b.hand(s);
  log?.(`${s} держит: мимо ${(h.hold.distanceTo(p) * 1000).toFixed(1)} мм, ось ${xyz(h.dir)}, ладонь ${xyz(h.palm)}, ошибка ${r.error.toFixed(1)}, ${b.text(s)}, плечо ${xyz(h.shoulder)}`);
  return r;
}
/** Повернуть предплечье так, чтобы ладонь смотрела вдоль dir. */
export function turnPalm(b, s, dir, log) {
  let best = -9, at = 0; const d = dir.clone().normalize();
  for (let a = -175; a <= 10; a += 2.5) { b.arm[s].supination = a; const k = b.hand(s).palm.dot(d); if (k > best) { best = k; at = a; } }
  b.arm[s].supination = at;
  log?.(`ладонь ${s}: поворот ${at}, мимо на ${(Math.acos(Math.min(1, best)) * 57.3).toFixed(0)}°`);
}
/** Свободная кисть. */
export const loose = (b, s, more = {}) => { b.fingers[s] = openHand(b.fig, { ...LOOSE, ...more }).fingers; };
export const wide = (b, s) => loose(b, s, { spread: 5, curl: [6, 10, 6], thumb: { thumb_01: { flexion: 0, abduction: 14, rotation: 0 }, thumb_02: { flexion: 6 }, thumb_03: { flexion: 6 } } });

/** Мяч прижат к участку тела: движется к нему вдоль −dir от точки from + dir, пока не коснётся; sink — насколько вдавлен. */
export function ballAt(b, re, from, dir, r, sink = 0.004) {
  const P = skin(b, re), d = dir.clone().normalize(), c = V();
  for (let t = 0.6; t > -0.3; t -= 0.001) { c.copy(from).addScaledVector(d, t); if (Math.min(...P.map((p) => p.distanceTo(c))) < r - sink) break; }
  return c.clone();
}
/** Насколько глубоко части тела заходят в мяч, мм. */
export function inBall(b, c, r, log) {
  const parts = ['head|neck', 'spine|pelvis|clavicle|scapula', ...SIDES.flatMap((s) => [`(upper_arm|forearm|radius)\\w*_${s}`, `(hand|index|middle|ring|little|thumb)\\w*_${s}`, `(thigh|shin)\\w*_${s}`, `(foot|toes)_${s}`])];
  const deep = parts.map((p) => [p, (r - Math.min(...skin(b, new RegExp(`^(${p})`)).map((v) => v.distanceTo(c)))) * 1000]).filter(([, d]) => d > -15).map(([p, d]) => `${p} ${d.toFixed(1)}`);
  log(`мяч ${xyz(c)}: заходит, мм (минус — зазор): ${deep.join(', ') || 'далеко от тела'}`);
}
export const open = (fig) => openHand(fig, { spread: -2, curl: [4, 6, 4] });
export { Body, SIDES, V, X, Y, Z, flip, flipQ, planted, rad, round };
