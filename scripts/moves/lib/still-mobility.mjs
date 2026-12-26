// Помощники для картинок «Мобильность»: поза стоя с опорой, свободная рука, мяч и ролл у кожи.
import { V, rad, round } from './kit.mjs';
import { SIDES, Y, Z, at, along, elbowTo, sign, cm } from './body.mjs';
import { cycle } from './cycle.mjs';
import { ONE } from './still.mjs';
import { openHand, planted } from './hands.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { legSpan, footTurn } from './yoga-floor.mjs';
import { Skin } from './stretch-touch.mjs';

export const arr = (p) => p.toArray().map((v) => round(v));
export const say = (p) => p.toArray().map(cm).join(' ');
/** Готовая поза b → картинка. */
export const still = (b, log, { levels, gear = [], tracks, at: hold }) => cycle(b, log, { rhythm: ONE, pose: () => ({ tracks, at: hold }), levels, gear: () => gear });

/** Свободная рука: плечо вдоль [наружу, вниз, вперёд], локоть чуть согнут вперёд. */
export function hang(b, s, { out = 0.13, fwd = 0.02, bend = 16, twist = -8, down = 1, girdle = { protraction: 0, elevation: -2 }, m = Z } = {}) {
  b.fingers[s] = openHand(b.fig, LOOSE).fingers;
  Object.assign(b.arm[s], girdle);
  for (let i = 0; i < 2; i++) b.aim(s, { u: V(sign(s) * out, -down, fwd), m, bend, twist });
  Object.assign(b.arm[s], { hand: 4, deviation: 0, fixed: undefined });
}
/** Рука держит трубу: p — середина рукояти, dir — от большого пальца к мизинцу, palm — куда смотрит ладонь. */
export function hold(b, s, { p, dir, pole, palm = null, start = -60, wrist = 0, more }, log) {
  b.aimAt(s, p.clone().add(V(0, 0.05, 0)), pole, start);
  let r;
  for (let i = 0; i < 3; i++) r = b.reach(s, (h) => [at(h.hold, p), along(h.dir, dir, 40), elbowTo(h, pole, 60), palm ? along(h.palm, palm, 6) : 0, more?.(h) ?? 0], { wrist, lim: { hand: [-50, 45] }, iters: 100 });
  log?.(`рука ${s}: ошибка ${r.error.toFixed(1)}, до рукояти ${(b.hand(s).hold.distanceTo(p) * 1000).toFixed(1)} мм, ${b.text(s)}`);
  return r;
}
/** Ладонь на плоскости: p — место сустава кисти на ней, n — нормаль, dir — пальцы (для этой руки, в мире). */
export function palm(b, s, { p, n = Y, dir, pole, curl = [2, 3, 2], spread = 4, start = -80, sink = 0.002 }, log) {
  const H = openHand(b.fig, { spread, curl }), f = s === 'r' ? (v) => v : (v) => V(-v.x, v.y, v.z), q0 = H.turn(f(n), f(dir));
  const q = s === 'r' ? q0 : q0.set(q0.x, -q0.y, -q0.z, q0.w), w = p.clone().addScaledVector(n, H.lift - sink);
  b.fingers[s] = H.fingers;
  b.aimAt(s, w, pole, start);
  let r;
  for (let i = 0; i < 3; i++) r = planted(b, s, { p: w, q, pole, k: 60, lim: { elbow: [-4, 150] } }, { iters: 120 });
  const h = b.hand(s);
  log?.(`ладонь ${s}: ошибка ${r.error.toFixed(1)}, не достаёт ${(h.wrist.distanceTo(w) * 1000).toFixed(1)} мм, доворот ${r.tilt.toFixed(0)}°, плечо ${say(h.shoulder)}, локоть ${say(h.elbow)}, ${b.text(s)}`);
  return r;
}
/** Стоять на одной ноге s почти прямой: центр тяжести над стопой; free() ставит другую ногу. */
export function onOne(b, s, foot, free, { knee = 5, over = 0 } = {}, log) {
  const long = legSpan(b.fig, knee), x = sign(s) * foot.x;
  b.hipsAt(V(0, 0.87, 0));
  for (let i = 0; i < 16; i++) {
    b.step(s, foot); free();
    const c = b.com(), z = b.arch(foot);
    b.shift.x += x + over - c.x; b.shift.z += z - c.z;
    const h = b.joint('thigh_' + s), a = b.joint('foot_' + s);
    b.shift.y += a.y + Math.sqrt(long * long - (h.x - a.x) ** 2 - (h.z - a.z) ** 2) - h.y;
  }
  const l = b.step(s, foot); free();
  log?.(`на одной ноге: колено ${l.knee.toFixed(0)}°, таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))} и ${say(b.joint('upper_arm_l'))}`);
}
/** Нога по направлениям бедра и голени в мире; toe — куда смотрит носок. */
export function limb(b, s, { thigh, shin, toe, pole = null }) {
  const t = thigh.clone().normalize(), c = shin.clone().normalize(), L = (n) => b.rig.joints[b.id(`${n}_${s}`)].offset.length();
  const p = b.joint('thigh_' + s).addScaledVector(t, L('shin')).addScaledVector(c, L('foot'));
  const f = s === 'r' ? (v) => v : (v) => V(-v.x, v.y, v.z), q = footTurn(b.fig, f(toe.clone()), f(c.clone().negate()));
  if (s === 'l') q.set(q.x, -q.y, -q.z, q.w);
  return b.legTo(s, { p, q, pole: pole ?? t.clone().sub(c) });
}
/** Сколько от шара (середина c, радиус r) до кожи участка, м. */
export function ballGap(b, part, c, r) { const P = b.surface(part); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - r; }
/** Придвинуть шар к коже вдоль dir от c, пока он не вдавится на sink. */
export function rollTo(b, part, c, dir, r, sink) { const p = c.clone(); for (let i = 0; i < 400 && ballGap(b, part, p, r) > -sink; i++) p.addScaledVector(dir, Math.max(0.0003, (ballGap(b, part, p, r) + sink) * 0.7)); return p; }
/** Самая низкая точка участков, мм от пола. */
export const lows = (b, parts, floor = 0) => Object.entries(parts).map(([n, re]) => `${n} ${(b.gap(b.patch('низ ' + n, re), Y, floor) * 1000).toFixed(0)}`).join(', ');
export { SIDES, Skin, rad };
