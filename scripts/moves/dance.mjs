// Аэробика, степ, сальса и барре. Шаги считает lib/dance.mjs, упражнения у станка — lib/dance-barre.mjs.
import { dancer, mirrored, poses, ring, swap } from './lib/dance.mjs';
import { chair, plie } from './lib/dance-barre.mjs';

const wave = (x) => Math.cos(2 * Math.PI * x);
/** Весь показ — ровный ритм без остановок. */
const steady = (T) => [{ id: 'hold', dur: T }];
const HAND = { hand: 0, deviation: 0, protraction: 0, elevation: -2 };
const LEGS = { quadriceps: 0.9, gluteal: 0.8, calves: 0.7, soleus: 0.6, abductors: 0.6, hamstring: 0.4, abs: 0.25 };
/** Локти согнуты, руки ходят навстречу ногам: at — момент, когда правая рука впереди. */
const swing = (T, at, { mid = -4, amp = 24, elbow = 78, out = 12, bend = 8 } = {}) => (t, s) => { const w = wave((t - at) / T + (s === 'r' ? 0 : 0.5)); return { flexion: mid + amp * w, abduction: out, rotation: -16, elbow: elbow + bend * w, supination: -84, ...HAND, protraction: 3 * w }; };

/** Степ-платформа: верх 15 см; человек стоит перед ней. */
const STEP = { kind: 'aerostep', top: 0.15, width: 1.06, depth: 0.4, z: 0.45 };

