// Велосипед, коньки, ролики, лыжи, плавание: человек остаётся на месте, а дорога, лёд, снег или вода едут под ним.
import { cycling } from './lib/outdoor-bike.mjs';
import { boot } from './lib/outdoor-boot.mjs';
import { skate, wave } from './lib/outdoor-glide.mjs';
import { classic, skateSki } from './lib/outdoor-ski.mjs';
import { backstroke, breaststroke, crawl } from './lib/outdoor-swim.mjs';

/** Руки конькобежца: свободный мах навстречу ногам — правая впереди, когда правая нога отталкивается. */
const swinging = ({ at = 0.56, mid = 2, amp = 30, elbow = 48, bend = 16, out = 14, across = 10 } = {}) => (f) => {
  const w = wave(f, at);
  return { flexion: mid + amp * w, abduction: out - across * Math.max(0, w), rotation: -14 - 14 * Math.max(0, w), elbow: elbow + bend * w, supination: -80, hand: 4, deviation: 0, protraction: 5 * w, elevation: -2 };
};
/** Корпус: наклон, разворот плеч навстречу ногам и лёгкий перенос над опорной ногой. */
const leaning = ({ pitch, look = 4, twist = 9, roll = 3, spine = 3 }) => (f) => ({ pitch, look, spine, roll: -roll * Math.sin(2 * Math.PI * (f - 0.05)), side: -roll * 0.5 * Math.sin(2 * Math.PI * (f - 0.05)), twist: -twist * wave(f, 0.56), yaw: 3 * wave(f, 0.56) });

export const moves = {
  'cycling': cycling,

  'rollerblading': (fig, log) => {
    const ground = 0.014, drop = 0.096;
    return skate(fig, log, {
      period: 2, speed: 3, off: 0.6, ground, drop, from: 1.2, cycles: 1,
      start: [0.0, 0.1], yaw: [[0, 4], [0.45, 4.5], [0.78, 12], [1, 17]], along: [[0, 0.1], [0.5, 0.09], [1, -0.04]],
      swing: [[0.24, 0.4, -0.2, 0.085, 12, 14], [0.55, 0.17, -0.2, 0.08, 5, 12], [0.82, 0.03, 0.03, 0.045, 3, 0]],
      sway: [0.125, 0.05], height: [[0.12, 0.862], [0.6, 0.85]], trunk: leaning({ pitch: 24 }), arms: swinging(),
      levels: { quadriceps: 1, gluteal: 1, gluteus_medius: 0.9, abductors: 0.7, hamstring: 0.5, calves: 0.5, lower_back: 0.35 },
      gear: (loop) => [{ kind: 'road', length: 1.6, width: 1.36, top: ground, loop, marks: 5 }, { kind: 'boots', on: 'wheels', ...boot(fig, { top: 0.23 }), drop, roll: Math.round(loop / (2 * Math.PI * 0.04)) }],
    });
  },

  'ice-skating': (fig, log) => {
    const ground = 0.01, drop = 0.072;
    return skate(fig, log, {
      period: 2.4, speed: 3, off: 0.58, ground, drop, from: 1.42, cycles: 1,
      start: [0.0, 0.11], yaw: [[0, 3], [0.45, 3.3], [0.78, 9.5], [1, 15]], along: [[0, 0.11], [0.5, 0.1], [1, -0.05]],
      swing: [[0.24, 0.4, -0.26, 0.1, 13, 18], [0.55, 0.17, -0.27, 0.12, 6, 20], [0.82, 0.03, 0.02, 0.05, 3, 0]],
      sway: [0.125, 0.04], height: [[0.12, 0.842], [0.6, 0.825]], trunk: leaning({ pitch: 33, look: 8 }), arms: swinging({ mid: 8, amp: 36, elbow: 40, bend: 22, across: 12 }),
      levels: { quadriceps: 1, gluteal: 1, gluteus_medius: 0.9, abductors: 0.9, hamstring: 0.5, calves: 0.4, lower_back: 0.45 },
      gear: (loop) => [{ kind: 'field', of: 'ice', loop, step: loop / 4, length: 1.9, width: 1.5, top: ground }, { kind: 'boots', on: 'blade', ...boot(fig, { top: 0.215 }), drop }],
    });
  },

  'classic-skiing': (fig, log) => classic(fig, log, { levels: { quadriceps: 0.9, gluteal: 1, latissimus_dorsi: 0.9, triceps: 0.9, calves: 0.7, hamstring: 0.6, back_deltoids: 0.5, abs: 0.4, lower_back: 0.3 } }),

  'skate-skiing': (fig, log) => skateSki(fig, log, { levels: { gluteal: 1, gluteus_medius: 0.9, quadriceps: 0.9, abductors: 0.8, latissimus_dorsi: 0.7, triceps: 0.8, abs: 0.5, calves: 0.4, lower_back: 0.3 } }),

  'crawl-swimming': (fig, log) => crawl(fig, log, { levels: { latissimus_dorsi: 1, front_deltoids: 0.8, back_deltoids: 0.7, deltoid_lateral: 0.7, chest: 0.7, triceps: 0.6, teres: 0.6, abs: 0.4, obliques: 0.4, gluteal: 0.5, quadriceps: 0.5, hamstring: 0.45, calves: 0.35 } }),

  'breaststroke': (fig, log) => breaststroke(fig, log, { levels: { abductors: 1, chest: 0.9, gluteal: 0.7, quadriceps: 0.7, latissimus_dorsi: 0.6, front_deltoids: 0.5, triceps: 0.4, hamstring: 0.45, calves: 0.35, lower_back: 0.3 } }),

  'backstroke': (fig, log) => backstroke(fig, log, { levels: { latissimus_dorsi: 1, back_deltoids: 0.8, deltoid_lateral: 0.7, front_deltoids: 0.6, triceps: 0.6, teres: 0.6, quadriceps: 0.5, gluteal: 0.5, abs: 0.45, obliques: 0.4, hamstring: 0.4, calves: 0.3 } }),
};
