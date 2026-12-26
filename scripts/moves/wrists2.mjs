// Предплечья, часть вторая: сгибания и разгибания запястий на бёдрах, на скамье, на блоке и за спиной.
import { V, rad, round, tempo } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { onThigh, stand } from './lib/base.mjs';
import { barEnd, shortest } from './lib/cable.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { onLap, wristCurl } from './lib/wrists-lap.mjs';
import { behind, hinge, onPad, wristMove } from './lib/wrists2-hold.mjs';
import { STANCE } from './biceps.mjs';

/** Кисть: короткое движение, наверху — пауза. */
const WRIST = [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.2 }];
const FLEXORS = { flexor_carpi_radialis: 1, palmaris_longus: 1, flexor_carpi_ulnaris: 1, flexor_digitorum_superficialis: 1 };
const EXTENSORS = { extensor_carpi_radialis_longus: 1, extensor_carpi_radialis_brevis: 1, extensor_carpi_ulnaris: 1, extensor_digitorum: 1 };
const right = (levels) => Object.fromEntries(Object.entries(levels).map(([k, v]) => [k + '@r', v]));

// ---------- сидя, предплечья на бёдрах: посадка та же, что в wrists.mjs ----------
const SEAT = 0.43, FRONT = 0.1;
const BENCH = { kind: 'bench', top: SEAT, width: 0.28, length: 1.1, thick: 0.08, from: -0.55, alone: true, at: [0, round(FRONT - 0.14), 90] };
const LAP = { seat: SEAT, front: FRONT, feet: { x: 0.22, z: 0.42, yaw: 13 }, spine: [4, 5, 5, 5, 4], neck: [-6, -6, -6] };
const bells = (fig, log) => new Body(fig, { ...gripFor(fig, KNURL, 10, log), slant: 10 });

/** Одна рука работает на своём бедре, другая лежит ладонью на втором. */
function oneArm(fig, log, { lap, range, levels }) {
  const b = bells(fig, log), L = onLap(b, { ...LAP, ...lap }, log);
  onThigh(b, 'l', { k: 0.72, up: V(0.15, 1, 0), pole: V(1, 0.1, -0.6), slant: 0 }, log);
  return wristMove(b, log, { hand: L.hand, range, rhythm: tempo(WRIST), levels: right(levels), what: 'one', gear: (body, frames) => [...dumbbells(8, { only: 'r' })(body, frames), BENCH] });
}

/** Сидя вплотную к нижнему блоку: трос круто уходит вниз, поэтому груз поднимается весь путь кисти вверх (от дальней стойки он ниже всего посередине). */
const LOW = { kind: 'column', z: 0.9, pulley: 0.15, r: 0.0145 };

// ---------- на коленях, предплечья на скамье ----------
const PAD = { top: 0.43, width: 0.28, length: 1.1, thick: 0.08 };
const KNEEL = { mat: 0.012, thigh: 38, lean: 34, half: 0.12, spine: [3, 4, 5, 5, 4], neck: [-8, -8, -8], bench: PAD, girdle: { protraction: 8, elevation: 2 } };

const onBench = (fig, log, { b, up, set, range, gear, what }) => {
  const P = onPad(b, { ...KNEEL, up, ...set }, log);
  return wristMove(b, log, { hand: P.hand, range, rhythm: tempo(WRIST), levels: up ? FLEXORS : EXTENSORS, what, spinBy: up ? -1 : 1, gear: (body, frames) => [...gear(body, frames), ...P.gear], near: [({ hold }) => `рукоять от края скамьи ${((hold.z - P.far) * 100).toFixed(1)} см`] });
};

