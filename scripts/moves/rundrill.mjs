// Беговые упражнения. Шаги считает lib/rundrill.mjs, спортивную ходьбу — lib/gait.mjs: человек остаётся в кадре, под ним едет земля.
import { curve } from './lib/jumps-air.mjs';
import { lerp } from './lib/kit.mjs';
import { both, ease, paced, roll, runArms, runner, twist, wave } from './lib/rundrill.mjs';

const ROAD = { kind: 'road', length: 1.8, width: 0.86, top: 0.014 }, ground = ROAD.top;
const road = (marks, more = {}) => (loop) => [{ ...ROAD, ...more, loop, marks }];
const HIP = (v) => ({ iliacus: v, psoas_major: v });
/** Махи обычного бега и бега на скорость: [доля маха, бедро, колено, стопа]; сняты с одобренных running и sprint. */
const JOG = [[0.15, -17.5, 46, -78], [0.32, 2.5, 85, -89.5], [0.5, 25.5, 97, -71], [0.67, 36.8, 69, -28], [0.81, 34, 38, -2], [0.91, 32.5, 25.5, 6]], SPRINT = [[0.15, -18, 66, -96.5], [0.32, 17, 120, -107], [0.5, 58, 118, -57], [0.67, 67, 81, -8], [0.78, 56, 46, 8], [0.88, 47.5, 26, 1]];
/** k — от бега (0) до спринта (1), land — с каким подъёмом пятки стопа встанет: к концу маха она уже повёрнута почти так же. */
const swing = (k, land = lerp(-4, 4, k)) => JOG.map((p, i) => p.map((v, j) => lerp(v, SPRINT[i][j], k) - (j === 3 ? (land - lerp(-4, 4, k)) * [0, 0, 0, 0.2, 0.6, 0.9][i] : 0)));
/** Одно касание за полцикла: contact — сколько стопа стоит, с. */
const run = (T, contact, step, foot) => both(T, [{ on: 0, off: contact, ...roll(0, contact, foot), ...step }]);