export const moves = {
  // шаг в сторону, вторая нога приставляется и касается носком; 100 шагов в минуту
  'step-touch': (fig, log) => {
    const T = 2.4, r = [{ on: 0.5, off: 1.95, x: -0.31, land: 24, leave: 38, lift: 0.04 }, { on: 2.4, off: 2.45, x: 0.13, z: 0.03, touch: 34, lift: 0.04 }];
    const arm = poses(T, [[0.1, { flexion: 26, abduction: 14, elbow: 96 }], [0.65, { flexion: 14, abduction: 50, elbow: 50 }], [1.3, { flexion: 26, abduction: 14, elbow: 96 }], [1.85, { flexion: 14, abduction: 50, elbow: 50 }]]);
    return dancer(fig, log, {
      phases: steady(T), first: 0.62, feet: { r, l: mirrored(T, r) },
      height: ring(T, [[0.05, 0.868], [0.62, 0.838], [1.25, 0.868], [1.82, 0.838]]),
      body: (t) => ({ pelvis: { side_bend: 2 * wave((t - 1.1) / T) }, spine: { side_bend: -0.4 * wave((t - 1.1) / T) } }),
      arms: (t) => ({ rotation: -14, supination: -80, ...HAND, ...arm(t) }),
      levels: { ...LEGS, gluteus_medius: 0.9, abductors: 0.9 },
    });
  },

  // вправо, скрестно сзади, вправо, касание — и так же обратно
  'grapevine': (fig, log) => {
    const T = 5.6, B = 0.7, A = 0.5;
    // путь правой стопы за весь круг: ведёт вправо, потом скрещивается сзади по пути влево
    const r = [
      { on: 0.55, off: B * 2 + 0.05, x: 0.03, z: 0.02, land: 24, leave: 38, lift: 0.04 },
      { on: B * 2 + 0.55, off: B * 4 + B - 0.0, x: -A, land: 24, leave: 38, via: [[B * 5 + 0.37, { x: -0.19, z: -0.45, y: 0.085 }]] },
      { on: B * 5 + 0.65, off: B * 6 + B - 0.02, x: 0.07, z: -0.35, yaw: 14, land: 26, leave: 38, lift: 0.045 },
      { on: B * 7 + 0.56, off: B * 8 + 0.02, x: A - 0.18, z: 0.03, touch: 34, lift: 0.045 },
    ];
    const l = mirrored(T, r), H = T / 2;
    const arm = poses(H, [[0, { flexion: 26, abduction: 14, elbow: 94 }], [B, { flexion: 14, abduction: 46, elbow: 52 }], [2 * B, { flexion: 24, abduction: 16, elbow: 90 }], [3 * B, { flexion: 14, abduction: 46, elbow: 52 }]]);
    const turn = ring(T, [[0, 0], [B, 2], [2 * B - 0.16, 30], [3 * B, 3], [H, 0], [H + B, -2], [H + 2 * B - 0.16, -30], [H + 3 * B, -3]]);
    return dancer(fig, log, {
      phases: steady(T), first: 2 * B, feet: { r, l },
      height: ring(H, [[0.05, 0.866], [B, 0.845], [2 * B, 0.85], [3 * B, 0.84]]),
      body: (t) => ({ pelvis: { rotation: turn(t) }, spine: { rotation: -turn(t) * 0.17 }, neck: { rotation: -turn(t) * 0.05 } }),
      arms: (t) => ({ rotation: -14, supination: -80, ...HAND, ...arm(t) }),
      levels: { ...LEGS, gluteus_medius: 0.9, abductors: 1 },
    });
  },

  // квадрат: правая вперёд, левая вперёд, правая назад, левая назад
  'box-step': (fig, log) => {
    const T = 2.6, B = T / 4, F = 0.36;
    const r = [{ on: 0.5, off: 2 * B + 0.05, x: -0.11, z: F, land: -13, leave: 38, lift: 0.05 }, { on: 2 * B + 0.55, off: T + 0.05, x: -0.11, z: 0, land: 24, leave: 38, lift: 0.05 }];
    const l = r.map((p) => ({ ...p, x: -p.x, on: p.on + B, off: p.off + B }));
    return dancer(fig, log, {
      phases: steady(T), first: 0.56, feet: { r, l },
      height: ring(T, [[0.1, 0.868], [0.65, 0.848], [1.2, 0.864], [1.45, 0.864], [1.98, 0.846], [2.45, 0.866]]),
      body: (t) => ({ pitch: 3, pelvis: { rotation: -4 * wave((t - 0.6) / T) }, spine: { rotation: 1.4 * wave((t - 0.6) / T) } }),
      arms: swing(T, 0.6 + T / 2, { mid: 2, amp: 21, out: 17 }), levels: LEGS,
    });
  },

  // вверх широко на углы, вниз — стопы вместе
  'step-v-step': (fig, log) => {
    const T = 3.0, B = T / 4, up = STEP.top, z = 0.322;
    const r = [{ on: 0.62, off: 2 * B + 0.12, x: -0.33, y: up, z, yaw: 14, land: 6, down: 0.1, leave: 34, up: 0.18, lift: 0.045 }, { on: 2 * B + 0.66, off: T + 0.03, x: -0.085, z: 0, yaw: 8, land: 40, leave: 46, up: 0.32, down: 0.2, lift: 0.05 }];
    const l = r.map((p) => ({ ...p, x: -p.x, on: p.on + B, off: p.off + B }));
    const arm = poses(T, [[0.05, { flexion: 22, abduction: 10, elbow: 88 }], [1.42, { flexion: 26, abduction: 58, elbow: 62 }], [2.7, { flexion: 22, abduction: 10, elbow: 88 }]]);
    return dancer(fig, log, {
      phases: steady(T), first: 1.46, floors: [0, up], feet: { r, l },
      height: ring(T, [[0.05, 0.864], [0.5, 0.868], [1.2, 1.0], [1.6, 1.0], [2.3, 0.89], [2.75, 0.858]]),
      body: (t) => ({ pitch: 4 + 3 * wave((t - 0.6) / T) }),
      arms: (t) => ({ rotation: -10, supination: -80, ...HAND, ...arm(t) }),
      levels: { ...LEGS, quadriceps: 1, gluteal: 1 }, gear: () => [STEP],
    });
  },

  // шаг на платформу, колено другой ноги до уровня таза, спуск; ноги меняются
  'step-knee-lift': (fig, log) => {
    const T = 5.2, B = T / 8, H = T / 2, up = STEP.top, z = 0.322;
    // правая: опорная в первой половине, поднимает колено во второй
    const r = [
      { on: 0.56, off: 3 * B + 0.08, x: -0.1, y: up, z, land: 6, leave: 38, lift: 0.05 },
      { on: 4 * B - 0.02, off: H + B + 0.02, x: -0.1, z: 0, land: 40, down: 0.2, leave: 38, via: [[H + 2 * B - 0.02, { x: -0.1, y: 0.655, z: 0.6, tilt: 12 }]] },
      { on: H + 3 * B - 0.02, off: T + 0.02, x: -0.1, z: 0, land: 40, leave: 46, up: 0.32, down: 0.2, lift: 0.05 },
    ];
    return dancer(fig, log, {
      phases: steady(T), first: 2 * B - 0.02, floors: [0, up], feet: { r, l: mirrored(T, r) },
      height: ring(H, [[0.08, 0.864], [0.45, 0.868], [1.12, 1.012], [1.45, 1.012], [2.1, 0.89], [2.42, 0.86]]),
      body: (t) => ({ pitch: 3 + 3 * wave((t - 0.5) / H), pelvis: { rotation: -4 * wave((t - 1.28) / T) }, spine: { rotation: 1.6 * wave((t - 1.28) / T) } }),
      arms: swing(T, 2 * B, { mid: 4, amp: 27, elbow: 84, out: 21 }),
      levels: { ...LEGS, quadriceps: 1, gluteal: 1, iliacus: 0.7, psoas_major: 0.7, abs: 0.5 }, gear: () => [STEP],
    });
  },

  // раз-два-три, пауза; пять-шесть-семь, пауза
  'salsa-basic': (fig, log) => {
    const T = 4.4, B = T / 8, F = 0.3;
    const r = [
      { on: 0.42, off: 2 * B + 0.06, x: -0.085, z: F, land: 10, leave: 32, lift: 0.03 },
      { on: 2 * B + 0.48, off: T + 0.02, x: -0.095, z: 0, land: 22, leave: 32, lift: 0.03 },
    ];
    const l = [
      { on: 4 * B + 0.44, off: 6 * B + 0.06, x: 0.085, z: -0.27, land: 32, down: 0.34, leave: 32, lift: 0.03 },
      { on: 6 * B + 0.48, off: 8 * B + 4 * B + 0.02, x: 0.095, z: 0, land: 18, leave: 32, lift: 0.03 },
    ];
    // таз уходит в сторону опорной ноги: плюс — правая сторона выше
    const hip = ring(T, [[0.62, 1], [1.05, -1], [1.95, 1.1], [2.82, -1], [3.3, 1], [4.15, -1.1]]);
    return dancer(fig, log, {
      phases: steady(T), first: 0.56, feet: { r, l }, rate: 4.2, soft: 7,
      share: [[0.02, 0], [0.4, 0.2], [0.58, 0.85], [0.78, 0.8], [1.0, 0.05], [1.6, 0.05], [1.85, 1], [2.2, 1], [2.62, 0.8], [2.8, 0.15], [3.0, 0.2], [3.2, 0.95], [3.8, 0.95], [4.1, 0]],
      height: () => 0.862,
      body: (t) => { const k = hip(t); return { pitch: 2, pelvis: { side_bend: 6 * k, rotation: 5 * k }, spine: { side_bend: [-2.4 * k, -2 * k, -1.2 * k, -0.4 * k, 0], rotation: -1.4 * k }, neck: { rotation: 0.6 * k } }; },
      arms: (t, s) => { const w = hip(t) * (s === 'r' ? -1 : 1); return { flexion: 8 + 12 * w, abduction: 24, rotation: -18, elbow: 90 + 5 * w, supination: -92, ...HAND, protraction: 3 * w }; },
      levels: { ...LEGS, gluteus_medius: 0.9, obliques: 0.5, abductors: 0.5 },
    });
  },

  'barre-demi-plie': plie,
  'barre-chair-pulses': chair,
};
