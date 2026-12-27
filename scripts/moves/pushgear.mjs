// Отжимания с опорой и снарядами: блоки, параллетсы, гантели, гиря, блин на спине, фитбол, гриф на высоте, скамья, стена; подъёмы с предплечий на ладони.
import { MAT, Prone, V, elbow, lerp, palm, placed } from './lib/pushfloor.mjs';
import { round } from './lib/kit.mjs';
import { mat } from './lib/pushups.mjs';
import { openHand } from './lib/hands.mjs';
import { dip, handle, over } from './lib/pushgear.mjs';

const WORK = { chest: 1, triceps: 0.5, deltoid_anterior: 0.5, abs: 0.25 };
const KNURL = 0.0165;

export const moves = {
  // Ладони на блоках: грудь проходит между ними ниже ладоней
  'n1490': (fig, log) => {
    const H = palm(fig, log, 10), top = MAT + 0.1, b = new Prone(fig, { hand: H }), spot = placed(H, 0.33, 1.125, top), c = spot.p.clone().addScaledVector(H.ahead, 0.082);
    return dip(b, log, {
      spot, low: (o) => o.gapOf() - 0.05, how: { straight: elbow(38), bent: elbow(42, 0.75) }, levels: WORK,
      gear: (o) => [mat(o, { from: -0.12, width: 1.06 }), { kind: 'pushblocks', x: round(-c.x), z: round(c.z), width: 0.24, depth: 0.3, height: round(top - MAT), floor: MAT, turn: 0 }],
    });
  },

  // Параллельные рукояти, ладони друг к другу, локти идут назад вдоль тела
  'n1162': (fig, log) => {
    const r = 0.019, H = handle(fig, log, { r, axis: V(0, 0, -1), tilt: 24 }), b = new Prone(fig, { hand: H }), y = MAT + 0.105, z = 1.1, spot = H.on(V(-0.25, y, z));
    return dip(b, log, {
      spot, low: (o) => o.gapOf() - 0.065, how: { straight: elbow(18), bent: elbow(16, 0.75) }, levels: { ...WORK, abs: 0.35 },
      gear: (o) => [mat(o, { from: -0.12 }), { kind: 'parallettes', x: 0.25, z, y: round(y), length: 0.36, r, floor: MAT }],
    });
  },

  // Гантели стоят на полу гранями, рукояти чуть развёрнуты: локти уходят назад и в стороны
  'n1068': (fig, log) => {
    const H = handle(fig, log, { r: KNURL, axis: V(-0.35, 0, -1), tilt: 24 }), b = new Prone(fig, { hand: H }), spot = H.on(V(-0.3, MAT + 0.071, 1.14));
    b.grasp(H.own);
    return dip(b, log, {
      spot, low: (o) => o.gapOf() - 0.05, how: { straight: elbow(38), bent: elbow(42, 0.75) }, levels: WORK, tracks: (o) => ({ grip: o.grip('r', o.world()) }),
      gear: (o) => [mat(o, { from: -0.12, width: 1 }), { kind: 'dumbbells', kg: 20, r: KNURL, spin: o.upright('r') }],
    });
  },

  // Обе ладони — на верхней голове одной гантели, стоящей на полу торцом; локти прижаты
  'n177': (fig, log) => {
    const kg = 24, tall = 0.128 + 2 * 0.097, top = MAT + tall, dir = V(0.42, 0, 1), z = 1.05;
    // кисти сходятся углом; пальцы свешены через край головы и от пясти чуть отведены наружу, большие лежат вдоль ладоней: руки не заходят друг за друга
    const H = openHand(fig, { spread: 1, curl: [6, 45, 22], thumb: { thumb_01: { flexion: 0, abduction: -22, rotation: 4 }, thumb_02: { flexion: 28 }, thumb_03: { flexion: 6 } } }, log), b = new Prone(fig, { hand: H });
    for (const f of ['index', 'middle', 'ring', 'little']) H.fingers[`${f}_01`].spread += 15;
    const spot = { p: V(-0.082, top - 0.002 + H.lift, z), q: H.turn(V(0, 1, 0), dir), ahead: dir.clone().normalize() }, bell = [0, round(MAT + tall / 2), round(z + 0.05), 0, 0, round(Math.SQRT1_2, 1e5), round(Math.SQRT1_2, 1e5)];
    return dip(b, log, {
      spot, soles: [52, 60], from: [0.56, 0.86], low: (o) => over(o, top) - 0.045, how: { straight: elbow(56), bent: elbow(46, 0.75) }, blades: [-2, 20], levels: { triceps: 1, chest: 0.6, deltoid_anterior: 0.5, abs: 0.35 },
      tracks: () => ({ bell }), gear: (o) => [mat(o, { from: -0.12 }), { kind: 'dumbbell', kg, r: KNURL }],
    });
  },
};
