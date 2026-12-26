// Помощники для неподвижных картинок раздела «Грудь»: одна поза готового движения, рука к точке, свободная рука, гиря в кисти.
import { V, rad, round } from './kit.mjs';
import { Body, SIDES, along, at, elbowTo, flip, flipQ } from './body.mjs';
import { gripFor } from './grip.mjs';
import { onToes } from './pushups.mjs';
import { cycle } from './cycle.mjs';
import { ONE } from './still.mjs';
import { openHand, planted } from './hands.mjs';
import { root } from './solve.mjs';

/** Ритм, который стоит на доле пути u: готовый расчёт движения сразу даёт одну позу. */
export const still = (u) => ({ ...ONE, u: () => u, rising: () => true });
export const nums = (v) => v.toArray().map((k) => round(k));

/** Тело уже стоит как надо: записать его позу. */
export const hold = (b, log, { tracks = {}, at: points, levels, gear, grips = '' }) => cycle(b, log, { rhythm: ONE, pose: () => ({ tracks, at: points }), levels, gear, grips, warm: false });

/** Рукоять в точке p вдоль axis, локоть согнут на bend и смотрит в сторону pole; из трёх начал берётся то, где рука не вывернута. */
export function grab(b, s, { p, axis, bend, pole, wrist = -4, twists = [60, 0, -60], firm = 40, lim }, log) {
  let best = Infinity, arm = null;
  for (const t of twists) {
    b.aimAt(s, p.clone().lerp(b.joint('upper_arm_' + s), 0.16), pole, t);
    let r;
    for (const k of [6, 20, firm]) r = b.reach(s, (h) => [at(h.hold, p), bend === undefined ? 0 : (h.a.elbow - bend) * 0.5, elbowTo(h, pole, 200), along(h.dir, axis, k)], { wrist, iters: 200, lim: { hand: [-32, 32], ...lim } });
    if (r.error < best) { best = r.error; arm = { ...b.arm[s] }; }
  }
  b.arm[s] = arm;
  const h = b.hand(s);
  log?.(`рука ${s}: ошибка ${best.toFixed(2)}, рукоять ${nums(h.hold)}, локоть ${nums(h.elbow)}, ${b.text(s)}`);
  return best;
}
/** Рукоять на расстоянии вытянутой руки: dir от плеча, длина — по сгибу локтя. */
export const far = (b, s, dir, bend) => b.joint('upper_arm_' + s).addScaledVector(dir.clone().normalize(), root((r) => r - Math.sqrt(0.2708 ** 2 + 0.3276 ** 2 + 2 * 0.2708 * 0.3276 * Math.cos((bend * Math.PI) / 180)), 0.5, 0.6));

/** Свободная рука на весу: плечо вдоль u, предплечье сгибается к m; пальцы мягко собраны. */
export function loose(b, s, { u, m, bend = 25, twist = -30, curl = [16, 20, 14] }) {
  b.fingers[s] = openHand(b.fig, { spread: 1, curl }).fingers;
  b.aim(s, { u, m, bend, twist });
  b.rebase(s);
}
/** Ладонь лежит на полу: p — запястье без высоты, dir — куда смотрят пальцы (для правой руки; левая — отражение). */
export function palmDown(b, s, { x, z, floor, dir = V(-0.2, 0, 1), pole = V(-1, 0.3, 0), wrist = -10 }, log) {
  const H = openHand(b.fig, { spread: 3, curl: [3, 4, 3] }), q = H.turn(V(0, 1, 0), dir), p = V(-x, floor + H.lift, z), side = (v) => (s === 'r' ? v : flip(v));
  b.fingers[s] = H.fingers;
  b.aimAt(s, side(p), side(pole), -80);
  const r = planted(b, s, { p: side(p), q: s === 'r' ? q : flipQ(q), pole: side(pole), wrist }, { iters: 150 });
  log?.(`ладонь ${s} на полу: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text(s)}`);
}

/** Гиря: шар лежит на предплечье с тыльной стороны. R — радиус шара, D — от рукояти до его середины. Возвращает снаряд. */
export function kettle(b, s, { R = 0.092, D = 0.165, r = 0.0165, sink = 0.003 } = {}, log) {
  const h = b.hand(s), out = h.palm.clone().negate(), e = h.elbow.clone().sub(h.hold);
  for (const k of [h.dir, out]) e.addScaledVector(k, -e.dot(k));
  e.normalize();
  const P = b.surface(b.patch('arm' + s, new RegExp(`^(hand|forearm|radius|upper_arm)(_ease\\d)?_${s}`)));
  const ball = (a) => h.hold.clone().addScaledVector(out, D * Math.cos(a)).addScaledVector(e, D * Math.sin(a));
  const gap = (a) => { const c = ball(a); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - R + sink; };
  let a = -0.4;
  while (a < 1.6 && gap(a) > 0) a += 0.01;
  log?.(`гиря повёрнута на ${((a * 180) / Math.PI).toFixed(0)}° от тыльной стороны кисти`);
  return { kind: 'chestkettle', p: nums(h.hold), x: nums(h.dir), down: nums(ball(a).sub(h.hold).normalize()), R, D, r };
}

