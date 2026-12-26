// Гиря и гантель, стоящая торцом на полу: размеры для расчёта и хват за верхнюю голову.
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { X, Y, cm } from './body.mjs';
import { openHand } from './hands.mjs';
import { minimize } from './solve.mjs';

/** Гири, как в src/body/gear/deads2.ts: r — радиус шара, y — ось рукояти над полом, half — рукоять от середины до дужки (по оси), grip — радиус рукояти. */
export const BELLS = { 16: { r: 0.092, y: 0.246, half: 0.088, grip: 0.0165 }, 24: { r: 0.104, y: 0.27, half: 0.1, grip: 0.0165 } };
const BASE = 0.01; // у шара снизу срезана плоская подошва

/** Расстояние от гири до точек, м: c — середина рукояти, axis — её направление. */
export const bellGap = (kg) => {
  const g = BELLS[kg], down = g.y - (g.r - BASE);
  return (P, c, axis) => {
    let m = Infinity;
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i] - c.x, y = P[i + 1] - c.y, z = P[i + 2] - c.z, a = Math.abs(x * axis.x + z * axis.z), b2 = x * x + z * z - a * a;
      m = Math.min(m, Math.hypot(x, y + down, z) - g.r, Math.sqrt(Math.max(0, b2) + Math.max(0, a - g.half) ** 2 + Math.max(0, y, -y - 0.08) ** 2) - g.grip);
    }
    return m;
  };
};

const HEADS = { 16: [0.065, 0.082], 20: [0.071, 0.09], 24: [0.076, 0.097] }, HALF = 0.064, ROD = 0.0165, FINGERS = ['index', 'middle', 'ring', 'little'];
/** До верхней головы и рукояти (минус — внутри), м: up — вверх от середины рукояти, side — вбок (там грани), ahead — вперёд (там рёбра). */
function away(kg, up, side, ahead) {
  const [r, len] = HEADS[kg], bevel = Math.min(0.013, r * 0.2), s = Math.sin(Math.PI / 3);
  const hex = Math.max(Math.abs(side), Math.abs(side * 0.5 + ahead * s), Math.abs(side * 0.5 - ahead * s)) - (r - bevel), long = Math.abs(up - HALF - len / 2) - (len / 2 - bevel);
  const head = (hex > 0 && long > 0 ? Math.hypot(hex, long) : Math.max(hex, long)) - bevel;
  return Math.min(head, up < HALF ? Math.hypot(side, ahead) - ROD : Infinity);
}
/** Точки тела до стоящей гантели, м: c — её середина. */
export const uprightGap = (kg) => (P, c) => { let m = Infinity; for (let i = 0; i < P.length; i += 3) { const y = P[i + 1] - c.y; m = Math.min(m, away(kg, Math.abs(y), P[i] - c.x, P[i + 2] - c.z)); } return m; };

/**
 * Кисти держат стоящую гантель за верхнюю голову с двух сторон: ладони на боковых гранях, пальцы загнуты под неё к рукояти, большие — спереди.
 * lean — наклон кистей (запястья разведены), pitch — пальцы вперёд от отвеса, °; high — сустав кисти над нижним краем головы, м; ahead — сдвиг кисти вперёд, м.
 */
