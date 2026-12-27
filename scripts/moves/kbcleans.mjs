// Взятия гирь и гантелей на грудь: с пола, с виса, с замахом, две гири, поочерёдно, с жимом и толчком, дном вверх, с переворотом; рывок гантели.
import { bells, stance } from './lib/kbcleans.mjs';

// ---------- общие позы: числа — каналы из lib/kbcleans.mjs ----------
/** Рука, которая держит гирю (для правой). У пола и в висе она прямая, на груди предплечье почти отвесно, локоть у рёбер. */
export const ARM = {
  low: { roll: 40, flat: 1, px: -0.8, py: 0.1, pz: -0.6, wrist: 0, slant: 8, open: 0, tug: 0, pr: 6, up: -5, palm: 0 },
  hips: { palm: 0, roll: 80, flat: 0, px: -0.6, py: 0.1, pz: -0.9, wrist: 0, slant: 8, open: 0, tug: 0.3, pr: 3, up: -3 },
  belly: { palm: 0, roll: 96, flat: 0, px: -0.45, py: 0.05, pz: -1, wrist: 0, slant: 9, open: 0.2, tug: 0.1, pr: 2, up: 0 },
  waist: { palm: 0, roll: 110, flat: 0, px: -0.35, py: 0, pz: -1, wrist: 0, slant: 11, open: 0.7, tug: 0, pr: 2, up: 0 },
  turn: { roll: 130, flat: 0, px: -0.3, py: -0.8, pz: -0.6, wrist: 0, slant: 18, open: 1, tug: 0, pr: 4, up: -1 },
  rack: { roll: 118, flat: 0, px: -0.15, py: -1, pz: -0.05, wrist: -3, slant: 27, open: 0, tug: 0, pr: 6, up: -4 },
};
/** Свободная левая рука: в наклоне отведена в сторону, стоя висит у бедра. */
export const FREE = {
  out: { ux: 0.62, uy: -0.75, uz: -0.12, mx: -0.35, my: -0.1, mz: 1, bend: 24, twist: 6, pr: 0, up: 0 },
  mid: { ux: 0.5, uy: -0.85, uz: -0.16, mx: -0.3, my: 0, mz: 1, bend: 24, twist: 6, pr: 0, up: 0 },
  side: { ux: 0.3, uy: -1, uz: 0.02, mx: -0.3, my: 0, mz: 1, bend: 22, twist: 6, pr: 0, up: 0 },
};
/** Корпус: у пола, в висе, гиря у коленей и у бёдер, полное разгибание, приём на мягких ногах, стойка. */
export const BODY = {
  floor: { knee: 82, lean: 68, flex: -2, side: -3, turn: 6, nod: -40, tilt: 0, face: -3, heel: 0, over: 0, sway: 0 },
  knees: { knee: 42, lean: 56, flex: -3, side: -2, turn: 5, nod: -33, face: -3 },
  thighs: { knee: 18, lean: 28, flex: -3, side: 0, turn: 2, nod: -16, face: -1 },
  tall: { knee: 3, lean: -3, flex: -3, side: 0, turn: 0, nod: 0, face: 0 },
  soft: { knee: 17, lean: 2, flex: -3, side: 0, turn: 0, nod: -2, face: 0 },
  stand: { knee: 5, lean: -2, flex: -3, side: 0, turn: 0, nod: 0, face: 0 },
};
/** Где рукоять от плечевого сустава, к середине: одна гиря идёт посередине, две — рядом. */
export const ONE = { hang: 0.16, knees: 0.14, thighs: 0.12, belly: 0.09, waist: 0.065, turn: 0.045, rack: 0.05, back: 0.1 };
export const TWO = { hang: 0.075, knees: 0.07, thighs: 0.06, belly: 0.055, waist: 0.05, turn: 0.045, rack: 0.05, back: 0.055 };
const CLEAN = { gluteus_maximus: 1, hamstring: 1, quadriceps: 0.5, lower_back: 0.55, 'trapezius@r': 0.5, 'front_deltoids@r': 0.5, 'biceps@r': 0.3, 'forearm@r': 0.35, abs: 0.3 };
const PAIR = { gluteus_maximus: 1, hamstring: 1, quadriceps: 0.5, lower_back: 0.6, trapezius: 0.5, front_deltoids: 0.5, biceps: 0.3, forearm: 0.35, abs: 0.3 };
const PRESS = { front_deltoids: 1, deltoid_lateral: 0.8, gluteus_maximus: 0.9, hamstring: 0.9, triceps: 0.6, quadriceps: 0.5, lower_back: 0.5, trapezius: 0.5, forearm: 0.3, abs: 0.35 };
const JERK = { 'front_deltoids@r': 1, 'deltoid_lateral@r': 0.8, gluteus_maximus: 0.9, hamstring: 0.8, 'triceps@r': 0.6, quadriceps: 0.6, lower_back: 0.5, 'trapezius@r': 0.5, 'forearm@r': 0.3, calves: 0.35, abs: 0.35 };
export const NARROW = stance({ x: 0.2, yaw: 18, knee: 24 }), WIDE = stance({ x: 0.27, yaw: 24, knee: 31 });

