// Гантель стоит у груди, как кубок: верхняя голова лежит на ладонях, пальцы обнимают её спереди, большие — с боков, рукоять — между рёбрами ладоней.
import { V, rad, round } from './kit.mjs';
import { X, Y } from './body.mjs';
import { openHand } from './hands.mjs';
import { minimize } from './solve.mjs';

/** Вес → [половина размера «под ключ», длина головы], как в src/body/gear/free.ts; рукоять между головами и её радиус. */
const HEADS = { 8: [0.05, 0.062], 10: [0.054, 0.068], 12: [0.058, 0.074], 16: [0.065, 0.082], 20: [0.071, 0.09] }, HALF = 0.064, HANDLE = 0.0165;
const FINGERS = ['index', 'middle', 'ring', 'little'];

/** Расстояние до верхней головы и рукояти, м (минус — внутри): up — вдоль рукояти от её середины, front — вперёд, side — вбок. */
function away(kg, up, front, side) {
  const [r, len] = HEADS[kg], bevel = Math.min(0.013, r * 0.2), c = Math.cos(Math.PI / 3), s = Math.sin(Math.PI / 3);
  const hex = Math.max(Math.abs(front), Math.abs(front * c + side * s), Math.abs(front * c - side * s)) - (r - bevel), long = Math.abs(up - HALF - len / 2) - (len / 2 - bevel);
  const head = (hex > 0 && long > 0 ? Math.hypot(hex, long) : Math.max(hex, long)) - bevel;
  return Math.min(head, up > 0 && up < HALF ? Math.hypot(front, side) - HANDLE : Infinity);
}

/**
 * Кисти под верхней головой гантели kg: turn — насколько пальцы повёрнуты друг к другу, tilt — насколько ладони смотрят внутрь, °;
 * aside — середина ладони от рукояти, back — запястье позади рукояти, м.
 * place(w) — w: вдоль рукояти вверх (в плоскости yz) → { q, from }: поворот правой кисти и её сустав от середины гантели; track(c, w) — гантель для приложения.
 */
export function goblet(fig, kg, { turn = 8, tilt = 18, spread = 2, aside = 0.056, back = 0.062, press = 0.0025 } = {}, log) {
  const hand = openHand(fig, { spread }), fingers = structuredClone(hand.fingers), id = fig.rig.index.get('hand_r');
  let lift = hand.lift;
  const place = (w) => {
    const ahead = X.clone().cross(w), n = w.clone().multiplyScalar(-Math.cos(rad(tilt))).addScaledVector(X, -Math.sin(rad(tilt)));
    const z = ahead.multiplyScalar(Math.cos(rad(turn))).addScaledVector(X, Math.sin(rad(turn)));
    z.addScaledVector(n, -z.dot(n)).normalize();
    // ладонь касается нижней грани головы у её наружного края
    return { q: hand.turn(n, z), from: w.clone().multiplyScalar(HALF).addScaledVector(X, -0.04).addScaledVector(n, lift).addScaledVector(n.clone().cross(z), aside - 0.04).addScaledVector(z, -back) };
  };
  const parts = {}, v = V(0, 0, 0);
  for (const f of [...FINGERS, 'thumb']) for (const k of [1, 2, 3]) parts[f + k] = fig.select(new RegExp(`^${f}_0${k}_r$`), undefined, 0.45);
  parts.palm = fig.select(/^hand_r$/, undefined, 0.5);
  let { q, from } = place(Y);
  /** Участок кисти в осях гантели: [сколько мм до железа, насколько мм не доходит до середины — там вторая кисть]. */
  const near = (names) => {
    const { world } = fig.pose(fingers), inv = world[id].clone().invert();
    return names.map((name) => { const { P } = fig.surface(world, parts[name]); let m = Infinity, x = Infinity; for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).applyQuaternion(q).add(from); m = Math.min(m, away(kg, v.y, v.z, v.x)); x = Math.min(x, -v.x); } return [m * 1000, x * 1000]; });
  };
  // мягкая ладонь вдавлена не глубже press
  for (let i = 0; i < 4; i++) { lift -= near(['palm'])[0][0] / 1000 + press; ({ from } = place(Y)); }
  // средний и безымянный сгибаются, пока каждая фаланга не ляжет на голову; крайние согнуты похоже, но сквозь железо и во вторую кисть не заходят
  const base = Object.fromEntries(FINGERS.map((f) => [f, fingers[f + '_01'].flexion ?? 0])), found = {};
  for (const [f, like] of [['middle'], ['ring', 'middle'], ['index', 'middle'], ['little', 'ring']]) {
    const names = [1, 2, 3].map((k) => f + k), keys = [1, 2, 3].map((k) => `${f}_0${k}`), free = f === 'index' || f === 'little', fan = fingers[keys[0]].spread ?? 0;
    const x0 = [...(like ? found[like].slice(0, 3).map((a, i) => (i ? a : a - base[like] + base[f])) : [base[f] + 6, 45, 25]), fan], pull = free ? 0 : 0.5;
    const set = (x) => keys.forEach((n, i) => { fingers[n] = { flexion: x[i], ...(i ? {} : { spread: x[3] }) }; });
    const s = minimize(x0, (x) => { set(x); return [...near(names).flatMap(([g, m], i) => [Math.min(0, g - (i ? 0.5 : -1)) * 1.5, i ? (g - 0.5) * pull : 0, Math.min(0, m - 0.5)]), ...x.map((a, i) => (a - x0[i]) * (i < 3 ? (free ? 0.1 : 0.05) : 0.3))]; }, [[-35, 60], [3, 95], [3, 60], [-14, 14]], { h: 0.2 });
    set((found[f] = s.x));
  }
  {
    const names = ['thumb1', 'thumb2', 'thumb3'], set = (x) => { fingers.thumb_01 = { flexion: x[0], abduction: x[1], rotation: x[2] }; fingers.thumb_02 = { flexion: x[3] }; fingers.thumb_03 = { flexion: x[4] }; };
    const x0 = [0, 40, 5, 12, 12], s = minimize(x0, (x) => { set(x); const g = near(names).map((n) => n[0]); return [Math.min(0, g[0] - 0.5), Math.min(0, g[1] - 1) + (g[1] - 3) * 0.3, (g[2] - 1) * 0.7, ...x.map((a, i) => (a - x0[i]) * 0.05)]; }, [[-20, 40], [-5, 60], [-20, 40], [-5, 60], [-5, 60]], { h: 0.2 });
    set(s.x);
  }
  if (log) {
    const names = Object.keys(parts), g = near(names);
    log('кисть под головой гантели, мм до железа / до середины:', names.map((n, i) => `${n} ${g[i].map((x) => x.toFixed(1)).join('/')}`).join(', '));
    log('пальцы:', Object.entries(fingers).map(([k, a]) => `${k} ${Object.values(a).map((x) => x.toFixed(0)).join('/')}`).join(', '));
  }
  return {
    fingers, place,
    track(c, w) { const t = Math.atan2(w.z, w.y) / 2, s = Math.sin(t) / 2, k = Math.cos(t) / 2; return [...c.toArray().map((a) => round(a)), ...[k + s, k - s, k + s, k - s].map((a) => round(a, 1e5))]; },
  };
}
