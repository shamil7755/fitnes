// Тяги и наклоны с гантелями и гирей, на одной ноге и с опорой на носок.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { OVER } from './lib/hang.mjs';
import { corner } from './lib/hinge-bar.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { LOOSE } from './lib/posterior-arms.mjs';
import { dumbbellGap, hinge, rad, shaftGap, turned } from './lib/deads2-hinge.mjs';
import { BELLS, bellGap, hookHead, uprightGap } from './lib/deads2-gear.mjs';

/** Цикл начинается внизу: это кадр для картинки. */
const FROM_LOW = [{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }];
const HELD = { lower_back: 1, hamstring: 1, gluteus_maximus: 1, trapezius: 0.3, forearm: 0.35 };
/** Локти прямых рук смотрят назад и чуть в стороны; у рук вдоль тела — просто назад. */
const BACK = V(-0.5, 0, -0.87), ASIDE = V(-0.3, 0, -0.95);
const FLAT = { spine: [0, 0, -1, -1, -1], neck: [[-6, 0], [-6, 0], [-6, 0]], girdle: [[10, 0], [-4, -3]] };
/** Рукоять правой руки: 0 — вдоль тела (ладонь к бедру), 90 — поперёк (хват сверху). */
const across = (a) => V(-Math.sin(rad(a)), 0, -Math.cos(rad(a)));
const held = (fig, log, slant = 6) => new Body(fig, { ...gripFor(fig, KNURL, slant, log), slant });
const bells = (kg, track = 'bell') => () => [{ kind: 'bell', kg, track }];

