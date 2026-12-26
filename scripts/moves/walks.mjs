// Ходьба и бег: по улице, на дорожке спиной вперёд и в горку, на месте, беговые упражнения, скандинавская ходьба.
// Обычный шаг считает lib/gait.mjs, упражнения с подскоком и на месте — lib/walks-drill.mjs, палки — lib/walks-poles.mjs.
import { FIST, RUN, SOFT, WALK, gait } from './lib/gait.mjs';
import { curve, leap } from './lib/jumps-air.mjs';
import { drill, wave } from './lib/walks-drill.mjs';
import { backward, uphill } from './lib/walks-belt.mjs';
import { nordic } from './lib/walks-poles.mjs';

const ROAD = { kind: 'road', length: 1.8, width: 0.86, top: 0.014 };
const road = (marks, more = {}) => (loop) => [{ ...ROAD, ...more, loop, marks }];
const STEP = { calves: 1, soleus: 0.9, quadriceps: 0.85, hamstring: 0.7, gluteal: 0.7, tibialis_anterior: 0.4, iliacus: 0.35, psoas_major: 0.35 };
const FAST = { quadriceps: 1, calves: 1, soleus: 1, hamstring: 0.8, gluteal: 0.8, tibialis_anterior: 0.4, iliacus: 0.4, psoas_major: 0.4 };
const KNEES = { quadriceps: 1, iliacus: 0.9, psoas_major: 0.9, calves: 0.8, soleus: 0.7, gluteal: 0.6, hamstring: 0.5, tibialis_anterior: 0.4, abs: 0.35 };

/** Плавно от a к b за отрезок [t0, t1]. */
const ease = (t, t0, t1, a, b) => { const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); return a + (b - a) * u * u * (3 - 2 * u); };
/** Пятка на опоре: касание на носок, опускается до low за down секунд, за up секунд до отрыва поднимается. */
const heel = (on, off, [land, low, leave], down, up) => (t) => (t < on + down ? ease(t, on, on + down, land, low) : low + (leave - low) * Math.max(0, (t - off + up) / up) ** 2);
/** Руки бегуна: локти согнуты, рука впереди, когда впереди колено другой ноги; at — доля цикла. */
const runArms = (T, at, { mid = -14, amp = 28, elbow = 90, bend = 8, out = 11 } = {}) => (t) => ({ flexion: mid + amp * wave(t / T, at), abduction: out, rotation: -18, elbow: elbow + bend * wave(t / T, at), supination: -86, hand: 0, deviation: 0, protraction: 4 * wave(t / T, at), elevation: -2 });
/** Таз и плечи: колено идёт вперёд вместе со своей стороной таза, плечи — навстречу. knee — доля цикла, в которой правое колено выше всего. */
const twist = (T, knee, { tilt = 3, turn = 4, list = 2, back = 6 } = {}) => ({
  pelvis: (t) => ({ flexion: tilt, rotation: turn * wave(t / T, knee), side_bend: list * wave(t / T, knee) }),
  turn: (t) => -back * wave(t / T, knee),
});

