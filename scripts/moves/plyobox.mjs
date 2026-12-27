// Прыжки с тумбой: толчок ногой с неё, вбок через неё, на неё сериями и из положения сидя, прыжки в глубину; взрывные отжимания с подставок.
import { Body } from './lib/body.mjs';
import { curve, leap } from './lib/jumps-air.mjs';
import { LOOSE, ease, tracks } from './lib/plyo-body.mjs';
import { spin } from './lib/body.mjs';
import { V } from './lib/kit.mjs';
import { CALVES, QUADS, heels } from './lib/hops2-jump.mjs';
import { chestBell, course, crate, light, mirrored, sitting } from './lib/plyobox.mjs';
import { dropBetween, ontoPlatforms } from './lib/plyobox-push.mjs';
import { boxSkip } from './lib/plyobox-skip.mjs';
import { KNURL } from './lib/elbow.mjs';

const side = (levels, s) => Object.fromEntries(Object.entries(levels).map(([k, v]) => [`${k}@${s}`, v]));
const LEG = { ...QUADS, gluteal: 0.9, ...CALVES, hamstring: 0.5 };
/** Руки, которые помогают прыжку: перед толчком назад, в прыжке — вверх. T — от отрыва до отрыва, A — полёт, rest — когда они спокойно висят: [от, до]. */
const pump = (T, A, rest, top = 158, back = -48) => ({
  a: [[0, Math.min(104, top - 22), top > 130 ? 560 : 300], [0.17, top, 0], [A, Math.min(96, top - 30)], [A + 0.36, 20, 0], ...rest.map((t) => [t, 2, 0]), [T - 0.42, back, 0], [T - 0.15, 30]],
  out: [[0.17, 9, 0], [A + 0.36, 17, 0], ...rest.map((t) => [t, 9, 0]), [T - 0.42, 15, 0]], bend: [[0, 40], [0.17, 22, 0], [A, 36], [A + 0.36, 42, 0], ...rest.map((t) => [t, 14, 0]), [T - 0.42, 24, 0], [T - 0.12, 48]],
  inward: 0.2, twist: [[0.17, 24, 0], [A + 0.36, 8], ...rest.map((t) => [t, 0, 0]), [T - 0.42, 0, 0]],
});

/** Короткий шаг на месте на высоте floor: носок отрывается сразу и не скребёт по опоре. */
const shift = (floor, up = 0.06) => ({ heel: 24, height: curve([[0, floor, 0.16], [0.5, floor + up, 0], [1, floor, -0.14]]) });

