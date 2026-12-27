// Жим гантелей и гирь: одной рукой, без опоры ногами, разными хватами, на наклонной скамье, на полу, в мостике и стоя.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Y, Z, elbowTo } from './lib/body.mjs';
import { inclineGear, onBench } from './lib/base.mjs';
import { T } from './lib/bridges-floor.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { handleAxis, onFloor, plumb, toFloor } from './lib/presses.mjs';
import { palmDown } from './lib/still-chest.mjs';
import { matGear } from './lib/supine.mjs';
import { flat, holding, lift, person } from './lib/barbench.mjs';
import { acrossBench, aside, bellOn, inBridge, legAcross, legsHigh, onPalms, right, rolled, turns, turnsHigh, upAndIn } from './lib/dbbench.mjs';
import { layLeg } from './stretch2.mjs';
import { MAT } from './posterior.mjs';
import { FLAT, LYING } from './bench-press.mjs';
import { INCLINE, SITTING } from './incline-bench-press.mjs';

/** Повтор начинается там, где вариант узнаётся лучше всего. */
const from = (id, list) => { const i = list.findIndex((p) => p.id === id); return tempo([...list.slice(i), ...list.slice(0, i)]); };
const EVEN = [{ id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.35 }, { id: 'top', dur: 0.55 }];
/** Опускание вдвое дольше подъёма, наверху пауза в секунду. */
const SLOW = [{ id: 'down', dur: 2.6 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 1.0 }];
const CHEST = { chest: 1, triceps: 0.45, deltoid_anterior: 0.45 }, TRICEPS = { triceps: 1, chest: 0.55, deltoid_anterior: 0.45 };
const UPPER = { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.6, pectoralis_major_abdominal: 0.3, triceps: 0.5, deltoid_anterior: 0.55 };
const OVERHAND = { u: V(-0.8, -0.3, 0.5).normalize(), m: V(0, 1, 0.1), bend: 95, twist: -90 }, UNDERHAND = { u: V(-0.4, -0.25, 0.88).normalize(), m: V(0, 1, 0.2), bend: 100, twist: 90 };
const NEUTRAL = { u: V(-0.6, -0.25, 0.75).normalize(), m: V(0, 1, 0), bend: 95, twist: 0 }, FLOORED = { u: V(-0.75, 0, 0.6).normalize(), m: V(0, 1, 0), bend: 95, twist: 0, y: 0.42 };
/** Локти ближе к корпусу: pole — куда они смотрят, если глядеть вдоль руки. */
const near = (pole, k = 40, side = 0.4) => (h, u) => [plumb(h, u) * side, ...elbowTo(h, pole, k)];
const PALMS_UP = { supination: [-175, 20], deviation: [-28, 32] };
const BENCH = { kind: 'bench', ...FLAT, alone: true }, F = 0.012;
/** Человек с гантелями (рукоять 33 мм) на наклонной скамье. */
const inclined = (fig, slant, log, S = INCLINE, feet = SITTING.feet) => onBench(person(fig, slant, { r: KNURL }, log), { bench: S, sink: SITTING.sink, spine: SITTING.arch, feet }, log);
const mat = (b, { z = -0.08, ...more } = {}) => matGear(round(b.hips().z + z), { width: 1, length: 1.9, thick: F, ...more });
/** Жим гири с пола: ладонь внизу к середине тела, наверху — к ногам. */
const KETTLE = { one: true, from: FLOORED, low: { x: null, z: 0.18, until: toFloor(F) }, high: { x: 0.18, z: 0.03 }, axis: (u) => handleAxis(lerp(86, 28, u)), wrist: 0, stiff: 4, lockout: 9 };
const kettle = (b, kg = 16) => ({ track: () => ({ kettleR: bellOn(b, 'r', kg) }), bell: { kind: 'floorbells', kg, tracks: ['kettleR'] } });

