// Гири: рывки, толчки и их варианты в ножницы, трастер, мах одной рукой; передачи под ногами, выпады и мельницы.
import { ARM, BODY, EVEN, FREE, HIGH, NARROW, ONE, TWO, cleanDown, cleanUp, floor, straightOn } from './kbcleans.mjs';
import { bells, stance } from './lib/kbcleans.mjs';
import { windmill } from './lib/kbjerks-mill.mjs';
import { ODD, passes } from './lib/kbjerks-pass.mjs';
import { slideLunge } from './lib/kbjerks-slide.mjs';
import { Body, SIDES } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { V } from './lib/kit.mjs';
import { byHorns } from './lib/squats2.mjs';

// ---------- нагрузка ----------
const SNATCH = { gluteus_maximus: 1, hamstring: 1, quadriceps: 0.5, lower_back: 0.55, 'front_deltoids@r': 0.55, 'deltoid_lateral@r': 0.55, 'trapezius@r': 0.5, 'triceps@r': 0.3, 'forearm@r': 0.35, abs: 0.35 };
const SPLIT = { quadriceps: 0.9, gluteus_maximus: 1, hamstring: 0.9, lower_back: 0.5, 'front_deltoids@r': 0.6, 'deltoid_lateral@r': 0.6, 'trapezius@r': 0.5, calves: 0.5, 'triceps@r': 0.35, 'forearm@r': 0.3, abs: 0.35 };
const PAIRS = { gluteus_maximus: 1, hamstring: 1, quadriceps: 0.5, lower_back: 0.6, front_deltoids: 0.55, deltoid_lateral: 0.55, trapezius: 0.5, triceps: 0.3, forearm: 0.35, abs: 0.35 };
const JERK = { 'front_deltoids@r': 1, 'deltoid_lateral@r': 0.8, quadriceps: 0.9, 'triceps@r': 0.6, gluteus_maximus: 0.6, calves: 0.35, 'trapezius@r': 0.35, 'forearm@r': 0.3, lower_back: 0.3, abs: 0.35 };
const JERKS = { front_deltoids: 1, deltoid_lateral: 0.8, quadriceps: 0.9, triceps: 0.6, gluteus_maximus: 0.6, calves: 0.35, trapezius: 0.35, forearm: 0.3, lower_back: 0.3, abs: 0.35 };
const THRUST = { front_deltoids: 1, deltoid_lateral: 0.8, quadriceps: 1, gluteus_maximus: 0.9, triceps: 0.6, hamstring: 0.45, lower_back: 0.35, trapezius: 0.35, abs: 0.35 };
const MILL = { obliques: 1, abs: 0.8, 'front_deltoids@r': 0.5, 'deltoid_lateral@r': 0.5, 'triceps@r': 0.3, 'trapezius@r': 0.3, gluteus_maximus: 0.5, gluteus_medius: 0.4, hamstring: 0.55, lower_back: 0.35 };
const PASS = { abs: 0.9, obliques: 0.9, gluteus_maximus: 0.5, hamstring: 0.55, lower_back: 0.55, quadriceps: 0.3, forearm: 0.35, front_deltoids: 0.25 };
const LUNGE = { quadriceps: 1, gluteus_maximus: 0.95, hamstring: 0.45, gluteus_medius: 0.35, abs: 0.3, forearm: 0.3, calves: 0.3 };
const SLIDE = { 'quadriceps@r': 1, 'gluteus_maximus@r': 0.95, 'adductor_longus@l': 0.9, 'adductor_brevis@l': 0.9, 'adductor_magnus@l': 0.9, 'gracilis@l': 0.85, 'pectineus@l': 0.8, 'hamstring@r': 0.5, 'gluteus_medius@r': 0.5, abs: 0.3 };
const SWING = { gluteus_maximus: 1, hamstring: 1, quadriceps: 0.4, abs: 0.4, lower_back: 0.6, 'forearm@r': 0.5, 'front_deltoids@r': 0.3 };

