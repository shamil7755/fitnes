// Помощники неподвижных картинок пресса: взяться за рукоять, упереться ладонью, обхватить мяч, скрутить корпус, перенести вместе с грудью.
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { SIDES, X, Y, along, at, cm, elbowTo, facing, flip, flipQ, spin } from './body.mjs';
import { cycle } from './cycle.mjs';
import { openHand, planted } from './hands.mjs';
import { footTurn, inLine } from './asana-pose.mjs';
import { ONE } from './still.mjs';

export const F = 0.012; // верх коврика
export const sum = (a) => a.reduce((s, v) => s + v, 0);
export const arr = (v, k) => v.toArray().map((x) => round(x, k));
export const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);
export const chestOf = (b, w = b.world()) => w[b.id('spine_05')].clone();

/** Одна готовая поза: тело уже стоит, tracks — числа для снарядов. */
export const one = (b, log, { levels, gear = [], grips = '', tracks = {} }) => cycle(b, log, { rhythm: ONE, warm: false, pose: () => ({ tracks }), levels, grips, gear: (frames) => (typeof gear === 'function' ? gear(frames) : gear) });

/**
 * Взяться за рукоять: p — её середина в ладони, axis — направление от большого пальца к мизинцу, pole — куда смотрит локоть.
 * Начинает с нескольких разворотов предплечья и берёт тот, где кисть меньше вывернута.
 */
export function grab(b, s, { p, axis, pole, wrist = 0, stiff = 2, k = 120, rest, lim, tries = [60, 0, -60, -120], from = 0.14 }, log) {
  let best = { cost: Infinity };
  for (const twist of tries) {
    b.arm[s].fixed = undefined;
    b.aimAt(s, p.clone().lerp(b.joint('upper_arm_' + s), from), pole, twist);
    let r;
    for (const f of [0.3, 1]) r = b.reach(s, (h) => [at(h.hold, p), along(h.dir, axis, 57 * f), elbowTo(h, pole, k), rest?.(h) ?? 0], { wrist, stiff, iters: 160, lim: { hand: [-45, 45], ...lim } });
    const a = b.arm[s], cost = r.error + Math.abs(a.hand - wrist) * 0.3 + Math.abs(a.deviation) * 0.3;
    if (cost < best.cost) best = { cost, error: r.error, arm: { ...a, quat: a.quat.clone() } };
  }
  b.arm[s] = best.arm;
  const h = b.hand(s);
  log?.(`рука ${s}: мимо ${(h.hold.distanceTo(p) * 1000).toFixed(1)} мм, ось мимо на ${(h.dir.angleTo(axis) * 57.3).toFixed(1)}°, локоть ${h.elbow.toArray().map(cm).join(' ')}, ${b.text(s)}, ошибка ${best.error.toFixed(1)}`);
  return best;
}
/** Поворот кисти s: ладонь лежит на плоскости с нормалью n (от плоскости к кисти), пальцы вдоль dir. */
export const palmQ = (H, s, n, dir) => (s === 'r' ? H.turn(n, dir) : flipQ(H.turn(flip(n), flip(dir))));
/** Приложить ладонь: touch — точка опоры под серединой ладони (в 7,5 см от запястья), n и dir — как в palmQ. */
export function palm(b, s, H, { touch, n, dir, pole, wrist = -60, sink = 0.002, off = 0.075, lim, twist = -60 }, log) {
  const d = dir.clone().addScaledVector(n, -dir.dot(n)).normalize(), p = touch.clone().addScaledVector(n, H.lift - sink).addScaledVector(d, -off), q = palmQ(H, s, n, dir);
  b.fingers[s] = H.fingers;
  let best = { cost: Infinity };
  for (const t of [twist, twist - 60, twist + 60]) {
    b.arm[s].fixed = undefined;
    b.aimAt(s, p, pole, t);
    const r = planted(b, s, { p, q, pole, wrist, lim }, { iters: 160 }), a = b.arm[s];
    const cost = r.error + r.tilt;
    if (cost < best.cost) best = { cost, ...r, arm: { ...a, quat: a.quat.clone() } };
  }
  b.arm[s] = best.arm;
  log?.(`ладонь ${s}: мимо ${(b.joint('hand_' + s).distanceTo(p) * 1000).toFixed(1)} мм, довёрнута на ${best.tilt.toFixed(0)}°, ошибка ${best.error.toFixed(1)}, ${b.text(s)}`);
  return best;
}
/** Обе ладони на мяче с боков: dir — куда смотрят пальцы, side — от правой ладони к левой, tuck — насколько ладони зашли вниз (к −up), °. */
export function onBall(b, c, R, { dir, side = X, tuck = 0, curl = [20, 18, 12], pole = V(-0.6, -1, 0), wrist = -10, twist = 0 }, log) {
  const H = openHand(b.fig, { spread: 5, curl, thumb: { thumb_01: { flexion: 4, abduction: 30, rotation: 0 }, thumb_02: { flexion: 14 }, thumb_03: { flexion: 14 } } }), u = side.clone().normalize(), up = u.clone().cross(dir).normalize();
  for (const s of SIDES) {
    const n = u.clone().multiplyScalar(s === 'r' ? -1 : 1).multiplyScalar(Math.cos(rad(tuck))).addScaledVector(up, Math.sin(rad(tuck)) * 1).normalize();
    palm(b, s, H, { touch: c.clone().addScaledVector(n, R), n, dir, pole: s === 'r' ? pole : flip(pole), wrist, twist, sink: 0.003 }, log);
  }
}
/** Прямая рука вдоль dir, ладонь — как twist. */
export function along1(b, s, H, dir, m, { bend = 6, twist = -40 } = {}) { b.fingers[s] = H.fingers; b.arm[s].fixed = undefined; inLine(b, s, dir, m, { bend, twist, straight: 0.6 }); }

