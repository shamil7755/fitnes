// Разгибание и сгибание ног в тренажёрах: ось рычага — на линии коленей (lib/curls-legs.mjs).
import { V, tempo } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { prone, seated } from './lib/curls-legs.mjs';

/** Повтор начинается с конца усилия: ноги прямые в разгибании, колени согнуты в сгибании. */
const FROM_TOP = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.35 }];
const GRIP = 0.0155; // рукояти у сиденья, м
/** Посадка в тренажёрах сидя: спина прижата к спинке, кисти на рукоятях по бокам сиденья, локти чуть согнуты. */
const SEATED = {
  sink: { hips: 0.012, back: 0.01, seat: 0.018 }, spine: [-1, -1, 0, 1, 1], neck: 1, thigh: 0,
  hand: { x: 0.238, ahead: 0.1, up: 20, elbow: 36, r: GRIP, twist: 0, wrist: 0, girdle: [-4, -5] },
};
const SEAT = { top: 0.56, width: 0.33, thick: 0.07, tilt: 77, back: 0.68, rise: 5 };
const QUADS = { rectus_femoris: 1, vastus_lateralis: 1, vastus_medialis: 1, vastus_intermedius: 1 }, HAMS = { hamstring: 1, gastrocnemius_medial: 0.35, gastrocnemius_lateral: 0.35 };
const sitter = (fig, log) => { const slant = 8; return new Body(fig, { ...gripFor(fig, GRIP, slant, log), slant }); };

export const moves = {
  // Бёдра лежат на сиденье, валик — на низу голени спереди
  'leg-extension': (fig, log) => seated(sitter(fig, log), log, {
    ...SEATED, seat: SEAT, bend: [96, 6], foot: [2, 8], edge: 0.125, roller: { at: 0.315, r: 0.05, press: 0.01, front: true },
    rhythm: tempo(FROM_TOP), levels: QUADS,
  }),

  // Валик под низом икр, бёдра сверху держит подушка
  'seated-leg-curl': (fig, log) => seated(sitter(fig, log), log, {
    ...SEATED, seat: SEAT, curl: true, bend: [8, 106], foot: [4, 10], edge: 0.15, roller: { at: 0.32, r: 0.05, press: 0.01, front: false },
    hold: { at: 0.085, deep: 0.13, press: 0.009 }, rhythm: tempo(FROM_TOP), levels: HAMS,
  }),

  // Грудь, живот и бёдра лежат на скамье, колени чуть за её краем, валик — над пятками
  'lying-leg-curl': (fig, log) => prone(sitter(fig, log), log, {
    top: 0.68, slope: [10, 9], sink: [0.014, 0.014], width: [0.27, 0.37], thick: 0.07, edge: [0.035, 0.07], spine: [0, 0, 0, 0, 0], neck: [-6, -6, -6],
    bend: [6, 120], foot: [2, 8], roller: { at: 0.32, r: 0.05, press: 0.01, front: false },
    hand: { x: 0.205, ahead: 0.12, up: 34, elbow: 64, r: GRIP, twist: 0, wrist: 0, girdle: [0, -2], pole: V(-0.6, 0, -0.8) },
    rhythm: tempo(FROM_TOP), levels: HAMS,
  }),
};