// ---------- общие узлы ----------
/** Разгибание таза в момент t бросает гирю вверх: она идёт вдоль тела, локоть уходит вверх и в сторону, кисть проходит под рукоять у лица, и рука выпрямляется над головой. */
const snatchIt = (t, X = ONE, { free = true } = {}) => [
  { t, name: 'разгибание', ...BODY.tall, lean: 3, knee: 5, r: { ...ARM.belly, roll: 66, x: X.belly, y: -0.44, z: 0.2, px: -0.7, up: 2, lead: 0.9, ang: -4, speed: [null, 2.5, null] } },
  { t: t + 0.12, name: 'локоть высоко', ...BODY.tall, r: { ...ARM.belly, roll: 80, px: -1, py: 0.25, pz: -0.35, x: X.belly - 0.035, y: -0.13, z: 0.245, open: 0.5, lead: 1, ang: 14, up: 7 } },
  { t: t + 0.24, name: 'кисть проходит', ...BODY.stand, knee: 8, r: { ...ARM.turn, roll: 100, px: -0.9, py: -0.35, pz: 0, x: X.belly - 0.06, y: 0.14, z: 0.23, open: 1, lead: 1, ang: 78, up: 9 } },
  { t: t + 0.36, name: 'рука вверх', ...BODY.soft, knee: 14, r: { ...ARM.rack, roll: 64, px: -0.95, py: -0.4, pz: 0.1, x: 0.01, y: 0.43, z: 0.12, open: 0.4, wrist: -4, lead: 1, ang: 140, up: 12 }, ...(free ? { l: FREE.mid } : {}) },
  { t: t + 0.48, name: 'приём над головой', ...BODY.soft, knee: 21, lean: 3, r: { ...HIGH, lead: 0, ang: 140 } },
  { t: t + 0.82, name: 'над головой', stop: true, ...BODY.stand, nod: -2, ...(free ? { l: FREE.side } : {}) },
];
/** Сверху вниз (момент t): гиря обходит кисть и падает вдоль тела, рука выпрямляется у пояса. */
const dropIt = (t, X = ONE, { free = true } = {}) => [
  { t: t + 0.3, name: 'гиря пошла вниз', ...BODY.stand, knee: 7, lean: -3, r: { ...ARM.rack, roll: 70, px: -0.85, py: -0.6, pz: 0.1, x: 0.015, y: 0.38, z: 0.15, open: 0.4, up: 9 } },
  { t: t + 0.48, name: 'кисть назад', ...BODY.stand, lean: -3, r: { ...ARM.turn, roll: 112, px: -0.7, py: -0.7, pz: -0.2, x: X.turn, y: 0.08, z: 0.24, open: 1, up: 4 } },
  { t: t + 0.65, name: 'вдоль груди', ...BODY.stand, lean: -1, r: { ...ARM.waist, x: X.waist, y: -0.24, z: 0.24, open: 0.6 } },
  { t: t + 0.82, name: 'прямая рука', ...BODY.stand, knee: 11, lean: 9, nod: -5, r: { ...ARM.hips, x: X.back, z: 0.21, long: 0.985, tug: 0.4 }, ...(free ? { l: FREE.mid } : {}) },
];
/** Подсед и толчок ногами с гирей на груди: момент t — начало подседа. */
const dip = (t) => [
  { t, name: 'на груди', stop: true, ...BODY.stand, ...EVEN, heel: 0, r: { ...ARM.rack, roll: 108, x: ONE.rack, y: 0, z: 0.155 } },
  { t: t + 0.34, name: 'подсед', stop: true, ...BODY.stand, knee: 36, lean: 2 },
  { t: t + 0.52, name: 'толчок', ...BODY.stand, knee: 4, lean: -1, heel: 22, r: { ...ARM.rack, roll: 88, x: 0.03, y: 0.14, z: 0.14, px: -0.5, pr: 5, up: 2 } },
];
/** Обратно на грудь: рука сгибается, гиря опускается вдоль лица, приём на мягких ногах. */
const lower = (t) => [
  { t: t + 0.6, name: 'к груди', ...BODY.stand, knee: 9, r: { ...ARM.rack, roll: 82, x: 0.025, y: 0.24, z: 0.13, px: -0.6, py: -0.8, pz: 0.1, pr: 4, up: 4 } },
  { t: t + 1.1, name: 'приём на груди', ...BODY.soft, r: { ...ARM.rack, roll: 108, x: ONE.rack, y: 0, z: 0.155 } },
  { t: t + 1.42, as: 'на груди', stop: true },
];
/** Стопы на месте. */
const HOME = { rx: 0, ry: 0, rz: 0, rh: 0, rw: 0, lx: 0, ly: 0, lz: 0, lh: 0, lw: 0 };
/** Ножницы: левая стопа впереди, голень над ней отвесно, правая сзади на носке. */
const SPLITS = { lx: -0.035, lz: 0.33, ly: 0, lw: -14, rx: -0.035, rz: -0.47, ry: 0, rh: 46, rw: -16, heel: 0, over: 0.06 };
/** Из ножниц в стойку (момент t): передняя стопа шагает назад, вес переходит на неё, задняя подходит к ней. */
const gather = (t) => [
  { t, stop: true, ...SPLITS },
  { t: t + 0.22, name: 'передняя назад', knee: 24, lz: 0.17, ly: 0.05, lx: -0.02, over: 0.05 },
  { t: t + 0.42, name: 'передняя на месте', knee: 17, lz: 0, ly: 0, lx: 0, lw: 0, over: 0.1, rh: 40 },
  { t: t + 0.54, name: 'вес на передней', knee: 11, over: 0.17, rh: 44 },
  { t: t + 0.76, name: 'задняя вперёд', knee: 12, rz: -0.22, ry: 0.06, rh: 24, rx: -0.02, over: 0.1 },
  { t: t + 1, name: 'стопы вместе', ...BODY.stand, knee: 14, ...HOME, nod: -2, over: 0.01 },
  { t: t + 1.3, name: 'стойка', stop: true, ...BODY.stand, ...HOME, nod: -2, over: 0 },
];

// ---------- гиря из руки в руку: одна половина повтора, другая — её отражение ----------
/** Наклон, в котором гирю водят вокруг ног: таз отведён назад, спина ровная. */
const OVER = { hx: 0, hy: 0.645, hz: -0.205, yaw: 0, lean: 58, side: 0, turn: 0, flex: -2, nod: -26, tilt: 0, face: 0 };
/** Правая рука подала гирю между ног за левое колено, левая взяла её там, обойдя ногу снаружи: плечи повёрнуты влево. */
const BEHIND = { ...OVER, hy: 0.602, hz: -0.211, yaw: 14, lean: 75, side: 4.7, turn: 23 }, REAR = [0.242, 0.363, -0.128];
/** То же за правым коленом. */
const mirror = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, ODD.includes(k) ? -v : v]));
const at = (n, [x, y, z], e = 35) => ({ [n + 'x']: x, [n + 'y']: y, [n + 'z']: z, [n + 'e']: e });
const bell = ([px, py, pz], [ux, uz]) => ({ px, py, pz, ux, uz });
/** Что путь может поправить сам: корпус, место гири, свободная ладонь и локти. */
const EASE = { hx: 0.05, hy: 0.05, hz: 0.08, yaw: 7, lean: 7, side: 5, turn: 9, px: 0.05, py: 0.035, pz: 0.05, rx: 0.1, ry: 0.08, rz: 0.1, re: 35, lx: 0.1, ly: 0.08, lz: 0.1, le: 35 };

