// Жим гантелей лёжа: внизу гантели по бокам от груди, вверху сходятся над грудью и почти касаются.
import { tempo } from './lib/kit.mjs';
import { dumbbellPress } from './lib/lying.mjs';
import { FLAT, LYING } from './bench-press.mjs';

export const solveMove = (fig, log = console.log) => dumbbellPress(fig, log, {
  bench: FLAT, kg: 20, handle: 0.0165,
  tech: {
    ...LYING,
    low: { y: 0.7, z: 0.125 }, // внизу рукояти на уровне груди, чуть ниже линии плеч, м
    over: 0.015,      // вверху — над плечевыми суставами
    together: 0.172,  // вверху от середины до рукояти: между гантелями остаётся несколько сантиметров, м
    turn: [32, 10],   // рукояти развёрнуты: внизу и вверху, ° (0 — в одну линию, 90 — ладони друг к другу)
    lockout: 9, wrist: -14, slant: 10,
  },
  rhythm: tempo([{ id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.6 }]),
  levels: { chest: 1, triceps: 0.45, deltoid_anterior: 0.45 },
});
