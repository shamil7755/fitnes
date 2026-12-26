// Тяги со свободным весом: варианты тяги в наклоне, тяги и шраги лёжа грудью на скамье, тяги к подбородку.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, Z, cm, toLine } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { stand } from './lib/base.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { OVER, UNDER } from './lib/hang.mjs';
import { axisOf, curve, press, row, trunk } from './lib/row.mjs';
import { highPull } from './lib/rows-bell.mjs';
import { chestOn, toesBehind } from './lib/rows-chest.mjs';
import { Girdle, shrug } from './lib/traps-shrug.mjs';

/** Цикл начинается наверху: это кадр для картинки. */
const FROM_TOP = [{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.3 }];
const LATS = { latissimus_dorsi: 1, teres_major: 0.85, rhomboids: 0.5, trapezius_middle: 0.5, trapezius_lower: 0.5, deltoid_posterior: 0.4, biceps_brachii_long: 0.45, biceps_brachii_short: 0.45, brachialis: 0.45 };
const BENT = { ...LATS, erector_spinae: 0.4 }; // корпус в наклоне держит поясница
const DOWN = Y.clone().negate();

/** Встать в наклон: груз висит под плечами, центр тяжести — над стопами. */
function bend(b, set, share, log) {
  const load = V(0, 0.45, 0.2);
  for (let i = 0; i < 4; i++) { stand(b, { ...set, load: [[share, load]] }, i > 2 ? log : null); load.z = b.joint('upper_arm_r').z - 0.03; }
  return axisOf(b);
}
/** Насколько гриф не достаёт до ног за весь повтор. */
const legsGap = (b, log) => ({ frames, extra }) => {
  const part = b.patch('front', /^(thigh|shin)/), k = extra.bar.map(([y, z], i) => toLine(b.surface(part, frames[i].world), V(-0.25, y, z), V(0.25, y, z)).gap - 0.014);
  log(`гриф до ног: самое близкое ${cm(Math.min(...k))} см`);
};
/** Скамья под гантели, развёрнутая к человеку верхним краем; тот же вид, что у подъёма на бицепс лёжа грудью. */
const BENCH = { top: 0.41, width: 0.27, thick: 0.07, back: 0.88, seat: 0.36, rise: 4, tilt: 42 };
const benchGear = (s) => ({ ...s, kind: 'curlincline', z: 0, turned: true });
/** Лечь грудью на скамью, ноги по сторонам сиденья, носки в полу. */
function prone(b, s, { over, spine = [0, -1, -1, -1, 0], neck = [-5, -5, -5], feet }, log) {
  const a = rad(s.tilt), way = chestOn(b, { edge: V(0, s.top + s.back * Math.sin(a), s.back * Math.cos(a)), slope: s.tilt, width: s.width, length: s.back }, { over, spine, neck, sink: 0.008 }, log);
  toesBehind(b, feet, log);
  return way;
}

