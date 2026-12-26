// Жим от груди в тренажёре: рукояти на высоте середины груди, спина прижата к спинке.
import { chestPress } from './lib/seated.mjs';
import { tempo } from './lib/kit.mjs';
import { SEAT, SITTING } from './pec-deck.mjs';

const TECH = {
  ...SITTING,
  handle: 0.0165, slant: 14, wrist: -12, depress: -4,
  scapula: [-10, 4],
  axle: { y: 1.63, z: 0.27 }, // ось рычагов: выше головы и чуть впереди
  low: -0.13,                 // рукоять ниже плеч: на высоте середины груди
  start: 0.17,                // у груди рукоять здесь (z)
  lift: -0.02, lockout: 12,       // локоть за рукоятью, чуть ниже; руки почти прямые
};
const RHYTHM = tempo([{ id: 'up', dur: 1.4 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.3 }]);

export const solveMove = (fig, log = console.log) => chestPress(fig, log, { seat: SEAT, tech: TECH, rhythm: RHYTHM, levels: { chest: 1, triceps: 0.45, deltoid_anterior: 0.45 } });