export const moves = {
  // Гантели перед бёдрами, хват сверху: скользят вдоль ног до середины голени, колени почти не двигаются
  'dumbbell-romanian-deadlift': (fig, log) => hinge(held(fig, log, 10), log, {
    ...FLAT, feet: { x: 0.11, z: 0, yaw: 7 }, path: (s) => ({ knee: lerp(24, 12, s), lean: lerp(78, 1, s) }),
    hand: (s) => ({ x: -0.205, axis: across(lerp(80, 66, s)), pole: BACK }), gap: dumbbellGap(0.065, 0.082), line: [0.05, 0.05],
    share: 0.4, over: [0.015, 0.04], start: -120, rhythm: tempo(FROM_LOW), levels: { ...HELD, lower_back: 0.7 }, grips: 'r', gear: dumbbells(16),
  }),

  // Гантели по бокам, ладони друг к другу; ноги почти прямые, наклон глубже
  'dumbbell-stiff-leg-deadlift': (fig, log) => hinge(held(fig, log), log, {
    ...FLAT, feet: { x: 0.1, z: 0, yaw: 5 }, path: (s) => ({ knee: lerp(9, 6, s), lean: lerp(86, 1, s) }),
    hand: (s, sh) => ({ x: -lerp(0.235, 0.275, s), z: sh.z + lerp(-0.03, 0.01, s), axis: across(lerp(12, 0, s)), pole: ASIDE }), gap: dumbbellGap(0.065, 0.082),
    share: 0.4, over: [0.015, 0.04], start: -90, rhythm: tempo(FROM_LOW), levels: HELD, grips: 'r', gear: dumbbells(16),
  }),

  // Гантели по бокам от ног; колени и таз сгибаются вместе, как в становой
  'dumbbell-deadlift': (fig, log) => {
    const lean = corner(62, 60, 1, 1.5), knee = corner(84, 26, 5, 1.5);
    return hinge(held(fig, log), log, {
      ...FLAT, feet: { x: 0.12, z: 0, yaw: 8 }, path: (s) => ({ knee: knee(s), lean: lean(s) }),
      hand: (s, sh) => ({ x: -0.283, z: lerp(0.09, sh.z + 0.01, s), axis: across(0), pole: ASIDE }), gap: dumbbellGap(0.071, 0.09),
      share: 0.5, over: [0.02, 0.04], start: -90, rhythm: tempo(FROM_LOW), levels: { ...HELD, quadriceps: 0.6 }, grips: 'r', gear: dumbbells(20),
    });
  },

  // Гиря между стопами, две руки на рукояти: таз назад, голени почти отвесны
  'kettlebell-deadlift': (fig, log) => hinge(held(fig, log, 10), log, {
    ...FLAT, feet: { x: 0.195, z: 0, yaw: 18 }, floor: BELLS[24].y, path: (low) => { const k = corner(low, 24, 4, 1.4), l = corner(70, 64, 0, 1.4); return (s) => ({ knee: k(s), lean: l(s) }); },
    hand: () => ({ x: -0.048, mid: true, axis: OVER, pole: BACK }), gap: bellGap(24), line: [0.05, 0.05], sag: 0.17,
    share: 0.3, over: [0.02, 0.04], start: -120, rhythm: tempo(FROM_LOW), levels: { ...HELD, lower_back: 0.6, quadriceps: 0.5 }, track: (p) => ({ bell: turned(p, V(1, 0, 0)) }), gear: bells(24),
  }),

  // Ноги широко, носки наружу, корпус круче, колени разведены
  'kettlebell-sumo-deadlift': (fig, log) => hinge(held(fig, log, 10), log, {
    ...FLAT, feet: { x: 0.38, z: 0, yaw: 40 }, floor: BELLS[24].y, path: (low) => { const k = corner(low, 34, 4, 1.4), l = corner(46, 44, 0, 1.4); return (s) => ({ knee: k(s), lean: l(s) }); },
    hand: () => ({ x: -0.048, mid: true, axis: OVER, pole: BACK }), gap: bellGap(24), line: [0.05, 0.05], sag: 0.17,
    share: 0.3, over: [0.02, 0.035], start: -120, rhythm: tempo(FROM_LOW), levels: { ...HELD, lower_back: 0.5, quadriceps: 0.7, abductors: 0.7 }, track: (p) => ({ bell: turned(p, V(1, 0, 0)) }), gear: bells(24),
  }),

  // Гантель стоит торцом на полу, ладони обхватывают верхнюю голову с боков
  'dumbbell-sumo-deadlift': (fig, log) => {
    const b = new Body(fig), H = hookHead(fig, 20, { lean: 0, pitch: 13 }, log);
    dress(b, H);
    return hinge(b, log, {
      ...FLAT, feet: { x: 0.38, z: 0, yaw: 42 }, floor: H.floor, hook: H, path: (low) => { const k = corner(low, 40, 4, 1.4), l = corner(40, 38, 0, 1.4); return (s) => ({ knee: k(s), lean: l(s) }); },
      hand: () => ({ x: H.from.x, axis: OVER, pole: BACK }), gap: uprightGap(20), line: [0.06, 0.06],
      share: 0.25, over: [0.02, 0.035], start: -90, rhythm: tempo(FROM_LOW), levels: { ...HELD, lower_back: 0.45, quadriceps: 0.8, abductors: 0.8 }, track: (p) => ({ bell: H.track(p) }), gear: () => [{ kind: 'dumbbell', kg: 20, r: KNURL }],
    });
  },

  // Гиря в руке со стороны опорной ноги; свободная нога уходит назад на одной линии с корпусом
  'single-leg-kettlebell-deadlift': (fig, log) => {
    const b = held(fig, log), H = openHand(fig, LOOSE);
    dress(b, { fingers: Object.fromEntries(Object.entries(H.fingers)) }, ['l']);
    const T = { thigh: [0, 14], shin: [6, 58], out: [0.1, 0.16] };
    return hinge(b, log, {
      ...FLAT, neck: [[-4, 0], [-4, 0], [-4, 0]], feet: { x: 0.02, z: 0, yaw: 6 }, path: (s) => ({ knee: lerp(18, 9, s), lean: lerp(82, 2, s) }),
      free: (s) => ({ thigh: { flexion: lerp(...T.thigh, s), abduction: 1 }, shin: { flexion: lerp(...T.shin, s) }, foot: { dorsiflexion: -6 }, toes: { extension: -4 } }),
      one: true, other: (s) => b.aim('l', { u: V(lerp(...T.out, s), -1, -0.09), m: V(0.25, 0, 1), bend: 11, twist: -14 }),
      hand: (s, sh) => ({ x: sh.x - lerp(0.0, 0.095, s), z: sh.z + lerp(-0.03, 0.02, s), axis: across(lerp(35, 10, s)), pole: ASIDE }), gap: bellGap(16), sag: 0.15,
      share: 0.2, over: [0.035, 0.035], start: -90, rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }]),
      levels: { 'hamstring@r': 1, 'gluteal@r': 0.8, lower_back: 0.7, 'forearm@r': 0.35, 'calves@r': 0.2 }, track: (p, a) => ({ bell: turned(p, a) }), gear: bells(16),
    });
  },

  // Рабочая нога впереди стоит всей стопой, задняя — на носке у её пятки и только держит равновесие
  'b-stance-deadlift': (fig, log) => hinge(new Body(fig, { slant: 10 }), log, {
    ...FLAT, feet: { r: { x: 0.1, z: 0, yaw: 4 }, l: { x: 0.12, z: -0.27, yaw: 4, heel: 38 } }, path: (s) => ({ knee: lerp(26, 14, s), lean: lerp(76, 1, s) }),
    hand: () => ({ x: -0.25, axis: OVER, pole: BACK }), gap: shaftGap(0.34), line: [0.03, 0.05],
    share: 0.6, over: [0.005, 0.02], start: -120, rhythm: tempo(FROM_LOW), levels: { 'hamstring@r': 1, 'gluteal@r': 0.9, 'hamstring@l': 0.35, 'gluteal@l': 0.3, lower_back: 0.8, trapezius: 0.3, forearm: 0.35 },
    track: (p) => ({ bar: [round(p.y), round(p.z)] }), gear: () => [{ kind: 'barbell', plates: [15] }],
  }),
};
