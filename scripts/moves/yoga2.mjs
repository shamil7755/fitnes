// Йога стоя, вторая часть: гора, пальма, стул, наклон, гирлянда, низкий выпад, воин III, боковой угол, полумесяц.
import { V } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { flow } from './lib/flow-keys.mjs';
import { MAT, longHand, openHand, yogaMat } from './lib/asana-pose.mjs';
<<<<<<< HEAD
import { halfMoon, lowLunge, palm, sideAngle, warriorThree } from './lib/yoga2-hold.mjs';
=======
import { forwardBend, halfMoon, lowLunge, palm, sideAngle, warriorThree } from './lib/yoga2-hold.mjs';
>>>>>>> worktree-agent-a7ce5bcf267f519bd

const F = MAT.thick;
/** Поза держится, потом из неё спокойно выходят и входят снова. */
const IN = { id: 'pose', dur: 2, hold: 3, phase: ['up', 'hold'] }, OUT = { id: 'rest', dur: 2, hold: 0.4, phase: ['down', 'touch'] };
/** Свободные кисти: поворот — как у раскрытой ладони, пальцы мягко вытянуты. */
const soft = (fig) => ({ ...openHand(fig, { spread: -9 }), fingers: longHand.fingers });
/** Руки вдоль тела (для правой): ладони к бёдрам. */
const SIDE = { aim: V(-0.13, -1, 0.03), bend: 9, fingers: V(-0.05, -1, 0.08), palm: V(1, 0, 0.15), pole: V(-0.45, 0, -1) };
/** Руки над головой на ширине плеч, ладони друг к другу. */
const HIGH = { aim: V(-0.03, 1, 0.02), bend: 4, fingers: V(-0.01, 1, 0), palm: V(1, 0, 0), pole: V(-0.8, 0, 0.6) };
const TALL = { place: { knee: 3, com: 0, pitch: 0 }, spine: [0, 0, -0.5, -1, -1], neck: [0, 0, 0], girdle: [-3, -3], feet: ['on', 0] };

export const moves = {
  // Ровная стойка: макушка тянется вверх, плечи опущены, ладони чуть развёрнуты вперёд. Выход — обычная расслабленная осанка
  'mountain-pose': (fig, log) => flow(new Body(fig), log, {
    palm: soft(fig), floor: F, feet: { on: { x: 0.075, z: 0, yaw: 3 } }, hands: {},
    keys: [
      { ...IN, ...TALL, hands: { ...SIDE, aim: V(-0.16, -1, -0.02), bend: 5, palm: V(0.75, 0, 0.66), pole: V(-0.7, 0, -0.75) } },
      { ...OUT, place: { knee: 11, com: 0.005, pitch: 3 }, spine: [1, 2, 5, 6, 5], neck: [5, 2, -3], girdle: [9, 2], feet: ['on', 0], hands: { ...SIDE, aim: V(-0.12, -1, 0.1), bend: 16 } },
    ],
    levels: { abs: 0.5, quadriceps: 0.5, gluteal: 0.4, lower_back: 0.5, calves: 0.35, trapezius_lower: 0.35 }, gear: () => [yogaMat(0.05)],
  }),

  'palm-pose': palm,

  // Присед, как на стул: руки продолжают корпус, пятки на полу. Выход — ровная стойка, руки вниз вперёд
  'chair-pose': (fig, log) => {
    const over = { aim: V(-0.1, 0, 1), pole: V(-0.6, -0.8, 0) };
    return flow(new Body(fig), log, {
      palm: soft(fig), floor: F, feet: { on: { x: 0.07, z: 0, yaw: 2 } }, hands: {},
      keys: [
        { ...IN, place: { knee: 88, com: 0, pitch: 40 }, spine: [0, -1, -2, -3, -3], neck: [-3, -3, -3], girdle: [2, 4], feet: ['on', 0], hands: HIGH, reach: { over } },
        { ...OUT, ...TALL, hands: SIDE, reach: { over } },
      ],
      levels: { quadriceps: 1, gluteus_maximus: 0.8, lower_back: 0.5, front_deltoids: 0.4, calves: 0.3 }, gear: () => [yogaMat(0.05)],
    });
  },

<<<<<<< HEAD
  // Живот к бёдрам, голова свободно висит, ладони у стоп. Выход — подъём в стойку, кисти поднимаются вдоль ног
  'standing-forward-bend': (fig, log) => {
    const over = V(-0.22, 1.0, 0.35);
    return flow(new Body(fig), log, {
      palm: openHand(fig, { spread: 0 }, log), floor: F, feet: { on: { x: 0.085, z: 0, yaw: 4 } }, hands: { mat: { x: 0.2, z: 0.09, yaw: 4, pole: V(-0.6, 0, -0.8) } },
      keys: [
        { ...IN, dur: 2.8, place: { knee: 11, com: 0.03, pitch: 110 }, spine: [11, 12, 12, 10, 8], neck: [4, 3, 3], girdle: [4, 0], feet: ['on', 0], hands: 'mat', reach: { line: true, turn: [0.45, 0.97], over } },
        { ...OUT, dur: 2.8, ...TALL, hands: SIDE, reach: { line: true, turn: [0.03, 0.55], over } },
      ],
      levels: { hamstring: 1, lower_back: 0.6, calves: 0.5, gluteal: 0.4 }, gear: () => [yogaMat(0.1)],
    });
  },
=======
  'standing-forward-bend': forwardBend,
>>>>>>> worktree-agent-a7ce5bcf267f519bd

  // Глубокий присед: пятки на полу, локти изнутри раздвигают колени, ладони вместе. Выход — подъём, ладони у груди
  'garland-pose': (fig, log) => {
    const pray = (y, z) => ({ at: V(-0.0304, y, z), fingers: V(0, 1, 0.1), palm: V(1, 0, 0), pole: V(-1, -0.25, 0) });
    return flow(new Body(fig), log, {
      palm: openHand(fig, { spread: -9 }, log), floor: F, feet: { on: { x: 0.2, z: 0, yaw: 32 } }, hands: {},
      keys: [
        { ...IN, dur: 2.4, place: { knee: 138, com: 0, pitch: 34 }, spine: [4, 2, 0, -3, -4], neck: [-5, -5, -5], girdle: [2, -2], feet: ['on', 0], knees: 6, hands: pray(1.2, 0.3) },
        { ...OUT, dur: 2.4, place: { knee: 5, com: 0, pitch: 0 }, spine: [0, 0, 0, -1, -1], neck: [0, 0, 0], girdle: [0, -2], feet: ['on', 0], knees: 0, hands: pray(1.17, 0.295) },
      ],
      levels: { abductors: 1, gluteus_maximus: 0.8, quadriceps: 0.5, lower_back: 0.4, soleus: 0.4 }, gear: () => [yogaMat(0.05)],
    });
  },

  'low-lunge': lowLunge,
  'warrior-three': warriorThree,
  'side-angle-pose': sideAngle,
  'half-moon-pose': halfMoon,
};
