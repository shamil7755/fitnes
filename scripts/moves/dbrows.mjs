// Тяги гантелей и гирь: в наклоне, по очереди с пола, лёжа грудью на скамье, одной рукой с опорой, в планке.
import { V, lerp, rad, round, s5 } from './lib/kit.mjs';
import { Body, SIDES, cm, taking, toLine } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { KNURL, dumbbells, elbows } from './lib/elbow.mjs';
import { axisOf } from './lib/row.mjs';
import { bent, rests } from './lib/still-rows.mjs';
import { Girdle, shrug } from './lib/traps-shrug.mjs';
import { LATS, fromTop, held } from './lib/cablats1.mjs';
import { PRONE, oneSide, prone } from './lib/cablats2.mjs';
import { BACK, BENT, alternate, bentRow, clear, flared, handOn, overEdge, sweepBack } from './lib/dbrows.mjs';
import { renegade } from './lib/dbrows-plank.mjs';
import { rowThenShrug } from './lib/dbrows-super.mjs';

const NEUTRAL = V(0.06, 0, -1), BELL = 0.0165;
/** Движение из нескольких ступеней: у каждого отрезка — до какого значения u дойти. */
const stages = (list) => {
  let from = 0;
  const spans = list.map((p, i) => ({ ...p, was: list.at(i - 1).to, a: from, z: (from += p.dur) })), total = round(from);
  return { total, phases: spans.map(({ id, a, z }) => ({ id, from: round(a), to: round(z) })), u(t) { const x = ((t % total) + total) % total, p = spans.find((k) => x < k.z) ?? spans.at(-1); return lerp(p.was, p.to, s5(Math.min(1, (x - p.a) / (p.z - p.a)))); } };
};
/** Наклон, в котором прямые руки как раз достают до снарядов на полу: y — рукоять над полом, x — от середины; высота таза подбирается. */
function toFloor(b, log, { x, y, long = 0.565, hip, ...pose }) {
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: 2 });
  for (let i = 0; i < 6; i++) { bent(b, i > 4 ? log : null, { hip, ...pose }); const s = b.joint('upper_arm_r'); if (i < 5) hip += y + Math.sqrt(long ** 2 - (x - s.x) ** 2) - s.y; }
  log(`таз на ${cm(hip)} см`);
  return b;
}
/** Гантели на полу стоят гранью: поворот вокруг рукояти берётся там, где обе стоят. */
const bells = (kg, spins = {}) => (b, frames, floor = frames[0]) => dumbbells(kg, { spin: b.upright('r', floor.world), spinL: b.upright('l', floor.world), ...spins })(b, frames);

