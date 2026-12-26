// Кроссовер на верхних блоках: шаг вперёд от башен, корпус чуть наклонён, руки сводятся вниз перед собой.
import { crossover } from './lib/standing.mjs';
import { tempo } from './lib/kit.mjs';

const TECH = {
  handle: 0.0165, slant: 22, wrist: -4, depress: -4,
  lean: 14, spine: [1, 1, 1, 0, -1], neck: -6, scapula: [-10, 10],
  hip: 0.85, // тазобедренные суставы над полом: колени мягкие
  feet: { _r: { x: 0.12, z: -0.3, yaw: 16, knee: 14 }, _l: { x: 0.11, z: 0.1, yaw: 8, knee: 24 } },
  elbow: 27,                          // сгиб локтя всю дорогу один
  open: [-0.97, -0.02, 0.1],          // руки в стороны, кисти на высоте плеч
  together: { y: -0.27, z: 0.51 }, gap: 0.055, // руки вместе: ниже плеч и перед собой, кисти почти касаются
  pole: [[0, 0.1, -1], [-1, 0.1, -0.2]],            // локти: в стороны — смотрят назад, вместе — наружу
};
const RHYTHM = tempo([{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.8 }, { id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.3 }]);

export const solveMove = (fig, log = console.log) => crossover(fig, log, {
  tech: TECH, rhythm: RHYTHM, pulley: { x: 1.13, y: 1.96, z: -0.2 },
  levels: { pectoralis_major_abdominal: 1, pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.45, deltoid_anterior: 0.4 },
});