export const moves = {
  // Правая стопа стоит на тумбе и толкает; приземление на неё же, левая возвращается на пол
  'n692': (fig, log) => {
    const T = 2.9, A = 0.47, b = new Body(fig, { grip: LOOSE }), box = crate({ top: 0.35, width: 0.6, depth: 0.5, z: 0.25 }), on = A + 0.27, up = T - 0.2, both = tracks(pump(T, A, [1.35, 2.05], 116), T);
    const body = tracks({
      pitch: [[0, 6, -40], [0.24, 3, 0], [A, 12], [A + 0.34, 27, 0], [1.35, 11, 0], [2.05, 11, 0], [T - 0.4, 29, 0]], spine: [[0, -4], [0.2, -6, 0], [A, 4], [A + 0.34, 9, 0], [1.35, 1, 0], [2.05, 1, 0], [T - 0.4, 8, 0]],
      neck: [[0, -4], [0.24, -4, 0], [A, -8], [A + 0.34, -20, 0], [1.35, -5, 0], [2.05, -5, 0], [T - 0.4, -20, 0]],
    }, T);
    return course(fig, log, {
      b, T, S: 1, from: 0.2, body, arm: { r: both, l: both }, boxes: [box], gear: [box.gear],
      plants: {
        r: [{ x: 0.1, z: 0.078, yaw: 5, floor: 0.35, on: A, off: T, heel: heels({ land: 26, off: 50, from: A, to: T }), swing: { keys: [[0.16, 1, 14, -62], [0.36, 4, 15, -56], [0.64, 9, 19, -46], [0.86, 19, 27, -32]] } }],
        l: [{ x: 0.1, z: -0.265, yaw: 6, on, off: up, heel: light({ from: on, to: up }), swing: { keys: [[0.08, -5, 16, -50], [0.22, 3, 22, -50], [0.48, 2, 24, -48], [0.72, -8, 25, -44], [0.88, -14, 21, -38]] } }],
      },
      x: curve([[0, -0.088, 0], [A, -0.088, 0], [A + 0.4, -0.05], [1.35, -0.03, 0], [2.05, -0.03, 0], [T - 0.3, -0.07]], T),
      z: curve([[0, 0.118, -0.02, 0], [A, 0.109, -0.02, 0], [A + 0.36, 0.035], [1.35, 0, 0], [2.05, 0, 0], [T - 0.4, 0.045], [T - 0.2, 0.095]], T),
      marks: [{ id: 'off', t: 0, leg: 'r', knee: 17, y: 1.42 }, { id: 'land', t: A, leg: 'r', knee: 27, y: 1.33 }, { id: 'touch', t: on + 0.01, leg: 'l', knee: 13, y: 1.02 }, { id: 'low', t: A + 0.46, leg: 'l', knee: 27, y: 0.93 }, { id: 'rest', t: 1.7, leg: 'l', knee: 9, y: 0.98 }, { id: 'dip', t: T - 0.44, leg: 'l', knee: 34, y: 0.9 }, { id: 'go', t: up, leg: 'l', knee: 12, y: 1.05 }],
      flights: [['off', 'land', A]], height: (h) => [...leap(0, A, h.off, h.land), [on, h.touch], [A + 0.46, h.low, 0], [1.35, h.rest, 0], [2.05, h.rest, 0], [T - 0.44, h.dip, 0, 5], [up, h.go]], hits: [A],
      phases: [{ id: 'up', dur: A - 0.2 }, { id: 'down', dur: 0.5 }, { id: 'touch', dur: 1.1 }, { id: 'up', dur: T - 1.87 }],
      levels: { ...side(LEG, 'r'), front_deltoids: 0.3 },
    });
  },

  // То же на скамье, но в полёте ноги меняются: стояла на скамье — встаёт на пол
  'n75': (fig, log) => {
    const H = 1.5, A = 0.46, b = new Body(fig, { grip: LOOSE }), bench = { top: 0.42, width: 1.2, depth: 0.3, z: 0.15 }, on = A + 0.27, up = H - 0.2;
    return course(fig, log, {
      b, S: 0.5, from: 0.18, circle: H, boxes: [crate(bench)], gear: [{ kind: 'bench', top: bench.top, width: bench.depth, length: bench.width, thick: 0.075, from: -0.6, alone: true, at: [0, bench.z, 90] }],
      ...mirrored(H, {
        both: pump(H, A, [], 116),
        body: {
          pitch: [[0, 6, -40], [0.22, 4, 0], [A, 13], [A + 0.36, 26, 0], [H - 0.4, 29, 0]], spine: [[0, -4], [0.2, -5, 0], [A, 4], [A + 0.36, 9, 0], [H - 0.4, 9, 0]],
          neck: [[0, -4], [0.22, -4, 0], [A, -8], [A + 0.36, -19, 0], [H - 0.4, -20, 0]],
        },
        plants: [
          { x: 0.1, z: 0.076, yaw: 4, floor: bench.top, on: A - H, off: 0, heel: heels({ land: 24, off: 50, from: A - H, to: 0 }), swing: { keys: [[0.1, 0, 14, -60], [0.3, -2, 17, -56], [0.6, -9, 28, -48], [0.85, -14, 24, -40]] } },
          { x: 0.1, z: -0.27, yaw: 6, on, off: up, heel: light({ from: on, to: up }), swing: { keys: [[0.1, -4, 27, -50], [0.3, 19, 57, -38], [0.6, 46, 68, -16], [0.84, 42, 51, -14]] } },
        ],
        x: [[0, -0.085, 0.3], [A, 0.085, 0.3], [A + 0.4, 0.05, 0], [H - 0.42, 0.05, 0]], z: [[0, 0.115, -0.02, 0], [A, 0.106, -0.02, 0], [A + 0.38, 0.03], [H - 0.42, 0.035], [H - 0.2, 0.09]],
      }),
      marks: [{ id: 'off', t: 0, leg: 'r', knee: 17, y: 1.49 }, { id: 'land', t: A, leg: 'l', knee: 34, y: 1.38 }, { id: 'touch', t: on + 0.01, leg: 'r', knee: 13, y: 1.02 }, { id: 'low', t: A + 0.46, leg: 'r', knee: 28, y: 0.93 }, { id: 'dip', t: H - 0.44, leg: 'r', knee: 32, y: 0.9 }, { id: 'go', t: up, leg: 'r', knee: 12, y: 1.05 }],
      flights: [['off', 'land', A]], height: (h) => [...leap(0, A, h.off, h.land), [on, h.touch], [A + 0.46, h.low, 0], [H - 0.44, h.dip, 0, 5], [up, h.go]], hits: [A, H + A],
      phases: [{ id: 'up', dur: A - 0.18 }, { id: 'down', dur: 0.5 }, { id: 'up', dur: H - 0.5 }, { id: 'down', dur: 0.5 }, { id: 'up', dur: H - A - 0.32 }],
      levels: { ...LEG, front_deltoids: 0.3 },
    });
  },

  // Боком к тумбе: ближняя нога толкает с её края, колено другой взлетает вверх; приземление в ту же стойку
  'n688': (fig, log) => {
    const T = 2.9, A = 0.5, b = new Body(fig, { grip: LOOSE }), box = crate({ top: 0.32, width: 0.5, depth: 0.5, x: -0.31, z: 0.07 }), on = A + 0.28, up = T - 0.2, both = tracks(pump(T, A, [1.4, 2.05], 166), T);
    const body = tracks({
      pitch: [[0, 4, -40], [0.24, 1, 0], [A, 9], [A + 0.34, 25, 0], [1.4, 6, 0], [2.05, 6, 0], [T - 0.4, 26, 0]], spine: [[0, -4], [0.2, -3, 0], [A, 4], [A + 0.34, 9, 0], [1.4, 1, 0], [2.05, 1, 0], [T - 0.4, 9, 0]],
      neck: [[0, -4], [0.24, -4, 0], [A, -7], [A + 0.34, -19, 0], [1.4, -3, 0], [2.05, -3, 0], [T - 0.4, -20, 0]], roll: [[0, 0], [A, 0], [1.4, 0, 0], [2.05, 0, 0]],
    }, T);
    return course(fig, log, {
      b, T, S: 1, from: 0.2, body, arm: { r: both, l: both }, boxes: [box], gear: [box.gear],
      plants: {
        r: [{ x: 0.12, z: 0, yaw: 4, floor: 0.32, on: A, off: T, heel: heels({ land: 26, off: 50, from: A, to: T }), swing: { keys: [[0.16, 0, 14, -62], [0.36, 2, 15, -56], [0.64, 8, 19, -46], [0.86, 18, 27, -32]] } }],
        l: [{ x: 0.125, z: -0.01, yaw: 6, on, off: up, heel: light({ from: on, to: up }), swing: { keys: [[0.2, 58, 90, -18], [0.42, 94, 98, -10], [0.68, 46, 62, -22], [0.88, 10, 25, -34]] } }],
      },
      x: curve([[0, -0.112, 0], [A, -0.112, 0], [A + 0.4, -0.055], [1.4, -0.035, 0], [2.05, -0.035, 0], [T - 0.3, -0.085]], T),
      z: curve([[0, 0.055, 0, 0], [A, 0.055, 0, 0], [A + 0.36, 0.05], [1.4, 0.045, 0], [2.05, 0.045, 0], [T - 0.4, 0.05]], T),
      marks: [{ id: 'off', t: 0, leg: 'r', knee: 17, y: 1.42 }, { id: 'land', t: A, leg: 'r', knee: 27, y: 1.33 }, { id: 'touch', t: on + 0.01, leg: 'l', knee: 13, y: 1.02 }, { id: 'low', t: A + 0.47, leg: 'l', knee: 34, y: 0.93 }, { id: 'rest', t: 1.7, leg: 'l', knee: 8, y: 0.98 }, { id: 'dip', t: T - 0.44, leg: 'l', knee: 42, y: 0.9 }, { id: 'go', t: up, leg: 'l', knee: 12, y: 1.05 }],
      flights: [['off', 'land', A]], height: (h) => [...leap(0, A, h.off, h.land), [on, h.touch], [A + 0.47, h.low, 0], [1.4, h.rest, 0], [2.05, h.rest, 0], [T - 0.44, h.dip, 0, 5], [up, h.go]], hits: [A],
      phases: [{ id: 'up', dur: A - 0.2 }, { id: 'down', dur: 0.5 }, { id: 'touch', dur: 1.1 }, { id: 'up', dur: T - 1.9 }],
      levels: { ...side(LEG, 'r'), front_deltoids: 0.3, 'abductors@r': 0.3 },
    });
  },

  // Тот же толчок, но тело перелетает через тумбу: на неё встаёт другая нога, а та, что толкала, — на пол по другую сторону
  'n804': (fig, log) => {
    const H = 1.75, A = 0.5, b = new Body(fig, { grip: LOOSE }), box = crate({ top: 0.3, width: 0.42, depth: 0.5, z: 0.07 }), on = A + 0.29, up = H - 0.2, FROM = 0.36;
    return course(fig, log, {
      b, S: 0.6, from: FROM, circle: H, boxes: [box], gear: [box.gear],
      ...mirrored(H, {
        both: pump(H, A, [1.18], 166),
        body: {
          pitch: [[0, 5, -40], [0.24, 2, 0], [A, 10], [A + 0.34, 26, 0], [1.18, 18, 0], [H - 0.4, 27, 0]], spine: [[0, -4], [0.2, -3, 0], [A, 4], [A + 0.34, 9, 0], [1.18, 6, 0], [H - 0.4, 9, 0]],
          neck: [[0, -4], [0.24, -4, 0], [A, -7], [A + 0.34, -19, 0], [1.18, -14, 0], [H - 0.4, -20, 0]], roll: [[0, 3], [0.25, 0], [A, -2], [A + 0.34, 0, 0], [H - 0.4, 0, 0]],
        },
        plants: [
          { x: -0.12, z: 0, yaw: 4, floor: 0.3, on: A - H, off: 0, heel: heels({ land: 26, off: 50, from: A - H, to: 0 }), swing: { wide: 0.05, keys: [[0.1, 0, 17, -60], [0.3, 4, 20, -54], [0.55, 6, 34, -44], [0.8, 4, 26, -38]] } },
          { x: 0.33, z: -0.01, yaw: 6, on, off: up, heel: light({ from: on, to: up }), swing: { keys: [[0.27, 60, 90, -18], [0.55, 90, 97, -10], [0.82, 48, 58, -20]] } },
        ],
        x: [[0, 0.13, -0.52, 0], [A, -0.13, -0.52, 0], [A + 0.34, -0.19, 0], [H - 0.5, -0.19, 0]], z: [[0, 0.055, 0, 0], [A, 0.055, 0, 0], [A + 0.4, 0.05], [H - 0.4, 0.05]],
      }),
      marks: [{ id: 'off', t: 0, leg: 'r', knee: 17, y: 1.4 }, { id: 'land', t: A, leg: 'l', knee: 28, y: 1.3 }, { id: 'touch', t: on + 0.01, leg: 'r', knee: 13, y: 1.02 }, { id: 'low', t: A + 0.47, leg: 'r', knee: 36, y: 0.93 }, { id: 'rest', t: 1.18, leg: 'r', knee: 24, y: 0.95 }, { id: 'dip', t: H - 0.42, leg: 'r', knee: 40, y: 0.9 }, { id: 'go', t: up, leg: 'r', knee: 12, y: 1.05 }],
      flights: [['off', 'land', A]], height: (h) => [...leap(0, A, h.off, h.land), [on, h.touch], [A + 0.45, h.low, 0], [1.18, h.rest, 0], [H - 0.42, h.dip, 0, 5], [up, h.go]], hits: [A, H + A],
      phases: [{ id: 'up', dur: A - FROM }, { id: 'down', dur: 0.45 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: H - A - 0.75 + A }, { id: 'down', dur: 0.45 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: H - A - 0.75 + FROM }],
      levels: { ...LEG, front_deltoids: 0.3, abductors: 0.3 },
    });
  },

  // Быстрые переступания через бокс: толкаются обе ноги, полёт низкий, на середине бокса стопа сменяет стопу
  'n679': (fig, log) => {
    const H = 0.9, A = 0.3, b = new Body(fig, { grip: LOOSE }), box = crate({ top: 0.22, width: 0.38, depth: 0.5, z: 0.07 }), on = H + A + 0.06, up = 2 * H - 0.13;
    return course(fig, log, {
      b, S: 0.45, from: 0.15, circle: H, boxes: [box], gear: [box.gear],
      ...mirrored(H, {
        both: { a: [[0, 30], [0.14, 44, 0], [A, 34], [0.55, -28, 0]], out: [[0.14, 13, 0], [0.55, 17, 0]], bend: [[0, 66], [0.14, 78, 0], [0.55, 42, 0]], inward: 0.25, twist: [[0.14, 6, 0], [0.55, 0, 0]] },
        body: { pitch: [[0, 17], [0.15, 14, 0], [A, 19], [0.6, 29, 0]], spine: [[0.15, 3, 0], [0.6, 8, 0]], neck: [[0.15, -10, 0], [0.6, -20, 0]], roll: [[0, -4], [A, 2], [0.6, 3, 0]] },
        plants: [
          { x: 0, z: 0, yaw: 5, floor: 0.22, on: A, off: H, heel: heels({ land: 22, off: 36, from: A, to: H, down: 0.12, up: 0.12 }), swing: { wide: 0.02, keys: [[0.4, 26, 56, -28], [0.75, 14, 30, -30]] } },
          { x: 0.34, z: -0.02, yaw: 7, on, off: up, heel: light({ from: on, to: up, land: 20, off: 42, down: 0.13, up: 0.24 }), swing: { keys: [[0.14, 24, 38, -38], [0.42, 34, 62, -24], [0.74, 44, 70, -10]] } },
        ],
        x: [[0, -0.085, 0.58, 0], [A, 0.085, 0.58, 0], [0.6, 0.135, 0]], z: [[0, 0.05, 0], [A, 0.05, 0]],
      }),
      marks: [{ id: 'off', t: 0, leg: 'l', knee: 58, y: 1.14 }, { id: 'land', t: A, leg: 'r', knee: 64, y: 1.12 }, { id: 'low', t: 0.58, leg: 'l', knee: 44, y: 0.9 }],
      flights: [['off', 'land', A]], height: (h) => [...leap(0, A, h.off, h.land), [0.58, h.low, 0, 8]], hits: [A, H + A],
      phases: [{ id: 'hold', dur: 2 * H }],
      levels: { ...QUADS, gluteal: 0.8, ...CALVES, hamstring: 0.4, abductors: 0.45, gluteus_medius: 0.8 },
    });
  },

  // Боком на низкую тумбу обеими ногами, мягкий спрыг на другую сторону — и обратно
  'n409': (fig, log) => {
    const H = 1.6, UP = 0.44, STAY = 0.4, DROP = 0.36, t2 = UP + STAY, t3 = t2 + DROP, D = 0.5, X = 0.11, b = new Body(fig, { grip: LOOSE }), box = crate({ top: 0.3, width: 0.5, depth: 0.5, z: 0.06 }), top = { x: X, z: 0, yaw: 7, floor: 0.3 };
    const jump = (keys, wide = 0) => ({ wide, keys }), soft = heels({ land: 13, off: 34, from: UP, to: t2, down: 0.12, up: 0.12 }), hard = heels({ land: 23, off: 48, from: t3, to: H, down: 0.13 });
    return course(fig, log, {
      b, from: 0.24, circle: H, boxes: [box], gear: [box.gear],
      ...mirrored(H, {
        both: {
          a: [[0, 44], [0.2, 60, 0], [UP, 46], [UP + 0.2, 12, 0], [t2 + 0.06, 34, 0], [t3 - 0.04, 16], [H - 0.25, -44, 0]], out: [[0.2, 15, 0], [UP + 0.2, 20, 0], [t2 + 0.1, 24, 0], [H - 0.25, 17, 0]],
          bend: [[0, 48], [0.2, 40, 0], [UP + 0.2, 34, 0], [t2 + 0.1, 34, 0], [H - 0.25, 24, 0]], inward: 0.2, twist: [[0.2, 14, 0], [H - 0.25, 0, 0]],
        },
        body: {
          pitch: [[0, 11, -50], [0.22, 20, 0], [UP, 30], [UP + 0.14, 37, 0], [t2, 28], [t2 + 0.15, 21, 0], [t3, 25], [t3 + 0.18, 37, 0]], spine: [[0, -3], [0.22, 12, 0], [UP + 0.14, 12, 0], [t2 + 0.1, 6, 0], [t3 + 0.18, 11, 0]],
          neck: [[0, -5], [0.22, -10, 0], [UP + 0.14, -18, 0], [t2 + 0.1, -6, 0], [t3 + 0.18, -23, 0]], roll: [[0, -4], [UP, 1], [t2, -3], [t3, 2], [t3 + 0.2, 2, 0]],
        },
        plants: [
          { ...top, on: UP, off: t2, heel: soft, swing: jump([[0.35, 32, 64, -32], [0.7, 48, 78, -14], [0.9, 32, 44, -16]]) },
          { x: X - D, z: 0, yaw: 7, on: t3, off: H, heel: hard, swing: jump([[0.28, 52, 82, -28], [0.6, 78, 104, -10], [0.86, 72, 84, -7]]) },
          { ...top, on: H + UP, off: H + t2, heel: (t) => soft(t - H), swing: jump([[0.12, 39, 56, -58], [0.3, 38, 61, -46], [0.58, 31, 46, -30], [0.82, 24, 33, -24]]) },
          { x: D + X, z: 0, yaw: 7, on: H + t3, off: 2 * H, heel: (t) => hard(t - H), swing: jump([[0.3, 38, 62, -36], [0.6, 74, 100, -12], [0.86, 72, 84, -7]]) },
        ],
        x: [[0, 0.1 - D, 0.77, 0], [UP, -0.06, 0.77, 0], [t2, 0.09, 0.8, 0], [t3, D - 0.12, 0.8, 0], [t3 + 0.19, D + 0.005, 0]], z: [[0, 0.055, 0], [UP, 0.055, 0], [t2, 0.055, 0], [t3 + 0.2, 0.055, 0]],
      }),
      marks: [{ id: 'off', t: 0, leg: 'both', knee: 17, y: 1.02 }, { id: 'land', t: UP, leg: 'both', knee: 62, y: 1.2 }, { id: 'low', t: UP + 0.13, leg: 'both', knee: 80, y: 1.08 }, { id: 'hop', t: t2, leg: 'both', knee: 52, y: 1.2 }, { id: 'floor', t: t3, leg: 'both', knee: 28, y: 0.98 }, { id: 'dip', t: t3 + 0.17, leg: 'both', knee: 72, y: 0.8 }],
      flights: [['off', 'land', UP], ['hop', 'floor', DROP]], height: (h) => [...leap(0, UP, h.off, h.land), [UP + 0.13, h.low, 0, 8], ...leap(t2, DROP, h.hop, h.floor), [t3 + 0.17, h.dip, 0, 12]], hits: [UP, t3, H + UP, H + t3],
      phases: [{ id: 'up', dur: UP - 0.24 }, { id: 'top', dur: STAY }, { id: 'down', dur: DROP + 0.17 }, { id: 'up', dur: H - t3 - 0.17 + UP }, { id: 'top', dur: STAY }, { id: 'down', dur: DROP + 0.17 }, { id: 'up', dur: H - t3 - 0.17 + 0.24 }],
      levels: { ...LEG, gluteus_medius: 0.8, front_deltoids: 0.3, abductors: 0.35 },
    });
  },

  // Серия: запрыгнул, сразу спрыгнул назад — и снова вверх без остановки
  'n99': (fig, log) => {
    const T = 47 / 30, UP = 0.44, STAY = 0.32, DROP = 0.4, t2 = UP + STAY, t3 = t2 + DROP, FRONT = 0.36, Z = 0.49, b = new Body(fig, { grip: LOOSE }), box = crate({ top: 0.35, width: 0.6, depth: 0.52, z: FRONT + 0.26 }), S = { x: 0.12, yaw: 8 };
    const arm = tracks({
      a: [[0, 72], [0.17, 104, 0], [UP, 70], [UP + 0.15, 36, 0], [t2 + 0.08, 56, 0], [t3 - 0.03, 22], [T - 0.26, -46, 0]], out: [[0.17, 12, 0], [UP + 0.15, 17, 0], [t2 + 0.1, 20, 0], [T - 0.26, 15, 0]],
      bend: [[0, 48], [0.17, 36, 0], [UP + 0.15, 44, 0], [t2 + 0.1, 36, 0], [T - 0.26, 24, 0]], inward: 0.2, twist: [[0.17, 18, 0], [t3, 6], [T - 0.26, 0, 0]],
    }, T), body = tracks({
      pitch: [[0, 11, -60], [0.24, 24, 0], [UP, 33], [UP + 0.14, 39, 0], [t2, 30], [t2 + 0.16, 24, 0], [t3, 27], [t3 + 0.17, 39, 0]], spine: [[0, -4], [0.24, 16, 0], [UP + 0.14, 14, 0], [t2 + 0.12, 9, 0], [t3 + 0.17, 12, 0]],
      neck: [[0, -5], [0.24, -8, 0], [UP + 0.14, -18, 0], [t2 + 0.12, -4, 0], [t3 + 0.17, -25, 0]],
    }, T);
    const plants = [
      { ...S, z: Z, floor: 0.35, on: UP, off: t2, heel: heels({ land: 14, off: 32, from: UP, to: t2, down: 0.12, up: 0.12 }), swing: { keys: [[0.32, 30, 66, -36], [0.62, 30, 58, -30], [0.86, 24, 36, -24]] } },
      { ...S, z: 0, on: t3, off: T, heel: heels({ land: 23, off: 48, from: t3, to: T, down: 0.13 }), swing: { keys: [[0.3, 28, 54, -38], [0.62, 70, 96, -14], [0.86, 72, 84, -7]] } },
    ];
    return course(fig, log, {
      b, T, from: 0.22, body, arm: { r: arm, l: arm }, plants, boxes: [box], gear: [box.gear],
      z: curve([[0, 0.16, 0.68, 0], [UP, 0.459, 0.68, 0], [UP + 0.13, 0.52, 0], [t2, 0.455, -0.8, 0], [t3, 0.135, -0.8, 0], [t3 + 0.17, 0.06, 0]], T),
      marks: [{ id: 'off', t: 0, leg: 'both', knee: 15, y: 1.02 }, { id: 'land', t: UP, leg: 'both', knee: 62, y: 1.26 }, { id: 'low', t: UP + 0.12, leg: 'both', knee: 78, y: 1.14 }, { id: 'hop', t: t2, leg: 'both', knee: 52, y: 1.25 }, { id: 'floor', t: t3, leg: 'both', knee: 27, y: 0.98 }, { id: 'dip', t: t3 + 0.16, leg: 'both', knee: 76, y: 0.8 }],
      flights: [['off', 'land', UP], ['hop', 'floor', DROP]], height: (h) => [...leap(0, UP, h.off, h.land), [UP + 0.12, h.low, 0, 9], ...leap(t2, DROP, h.hop, h.floor), [t3 + 0.16, h.dip, 0, 12]], hits: [UP, t3],
      phases: [{ id: 'up', dur: UP - 0.22 }, { id: 'top', dur: STAY }, { id: 'down', dur: DROP + 0.16 }, { id: 'up', dur: T - t3 - 0.16 + 0.22 }],
      levels: { ...LEG, front_deltoids: 0.3 },
    });
  },

  // С тумбы на пол и сразу на другую тумбу; на ней — разворот на месте четырьмя шагами, и то же обратно
  'n429': (fig, log) => {
    const T = 3.5, DROP = 0.32, FLOOR = 0.24, UP = 0.46, t2 = DROP + FLOOR, t3 = t2 + UP, TURN = 1.85, DONE = TURN + 1.24, GAP = 0.9, DEEP = 0.46, TOP = 0.35, Z = GAP / 2 + 0.21, F = -0.06, S = { x: 0.115, z: 0, yaw: 8 }, b = new Body(fig, { grip: LOOSE });
    const boxes = [-1, 1].map((k) => crate({ top: TOP, width: 0.56, depth: DEEP, z: k * (GAP + DEEP) / 2 })), round = curve([[TURN - 0.04, 0, 0], [DONE - 0.04, 180, 0]]), psi = (t) => (t < TURN - 0.04 ? 0 : t > DONE - 0.04 ? 180 : round(t));
    const arm = tracks({
      a: [[0, -6], [DROP * 0.6, -22], [DROP + 0.1, -46, 0], [t2, 62], [t2 + 0.17, 112, 0], [t3, 70], [t3 + 0.16, 40, 0], [1.75, -2, 0], [T - 0.55, -2, 0], [T - 0.2, 14, 0]],
      out: [[DROP, 18, 0], [t2 + 0.17, 12, 0], [t3 + 0.16, 17, 0], [1.75, 9, 0], [T - 0.55, 9, 0], [T - 0.1, 14]], bend: [[0, 16], [DROP + 0.1, 24, 0], [t2, 48], [t2 + 0.17, 36, 0], [t3 + 0.16, 44, 0], [1.75, 14, 0], [T - 0.55, 14, 0]],
      inward: 0.2, twist: [[DROP + 0.1, 0, 0], [t2 + 0.17, 18, 0], [t3 + 0.2, 10], [1.75, 0, 0], [T - 0.3, 0, 0]],
    }, T);
    const lean = tracks({
      pitch: [[0, 15], [DROP, 24], [DROP + 0.11, 33, 0], [t2, 10, -60], [t2 + 0.24, 24, 0], [t3, 33], [t3 + 0.15, 42, 0], [1.72, 2, 0], [T - 0.5, 2, 0], [T - 0.18, 17]], spine: [[0, 4], [DROP + 0.11, 10, 0], [t2, -4], [t2 + 0.24, 15, 0], [t3 + 0.15, 14, 0], [1.72, 0, 0], [T - 0.5, 0, 0]],
      neck: [[0, 4], [DROP, -8], [DROP + 0.11, -18, 0], [t2, -5], [t2 + 0.24, -8, 0], [t3 + 0.15, -20, 0], [1.72, 0, 0], [T - 0.5, 4, 0]], look: [[TURN - 0.2, 0, 0], [TURN + 0.35, 34, 0], [DONE - 0.3, 20], [DONE + 0.05, 0, 0]],
    }, T);
    const sway = curve([[TURN - 0.12, 0, 0], [TURN + 0.15, -0.035], [TURN + 0.45, 0.035], [TURN + 0.74, -0.035], [TURN + 1.04, 0.03], [DONE + 0.1, 0, 0]]), side = (t) => (t < TURN - 0.12 || t > DONE + 0.1 ? 0 : sway(t));
    // центр тяжести: вдоль — по миру, на второй тумбе — от её середины и вместе с разворотом
    const v1 = 1.22, v2 = 1.04, along = curve([[0, -Z + 0.16, v1, 0], [DROP, -Z + 0.16 + v1 * DROP, v1, 0], [t2, Z - 0.05 - v2 * UP, v2, 0], [t3, Z - 0.05, v2, 0], [t3 + 0.22, Z + 0.055, 0]]), ahead = curve([[t3 + 0.22, 0.055, 0], [T - 0.55, 0.05, 0], [T - 0.2, 0.085], [T, 0.16, v1, 0]]);
    const place = (t) => (t < t3 + 0.22 ? V(0, 0, along(t)) : V(side(t), 0, ahead(t)).applyQuaternion(spin(V(0, 1, 0), psi(t))).add(V(0, 0, Z))), mod = (t) => ((t % T) + T) % T;
    const lift = (t, on, off) => 12 * (1 - ease((t - on) / 0.2)) + 20 * ease((t - off + 0.2) / 0.2), step = shift(TOP), own = { ...S, floor: TOP, at: [0, Z] }, land = heels({ land: 13, off: 0, from: t3, to: 99, down: 0.12 }), leave = heels({ land: 0, off: 30, from: -9, to: T });
    const floor = { ...S, at: [0, F], on: DROP, off: t2, heel: heels({ land: 24, off: 48, from: DROP, to: t2, down: 0.1, up: 0.1 }), swing: { keys: [[0.3, 24, 50, -40], [0.62, 64, 90, -16], [0.86, 72, 84, -7]] } }, drop = { keys: [[0.12, 25, 51, -56], [0.27, 28, 53, -48], [0.52, 27, 42, -34], [0.78, 24, 31, -25]] };
    return course(fig, log, {
      b, T, half: true, head: (t) => psi(mod(t)), from: 0.8, body: (t) => ({ ...lean(t), turn: psi(mod(t)) }), arm: { r: arm, l: arm }, boxes, gear: boxes.map((e) => e.gear),
      plants: {
        l: [floor, { ...own, on: t3, off: TURN, heel: (t) => land(t) + 20 * ease((t - TURN + 0.2) / 0.2), swing: step }, { ...own, turn: 70, on: TURN + 0.3, off: TURN + 0.6, heel: (t) => lift(t, TURN + 0.3, TURN + 0.6), swing: step }, { ...own, turn: 180, on: TURN + 0.9, off: T, heel: (t) => lift(t, TURN + 0.9, 99) + leave(t), swing: drop }],
        r: [floor, { ...own, on: t3, off: TURN + 0.3, heel: (t) => land(t) + 20 * ease((t - TURN - 0.1) / 0.2), swing: step }, { ...own, turn: 115, on: TURN + 0.6, off: TURN + 0.9, heel: (t) => lift(t, TURN + 0.6, TURN + 0.9), swing: step }, { ...own, turn: 180, on: TURN + 1.2, off: T, heel: (t) => lift(t, TURN + 1.2, 99) + leave(t), swing: drop }],
      },
      x: (t) => place(mod(t)).x, z: (t) => place(mod(t)).z,
      marks: [{ id: 'off', t: 0, leg: 'both', knee: 34, y: 1.28 }, { id: 'floor', t: DROP, leg: 'both', knee: 24, y: 0.97 }, { id: 'low', t: DROP + 0.12, leg: 'both', knee: 64, y: 0.82 }, { id: 'jump', t: t2, leg: 'both', knee: 14, y: 1.03 }, { id: 'land', t: t3, leg: 'both', knee: 64, y: 1.22 }, { id: 'deep', t: t3 + 0.15, leg: 'both', knee: 88, y: 1.1 }, { id: 'stand', t: TURN - 0.22, leg: 'both', knee: 10, y: 1.35 }],
      flights: [['off', 'floor', DROP], ['jump', 'land', UP]],
      height: (h) => [...leap(0, DROP, h.off, h.floor), [DROP + 0.12, h.low, 0, 14], ...leap(t2, UP, h.jump, h.land), [t3 + 0.15, h.deep, 0, 7], [1.65, h.stand, 0], [T - 0.45, h.stand, 0]], hits: [DROP, t3],
      phases: [0, 1].flatMap(() => [{ id: 'up', dur: t3 - 0.8 }, { id: 'land', dur: 0.75 }, { id: 'turn', dur: T - t3 - 1.15 }, { id: 'drop', dur: 0.4 + DROP + 0.12 }, { id: 'up', dur: 0.8 - DROP - 0.12 }]),
      levels: { ...LEG, front_deltoids: 0.3 },
    });
  },

  // Прыжок в глубину: с низкой тумбы на пол и сразу на высокую; потом шагом назад на пол, разворот, шагом на низкую и снова разворот
  'n207': (fig, log) => {
    const T = 7, DROP = 0.3, FLOOR = 0.24, UP = 0.48, t2 = DROP + FLOOR, t3 = t2 + UP, LOW = 0.3, HIGH = 0.55, GAP = 0.375, F = -0.04, ZH = GAP + 0.21, ZL = -GAP - 0.145, S = { x: 0.1, z: 0, yaw: 6 }, b = new Body(fig, { grip: LOOSE });
    const R0 = 2.05, R1 = 2.87, L0 = 2.99, L1 = 3.5, R2 = 3.86, L2 = 4.22, R3 = 4.8, L3 = 5.44, R4 = 5.76, L4 = 6.05, R5 = 6.35, SWAP = 0.02; // правая с тумбы — на пол, левая рядом уже с поворотом, разворот; правая на низкую тумбу, левая рядом, разворот
    const boxes = [crate({ top: LOW, width: 0.56, depth: 0.46, z: -GAP - 0.23 }), crate({ top: HIGH, width: 0.56, depth: 0.5, z: GAP + 0.25 })];
    const psi = curve([[R1 + 0.2, 0, 0], [L1, 34], [R2 + 0.06, 86], [L2, 146], [L2 + 0.32, 180, 0], [R3 + 0.18, 180, 0], [L3, 217], [R4, 292], [L4, 339], [R5 + 0.1, 360, 0]]);
    const arm = tracks({
      a: [[0, -8], [DROP * 0.55, -30], [DROP + 0.03, -46, 0], [t2, 52], [t2 + 0.2, 118, 0], [t3, 74], [t3 + 0.17, 42, 0], [1.8, -2, 0], [2.0, -2, 0], [2.7, 16, 0], [3.7, 2, 0], [4.2, 2, 0], [R3 + 0.1, 14, 0], [5.6, -2, 0], [T - 0.45, -2, 0], [T - 0.18, 12, 0]],
      out: [[DROP, 18, 0], [t2 + 0.17, 11, 0], [t3 + 0.17, 17, 0], [1.8, 9, 0], [2.0, 9, 0], [2.7, 22, 0], [3.7, 13, 0], [R3, 16, 0], [5.7, 10, 0], [T - 0.1, 14]], bend: [[0, 16], [DROP + 0.03, 24, 0], [t2, 46], [t2 + 0.2, 32, 0], [t3 + 0.17, 44, 0], [1.8, 14, 0], [2.0, 14, 0], [2.7, 32, 0], [3.7, 18, 0], [R3, 24, 0], [5.7, 14, 0], [T - 0.45, 14, 0]],
      inward: 0.2, twist: [[DROP + 0.1, 0, 0], [t2 + 0.17, 18, 0], [t3 + 0.2, 10], [1.9, 0, 0], [T - 0.3, 0, 0]],
    }, T);
    const lean = tracks({
      pitch: [[0, 14], [DROP, 24], [DROP + 0.11, 33, 0], [t2, 9, -60], [t2 + 0.25, 26, 0], [t3, 37], [t3 + 0.16, 46, 0], [1.8, 2, 0], [2.0, 2, 0], [2.4, 12], [2.82, 21, 0], [3.2, 12], [3.65, 4, 0], [L2, 5, 0], [R3 + 0.14, 19, 0], [L3 + 0.1, 4, 0], [T - 0.45, 2, 0], [T - 0.18, 15]],
      spine: [[0, 4], [DROP + 0.11, 10, 0], [t2, -4], [t2 + 0.25, 17, 0], [t3 + 0.16, 16, 0], [1.8, 0, 0], [2.0, 0, 0], [2.8, 15, 0], [3.65, 1, 0], [L2, 1, 0], [R3 + 0.1, 5, 0], [L3 + 0.1, 0, 0], [T - 0.45, 0, 0]],
      neck: [[0, 4], [DROP, -8], [DROP + 0.11, -18, 0], [t2, -5], [t2 + 0.25, -8, 0], [t3 + 0.16, -22, 0], [1.8, 0, 0], [2.0, 2, 0], [2.7, 8, 0], [3.65, 6, 0], [L2, 10, 0], [R3 + 0.1, 0, 0], [L3 + 0.1, 0, 0], [T - 0.45, 6, 0]], look: [[R1 + 0.1, 0, 0], [L1 + 0.1, 28, 0], [L2, 12], [L2 + 0.25, 0, 0], [R3 + 0.2, 0, 0], [L3 + 0.1, 28, 0], [L4 + 0.2, 0, 0]],
    }, T);
    const v1 = 1, v2 = 0.78;
    const z = curve([[0, ZL + 0.16, v1, 0], [DROP, ZL + 0.16 + v1 * DROP, v1, 0], [t2, ZH - 0.05 - v2 * UP, v2, 0], [t3, ZH - 0.05, v2, 0], [t3 + 0.22, ZH + 0.055, 0], [1.8, ZH + 0.045, 0], [2.05, ZH + 0.045, 0], [R1, 0.36, -0.6], [L0 + 0.12, 0.22], [3.38, 0.09], [3.7, 0.045, 0], [L2, 0], [L2 + 0.25, -0.035], [R3, -0.15], [R3 + 0.12, -0.215], [R3 + 0.45, -0.42], [L3 + 0.1, -0.495, 0], [T - 0.45, ZL + 0.05, 0], [T - 0.18, ZL + 0.09]], T);
    const x = curve([[t3 + 0.2, 0, 0], [1.75, 0, 0], [2.12, 0.085, 0], [2.6, 0.075], [L0, -0.045], [3.25, -0.085, 0], [L1, 0], [L1 + 0.2, 0.05, 0], [R2 + 0.08, 0.03], [L2 + 0.02, -0.055], [L2 + 0.22, -0.085, 0], [R3 - 0.02, -0.04], [R3 + 0.16, 0.07], [R3 + 0.36, 0.09, 0], [L3, 0.035], [L3 + 0.16, -0.02], [R4 + 0.14, -0.05, 0], [L4 + 0.02, 0.01], [L4 + 0.16, 0.055, 0], [R5 + 0.16, 0, 0]], T);
    const lift = (t, on, off) => 12 * (1 - ease((t - on) / 0.2)) + 20 * ease((t - off + 0.2) / 0.2), touch = (t, on) => 26 * (1 - ease((t - on) / 0.32)), rise = (t, off, a, len) => a * ease((t - off + len) / len), up = (p) => ({ ...S, floor: HIGH, at: [0, ZH], ...p }), low = (p) => ({ ...S, floor: LOW, at: [0, ZL], swing: shift(LOW), ...p }), flat = (p) => ({ ...S, at: [0, 0.03], swing: shift(0), ...p });
    const land = heels({ land: 12, off: 0, from: t3, to: 99, down: 0.12 }), leave = heels({ land: 0, off: 30, from: -9, to: T });
    const floor = { ...S, at: [0, F], on: DROP, off: t2, heel: heels({ land: 24, off: 50, from: DROP, to: t2, down: 0.1, up: 0.1 }), swing: { keys: [[0.28, 26, 54, -40], [0.6, 74, 104, -14], [0.86, 84, 98, -6]] } }, drop = { keys: [[0.12, 25, 51, -56], [0.27, 28, 53, -48], [0.52, 27, 42, -34], [0.78, 24, 31, -25]] };
    // вниз: стопа уходит назад за край и опускается на носок; на низкую тумбу — с запасом над её краем
    const back = { keys: [[0.06, 23, 46, -33], [0.14, 27, 58, -36], [0.29, 29, 73, -43], [0.45, 18, 73, -44], [0.62, 3, 50, -40], [0.79, -2, 28, -33], [0.92, -2, 20, -28]] }, pull = { heel: -6, along: (k) => ease(k / 0.8), height: curve([[0, HIGH, 0.2], [0.22, HIGH + 0.03, 0], [0.5, HIGH - 0.035], [1, 0, -0.25]]) }, climb = { heel: 26, along: (k) => ease((k - 0.06) / 0.94), height: curve([[0, 0, 0.4], [0.42, LOW + 0.01], [0.66, LOW + 0.045, 0], [1, LOW, -0.15]]) };
    return course(fig, log, {
      b, T, from: 0.79, body: (t) => ({ ...lean(t), turn: psi(((t % T) + T) % T) }), head: psi, arm: { r: arm, l: arm }, boxes, gear: boxes.map((e) => e.gear), x, z,
      plants: {
        r: [floor, up({ on: t3, off: R0, heel: (t) => land(t) + rise(t, R0, 24, 0.22), swing: back }), flat({ at: [0, 0.05], on: R1, off: L1 + SWAP, heel: (t) => touch(t, R1) + rise(t, L1 + SWAP, 20, 0.2) }), flat({ x: 0.125, turn: 115, on: R2, off: L2 + SWAP, heel: (t) => 12 * (1 - ease((t - R2) / 0.2)) + rise(t, L2 + SWAP, 34, 0.24), swing: climb }),
          low({ turn: 180, at: [0, -GAP - 0.1], on: R3, off: L3 + SWAP, heel: (t) => lift(t, R3, L3 + SWAP) }), low({ x: 0.125, turn: 310, on: R4, off: L4 + SWAP, heel: (t) => lift(t, R4, L4 + SWAP) }), low({ turn: 360, on: R5, off: T, heel: (t) => lift(t, R5, 99) + leave(t), swing: drop })],
        l: [floor, up({ on: t3, off: L0, heel: (t) => land(t) + rise(t, L0, 16, 0.2), swing: pull }), flat({ x: 0.115, turn: 60, on: L1, off: R2 + SWAP, heel: (t) => 22 * (1 - ease((t - L1) / 0.22)) + rise(t, R2 + SWAP, 20, 0.2) }), flat({ turn: 180, on: L2, off: R3 + 0.12, heel: (t) => 12 * (1 - ease((t - L2) / 0.2)) + rise(t, R3 + 0.12, 44, 0.26), swing: climb }),
          low({ x: 0.125, turn: 250, on: L3, off: R4 + SWAP, heel: (t) => lift(t, L3, R4 + SWAP) }), low({ turn: 360, on: L4, off: T, heel: (t) => lift(t, L4, 99) + leave(t), swing: drop })],
      },
      marks: [{ id: 'off', t: 0, leg: 'both', knee: 32, y: 1.24 }, { id: 'floor', t: DROP, leg: 'both', knee: 24, y: 0.97 }, { id: 'low', t: DROP + 0.12, leg: 'both', knee: 64, y: 0.82 }, { id: 'jump', t: t2, leg: 'both', knee: 13, y: 1.05 }, { id: 'land', t: t3, leg: 'both', knee: 78, y: 1.32 }, { id: 'deep', t: t3 + 0.16, leg: 'both', knee: 99, y: 1.2 }, { id: 'stand', t: 1.8, leg: 'both', knee: 9, y: 1.52 },
        { id: 'one', t: 2.12, leg: 'l', knee: 16, y: 1.5 }, { id: 'bend', t: 2.45, leg: 'l', knee: 55, y: 1.38 }, { id: 'reach', t: R1, leg: 'r', knee: 19, y: 1.0 }, { id: 'soft', t: R1 + 0.17, leg: 'r', knee: 25, y: 0.94 }, { id: 'tall', t: L0 + 0.16, leg: 'r', knee: 17, y: 0.97 }, { id: 'even', t: 3.26, leg: 'r', knee: 17, y: 0.97 }, { id: 'near', t: 3.38, leg: 'r', knee: 18, y: 0.97 }, { id: 'set', t: 3.49, leg: 'r', knee: 17, y: 0.97 }, { id: 'spin', t: L1 + 0.2, leg: 'l', knee: 16, y: 0.96 }, { id: 'step', t: L2 + 0.25, leg: 'l', knee: 22, y: 0.96 }, { id: 'lead', t: R3 - 0.12, leg: 'l', knee: 22, y: 0.97 }, { id: 'climb', t: R3, leg: 'l', knee: 22, y: 0.98 }, { id: 'push', t: R3 + 0.11, leg: 'l', knee: 15, y: 1.0 }, { id: 'rise', t: R3 + 0.4, leg: 'r', knee: 44, y: 1.15 }, { id: 'round', t: R4 + 0.14, leg: 'r', knee: 13, y: 1.26 }, { id: 'last', t: R5 - 0.08, leg: 'l', knee: 12, y: 1.26 }, { id: 'top', t: T - 0.5, leg: 'both', knee: 9, y: 1.27 }],
      flights: [['off', 'floor', DROP], ['jump', 'land', UP]],
      height: (h) => [...leap(0, DROP, h.off, h.floor), [DROP + 0.12, h.low, 0, 14], ...leap(t2, UP, h.jump, h.land), [t3 + 0.16, h.deep, 0, 7], [1.8, h.stand, 0], [2.12, h.one], [2.45, h.bend], [R1, h.reach, -0.45], [R1 + 0.17, h.soft, 0], [L0 + 0.16, h.tall], [3.26, h.even], [3.38, h.near], [3.49, h.set], [L1 + 0.2, h.spin, 0], [L2 + 0.25, h.step, 0], [R3 - 0.12, h.lead], [R3, h.climb], [R3 + 0.11, h.push], [R3 + 0.4, h.rise], [L3 + 0.2, h.round, 0], [L4 + 0.08, h.round, 0], [R5 - 0.08, h.last], [T - 0.5, h.top, 0], [T - 0.44, h.top, 0]], hits: [DROP, t3],
      phases: [{ id: 'up', dur: t3 - 0.79 }, { id: 'land', dur: 0.85 }, { id: 'back', dur: T - 0.4 - t3 - 0.85 }, { id: 'drop', dur: 0.4 + DROP + 0.12 }, { id: 'up', dur: 0.79 - DROP - 0.12 }],
      levels: { ...LEG, front_deltoids: 0.3 },
    });
  },

  // Сидя на скамье с гантелью у груди: наклон вперёд, прыжок на тумбу, шагом вниз и снова сесть
  'n242': (fig, log) => {
    const T = 6, AIR = 0.46, TOP = 0.4, EDGE = 0.42, Z = EDGE + 0.15, R1 = 2.5, L1 = 3.16, SIT = 4.5, OFF = 5.62, HIPS = -0.36, kg = 12, b = new Body(fig), S = { x: 0.12, z: 0, yaw: 9 }, bench = { top: 0.42, width: 1.2, depth: 0.3, z: -0.42 }, box = crate({ top: TOP, width: 0.6, depth: 0.5, z: EDGE + 0.25 });
    const body = tracks({
      pitch: [[0, 10, -90], [0.24, 24], [AIR, 32], [AIR + 0.2, 42, 0], [1.3, 2, 0], [1.6, 2, 0], [2.0, 13], [2.4, 23, 0], [2.85, 12], [3.35, 2, 0], [3.5, 2, 0], [4.35, 40, 0], [4.95, 2, 0], [5.1, 2, 0], [OFF, 46, 0]],
      spine: [[0, -4], [0.26, 14], [AIR + 0.2, 14, 0], [1.3, 0, 0], [1.6, 0, 0], [2.4, 11, 0], [3.35, 0, 0], [3.5, 0, 0], [4.35, 7, 0], [4.95, 3, 0], [5.1, 3, 0], [OFF, 7, 0]],
      neck: [[0, -4], [0.3, -8], [AIR + 0.2, -20, 0], [1.3, 0, 0], [1.6, 0, 0], [2.4, 6, 0], [3.35, 0, 0], [3.5, 0, 0], [4.35, -14, 0], [4.95, 0, 0], [5.1, 0, 0], [OFF, -26, 0]],
    }, T);
    const seat = sitting(b, { top: bench.top, z: [bench.z - 0.15, bench.z + 0.15], hips: HIPS, foot: S }), bell = chestBell(b, { kg, body, T }, log), back = { keys: [[0.05, 25, 51, -33], [0.13, 29, 63, -37], [0.29, 28, 71, -43], [0.45, 17, 68, -44], [0.62, 3, 46, -40], [0.79, -2, 27, -33], [0.92, -2, 20, -28]] }, pull = { heel: 2, along: (k) => ease(k / 0.8), height: curve([[0, TOP, 0.2], [0.22, TOP + 0.03, 0], [0.5, TOP - 0.03], [1, 0, -0.25]]) };
    const land = heels({ land: 14, off: 0, from: AIR, to: 99, down: 0.14 }), leave = heels({ land: 0, off: 48, from: -9, to: T }), touch = (t, on) => 26 * (1 - ease((t - on) / 0.34)), jump = { keys: [[0.3, 26, 50, -40], [0.62, 68, 92, -14], [0.86, 72, 84, -7]] };
    const v = (Z - 0.17) / AIR;
    return course(fig, log, {
      b, T, S: 0.1, from: 0.25, rounds: 4, body, arms: bell.pose, load: bell.load, boxes: [box, crate(bench)], extra: () => ({ tracks: { bell: bell.track() } }),
      gear: [box.gear, { kind: 'bench', top: bench.top, width: bench.depth, length: bench.width, thick: 0.075, from: -0.6, alone: true, at: [0, bench.z, 90] }, { kind: 'dumbbell', kg, r: KNURL }],
      plants: {
        r: [{ ...S, z: Z, floor: TOP, on: AIR, off: 1.72, heel: (t) => land(t) + 24 * ease((t - 1.5) / 0.22), swing: back }, { ...S, on: R1, off: T, heel: (t) => touch(t, R1) + leave(t), swing: jump }],
        l: [{ ...S, z: Z, floor: TOP, on: AIR, off: 2.62, heel: (t) => land(t) + 18 * ease((t - 2.4) / 0.22), swing: pull }, { ...S, on: L1, off: T, heel: (t) => touch(t, L1) + leave(t), swing: jump }],
      },
      x: curve([[1.35, 0, 0], [1.75, 0.085, 0], [2.2, 0.075], [2.62, -0.05], [2.95, -0.085, 0], [3.4, 0, 0], [T - 0.3, 0, 0]], T),
      marks: [{ id: 'off', t: 0, leg: 'both', knee: 14, y: 1.05 }, { id: 'land', t: AIR, leg: 'both', knee: 62, y: 1.25 }, { id: 'low', t: AIR + 0.14, leg: 'both', knee: 84, y: 1.15 }, { id: 'up', t: 1.35, leg: 'both', knee: 8, y: 1.4 }, { id: 'reach', t: R1, leg: 'r', knee: 18, y: 1.0 }, { id: 'soft', t: R1 + 0.2, leg: 'r', knee: 26, y: 0.95 }, { id: 'set', t: L1, leg: 'r', knee: 14, y: 0.98 }, { id: 'stand', t: 3.5, leg: 'both', knee: 7, y: 1.02 }],
      flights: [['off', 'land', AIR]], hits: [AIR],
      path: (h, rel) => {
        // на скамье стоит таз, а не центр тяжести: туда и оттуда — с той же скоростью
        const at = (t, k) => (k === 'y' ? seat(body(t).pitch) : HIPS) + rel(t)[k], go = (t, k) => [t, at(t, k), (at(t + 0.002, k) - at(t - 0.002, k)) / 0.004], fly = leap(0, AIR, h.off, h.land), mod = (t) => ((t % T) + T) % T;
        const before = {
          y: curve([...fly, [AIR + 0.14, h.low, 0, 8], [1.3, h.up, 0], [1.6, h.up, 0], [R1, h.reach, -0.4], [R1 + 0.2, h.soft, 0], [L1, h.set], [3.38, h.stand, 0], [3.52, h.stand, 0], go(SIT, 'y')]),
          z: curve([[0, 0.17, v, 0], [AIR, Z, v, 0], [AIR + 0.22, Z + 0.07, 0], [1.3, Z + 0.05, 0], [1.6, Z + 0.05, 0], [R1, 0.29, -0.55], [2.95, 0.085], [3.35, 0.05, 0], [3.52, 0.05, 0], go(SIT, 'z')]),
        }, after = { y: curve([go(OFF, 'y'), [T, ...fly[0].slice(1)]]), z: curve([go(OFF, 'z'), [T, 0.17, v, 0]]) };
        return Object.fromEntries(['y', 'z'].map((k) => [k, (time) => { const t = mod(time); return t < SIT ? before[k](t) : t <= OFF ? at(t, k) : after[k](t); }]));
      },
      phases: [{ id: 'up', dur: AIR - 0.25 }, { id: 'top', dur: 1.14 }, { id: 'down', dur: 1.8 }, { id: 'sit', dur: 1.7 }, { id: 'up', dur: T - 5.1 + 0.25 }],
      levels: { ...LEG, front_deltoids: 0.2, biceps: 0.3 },
    });
  },

  // Упор лёжа на двух низких тумбах: оттолкнуться, обе ладони разом на пол между ними, согнутые руки тормозят; отжаться и вернуть ладони по одной
  'n220': (fig, log) => dropBetween(fig, log, { chest: 1, front_deltoids: 0.6, triceps: 0.55, abs: 0.25 }),

  // Стопы на тумбе: взрывной толчок от пола, обе ладони разом на платформы по бокам, локти смягчают; так же обратно на пол
  'n350': (fig, log) => ontoPlatforms(fig, log, { chest: 1, front_deltoids: 0.6, triceps: 0.6, abs: 0.3 }),

  // Ряд тумб: на тумбу одной ногой, с неё на пол на ту же ногу, с пола на следующую тумбу — другой; свободное колено ведёт вперёд и вверх
  'n100': (fig, log) => boxSkip(fig, log, LEG),
};
