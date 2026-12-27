// Приседания с собственным весом: удержания, индийский присед (пятки отрываются, руки ходят по дуге), присед на одной ноге.
import * as THREE from 'three';
import { V, lerp, rad, tempo } from './kit.mjs';
import { SIDES, X, Y, Z, at, cm, spin } from './body.mjs';
import { root } from './solve.mjs';
import { sink } from './squat-body.mjs';

export const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * k * (10 - 15 * k + 6 * k * k); };
/** Удержание dur секунд, выход out, короткая пауза top, вход back; u = 1 — в удержании. air(t) — спокойное дыхание, пока держим: 0 → 1 → 0, breaths — сколько вдохов. */
export function stay(dur, { out = 1.6, top = 0.4, back = 1.8, breaths = 1 } = {}) {
  return { rhythm: tempo([{ id: 'hold', dur }, { id: 'down', dur: out }, { id: 'touch', dur: top }, { id: 'up', dur: back }]), air: (t) => (t < dur ? (1 - Math.cos((t / dur) * 2 * Math.PI * breaths)) / 2 : 0) };
}

/** Место подушечки стопы и место между подушечкой и пяткой вдоль z: над чем держать центр тяжести, когда пятка поднята и когда стоит. */
export const support = (b, feet) => { const mid = b.arch(feet), sole = b.fig._sole; return { mid, ball: feet.z + Math.cos(rad(feet.yaw)) * (sole.back + (sole.tip - sole.back) * 0.72) }; };

/** Присед, в котором пятки отрываются: feet(u), knee(u), lean(u) — функции доли u (0 — внизу), over(u) — где центр тяжести вдоль z, m. */
export function rolling(b, { feet, knee, lean, over, extra }) {
  let z = 0;
  return (u) => {
    extra?.(u);
    const set = (v) => sink(b, { feet: feet(u), knee: knee(u), z: v, lean: lean(u) });
    z = root((v) => { set(v); return b.com().z - over(u); }, z, z + 0.004, 1e-6);
    return set(z);
  };
}

const L1 = 0.2708, L2 = 0.2476;
/** Запястье от плечевого сустава, если локоть согнут на bend °. */
export const armSpan = (bend) => Math.sqrt(L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos(rad(bend)));
/**
 * Маховая рука: up — насколько ° запястье поднято вперёд от отвесной линии (минус — сзади), side — в сторону, bend — сгиб локтя; локоть смотрит назад-наружу (внизу) и вниз (впереди).
 * Обе руки одинаковы, корпус должен стоять симметрично.
 */
export function swing(b, { up, side = 6, bend = 14, twist = -20, out = 0.35, hand = 0, deviation = 0, protraction = 0, elevation = -2 }) {
  Object.assign(b.arm.r, { protraction, elevation });
  const q = spin(X, -up), dir = V(-Math.sin(rad(side)), -Math.cos(rad(side)), 0).applyQuaternion(q), pole = V(-out, 0, -1).applyQuaternion(q);
  b.aimAt('r', b.joint('upper_arm_r').addScaledVector(dir, armSpan(bend)), pole, twist);
  Object.assign(b.arm.r, { hand, deviation, fixed: undefined });
  b.mirror('r', ['arm']);
}
/** Углы маховой руки (up, side, bend), при которых запястье стоит в точке p. */
export function swingTo(b, p) {
  const d = p.clone().sub(b.joint('upper_arm_r')), r = d.length();
  const bend = Math.acos(Math.min(1, Math.max(-1, (r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2)))) * 180 / Math.PI;
  return { up: Math.atan2(d.z, -d.y) * 180 / Math.PI, side: Math.asin(-d.x / r) * 180 / Math.PI, bend };
}
export { SIDES, THREE, V, X, Y, Z, at, cm, lerp, rad, spin };
