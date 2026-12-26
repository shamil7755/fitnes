// Трицепс на блоке: где кончается трос у каждой рукояти (src/body/gear/pushdowns.ts и канат из cable.ts) и рука, лежащая на поясе.
import { V, rad, round } from './kit.mjs';
import { X, Y, flip, flipQ } from './body.mjs';
import { wheelOf } from './cable.mjs';
import { openHand, planted } from './hands.mjs';

const WHEEL = 0.045, OFF = 0.009; // те же размеры, что в pushdowns.ts

/** Ролик стойки, которую можно сдвинуть вбок. */
export const wheelAt = (C) => wheelOf(C).setX(C.x ?? 0);
/** Самая короткая длина троса: ends — точки карабина по кадрам. */
export const rope = (C, ends) => { const w = wheelAt(C); return round(Math.min(...ends.map((p) => Math.sqrt(Math.max(0, p.distanceToSquared(w) - WHEEL ** 2))))); };
/** Карабин скобы для одной руки. */
export const singleEnd = (C, { hold, dir }) => { const y = wheelAt(C).sub(hold); y.addScaledVector(dir, -y.dot(dir)).normalize(); return hold.clone().addScaledVector(dir, OFF).addScaledVector(y, 0.262); };
/** Карабин уголка: он стоит вдоль троса, ладони — на опущенных концах. */
export const angleEnd = (C, { hold, dir }) => { const y = V(0, -dir.y, -dir.z).normalize(); return V(0, hold.y, hold.z).addScaledVector(y, C.half * Math.tan(rad(C.slope)) + 0.115); };
/** Направление рукояти-уголка у правой руки (от большого пальца к мизинцу), когда ладони на высоте и глубине p. */
export const angleAxis = (C, p) => { const d = wheelAt(C).sub(V(0, p.y, p.z)).setX(0).normalize(), a = rad(C.slope); return V(-Math.cos(a), 0, 0).addScaledVector(d, -Math.sin(a)); };
/** Карабин каната: на линии троса, обе пряди одной длины. */
export const knot = (C, { hold, dir }, long = 0.26) => {
  const out = hold.clone().addScaledVector(dir, -0.05), mid = V(0, out.y, out.z), d = wheelAt(C).sub(mid).normalize();
  return mid.addScaledVector(d, Math.sqrt(Math.max(0.0009, long * long - out.x * out.x)) + 0.09);
};

/**
 * Свободная рука на поясе: ладонь лежит сбоку над тазовой костью, пальцы вперёд, локоть в сторону и чуть назад.
 * up — наклон ладони (0 — отвесно, 90 — сверху), y — высота над тазобедренным суставом, z — вперёд от него.
 */
export function onWaist(b, s, { up = 35, y = 0.13, z = -0.01, dip = 25, curl = [16, 14, 10], spread = 4, sink = 0.006 } = {}, log) {
  const H = openHand(b.fig, { spread, curl }), side = s === 'r' ? -1 : 1, hip = b.joint('thigh_' + s);
  b.fingers[s] = H.fingers;
  const n = V(-Math.cos(rad(up)), Math.sin(rad(up)), 0), dir = V(0, -Math.sin(rad(dip)), Math.cos(rad(dip))); // для правой руки
  const P = b.surface(b.patch('waist', /^(pelvis|spine_0[123])/)), c = V(-Math.abs(hip.x), hip.y + y, hip.z + z);
  // где в этом месте кожа: самая дальняя вдоль n точка рядом с ладонью
  let far = -Infinity;
  for (let i = 0; i < P.length; i += 3) { const v = V(P[i] * -side, P[i + 1], P[i + 2]); if (Math.abs(v.y - c.y) < 0.05 && Math.abs(v.z - c.z) < 0.05 && v.x < 0) far = Math.max(far, v.dot(n)); }
  const along = dir.addScaledVector(n, -dir.dot(n)).normalize(), mid = c.addScaledVector(n, far - c.dot(n) - sink + H.lift).addScaledVector(along, -0.07), q = H.turn(n, along), pole = V(-1, 0.1, -0.55);
  const own = (v) => (s === 'r' ? v : flip(v));
  b.aimAt(s, own(mid), own(pole), -60);
  let r;
  for (let i = 0; i < 3; i++) r = planted(b, s, { p: own(mid), q: s === 'r' ? q : flipQ(q), pole: own(pole), wrist: -30, k: 120 }, { iters: 150 });
  log?.(`рука на поясе: ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text(s)}`);
  return r;
}
export { X, Y };
