// Взятия гирь и гантелей на грудь: с пола, с виса, с замахом, две гири, поочерёдно, с жимом и толчком, дном вверх, с переворотом; рывок гантели.
import { bells, stance } from './lib/kbcleans.mjs';

// ---------- общие позы: числа — каналы из lib/kbcleans.mjs ----------
/** Рука, которая держит гирю (для правой). У пола и в висе она прямая, на груди предплечье почти отвесно, локоть у рёбер. */
const ARM = {
  low: { roll: 40, flat: 1, px: -0.8, py: 0.1, pz: -0.6, wrist: 0, slant: 8, open: 0, tug: 0, pr: 6, up: -5 },
  hips: { roll: 80, flat: 0, px: -0.6, py: 0.1, pz: -0.9, wrist: 0, slant: 8, open: 0, tug: 0.3, pr: 3, up: -3 },
  belly: { roll: 96, flat: 0, px: -0.45, py: 0.05, pz: -1, wrist: 0, slant: 9, open: 0.2, tug: 0.1, pr: 2, up: 0 },
  waist: { roll: 110, flat: 0, px: -0.35, py: 0, pz: -1, wrist: 0, slant: 11, open: 0.7, tug: 0, pr: 2, up: 0 },
  turn: { roll: 130, flat: 0, px: -0.3, py: -0.8, pz: -0.6, wrist: 0, slant: 18, open: 1, tug: 0, pr: 4, up: -1 },
  rack: { roll: 118, flat: 0, px: -0.15, py: -1, pz: -0.05, wrist: -3, slant: 27, open: 0, tug: 0, pr: 6, up: -4 },
};
/** Свободная левая рука: в наклоне отведена в сторону, стоя висит у бедра. */
const FREE = {
  out: { ux: 0.62, uy: -0.75, uz: -0.12, mx: -0.35, my: -0.1, mz: 1, bend: 24, twist: 6, pr: 0, up: 0 },
  mid: { ux: 0.5, uy: -0.85, uz: -0.16, mx: -0.3, my: 0, mz: 1, bend: 24, twist: 6, pr: 0, up: 0 },
  side: { ux: 0.3, uy: -1, uz: 0.02, mx: -0.3, my: 0, mz: 1, bend: 22, twist: 6, pr: 0, up: 0 },
};
/** Корпус: у пола, в висе, гиря у коленей и у бёдер, полное разгибание, приём на мягких ногах, стойка. */
const BODY = {
  floor: { knee: 82, lean: 68, flex: -2, side: -3, turn: 6, nod: -40, tilt: 0, face: -3, heel: 0, over: 0, sway: 0 },
  knees: { knee: 42, lean: 56, flex: -3, side: -2, turn: 5, nod: -33, face: -3 },
  thighs: { knee: 18, lean: 28, flex: -3, side: 0, turn: 2, nod: -16, face: -1 },
  tall: { knee: 3, lean: -3, flex: -3, side: 0, turn: 0, nod: 0, face: 0 },
  soft: { knee: 17, lean: 2, flex: -3, side: 0, turn: 0, nod: -2, face: 0 },
  stand: { knee: 5, lean: -2, flex: -3, side: 0, turn: 0, nod: 0, face: 0 },
};
/** Где рукоять от плечевого сустава, к середине: одна гиря идёт посередине, две — рядом. */
const ONE = { hang: 0.16, knees: 0.14, thighs: 0.12, belly: 0.09, waist: 0.065, turn: 0.045, rack: 0.05, back: 0.1 };
const TWO = { hang: 0.075, knees: 0.07, thighs: 0.06, belly: 0.055, waist: 0.05, turn: 0.045, rack: 0.05, back: 0.055 };
const CLEAN = { gluteus_maximus: 1, hamstring: 1, quadriceps: 0.5, lower_back: 0.55, 'trapezius@r': 0.5, 'front_deltoids@r': 0.5, 'biceps@r': 0.3, 'forearm@r': 0.35, abs: 0.3 };
const PAIR = { gluteus_maximus: 1, hamstring: 1, quadriceps: 0.5, lower_back: 0.6, trapezius: 0.5, front_deltoids: 0.5, biceps: 0.3, forearm: 0.35, abs: 0.3 };
const PRESS = { front_deltoids: 1, deltoid_lateral: 0.8, gluteus_maximus: 0.9, hamstring: 0.9, triceps: 0.6, quadriceps: 0.5, lower_back: 0.5, trapezius: 0.5, forearm: 0.3, abs: 0.35 };
const JERK = { 'front_deltoids@r': 1, 'deltoid_lateral@r': 0.8, gluteus_maximus: 0.9, hamstring: 0.8, 'triceps@r': 0.6, quadriceps: 0.6, lower_back: 0.5, 'trapezius@r': 0.5, 'forearm@r': 0.3, calves: 0.35, abs: 0.35 };
const NARROW = stance({ x: 0.2, yaw: 18, knee: 24 }), WIDE = stance({ x: 0.27, yaw: 24, knee: 31 });