export const moves = {
  // ---------- наклон стоя, две руки ----------
  // Ладони вперёд-вверх: локти идут вплотную к бокам, гантели — к нижним рёбрам
  'n1312': (fig, log) => {
    const b = bent(new Body(fig, held(fig, log, KNURL, 10)), log, { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.79, lean: 68, share: 0.35 }), palmsUp = V(0.88, 0, -0.48);
    const res = bentRow(b, log, { x: -0.258, k: 0.5, up: -0.16, fwd: 0.075, low: [-0.21, 0], mid: [0.5, 0.01], axis: [palmsUp, palmsUp], twist: 85, pole: [V(-0.15, 0, -1), V(-0.22, 1, -0.3)], levels: { ...BENT, biceps_brachii_long: 0.85, biceps_brachii_short: 0.85, brachialis: 0.7 }, gear: (frames) => dumbbells(16)(b, frames) });
    log(`гантели до туловища ${clear(b, res.frames, 'r', /^(pelvis|spine|thigh)/)}`);
    return res;
  },

  // Локти почти прямые и не работают: гантели идут назад вдоль тела до таза
  'n1290': (fig, log) => {
    const b = bent(new Body(fig, held(fig, log, KNURL, 6)), log, { feet: { x: 0.12, z: 0, yaw: 6 }, hip: 0.8, lean: 64, share: 0.2 });
    const res = sweepBack(b, log, { a: [2, 71], side: [0.13, 0.215], rhythm: fromTop({ up: 1.7, top: 0.6, down: 2.1 }), levels: { latissimus_dorsi: 1, teres_major: 0.85, deltoid_posterior: 0.6, triceps_long: 0.5, triceps: 0.4, rhomboids: 0.45, trapezius_middle: 0.45, trapezius_lower: 0.5, lower_back: 0.35 }, gear: (body, frames) => dumbbells(8)(body, frames) });
    log(`гантели до тела ${clear(b, res.frames, 'r', /^(pelvis|spine|thigh)/)}`);
    return res;
  },

  // Лоб на подголовнике стула. Локти в стороны до высоты плеч, потом кисти поворачиваются вверх
  'n1139': (fig, log) => {
    const b = bent(new Body(fig, held(fig, log, KNURL, 14)), log, { feet: { x: 0.14, z: 0, yaw: 8 }, hip: 0.8, lean: 72, neck: [4, 4, 4], share: 0.12 }), r = 0.04;
    const brow = b.surface(b.patch('brow', /^head/, (p, n) => p[1] > 1.56 && p[1] < 1.63 && n[2] > 0.3 && Math.abs(p[0]) < 0.08)), rest = V(0, 0, 0);
    let low = Infinity; for (let i = 0; i < brow.length; i += 3) low = Math.min(low, brow[i + 1]);
    rest.set(0, low - r - 0.05, b.joint('head').z + 0.125);
    for (let i = 0; i < 20; i++) rest.y += toLine(brow, V(-0.12, rest.y, rest.z), V(0.12, rest.y, rest.z)).gap - r + 0.004;
    log(`подголовник: ось ${cm(rest.y)} см, z ${cm(rest.z)}; лицо до него ${cm(toLine(b.surface(b.patch('face', /^head/, (p) => p[1] < 1.55)), V(-0.12, rest.y, rest.z), V(0.12, rest.y, rest.z)).gap - r)} см`);
    const rhythm = stages([{ id: 'hold', dur: 0.6, to: 2 }, { id: 'back', dur: 1.2, to: 1 }, { id: 'mid', dur: 0.3, to: 1 }, { id: 'down', dur: 1.7, to: 0 }, { id: 'touch', dur: 0.35, to: 0 }, { id: 'up', dur: 1.4, to: 1 }, { id: 'top', dur: 0.4, to: 1 }, { id: 'turn', dur: 1.2, to: 2 }]);
    return elbows(fig, log, {
      b, rhythm, grips: 'r', arm: (u) => { const k = Math.min(1, u); for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(8, -12, k), elevation: lerp(2, -2, k) }); return flared(k, { spin: Math.max(0, u - 1) * 97 }); },
      levels: { deltoid_posterior: 1, infraspinatus: 1, teres_minor: 0.9, trapezius_middle: 0.85, rhomboids: 0.8, trapezius_lower: 0.6, deltoid_lateral: 0.5 },
      gear: (body, frames) => [...dumbbells(8)(body, frames), { kind: 'dbrchair', z: round(rest.z), height: round(rest.y), half: 0.2, r }],
    });
  },

  // Две гири перед стопами: к животу обе сразу
  'n840': (fig, log) => {
    const b = bent(new Body(fig, held(fig, log, BELL, 6)), log, { feet: { x: 0.14, z: 0, yaw: 12 }, hip: 0.78, lean: 66, share: 0.4 });
    const res = bentRow(b, log, { x: -0.3, k: 0.6, up: -0.03, fwd: 0.05, low: [-0.25, 0.01], axis: [NEUTRAL, NEUTRAL], gear: () => [{ kind: 'dbrbells', kg: 16 }] });
    log(`гири до тела ${clear(b, res.frames, 'r', /^(pelvis|spine|thigh|shin)/, { half: 0, down: 0.166 })} − 9.6`);
    return res;
  },

  // «Горилла»: широкая низкая стойка, гантели висят между коленями и идут к груди над бёдрами
  'n1343': (fig, log) => {
    const b = bent(new Body(fig, held(fig, log, KNURL, 6)), log, { feet: { x: 0.345, z: 0, yaw: 38 }, hip: 0.66, lean: 57, share: 0.35 });
    return bentRow(b, log, { x: -0.27, k: 0.4, up: 0, fwd: 0.05, low: [-0.165, 0.025], mid: [0.55, 0.042, 0.25], axis: [NEUTRAL, NEUTRAL], rhythm: fromTop({ up: 1.5, top: 0.5, down: 2 }), levels: BENT, gear: (frames) => dumbbells(16)(b, frames) });
  },

  // ---------- по очереди с пола ----------
  // Гири стоят перед стопами: одна у живота, вторую держит прямая рука
  'n18': (fig, log) => {
    const kg = 20, y = 0.27, x = -0.17, b = toFloor(new Body(fig, held(fig, log, BELL, 6)), log, { x, y, hip: 0.76, feet: { x: 0.12, z: 0, yaw: 8 }, lean: 80, neck: [-9, -9, -9], share: 0.2, high: 0.4 });
    return bothWays(b, log, { floor: V(x, y, b.joint('upper_arm_r').z), x: -0.31, k: 0.58, up: -0.05, fwd: 0.05, roll: 6, levels: BENT, gear: () => [{ kind: 'dbrbells', kg }], ball: 0.175 });
  },

  // ---------- одна рука ----------
  // Большая разборная гантель, корпус помогает: внизу правое плечо провисает, наверху корпус приподнят и довёрнут
  'n1319': (fig, log) => {
    const bench = { top: 0.41, width: 0.28, thick: 0.07, tilt: 16, back: 0.8, seat: 0.34, rise: 4 }, b = new Body(fig, held(fig, log, KNURL, 6)), feet = { r: { x: 0.1, z: -0.17, yaw: 14 }, l: { x: 0.14, z: 0.1, yaw: 4 } };
    const ends = [[0.785, 62], [0.792, 55]].map(([hip, lean]) => { stand(b, { feet, hip, lean, spine: [0, 0, -1, -1, -1], neck: [-8, -8, -8], load: [[0.3, V(-0.25, 0.4, 0.2)]] }, log); return { lean, hip: b.hips() }; });
    const trunk = (u) => { b.pitch = lerp(ends[0].lean, ends[1].lean, u); b.spine = { flexion: [0, 0, -1, -1, -1], rotation: lerp(2.2, -3, u) }; b.neck = { flexion: [-8, -8, -8], rotation: lerp(-1.5, 2, u) }; b.hipsAt(ends[0].hip.clone().lerp(ends[1].hip, u)); return b.steps(feet); };
    Object.assign(b.arm.l, { protraction: 6, elevation: -2 });
    trunk(0.5);
    const s = b.joint('upper_arm_l'), a = rad(bench.tilt), p = V(0.21, bench.top + (bench.back - 0.11) * Math.sin(a), s.z + 0.1), z = p.z + (bench.back - 0.11) * Math.cos(a);
    const hold = handOn(b, log, { p, slope: bench.tilt, into: 0.12 });
    const res = bentRow(b, log, {
      one: true, x: -0.335, k: 0.7, up: 0.0, fwd: 0.05, low: [-0.32, 0.03], axis: [NEUTRAL, V(0.05, 0.08, -1)], protraction: [18, -16], elevation: [4, -6], body: (u) => { trunk(u); hold(); },
      rhythm: fromTop({ up: 1.05, top: 0.35, down: 1.6, touch: 0.4 }), levels: oneSide({ ...LATS, trapezius_middle: 0.6, rhomboids: 0.6, trapezius_upper: 0.4, forearm: 0.4 }, { lower_back: 0.4, obliques: 0.3 }),
      gear: (frames) => [{ kind: 'dbrheavy', plates: [5, 5, 5, 5], r: KNURL, spin: b.upright('r', frames[0].world) }, { kind: 'spotbench', x: 0.21, ...bench, z: round(z) }],
    });
    log(`гантель до тела ${clear(b, res.frames, 'r', /^(pelvis|spine|thigh|shin)/, { half: 0.2 })} − 11.5`);
    return res;
  },

  // Одна гиря, свободная рука упирается в бедро
  'n499': (fig, log) => {
    const b = bent(new Body(fig, held(fig, log, BELL, 6)), log, { feet: { x: 0.15, z: 0, yaw: 12 }, hip: 0.79, lean: 60, share: 0.25 });
    Object.assign(b.arm.l, { protraction: 4, elevation: 0 });
    rests(b, log);
    return bentRow(b, log, { one: true, x: -0.312, k: 0.64, fwd: 0.05, low: [-0.25, 0.01], axis: [NEUTRAL, NEUTRAL], levels: oneSide(LATS, { lower_back: 0.4 }), gear: () => [{ kind: 'dbrbells', kg: 20, only: 'r' }] });
  },

  // Шаговая стойка, рюкзак за верхнюю ручку — к бедру
  'n1737': (fig, log) => {
    const pack = { kind: 'dbrpack', w: 0.28, h: 0.38, d: 0.16, r: 0.0125 }, b = new Body(fig, held(fig, log, pack.r, 6)), feet = { r: { x: 0.09, z: -0.47, yaw: 8, heel: 30 }, l: { x: 0.1, z: 0.2, yaw: 2 } };
    stand(b, { feet, hip: 0.8, lean: 48, spine: [0, 0, -1, -1, -1], neck: [-7, -7, -7], load: [[0.12, V(-0.25, 0.4, 0.2)]], over: 0.12 }, log);
    Object.assign(b.arm.l, { protraction: 4, elevation: 0 });
    rests(b, log, { k: 0.68, n: V(0.12, 0.75, 0.65), dir: V(-0.5, -0.45, 0.55) });
    return bentRow(b, log, { one: true, x: -0.33, k: 0.84, up: 0.02, fwd: 0.03, low: [-0.29, 0.02], axis: [NEUTRAL, NEUTRAL], levels: oneSide(LATS, { lower_back: 0.4 }), gear: () => [pack] });
  },

  // ---------- грудью на скамье ----------
  // Руки прямые: гантели поднимаются только потому, что сходятся лопатки
  'n469': (fig, log) => {
    const b = new Girdle(fig, held(fig, log, KNURL, 6)), low = { protraction: 22, elevation: 0, upward: 0 }, high = { protraction: -20, elevation: -3, upward: 0 }, x = -0.215;
    b.girdle(low, high, 0.5);
    const { gear } = prone(b, log, { ...PRONE, tilt: 42, top: 0.36 }, { over: 0.07, feet: { x: 0.33, yaw: 14, heel: 54, knee: 5 } });
    return shrug(b, log, {
      low, high, start: V(-0.06, -1, 0).normalize(), twist: 0, axis: () => NEUTRAL.clone().normalize(), pole: V(-0.4, 0, -1), grips: 'r',
      where: (h) => [(h.hold.x - x) * 1000, (h.hold.z - h.shoulder.z) * 1000], track: (_, h) => ({ at: { r: V(x, h.hold.y, h.hold.z) } }),
      rhythm: fromTop({ up: 1.1, top: 1.0, down: 1.5 }), levels: { trapezius_middle: 1, rhomboids: 1, trapezius_lower: 0.75, deltoid_posterior: 0.4 }, gear: (frames) => [...dumbbells(12)(b, frames), gear],
    });
  },

  // Спинка почти лежит, хват сверху: локти в стороны, наверху плечи и корпус — буква «Т»
  'n338': (fig, log) => {
    const b = new Body(fig, held(fig, log, KNURL, 14)), set = (k) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(12, -14, k), elevation: lerp(2, -2, k) }); };
    set(0.5);
    const { gear } = prone(b, log, { ...PRONE, tilt: 32, top: 0.35 }, { over: 0.04, feet: { x: 0.33, yaw: 14, heel: 44, knee: 5 } });
    return elbows(fig, log, {
      b, rhythm: fromTop({ up: 1.4, top: 1.0, down: 2.0 }), grips: 'r', arm: (k) => { set(k); return flared(k); },
      levels: { deltoid_posterior: 1, trapezius_middle: 0.95, rhomboids: 0.9, trapezius_lower: 0.6, deltoid_lateral: 0.5, latissimus_dorsi: 0.45, teres_major: 0.45, biceps: 0.4 }, gear: (body, frames) => [...dumbbells(8)(body, frames), gear],
    });
  },

  // Стоя, грудь на верхнем крае спинки через полотенце: спина почти параллельна полу
  'n1240': (fig, log) => {
    const bench = { top: 0.42, width: 0.28, thick: 0.07, back: 0.84, seat: 0.34, rise: 4, tilt: 25 }, b = new Body(fig, held(fig, log, KNURL, 6)), towel = 0.014;
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: 0 });
    const { z, edge } = overEdge(b, log, bench, { feet: { x: 0.15, z: 0, yaw: 10 }, lean: 76, k: 0.24, towel });
    return bentRow(b, log, { x: -0.265, k: 0.56, up: -0.08, fwd: 0.04, low: [-0.235, 0], protraction: [18, -15], rhythm: fromTop({ up: 1.4, top: 0.5, down: 2.1, touch: 0.45 }), levels: LATS, gear: (frames) => [...dumbbells(12)(b, frames), { ...bench, kind: 'incline', z, adjust: true }, { kind: 'dbrtowel', at: [round(edge.y), round(edge.z)], tilt: bench.tilt, width: 0.36, thick: towel, front: 0.15, back: 0.12 }] });
  },

  // Суперсет: тяга лёжа грудью на спинке, потом человек садится прямо и пожимает плечами
  'n1089': (fig, log) => rowThenShrug(fig, log, {
    bench: { top: 0.43, width: 0.26, thick: 0.07, back: 0.8, seat: 0.36, rise: 0, tilt: 40 }, kg: 12,
    lie: { lean: 50, spine: [1, 1, 0, -1, -1], neck: [-7, -7, -7], z: 0.1, knee: 58 }, up: { lean: 1, spine: [0, 0, 0, 0, 0], neck: [-1, 0, 0], z: 0, knee: 38 }, feet: { x: 0.36, z: 0.13, yaw: 45, heel: 12 },
    row: [0.265, 0.5, 0, 0.05], side: [0.34, -0.1], over: [[0.14, 0.235, 0.5, 0.485], [0.36, 0.285, 0.7, 0.34], [0.7, 0.355, 0.73, 0.05]],
    times: { top: 0.4, down: 1.7, touch: 0.25, sit: 2.4, shrug: 0.9, hold: 0.6, drop: 1.1, lie: 2.5, up: 1.3 }, low: { elevation: -7, upward: 0, protraction: 0 }, high: { elevation: 23, upward: 10, protraction: -12 },
    levels: { ...LATS, latissimus_dorsi: 1, trapezius_upper: 0.9, trapezius_middle: 0.8, rhomboids: 0.7, levator_scapulae: 0.6 },
  }),

  // ---------- в планке ----------
  // Отжимание, тяга, отжимание, тяга другой рукой
  'n1001': (fig, log) => {
    const push = [{ id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.2 }, { id: 'up', dur: 1.2 }, { id: 'top', dur: 0.3 }], one = (side) => [{ id: 'hold', dur: 0.45, side }, { id: 'lower', dur: 1.4, side }, { id: 'rest', dur: 0.35 }, ...push, { id: 'pull', dur: 1.35, side: side === 'r' ? 'l' : 'r' }];
    return renegade(fig, log, { seq: [...one('r'), ...one('l')], y: 0.058, r: KNURL, hand: 0.165, foot: 0.36, sway: 0.07, mass: 0.16, levels: { pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.8, latissimus_dorsi: 1, teres_major: 0.8, triceps: 0.6, deltoid_anterior: 0.5, deltoid_posterior: 0.4, biceps: 0.4, abs: 0.6, obliques: 0.5 }, gear: (b, frames, floor) => bells(12)(b, frames, floor) });
  },

  // Две гири: одну вдавливают в пол, вторую тянут к боку
  'n19': (fig, log) => {
    const one = (side) => [{ id: 'hold', dur: 0.5, side }, { id: 'lower', dur: 1.5, side }, { id: 'rest', dur: 0.45 }, { id: 'pull', dur: 1.3, side: side === 'r' ? 'l' : 'r' }];
    const res = renegade(fig, log, { seq: [...one('r'), ...one('l')], y: 0.253, r: BELL, hand: 0.15, foot: 0.38, near: [-0.275, 0.56, 0.02, 0.02], sway: 0.065, mass: 0.2, levels: { ...LATS, abs: 0.6, obliques: 0.5, triceps: 0.35 }, gear: () => [{ kind: 'dbrbells', kg: 16 }] });
    res.extra.fit = [2.4, 6.1]; // обе гири на полу: ниже всего
    return res;
  },
};