export const moves = {
  // Одна гантель, другая рука в стороне держит равновесие
  'n513': (fig, log) => {
    const b = aside(flat(person(fig, 10, { r: KNURL }, log), log));
    return lift(b, log, {
      one: true, from: { ...OVERHAND, y: 0.72 }, low: { x: null, z: 0.125, y: 0.7 }, high: { x: 0.18, z: 0.015 }, axis: (u) => handleAxis(lerp(32, 10, u)), wrist: -14, lockout: 9, grips: 'r',
      rhythm: from('top', SLOW), levels: right(CHEST, { obliques: 0.3 }), gear: ({ frames }) => [BENCH, ...dumbbells(20, { only: 'r' })(b, frames)],
    });
  },

  // Прямые ноги подняты вверх: упереться ими нельзя
  'n1310': (fig, log) => {
    const b = legsHigh(person(fig, 10, { r: KNURL }, log), {}, log);
    return lift(b, log, {
      from: { ...OVERHAND, y: 0.72 }, low: { x: null, z: 0.125, y: 0.7 }, high: { x: 0.17, z: 0.015 }, axis: (u) => handleAxis(lerp(32, 10, u)), wrist: -14, lockout: 9, grips: 'r',
      rhythm: from('touch', EVEN), levels: { ...CHEST, abs: 0.3 }, gear: ({ frames }) => [BENCH, ...dumbbells(16)(b, frames)],
    });
  },

  // Ладони смотрят к голове, локти у корпуса
  'n1341': (fig, log) => {
    const b = flat(person(fig, 10, { r: KNURL, lim: PALMS_UP }, log), log);
    return lift(b, log, {
      from: { ...UNDERHAND, y: 0.76 }, low: { x: 0.25, z: 0.21, y: 0.735 }, high: { x: 0.18, z: 0.035 }, axis: () => handleAxis(162), elbow: near(V(-0.15, -0.7, 0.7)), back: 1.4, wrist: -10, lockout: 9, grips: 'r',
      rhythm: from('touch', EVEN), levels: { ...UPPER, pectoralis_major_sternocostal: 0.8, pectoralis_major_abdominal: 0.5 }, gear: ({ frames }) => [BENCH, ...dumbbells(16)(b, frames)],
    });
  },

  // Локти скользят вдоль рёбер, гантели всё время параллельны корпусу
  'n1342': (fig, log) => {
    const b = flat(person(fig, 8, { r: KNURL }, log), log);
    return lift(b, log, {
      from: { u: V(-0.2, -0.3, 0.93).normalize(), m: V(0, 1, 0), bend: 95, twist: 0, y: 0.72 }, low: { x: 0.205, z: 0.25, y: 0.7 }, high: { x: 0.15, z: 0.05 }, axis: () => Z, elbow: near(V(-0.12, -1, 0.5)), back: 1.6, wrist: -4, lockout: 9, grips: 'r',
      rhythm: from('touch', EVEN), levels: TRICEPS, gear: ({ frames }) => [BENCH, ...dumbbells(16)(b, frames)],
    });
  },

  // Поперёк скамьи на верхе спины, одна гантель стоит на двух ладонях
  'n172': (fig, log) => {
    const b = person(fig, 0), G = acrossBench(b, { tilt: 30, feet: { x: 0.19, z: 0.76, yaw: 14 } }, log);
    return onPalms(b, log, {
      size: [0.064, 0.082], low: { z: 0.14, gap: 0.006 }, high: { z: -0.03 }, pole: (u) => V(lerp(-0.5, -0.7, u), lerp(-0.3, 0, u), 1), rhythm: from('touch', EVEN), levels: TRICEPS,
      gear: () => [G, { kind: 'dumbbell', kg: 16, r: KNURL }],
    });
  },

  // Наклонная скамья, ладони друг к другу
  'n341': (fig, log) => {
    const b = inclined(fig, 10, log);
    return lift(b, log, {
      from: { ...NEUTRAL, y: 0.95 }, low: { x: null, z: 0.15, y: 0.93 }, high: { x: 0.13, z: 0.03 }, axis: (u) => handleAxis(lerp(82, 88, u)), wrist: -6, lockout: 9, grips: 'r',
      rhythm: from('touch', SLOW), levels: UPPER, gear: ({ frames }) => [inclineGear(b, INCLINE, { adjust: true }), ...dumbbells(16)(b, frames)],
    });
  },

  // Спинка 45°: внизу плечи параллельны полу, наверху гантели сходятся
  'n1296': (fig, log) => {
    const S = { ...INCLINE, tilt: 45, back: 0.86 }, b = inclined(fig, 10, log, S, { ...SITTING.feet, z: 0.82 }), y = b.joint('upper_arm_r').y + 0.325;
    return lift(b, log, {
      from: { u: V(-0.8, 0, 0.6).normalize(), m: V(0, 1, 0), bend: 92, twist: -60, y }, low: { x: null, z: 0.185, y }, high: { x: 0.165, z: 0.05 }, axis: (u) => handleAxis(lerp(40, 10, u)), wrist: -12, lockout: 9, grips: 'r',
      rhythm: from('touch', EVEN), levels: { ...UPPER, deltoid_anterior: 0.6 }, gear: ({ frames }) => [inclineGear(b, S, { adjust: true }), ...dumbbells(16)(b, frames)],
    });
  },

  // Гантели замерли в нижней половине жима, потом их дожимают
  'n1436': (fig, log) => {
    const b = inclined(fig, 10, log), calm = SITTING.arch;
    return lift(b, log, {
      from: { ...OVERHAND, y: 0.95 }, low: { x: null, z: 0.115, y: 0.945 }, high: { x: 0.165, z: 0.03 }, axis: (u) => handleAxis(lerp(30, 10, u)), wrist: -14, lockout: 9, grips: 'r', rhythm: holding(0.2), levels: UPPER,
      body: (u, t) => { const k = 0.4 * Math.sin((t / 3.4) * Math.PI * 2); b.spine.flexion = [calm[0], calm[1], calm[2] - k, calm[3] - k, calm[4] + k]; },
      gear: ({ frames }) => [inclineGear(b, INCLINE, { adjust: true }), ...dumbbells(16)(b, frames)],
    });
  },

  // Гиря в одной руке: на подъёме кисть разворачивается ладонью к ногам
  'n494': (fig, log) => {
    const b = person(fig, 14, { r: KNURL }, log);
    onFloor(b, { floor: F, feet: { x: 0.16, z: 0.42, y: F, yaw: 8 } }, log);
    const sh = b.joint('upper_arm_l'), { track, bell } = kettle(b);
    palmDown(b, 'l', { x: sh.x + 0.17, z: sh.z + 0.44, floor: F, dir: V(-0.05, 0, 1), pole: V(-1, 0.2, 0) }, log);
    return lift(b, log, { ...KETTLE, rhythm: from('top', EVEN), levels: right(TRICEPS, { 'forearm@r': 0.3 }), track, gear: () => [mat(b), bell] });
  },

  // Правая нога прямая и переброшена через левую, рука в стороне держит опору
  'n413': (fig, log) => {
    const b = person(fig, 14, { r: KNURL }, log);
    rolled(b, { floor: F, twist: 50, chest: 12 }, () => [layLeg(b, 'l', { x: 0.16, bend: 4, roll: 28 }), layLeg(b, 'r', { x: -0.34, bend: 36, roll: -10 })], log);
    out(b, log);
    const { track, bell } = kettle(b);
    return lift(b, log, { ...KETTLE, rhythm: from('top', EVEN), levels: right(CHEST, { 'forearm@r': 0.3, obliques: 0.25 }), track, gear: () => [mat(b, { width: 1.2, z: 0.02 }), bell] });
  },

  // Правое колено согнуто и лежит за серединой тела: корпус повёрнут, рука опускается глубже
  'n263': (fig, log) => {
    const b = person(fig, 14, { r: KNURL }, log);
    rolled(b, { floor: F, twist: 48, chest: 18 }, () => [layLeg(b, 'l', { x: 0.03, bend: 5, roll: 34 }), legAcross(b, { x: 0.2, z: 0.5, floor: F, pole: V(1, 0.5, 0) })], log);
    out(b, log);
    const { track, bell } = kettle(b);
    return lift(b, log, { ...KETTLE, rhythm: from('top', EVEN), levels: right(CHEST, { 'forearm@r': 0.3, obliques: 0.25 }), track, gear: () => [mat(b, { width: 1.2, z: 0.02 }), bell] });
  },

  // Две гири: одна наверху, другая опускается к груди, ладонь поворачивается к ней
  'n15': (fig, log) => {
    const b = person(fig, 14, { r: 0.016 }, log), kg = 12;
    onFloor(b, { floor: F, feet: { x: 0.16, z: 0.42, y: F, yaw: 8 } }, log);
    return turns(b, log, {
      ...KETTLE, one: false, axis: (u) => handleAxis(lerp(86, 16, u)), rhythm: turnsHigh([{ id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.5 }], { first: 1 }), levels: TRICEPS,
      tracks: () => ({ kettleR: bellOn(b, 'r', kg), kettleL: bellOn(b, 'l', kg) }), gear: () => [mat(b), { kind: 'floorbells', kg, tracks: ['kettleR', 'kettleL'] }],
    });
  },

  // Таз поднят до одной линии с плечами и коленями, локоть опускается до пола
  'n1430': (fig, log) => {
    const b = inBridge(person(fig, 10, { r: KNURL }, log), { feet: { x: 0.15, z: 0.86, y: T, yaw: 8 } }, log);
    palmDown(b, 'l', { x: 0.31, z: 0.47, floor: T, dir: V(-0.06, 0, 1), pole: V(-1, -0.2, 0) }, log);
    return lift(b, log, {
      one: true, from: FLOORED, low: { x: null, z: 0.17, until: toFloor(T) }, high: { x: 0.18, z: 0.03 }, axis: (u) => handleAxis(lerp(45, 15, u)), wrist: -10, lockout: 9, grips: 'r',
      rhythm: from('top', EVEN), levels: right(CHEST, { gluteal: 0.35, hamstring: 0.25 }), gear: ({ frames }) => [{ kind: 'mat', ...MAT, width: 0.95, z: 0.39 }, ...dumbbells(16, { only: 'r' })(b, frames)],
    });
  },

  // Стоя: гантель от плеча идёт вверх и к середине, корпус чуть отклоняется в сторону руки
  'n1340': (fig, log) => {
    const b = person(fig, 8, { r: KNURL, lim: PALMS_UP }, log), low = V(-0.01, -0.04, 0.26), high = V(0.08, 0.5, 0.25);
    return upAndIn(b, log, {
      way: (u) => ({ p: low.clone().lerp(high, u).add(V(0, 0, 0.08 * Math.sin(Math.PI * u))), turn: lerp(0, 25, u), tilt: lerp(16, 20, u), pole: V(lerp(-0.2, -0.4, u), -1, 0) }),
      lean: [0, 14], stance: { feet: { x: 0.15, z: 0, yaw: 12 }, hip: 0.87, lean: -1, spine: [-1, -1, -1, 0, 0], neck: [0, 0, 0] }, load: 0.15, girdle: [[0, -2], [12, 4]], wrist: [6, -4], rhythm: from('top', EVEN),
      levels: right({ pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.6, deltoid_anterior: 0.6, triceps: 0.45, biceps: 0.3 }), gear: (frames) => dumbbells(12, { only: 'r' })(b, frames),
    });
  },
};

/** Левая рука лежит на полу в стороне: опора, чтобы корпус не перекатывался. */
function out(b, log) {
  const s = b.joint('upper_arm_l'), a = rad(42);
  palmDown(b, 'l', { x: s.x + 0.44 * Math.sin(a), z: s.z + 0.44 * Math.cos(a), floor: F, dir: V(-0.15, 0, 1), pole: V(-1, 0.25, -0.6) }, log);
}
