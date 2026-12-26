// Циклические виды: тело в воде, на педалях, с палками и резиной. Поза целиком — pose из still-martial.mjs, хват — из still-bars.mjs.
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, Z, flip, flipQ, spin, xyz } from './body.mjs';
import { gripFor } from './grip.mjs';
import { openHand, planted } from './hands.mjs';
import { LOOSE, above } from './posterior-arms.mjs';
import { BALL } from './cardio-cycle.mjs';
import { one } from './still-bars.mjs';
import { done as finish, pose as place, skin, swing, taut } from './still-martial.mjs';

export { Body, SIDES, V, X, Y, Z, deg, flip, flipQ, one, openHand, planted, rad, round, skin, spin, taut, xyz };
/** Поза целиком. swing берёт размеры стопы у правой ноги и сбивает её, поэтому, когда на весу обе, правая ставится последней. */
export function pose(b, o, log) { place(b, o, log); if (o.kick?.r && o.kick?.l) { swing(b, 'l', o.kick.l); swing(b, 'r', o.kick.r); } return b; }
export const nums = (v) => v.toArray().map((x) => round(x));
export const sideOf = (s) => (v) => (s === 'r' ? v : flip(v));

/** Тело, у которого в кулаках рукоять радиуса r. */
export const holder = (fig, r = 0.0145, slant = 6) => new Body(fig, { ...gripFor(fig, r, slant), slant });
/** Тело с расслабленными раскрытыми кистями. */
export function loose(fig, more = {}) { const b = new Body(fig), H = openHand(fig, { ...LOOSE, ...more }); for (const s of SIDES) b.fingers[s] = H.fingers; return b; }

/** Рука s держит палку длины L (от середины рукояти до наконечника): h — где рукоять, x — насколько наконечник дальше в сторону; ground(z) — высота земли; lift — наконечник над ней. */
export function pole(b, s, { h, L, x = 0.02, lift = 0, ground = () => 0, pole: elbow = [-0.5, -0.6, -1], wrist = 0 }, log) {
  const side = sideOf(s), H = V(...h);
  let z = H.z - 0.6;
  for (let i = 0; i < 20; i++) { const d = H.y - ground(z) - lift; z = H.z - Math.sqrt(Math.max(0, L * L - d * d - x * x)); }
  const T = V(H.x - x, ground(z) + lift, z), p = side(H), t = side(T);
  one(b, s, { p, axis: t.clone().sub(p).normalize(), pole: side(V(...elbow)), wrist }, log);
  const hold = b.hand(s).hold;
  return { top: nums(hold), tip: nums(t) };
}

/** Рукоять резины в кулаке s: концы палочки и место, где сходятся лямки — в сторону to. */
export function handleOf(b, s, to) {
  const h = b.hand(s), d = to.clone().sub(h.hold); d.addScaledVector(h.dir, -d.dot(h.dir)).normalize();
  return { a: nums(h.hold.clone().addScaledVector(h.dir, -0.066)), b: nums(h.hold.clone().addScaledVector(h.dir, 0.066)), tail: nums(h.hold.clone().addScaledVector(d, 0.13)) };
}

/** Как поставить стопу на педаль (для pose.feet): axle — ось педали в мире, tip — носок вниз, °, top — от оси до верха педали. */
export function pedal({ axle, x, tip, yaw = 6, top }) {
  const d = BALL * Math.cos(rad(yaw)), c = Math.cos(rad(tip)), n = Math.sin(rad(tip));
  return { x: x - BALL * Math.sin(rad(yaw)), y: axle.y + top * c + d * n, z: axle.z + top * n - d * c, yaw, tip: -tip };
}

/** Полоса ткани по коже: ends — точки, через которые она идёт; width — ширина. Возвращает края и нормали для рюкзака. */
export function strap(b, ends, width, { lift = 0.004, n = 40, iters = 300 } = {}) {
  const pts = taut(b, ends[0], ends.slice(1, -1), ends.at(-1), lift, { n, iters }).map((p) => V(...p)), { P, N } = b.fig.surface(b.world(), b.patch('all', /./));
  const normal = (p) => { let m = Infinity, j = 0; for (let v = 0; v < P.length; v += 3) { const d = (P[v] - p.x) ** 2 + (P[v + 1] - p.y) ** 2 + (P[v + 2] - p.z) ** 2; if (d < m) { m = d; j = v; } } return V(N[j], N[j + 1], N[j + 2]); };
  let ns = pts.map(normal);
  for (let k = 0; k < 40; k++) ns = ns.map((v, i) => v.clone().multiplyScalar(2).add(ns[Math.max(0, i - 1)]).add(ns[Math.min(ns.length - 1, i + 1)]).normalize());
  return pts.map((p, i) => {
    const t = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), m = ns[i].clone().addScaledVector(t, -ns[i].dot(t)).normalize(), a = t.clone().cross(m).multiplyScalar(width / 2);
    return { a: nums(p.clone().sub(a)), b: nums(p.clone().add(a)), n: nums(m) };
  });
}

/** Ладонь s плашмя: середина ладони не важна, сустав кисти в p, ладонь смотрит против n, пальцы — вдоль dir. */
export function flat(b, s, H, { p, n, dir, pole: elbow, wrist = 0 }, log) {
  const side = sideOf(s), q = H.turn(V(...n), V(...dir));
  b.fingers[s] = H.fingers;
  let best = null;
  for (const twist of [-90, -40, 20, 60]) {
    b.arm[s].fixed = undefined;
    b.aimAt(s, side(V(...p)), side(V(...elbow)), twist);
    const r = planted(b, s, { p: side(V(...p)), q: s === 'r' ? q : flipQ(q), pole: side(V(...elbow)), wrist }, { iters: 120 }), cost = r.error + r.tilt * 2;
    if (!best || cost < best.cost) best = { cost, arm: { ...b.arm[s] }, r };
  }
  b.arm[s] = best.arm;
  log?.(`ладонь ${s}: ошибка ${best.r.error.toFixed(1)}, довёрнута на ${best.r.tilt.toFixed(0)}°, ${b.text(s)}`);
}

/** Самое близкое (минус — внутри) расстояние от участка a до участка c, м. */
export const near = (b, a, c) => { const w = b.world(); return Math.min(...above(b.surface(b.fig.select(c), w).filter((_, i) => Math.floor(i / 3) % 12 === 0), b.fig.surface(w, b.fig.select(a)))); };
/** Готовая картинка; в журнал — где кисти и стопы, чтобы смотреть их крупно. */
export const done = (b, log, o) => { log(['hand_r', 'hand_l', 'foot_r', 'foot_l'].map((n) => `${n} ${b.joint(n).toArray().map((v) => v.toFixed(2)).join(':')}`).join(', ')); return finish(b, log, o); };