/** Конец подъёма, момент t — таз разогнулся: гиря летит вдоль тела, кисть проходит под рукоять, приём на мягких ногах, стойка. s — какая рука. */
export const catchIt = (t, X = ONE, { s = 'r', free = true } = {}) => [
  { t, name: 'разгибание', ...BODY.tall, lean: 3, knee: 5, [s]: { ...ARM.belly, x: X.belly, y: -0.45, z: 0.185, speed: [null, 1.8, null] } },
  { t: t + 0.1, name: 'у пояса', ...BODY.tall, [s]: { ...ARM.waist, x: X.waist, y: -0.29, z: 0.2 } },
  { t: t + 0.23, name: 'кисть проходит', ...BODY.stand, knee: 9, [s]: { ...ARM.turn, x: X.turn, y: -0.11, z: 0.215 } },
  { t: t + 0.43, name: 'приём', ...BODY.soft, [s]: { ...ARM.rack, x: X.rack, y: 0, z: 0.155 }, ...(free ? { l: FREE.side } : {}) },
  { t: t + 0.75, name: 'на груди', stop: true, ...BODY.stand },
];
/** Подъём от пола (момент t) до стойки с гирей на груди. */
export const cleanUp = (t, X = ONE, free = true) => [
  { t: t + 0.26, name: 'у коленей', ...BODY.knees, r: { x: X.knees, z: -0.02, long: 0.995, roll: 56, flat: 0.4 } },
  { t: t + 0.4, name: 'у бёдер', ...BODY.thighs, r: { ...ARM.hips, x: X.thighs, z: 0.1, long: 0.995 }, ...(free ? { l: FREE.mid } : {}) },
  ...catchIt(t + 0.52, X, { free }),
];
/** Спокойно вниз от груди (момент t): кисть выходит из-под рукояти, рука выпрямляется у пояса, потом таз уходит назад. Дальше — узел у пола или в висе. */
export const cleanDown = (t, X = ONE, free = true) => {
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
export const straightOn = (k) => ({ ...k, side: 0, turn: 0, face: 0 });
/** Гиря над головой на прямой руке, лежит на тыльной стороне предплечья. */
export const HIGH = { ...ARM.rack, roll: 28, x: -0.01, y: 0.63, z: 0, px: -1, py: -0.1, pz: 0.15, wrist: -4, pr: 0, up: 12 };
/** Рука ждёт с гирей: стоя — перед бедром, в наклоне — между коленей. */
const HANG = { ...ARM.hips, roll: 74, x: 0.055, z: 0.19, long: 0.99, tug: 0 }, LOWBELL = { ...ARM.hips, roll: 58, x: TWO.hang, z: -0.09, long: 1, tug: 0.5 };
/** Раскрытая ладонь под шаром перед плечом: ладонь вверх и чуть к себе, пальцы вперёд, локоть у рёбер. */
const PALM = { ...ARM.rack, roll: 180, palm: 1, x: -0.06, y: 0.06, z: 0.27, nx: 0.15, ny: 0.92, nz: -0.36, ax: 0.98, ay: -0.1, az: 0.1, px: -0.25, py: -1, pz: 0, wrist: -25, slant: 8, open: 0, pr: 4, up: -2 };
/** Гантель в нейтральном хвате: внизу рукоять вдоль стоп, у плеча тоже, задняя голова лежит на плече. */
const HAMMER = {
  low: { roll: 90, flat: 1, px: -0.3, py: 0, pz: -1, wrist: 0, slant: 8, open: 0, tug: 0, pr: 2, up: -3, palm: 0 },
  bend: { roll: 90, flat: 0, px: -0.4, py: -0.3, pz: -1, wrist: 0, slant: 8, open: 0, tug: 0, pr: 4, up: 2, palm: 0 },
  rack: { roll: 90, flat: 0.8, x: -0.03, y: 0.12, z: 0.145, px: -0.35, py: -1, pz: 0.45, wrist: -5, slant: 8, open: 0, tug: 0, pr: 8, up: 0, palm: 0 },
};
/** Корпус ровно: обе руки заняты одинаково. */
export const EVEN = { side: 0, turn: 0, tilt: 0, face: 0, over: 0, sway: 0 };
const JUMP = { quadriceps: 1, hamstring: 0.9, gluteus_maximus: 1, trapezius: 0.6, front_deltoids: 0.5, calves: 0.5, lower_back: 0.5, biceps: 0.3, forearm: 0.3, abs: 0.35 };
const SNATCH = { quadriceps: 1, hamstring: 0.9, gluteus_maximus: 1, 'trapezius@r': 0.6, 'front_deltoids@r': 0.6, 'deltoid_lateral@r': 0.6, calves: 0.5, lower_back: 0.5, 'triceps@r': 0.35, 'forearm@r': 0.35, abs: 0.35 };
export const floor = (t, more = {}) => ({ t, as: 'у пола', stop: true, ...more });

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
    const back = { ...BODY.floor, knee: 32, lean: 64, side: -1, turn: 5, nod: -40, r: { ...ARM.low, flat: 0, roll: 98, x: 0.162, z: -0.33, long: 1, tug: 1 }, l: { ...FREE.out, ux: 0.8, uy: -0.5, uz: -0.35 } };
    return bells(fig, log, {
      kg: 16, feet: stance({ x: 0.285, yaw: 28, knee: 37 }), levels: CLEAN,
      keys: [
        { t: 0, name: 'у пола', stop: true, ...BODY.floor, r: { ...ARM.low, floor: [0, 0.17] }, l: FREE.out },
        { t: 0.42, name: 'замах', ...back },
        { t: 0.62, name: 'вперёд', ...BODY.knees, knee: 30, lean: 48, r: { ...ARM.hips, roll: 62, x: ONE.knees, z: -0.02, long: 1, tug: 0.9 }, l: FREE.out },
        { t: 0.75, name: 'у бёдер', ...BODY.thighs, lean: 24, r: { ...ARM.hips, x: ONE.thighs, z: 0.13, long: 0.995, tug: 0.6 }, l: FREE.mid },
        ...catchIt(0.86),
        { t: 2.45, stop: true },
        ...cleanDown(2.45).slice(0, 4),
        { t: 4.1, name: 'между коленей', ...BODY.knees, knee: 32, lean: 54, r: { x: 0.15, z: -0.05, long: 1, roll: 76, tug: 0.6 }, l: FREE.out },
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
      phases: [{ id: 'top', from: 0, to: 0.3 }, { id: 'up', from: 0.3, to: T }, { id: 'top', from: T, to: T + 0.3 }, { id: 'up', from: T + 0.3, to: 2 * T }], first: 0.8,
    });
  },

  // Гиря висит сбоку, короткий замах назад и рука сгибается; гиря встаёт над кулаком дном вверх
  'n97': (fig, log) => {
    const side = { roll: 88, flat: 0, px: -0.5, py: 0.1, pz: -1, wrist: 0, slant: 6, open: 0, tug: 0, pr: 0, up: -3, stand: 0 };
    return bells(fig, log, {
      kg: 12, feet: stance({ x: 0.13, yaw: 10, knee: 12 }), firm: true, slants: [6, 27], levels: { 'forearm@r': 1, 'front_deltoids@r': 0.6, 'biceps@r': 0.6, 'deltoid_lateral@r': 0.35, 'trapezius@r': 0.3, gluteus_maximus: 0.3, abs: 0.35 },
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

  // На подъёме ладонь отпускает рукоять, гиря переворачивается шаром вперёд и ложится на ладонь; потом её выбрасывают вперёд и ловят за рукоять.
  // Оба полёта — один и тот же путь туда и обратно: рука проходит между рукоятью и плечом
  'n506': (fig, log) => {
    const pull = { ...ARM.low, roll: 6, flat: 0, px: -0.35, py: -0.2, pz: -1 }, grab = { ...pull, x: 0.055, y: -0.2, z: 0.33, tug: 0.3, open: 0.8 };
    const over = { ...pull, x: 0.05, y: 0, z: 0.235, px: -0.4, py: -0.5, open: 1 }, behind = { ...PALM, palm: 0.05, open: 1, roll: 72, x: 0.04, y: 0.05, z: 0.16, px: -0.45, py: -0.9, pz: -0.45 }, under = { ...PALM, palm: 0.35, open: 1, roll: 126, x: -0.02, y: -0.015, z: 0.205, pz: -0.35 };
    return bells(fig, log, {
      kg: 12, feet: NARROW, levels: CLEAN, air: [[0.62, 1], [2.55, 2.93]], calm: [[0.62, 1.25], [2.38, 2.93]], rest: { ball: [-0.55, 0.1, 0.83], axis: [-0.83, 0, -0.55] },
      keys: [
        { t: 0, name: 'у пола', stop: true, ...BODY.floor, r: { ...ARM.low, floor: [0, 0.02] }, l: FREE.out },
        { t: 0.26, name: 'у коленей', ...BODY.knees, r: { x: ONE.knees, z: -0.02, long: 0.995, roll: 34 } },
        { t: 0.39, name: 'у бёдер', ...BODY.thighs, r: { ...ARM.low, roll: 30, flat: 0.4, x: ONE.thighs, z: 0.1, long: 0.995, tug: 0.3 }, l: FREE.mid },
        { t: 0.5, name: 'разгибание', ...BODY.tall, lean: 3, knee: 5, heel: 9, r: { ...pull, roll: 18, x: 0.09, y: -0.46, z: 0.22, tug: 0.4, speed: [null, 2, null] } },
        { t: 0.62, name: 'отпустила', ...BODY.tall, heel: 6, r: { ...grab, speed: [null, 2.7, null] } },
        { t: 0.71, name: 'рука вверх', ...BODY.stand, heel: 0, r: { ...over, speed: [null, 1.8, null] } },
        { t: 0.8, name: 'за рукоятью', ...BODY.stand, knee: 7, r: behind },
        { t: 0.9, name: 'ладонь под шар', ...BODY.stand, knee: 11, r: under },
        { t: 1, name: 'шар на ладони', ...BODY.soft, r: { ...PALM, y: 0.08, speed: [null, -0.5, null] }, l: FREE.side },
        { t: 1.15, name: 'мягкие ноги', ...BODY.soft, knee: 20, r: { ...PALM, y: 0.04 } },
        { t: 1.5, name: 'на ладони', stop: true, ...BODY.stand, r: PALM }, { t: 2.2, stop: true },
        { t: 2.39, name: 'короткий подсед', ...BODY.soft, knee: 20, r: { ...PALM, y: 0.045 } },
        { t: 2.55, name: 'выбросила', ...BODY.stand, knee: 6, r: { ...PALM, y: 0.1, z: 0.29, speed: [null, 0.7, 0.2] } },
        { t: 2.65, name: 'ладонь выходит', ...BODY.stand, r: under },
        { t: 2.75, name: 'за рукоятью', ...BODY.stand, r: behind },
        { t: 2.84, name: 'к рукояти', ...BODY.stand, r: { ...over, speed: [null, -1.8, null] } },
        { t: 2.93, name: 'поймала', ...BODY.stand, knee: 7, r: { ...grab, speed: [null, -2.6, null] } },
        { t: 3.13, name: 'прямая рука', ...BODY.stand, knee: 12, lean: 12, nod: -7, r: { ...ARM.low, roll: 18, flat: 0, x: ONE.back, z: 0.22, long: 0.985, tug: 0.1 }, l: FREE.mid },
        { t: 3.39, name: 'бёдра вниз', ...BODY.thighs, knee: 22, lean: 34, r: { ...ARM.low, roll: 30, flat: 0.4, x: ONE.thighs, z: 0.09, long: 0.995 } },
        { t: 3.67, name: 'мимо коленей', ...BODY.knees, r: { ...ARM.low, x: ONE.knees, z: -0.02, long: 0.995, roll: 34 }, l: FREE.out },
        floor(4.25), floor(4.65),
      ],
      phases: [{ id: 'up', from: 0, to: 1.5 }, { id: 'top', from: 1.5, to: 2.2 }, { id: 'down', from: 2.2, to: 4.25 }, { id: 'touch', from: 4.25, to: 4.65 }], first: 1.7,
    });
  },

  // То же двумя руками: гиря с широкой дужкой переворачивается перед грудью и ложится в обе ладони
  'n523': (fig, log) => {
    const X = 0.147, low = { ...ARM.low, roll: 0, px: -1, py: 0.1, pz: -0.4, up: -4, slant: 1 }, pull = { ...low, px: -0.7, py: -0.24, pz: -0.83 }, cup = { ...low, flat: 0, roll: 120, palm: 1, nx: 0.6, ny: 0.75, nz: -0.24, ax: 0.74, ay: -0.62, az: -0.08, px: -0.35, py: -1, pz: 0, pr: 6, up: -3 };
    const CUP = { ...cup, x: 0.19, y: -0.03, z: 0.35 };
    const grab = { ...pull, x: X, y: -0.2, z: 0.37, tug: 0.3, open: 0.8 }, over = { ...pull, roll: 10, x: 0.11, y: -0.03, z: 0.3, open: 1 }, aside = { ...cup, roll: 48, palm: 0.1, open: 1, x: 0.05, y: 0.01, z: 0.26, px: -0.6, py: -0.9, pz: -0.4 }, under = { ...cup, palm: 0.5, open: 1, x: 0.07, y: -0.08, z: 0.32, px: -0.6, py: -0.9 };
    return bells(fig, log, {
      kg: 16, gear: 'swingbell', hands: 'one', slants: [1, 27], feet: stance({ x: 0.27, yaw: 28, knee: 31 }), levels: { ...PAIR, front_deltoids: 0.55 }, air: [[0.64, 1], [2.5, 2.86]], calm: [[0.64, 1.25], [2.33, 2.86]], rest: { ball: [0, 0.17, 0.98], axis: [-1, 0, 0] },
      keys: [
        { t: 0, name: 'у пола', stop: true, ...BODY.floor, ...EVEN, lean: 56, nod: -32, heel: 0, r: { ...low, floor: [0.043, 0.02] } },
        { t: 0.27, name: 'у коленей', ...BODY.knees, ...EVEN, lean: 46, nod: -26, r: { ...low, x: X, z: 0.02, long: 0.995 } },
        { t: 0.4, name: 'у бёдер', ...BODY.thighs, ...EVEN, lean: 22, r: { ...low, x: X, z: 0.13, long: 0.99, tug: 0.3 } },
        { t: 0.52, name: 'разгибание', ...BODY.tall, lean: 2, knee: 5, heel: 9, r: { ...pull, x: X, y: -0.45, z: 0.24, tug: 0.4, speed: [null, 1.9, null] } },
        { t: 0.64, name: 'отпустила', ...BODY.tall, heel: 6, r: { ...grab, speed: [null, 2.5, null] } },
        { t: 0.72, name: 'руки вверх', ...BODY.stand, heel: 0, r: { ...over, speed: [null, 1.6, null] } },
        { t: 0.8, name: 'мимо рукояти', ...BODY.stand, knee: 7, r: aside },
        { t: 0.9, name: 'ладони под шар', ...BODY.stand, knee: 11, r: under },
        { t: 1, name: 'шар в ладонях', ...BODY.soft, r: { ...CUP, y: -0.02, speed: [null, -0.5, null] } },
        { t: 1.15, name: 'мягкие ноги', ...BODY.soft, knee: 20, r: { ...CUP, y: -0.06 } },
        { t: 1.5, name: 'на груди', stop: true, ...BODY.stand, r: CUP }, { t: 2.15, stop: true },
        { t: 2.33, name: 'короткий подсед', ...BODY.soft, knee: 20, r: { ...CUP, y: -0.045 } },
        { t: 2.5, name: 'выбросила', ...BODY.stand, knee: 6, r: { ...CUP, y: 0, z: 0.38, speed: [null, 0.7, 0.2] } },
        { t: 2.6, name: 'ладони выходят', ...BODY.stand, r: under },
        { t: 2.7, name: 'мимо рукояти', ...BODY.stand, r: aside },
        { t: 2.78, name: 'к рукояти', ...BODY.stand, r: { ...over, speed: [null, -1.7, null] } },
        { t: 2.86, name: 'поймала', ...BODY.stand, knee: 7, r: { ...grab, speed: [null, -2.5, null] } },
        { t: 3.07, name: 'прямые руки', ...BODY.stand, knee: 12, lean: 12, nod: -7, r: { ...low, x: X, z: 0.25, long: 0.985, tug: 0.1 } },
        { t: 3.33, name: 'бёдра вниз', ...BODY.thighs, ...EVEN, knee: 24, lean: 30, r: { ...low, x: X, z: 0.12, long: 0.99 } },
        { t: 3.61, name: 'мимо коленей', ...BODY.knees, ...EVEN, lean: 46, nod: -26, r: { ...low, x: X, z: 0.02, long: 0.995 } },
        floor(4.2), floor(4.6),
      ],
      phases: [{ id: 'up', from: 0, to: 1.5 }, { id: 'top', from: 1.5, to: 2.15 }, { id: 'down', from: 2.15, to: 4.2 }, { id: 'touch', from: 4.2, to: 4.6 }], first: 1.65,
    });
  },

  // Гантели стоят на полу снаружи стоп; руки прямые, пока ноги не разогнулись до носков, потом быстрый подсед под гантели
  'n225': (fig, log) => bells(fig, log, {
    kg: 16, gear: 'dumbbells', hands: 'm', slants: [8, 12], feet: stance({ x: 0.175, yaw: 15, knee: 22 }), levels: JUMP, calm: [[0.49, 1.14]],
    keys: [
      { t: 0, name: 'у пола', stop: true, ...BODY.floor, ...EVEN, lean: 70, nod: -42, r: { ...HAMMER.low, pr: 11, up: -7, floor: [0.34, 0.03] } },
      { t: 0.34, name: 'у коленей', ...BODY.knees, ...EVEN, knee: 46, lean: 56, r: { x: -0.145, z: 0, long: 1 } },
      { t: 0.49, name: 'у бёдер', ...BODY.thighs, ...EVEN, knee: 24, lean: 27, r: { x: -0.115, z: 0.03, long: 1 } },
      { t: 0.565, name: 'разгибание', ...BODY.tall, ...EVEN, knee: 9, lean: 7, heel: 9, r: { x: -0.108, z: 0.04, long: 0.995, up: 2 } },
      { t: 0.62, name: 'на носках', ...BODY.tall, ...EVEN, knee: 2, heel: 27, air: 0.004, r: { ...HAMMER.low, flat: 0.5, x: -0.105, z: 0.06, long: 0.945, up: 9 } },
      { t: 0.68, name: 'отрыв', ...BODY.stand, ...EVEN, knee: 9, lean: 0, heel: 22, air: 0.018, r: { ...HAMMER.low, flat: 0, x: -0.1, level: 1.045, z: 0.115, up: 8 } },
      { t: 0.75, name: 'подсед', ...BODY.soft, ...EVEN, knee: 30, lean: 6, heel: 9, air: 0, r: { ...HAMMER.bend, x: -0.092, level: 1.145, z: 0.175, up: 6 } },
      { t: 0.82, name: 'под гантели', ...BODY.soft, ...EVEN, knee: 53, lean: 10, heel: 2, r: { ...HAMMER.bend, x: -0.078, level: 1.205, z: 0.21, up: 4 } },
      { t: 0.89, name: 'локти вперёд', ...BODY.soft, ...EVEN, knee: 72, lean: 12, heel: 0, nod: -7, r: { ...HAMMER.bend, x: -0.053, level: 1.24, z: 0.2, up: 2, py: -0.8, pz: -0.3 } },
      { t: 0.97, name: 'приём', ...BODY.soft, ...EVEN, knee: 86, lean: 14, nod: -9, r: { ...HAMMER.rack, x: -0.035, y: 0.105, z: 0.155 } },
      { t: 1.16, name: 'присед', knee: 100, lean: 18, nod: -11, stop: true, r: HAMMER.rack },
      { t: 1.95, name: 'стойка', stop: true, ...BODY.stand, ...EVEN }, { t: 2.6, stop: true },
      { t: 2.78, name: 'с плеч', r: { ...HAMMER.rack, flat: 0.3, x: -0.045, y: 0.08, z: 0.19, pz: 0, wrist: -2 } },
      { t: 3.05, name: 'гантели вперёд', ...BODY.stand, knee: 8, r: { ...HAMMER.bend, x: -0.08, y: -0.2, z: 0.25, up: 0 } },
      { t: 3.45, name: 'гантели по бокам', ...BODY.stand, knee: 9, lean: 3, r: { ...HAMMER.low, x: -0.105, z: 0.05, long: 0.99, flat: 0.7 } },
      { t: 3.8, name: 'бёдра вниз', ...BODY.thighs, ...EVEN, knee: 24, lean: 32, r: { ...HAMMER.low, x: -0.115, z: 0.03, long: 1 } },
      { t: 4.12, name: 'мимо коленей', ...BODY.knees, ...EVEN, knee: 46, lean: 56, r: { x: -0.145, z: 0, long: 1 } },
      floor(4.75), floor(5.1),
    ],
    phases: [{ id: 'up', from: 0, to: 1.95 }, { id: 'top', from: 1.95, to: 2.6 }, { id: 'down', from: 2.6, to: 4.75 }, { id: 'touch', from: 4.75, to: 5.1 }], first: 1.1,
  }),

  // С виса у коленей: небольшой подскок, приём на мягких ногах, вниз — медленно и вдоль тела
  'n1142': (fig, log) => {
    const hang = { ...BODY.knees, ...EVEN, knee: 27, lean: 50, nod: -30, heel: 0, air: 0, r: { ...HAMMER.low, x: -0.095, z: 0.01, long: 1 } };
    return bells(fig, log, {
      kg: 12, gear: 'dumbbells', hands: 'm', slants: [8, 12], feet: stance({ x: 0.15, yaw: 12, knee: 18 }), levels: JUMP, calm: [[0.32, 0.88]],
      keys: [
        { t: 0, name: 'у коленей', stop: true, ...hang },
        { t: 0.3, name: 'у бёдер', ...BODY.thighs, ...EVEN, knee: 19, lean: 24, r: { x: -0.095, z: 0.03, long: 1 } },
        { t: 0.38, name: 'разгибание', ...BODY.tall, ...EVEN, knee: 7, lean: 5, heel: 11, r: { x: -0.095, z: 0.04, long: 0.99, up: 3 } },
        { t: 0.44, name: 'на носках', ...BODY.tall, ...EVEN, knee: 1, heel: 29, air: 0.006, r: { ...HAMMER.low, flat: 0.5, x: -0.095, z: 0.06, long: 0.94, up: 9 } },
        { t: 0.53, name: 'подскок', ...BODY.stand, ...EVEN, knee: 7, heel: 26, air: 0.03, r: { ...HAMMER.bend, x: -0.085, level: 1.14, z: 0.17, up: 7 } },
        { t: 0.64, name: 'приземление', ...BODY.soft, ...EVEN, knee: 22, lean: 4, heel: 11, air: 0, r: { ...HAMMER.bend, x: -0.06, level: 1.355, z: 0.235, up: 3, py: -0.8, pz: -0.4 } },
        { t: 0.77, name: 'приём', ...BODY.soft, ...EVEN, knee: 35, lean: 7, heel: 0, r: HAMMER.rack },
        { t: 0.9, name: 'мягкие ноги', knee: 38, lean: 8, stop: true },
        { t: 1.3, name: 'стойка', stop: true, ...BODY.stand, ...EVEN }, { t: 1.85, stop: true },
        { t: 2.03, name: 'с плеч', r: { ...HAMMER.rack, flat: 0.3, x: -0.045, y: 0.08, z: 0.19, pz: 0, wrist: -2 } },
        { t: 2.29, name: 'гантели вперёд', ...BODY.stand, knee: 8, r: { ...HAMMER.bend, x: -0.075, y: -0.2, z: 0.25, up: 0 } },
        { t: 2.68, name: 'гантели по бокам', ...BODY.stand, knee: 8, lean: 1, r: { ...HAMMER.low, x: -0.095, z: 0.04, long: 0.99, flat: 0.7 } },
        { t: 3.45, name: 'вниз к коленям', stop: true, ...hang }, { t: 3.65, stop: true },
      ],
      phases: [{ id: 'up', from: 0, to: 1.3 }, { id: 'top', from: 1.3, to: 1.85 }, { id: 'down', from: 1.85, to: 3.45 }, { id: 'touch', from: 3.45, to: 3.65 }], first: 1.45,
    });
  },

  // Одна гантель поперёк между стоп: разгибание до носков, локоть высоко, подсед под гантель и приём на прямой руке
  'n1586': (fig, log) => {
    const over = { ...ARM.low, roll: 0, flat: 1, px: -1, py: 0.2, pz: -0.4 }, low = { ...over, roll: 18 }, high = { ...over, roll: 25, x: -0.015, y: 0.634, z: 0.01, px: -1, py: 0, pz: 0.2, wrist: -8, pr: 0, up: 13 };
    return bells(fig, log, {
      kg: 16, gear: 'dumbbells', slants: [8, 12], feet: stance({ x: 0.27, yaw: 26, knee: 32 }), levels: SNATCH, calm: [[0.6, 1.24]],
      keys: [
        { t: 0, name: 'у пола', stop: true, ...BODY.floor, lean: 68, nod: -41, side: -5, r: { ...low, pr: 11, up: -7, floor: [0, 0.05] }, l: FREE.out },
        { t: 0.34, name: 'у коленей', ...BODY.knees, knee: 46, lean: 52, r: { x: 0.15, z: 0.05, long: 0.998 } },
        { t: 0.52, name: 'у бёдер', ...BODY.thighs, knee: 24, lean: 26, r: { x: 0.14, z: 0.15, long: 0.998 }, l: FREE.mid },
        { t: 0.6, name: 'разгибание', ...BODY.tall, knee: 8, lean: 6, heel: 9, r: { ...low, roll: 8, flat: 0.8, x: 0.12, z: 0.2, long: 0.99, up: 2 } },
        { t: 0.66, name: 'на носках', ...BODY.tall, heel: 26, r: { ...over, flat: 0.6, x: 0.1, y: -0.455, z: 0.255, px: -0.8, pz: -0.6, up: 10, speed: [null, 2.1, null] } },
        { t: 0.78, name: 'локоть высоко', ...BODY.tall, knee: 12, lean: 1, heel: 18, r: { ...over, flat: 0.25, x: 0.035, y: -0.18, z: 0.265, py: 0.6, pz: -0.2, up: 12 } },
        { t: 0.87, name: 'локоть под рукоять', ...BODY.stand, knee: 33, lean: 6, heel: 9, r: { ...over, flat: 0.1, x: 0.005, y: 0.07, z: 0.27, py: 0.3, pz: 0.05, up: 12 } },
        { t: 0.96, name: 'под гантель', ...BODY.soft, knee: 57, lean: 11, heel: 2, r: { ...over, flat: 0, x: -0.01, y: 0.32, z: 0.22, px: -0.9, py: -0.2, pz: 0.2, up: 12 }, l: { ...FREE.out, ux: 0.75, uy: -0.6, uz: 0.1 } },
        { t: 1.08, name: 'приём', ...BODY.soft, knee: 78, lean: 16, heel: 0, nod: -9, r: high },
        { t: 1.24, name: 'полуприсед', knee: 86, lean: 19, nod: -11, stop: true },
        { t: 1.95, name: 'стойка', stop: true, ...BODY.stand, nod: -2, l: FREE.side }, { t: 2.55, stop: true },
        { t: 3.15, name: 'к плечу', ...BODY.stand, knee: 8, r: { ...HAMMER.rack, roll: 80, flat: 0, x: -0.03, y: 0.13, z: 0.18, up: 2 } },
        { t: 3.55, name: 'вдоль груди', ...BODY.stand, knee: 9, r: { ...HAMMER.bend, roll: 70, x: 0, y: -0.22, z: 0.29, up: 0 } },
        { t: 3.9, name: 'прямая рука', ...BODY.stand, knee: 13, lean: 9, nod: -6, r: { ...low, roll: 30, flat: 0.4, x: 0.09, z: 0.22, long: 0.985 }, l: FREE.mid },
        { t: 4.2, name: 'бёдра вниз', ...BODY.thighs, knee: 26, lean: 31, r: { ...low, x: 0.135, z: 0.15, long: 0.998 } },
        { t: 4.52, name: 'мимо коленей', ...BODY.knees, knee: 47, lean: 52, r: { x: 0.15, z: 0.05, long: 0.998 }, l: FREE.out },
        floor(5.1), floor(5.45),
      ],
      phases: [{ id: 'up', from: 0, to: 1.95 }, { id: 'top', from: 1.95, to: 2.55 }, { id: 'down', from: 2.55, to: 5.1 }, { id: 'touch', from: 5.1, to: 5.45 }], first: 1.22,
    });
  },
};
