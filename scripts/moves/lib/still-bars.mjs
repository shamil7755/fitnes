// Неподвижные позы на турнике, брусьях и кольцах: тело в любом повороте, кисти — на заданных местах.
import { V, rad, round } from './kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo, flip, other, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { planted } from './hands.mjs';
import { ONE } from './still.mjs';

const FREE = { hand: [-60, 50] };
/** Ошибки руки: рукоять в точке p, направление axis (от большого пальца к мизинцу), локоть смотрит в сторону pole. */
const errors = (g, p = g.p) => (h) => [at(h.hold, p), along(h.dir, g.axis, g.tight ?? 57), g.pole ? elbowTo(h, g.pole, g.k ?? 120) : 0];
export const mirrored = (g) => ({ ...g, p: flip(g.p), axis: flip(g.axis), pole: g.pole && flip(g.pole) });

/** Взяться рукой s за рукоять g = { p, axis, pole, wrist, lim }: начальный разворот предплечья перебирается, остаётся самый естественный. */
export function take(b, s, g, log) {
  let best = null;
  for (const twist of g.twists ?? [-90, -45, 0, 45, 85]) {
    const S = b.joint('upper_arm_' + s), d = g.p.clone().sub(S), w = g.p.clone().addScaledVector(d.normalize(), -0.08);
    b.aimAt(s, w, g.pole ?? V(0, -1, -0.5), twist);
    const r = b.reach(s, errors(g), { wrist: g.wrist ?? 0, iters: 80, lim: { ...FREE, ...g.lim } }), a = b.arm[s];
    const cost = r.error + Math.abs(a.hand) * 0.06 + Math.abs(a.deviation) * 0.06 + Math.max(0, a.supination + 5) + Math.max(0, -165 - a.supination);
    if (!best || cost < best.cost) best = { cost, arm: { ...a }, twist, error: r.error };
  }
  b.arm[s] = best.arm;
  log?.(`рука ${s}: разворот ${best.twist}, ошибка ${best.error.toFixed(1)}, ${b.text(s)}`);
  return best;
}
/**
 * Повиснуть или встать в упор на прямых руках: тело сдвигается вдоль up, пока локоть не согнут на straight °, центр тяжести — в z = over.
 * hold — { r, l? }: без l левая рука — отражение правой.
 */