export const moves = {
  // Две гантели, ладони вниз: кисти поднимает тыльная сторона предплечий
  'dumbbell-wrist-extension': (fig, log) => wristCurl(fig, log, {
    b: bells(fig, log), lap: { ...LAP, up: false, wrist: [0.2, 0.03], elbow: 0.175, slope: 21, press: 0.008, free: 11 }, range: [44, -50],
    rhythm: tempo(WRIST), levels: EXTENSORS, bar: false, gear: (b, frames) => [...dumbbells(8)(b, frames), BENCH],
  }),

  'one-arm-wrist-extension': (fig, log) => oneArm(fig, log, { lap: { up: false, wrist: [0.2, 0.03], elbow: 0.175, slope: 21, press: 0.008, free: 11 }, range: [44, -50], levels: EXTENSORS }),
  'one-arm-wrist-curl': (fig, log) => oneArm(fig, log, { lap: { up: true, wrist: [0.21, 0.025], elbow: 0.18, slope: 26, free: 11 }, range: [-50, 46], levels: FLEXORS }),

  'bench-dumbbell-wrist-extension': (fig, log) => onBench(fig, log, { b: bells(fig, log), up: false, set: { wrist: [0.2, 0.045], elbow: 0.19, slope: 4, free: 11 }, range: [44, -50], what: 'grips', gear: dumbbells(8) }),
  'bench-dumbbell-wrist-curl': (fig, log) => onBench(fig, log, { b: bells(fig, log), up: true, set: { wrist: [0.2, 0.045], elbow: 0.19, slope: 4, free: 11 }, range: [-50, 46], what: 'grips', gear: dumbbells(8) }),
  // Полная штанга: блины проходят снаружи скамьи
  'bench-barbell-wrist-extension': (fig, log) => onBench(fig, log, { b: new Body(fig, { slant: 16 }), up: false, set: { wrist: [0.195, 0.035], elbow: 0.18, slope: 4 }, range: [44, -50], gear: () => [{ kind: 'barbell', plates: [2.5] }] }),
  'bench-barbell-wrist-curl': (fig, log) => onBench(fig, log, { b: new Body(fig, { slant: 14 }), up: true, set: { wrist: [0.205, 0.035], elbow: 0.185, slope: 4 }, range: [-50, 46], gear: () => [{ kind: 'barbell', plates: [5] }] }),

  // Узкий хват за прямую рукоять: колени и кисти близко друг к другу
  'cable-wrist-curl': (fig, log) => {
    const b = new Body(fig, { slant: 14 }), C = { ...LOW, hold: 'bar', width: 0.38 };
    const L = onLap(b, { ...LAP, feet: { x: 0.12, z: 0.42, yaw: 5 }, up: true, wrist: [0.1, 0.02], elbow: 0.14, slope: 26 }, log);
    return wristMove(b, log, { hand: L.hand, range: [-50, 46], rhythm: tempo(WRIST), levels: FLEXORS, what: 'grips', gear: (body, frames) => [{ ...C, rope: shortest(C, frames.map((f) => barEnd(C, body.hand('r', f.world).hold))) }, BENCH] });
  },
  // Хват за внешние скосы плавно изогнутой рукояти, на ширине плеч
  'seated-cable-wrist-curl': (fig, log) => {
    const b = new Body(fig, { slant: 16 }), G = { x: 0.205, y: -0.0163, slope: 0.25 }, lap = { ...LAP, up: true, wrist: [0.208, 0.02], elbow: 0.198, slope: 26 }, cant = Math.atan(G.slope) / rad(1);
    onLap(b, lap, log);
    const hand = hinge(b, { up: true, slope: lap.slope, cant });
    /** Середина рукояти: рука держит её на скосе, где она отклонена от середины на G.y. */
    const mid = ({ hold, dir }) => hold.clone().addScaledVector(dir.clone().setX(0).normalize(), G.y).setX(0);
    const C = { ...LOW, kind: 'ezcolumn', wave: G.y };
    return wristMove(b, log, { hand, range: [-50, 46], rhythm: tempo(WRIST), levels: FLEXORS, what: 'grips', gear: (body, frames) => [{ ...C, rope: shortest(C, frames.map((f) => barEnd(C, mid(body.hand('r', f.world))))) }, BENCH] });
  },

  // Штанга за спиной: ладони смотрят назад, гриф идёт дугой назад и вверх
  'behind-back-wrist-curl': (fig, log) => {
    const b = stand(new Body(fig, { slant: 12 }), { ...STANCE, feet: { x: 0.15, z: 0, yaw: 10 }, hip: 0.866, lean: 2, load: [[0.35, V(0, 0.8, -0.2)]] }, log), range = [-10, 50];
    const { hand } = behind(b, { side: 0.12, bend: 8, half: 0.22, turn: range[0], clear: 0.006 }, log);
    return wristMove(b, log, { hand, range, rhythm: tempo(WRIST), levels: FLEXORS, spinBy: 1, gear: () => [{ kind: 'barbell', plates: [10] }] });
  },
};
