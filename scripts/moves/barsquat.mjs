// Приседания со штангой: глубокие, с паузой, скоростные, с узкой стойкой, на ящик и скамью, с резиной и цепями, в машине Смита, с блином под стопой.
import { V, round } from './lib/kit.mjs';
import { SIDES } from './lib/body.mjs';
import { ANCHOR, BOXED, PEGS, PLAIN, banded, barSquat, caged, chained, rise } from './lib/barsquat.mjs';
import { plateMover } from './lib/barsquat-slide.mjs';
import { crossed, drape } from './lib/squat-rack.mjs';
import { stance } from './lib/squat-body.mjs';

const BENCH = 0.43; // верх обычной горизонтальной скамьи
/** Стойка для приседа на ящик: таз далеко назад, голени почти отвесные. */
const SIT = { feet: stance({ x: 0.26, yaw: 26, knee: 33 }), pose: { lean: [44, 10], knee: [101, 8], neck: [-9, -2], over: [-0.02, -0.012] }, levels: BOXED };
/** Широкая стойка, ниже параллели. */
const WIDE = { feet: stance({ x: 0.31, yaw: 32, knee: 44 }), pose: { lean: [40, 10], knee: [119, 8], neck: [-8, -2], over: [0, -0.012] }, levels: { ...PLAIN, gluteus_maximus: 1, abductors: 0.6 } };
const box = ({ seat: { top, z } }) => ({ kind: 'squatbox', top, width: 0.46, depth: 0.44, z });
/** Скамья поперёк позади человека. */
const bench = ({ seat: { top, z } }) => ({ kind: 'bench', top, width: 0.29, length: 1.15, thick: 0.075, from: -0.575, alone: true, at: [0, round(z - 0.145), 90] });
/** Лента от втулок к тяжёлым гантелям на полу; груз стоит под грифом. */
const toBells = (move, z, log) => {
  move.extra.gear = [...move.extra.gear, { kind: 'bandbells', x: 0.815, z, kg: 40 }];
  return banded(move, { x: 0.815, ends: [{ y: ANCHOR.r + 0.002, z, r: ANCHOR.grip + 0.0012, fore: true }] }, log);
};
/** Ленты от верхних штырей рамы к грифу, между кистями и стойками. */
const fromTop = (move, log) => banded(move, { x: 0.507, r: 0.0147, ends: [{ y: PEGS.high, z: 0.012, r: PEGS.r + 0.0006 }], tight: 1.04 }, log);