/** Снаряды стоят на полу, руки тянут по очереди: floor — где рукоять, x, k, up, fwd — где она у корпуса (см. bentRow), roll — на сколько ° грудь поворачивается к работающей руке. */
function bothWays(b, log, { floor, x, k, up, fwd, roll, levels, gear, ball = 0 }) {
  const c = axisOf(b).point(k), near = V(x, c.y + up, c.z + fwd), mid = V(lerp(floor.x, x, 0.8), lerp(floor.y, near.y, 0.5), floor.z - 0.02);
  const rhythm = taking([{ id: 'up', dur: 1.3 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.35 }], { first: 1 });
  const res = alternate(b, log, {
    path: (v) => ({ p: floor.clone().multiplyScalar((1 - v) ** 2).addScaledVector(mid, 2 * v * (1 - v)).addScaledVector(near, v * v), axis: BACK.clone().lerp(NEUTRAL, v).normalize() }),
    pole: [V(-0.35, 0, -1), V(-0.22, 1, -0.4)], body: (r, l) => { b.spine.rotation = ((l - r) * roll) / 5; b.neck.rotation = ((r - l) * roll) / 6; }, rhythm, levels,
    gear: (frames) => gear(b, frames, frames.reduce((p, f) => (rhythm.u(f.t, 'r') + rhythm.u(f.t, 'l') < rhythm.u(p.t, 'r') + rhythm.u(p.t, 'l') ? f : p))),
  });
  log(`снаряд до ног и корпуса ${clear(b, res.frames, 'r', /^(pelvis|spine|thigh|shin|foot)/, ball ? { half: 0, down: ball } : {})}`);
  return res;
}
