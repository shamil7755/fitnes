// Сведение рук в тренажёре «бабочка»: плечи параллельны полу, локти чуть согнуты и не меняют угол.
import { pecDeck } from './lib/seated.mjs';
import { tempo } from './lib/kit.mjs';

/** Сиденье и спинка: top — высота сиденья, tilt — наклон спинки к полу, °, rise — подъём переднего края сиденья, °. */
export const SEAT = { top: 0.41, width: 0.3, thick: 0.07, tilt: 85, back: 0.7, seat: 0.36, rise: 0 };
export const SITTING = {
  sink: { hips: 0.012, back: 0.008, seat: 0.02, foot: 0.002 }, spine: [-1, -1, 0, 1, 1], neck: -4,
  feet: { x: 0.2, z: 0.43, yaw: 14 },
};
const TECH = {
  ...SITTING,
  handle: 0.0165, slant: 20, wrist: -6, depress: -4,
  scapula: [-10, 8],      // лопатки: руки в стороны — сведены, руки вместе — чуть вперёд
  pivot: { x: 0.158, z: 0.03 }, // ось рычага над плечевым суставом
  low: -0.022,            // середина рукояти чуть ниже плеч
  elbow: 24, drop: 0.12,  // сгиб локтя и насколько локоть смотрит вниз
  open: 84, gap: 0.05,    // руки в стороны, °; рукояти вместе — от середины, м
};
const RHYTHM = tempo([{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.8 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.3 }]);

export const solveMove = (fig, log = console.log) => pecDeck(fig, log, { seat: SEAT, tech: TECH, rhythm: RHYTHM, levels: { chest: 1, deltoid_anterior: 0.4 } });
