// Ходьба по дорожке не как обычно: спиной вперёд и в горку.
import * as THREE from 'three';
import { V, deg, rad } from './kit.mjs';
import { WALK, gait } from './gait.mjs';

const scaled = (keys, k) => keys.map(([f, v]) => [f, v * k]);
/** Где дорожка стоит на задних ножках: вокруг этой линии поднимается полотно. */
export const HINGE = [0.035, -0.73];

/**
 * Спиной вперёд. Такой шаг почти точно повторяет обычный, показанный назад: сначала носок ставится сзади, потом опускается пятка, а отрывается стопа с пятки.
 * Поэтому считается короткий медленный шаг вперёд, и кадры идут в обратном порядке. Человек смотрит от пульта, дорожка развёрнута за его спиной.
 */
export function backward(fig, log, { levels }) {
  const { curves: C } = WALK, deck = 0.17;
  const r = gait(fig, log, {
    ...WALK, speed: 0.75, period: 78 / 60, duty: 0.63, ground: deck, cycles: 2, from: 0, levels, gear: (loop) => [{ kind: 'treadmillback', deck, loop, marks: 5, speed: '2,7' }],
    track: { x: 0.075, yaw: 6, wide: 0.02 },
    foot: { land: 12, flat: 0.09, rise: 0.4, off: 40, power: 2, toes: 0.55, tip: 14, curl: 6 },
    pelvis: { tilt: 5, turn: [3, 0], list: [2.5, 0.17], sway: 0.024, waves: 3 },
    start: { height: 0.852, bob: 0.01, ahead: 0.2, drift: 0.004 },
    trunk: { ...WALK.trunk, turn: [-3, 0], look: 3 },
    arms: (f) => ({ flexion: 2 + 11 * Math.cos(2 * Math.PI * (f - 0.52)), abduction: 11, rotation: -8, elbow: 34 + 6 * Math.cos(2 * Math.PI * (f - 0.52)), supination: -76, hand: 3, deviation: 0, protraction: 0, elevation: -2 }),
    curves: { knee: C.knee.map(([f, v]) => [f, v < 20 ? v * 0.7 + 7 : v * 0.88 + 3.4]), thigh: scaled(C.thigh, 0.72).map(([f, v]) => [f, v + 3]), ankle: scaled(C.ankle, 0.75) },
  });
  // первый кадр — тот же, порядок обратный
  const { frames, extra: { fps } } = r, n = frames.length;
  const list = Array.from({ length: n }, (_, i) => ({ ...frames[(n - i) % n], t: i / fps }));
  return { ...r, frames: list };
}

/** Повернуть весь человека вокруг линии hinge на a° (плюс — подъём впереди). */
export function tilted(fig, frames, a, [y, z] = HINGE) {
  const R = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), rad(-a)), o = fig.rig.joints[0].offset, c = V(0, y, z);
  return frames.map((f) => {
    const q = [...f.q], shift = f.shift.clone().add(o).sub(c).applyQuaternion(R).add(c).sub(o);
    q[0] = R.clone().multiply(q[0]);
    return { ...f, q, shift, world: fig.rig.world(q, shift) };
  });
}

/**
 * В горку: grade — подъём, %. Шаг считается в осях полотна — человек в них наклонён вперёд на угол подъёма и стоит над опорой чуть впереди, —
 * а потом всё вместе с дорожкой поворачивается.
 */
export function uphill(fig, log, { grade, levels }) {
  const a = deg(Math.atan(grade / 100)), deck = 0.17, { curves: C } = WALK;
  const r = gait(fig, log, {
    ...WALK, speed: 4.5 / 3.6, period: 66 / 60, duty: 0.62, ground: deck, cycles: 3, from: 0, levels, gear: (loop) => [{ kind: 'treadmillup', deck, loop, marks: 12, speed: '4,5', tilt: Math.round(a * 1e3) / 1e3, hinge: HINGE }],
    foot: { ...WALK.foot, land: 14, off: 64 },
    pelvis: { ...WALK.pelvis, tilt: a + 6, sway: 0.022 },
    start: { height: 0.84, bob: 0.018, ahead: 0.26, drift: 0.006 },
    trunk: { ...WALK.trunk, look: a + 3 },
    arms: (f) => ({ ...WALK.arms(f), flexion: 3 + 21 * Math.cos(2 * Math.PI * (f - 0.52)), elbow: 34 + 11 * Math.cos(2 * Math.PI * (f - 0.56)) }),
    curves: {
      knee: [[0, 24], [0.05, 28], [0.1, 29], [0.15, 26], [0.2, 21.5], [0.25, 17], [0.3, 13], [0.35, 10], [0.4, 9], [0.45, 10], [0.5, 14], [0.56, 23], [0.62, 39], [0.67, 54], [0.72, 64], [0.76, 66], [0.81, 61], [0.87, 48], [0.93, 34], [0.97, 27]],
      thigh: C.thigh.map(([f, v]) => [f, v > 0 ? v * 1.12 + 2 : v * 0.95]),
      ankle: C.ankle.map(([f, v]) => [f, f < 0.5 ? v + 4 : v]),
    },
  });
  return { ...r, frames: tilted(fig, r.frames, a) };
}