export const moves = {
  // первый кадр — длинный шаг: пятка впереди касается земли, сзади нога отталкивается носком
  'walking': (fig, log) => gait(fig, log, { ...WALK, ground: ROAD.top, cycles: 3, from: 0, levels: STEP, gear: road(8) }),

  'treadmill-backward-walk': (fig, log) => backward(fig, log, { levels: { quadriceps: 1, calves: 0.9, soleus: 0.8, hamstring: 0.6, gluteal: 0.5, tibialis_anterior: 0.6 } }),

  'incline-treadmill-walk': (fig, log) => uphill(fig, log, { grade: 10, levels: { gluteal: 1, hamstring: 0.8, calves: 1, soleus: 1, quadriceps: 0.75, tibialis_anterior: 0.4, erector_spinae: 0.3 } }),

  'march-in-place': (fig, log) => {
    const T = 1.1, off = 0.67, knee = 0.885 / T, w = twist(T, knee, { tilt: 1, turn: 3, back: 5 });
    return drill(fig, log, {
      period: T, cycles: 2, from: 0.885, x: 0.08, yaw: 6, forward: 0,
      steps: [{ on: 0, off, z: 0.0, heel: heel(0, off, [20, 0, 42], 0.13, 0.17) }],
      swings: [[[0.24, 34, 66, -38], [0.5, 63, 80, -18], [0.79, 35, 49, -12]]],
      height: curve([[0.06, 0.866], [0.32, 0.88]], T / 2), sway: (t) => -0.022 * wave(t / T, off / 2 / T),
      pelvis: w.pelvis, trunk: { turn: w.turn, look: 2 }, arms: runArms(T, knee - 0.5, { mid: -6, amp: 22, elbow: 66 }),
      levels: { quadriceps: 1, iliacus: 0.9, psoas_major: 0.9, calves: 0.7, soleus: 0.6, gluteal: 0.6, hamstring: 0.5, abs: 0.3, front_deltoids: 0.25 },
    });
  },

  'high-knees': (fig, log) => {
    const T = 0.6, off = 0.19, peak = 0.43, knee = peak / T, w = twist(T, knee, { tilt: 2, turn: 4, back: 6 });
    return drill(fig, log, {
      period: T, cycles: 4, from: 0.4667, x: 0.075, yaw: 4,
      steps: [{ on: 0, off, z: 0.0, heel: heel(0, off, [18, 5, 44], 0.07, 0.11) }],
      swings: [[[0.24, 32, 82, -56], [0.57, 90, 106, -8], [0.82, 48, 57, -10]]],
      height: curve([[0.075, 0.882], ...leap(off, T / 2 - off, 0.92, 0.908)], T / 2), sway: (t) => -0.012 * wave(t / T, off / 2 / T),
      pelvis: w.pelvis, trunk: { turn: w.turn, look: 2 }, arms: runArms(T, knee - 0.5, { mid: -10, amp: 34 }), levels: KNEES,
    });
  },

  'butt-kicks': (fig, log) => {
    const T = 40 / 60, off = 0.2, peak = 0.42, knee = 0.88, w = twist(T, knee, { tilt: 5, turn: 3, list: 2, back: 5 });
    return drill(fig, log, {
      period: T, cycles: 4, from: peak, x: 0.075, yaw: 4, forward: 0.01, wide: 0.018,
      steps: [{ on: 0, off, z: 0.0, heel: heel(0, off, [18, 5, 44], 0.07, 0.11) }],
      swings: [[[0.24, -6, 90, -84], [0.48, 2, 136, -150], [0.76, 14, 66, -62]]],
      height: curve([[0.08, 0.88], ...leap(off, T / 2 - off, 0.916, 0.904)], T / 2), sway: (t) => -0.012 * wave(t / T, off / 2 / T),
      pelvis: w.pelvis, trunk: { turn: w.turn, look: 3 }, arms: runArms(T, knee - 0.5, { mid: -14, amp: 20 }),
      levels: { hamstring: 1, calves: 0.9, soleus: 0.8, quadriceps: 0.6, gluteal: 0.4 },
    });
  },

  'a-skip': (fig, log) => {
    const T = 1.2, peak = 0.91, knee = peak / T, w = twist(T, knee, { tilt: 2, turn: 4, back: 6 });
    return drill(fig, log, {
      period: T, speed: 1.1, ground: ROAD.top, cycles: 2, from: peak, x: 0.07, yaw: 4,
      // шаг, толчок, приземление на ту же ногу; пока она прыгает, другое колено наверху
      steps: [{ on: 0, off: 0.2, z: 0.0, heel: heel(0, 0.2, [12, 4, 44], 0.07, 0.11) }, { on: 0.42, off: 0.67, z: -0.05, heel: heel(0.42, 0.67, [22, 2, 44], 0.1, 0.13) }],
      swings: [[[0.5, 8, 26, -30]], [[0.2, 32, 80, -50], [0.46, 90, 102, -6], [0.8, 38, 36, 0]]],
      height: curve([[0.07, 0.886], ...leap(0.2, 0.22, 0.916, 0.902), [0.51, 0.876]], T / 2), sway: (t) => -0.014 * wave(t / T, 0.31 / T),
      pelvis: w.pelvis, trunk: { turn: w.turn, look: 2 }, arms: runArms(T, knee - 0.5, { mid: -8, amp: 34 }), levels: { ...KNEES, calves: 1, soleus: 0.9 }, gear: road(5),
    });
  },

  'power-skipping': (fig, log) => {
    const T = 0.8, peak = 0.66, knee = peak / T, w = twist(T, knee, { tilt: 6, turn: 5, back: 7 });
    return drill(fig, log, {
      period: T, speed: 1.9, ground: ROAD.top, cycles: 3, from: peak, x: 0.065, yaw: 4, forward: 0.01,
      steps: [{ on: 0, off: 0.13, z: 0.03, heel: heel(0, 0.13, [8, 3, 40], 0.05, 0.08) }, { on: 0.25, off: 0.45, z: -0.12, heel: heel(0.25, 0.45, [16, 2, 48], 0.07, 0.12) }],
      swings: [[[0.5, 12, 40, -18]], [[0.28, 14, 76, -62], [0.6, 60, 74, -14], [0.84, 40, 32, -2]]],
      height: curve([[0.05, 0.868], ...leap(0.13, 0.12, 0.898, 0.888), [0.33, 0.864]], T / 2), sway: (t) => -0.01 * wave(t / T, 0.2 / T),
      pelvis: w.pelvis, trunk: { turn: w.turn, look: 3 }, arms: runArms(T, knee - 0.5, { mid: -14, amp: 30 }), levels: { ...FAST, hamstring: 0.6 }, gear: road(9),
    });
  },

  // спринт: почти без опоры, колено высоко, пятка под ягодицу, руки с большим размахом
  'sprint': (fig, log) => gait(fig, log, {
    ...RUN, speed: 7.6, period: 28 / 60, duty: 0.23, ground: ROAD.top, cycles: 5, from: 0.76, levels: { ...FAST, hamstring: 1, gluteal: 1 }, gear: road(28, { length: 2.2 }),
    track: { x: 0.045, yaw: 3, wide: 0.03 },
    foot: { land: -10, flat: 0.03, rise: 0.05, off: 46, power: 1.3, toes: 0.17, tip: 14, curl: 10 },
    pelvis: { tilt: 8, turn: [8, -0.12], list: [4, 0.1], sway: 0.006 },
    start: { height: 0.875, dip: 0.03, gain: 0.012, ahead: 0.24, drift: 0.002 },
    trunk: { ...RUN.trunk, turn: [-11, -0.16], look: 4 },
    arms: (f) => ({ flexion: -8 + 46 * wave(f, 0.24), abduction: 12, rotation: -18, elbow: 92 + 14 * wave(f, 0.24), supination: -86, hand: 0, deviation: 0, protraction: 6 * wave(f, 0.24), elevation: -2 }),
    curves: {
      knee: [[0, 24], [0.05, 32], [0.1, 35], [0.15, 30], [0.2, 20], [0.23, 17], [0.3, 38], [0.37, 78], [0.44, 112], [0.5, 126], [0.56, 126], [0.62, 116], [0.68, 102], [0.75, 82], [0.82, 56], [0.89, 28], [0.95, 17]],
      thigh: [[0, 30], [0.05, 23], [0.1, 10], [0.15, -5], [0.2, -18], [0.23, -23], [0.28, -25], [0.34, -19], [0.4, -6], [0.46, 12], [0.52, 32], [0.58, 50], [0.64, 63], [0.7, 69], [0.76, 67], [0.83, 57], [0.9, 43], [0.95, 35]],
      ankle: [[0, -4], [0.05, 9], [0.1, 13], [0.15, 4], [0.2, -9], [0.23, -17], [0.3, -17], [0.4, -8], [0.55, 0], [0.7, 6], [0.85, 4], [0.95, -2]],
    },
  }),

  // темповый бег: шаг длиннее и пружинистее, чем в лёгком, маховая голень подобрана выше
  'fast-run': (fig, log) => gait(fig, log, {
    ...RUN, speed: 14 / 3.6, period: 42 / 60, duty: 0.3, ground: ROAD.top, cycles: 3, from: 0.77, levels: FAST, gear: road(12, { length: 2 }),
    track: { x: 0.048, yaw: 4, wide: 0.034 },
    foot: { ...RUN.foot, land: 6, rise: 0.1, toes: 0.24, off: 64 },
    pelvis: { tilt: 6, turn: [7, -0.12], list: [4, 0.12], sway: 0.008 },
    start: { height: 0.862, dip: 0.04, gain: 0.014, ahead: 0.21, drift: 0.003 },
    trunk: { ...RUN.trunk, turn: [-10, -0.17] },
    arms: (f) => ({ flexion: -14 + 35 * wave(f, 0.28), abduction: 12, rotation: -18, elbow: 90 + 10 * wave(f, 0.28), supination: -86, hand: 0, deviation: 0, protraction: 5 * wave(f, 0.28), elevation: -2 }),
    curves: {
      knee: [[0, 15], [0.05, 30], [0.1, 39], [0.15, 40.5], [0.2, 33], [0.25, 22], [0.3, 16], [0.36, 32], [0.42, 62], [0.48, 90], [0.54, 107], [0.6, 111], [0.66, 105], [0.72, 91], [0.79, 66], [0.86, 38], [0.93, 18], [0.97, 13]],
      thigh: [[0, 23], [0.05, 21], [0.1, 14], [0.15, 4], [0.2, -8], [0.25, -18], [0.3, -25], [0.35, -26.5], [0.41, -20], [0.47, -7], [0.53, 10], [0.59, 26], [0.65, 39], [0.71, 47], [0.77, 49], [0.83, 45], [0.89, 37], [0.95, 28]],
      ankle: [[0, 2], [0.05, 11], [0.1, 18], [0.15, 18], [0.2, 9], [0.25, -8], [0.3, -22], [0.36, -20], [0.45, -11], [0.55, -4], [0.68, 2], [0.8, 5], [0.92, 3]],
    },
  }),

  'nordic-walking': (fig, log) => nordic(fig, log, {
    walk: { ...WALK, speed: 5.6 / 3.6, period: 62 / 60, pelvis: { ...WALK.pelvis, tilt: 6 } }, ground: ROAD.top, cycles: 3, from: 0, open: SOFT, fist: FIST,
    levels: { ...STEP, triceps: 0.9, back_deltoids: 0.6, latissimus_dorsi: 0.7, forearm: 0.4, abs: 0.3 }, gear: road(8, { width: 1 }),
  }),
};
