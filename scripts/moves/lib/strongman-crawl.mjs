// Медвежья походка: на ладонях и носках, рука идёт вместе с противоположной ногой. Тело на экране стоит, а полоса под ним едет назад.
import { V, lerp, rad } from './kit.mjs';
import { X, Y, cm, spin } from './body.mjs';
import { halves } from './cardio-cycle.mjs';
import { dress, openHand, planted } from './hands.mjs';

const TAU = Math.PI * 2;
/** Плавная кривая от p0 к p1; v0 и v1 — скорости на концах (на всю длину). */
export const glide = (x, p0, v0, p1, v1) => { const x3 = x ** 3, x4 = x3 * x, x5 = x4 * x; return p0 + (p1 - p0) * (10 * x3 - 15 * x4 + 6 * x5) + v0 * (x - 6 * x3 + 8 * x4 - 3 * x5) + v1 * (-4 * x3 + 7 * x4 - 3 * x5); };
/** Горка 0 → 1 → 0 с мягкими краями; skew < 0.5 — вершина раньше середины. */
const hill = (x, skew = 0.5) => { const p = Math.log(0.5) / Math.log(skew), q = Math.min(1, Math.max(0, x)) ** p; return 16 * (q * (1 - q)) ** 2; };
const mod1 = (x) => x - Math.floor(x);

/**
 * way — сколько полоса проезжает за цикл, м; duty — какую его часть ладонь и стопа стоят; lag — насколько стопа отстаёт от руки другой стороны.
 * hand: x — ладонь от середины, front — где она встаёт впереди плеча, yaw — пальцы наружу, clear — высота переноса, dip — на сколько ° опускаются пальцы.
 * foot: x, yaw, front — где встаёт подушечка стопы от таза, heel — на сколько ° поднята пятка при касании и при отрыве.
 * trunk: hip — высота таза, lean — наклон, spine, neck, sway и bob — ход таза, turn и roll — поворот и крен, °.
 */
export function crawl(b, log, { period, strides, way, duty = 0.62, lag = 0.04, top = 0.014, hand, foot, trunk, first = 0, levels }) {
  const H = openHand(b.fig, { spread: 4, curl: [2, 3, 3] }, log), BALL = 0.114, seen = { knee: [], miss: 0, tilt: 0, low: 9 };
  dress(b, H);
  const body = (a) => {
    const c = Math.cos(a), s = Math.sin(a);
    b.pitch = trunk.lean; b.yaw = trunk.turn * c; b.roll = trunk.roll * s;
    b.spine = { flexion: trunk.spine, rotation: -trunk.turn * 1.6 * c / 5, side_bend: trunk.roll * 0.8 * s / 5 };
    b.neck = { flexion: trunk.neck };
    b.hipsAt(V(trunk.sway * s, trunk.hip + trunk.bob * Math.cos(2 * a + 0.6), 0));
  };
  const own = b.holds.r.at.clone();
  /** Правая сторона в доле цикла f: 0 — ладонь встала. */
  const side = (a) => {
    const f = mod1(a / TAU), sh = b.joint('upper_arm_r'), z0 = shoulder + hand.front, off = 1 - duty, dir = V(-Math.sin(rad(hand.yaw)), 0, Math.cos(rad(hand.yaw)));
    const on = f < duty, x = (f - duty) / off, dip = on ? 0 : hand.dip * hill(x, 0.4);
    const p = V(-hand.x, top + H.lift, on ? z0 - way * f : glide(x, z0 - way * duty, -way * off, z0, -way * off));
    if (!on) p.y += hand.clear * hill(x) + 0.165 * Math.sin(rad(dip));
    const q = spin(X, dip).multiply(H.turn(Y, dir)), r = planted(b, 'r', { p, q, pole: V(-0.55, -0.1, -1), wrist: -62 }, { iters: 60 });
    seen.tilt = Math.max(seen.tilt, r.tilt); seen.bend = [...(seen.bend ?? []), b.arm.r.elbow]; seen.far = Math.max(seen.far ?? 0, sh.distanceTo(p));
    // нога — через полцикла: правая стопа встаёт почти вместе с левой ладонью
    const g = mod1(f + 0.5 - lag), stands = g < duty, y = (g - duty) / off, [h0, h1] = foot.heel, u = g / duty;
    const ball = stands ? foot.front - way * g : glide(y, foot.front - way * duty, -way * off, foot.front, -way * off);
    const heel = stands ? lerp(h0, h1, u * u) : glide(y, h1, (2 * (h1 - h0) * off) / duty, h0, 0) + 10 * hill(y, 0.4);
    const { knee, miss } = b.step('r', { x: foot.x, yaw: foot.yaw, z: ball - BALL, y: top + 0.004 + (stands ? 0 : foot.clear * hill(y, 0.45)), heel });
    seen.knee.push([g, knee]); seen.miss = Math.max(seen.miss, miss); seen.low = Math.min(seen.low, b.joint('shin_r').y);
    return own.clone().applyQuaternion(q).add(p);
  };
  body(0);
  let shoulder = b.joint('upper_arm_r').z;
  b.aimAt('r', V(-hand.x, 0.08, shoulder), V(-0.5, 0, -1), -90);
  for (let i = 0; i < 40; i++) { body((i / 40) * TAU); side((i / 40) * TAU); }
  seen.knee = []; seen.miss = 0; seen.tilt = 0; seen.bend = [];
  const total = period * strides, rhythm = { total, turn: period, phases: [{ id: 'hold', from: 0, to: total }] };
  const res = halves(b, log, { rhythm, first: first * TAU, trunk: body, side, tracks: (a) => ({ belt: [Math.cos(a - first * TAU), Math.sin(a - first * TAU)].map((v) => Math.round(v * 1e5) / 1e5) }), levels, gear: () => [] });
  body(0);
  const n = seen.knee.length / 2, knees = seen.knee.slice(n).sort((p, q) => p[0] - q[0]).filter((_, i) => i % 4 === 0);
  log(`плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, таз ${b.hips().toArray().map(cm).join(' ')}; локоть ${Math.min(...seen.bend).toFixed(0)}…${Math.max(...seen.bend).toFixed(0)}°, запястье довёрнуто до ${seen.tilt.toFixed(0)}°, колено не ниже ${cm(seen.low)} см`);
  log(`колено от касания: ${knees.map(([g, k]) => `${g.toFixed(2)} ${k.toFixed(0)}°`).join(', ')}${seen.miss > 0.5 ? `, НОГА НЕ ДОСТАЁТ ${seen.miss.toFixed(0)} мм` : ''}`);
  return res;
}