export function hookHead(fig, kg, { lean = 9, high = 0.125, ahead = -0.004, pitch = 0, press = 0.003 } = {}, log) {
  const hand = openHand(fig, { spread: -2 }), fingers = structuredClone(hand.fingers), id = fig.rig.index.get('hand_r'), [R] = HEADS[kg], v = V(0, 0, 0);
  const dir = V(Math.sin(rad(lean)), -Math.cos(rad(lean)), 0).applyAxisAngle(X, rad(-pitch)), out = V(-Math.cos(rad(lean)), -Math.sin(rad(lean)), 0), q = hand.turn(out, dir);
  let lift = hand.lift;
  // плоскость ладони проходит у ребра головы над её нижним краем
  const place = () => V(-R, HALF + 0.03, ahead).addScaledVector(dir, -(high - 0.03)).addScaledVector(out, lift);
  let from = place();
  const parts = {};
  for (const f of [...FINGERS, 'thumb']) for (const k of [1, 2, 3]) parts[f + k] = fig.select(new RegExp(`^${f}_0${k}_r$`), undefined, 0.45);
  parts.palm = fig.select(/^hand_r$/, undefined, 0.5);
  /** Участок кисти: [мм до гантели, мм до середины, где вторая кисть]. */
  const near = (names) => {
    const { world } = fig.pose(fingers), inv = world[id].clone().invert();
    return names.map((n) => { const { P } = fig.surface(world, parts[n]); let m = Infinity, x = Infinity; for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).applyQuaternion(q).add(from); m = Math.min(m, away(kg, v.y, v.x, v.z)); x = Math.min(x, -v.x); } return [m * 1000, x * 1000]; });
  };
  for (let i = 0; i < 5; i++) { lift -= near(['palm'])[0][0] / 1000 + press; from = place(); }
  const deep = (g, soft) => Math.min(0, g + soft) * 4;
  for (const f of FINGERS) {
    const names = [1, 2, 3].map((k) => f + k), keys = [1, 2, 3].map((k) => `${f}_0${k}`), fan = fingers[keys[0]].spread ?? 0, end = f === 'little', x0 = [end ? 8 : 12, end ? 55 : 72, 30, fan];
    const set = (x) => keys.forEach((n, i) => { fingers[n] = { flexion: x[i], ...(i ? {} : { spread: x[3] }) }; });
    // мизинец у края головы: он согнут как соседние, но не заходит в неё
    const cost = (x) => { set(x); return [...near(names).flatMap(([g, m], i) => [deep(g, 1.5), (g + 1) * (end ? 0.15 : [0.4, 0.8, 0.8][i]), Math.min(0, m - 1)]), ...x.map((v, i) => (v - x0[i]) * (i < 3 ? 0.06 : 0.3))]; };
    const s = [55, 72, 88].map((k) => minimize([x0[0], k, 30, fan], cost, [[-15, 80], [10, 105], [10, 65], [-14, 14]], { h: 0.2 })).sort((p, q) => p.cost - q.cost)[0];
    set(s.x);
  }
  {
    // большой палец лежит сверху на торце или спереди на грани — где ложится мягче
    const names = ['thumb1', 'thumb2', 'thumb3'], x0 = [5, 20, 5, 15, 20], set = (x) => { fingers.thumb_01 = { flexion: x[0], abduction: x[1], rotation: x[2] }; fingers.thumb_02 = { flexion: x[3] }; fingers.thumb_03 = { flexion: x[4] }; };
    const cost = (x) => { set(x); const g = near(names).map((n) => n[0]); return [deep(g[0], 3), deep(g[1], 1.5), deep(g[2], 1.5), g[1] * 0.4, g[2] * 0.6, ...x.map((v, i) => (v - x0[i]) * 0.05)]; };
    const s = [[5, 20, 5, 15, 20], [-15, 40, 0, 10, 10], [30, 50, 20, 5, 10], [-15, 55, 30, 5, 5]].map((k) => minimize(k, cost, [[-20, 40], [-5, 60], [-20, 40], [-5, 60], [-5, 60]], { h: 0.2 })).sort((p, q) => p.cost - q.cost)[0];
    set(s.x);
  }
  if (log) {
    const names = Object.keys(parts), g = near(names);
    log(`кисть от середины гантели ${from.toArray().map(cm).join(' ')}; мм до гантели / до середины:`, names.map((n, i) => `${n} ${g[i].map((x) => x.toFixed(1)).join('/')}`).join(', '));
    log('пальцы:', Object.entries(fingers).map(([k, a]) => `${k} ${Object.values(a).map((x) => x.toFixed(0)).join('/')}`).join(', '));
  }
  // ось гантели — вверх, грани головы — к ладоням
  const Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Y, X.clone().negate(), V(0, 0, 1))).toArray().map((a) => round(a, 1e5));
  return { fingers, q, from, floor: HALF + HEADS[kg][1], track: (c) => [round(c.x), round(c.y), round(c.z), ...Q] };
}