export function settle(b, hold, { straight = 6, up = V(0, 1, 0), over = 0, load = [], times = 10 } = {}, log) {
  const L = hold.l, g = hold.r;
  take(b, 'r', g);
  const rest = () => { if (L) b.reach('l', errors(L), { wrist: L.wrist ?? 0, lim: { ...FREE, ...L.lim } }); else b.mirror('r', ['arm']); };
  if (L) take(b, 'l', L); else rest();
  for (let i = 0; i < times; i++) {
    const p = V(0, 0, 0);
    const r = b.reach('r', (h, [d]) => [...errors(g, p.copy(g.p).addScaledVector(up, d))(h), (h.a.elbow - straight) * 3], { extra: [[0, -0.5, 0.5]], wrist: g.wrist ?? 0, lim: { ...FREE, ...g.lim } });
    b.shift.addScaledVector(up, -r.extra[0]);
    rest();
    if (over !== null) b.shift.z += over - b.com(load).z;
  }
  return hands(b, hold, log);
}
/** Поставить обе кисти (тело стоит на месте). */
export function hands(b, hold, log) {
  let error = 0;
  for (const s of hold.l ? SIDES : ['r']) { const g = hold[s]; error = Math.max(error, b.reach(s, errors(g), { wrist: g.wrist ?? 0, lim: { ...FREE, ...g.lim }, iters: 120 }).error); }
  if (!hold.l) b.mirror('r', ['arm']);
  if (log) for (const s of hold.l ? SIDES : ['r']) { const h = b.hand(s), g = hold[s]; log(`рука ${s}: ладонь мимо на ${(h.hold.distanceTo(g.p) * 1000).toFixed(1)} мм, рукоять наискось ${(h.dir.angleTo(g.axis) * 57.3).toFixed(0)}°, ${b.text(s)}, плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)}`); }
  return error;
}
/** То же, когда тело уже на месте: сначала найти разворот предплечий, потом поставить кисти точно. */
export function reachAll(b, hold, log) { for (const s of hold.l ? SIDES : ['r']) take(b, s, hold[s], log); return hands(b, hold, log); }
/** Одна рука на рукояти. */
export function one(b, s, g, log) { take(b, s, g); const r = b.reach(s, errors(g), { wrist: g.wrist ?? 0, lim: { ...FREE, ...g.lim }, iters: 120 }); log?.(`рука ${s}: ошибка ${r.error.toFixed(1)}, ладонь мимо на ${(b.hand(s).hold.distanceTo(g.p) * 1000).toFixed(1)} мм, ${b.text(s)}`); return r; }
/** Поставить руки и подвинуть тело вдоль z, чтобы центр тяжести был в z = over; плечи остаются на своей высоте. */
export function balanced(b, hold, { over = 0, load = [] } = {}, log) {
  for (let i = 0; i < 8; i++) { if (i < 2) reachAll(b, hold); else hands(b, hold); b.shift.z += over - b.com(load).z; }
  return hands(b, hold, log);
}
/** Ладонь s на плоскости или в воздухе: сустав кисти в p, поворот q (в мире), локоть смотрит в сторону pole. */
export function palm(b, s, g, log) {
  let best = null;
  for (const twist of g.twists ?? [-80, -30, 30]) {
    b.arm[s].fixed = undefined;
    b.aimAt(s, g.p, g.pole, twist);
    const r = planted(b, s, { wrist: g.wrist ?? -60, ...g }, { iters: 100 }), cost = r.error + r.tilt * 2 + Math.abs(b.arm[s].supination + 90) * 0.02;
    if (!best || cost < best.cost) best = { cost, arm: { ...b.arm[s] }, tilt: r.tilt, error: r.error };
  }
  b.arm[s] = best.arm;
  log?.(`ладонь ${s}: ошибка ${best.error.toFixed(1)}, мимо на ${(b.joint('hand_' + s).distanceTo(g.p) * 1000).toFixed(1)} мм, довёрнута на ${best.tilt.toFixed(0)}°, ${b.text(s)}, локоть ${xyz(b.joint('forearm_' + s))}`);
  return best;
}
/** От плеча до запястья у почти прямой руки, м. */
export const reachOf = (bend) => Math.sqrt(0.2708 ** 2 + 0.2476 ** 2 + 2 * 0.2708 * 0.2476 * Math.cos(rad(bend + 14.3)));
/** Упор на прямых руках ладонями: g — { p, q, pole } правой; тело поднимается на длину руки, центр тяжести — в z = over. */
export function propped(b, g, { bend = 4, over = 0 } = {}, log) {
  const d = reachOf(bend);
  for (let i = 0; i < 8; i++) {
    const S = b.joint('upper_arm_r');
    b.shift.y += g.p.y + Math.sqrt(Math.max(0.01, d * d - (S.x - g.p.x) ** 2 - (S.z - g.p.z) ** 2)) - S.y;
    palm(b, 'r', g, i === 7 ? log : null);
    b.mirror('r', ['arm']);
    if (i < 7) b.shift.z += over - b.com().z;
  }
}
/** Середина между плечевыми суставами — в точке p. */
export const shouldersAt = (b, p) => { const was = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5); b.shift.add(p).sub(was); return b; };
/** Осанка: pitch и остальное; scapula — [вперёд, вверх]. */
export function shape(b, { pitch = 0, yaw = 0, roll = 0, spine = 0, neck = 0, scapula = [0, 0], left = scapula, bend = {}, turn = {} }) {
  Object.assign(b, { pitch, yaw, roll });
  b.spine = { flexion: spine, ...bend }; b.neck = { flexion: neck, ...turn };
  Object.assign(b.arm.r, { protraction: scapula[0], elevation: scapula[1] }); Object.assign(b.arm.l, { protraction: left[0], elevation: left[1] });
  return b;
}
/** Нога углами: бедро вперёд, в сторону, колено, стопа. */
export const leg = (b, s, { thigh = 0, spread = 1.5, turn = 0, knee = 5, foot = -30, toes = -8 }) => { b.leg[s] = { thigh: { flexion: thigh, abduction: spread, rotation: turn }, shin: { flexion: knee }, foot: { dorsiflexion: foot }, toes: { extension: toes } }; };
export const both = (b, o) => { for (const s of SIDES) leg(b, s, o); };
/** Готовая картинка: поза уже стоит. */
export const still = (b, log, levels, gear, hold) => {
  const c = b.com();
  log(`центр тяжести ${xyz(c)}, таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_r'))}, стопа ${xyz(b.joint('foot_r'))}, голова ${xyz(b.joint('head'))}`);
  return cycle(b, log, { rhythm: ONE, warm: false, levels, pose: () => (hold ? { at: { r: hold.r.p, l: hold.l ? hold.l.p : flip(hold.r.p) } } : {}), gear: () => gear });
};
/** Хваты для снаряда: где рукоять и куда смотрит. */
export const grips = (b) => SIDES.map((s) => { const h = b.hand(s); return { at: h.hold.toArray().map((v) => round(v)), axis: h.dir.toArray().map((v) => round(v)) }; });
export { Body, SIDES, V, cm, flip, other, planted, rad, round, xyz };
