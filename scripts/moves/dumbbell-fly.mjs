// Разводка гантелей лёжа: локти чуть согнуты, руки открываются по широкой дуге, ладони смотрят друг на друга.
import { tempo } from './lib/kit.mjs';
import { fly } from './lib/lying.mjs';
import { FLAT, LYING } from './bench-press.mjs';

export const solveMove = (fig, log = console.log) => fly(fig, log, {
  bench: FLAT, kg: 12, handle: 0.0165,
  tech: {
    ...LYING,
    open: [87, -10],     // рука от отвеса: внизу почти вровень со скамьёй, вверху гантели сходятся, °
    line: [0.075, 0.05], // рукояти на линии груди, чуть ниже плеч: внизу и вверху, м
    elbow: [38, 27],     // сгиб локтя почти не меняется, °
    turn: [-5, 3],       // ладони друг к другу, рукояти вдоль тела, °
    wrist: -6, slant: 14,
  },
  // начинается с раскинутых рук: на картинке в списке разводку не спутать с жимом
  rhythm: tempo([{ id: 'up', dur: 1.7 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.3 }]),
  levels: { chest: 1, deltoid_anterior: 0.45 },
});