/** Оси корпуса: head — к голове, front — куда смотрит грудь, sh — середина между плечами. */
export function torso(b) {
  const w = b.world(), r = b.joint('upper_arm_r', w), l = b.joint('upper_arm_l', w), sh = r.clone().add(l).multiplyScalar(0.5), low = b.hips(w), side = r.clone().sub(l).normalize();
  const head = sh.clone().sub(low); head.addScaledVector(side, -head.dot(side)).normalize();
  return { head, sh, front: head.clone().cross(side), side };
}

/**
 * Отжимание на рукоятях (гантели, кольца, гриф): кулаки на высоте y, тело — прямая линия на носках. dx — рукоять дальше от середины, чем плечо, below — ниже плеч к ногам, м.
 * Возвращает { b, p, axis, back }: p — правая рукоять.
 */
export function gripped(fig, log, { y, r, axis, dx, below, bend, pole, wrist = 0, slant = 10, sole = 60, floor = 0, lim }) {
  const b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), legs = onToes(b, { floor, sole: [sole, sole] }), a = axis.clone().normalize();
  b.spine = { flexion: [-1, -2, -1, 0, 1] }; b.neck = { flexion: -4 };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: -4, elevation: -4 });
  const L = Math.sqrt(0.2708 ** 2 + 0.3276 ** 2 + 2 * 0.2708 * 0.3276 * Math.cos(rad(bend))), deep = Math.sqrt(L * L - dx * dx - below * below), p = V(0, 0, 0);
  const put = (pitch) => { legs.put(1, pitch); const { head, front } = torso(b); p.copy(b.joint('upper_arm_r')).addScaledVector(front, deep).addScaledVector(head, -below); p.x -= dx; return (p.y - y) * 100; };
  put(root(put, 75, 74, 1e-4));
  grab(b, 'r', { p, axis: a, pole, wrist, lim }, log);
  b.mirror('r', ['arm']);
  const P = b.surface(b.patch('front', /^(spine|scapula|clavicle|pelvis)/)); let low = Infinity;
  for (let i = 1; i < P.length; i += 3) low = Math.min(low, P[i]);
  log?.(`на рукоятях: наклон ${b.pitch.toFixed(1)}°, рукоять ${nums(p)}, грудь над полом ${(low * 100).toFixed(1)} см`);
  return { b, p, axis: a, back: legs.back };
}

/** Рука за спиной: тыльная сторона кисти лежит на пояснице. */
export function backHand(b, s, log) {
  const { head, front, side, sh } = torso(b), k = s === 'r' ? 1 : -1, n = front.clone().negate(), out = side.clone().multiplyScalar(k), c = sh.clone().addScaledVector(head, -0.33).addScaledVector(out, 0.1);
  b.fingers[s] = openHand(b.fig, { spread: 1, curl: [14, 18, 12] }).fingers;
  const P = b.surface(b.patch('loin', /^(spine|pelvis)/)); let top = -Infinity;
  for (let i = 0; i < P.length; i += 3) { const v = V(P[i], P[i + 1], P[i + 2]).sub(c), d = v.dot(n); if (v.lengthSq() - d * d < 0.05 ** 2) top = Math.max(top, d); }
  const w = c.addScaledVector(n, top + 0.03), pole = out.clone().addScaledVector(n, 0.55).addScaledVector(head, 0.1);
  let best = Infinity, arm;
  for (const t of [-90, -45, 0, 60]) {
    b.aimAt(s, w, pole, t);
    const r = b.reach(s, (h) => [at(h.wrist, w), along(h.palm, n, 30), along(h.dir, head.clone().negate().addScaledVector(out, -0.45).normalize(), 25), elbowTo(h, pole, 120)], { wrist: 0, iters: 250, lim: { hand: [-50, 55] } });
    if (r.error < best) { best = r.error; arm = { ...b.arm[s] }; }
  }
  b.arm[s] = arm;
  log?.(`рука за спиной: ошибка ${best.toFixed(1)}, ${b.text(s)}, плечо ${nums(b.joint('upper_arm_' + s))}, локоть ${nums(b.joint('forearm_' + s))}, кисть ${nums(w)}`);
}