export const moves = {
  'n100856': (fig, log) => {
    const T = 76 / 60, knee = 0.93 / T;
    return runner(fig, log, {
      T, cycles: 2, speed: 1.1, ground, from: 1.03, heed: 0.7, levels: { quadriceps: 1, hamstring: 1, calves: 0.6, soleus: 0.5, gluteal: 0.6, ...HIP(0.6), tibialis_anterior: 0.35, abs: 0.3 }, gear: road(5),
      steps: both(T, [
        { on: 0, off: 0.21, ...roll(0, 0.21, { land: 18, low: 8, leave: 48, up: 0.13 }), knee: [20, null, 10], z: 0, swing: { claw: 1, give: 450, keys: [[0.42, 9, 32, -34], [0.7, 20, 17, -34], [0.88, 21, 11, -31]] } },
        { on: 0.43, off: 0.7, ...roll(0.43, 0.7, { land: 30, low: 5, leave: 46, down: 0.085, up: 0.2 }), knee: [16, null, null], z: -0.05, swing: { claw: 1, keys: [[0.18, 24, 78, -52], [0.4, 86, 104, -4], [0.62, 74, 26, 54], [0.79, 46, 13, 34], [0.9, 30, 27, 6]] } },
      ]),
      trunk: twist(T, knee, { tilt: 2, turn: 4, back: 6 }), side: (t) => -0.014 * wave(t / T, 0.32 / T), arms: runArms(T, knee - 0.5, { mid: -8, amp: 34 }),
    });
  },

  'n100857': (fig, log) => {
    const T = 1.2, knee = 0.93 / T;
    return runner(fig, log, {
      T, cycles: 2, speed: 1.1, ground, from: 0.91, levels: { hamstring: 1, calves: 0.9, soleus: 0.8, quadriceps: 0.5, gluteal: 0.4, ...HIP(0.25) }, gear: road(5),
      steps: both(T, [
        { on: 0, off: 0.2, ...roll(0, 0.2, { land: 18, low: 8, leave: 48, up: 0.13 }), knee: [20, null, 10], z: 0, swing: { claw: 1, give: 450, keys: [[0.42, 9, 32, -34], [0.7, 20, 17, -34], [0.88, 21, 11, -31]] } },
        { on: 0.41, off: 0.67, ...roll(0.41, 0.67, { land: 30, low: 5, leave: 46, down: 0.085, up: 0.2 }), knee: [16, null, null], z: -0.05, swing: { claw: 1, keys: [[0.2, -4, 84, -80], [0.46, 3, 149, -160], [0.74, 19, 88, -62], [0.86, 26, 48, -24], [0.94, 24.5, 29, -16]] } },
      ]),
      trunk: twist(T, knee, { tilt: 3, turn: 3, back: 5 }), side: (t) => -0.014 * wave(t / T, 0.31 / T), arms: runArms(T, knee - 0.5, { mid: -10, amp: 26 }),
    });
  },

  'n100807': (fig, log) => {
    const T = 32 / 60, knee = 0.41 / T;
    return runner(fig, log, {
      T, cycles: 5, speed: 2.7, ground, from: 0.4, levels: { hamstring: 1, calves: 1, soleus: 0.9, gluteal: 0.6, quadriceps: 0.5, ...HIP(0.4), tibialis_anterior: 0.35 }, gear: road(12, { length: 2 }),
      steps: run(T, 0.14, { knee: [9, null, 8], swing: { keys: [[0.2, -17, 15, -50], [0.42, 6, 18, -8], [0.62, 36, 9, 34], [0.8, 32, 6, 22]] } }, { land: 18, leave: 42, up: 0.09 }),
      trunk: twist(T, knee, { tilt: 5, turn: 5, back: 8 }), side: (t) => -0.006 * wave(t / T, 0.065 / T), arms: runArms(T, knee - 0.5, { mid: -12, amp: 32 }),
    });
  },

  'n100858': (fig, log) => {
    const T = 46 / 60, knee = 0.52 / T;
    return runner(fig, log, {
      T, cycles: 3, speed: 1.25, ground, from: 0.52, heed: 0.4, levels: { hamstring: 1, quadriceps: 0.9, abs: 0.6, ...HIP(0.6), gluteal: 0.5, calves: 0.5, soleus: 0.4, tibialis_anterior: 0.35 }, gear: road(6, { length: 2 }),
      steps: run(T, 0.28, { knee: [12, 35, 10], drop: 0.008, swing: { keys: [[0.16, -7, 28, -36], [0.36, 42, 12, 24], [0.56, 86, 6, 84], [0.71, 67, 6, 60], [0.85, 33, 8, 14]] } }, { land: 18, low: 7, leave: 44, down: 0.12, up: 0.16 }),
      trunk: twist(T, knee, { tilt: 1, turn: 6, back: 9 }), side: (t) => -0.01 * wave(t / T, 0.13 / T), arms: runArms(T, knee - 0.5, { mid: -4, amp: 40 }),
    });
  },

  'n100809': (fig, log) => {
    const T = 40 / 60, knee = 0.47 / T;
    return runner(fig, log, {
      T, cycles: 3, speed: 2, ground, from: 31 / 60, levels: { hamstring: 1, quadriceps: 0.9, calves: 0.8, soleus: 0.8, gluteal: 0.6, ...HIP(0.5), tibialis_anterior: 0.35 }, gear: road(8, { length: 2 }),
      steps: run(T, 0.19, { knee: [13, 33, 12], swing: { keys: [[0.18, -8, 54, -58], [0.4, 48, 86, -22], [0.54, 73, 54, 24], [0.67, 67, 14, 57], [0.83, 35, 9, 16]] } }, { land: 18, low: 7, leave: 44 }),
      trunk: twist(T, knee, { tilt: 2, turn: 5, back: 8 }), side: (t) => -0.008 * wave(t / T, 0.085 / T), arms: runArms(T, knee - 0.5, { mid: -8, amp: 36 }),
    });
  },

  'n100810': (fig, log) => {
    const T = 42 / 60, knee = 0.52 / T;
    return runner(fig, log, {
      T, cycles: 3, speed: 2.1, ground, from: 0.57, levels: { hamstring: 1, quadriceps: 1, calves: 0.8, soleus: 0.8, gluteal: 0.6, ...HIP(0.6), tibialis_anterior: 0.35 }, gear: road(8, { length: 2 }),
      steps: run(T, 0.19, { knee: [14, 32, 13], swing: { keys: [[0.2, -14, 88, -88], [0.36, 18, 130, -114], [0.54, 74, 118, -40], [0.66, 91, 88, 2], [0.79, 69, 46, 20], [0.9, 36, 19, 0]] } }, { land: 18, low: 7, leave: 45 }),
      trunk: twist(T, knee, { tilt: 7, turn: 5, back: 8, look: 3 }), side: (t) => -0.008 * wave(t / T, 0.085 / T), arms: runArms(T, knee - 0.5, { mid: -10, amp: 38 }),
    });
  },

  'n100808': (fig, log) => {
    const T = 22 / 60, knee = 0.27 / T;
    return runner(fig, log, {
      T, cycles: 8, speed: 1.4, ground, from: 0.25, levels: { calves: 1, soleus: 1, quadriceps: 0.5, tibialis_anterior: 0.4, hamstring: 0.35, gluteal: 0.3 }, gear: road(8),
      steps: run(T, 0.165, { knee: [21, null, 17], drop: 0.002, swing: { keys: [[0.3, 6, 44, -42], [0.6, 27, 52, -26], [0.82, 27, 38, -22]], clear: 0.03 } }, { land: 22, low: 9, leave: 32, down: 0.09, up: 0.1 }),
      trunk: twist(T, knee, { tilt: 2, turn: 3, list: 1.5, back: 4 }), side: (t) => -0.006 * wave(t / T, 0.0825 / T), arms: runArms(T, knee - 0.5, { mid: -10, amp: 18 }),
    });
  },

  'n100854': (fig, log) => {
    const T = 34 / 60, knee = 0.41 / T;
    return runner(fig, log, {
      T, cycles: 4, speed: 2, ground, from: 0.5, levels: { calves: 1, soleus: 1, quadriceps: 0.5, hamstring: 0.4, gluteal: 0.35, tibialis_anterior: 0.3 }, gear: road(8),
      steps: run(T, 0.2, { knee: [18, null, 14], swing: { keys: [[0.24, -10, 50, -60], [0.5, 16, 66, -44], [0.72, 31, 46, -20], [0.87, 26, 28, -28]] } }, { land: 34, low: 20, leave: 48, tip: 8 }),
      trunk: twist(T, knee, { tilt: 3, turn: 4, back: 6 }), side: (t) => -0.008 * wave(t / T, 0.1 / T), arms: runArms(T, knee - 0.5, { mid: -13, amp: 22 }),
    });
  },

  'n100811': (fig, log) => {
    const T = 36 / 60, knee = 0.44 / T, look = (time) => ease(time, 0.9, 1.3) - ease(time, 2.1, 2.5); // оглядывается через правое плечо
    return runner(fig, log, {
      T, cycles: 6, speed: -1.8, ground, from: 0.5, levels: { quadriceps: 1, calves: 0.9, soleus: 0.8, hamstring: 0.6, gluteal: 0.4, tibialis_anterior: 0.4 }, gear: road(10),
      steps: run(T, 0.2, { knee: [30, 40, 30], z: -0.04, drop: 0, swing: { keys: [[0.25, 24, 58, -40], [0.5, 6, 82, -66], [0.76, -10, 60, -60]] } }, { land: 38, low: 8, leave: 30, down: 0.12, up: 0.11 }),
      trunk: twist(T, knee, { tilt: 9, turn: 4, back: 5, look: 4, spine: 4 }), side: (t) => -0.008 * wave(t / T, 0.1 / T), arms: runArms(T, knee - 0.5, { mid: -8, amp: 20, elbow: 86 }), phases: [{ id: 'hold', dur: 0.9 }, { id: 'look', dur: 1.5 }, { id: 'hold', dur: 1.2 }],
      after: (b, t, time) => { const w = look(time); b.spine.rotation -= 7 * w; b.neck.rotation -= 21 * w; b.neck.flexion -= 1 * w; },
    });
  },

  'n100806': (fig, log) => {
    const T = 70 / 60, knee = 0.6 / T;
    return runner(fig, log, {
      T, cycles: 2, speed: 3.6, ground, from: 23 / 60, levels: { gluteal: 1, quadriceps: 1, calves: 0.6, soleus: 0.6, hamstring: 0.6, ...HIP(0.5), tibialis_anterior: 0.35, abs: 0.3 }, gear: road(18, { length: 2.2 }),
      steps: run(T, 0.205, { knee: [39, [[0.4, 61], [0.64, 55], [0.85, 38]], 12], drop: 0.03, swing: { keys: [[0.12, -26, 36, -64], [0.3, -20, 74, -94], [0.42, 2, 100, -96], [0.52, 40, 104, -60], [0.62, 72, 92, -18], [0.75, 77, 78, 2], [0.87, 59, 48, 4], [0.95, 46.5, 33, -13]], claw: 1, give: 500 } }, { land: 27, low: 2, leave: 48, down: 0.08, up: 0.12 }),
      trunk: twist(T, knee, { tilt: 6, turn: 7, back: 12 }), side: (t) => -0.012 * wave(t / T, 0.1 / T), arms: runArms(T, knee - 0.5, { mid: -2, amp: 48, bend: 10 }),
    });
  },

  'n100834': (fig, log) => {
    const T = 36 / 60, up = 0.32;
    return runner(fig, log, {
      T, cycles: 5, speed: 1.6, ground, from: 0.4, levels: { 'calves@r': 1, 'soleus@r': 0.9, 'quadriceps@r': 0.9, 'gluteal@r': 0.6, 'hamstring@r': 0.4, 'iliacus@l': 0.35, 'psoas_major@l': 0.35, 'tibialis_anterior@r': 0.35 }, gear: road(5),
      steps: { r: [{ on: 0, off: 0.26, x: 0.045, ...roll(0, 0.26, { land: 27, low: 3, leave: 48, down: 0.08, up: 0.14 }), knee: [28, 52, 10], drop: 0.02, swing: { claw: 1, give: 450, keys: [[0.26, -8, 42, -60], [0.52, 14, 56, -48], [0.74, 26, 36, -29], [0.88, 27, 24.5, -25]] } }], l: [] },
      loose: { l: (t) => ({ thigh: 22 + 20 * wave(t / T, up / T), knee: 96 - 8 * wave(t / T, up / T), a: -52 + 16 * wave(t / T, up / T), x: -0.09 }) },
      trunk: (t) => ({ tilt: 7 - 3 * wave(t / T, up / T), turn: 4 * wave(t / T, up / T), list: -3, back: 0, bend: 0.8, look: 4, spine: 4 - 4 * wave(t / T, up / T) }), side: () => -0.055,
      arms: (t, s) => { const w = wave(t / T, up / T); return { flexion: -4 + 34 * w, abduction: 16, rotation: -14, elbow: 84 + 8 * w, supination: -86, hand: 0, deviation: 0, protraction: 4 * w, elevation: -1 + 2 * w }; },
    });
  },

  'n100853': (fig, log) => {
    const T = 42 / 60, contact = 0.368, flat = 0.07, up = 0.18;
    return runner(fig, log, {
      T, cycles: 4, speed: 2.1, ground, from: 0.02, heed: 0.6, levels: { gluteal: 1, hamstring: 0.9, calves: 0.6, soleus: 0.6, quadriceps: 0.5, tibialis_anterior: 0.5, obliques: 0.35, ...HIP(0.35) }, gear: road(9, { length: 2 }),
      steps: both(T, [{ on: 0, off: contact, x: 0.045, yaw: 3, z: -0.07, knee: [2, [[0.14, 4], [0.28, 3], [0.42, 3], [0.56, 4], [0.7, 13]], null],
        heel: (t) => -25 * Math.max(0, 1 - t / flat) ** 1.5 + 50 * Math.max(0, 1 - (contact - t) / up) ** 2, tip: (t) => 8 * Math.max(0, 1 - (contact - t) / 0.07) ** 2,
        swing: { wide: 0.055, clear: 0.02, claw: 1, keys: [[0.2, 2, 62, -60], [0.42, 25, 66, -32], [0.62, 36, 42, 2], [0.82, 32, 12, 24]] } }]),
      trunk: (t) => ({ tilt: 3, turn: 10 * wave(t / T, 0), list: 6 * wave(t / T, 0.18 / T), back: -13 * wave(t / T, 0), bend: 1.1, look: 2, spine: 1 }),
      side: (t) => -0.022 * wave(t / T, 0.18 / T), arms: runArms(T, 0.5, { mid: -20, amp: 34, elbow: 90, bend: 4, out: 17 }),
    });
  },

  'n100861': (fig, log) => {
    const T = 5.6, slow = 3.3, fast = 6.6, speed = curve([[0, slow, 0], [0.45, 3.7], [1.2, 5.2], [2, 6.4], [2.4, fast, 0], [3.1, 6.1], [4.1, 4.7], [5, 3.55], [T, slow, 0]]);
    const lean = curve([[0, 0.25], [0.5, 1, 0], [1.4, 0.8], [2.2, 0.4], [2.8, 0, 0], [4.9, 0, 0]], T), drive = curve([[0, 0.25], [0.6, 0.9], [1.4, 1, 0], [2.2, 0.9], [2.9, 0.12], [3.4, 0, 0], [4.9, 0, 0]], T); // наклон и сила маха: на второй половине их нет, скорость держится сама
    const M = paced(T, speed, (v) => 0.352 - (v - slow) * 0.027), at = (t) => (speed(t) - slow) / (fast - slow);
    const steps = M.on.map((on) => { const v = speed(on + 0.08), k = at(on + 0.08), off = on + 0.56 / v + 0.01, high = at(on + 0.35) * lerp(0.45, 1, drive(on + 0.35));
      return { on, off, x: lerp(0.062, 0.05, k), ...roll(on, off, { land: lerp(-4, 10, k), low: lerp(0, 4, k), leave: 48, down: 0.07, up: lerp(0.13, 0.085, k) }), knee: [25, null, 20], drop: lerp(0.015, 0, k), swing: { keys: swing(high, lerp(-4, 10, at(on + 0.6))), claw: 1, give: 400 } }; });
    return runner(fig, log, {
      T, way: M.way, ground, from: 2.02, levels: { quadriceps: 1, hamstring: 1, gluteal: 0.6, calves: 0.6, soleus: 0.6, ...HIP(0.4), tibialis_anterior: 0.35 }, gear: (loop) => road(Math.round(loop / 0.33), { length: 2.2 })(loop),
      steps: { r: steps.filter((_, i) => i % 2 === 0), l: steps.filter((_, i) => i % 2) }, phases: [{ id: 'up', dur: 0.43 }, { id: 'down', dur: 3 }, { id: 'up', dur: 2.17 }],
      trunk: (t) => { const f = wave(M.phase(t), 0.77), d = drive(t); return { tilt: 3 + 10 * lean(t), turn: (4 + 3 * d) * f, list: 2 * f, back: -(6 + 5 * d) * f, look: 2 + 3 * lean(t), spine: 1 + 3 * lean(t) }; },
      side: (t) => -0.007 * wave(M.phase(t), 0.13), arms: (t, s) => { const d = drive(t); return runArms(1, 0.27, { mid: lerp(-15, -10, d), amp: lerp(22, 46, d), elbow: lerp(96, 88, d) })(M.phase(t), s); },
    });
  },

  'n100866': (fig, log) => {
    const T = 311 / 60, V0 = 4.4, speed = curve([[0, V0, 0], [1.42, V0, 0], [1.7, 3.65], [1.95, 2.55], [2.2, 1.4], [2.4, 0.5], [2.6, 0, 0], [3.05, 0, 0], [3.3, 0.75], [3.6, 2.05], [4, 3.25], [4.4, 4.05], [4.8, V0, 0], [T, V0, 0]]);
    const N = 5000, sum = [0]; for (let i = 1; i <= N; i++) sum.push(sum[i - 1] + ((speed((T * (i - 1)) / N) + speed((T * i) / N)) / 2) * (T / N));
    const way = (t) => { const x = Math.min(N, Math.max(0, (t / T) * N)), i = Math.min(N - 1, Math.floor(x)); return lerp(sum[i], sum[i + 1], x - i); };
    // касания по очереди, правая первая: бег, три коротких тормозящих шага, остановка (правая впереди), разгон
    const jog = { heel: { land: 9, low: 0, leave: 48, down: 0.07, up: 0.11 }, knee: [26, null, 20], keys: swing(0.25, 7) };
    const plan = [[0, 0.145, jog], [0.31, 0.455, jog], [0.62, 0.765, jog], [0.93, 1.075, { ...jog, keys: [...swing(0.25).slice(0, 4), [0.81, 46, 42, 2], [0.92, 44.5, 27, 12]] }], [1.24, 1.385, { ...jog, keys: [[0.2, -8, 62, -64], [0.45, 18, 74, -46], [0.7, 40, 56, -4], [0.87, 40, 32, 14]] }],
      [1.52, 1.7, { z: 0, tall: [0.785, 0.774], heel: { land: -14, low: 0, leave: 34, down: 0.07, up: 0.11 }, keys: [[0.22, 14, 74, -50], [0.5, 33, 78, -24], [0.78, 44, 52, 8]] }],
      [1.8, 2, { z: 0.075, tall: [0.75, 0.76], heel: { land: -14, low: 0, leave: 28, down: 0.07, up: 0.11 }, keys: [[0.25, 30, 84, -36], [0.5, 41, 84, -18], [0.78, 46, 66, 4]] }],
      [2.05, 3.28, { z: -0.08, tall: [0.735], heel: { land: -10, low: 0, leave: 44, down: 0.08, up: 0.32 }, keys: [[0.25, 14, 74, -52], [0.52, 42, 88, -32], [0.78, 47, 68, -14]] }],
      [2.3, 3.67, { z: 0.17, tall: [null, 0.83], heel: { land: -8, low: 0, leave: 50, down: 0.08, up: 0.3 }, keys: [[0.2, -14, 62, -78], [0.46, 26, 98, -66], [0.72, 48, 82, -16]] }],
      [3.72, 3.93, { z: -0.2, tall: [0.822, 0.83], heel: { land: 15, low: 5, leave: 49, down: 0.09, up: 0.14 }, keys: swing(0.45, 9) }], [4, 4.19, { z: -0.145, tall: [0.822, 0.838], heel: { land: 13, low: 4, leave: 49, down: 0.08, up: 0.13 }, keys: swing(0.4, 4) }],
      [4.28, 4.46, { z: -0.1, tall: [0.83, 0.845], heel: { land: 9, low: 2, leave: 48, down: 0.08, up: 0.12 }, keys: swing(0.35) }], [4.57, 4.715, { ...jog, keys: swing(0.3, 7) }], [4.875, 5.02, jog]];
    const steps = plan.map(([on, off, { heel, keys, ...p }]) => ({ on, off, x: 0.07, ...roll(on, off, heel), drop: 0.015, ...p, swing: { keys, clear: on > 1.2 && on < 2 ? 0.05 : 0.022, claw: 1, give: 400 } }));
    const beat = curve([...plan.map(([on], i) => [on, i / 2]), [T, 7]]), live = curve([[0, 1, 0], [1.5, 1, 0], [2.2, 0.35], [2.55, 0, 0], [3.05, 0, 0], [3.45, 1.25, 0], [4.3, 1.15], [T, 1, 0]]);
    const tilt = curve([[0, 5, 0], [1.35, 5, 0], [1.72, -2, 0], [2.15, 1], [2.55, 11, 0], [2.95, 12], [3.35, 21, 0], [3.8, 16], [4.4, 8], [T, 5, 0]]), spine = curve([[0, 2, 0], [1.4, 2, 0], [2.55, 8, 0], [3.35, 8, 0], [4.4, 3], [T, 2, 0]]);
    return runner(fig, log, {
      T, way, ground, from: 109 / 60, phases: [{ id: 'brake', dur: 0.7 }, { id: 'hold', dur: 0.65 }, { id: 'go', dur: 1.45 }, { id: 'run', dur: T - 3.2 }, { id: 'brake', dur: 0.4 }], levels: { quadriceps: 1, calves: 0.9, soleus: 0.8, gluteal: 0.6, hamstring: 0.6, tibialis_anterior: 0.4, ...HIP(0.35) }, gear: (loop) => road(Math.round(loop / 0.33), { length: 2.2 })(loop),
      steps: { r: steps.filter((_, i) => i % 2 === 0), l: steps.filter((_, i) => i % 2) }, nodes: [[1.61, 0.757], [1.9, 0.745], [2.18, 0.738], [2.32, 0.738], [2.46, 0.745], [2.62, 0.76], [2.8, 0.775], [2.98, 0.781], [3.3, 0.788], [3.52, 0.802]].map(([t, y]) => ({ t, y })),
      trunk: (t) => { const f = wave(beat(t), 0.77), d = live(t); return { tilt: tilt(t), turn: 5 * d * f, list: 2 * d * f, back: -8 * d * f, look: 3, spine: spine(t) }; },
      side: (t) => -0.007 * live(t) * wave(beat(t), 0.13), arms: (t, s) => { const d = live(t); return runArms(1, 0.27, { mid: lerp(4, -12, Math.min(1, d)), amp: 32 * d, elbow: 88, out: lerp(19, 15, Math.min(1, d)) })(beat(t), s); },
    });
  },
};
