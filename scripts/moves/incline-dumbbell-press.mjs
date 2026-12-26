// Жим гантелей на наклонной скамье: спинка 30°, внизу гантели по бокам от верха груди, вверху сходятся над плечами.
import { tempo } from './lib/kit.mjs';
import { dumbbellPress } from './lib/lying.mjs';
import { INCLINE, SITTING } from './incline-bench-press.mjs';

export const solveMove = (fig, log = console.log) => dumbbellPress(fig, log, {
  bench: INCLINE, kg: 16, handle: 0.0165,
  tech: {
    ...SITTING,
    low: { y: 0.945, z: 0.115 }, // внизу рукояти на уровне верха груди, м
    over: 0.03, together: 0.165, turn: [30, 10], lockout: 9, wrist: -14, slant: 10,
    start: { flexion: -20, abduction: 50, rotation: 10 },
  },
  rhythm: tempo([{ id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.6 }]),
  levels: { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.55, pectoralis_major_abdominal: 0.3, triceps: 0.45, deltoid_anterior: 0.55 },
});
