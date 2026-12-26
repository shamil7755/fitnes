// Тяги и наклоны со штангой: становая, румынская, сумо, на прямых ногах, гудморнинги.
import { V, lerp, tempo } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { SHAFT, carry, corner, pull } from './lib/hinge-bar.mjs';

/** Цикл начинается внизу: это кадр для картинки. */
const FROM_LOW = [{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }];
const BACK = { lower_back: 1, hamstring: 1, gluteus_maximus: 1 };
const HELD = { ...BACK, trapezius: 0.3, forearm: 0.35 };  // штанга в руках: её держат ещё трапеция и предплечья
const CARRIED = { ...BACK, trapezius: 0.3, abs: 0.3 };    // штанга на спине
/** Локти прямых рук смотрят назад и чуть в стороны. */
const POLE = [V(-0.55, 0, -0.85), V(-0.45, 0, -0.9)];
/** Спина ровная, шея продолжает её линию: взгляд вперёд и вниз. */
const FLAT = { spine: [0, 0, -1, -1, -1], neck: [[-6, 0], [-6, 0], [-6, 0]], girdle: [[10, 0], [-4, -3]], pole: POLE };
/** Штанга на спине: гриф лежит в ладони наискось, иначе запястье заламывается. */
const onBack = (fig, slant, log) => new Body(fig, { ...gripFor(fig, SHAFT, slant, log), slant });

export const moves = {
  // Штанга лежит на полу. Сначала разгибаются ноги, а наклон корпуса почти не меняется; гриф прошёл колени — корпус выпрямляется
  'deadlift': (fig, log) => {
    const lean = corner(66, 70, 0, 1.7);
    return pull(new Body(fig, { slant: 10 }), log, {
      ...FLAT, feet: { x: 0.11, z: 0, yaw: 9 }, half: 0.245, floor: 0.225, path: (low) => { const knee = corner(low, 19, 3, 1.7); return (s) => ({ knee: knee(s), lean: lean(s) }); },
      share: 1, over: [0.02, 0.04], line: [0.04, 0.05], rhythm: tempo(FROM_LOW), levels: { ...HELD, quadriceps: 0.5, trapezius: 0.45 }, gear: () => [{ kind: 'barbell', plates: [25] }],
    });
  },

  // Колени чуть согнуты и почти не двигаются: таз уходит назад, гриф скользит вдоль ног чуть ниже колен
  'romanian-deadlift': (fig, log) => pull(new Body(fig, { slant: 10 }), log, {
    ...FLAT, feet: { x: 0.11, z: 0, yaw: 7 }, half: 0.25, path: (s) => ({ knee: lerp(24, 14, s), lean: lerp(77, 0, s) }),
    share: 1, over: [0.01, 0.04], line: [0.03, 0.05], rhythm: tempo(FROM_LOW), levels: HELD, gear: () => [{ kind: 'barbell', plates: [20] }],
  }),

  'stiff-leg-deadlift': (fig, log) => pull(new Body(fig, { slant: 10 }), log, {
    ...FLAT, feet: { x: 0.1, z: 0, yaw: 6 }, half: 0.24, path: (s) => ({ knee: lerp(7, 5, s), lean: lerp(84, 0, s) }),
    share: 0.8, over: [0.01, 0.04], line: [0.03, 0.05], rhythm: tempo(FROM_LOW), levels: HELD, gear: () => [{ kind: 'barbell', plates: [15] }],
  }),

  // Стопы широко, носки наружу, руки между ног: корпус стоит прямее, гриф идёт короче
  'sumo-deadlift': (fig, log) => {
    const lean = corner(52, 54, 0, 1.4);
    return pull(new Body(fig, { slant: 10 }), log, {
      ...FLAT, feet: { x: 0.38, z: 0, yaw: 38 }, half: 0.185, floor: 0.225, path: (low) => { const knee = corner(low, 30, 3, 1.4); return (s) => ({ knee: knee(s), lean: lean(s) }); },
      share: 1, over: [0.02, 0.035], line: [0.04, 0.05], rhythm: tempo(FROM_LOW), levels: { ...HELD, abductors: 0.6, quadriceps: 0.5 }, gear: () => [{ kind: 'barbell', plates: [25] }],
    });
  },

  // Гриф на верху спины у основания шеи, ноги прямые: корпус наклоняется почти до параллели с полом
  'straight-leg-good-morning': (fig, log) => carry(onBack(fig, 24, log), log, {
    feet: { x: 0.15, z: 0, yaw: 10 }, half: 0.36, high: 0, path: (s) => ({ knee: lerp(4, 2, s), lean: lerp(77, 6, s) }),
    spine: FLAT.spine, neck: FLAT.neck, girdle: [-12, 0], pole: V(-1, -1, -0.4),
    share: 0.5, over: [0.04, 0.035], rhythm: tempo(FROM_LOW), levels: CARRIED, gear: () => [{ kind: 'barbell', plates: [10] }],
  }),

  // Гриф ниже, на задней части плеч; колени чуть согнуты
  'good-morning': (fig, log) => carry(onBack(fig, 30, log), log, {
    feet: { x: 0.17, z: 0, yaw: 12 }, half: 0.37, high: -0.03, path: (s) => ({ knee: lerp(15, 7, s), lean: lerp(74, 7, s) }),
    spine: FLAT.spine, neck: FLAT.neck, girdle: [-12, 0], pole: V(-1, -1, -0.4),
    share: 0.6, over: [0.035, 0.035], rhythm: tempo(FROM_LOW), levels: CARRIED, gear: () => [{ kind: 'barbell', plates: [15] }],
  }),
};