export const moves = {
  // Гиря между стоп: замах назад, таз бросает её вверх, кисть проходит под рукоять уже у лица
  'n500': (fig, log) => {
    const back = { ...BODY.floor, knee: 32, lean: 64, side: -1, turn: 5, nod: -40, r: { ...ARM.low, flat: 0, roll: 98, x: 0.162, z: -0.33, long: 1, tug: 1 }, l: { ...FREE.out, ux: 0.8, uy: -0.5, uz: -0.35 } };
    return bells(fig, log, {
      kg: 16, feet: stance({ x: 0.285, yaw: 28, knee: 37 }), levels: SNATCH,
      keys: [
        { t: 0, name: 'у пола', stop: true, ...BODY.floor, r: { ...ARM.low, floor: [0, 0.13] }, l: FREE.out },
        { t: 0.42, name: 'замах', ...back },
        { t: 0.62, name: 'вперёд', ...BODY.knees, knee: 30, lean: 48, r: { ...ARM.hips, roll: 62, x: ONE.knees, z: -0.02, long: 1, tug: 0.9 }, l: FREE.out },
        { t: 0.75, name: 'у бёдер', ...BODY.thighs, lean: 24, r: { ...ARM.hips, x: ONE.thighs, z: 0.13, long: 0.995, tug: 0.6 }, l: FREE.mid },
        ...snatchIt(0.86),
        { t: 2.25, stop: true },
        ...dropIt(2.25),
        { t: 3.29, name: 'между коленей', ...BODY.knees, knee: 32, lean: 52, r: { x: 0.15, z: -0.03, long: 1, roll: 76, tug: 0.7 }, l: FREE.out },
        { t: 3.53, name: 'назад между ног', ...back, lean: 62 },
        floor(4.22), floor(4.5),
      ],
      phases: [{ id: 'up', from: 0, to: 1.68 }, { id: 'top', from: 1.68, to: 2.25 }, { id: 'down', from: 2.25, to: 4.22 }, { id: 'touch', from: 4.22, to: 4.5 }], first: 1.02,
    });
  },

  // Две гири стоят за стопами: замах ещё дальше назад и вместе над голову; шары обходят кисти спереди и снаружи, а не навстречу друг другу. Вниз — через грудь
  'n215': (fig, log) => {
    const pull = (y, z, more) => ({ ...ARM.belly, x: 0.012, y, z, pz: -0.85, up: 4, ...more });
    return bells(fig, log, {
      kg: 12, hands: 'm', feet: stance({ x: 0.35, yaw: 33, knee: 47 }), levels: PAIRS,
      keys: [
        { t: 0, name: 'у пола', stop: true, ...BODY.floor, ...EVEN, r: { ...ARM.low, roll: 30, floor: [0.105, -0.17] } },
        { t: 0.42, name: 'замах', ...BODY.floor, ...EVEN, knee: 42, lean: 58, nod: -36, r: { ...ARM.low, flat: 0, roll: 94, x: 0.065, z: -0.16, long: 1, tug: 1, px: -0.5 } },
        { t: 0.62, name: 'вперёд', ...BODY.knees, ...EVEN, knee: 34, lean: 48, r: { ...ARM.hips, roll: 70, x: 0.06, z: -0.02, long: 1, tug: 0.9 } },
        { t: 0.75, name: 'у бёдер', ...BODY.thighs, ...EVEN, lean: 24, r: { ...ARM.hips, roll: 58, x: 0.04, z: 0.13, long: 0.995, tug: 0.8 } },
        { t: 0.87, name: 'разгибание', ...BODY.tall, ...EVEN, lean: 3, knee: 5, r: pull(-0.44, 0.21, { roll: 54, px: -0.35, py: 0, lead: 0.9, ang: -8, speed: [null, 2.4, null] }) },
        { t: 1, name: 'локти назад', ...BODY.tall, r: pull(-0.13, 0.25, { roll: 56, px: -0.6, py: -0.1, lead: 1, ang: 8, open: 0.5 }) },
        { t: 1.13, name: 'кисти проходят', ...BODY.stand, knee: 8, r: { ...ARM.turn, roll: 60, px: -0.75, py: -0.45, pz: -0.35, x: -0.03, y: 0.15, z: 0.235, lead: 1, ang: 76, open: 1, up: 8 } },
        { t: 1.26, name: 'руки вверх', ...BODY.soft, knee: 14, r: { ...ARM.rack, roll: 46, px: -0.95, py: -0.4, pz: 0.1, x: 0, y: 0.42, z: 0.13, lead: 1, ang: 140, open: 0.4, wrist: -4, up: 12 } },
        { t: 1.4, name: 'приём над головой', ...BODY.soft, knee: 21, lean: 3, r: { ...HIGH, lead: 0, ang: 140 } },
        { t: 1.74, name: 'над головой', stop: true, ...BODY.stand, nod: -2 }, { t: 2.3, stop: true },
        ...lower(2.3).slice(0, 2), { t: 3.7, name: 'на груди', stop: true, ...BODY.stand },
        ...cleanDown(3.7, TWO, false).map(straightOn), floor(6), floor(6.35),
      ],
      phases: [{ id: 'up', from: 0, to: 1.74 }, { id: 'top', from: 1.74, to: 2.3 }, { id: 'down', from: 2.3, to: 6 }, { id: 'touch', from: 6, to: 6.35 }], first: 1.04,
    });
  },

  // Без замаха, прямо от пола: разгибание до носков, прыжок в ножницы под гирю, потом стопы сходятся
  'n502': (fig, log) => bells(fig, log, {
    kg: 16, feet: NARROW, levels: SPLIT,
    keys: [
      { t: 0, name: 'у пола', stop: true, ...BODY.floor, ...HOME, r: { ...ARM.low, floor: [0, 0.02] }, l: FREE.out },
      { t: 0.28, name: 'у коленей', ...BODY.knees, r: { x: ONE.knees, z: -0.02, long: 0.995, roll: 56, flat: 0.4 } },
      { t: 0.43, name: 'у бёдер', ...BODY.thighs, r: { ...ARM.hips, x: ONE.thighs, z: 0.1, long: 0.995 }, l: FREE.mid },
      { t: 0.55, name: 'разгибание', ...BODY.tall, lean: 2, heel: 20, r: { ...ARM.belly, roll: 66, x: ONE.belly, y: -0.44, z: 0.2, px: -0.7, up: 4, lead: 0.9, ang: -4, speed: [null, 2.5, null] } },
      { t: 0.67, name: 'в ножницы', ...BODY.stand, knee: 14, heel: 14, lz: 0.13, ly: 0.035, lx: -0.015, lw: -6, rz: -0.2, ry: 0.03, rh: 14, rx: -0.015, rw: -7, over: 0.02, r: { ...ARM.belly, roll: 84, px: -1, py: 0.2, pz: -0.35, x: ONE.belly - 0.035, y: -0.13, z: 0.255, open: 0.5, lead: 1, ang: 14, up: 7 } },
      { t: 0.79, name: 'кисть проходит', knee: 28, lean: 1, ...SPLITS, ly: 0.012, lz: 0.29, rz: -0.42, rh: 38, r: { ...ARM.turn, roll: 104, px: -0.9, py: -0.35, pz: 0, x: ONE.belly - 0.06, y: 0.14, z: 0.24, open: 1, lead: 1, ang: 78, up: 9 } },
      { t: 0.9, name: 'рука вверх', knee: 37, ...SPLITS, r: { ...ARM.rack, roll: 64, px: -0.95, py: -0.4, pz: 0.1, x: 0.01, y: 0.43, z: 0.12, open: 0.4, wrist: -4, lead: 1, ang: 140, up: 12 } },
      { t: 1.02, name: 'приём в ножницах', knee: 44, lean: 1, nod: -3, r: { ...HIGH, lead: 0, ang: 140 }, l: { ...FREE.mid, ux: 0.6, uy: -0.8 } },
      { t: 1.2, name: 'ножницы', knee: 47, stop: true },
      ...gather(1.5).map((k, i) => (i ? k : { ...k, knee: 47 })),
      { t: 2.95, stop: true, l: FREE.side },
      ...dropIt(2.95).slice(0, 3),
      ...cleanDown(2.65).slice(2), floor(4.9), floor(5.2),
    ],
    phases: [{ id: 'up', from: 0, to: 1.2 }, { id: 'top', from: 1.2, to: 2.95 }, { id: 'down', from: 2.95, to: 4.9 }, { id: 'touch', from: 4.9, to: 5.2 }], first: 0.82, calm: [[0.56, 1.02, 0.05]],
  }),

  // Гиря-качели: рука прямая, как верёвка, гиря долетает до груди от толчка таза
  'n503': (fig, log) => {
    const L = 0.6, rope = (t, a, x, body, more = {}) => ({ t, ...body, r: { ...ARM.low, flat: 0, pz: -0.4, px: -1, py: 0, rope: 1, tug: 1, x, y: -L * Math.cos((a * Math.PI) / 180), z: L * Math.sin((a * Math.PI) / 180), roll: 16, up: -4, pr: 5, ...more } });
    const low = { flex: -2, side: -1, turn: 4, face: -2, tilt: 0, heel: 0, sway: 0, over: 0 }, high = { ...low, side: 0, turn: 0, face: 0 };
    const back = { ...low, knee: 34, lean: 63, nod: -34 }, out = { ...FREE.out, ux: 0.75, uy: -0.6, uz: -0.42 };
    return bells(fig, log, {
      kg: 16, feet: stance({ x: 0.3, yaw: 29, knee: 40 }), levels: SWING,
      keys: [
        { ...rope(0, -31, 0.17, back, { roll: 78 }), name: 'назад между ног', l: out },
        { ...rope(0.2, -12, 0.163, { ...low, knee: 31, lean: 53, nod: -27 }, { roll: 70 }) },
        { ...rope(0.35, 14, 0.152, { ...low, knee: 20, lean: 29, nod: -14 }, { roll: 54 }), l: FREE.out },
        { ...rope(0.46, 35, 0.14, { ...high, knee: 8, lean: 8, nod: -3 }, { roll: 40 }) },
        { ...rope(0.6, 58, 0.13, { ...high, knee: 4, lean: -3, nod: 0 }, { roll: 26 }), l: { ...FREE.mid, uz: 0 } },
        { ...rope(0.76, 75, 0.12, { ...high, knee: 4, lean: -4, nod: 0 }) },
        { ...rope(0.97, 84, 0.115, { ...high, knee: 4, lean: -3, nod: 0 }), name: 'гиря у груди', l: { ...FREE.mid, ux: 0.42, uy: -0.9, uz: 0.1 } },
        { ...rope(1.18, 75, 0.12, { ...high, knee: 4, lean: -2, nod: 0 }) },
        { ...rope(1.36, 54, 0.13, { ...high, knee: 5, lean: 1, nod: -1 }, { roll: 26 }), l: FREE.mid },
        { ...rope(1.51, 28, 0.142, { ...high, knee: 11, lean: 14, nod: -6 }, { roll: 40 }) },
        { ...rope(1.64, 5, 0.155, { ...low, knee: 21, lean: 36, nod: -18 }, { roll: 56 }), l: FREE.out },
        { ...rope(1.78, -15, 0.165, { ...low, knee: 30, lean: 54, nod: -28 }, { roll: 71 }) },
        { ...rope(2, -31, 0.17, back, { roll: 78 }), l: out },
      ],
      phases: [{ id: 'up', from: 0, to: 0.86 }, { id: 'top', from: 0.86, to: 1.08 }, { id: 'down', from: 1.08, to: 1.9 }, { id: 'touch', from: 1.9, to: 2 }], first: 0.97,
    });
  },

  // Гиря всё время на груди и над головой: подсед, толчок ногами, приём в полуприседе
  'n495': (fig, log) => bells(fig, log, {
    kg: 16, feet: NARROW, levels: JERK,
    keys: [
      ...dip(0).map((k, i) => (i ? k : { ...k, l: FREE.side })),
      { t: 0.76, name: 'приём над головой', ...BODY.stand, knee: 40, lean: 7, heel: 0, nod: -4, r: HIGH, l: FREE.mid },
      { t: 0.93, name: 'полуприсед', knee: 45, lean: 9, stop: true }, { t: 1.12, stop: true },
      { t: 1.7, name: 'стойка', ...BODY.stand, nod: -2, stop: true, l: FREE.side }, { t: 2.3, stop: true },
      ...lower(2.3), { t: 4.15, stop: true },
    ],
    phases: [{ id: 'up', from: 0, to: 1.7 }, { id: 'top', from: 1.7, to: 2.3 }, { id: 'down', from: 2.3, to: 3.72 }, { id: 'touch', from: 3.72, to: 4.15 }], first: 0.98,
  }),

  // То же с приёмом в ножницах
  'n501': (fig, log) => bells(fig, log, {
    kg: 16, feet: NARROW, levels: JERK,
    keys: [
      ...dip(0).map((k, i) => (i ? k : { ...k, ...HOME, l: FREE.side })),
      { t: 0.63, name: 'в ножницы', knee: 14, lean: 0, heel: 14, lz: 0.15, ly: 0.035, lx: -0.015, lw: -6, rz: -0.22, ry: 0.03, rh: 14, rx: -0.015, rw: -7, over: 0.02, r: { ...ARM.rack, roll: 62, x: 0.01, y: 0.38, z: 0.09, px: -0.8, py: -0.6, pz: 0.1, wrist: -4, pr: 3, up: 8 } },
      { t: 0.77, name: 'приём в ножницах', ...BODY.stand, knee: 38, lean: 1, ...SPLITS, nod: -3, r: HIGH, l: { ...FREE.mid, ux: 0.6, uy: -0.8 } },
      { t: 0.96, name: 'ножницы', knee: 46, stop: true },
      ...gather(1.3).map((k, i) => (i ? k : { ...k, knee: 46 })),
      { t: 2.8, stop: true, l: FREE.side },
      ...lower(2.8), { t: 4.6, stop: true },
    ],
    phases: [{ id: 'up', from: 0, to: 0.96 }, { id: 'top', from: 0.96, to: 2.8 }, { id: 'down', from: 2.8, to: 4.22 }, { id: 'touch', from: 4.22, to: 4.6 }], first: 1.12, calm: [[0.4, 0.95, 0.045]],
  }),

  // Две гири на груди, толчок, приём в ножницах
  'n213': (fig, log) => bells(fig, log, {
    kg: 12, hands: 'm', feet: NARROW, levels: JERKS,
    keys: [
      ...dip(0).map((k, i) => straightOn(i ? k : { ...k, ...HOME, ...EVEN })),
      { t: 0.63, name: 'в ножницы', knee: 14, lean: 0, heel: 14, lz: 0.15, ly: 0.035, lx: -0.015, lw: -6, rz: -0.22, ry: 0.03, rh: 14, rx: -0.015, rw: -7, over: 0.02, r: { ...ARM.rack, roll: 62, x: 0.01, y: 0.38, z: 0.09, px: -0.8, py: -0.6, pz: 0.1, wrist: -4, pr: 3, up: 8 } },
      { t: 0.77, name: 'приём в ножницах', ...BODY.stand, knee: 38, lean: 1, ...SPLITS, nod: -3, r: HIGH },
      { t: 0.96, name: 'ножницы', knee: 46, stop: true },
      ...gather(1.3).map((k, i) => (i ? k : { ...k, knee: 46 })),
      { t: 2.8, stop: true },
      ...lower(2.8), { t: 4.6, stop: true },
    ],
    phases: [{ id: 'up', from: 0, to: 0.96 }, { id: 'top', from: 0.96, to: 2.8 }, { id: 'down', from: 2.8, to: 4.22 }, { id: 'touch', from: 4.22, to: 4.6 }], first: 1.12, calm: [[0.4, 0.95, 0.045]],
  }),

  // Фронтальный присед с двумя гирями, и на вставании они сразу уходят вверх
  'n388': (fig, log) => bells(fig, log, {
    kg: 12, hands: 'm', feet: stance({ x: 0.235, yaw: 26, knee: 33 }), levels: THRUST,
    keys: [
      { t: 0, name: 'на груди', stop: true, ...BODY.stand, ...EVEN, heel: 0, r: { ...ARM.rack, roll: 108, x: TWO.rack, y: 0, z: 0.155 } }, { t: 0.2, stop: true },
      { t: 1.45, name: 'присед', stop: true, ...BODY.stand, knee: 116, lean: 17, nod: -9, r: { ...ARM.rack, roll: 108, x: TWO.rack, y: 0.005, z: 0.165 } }, { t: 1.6, stop: true },
      { t: 2.15, name: 'гири пошли вверх', ...BODY.stand, knee: 45, lean: 9, nod: -4, r: { ...ARM.rack, roll: 104, x: 0.045, y: 0.03, z: 0.155 } },
      { t: 2.4, name: 'ноги выпрямились', ...BODY.stand, knee: 9, r: { ...ARM.rack, roll: 80, x: 0.02, y: 0.25, z: 0.13, px: -0.6, py: -0.8, pz: 0.1, pr: 4, up: 4 } },
      { t: 2.85, name: 'над головой', stop: true, ...BODY.stand, nod: -2, r: HIGH }, { t: 3.35, stop: true },
      { t: 3.95, name: 'к груди', ...BODY.stand, knee: 8, r: { ...ARM.rack, roll: 82, x: 0.02, y: 0.24, z: 0.13, px: -0.6, py: -0.8, pz: 0.1, pr: 4, up: 4 } },
      { t: 4.45, as: 'на груди', stop: true }, { t: 4.7, stop: true },
    ],
    phases: [{ id: 'down', from: 0, to: 1.45 }, { id: 'touch', from: 1.45, to: 1.6 }, { id: 'up', from: 1.6, to: 2.85 }, { id: 'top', from: 2.85, to: 4.7 }], first: 2.22,
  }),

  // Мельница: свободная рука скользит вдоль ноги, пальцы касаются пола
  'n391': (fig, log) => windmill(fig, log, { kg: 16, left: 'floor', low: 0.662, plan: [['top', 0.7], ['down', 2.4], ['hold', 1], ['up', 2]], first: 3.5, levels: MILL }),

  // Внизу левая рука берёт с пола вторую гирю, поднимает её и в следующий раз ставит обратно
  'n216': (fig, log) => windmill(fig, log, { kg: 16, second: 12, left: 'bell', low: 0.81, plan: [['top', 0.5], ['down', 2.2], ['take', 1.2], ['up', 2.1], ['top', 0.6], ['down', 2.2], ['put', 0.7], ['up', 2]], first: 3.5, levels: MILL }),

  // Свободная рука за спиной: помочь себе нечем
  'n6': (fig, log) => windmill(fig, log, { kg: 16, left: 'back', low: 0.69, plan: [['top', 0.7], ['down', 2.4], ['hold', 1], ['up', 2]], first: 3.5, levels: MILL }),

  // Восьмёрка: спереди гиря проходит между ног назад, там её из-за ноги забирает другая рука и обводит ногу снаружи вперёд
  'n376': (fig, log) => {
    const T = 2.4;
    return passes(fig, log, {
      kg: 12, feet: stance({ x: 0.27, yaw: 26, knee: 34 }), T, levels: PASS, free: EASE, girdle: [16, -8], ease: 0.42,
      holds: [{ s: 'l', from: -0.14, to: T + 0.1, way: 1, side: [-1, 1] }], around: [{ s: 'l', from: -0.45, to: 0.45 }],
      keys: [
        { t: 0, ...BEHIND, ...bell(REAR, [-0.95, -0.3]), ...at('r', [0.2, 0.37, -0.12], 10), ...at('l', [0.28, 0.37, -0.13], -61) },
        { t: 0.33, hy: 0.61, yaw: 13, lean: 71, side: 4, turn: 22, ...bell([0.37, 0.375, -0.14], [-0.8, -0.6]), ...at('r', [0.04, 0.45, 0.06], -5), ...at('l', [0.37, 0.375, -0.14], -61) },
        { t: 0.62, hy: 0.625, yaw: 10, lean: 65, turn: 17, side: 2, ...bell([0.48, 0.4, -0.05], [-0.25, -1]), ...at('r', [-0.09, 0.52, 0.24], -20), ...at('l', [0.48, 0.4, -0.05], -58) },
        { t: 0.88, hy: 0.64, yaw: 6, lean: 61, turn: 10, side: 1, ...bell([0.5, 0.42, 0.1], [0.15, -1]), ...at('r', [-0.26, 0.58, 0.3], -30), ...at('l', [0.5, 0.42, 0.1], -52) },
        { t: 1.17, hy: 0.645, yaw: 1, lean: 58, turn: 2, side: 0, ...bell([0.4, 0.4, 0.25], [0.5, -0.85]), ...at('r', [-0.42, 0.58, 0.2], -45), ...at('l', [0.4, 0.4, 0.25], -50) },
        { t: 1.45, hy: 0.64, yaw: -4, lean: 60, turn: -6, side: -1, ...bell([0.2, 0.385, 0.29], [0.85, -0.5]), ...at('r', [-0.51, 0.53, 0.04], -55), ...at('l', [0.2, 0.385, 0.29], -45) },
        { t: 1.75, hy: 0.625, yaw: -9, lean: 65, turn: -14, side: -2, ...bell([0.02, 0.385, 0.18], [1, -0.15]), ...at('r', [-0.47, 0.46, -0.11], -60), ...at('l', [0.02, 0.385, 0.18], -40) },
        { t: 2.08, hy: 0.61, yaw: -13, lean: 71, turn: -21, side: -4, ...bell([-0.13, 0.375, 0.02], [1, 0]), ...at('r', [-0.35, 0.39, -0.17], -61), ...at('l', [-0.13, 0.375, 0.02], -20) },
      ],
      phases: [{ id: 'up', from: 0, to: T }, { id: 'up', from: T, to: 2 * T }], first: 1.8,
    });
  },

  // Буква W: сзади гиря обходит ногу снаружи, выходит между ног вперёд, там переходит в другую руку и так же уходит за вторую ногу; потом тем же путём назад
  'n382': (fig, log) => {
    const T = 4.6, half = [ // от правого бока до передачи спереди; дальше — то же в обратном порядке другой стороной
      { t: 0, stop: true, ...OVER, ...bell([-0.43, 0.42, 0.24], [-0.5, -0.85]), ...at('r', [-0.43, 0.42, 0.24], -50), ...at('l', [0.06, 0.56, 0.3], -30) },
      { t: 0.42, hy: 0.63, yaw: -7, lean: 64, turn: -11, side: -1, ...bell([-0.49, 0.41, 0.05], [-0.1, -1]), ...at('r', [-0.49, 0.41, 0.05], -55), ...at('l', [0.02, 0.5, 0.24], -18) },
      { t: 0.76, hy: 0.611, yaw: -13, lean: 71, turn: -21, side: -4, ...bell([-0.39, 0.375, -0.14], [0.75, -0.65]), ...at('r', [-0.39, 0.375, -0.14], -61), ...at('l', [-0.08, 0.43, 0.05], -3) },
      { t: 1.1, ...mirror(BEHIND), ...bell([-REAR[0], REAR[1], REAR[2]], [0.95, -0.3]), ...at('r', [-0.28, 0.37, -0.13], -61), ...at('l', [-0.2, 0.37, -0.12], 10) },
      { t: 1.42, hy: 0.611, yaw: -13, lean: 71, turn: -20, side: -4, ...bell([-0.12, 0.375, 0.03], [1, 0]), ...at('r', [-0.4, 0.42, -0.17], -61), ...at('l', [-0.12, 0.375, 0.03], -20) },
      { t: 1.72, hy: 0.625, yaw: -8, lean: 65, turn: -12, side: -2, ...bell([-0.02, 0.38, 0.17], [1, 0]), ...at('r', [-0.5, 0.52, 0], -55), ...at('l', [-0.02, 0.38, 0.17], -48) },
      { t: 2, hy: 0.64, yaw: -3, lean: 60, turn: -5, side: -1, ...bell([0, 0.395, 0.26], [1, 0]), ...at('r', [-0.3, 0.52, 0.28], -55), ...at('l', [0, 0.395, 0.26], -58) },
    ];
    const back = half.map(({ t, stop, ...k }) => { // путь назад: время и стороны наоборот
      const { rx, ry, rz, re, lx, ly, lz, le, ux, uz, px, ...o } = k;
      return { t: T - t, ...mirror(o), px: -px, ux, uz: -uz, rx: -lx, ry: ly, rz: lz, re: le, lx: -rx, ly: ry, lz: rz, le: re };
    }).filter((k) => k.t < T - 0.01).reverse();
    return passes(fig, log, {
      kg: 12, feet: stance({ x: 0.27, yaw: 26, knee: 34 }), T, levels: PASS, free: EASE, girdle: [16, -8], turned: true, skew: 0.42,
      holds: [{ s: 'r', from: 3.38 - T, to: 1.24, way: 1, side: [-1, -1] }, { s: 'l', from: 1.0, to: 2.42, way: 1, side: [1, 1] }, { s: 'r', from: 2.18, to: 3.6, way: -1, side: [1, 1] }],
      around: [{ s: 'r', from: 0.65, to: 1.5 }, { s: 'l', from: 3.1, to: 3.95 }],
      keys: [...half, { t: 2.3, ...OVER, ...bell([0, 0.405, 0.285], [1, 0]), ...at('r', [-0.05, 0.415, 0.29], -60), ...at('l', [0.05, 0.415, 0.29], -60) }, ...back],
      phases: [{ id: 'up', from: 0, to: T }, { id: 'down', from: T, to: 2 * T }], first: 1.12,
    });
  },

  // Правая нога стоит и сгибается, левая едет в сторону на диске и остаётся прямой
  'n1393': (fig, log) => {
    const slant = 12, b = new Body(fig, { ...gripFor(fig, 0.0165, slant, log), slant });
    b.spine = { flexion: [0, 0, 0, 0, 0] }; b.neck = { flexion: -1 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: -4 });
    b.hipsAt(V(0, 0.87, 0)); b.pitch = 0;
    const K = byHorns(b, { at: [0, 0.195], tilt: 28, pole: V(-0.1, -1, 0.15) }, log);
    return slideLunge(fig, log, {
      b, hands: K, feet: { x: 0.12, yaw: 10, out: 16 }, disc: { r: 0.1, thick: 0.01 }, levels: SLIDE,
      T: { knee: [7, 96], straight: [6, 5], lean: [1, 32], neck: [-1, -7], spine: [-0.5, -1.5], on: [0, -0.085] },
      rhythm: [{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.1 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.6 }],
    });
  },

  // Внизу выпада гиря проходит под передним бедром из одной руки в другую, рукоять — поперёк бедра
  'n438': (fig, log) => {
    const T = 3.8, side = { turn: 0, side: 0, yaw: 0, flex: -2, tilt: 0, face: 0 };
    return passes(fig, log, {
      kg: 12, feet: stance({ x: 0.1, yaw: 7, knee: 9 }), T, levels: LUNGE, free: { ...EASE, hx: 0.03, hy: 0.025, hz: 0.05, yaw: 6, px: 0.04, py: 0.025, pz: 0.05 }, turned: true, soft: 3, girdle: [14, -8], ease: 0.28, early: 2.6, still: 0.04,
      holds: [{ s: 'r', from: 1.8 - T, to: 2.02, way: 1, side: [1, 1] }], around: [{ s: 'l', from: 1.3, to: 2.6, thigh: [1, -0.3, 0], shin: [0.7, 0, -0.7] }],
      keys: [
        { t: 0, stop: true, ...side, hx: 0, hy: 0.884, hz: 0.025, lean: 0, nod: 0, over: 0, ...bell([-0.3, 0.822, 0.03], [0, -1]), ...at('r', [-0.3, 0.822, 0.03], -70), ...at('l', [0.27, 0.83, 0.05], -70) },
        { t: 0.25, hx: -0.02, hy: 0.878, hz: 0.035 },
        { t: 0.5, hx: -0.025, hy: 0.855, hz: 0.1, lean: 3, Ly: 0.075, Lz: 0.24, Rh: 6, ...bell([-0.335, 0.785, 0.1], [0, -1]), ...at('l', [0.3, 0.8, 0.18], -70) },
        { t: 0.78, hx: -0.01, hy: 0.79, hz: 0.27, lean: 7, nod: -3, over: 0.02, Ly: 0.05, Lz: 0.74, Rh: 24, ...bell([-0.35, 0.715, 0.3], [0, -1]), ...at('l', [0.33, 0.7, 0.4], -65) },
        { t: 0.97, hx: 0, hy: 0.72, hz: 0.38, lean: 12, nod: -5, over: 0.05, Ly: 0, Lz: 0.95, Rh: 36, ...bell([-0.35, 0.62, 0.46], [0, -1]), ...at('l', [0.35, 0.6, 0.52], -60) },
        { t: 1.38, hx: 0, hy: 0.55, hz: 0.49, yaw: 4, lean: 28, turn: 3, side: 2, nod: -14, over: 0.13, Rh: 55, ...bell([-0.26, 0.4, 0.7], [-0.3, -0.95]), ...at('r', [-0.26, 0.4, 0.7], -25), ...at('l', [0.36, 0.42, 0.7], -50) },
        { t: 1.64, hy: 0.502, hz: 0.51, yaw: 8, lean: 40, turn: 7, side: 4, nod: -21, over: 0.15, Rh: 58, ...bell([-0.04, 0.31, 0.76], [-0.8, -0.6]), ...at('r', [-0.04, 0.31, 0.76], 15), ...at('l', [0.31, 0.33, 0.76], -45) },
        { t: 1.91, hy: 0.493, hz: 0.515, yaw: 10, lean: 44, turn: 9, side: 5, nod: -23, over: 0.16, ...bell([0.123, 0.292, 0.776], [-1, 0]), ...at('r', [0.08, 0.292, 0.776], 42), ...at('l', [0.17, 0.292, 0.776], -40) },
        { t: 2.18, hy: 0.502, hz: 0.51, yaw: 7, lean: 40, turn: 4, side: 3, nod: -21, over: 0.15, ...bell([0.28, 0.31, 0.75], [-0.75, 0.66]), ...at('r', [-0.06, 0.33, 0.77], 20), ...at('l', [0.28, 0.31, 0.75], -45) },
        { t: 2.42, hy: 0.55, hz: 0.49, yaw: 3, lean: 28, turn: 0, side: 0, nod: -14, over: 0.13, Rh: 55, ...bell([0.35, 0.4, 0.68], [-0.2, 0.95]), ...at('r', [-0.21, 0.46, 0.72], -20), ...at('l', [0.35, 0.4, 0.68], -55) },
        { t: 2.84, hx: 0, hy: 0.71, hz: 0.36, yaw: 0, lean: 12, nod: -5, over: 0.04, Lz: 0.95, Rh: 34, ...bell([0.34, 0.61, 0.45], [0, 1]), ...at('r', [-0.29, 0.66, 0.5], -60), ...at('l', [0.34, 0.61, 0.45], -65) },
        { t: 3.04, hx: -0.01, hy: 0.785, hz: 0.24, lean: 7, nod: -3, over: 0.02, Ly: 0.05, Lz: 0.72, Rh: 21, ...bell([0.32, 0.7, 0.29], [0, 1]) },
        { t: 3.32, hx: -0.02, hy: 0.855, hz: 0.09, lean: 2, nod: 0, over: 0, Ly: 0.07, Lz: 0.22, Rh: 5, ...bell([0.31, 0.78, 0.1], [0, 1]), ...at('r', [-0.28, 0.8, 0.14], -70) },
        { t: 3.55, hx: -0.015, hy: 0.878, hz: 0.03, lean: 0, Ly: 0, Lz: 0, Rh: 0, ...bell([0.3, 0.822, 0.03], [0, 1]), ...at('r', [-0.27, 0.83, 0.05], -70) },
      ],
      phases: [{ id: 'down', from: 0, to: 1.64 }, { id: 'touch', from: 1.64, to: 2.18 }, { id: 'up', from: 2.18, to: T }, { id: 'down', from: T, to: T + 1.64 }, { id: 'touch', from: T + 1.64, to: T + 2.18 }, { id: 'up', from: T + 2.18, to: 2 * T }], first: 1.91,
    });
  },
};
