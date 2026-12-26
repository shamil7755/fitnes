// Жим штанги на наклонной скамье: спинка 30°, гриф касается верха груди и уходит вверх почти отвесно.
import { tempo } from './lib/kit.mjs';
import { barbellPress } from './lib/lying.mjs';
import { LYING } from './bench-press.mjs';

/** Наклонная скамья: top — высота сгиба, tilt — наклон спинки, rise — передний край сиденья чуть приподнят, °. */
export const INCLINE = { top: 0.43, width: 0.29, thick: 0.075, tilt: 30, back: 0.9, seat: 0.36, rise: 10 };
export const SITTING = { ...LYING, sink: { ...LYING.sink, seat: 0.018 }, feet: { x: 0.29, z: 0.87, yaw: 24 } };

export const solveMove = (fig, log = console.log) => barbellPress(fig, log, {
  bench: INCLINE, plates: [20], rack: { width: 1.12, z: -0.36, below: 0.08 },
  tech: {
    ...SITTING,
    touch: 0.115,     // гриф касается верха груди, м вперёд от плечевых суставов
    over: 0.03,       // наверху — над плечевыми суставами
    lockout: 8, wrist: -20, slant: 12, rise: 0.45,
    start: { flexion: -20, abduction: 50, rotation: 10 },
  },
  rhythm: tempo([{ id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.6 }]),
  levels: { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.55, pectoralis_major_abdominal: 0.3, triceps: 0.45, deltoid_anterior: 0.55 },
});
