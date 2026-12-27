// Мобильность: раскатка роллом, движения лёжа и сидя на коврике.
import { V } from './lib/kit.mjs';
import { ankleOver, oneShin, onFlank } from './lib/mobroll.mjs';
import { reachLeg, seatRoll } from './lib/rollers2.mjs';

export const moves = {
  // Сидя, руки сзади, таз на весу: на валике правое бедро, левая нога лежит на правой — всё давление на одну ногу
  'n100595': (fig, log) => seatRoll(fig, log, { off: [-0.36, 0.07], near: 0.105, reach: 0.505, legs: ankleOver((b) => reachLeg(b, 'r', { lift: -2, side: -0.02 }), { back: 0.045 }), levels: { 'hamstring@r': 1, 'gluteus_maximus@r': 0.35, triceps: 0.25 } }),

  // На правом боку, грудь чуть повёрнута вверх: валик под боком спины, у рёбер
  'n100596': (fig, log) => onFlank(fig, log, {
    from: 0.15, way: 0.09, turn: -22, part: /^(spine|scapula|clavicle|pelvis)/,
    spine: { flexion: [1, 1, 1, 1, 1], side_bend: [0, 0, 0, -1, -2] }, neck: { flexion: 1, side_bend: -1 },
    girdle: { r: { protraction: 4, elevation: 14 }, l: { protraction: 6, elevation: 0 } },
    arm: (b) => { for (let i = 0; i < 2; i++) b.aim('r', { u: V(0.14, -0.22, 1), m: V(0.3, 1, 0), bend: 12, twist: 0 }); Object.assign(b.arm.r, { hand: 2, deviation: 0, fixed: undefined }); },
    thigh: { palm: 0.4, out: (th, front) => V(0, 1, 0).addScaledVector(th, -th.y).normalize().addScaledVector(front, 0.25), dir: (th) => th.clone().multiplyScalar(0.8).add(V(0.05, 0, -0.35)), elbow: V(-0.7, 1, 0.1) },
    levels: { 'erector_spinae@r': 1, 'latissimus_dorsi@r': 0.8, 'serratus_anterior@r': 0.3 }, mat: [-0.08, 1.95],
  }),

  // На правом боку: валик под задней стороной правого плеча, рука закинута за голову
  'n100577': (fig, log) => onFlank(fig, log, {
    from: -0.205, way: 0.085, turn: 24, part: /^upper_arm(_ease\d)?_r$/, headUp: false,
    spine: { side_bend: [1, 2, 2, 1, 0], flexion: 1 }, neck: { side_bend: 3, flexion: 3 },
    girdle: { r: { protraction: 6, elevation: 16 }, l: { protraction: 14, elevation: 0 } },
    arm: (b) => { for (let i = 0; i < 2; i++) b.aim('r', { u: V(0.12, 0, 1), m: V(0.3, 0.95, 0), bend: 42, twist: 0 }); Object.assign(b.arm.r, { hand: 6, deviation: 0, fixed: undefined }); },
    palm: { at: [0.12, -0.04] }, mat: [-0.6, 1.9], levels: { 'triceps@r': 1 }, pairs: ['предплечье r/голова', 'плечо r/голова', 'кисть r/голова'],
  }),

  // Ладони на полу, на валике одна голень, вторая лежит на ней: проход ровно, потом с носком внутрь
  'n100598': (fig, log) => oneShin(fig, log, { levels: { 'tibialis_anterior@r': 1, 'fibularis_longus@r': 0.9, 'fibularis_brevis@r': 0.7, 'extensor_digitorum_longus@r': 0.8 } }),
};
