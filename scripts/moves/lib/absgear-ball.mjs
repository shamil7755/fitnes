// Фитбол (снаряд ball из src/body/gear/absgear.ts): тело лежит на нём спиной или животом, стопы катят его по полу.
import { V, round } from './kit.mjs';
import { minimize } from './solve.mjs';

/** Мяч 65 см; flat — насколько он сплющен у пола под весом, м. */
export const BALL = { r: 0.325, flat: 0.012 };
export const ballGear = { kind: 'ball', ...BALL };
/** Середина мяча, если он стоит в z. */
export const ballAt = (z = 0) => V(0, BALL.r - BALL.flat, z);
/** Мяч для приложения; turn — на сколько он прокатился, радианы. */
export const ballTrack = (c, turn = 0) => [0, round(c.y), round(c.z), round(turn, 1e5)];
/** Сколько от участка тела до мяча, м (минус — тело вдавлено в него). */
export function toBall(b, part, c, world) {
  const P = b.surface(part, world);
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z));
  return m - BALL.r;
}
/** Двигать тело (высота и z, а с pitch — ещё и наклон), пока участки не лягут на мяч: touch — [[участок, на сколько вдавлен, м], …]. */
export function layOnBall(b, c, touch, { pitch = false } = {}) {
  const x0 = [b.shift.y * 100, b.shift.z * 100, ...(pitch ? [b.pitch] : [])], set = (x) => { b.shift.y = x[0] / 100; b.shift.z = x[1] / 100; if (pitch) b.pitch = x[2]; };
  const r = minimize(x0, (x) => { set(x); const w = b.world(); return touch.map(([p, s]) => (toBall(b, p, c, w) + s) * 1000); }, [], { h: 1e-2, iters: 40 });
  set(r.x);
  return Math.sqrt(r.cost);
}