/** Конец подъёма, момент t — таз разогнулся: гиря летит вдоль тела, кисть проходит под рукоять, приём на мягких ногах, стойка. s — какая рука. */
const catchIt = (t, X = ONE, { s = 'r', free = true } = {}) => [
  { t, name: 'разгибание', ...BODY.tall, lean: 3, knee: 5, [s]: { ...ARM.belly, x: X.belly, y: -0.45, z: 0.185, speed: [null, 1.8, null] } },
  { t: t + 0.1, name: 'у пояса', ...BODY.tall, [s]: { ...ARM.waist, x: X.waist, y: -0.29, z: 0.2 } },
  { t: t + 0.23, name: 'кисть проходит', ...BODY.stand, knee: 9, [s]: { ...ARM.turn, x: X.turn, y: -0.11, z: 0.215 } },
  { t: t + 0.43, name: 'приём', ...BODY.soft, [s]: { ...ARM.rack, x: X.rack, y: 0, z: 0.155 }, ...(free ? { l: FREE.side } : {}) },
  { t: t + 0.75, name: 'на груди', stop: true, ...BODY.stand },
];
/** Подъём от пола (момент t) до стойки с гирей на груди. */
const cleanUp = (t, X = ONE, free = true) => [
  { t: t + 0.26, name: 'у коленей', ...BODY.knees, r: { x: X.knees, z: -0.02, long: 0.995, roll: 56, flat: 0.4 } },
  { t: t + 0.4, name: 'у бёдер', ...BODY.thighs, r: { ...ARM.hips, x: X.thighs, z: 0.1, long: 0.995 }, ...(free ? { l: FREE.mid } : {}) },
  ...catchIt(t + 0.52, X, { free }),
];
/** Спокойно вниз от груди (момент t): кисть выходит из-под рукояти, рука выпрямляется у пояса, потом таз уходит назад. Дальше — узел у пола или в висе. */
const cleanDown = (t, X = ONE, free = true) => {
  const l = (v) => (free ? { l: v } : {});
  return [
    { t: t + 0.45, name: 'кисть назад', knee: 8, lean: -1, r: { ...ARM.turn, open: 0.6, x: X.turn, y: -0.13, z: 0.23 } },
    { t: t + 0.8, name: 'пояс вниз', knee: 8, lean: 0, r: { ...ARM.waist, open: 0.3, x: X.waist, y: -0.33, z: 0.2 } },
    { t: t + 1.12, name: 'прямая рука', ...BODY.stand, knee: 10, lean: 6, nod: -4, r: { ...ARM.hips, x: X.back, z: 0.185, long: 0.985 }, ...l(FREE.mid) },
    { t: t + 1.4, name: 'бёдра вниз', ...BODY.thighs, knee: 20, lean: 32, r: { x: X.thighs, z: 0.1, long: 0.995 } },
    { t: t + 1.72, name: 'мимо коленей', ...BODY.knees, r: { ...ARM.low, x: X.knees, z: -0.02, long: 0.995, roll: 56, flat: 0.4 }, ...l(FREE.out) },
  ];
};
/** Те же узлы другой стороной, на T секунд позже. */
const other = (keys, T) => keys.map((k) => { const m = { ...k, t: k.t + T, r: k.l, l: k.r }; for (const n of ['side', 'turn', 'tilt', 'face']) if (k[n] !== undefined) m[n] = -k[n]; return m; });
/** Обе руки заняты одинаково: корпус не скручен. */
const straightOn = (k) => ({ ...k, side: 0, turn: 0, face: 0 });
/** Гиря над головой на прямой руке, лежит на тыльной стороне предплечья. */
const HIGH = { ...ARM.rack, roll: 28, x: -0.01, y: 0.63, z: 0, px: -1, py: -0.1, pz: 0.15, wrist: -4, pr: 0, up: 12 };
/** Рука ждёт с гирей: стоя — перед бедром, в наклоне — между коленей. */
const HANG = { ...ARM.hips, roll: 74, x: 0.055, z: 0.19, long: 0.99, tug: 0 }, LOWBELL = { ...ARM.hips, roll: 58, x: TWO.hang, z: -0.09, long: 1, tug: 0.5 };
const floor = (t, more = {}) => ({ t, as: 'у пола', stop: true, ...more });

