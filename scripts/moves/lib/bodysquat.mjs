// Приседания с собственным весом: удержания, индийский присед (пятки отрываются, руки ходят по дуге), присед на одной ноге.
import * as THREE from 'three';
import { V, lerp, rad, tempo } from './kit.mjs';
import { SIDES, X, Y, Z, at, cm, spin } from './body.mjs';
import { root } from './solve.mjs';
import { sink } from './squat-body.mjs';
import { legSpan } from './stretch-pose.mjs';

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

const val = (p, u) => (typeof p === 'function' ? p(u) : Array.isArray(p) ? lerp(p[0], p[1], u) : p ?? 0);
/**
 * Присед на правой ноге. T — [внизу, стоя] или функции: knee — сгиб колена, lean, roll, curl — сгиб всей спины на сегмент, turn — поворот плеч (плюс — левое плечо назад), neck.
 * free(u, at) ставит левую ногу, arms(u) — руки. ahead() и side() — что держится над точкой over: { x, z(u) } (обычно центр тяжести, в машине — гриф).
 */
export function onRight(b, { foot, T, over, free, arms, after, ahead = () => b.com().z, side = () => b.com().x }) {
  const span = legSpan;
  return (u) => {
    const at = (k) => val(T[k], u), d = span(b.fig, at('knee')), c = at('curl');
    b.pitch = at('lean'); b.roll = at('roll'); b.spine = { flexion: [c, c, c, c * 0.8, c * 0.6], rotation: at('turn') / 5 }; b.neck = { flexion: at('neck'), rotation: -at('turn') / 3 };
    let r;
    for (let i = 0; i < 16; i++) {
      free(u, at); arms?.(u);
      r = b.step('r', foot);
      if (r.miss > 0.01) { b.shift.y -= r.miss / 1000 + 0.01; continue; } // нога не достаёт: сначала опустить таз
      const a = b.joint('foot_r'), h = b.joint('thigh_r'), dx = val(over.x, u) - side(), dz = val(over.z, u) - ahead();
      b.shift.x += dx; b.shift.z += dz; h.x += dx; h.z += dz;
      b.shift.y += a.y + Math.sqrt(Math.max(0.01, d * d - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y;
    }
    free(u, at); r = b.step('r', foot); arms?.(u); after?.(u);
    return r;
  };
}
/** Свободная левая нога вытянута вперёд: leg — бедро от отвеса, °. */
export const ahead = (b, { apart = 1, knee = 5, foot = 6 } = {}) => (u, at) => { b.leg.l = { thigh: { flexion: at('leg') + b.pitch, abduction: apart, rotation: 2 }, shin: { flexion: knee }, foot: { dorsiflexion: foot }, toes: {} }; };
/** Нагрузка на правую ногу; free — держит ли левая нога себя впереди. */
export const oneLeg = ({ quads = 1, glute = 1, medius = 0.5, hams = 0.4, inner = 0.4, free = 0.35 } = {}) => ({
  ...Object.fromEntries(['rectus_femoris', 'vastus_lateralis', 'vastus_medialis', 'vastus_intermedius'].map((n) => [`${n}@r`, quads])), 'gluteus_maximus@r': glute, 'gluteus_medius@r': medius, 'hamstring@r': hams, 'adductor_magnus@r': inner,
  ...(free ? { 'rectus_femoris@l': free, 'iliacus@l': free, 'psoas_major@l': free } : {}),
});