export const moves = {
  // Ладони вверх, хват на ширине плеч: локти идут вдоль боков, гриф — к животу
  'reverse-barbell-row': (fig, log) => {
    const b = new Body(fig, { slant: 12 }), half = 0.2, T = bend(b, { feet: { x: 0.14, z: 0, yaw: 10 }, hip: 0.79, lean: 55, spine: [0, 0, -1, -1, -1], neck: [-7, -7, -7] }, 0.6, log);
    const end = press(b, trunk(b), T.point(0.66).addScaledVector(T.front, 0.25), T.front.clone().negate(), 0.012), near = V(-half, end.y, end.z), low = T.s.z - 0.03;
    return row(b, log, {
      far: V(-half, 0.52, low), out: DOWN, path: (v, far) => ({ p: curve(far, V(-half, lerp(far.y, near.y, 0.5), low - 0.02), near, v), axis: UNDER }), twist: 85, wrist: [0, 4],
      pole: [V(-0.1, 0, -1), V(-0.12, 1, -0.5)],
      rhythm: tempo(FROM_TOP), levels: { ...BENT, biceps_brachii_long: 0.7, biceps_brachii_short: 0.7 }, track: (_, v, p) => ({ bar: [round(p.y), round(p.z)] }), gear: () => [{ kind: 'barbell', plates: [15] }], near: legsGap(b, log),
    });
  },

  // Спина параллельна полу, каждый повтор начинается с пола: гриф быстро идёт к низу груди
  'pendlay-row': (fig, log) => {
    const b = new Body(fig, { slant: 10 }), half = 0.29, floor = 0.225; // радиус блина
    let hip = 0.78, T;
    for (let i = 0; i < 6; i++) { // таз — на такой высоте, чтобы прямые руки как раз доставали до лежащей штанги
      T = bend(b, { feet: { x: 0.15, z: 0, yaw: 12 }, hip, lean: 84, spine: [0, 0, -1, -1, -1], neck: [-9, -9, -9] }, 0.7, i > 4 ? log : null);
      const sh = b.joint('upper_arm_r'); hip += floor + Math.sqrt(0.598 ** 2 - (half + sh.x) ** 2) - 0.014 - sh.y;
    }
    const end = press(b, trunk(b), T.point(0.34).addScaledVector(T.front, 0.25), T.front.clone().negate(), 0.012), near = V(-half, end.y, end.z), low = T.s.z - 0.03;
    log(`наклон от плеч к тазу: плечи ${cm(T.s.y)}, таз ${cm(T.h.y)} см`);
    return row(b, log, {
      far: V(-half, floor, low), out: DOWN, further: () => {}, path: (v, far) => ({ p: curve(far ?? V(-half, floor, low), V(-half, lerp(floor, near.y, 0.5), low - 0.01), near, v), axis: OVER }), twist: -90, wrist: [0, 8],
      pole: [V(-0.8, 0, -0.6), V(-0.85, 1, -0.3)],
      rhythm: tempo([{ id: 'top', dur: 0.3 }, { id: 'down', dur: 1.3 }, { id: 'touch', dur: 0.7 }, { id: 'up', dur: 0.9 }]), levels: { ...BENT, trapezius_middle: 0.65, rhomboids: 0.65, erector_spinae: 0.5 },
      track: (_, v, p) => ({ bar: [round(p.y), round(p.z)] }), gear: () => [{ kind: 'barbell', plates: [20] }], near: legsGap(b, log),
    });
  },

  // Две гантели, ладони друг к другу: локти идут вдоль корпуса, гантели — к поясу
  'dumbbell-bent-row': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), T = bend(b, { feet: { x: 0.12, z: 0, yaw: 6 }, hip: 0.8, lean: 62, spine: [0, 0, -1, -1, -1], neck: [-8, -8, -8] }, 0.4, log);
    const sh = b.joint('upper_arm_r'), waist = T.point(0.62), near = V(-0.262, waist.y - 0.06, waist.z + 0.03), far = V(-0.24, 0.45, sh.z);
    return row(b, log, {
      grips: 'r', far, out: DOWN, path: (v, at) => ({ p: curve(at, V(-0.262, lerp(at.y, near.y, 0.5), sh.z - 0.03), near, v), axis: V(0.06, 0, -1).normalize() }), twist: 0,
      pole: [V(-0.2, 0, -1), V(-0.25, 1, -0.4)], protraction: [10, -14], rhythm: tempo(FROM_TOP), levels: BENT, gear: (frames) => dumbbells(12)(b, frames),
    });
  },

  // Грудь на спинке: корпус не раскачать, поясница отдыхает. Гантели идут к бокам
  'incline-dumbbell-row': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 10, elevation: 2 });
    prone(b, BENCH, { over: 0, feet: { x: 0.33, yaw: 14, heel: 44, knee: 5 } }, log);
    const T = axisOf(b), sh = b.joint('upper_arm_r'), waist = T.point(0.52), near = V(-0.26, waist.y - 0.055, waist.z + 0.03), far = V(-0.215, 0.5, sh.z - 0.01);
    return row(b, log, {
      grips: 'r', far, out: DOWN, path: (v, at) => ({ p: curve(at, V(-0.24, lerp(at.y, near.y, 0.5), sh.z - 0.05), near, v), axis: V(0.08, 0, -1).normalize() }), twist: 0,
      pole: [V(-0.2, 0, -1), V(-0.25, 1, -0.6)], protraction: [12, -14], rhythm: tempo(FROM_TOP), levels: LATS, gear: (frames) => [...dumbbells(12)(b, frames), benchGear(BENCH)],
    });
  },

  // Руки прямые: штанга поднимается только потому, что сходятся лопатки
  'kelso-shrug': (fig, log) => {
    const b = new Girdle(fig, { slant: 12 }), half = 0.27, bench = { ...BENCH, top: 0.36 }, low = { protraction: 22, elevation: 0, upward: 0 }, high = { protraction: -20, elevation: -3, upward: 0 };
    b.girdle(low, high, 0.5);
    prone(b, bench, { over: 0.07, feet: { x: 0.33, yaw: 14, heel: 54, knee: 5 } }, log);
    return shrug(b, log, {
      low, high, start: V(-0.15, -1, 0).normalize(), axis: () => OVER, pole: V(-0.7, 0, -0.7), where: (h) => [(h.hold.x + half) * 1000, (h.hold.z - h.shoulder.z) * 1000],
      track: (_, h) => ({ at: { r: V(-half, h.hold.y, h.hold.z) }, tracks: { bar: [round(h.hold.y), round(h.hold.z)] } }),
      rhythm: tempo([{ id: 'top', dur: 0.9 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.1 }]),
      levels: { trapezius_middle: 1, rhomboids: 1, trapezius_lower: 0.7, deltoid_posterior: 0.3, forearm: 0.25 }, gear: () => [{ kind: 'barbell', plates: [10] }, benchGear(bench)],
    });
  },

  // Грудь на подушке, стопы на площадках: рычаг с блинами ходит по дуге под скамьёй
  'lying-t-bar-row': (fig, log) => {
    const G = { kind: 'tbarlying', pivot: [0.13, -0.62], hold: 1.036, lift: 0.29, half: 0.26, level: rad(20), r: 0.0165, pad: [1.06, 0.45], slope: 42, length: 0.47, width: 0.27, thick: 0.065, foot: [0.17, 0, -26, 0.17], low: 0, plates: [15, 10] };
    const b = new Body(fig, { ...gripFor(fig, G.r, 6, log), slant: 6 });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: 2 });
    chestOn(b, { edge: V(0, ...G.pad), slope: G.slope, width: G.width, length: G.length }, { over: 0.02, sink: 0.012, spine: [0, -1, -1, -1, 0], neck: [-5, -5, -5] }, log);
    G.foot[1] = round(toesBehind(b, { x: G.foot[3], y: G.foot[0], tip: G.foot[2], yaw: 4, heel: 0, knee: 10 }, log));
    const [py, pz] = G.pivot, R = Math.hypot(G.hold, G.lift), up = Math.atan2(G.lift, G.hold), on = (a) => V(-G.half, py + R * Math.sin(a + up), pz + R * Math.cos(a + up));
    let a0 = rad(10); const a1 = rad(28.5);
    const angle = (v) => lerp(a0, a1, v);
    const res = row(b, log, {
      further: (d) => { a0 -= d / R; }, out: V(0, -0.9, 0.42).normalize(), path: (v) => { const a = angle(v), t = a - G.level; return { p: on(a), axis: V(0, -Math.sin(t), -Math.cos(t)) }; }, twist: 0,
      pole: [V(-0.25, 0, -1), V(-0.35, 1, -0.6)], protraction: [12, -14], rhythm: tempo(FROM_TOP), levels: LATS, track: (_, v) => ({ lever: round(angle(v), 1e5) }), gear: () => [{ ...G, low: round(a0 - rad(1.2), 1e5) }],
    });
    log(`рычаг: ${deg(a0).toFixed(1)}…${deg(a1).toFixed(1)}°`);
    return res;
  },

  // Гантели идут вдоль тела, локти ведут вверх и в стороны до высоты плеч
  'dumbbell-upright-row': (fig, log) => {
    const b = new Girdle(fig, { ...gripFor(fig, KNURL, 14, log), slant: 14 });
    for (let i = 0; i < 2; i++) stand(b, { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.873, lean: 2, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1], load: [[0.25, V(0, 0.95, 0.16)]] }, i ? log : null);
    const front = b.patch('front', /^(thigh|pelvis|spine|scapula|clavicle)/), skin = (y, gap) => press(b, front, V(0, y, 0.45), Z.clone().negate(), 0.054 / Math.cos(rad(30)) + gap, 0.28).z;
    const low = V(-0.19, 0.78, skin(0.78, 0.006)), mid = V(-0.2, 0.97, skin(0.97, 0.03)), top = V(-0.215, 1.17, skin(1.17, 0.014)), side = (a) => V(-Math.cos(rad(a)), -Math.sin(rad(a)), 0);
    return row(b, log, {
      grips: 'r', far: low, out: DOWN, path: (v, far) => ({ p: curve(far, mid, top, v), axis: side(lerp(0, 14, v)) }), twist: -90, straight: 7,
      protraction: [0, 0], elevation: [-6, 10], body: (u) => { for (const s of SIDES) b.arm[s].upward = lerp(0, 12, u); },
      pole: [V(-0.8, 0, -0.2), V(-0.9, 1, -0.1)], rhythm: tempo(FROM_TOP),
      levels: { deltoid_lateral: 1, trapezius_upper: 0.9, deltoid_anterior: 0.4, biceps: 0.3, forearm: 0.2 }, gear: (frames) => dumbbells(10)(b, frames),
      near: ({ frames }) => { const h = b.hand('r', frames[0].world); log(`наверху плечо на ${cm(h.shoulder.y)}, локоть на ${cm(h.elbow.y)}, гантель на ${cm(h.hold.y)} см`); },
    });
  },

  // Широкая стойка: ноги и таз поднимают гирю с пола, руки дотягивают её до груди
  'kettlebell-sumo-high-pull': (fig, log) => {
    const K = { kind: 'kettlebell-row', kg: 16, r: 0.0165, half: 0.052, slope: 24, ball: 0.098, drop: 0.172, base: 0.086 }, b = new Girdle(fig, { ...gripFor(fig, K.r, 15, log), slant: 15 });
    return highPull(b, log, {
      feet: { x: 0.33, z: 0, yaw: 36 }, half: K.half, slope: K.slope, floor: K.drop + K.base, lean: [54, 1], knee: 4, way: [0.09, 0.215], top: [-0.2, 0.25], share: 0.22, over: [0.03, 0.04],
      spine: [0, 0, -1, -1, -1], neck: [[-9, -1], [-9, -1], [-9, -1]], pole: [V(-0.9, 0, -0.3), V(-1, 0.8, -0.25)],
      rhythm: tempo([{ id: 'top', dur: 0.35 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.5 }]),
      levels: { gluteus_maximus: 1, trapezius_upper: 0.9, deltoid_lateral: 0.8, hamstring: 0.6, quadriceps: 0.6, abductors: 0.6, lower_back: 0.4, forearm: 0.3 }, gear: () => [K],
    });
  },
};