/** Лежащее тело скручивается: прижаты ягодицы и поясница, стопы и таз остаются на месте. */
export function lift(b, f, { touch, legs }) {
  const h = b.hips();
  f();
  for (let i = 0; i < 4; i++) { touch(); const now = b.hips(); b.shift.z += h.z - now.z; b.shift.x += h.x - now.x; legs?.(); }
}
/** Стоя: центр тяжести (с грузом load) над серединой опоры и по x, и по z; колени согнуты примерно на knee. */
export function balance(b, feet, { hip = 0.87, load = () => [], over = null, x = 0 } = {}, log) {
  const f = feet.r ? feet : { r: feet, l: feet }, z = over ?? (b.arch(f.r) + b.arch(f.l)) / 2;
  b.hipsAt(V(x, hip, z - 0.03));
  let legs;
  for (let i = 0; i < 10; i++) { legs = b.steps(f); const c = b.com(load()); b.shift.z += (z - c.z) * 0.9; b.shift.x += (x - c.x) * 0.9; }
  legs = b.steps(f);
  const c = b.com(load());
  log?.(`стоит: колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, не достают ${legs.map((l) => l.miss.toFixed(0)).join(' ')} мм, центр тяжести ${cm(c.x)} ${cm(c.z)}`);
  return legs;
}
/** Что стоит неподвижно относительно груди (штанга на плечах, канат в руках): вызвать до поворота корпуса, потом — чтобы узнать новое место. */
export function pinned(b, p, q = new THREE.Quaternion()) {
  const m = chestOf(b), back = m.clone().invert(), lp = p.clone().applyMatrix4(back), lq = turnOf(back).multiply(q);
  return () => { const w = chestOf(b); return { p: lp.clone().applyMatrix4(w), q: turnOf(w).multiply(lq) }; };
}
/** Подвинуть тело вдоль n, чтобы участок part касался шара (c, R), вдавив его на sink. */
export function onSphere(b, part, c, R, n, sink = 0.015) {
  for (let i = 0; i < 25; i++) {
    const P = b.surface(part), v = V(0, 0, 0);
    let m = Infinity;
    for (let k = 0; k < P.length; k += 3) m = Math.min(m, v.set(P[k], P[k + 1], P[k + 2]).sub(c).length());
    const g = m - (R - sink);
    b.shift.addScaledVector(n, -g);
    if (Math.abs(g) < 1e-4) break;
  }
}
export { ONE, Y, footTurn, facing, inLine, openHand, planted, spin };