export const moves = {
  // С мёртвой точки: гиря каждый раз останавливается на полу между стопами
  'n375': (fig, log) => bells(fig, log, {
    kg: 16, feet: NARROW, levels: CLEAN,
    keys: [
      { t: 0, name: 'у пола', stop: true, ...BODY.floor, r: { ...ARM.low, floor: [0, 0.02] }, l: FREE.out },
      ...cleanUp(0),
      { t: 2.1, stop: true },
      ...cleanDown(2.1), floor(4.35), floor(4.75),
    ],
    phases: [{ id: 'up', from: 0, to: 1.27 }, { id: 'top', from: 1.27, to: 2.1 }, { id: 'down', from: 2.1, to: 4.35 }, { id: 'touch', from: 4.35, to: 4.75 }],
  }),

  // С виса: гиря опускается только между коленей и пола не касается, таз остаётся сзади
  'n379': (fig, log) => {
    const hang = { ...BODY.floor, knee: 34, lean: 62, side: -1, turn: 5, nod: -44, r: { ...ARM.low, flat: 0.3, roll: 50, x: ONE.hang, z: -0.2, long: 1, tug: 0.7 }, l: FREE.out };
    return bells(fig, log, {
      kg: 16, feet: NARROW, levels: CLEAN,
      keys: [
        { t: 0, name: 'вис', stop: true, ...hang },
        { t: 0.24, name: 'у бёдер', ...BODY.thighs, r: { ...ARM.hips, x: ONE.thighs, z: 0.08, long: 0.995 }, l: FREE.mid },
        ...catchIt(0.37),
        { t: 1.95, stop: true },
        ...cleanDown(1.95).slice(0, 4),
        { t: 3.85, as: 'вис', stop: true }, { t: 4.15, as: 'вис', stop: true },
      ],
      phases: [{ id: 'up', from: 0, to: 1.12 }, { id: 'top', from: 1.12, to: 1.95 }, { id: 'down', from: 1.95, to: 3.85 }, { id: 'touch', from: 3.85, to: 4.15 }],
    });
  },

  // С замахом: гиря стоит чуть впереди, уходит назад между ног, и разгибание таза бросает её вверх вдоль тела
  'n492': (fig, log) => {
    const back = { ...BODY.floor, knee: 32, lean: 64, side: -1, turn: 5, nod: -40, r: { ...ARM.low, flat: 0, roll: 48, x: ONE.hang, z: -0.37, long: 1, tug: 1 }, l: { ...FREE.out, ux: 0.8, uy: -0.5, uz: -0.35 } };
    return bells(fig, log, {
      kg: 16, feet: stance({ x: 0.235, yaw: 24, knee: 31 }), levels: CLEAN,
      keys: [
        { t: 0, name: 'у пола', stop: true, ...BODY.floor, r: { ...ARM.low, floor: [0, 0.17] }, l: FREE.out },
        { t: 0.42, name: 'замах', ...back },
        { t: 0.62, name: 'вперёд', ...BODY.knees, knee: 30, lean: 48, r: { ...ARM.hips, roll: 62, x: ONE.knees, z: -0.02, long: 1, tug: 0.9 }, l: FREE.out },
        { t: 0.75, name: 'у бёдер', ...BODY.thighs, lean: 24, r: { ...ARM.hips, x: ONE.thighs, z: 0.13, long: 0.995, tug: 0.6 }, l: FREE.mid },
        ...catchIt(0.86),
        { t: 2.45, stop: true },
        ...cleanDown(2.45).slice(0, 4),
        { t: 4.1, name: 'между коленей', ...BODY.knees, knee: 32, lean: 54, r: { x: 0.155, z: -0.05, long: 1, roll: 56, tug: 0.6 }, l: FREE.out },
        { t: 4.36, name: 'назад между ног', ...back, lean: 62 },
        floor(5.05), floor(5.4),
      ],
      phases: [{ id: 'up', from: 0, to: 1.61 }, { id: 'top', from: 1.61, to: 2.45 }, { id: 'down', from: 2.45, to: 5.05 }, { id: 'touch', from: 5.05, to: 5.4 }], first: 0.42,
    });
  },

  // Две гири стоят между стопами и поднимаются вместе
  'n837': (fig, log) => bells(fig, log, {
    kg: 12, hands: 'm', feet: WIDE, levels: PAIR,
    keys: [
      { t: 0, name: 'у пола', stop: true, ...BODY.floor, side: 0, turn: 0, face: 0, r: { ...ARM.low, roll: 30, floor: [0.105, 0.02] } },
      ...cleanUp(0, TWO, false).map(straightOn),
      { t: 2.1, stop: true },
      ...cleanDown(2.1, TWO, false).map(straightOn), floor(4.35), floor(4.75),
    ],
    phases: [{ id: 'up', from: 0, to: 1.27 }, { id: 'top', from: 1.27, to: 2.1 }, { id: 'down', from: 2.1, to: 4.35 }, { id: 'touch', from: 4.35, to: 4.75 }], first: 1.4,
  }),

  // Две гири с пола на грудь и оттуда жимом над голову
  'n1252': (fig, log) => {
    const half = { ...BODY.stand, r: { ...ARM.rack, roll: 82, x: 0.02, y: 0.25, z: 0.13, px: -0.6, py: -0.8, pz: 0.1, pr: 4, up: 4 } };
    return bells(fig, log, {
      kg: 12, hands: 'm', feet: WIDE, levels: PRESS,
      keys: [
        { t: 0, name: 'у пола', stop: true, ...BODY.floor, side: 0, turn: 0, face: 0, r: { ...ARM.low, roll: 30, floor: [0.105, 0.02] } },
        ...cleanUp(0, TWO, false).map(straightOn),
        { t: 1.55, as: 'на груди', stop: true },
        { t: 2.05, name: 'жим', ...half },
        { t: 2.75, name: 'над головой', stop: true, ...BODY.stand, nod: -2, r: HIGH }, { t: 3.3, stop: true },
        { t: 4, name: 'к груди', ...half },
        { t: 4.6, as: 'на груди', stop: true }, { t: 4.85, stop: true },
        ...cleanDown(4.85, TWO, false).map(straightOn), floor(7.1), floor(7.45),
      ],
      phases: [{ id: 'up', from: 0, to: 2.75 }, { id: 'top', from: 2.75, to: 3.3 }, { id: 'down', from: 3.3, to: 7.1 }, { id: 'touch', from: 7.1, to: 7.45 }], first: 2.9,
    });
  },

  // С пола на грудь, подсед, толчок ногами, приём над головой в неглубоком приседе
  'n493': (fig, log) => bells(fig, log, {
    kg: 16, feet: NARROW, levels: JERK,
    keys: [
      { t: 0, name: 'у пола', stop: true, ...BODY.floor, r: { ...ARM.low, floor: [0, 0.02] }, l: FREE.out },
      ...cleanUp(0),
      { t: 1.6, stop: true, r: { roll: 108 } },
      { t: 1.94, name: 'подсед', ...BODY.stand, knee: 36, lean: 2, stop: true },
      { t: 2.12, name: 'толчок', ...BODY.stand, knee: 4, lean: -1, heel: 22, r: { ...ARM.rack, roll: 88, x: 0.03, y: 0.14, z: 0.14, px: -0.5, pr: 5, up: 2 } },
      { t: 2.36, name: 'приём над головой', ...BODY.stand, knee: 36, lean: 7, heel: 0, nod: -4, r: HIGH, l: FREE.mid },
      { t: 2.52, name: 'полуприсед', knee: 39, lean: 8, stop: true },
      { t: 3.05, name: 'стойка', ...BODY.stand, nod: -2, stop: true, l: FREE.side }, { t: 3.65, stop: true },
      { t: 4.25, name: 'к груди', ...BODY.stand, knee: 9, r: { ...ARM.rack, roll: 82, x: 0.025, y: 0.24, z: 0.13, px: -0.6, py: -0.8, pz: 0.1, pr: 4, up: 4 } },
      { t: 4.75, name: 'на груди 2', ...BODY.soft, r: { ...ARM.rack, x: ONE.rack, y: 0, z: 0.155 } },
      { t: 5.05, ...BODY.stand, stop: true }, { t: 5.2, stop: true },
      ...cleanDown(5.2), floor(7.45), floor(7.8),
    ],
    phases: [{ id: 'up', from: 0, to: 3.05 }, { id: 'top', from: 3.05, to: 3.65 }, { id: 'down', from: 3.65, to: 7.45 }, { id: 'touch', from: 7.45, to: 7.8 }], first: 2.5,
  }),

  // По очереди: одна гиря возвращается в вис, и только потом другая идёт на грудь
  'n16': (fig, log) => {
    const T = 2.95, down = cleanDown(0.35, TWO, false).slice(0, 3).map(straightOn);
    const half = [
      { t: 0, name: 'правая на груди', stop: true, ...BODY.stand, tilt: 0, face: 0, heel: 0, over: 0, sway: 0, r: { ...ARM.rack, x: TWO.rack, y: 0, z: 0.155 }, l: HANG },
      { t: 0.35, stop: true }, ...down,
      { t: 1.9, name: 'обе в висе', ...BODY.knees, knee: 34, lean: 52, side: 0, turn: 0, face: 0, nod: -34, r: LOWBELL, l: LOWBELL },
      { t: 2.1, name: 'у бёдер', ...BODY.thighs, turn: 0, face: 0, r: { ...ARM.hips, x: TWO.thighs, z: 0.135, long: 0.995 }, l: { ...ARM.hips, x: TWO.thighs, z: 0.135, long: 0.995 } },
      ...catchIt(2.22, TWO, { s: 'l', free: false }).map((k, i) => (i ? k : { ...k, r: HANG })),
    ];
    return bells(fig, log, {
      kg: 12, hands: 'rl', feet: WIDE, levels: PAIR, keys: [...half, ...other(half, T).slice(1)].map((k, i, a) => (i === a.length - 1 ? { ...k, t: 2 * T } : k)),
      phases: [{ id: 'top', from: 0, to: 0.35 }, { id: 'down', from: 0.35, to: 1.9 }, { id: 'up', from: 1.9, to: T }, { id: 'top', from: T, to: T + 0.35 }, { id: 'down', from: T + 0.35, to: T + 1.9 }, { id: 'up', from: T + 1.9, to: 2 * T }],
    });
  },

  // Навстречу: пока верхняя гиря опускается, нижняя уже летит вверх
  'n212': (fig, log) => {
    const T = 2, half = [
      { t: 0, name: 'правая на груди', stop: true, ...BODY.stand, tilt: 0, face: 0, heel: 0, over: 0, sway: 0, r: { ...ARM.rack, x: TWO.rack, y: 0, z: 0.155 }, l: HANG },
      { t: 0.3, stop: true },
      { t: 0.68, name: 'верхняя пошла вниз', ...BODY.stand, knee: 15, lean: 12, nod: -7, r: { ...ARM.turn, open: 0.8, x: TWO.turn, y: -0.15, z: 0.21 }, l: { ...ARM.hips, x: 0.07, z: 0.14, long: 0.995 } },
      { t: 0.92, name: 'нижняя у коленей', ...BODY.thighs, knee: 28, lean: 40, turn: 0, face: 0, nod: -24, r: { ...ARM.waist, x: TWO.waist, y: -0.34, z: 0.1 }, l: { ...LOWBELL, x: 0.085, z: 0.02 } },
      { t: 1.1, name: 'встреча', ...BODY.thighs, knee: 17, lean: 21, turn: 0, face: 0, nod: -12, r: { ...ARM.belly, x: TWO.belly, y: -0.47, z: 0.15 }, l: { ...ARM.hips, x: 0.07, z: 0.15, long: 0.99 } },
      ...catchIt(1.23, TWO, { s: 'l', free: false }).map((k, i) => (i ? k : { ...k, r: HANG })),
    ];
    return bells(fig, log, {
      kg: 12, hands: 'rl', feet: WIDE, levels: PAIR, keys: [...half, ...other(half, T).slice(1)].map((k, i, a) => (i === a.length - 1 ? { ...k, t: 2 * T } : k)),
      phases: [{ id: 'top', from: 0, to: 0.3 }, { id: 'up', from: 0.3, to: T }, { id: 'top', from: T, to: T + 0.3 }, { id: 'up', from: T + 0.3, to: 2 * T }],
    });
  },

  // Гиря висит сбоку, короткий замах назад и рука сгибается; гиря встаёт над кулаком дном вверх
  'n97': (fig, log) => {
    const side = { roll: 88, flat: 0, px: -0.5, py: 0.1, pz: -1, wrist: 0, slant: 6, open: 0, tug: 0, pr: 0, up: -3, stand: 0 };
    return bells(fig, log, {
      kg: 12, feet: stance({ x: 0.13, yaw: 10, knee: 12 }), firm: true, slants: [6, 27], levels: { forearm: 0.4, 'forearm@r': 1, 'front_deltoids@r': 0.6, 'biceps@r': 0.6, 'deltoid_lateral@r': 0.35, 'trapezius@r': 0.3, gluteus_maximus: 0.3, abs: 0.35 },
      keys: [
        { t: 0, name: 'гиря сбоку', stop: true, ...BODY.stand, tilt: 0, heel: 0, over: 0, sway: 0, r: { ...side, x: -0.1, z: 0.02, long: 0.99 }, l: FREE.side },
        { t: 0.42, name: 'назад', ...BODY.stand, knee: 15, lean: 17, nod: -10, r: { x: -0.1, z: -0.37, long: 0.985 } },
        { t: 0.62, name: 'вперёд', ...BODY.stand, knee: 9, lean: 7, nod: -4, r: { x: -0.095, z: -0.02, long: 0.985 } },
        { t: 0.78, name: 'локоть сгибается', ...BODY.tall, r: { ...side, x: -0.06, y: -0.42, z: 0.24, px: -0.35, pz: -0.8, roll: 92 } },
        { t: 0.95, name: 'предплечье вверх', ...BODY.stand, r: { ...side, x: -0.03, y: -0.12, z: 0.33, px: -0.25, py: -0.8, pz: -0.3, roll: 96, stand: 0.4, flat: 0.2, slant: 18 } },
        { t: 1.2, name: 'дном вверх', stop: true, ...BODY.stand, r: { ...side, x: 0.005, y: 0.09, z: 0.205, px: -0.15, py: -1, pz: 0.25, roll: 100, stand: 1, flat: 0.95, slant: 27 } },
        { t: 2.3, stop: true },
        { t: 2.75, name: 'вниз', ...BODY.stand, r: { ...side, x: -0.03, y: -0.12, z: 0.33, px: -0.25, py: -0.8, pz: -0.3, roll: 96, stand: 0.4, flat: 0.2, slant: 18 } },
        { t: 3.15, name: 'локоть выпрямляется', r: { ...side, x: -0.07, y: -0.42, z: 0.22, px: -0.35, pz: -0.8, roll: 92 } },
        { t: 3.6, as: 'гиря сбоку', stop: true }, { t: 3.9, as: 'гиря сбоку', stop: true },
      ],
      phases: [{ id: 'up', from: 0, to: 1.2 }, { id: 'top', from: 1.2, to: 2.3 }, { id: 'down', from: 2.3, to: 3.6 }, { id: 'touch', from: 3.6, to: 3.9 }], first: 1.5,
    });
  },
};
