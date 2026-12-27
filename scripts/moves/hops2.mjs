// Прыжки, приземления, равновесие, канаты и броски мяча.
import { V, round } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { barOnBack } from './lib/squat-body.mjs';
import { curve } from './lib/jumps-air.mjs';
import { LOOSE, swingArm, tracks } from './lib/plyo-body.mjs';
import { CALVES, QUADS, heels, riding, vertical } from './lib/hops2-jump.mjs';
import { runUp } from './lib/hops2-runup.mjs';

export const moves = {
  // Прыжок с быстрым подседом и махом рук: руки назад — вперёд — вверх
  'n1733': (fig, log) => {
    const T = 3.2, air = 0.5, from = 0.2, b = new Body(fig, { grip: LOOSE });
    const arm = tracks({
      a: [[0, 118, 520], [0.17, 160, 0], [air, 92], [0.84, 30, 0], [1.5, -3, 0], [2.2, -3, 0], [T - 0.36, -58, 0], [T - 0.14, 22]],
      out: [[0.17, 9, 0], [0.84, 16, 0], [1.5, 8, 0], [2.2, 8, 0], [T - 0.36, 15, 0]],
      bend: [[0, 34], [0.17, 20, 0], [air, 38], [0.84, 44, 0], [1.5, 12, 0], [2.2, 12, 0], [T - 0.36, 22, 0], [T - 0.12, 46]],
      inward: 0.2, twist: [[0.17, 24, 0], [0.84, 10], [1.5, 0, 0], [2.2, 0, 0], [T - 0.36, 0, 0]],
    }, T);
    return vertical(fig, log, {
      b, T, air, from, stance: { x: 0.125, yaw: 8 }, z: 0.07, at: { low: 0.74, rise: 1.02, near: 1.26, stand: 1.6, rest: 2.2, go: 2.42, fall: 2.68, dip: T - 0.27 }, knee: { off: 12, land: 28, low: 76, rise: 44, near: 14, stand: 5, go: 15, fall: 47, dip: 80 }, hard: [9, 11],
      body: {
        pitch: [[0, 5, -50], [0.24, 1, 0], [air, 13], [0.78, 34, 0], [1.5, 2, 0], [2.2, 2, 0], [T - 0.29, 41, 0]],
        spine: [[0, -4], [0.2, -7, 0], [air, 6], [0.78, 10, 0], [1.5, 0, 0], [2.2, 0, 0], [T - 0.29, 11, 0]],
        neck: [[0, -4], [0.24, -4, 0], [air, -6], [0.78, -22, 0], [1.5, 0, 0], [2.2, 0, 0], [T - 0.29, -26, 0]],
      },
      arms: (t) => { swingArm(b, 'r', arm(t)); b.mirror('r', ['arm']); },
      heel: heels({ land: 30, off: 48, from: air, to: T }), fly: [[0.3, 3, 9, 56], [0.62, 7, 13, 48], [0.86, 14, 21, 36]],
      phases: [{ id: 'up', dur: air - from }, { id: 'down', dur: 1.5 - air }, { id: 'touch', dur: 0.7 }, { id: 'up', dur: T - 2.2 + from }],
      levels: { ...QUADS, gluteal: 0.9, ...CALVES, hamstring: 0.45, front_deltoids: 0.3 },
    });
  },

  // То же с лёгкой штангой на спине: подсед мельче, прыжок ниже, гриф прижат к плечам и не отходит от них
  'n856': (fig, log) => {
    const T = 3.1, air = 0.4, from = 0.17, b = new Body(fig, { slant: 18 }), half = 0.32;
    b.spine = { flexion: 0 }; b.neck = { flexion: -2 }; b.hipsAt(V(0, 0.87, 0.05)); b.pitch = 8;
    const bar = barOnBack(b, { half }, log);
    return vertical(fig, log, {
      b, T, air, from, stance: { x: 0.165, yaw: 14 }, z: 0.062, at: { low: 0.64, rise: 0.92, near: 1.16, stand: 1.5, rest: 2.05, go: 2.26, fall: 2.54, dip: T - 0.29 }, knee: { off: 12, land: 28, low: 70, rise: 42, near: 14, stand: 6, go: 14, fall: 46, dip: 78 }, hard: [8, 7], load: riding(0.4, () => bar()),
      body: {
        pitch: [[0, 8, -40], [0.18, 4, 0], [air, 11], [0.68, 27, 0], [1.4, 5, 0], [2.05, 5, 0], [T - 0.32, 32, 0]], spine: 0,
        neck: [[0, -3], [0.18, -2, 0], [0.68, -15, 0], [1.4, -2, 0], [2.05, -2, 0], [T - 0.32, -18, 0]],
      },
      heel: heels({ land: 28, off: 46, from: air, to: T }), fly: [[0.3, 4, 11, 52], [0.62, 8, 14, 44], [0.86, 14, 21, 34]],
      extra: () => { const p = bar(); return { at: { r: V(-half, p.y, p.z) }, tracks: { bar: [round(p.y), round(p.z)] } }; },
      phases: [{ id: 'up', dur: air - from }, { id: 'down', dur: 1.4 - air }, { id: 'touch', dur: 0.65 }, { id: 'up', dur: T - 2.05 + from }],
      levels: { ...QUADS, gluteal: 0.9, ...CALVES, hamstring: 0.45, lower_back: 0.35 }, gear: () => [{ kind: 'barbell', plates: [10] }],
    });
  },

  // Снэп-даун: с носков, руки вверху — маленький отрыв, тело падает в четверть приседа, руки уходят за спину; остановка
  'n1378': (fig, log) => {
    const T = 4.3, air = 0.24, from = 0.7, GO = T - 0.27, HOLD = 1.7, UP = 3.1, b = new Body(fig, { grip: LOOSE });
    const arm = tracks({
      a: [[GO, 171, 0], [0.42, -48, 0], [HOLD, -46, 0], [2.45, 62], [UP, 171, 0]], out: [[GO, 9, 0], [0.42, 15, 0], [HOLD, 15, 0], [2.45, 12], [UP, 9, 0]],
      bend: [[GO, 9, 0], [0.06, 26, 0], [0.42, 12, 0], [HOLD, 12, 0], [2.45, 26, 0], [UP, 9, 0]], inward: 0.2, twist: [[GO, 28, 0], [0.42, 0, 0], [HOLD, 0, 0], [UP, 28, 0]],
    }, T);
    return vertical(fig, log, {
      b, T, air, from, stance: { x: 0.115, yaw: 8 }, z: [[T - 0.1, 0.142, 0], [air, 0.086], [0.5, 0.056, 0], [HOLD, 0.056, 0], [2.3, 0.1], [2.62, 0.137], [UP, 0.142, 0]],
      at: { low: 0.46, settle: 0.72, stay: HOLD, half: 2.02, near: 2.3, r1: 2.5, r2: 2.7, r3: 2.9, top: UP, dip: T - 0.12 }, hard: [12, 0],
      knee: { off: 9, land: 42, low: 66, settle: 62, stay: 62, half: 37, near: 17, r1: 13, r2: 12, r3: 10, top: 8, dip: 9 },
      body: {
        pitch: [[T - 0.12, -1, 0], [0.44, 39, 0], [HOLD, 37, 0], [2.4, 6], [UP, -1, 0]], spine: [[T - 0.12, -8, 0], [0.44, 8, 0], [HOLD, 6, 0], [UP, -8, 0]],
        neck: [[T - 0.12, -4, 0], [0.44, -25, 0], [HOLD, -23, 0], [UP, -4, 0]],
      },
      arms: (t) => { swingArm(b, 'r', arm(t)); b.mirror('r', ['arm']); },
      heel: curve([[air, 10, -130], [air + 0.09, 0, 0], [2.2, 0, 0], [UP - 0.05, 42, 0], [T, 42, 0]]), lift: 0.06,
      phases: [{ id: 'touch', dur: HOLD - from }, { id: 'up', dur: UP - HOLD }, { id: 'top', dur: GO - UP }, { id: 'down', dur: T - GO + from }],
      levels: { ...QUADS, gluteal: 0.9, hamstring: 0.6, ...CALVES, lower_back: 0.35 },
    });
  },

  // Прыжок с разбега: три шага, руки назад на длинном шаге, толчок двумя ногами, мягкое приземление, шаги назад
  'n1734': (fig, log) => runUp(fig, log, { ...QUADS, gluteal: 0.9, ...CALVES, hamstring: 0.5, front_deltoids: 0.35 }),
};
