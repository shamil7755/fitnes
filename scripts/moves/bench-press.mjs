// Жим штанги лёжа: техника задаётся числами, углы суставов подбирает расчёт (lib/lying.mjs).
import { tempo } from './lib/kit.mjs';
import { barbellPress } from './lib/lying.mjs';

export const FLAT = { top: 0.43, width: 0.29, length: 1.2, thick: 0.075, from: -0.42 };
/** Опора на прямой скамье — общая для всех упражнений на ней. */
export const LYING = {
  retract: [-14, -10], // лопатки сведены: внизу и наверху, °
  depress: -6,         // и опущены
  arch: [-3, -5, -6, -5, -2], // естественный прогиб
  sink: { hips: 0.012, back: 0.012, head: 0.004, foot: 0.002 }, // насколько мягкие ткани вдавлены в лавку, м
  feet: { x: 0.31, z: 0.80, yaw: 27 }, // стопы целиком на полу, голени почти отвесно
};

export const solveMove = (fig, log = console.log) => barbellPress(fig, log, {
  bench: FLAT, plates: [20, 10], rack: { width: 1.12, z: -0.3, below: 0.09 }, free: false,
  tech: {
    ...LYING,
    touch: 0.135,     // гриф касается груди на столько ниже линии плеч (низ груди), м
    over: 0.015,      // наверху гриф почти над плечевыми суставами
    lockout: 8,       // наверху локти выпрямлены, но не «в замок», °
    wrist: -20,       // кисть чуть отогнута: гриф над костями предплечья, °
    slant: 12,        // гриф лежит в ладони чуть наискось: так запястье меньше заломлено, °
  },
  rhythm: tempo([{ id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.35 }, { id: 'top', dur: 0.6 }]),
  levels: { chest: 1, triceps: 0.45, deltoid_anterior: 0.45 },
});