export const moves = {
  // До касания бёдер и икр, стойка на ширине плеч
  'n47': (fig, log) => barSquat(fig, log, {
    feet: stance({ x: 0.2, yaw: 25, knee: 32 }), plates: [20], rhythm: rise(0.3, 1.5, 0.4, 2.3),
    pose: { lean: [35, 10], knee: [138, 8], neck: [-6, -2], over: [0.008, -0.012] },
  }),

  // Гриф высоко на трапециях, стопы на ширине таза, корпус почти прямой, колени далеко впереди
  'n485': (fig, log) => barSquat(fig, log, {
    feet: stance({ x: 0.145, yaw: 20, knee: 28 }), plates: [20], up: 0.055, rhythm: rise(0.2, 1.3, 0.4, 2.0),
    pose: { lean: [29, 7], knee: [139, 8], neck: [-5, -2], over: [0.004, -0.01] },
  }),

  // Ленты держат гриф сверху: внизу натянуты сильнее и помогают встать
  'n586': (fig, log) => {
    const move = caged(barSquat(fig, log, { ...SIT, plates: [20], rhythm: rise(0.9, 1.3, 0.4, 2.2), seat: { deep: 0.44 }, gear: (g) => [box(g)] }), { high: [0.012] }, log);
    return fromTop(move, log);
  },

  // Ленты тянут гриф вниз, к штырям рамы: чем выше, тем тяжелее
  'n102': (fig, log) => {
    const move = caged(barSquat(fig, log, { ...SIT, plates: [20], rhythm: rise(0.9, 1.4, 0.4, 2.2), seat: { deep: 0.44 }, gear: (g) => [box(g)] }), { low: [-0.13, 0.15] }, log);
    return banded(move, { x: 0.79, ends: [0.15, -0.13].map((z) => ({ y: PEGS.low, z, r: PEGS.r + 0.0006 })) }, log);
  },

  // Цепи: наверху висят почти целиком, на ящике больше половины лежит на полу
  'n103': (fig, log) => chained(barSquat(fig, log, { ...SIT, plates: [15], rhythm: rise(0.9, 1.4, 0.4, 2.2), seat: { deep: 0.44 }, gear: (g) => [box(g)] }), {}, log),

  // Без ящика, широкая стойка, ленты сверху
  'n588': (fig, log) => {
    const move = caged(barSquat(fig, log, { ...WIDE, plates: [20], rhythm: rise(0.3, 1.3, 0.4, 2.1) }), { high: [0.012] }, log);
    return fromTop(move, log);
  },

  // Обычный присед, но внизу человек замирает на две секунды
  'n1663': (fig, log) => barSquat(fig, log, {
    feet: stance({ x: 0.19, yaw: 21, knee: 27 }), plates: [15], rhythm: rise(2, 1.4, 0.4, 2.1),
    pose: { lean: [36, 10], knee: [127, 8], neck: [-6, -2], over: [0.008, -0.012] },
  }),

  'n743': (fig, log) => chained(barSquat(fig, log, { ...WIDE, plates: [15] }), {}, log),
  'n742': (fig, log) => toBells(barSquat(fig, log, { ...WIDE, plates: [15] }), 0, log),

  // Скамья поперёк позади: таз мягко касается её
  'n64': (fig, log) => barSquat(fig, log, {
    feet: stance({ x: 0.2, yaw: 20, knee: 26 }), plates: [15], levels: BOXED, rhythm: rise(0.4, 1.4, 0.4, 2.1),
    pose: { lean: [40, 10], knee: [96, 8], neck: [-8, -2], over: [-0.004, -0.012] }, seat: { top: BENCH, deep: 0.29 }, gear: (g) => [bench(g)],
  }),

  // Стопы далеко впереди грифа: держать равновесие помогают направляющие машины
  'n151': (fig, log) => {
    const feet = stance({ x: 0.17, z: 0.375, yaw: 14, knee: 18 }), z = 0;
    let stop = 0;
    const move = barSquat(fig, log, {
      feet, plates: [15], bars: false, hands: (p) => ({ r: V(-0.32, p.y, z) }), rhythm: rise(0.3, 1.4, 0.4, 2.1), levels: { ...PLAIN, lower_back: 0.2 },
      pose: { start: 4, lean: [12, 4], knee: [101, 8], neck: [-3, -2], line: z }, gear: ({ bar }) => { stop = bar().y; return []; },
    });
    move.extra.gear = [{ kind: 'smith', z, half: 0.6, height: 2.1, plates: [15], stop: round(stop - 0.14) }];
    return move;
  },

  // Одна стопа на блине; наверху — шаги через него, блин едет по полу под другую ногу, и следующий присед зеркальный
  'n744': (fig, log) => plateMover(fig, log, {
    plates: [10], plate: { kg: 10, r: 0.1625, h: 0.03 }, wide: 0.285, shift: 0.215, yaw: 26, knee: 36, levels: { ...PLAIN, gluteus_medius: 0.35 },
    pose: { lean: [38, 9], knee: [108, 9], neck: [-7, -2], over: [0, -0.012] }, time: { touch: 0.3, up: 1.4, step: 3.9, down: 2 },
  }),

  // Стопы почти рядом
  'n479': (fig, log) => barSquat(fig, log, {
    feet: stance({ x: 0.095, yaw: 9, knee: 10 }), plates: [15],
    pose: { lean: [40, 10], knee: [108, 8], neck: [-7, -2], over: [0, -0.012] },
  }),

  // Вниз подконтрольно, вверх — рывком: подъём вдвое быстрее обычного
  'n730': (fig, log) => barSquat(fig, log, {
    feet: stance({ x: 0.19, yaw: 21, knee: 26 }), plates: [10], rhythm: rise(0.1, 0.65, 0.35, 1.1),
    pose: { lean: [38, 9], knee: [116, 7], neck: [-6, -2], over: [0.004, -0.012] },
  }),

  // Лёгкая штанга, ленты к полу, короткая пауза на ящике и взрывной подъём
  'n729': (fig, log) => toBells(barSquat(fig, log, { ...SIT, plates: [10], rhythm: rise(0.5, 0.65, 0.4, 1.5), seat: { deep: 0.44 }, gear: (g) => [box(g)] }), 0, log),

  // Гриф на груди, руки скрещены; таз касается скамьи
  'n287': (fig, log) => {
    const hx = 0.095;
    return barSquat(fig, log, {
      body: drape(fig, { slant: 55, curl: [40, 42, 20], low: 0.08 }), feet: stance({ x: 0.19, yaw: 20, knee: 25 }), plates: [10], rhythm: rise(0.4, 1.4, 0.4, 2.1), levels: { ...PLAIN, gluteus_maximus: 0.8, lower_back: 0.3 },
      ready: (b) => { b.neck = { flexion: -6 }; b.setArms({ flexion: 90, abduction: 0, rotation: 10, elbow: 110, supination: -60 }); for (const s of SIDES) Object.assign(b.arm[s], { protraction: 0, elevation: -9 }); },
      hold: (b) => crossed(b, { hx, elbow: { r: V(0.17, -0.03, 0.26), l: V(0.17, -0.075, 0.25) }, rise: { r: 0.105, l: 0.021 } }, log), hands: (p) => ({ r: V(hx, p.y, p.z), l: V(-hx, p.y, p.z) }),
      pose: { start: 0, lean: [24, 3], knee: [100, 8], neck: [-6, -5], over: [0.03, 0.045] }, seat: { top: BENCH, deep: 0.29 }, gear: (g) => [bench(g)],
    });
  },

  // Низкий ящик и очень широкая стойка: бёдра ниже параллели
  'n987': (fig, log) => barSquat(fig, log, {
    feet: stance({ x: 0.34, yaw: 36, knee: 50 }), plates: [20], rhythm: rise(0.9, 1.0, 0.4, 2.3), levels: { ...BOXED, abductors: 0.9 },
    pose: { lean: [41, 10], knee: [108, 8], neck: [-9, -2], over: [-0.004, -0.012] }, seat: { deep: 0.44 }, gear: (g) => [box(g)],
  }),
};
