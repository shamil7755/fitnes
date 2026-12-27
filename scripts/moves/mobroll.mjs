// Мобильность: раскатка роллом, движения лёжа и сидя на коврике.
import { V, tempo } from './lib/kit.mjs';
import { BREATHING, tide } from './lib/breath-air.mjs';
import { bothWays } from './lib/breath-circles.mjs';
import { kneesOver, twister } from './lib/breath-twist.mjs';
import { cycle } from './lib/cycle.mjs';
import { ankleOver, oneShin, onFlank } from './lib/mobroll.mjs';
import { YOGA, headAside, heelSlide, kneeCircle, pressUp } from './lib/mobroll-mat.mjs';
import { cradle, kneePress, pace, rocker } from './lib/mobroll-sit.mjs';
import { reachLeg, seatRoll } from './lib/rollers2.mjs';
import { matGear } from './lib/supine.mjs';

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

  // Лёжа на спине: согнутое колено рисует круг над тазом, таз и вторая нога лежат
  'n100612': (fig, log) => {
    const M = kneeCircle(fig, log), C = bothWays({ turns: 2, each: 2.4, rest: 0.4 });
    return cycle(M.b, log, { rhythm: C.rhythm, pose: (_, t) => { M.pose(C.angle(t)); }, levels: { 'iliacus@r': 1, 'psoas_major@r': 1, 'gluteus_medius@r': 0.9, 'gluteus_maximus@r': 0.7, 'rectus_femoris@r': 0.7, 'tensor_fasciae_latae@r': 0.6, 'deep_hip_rotators@r': 0.6 }, gear: () => [matGear(-0.02, { length: 1.86 })] });
  },

  // Лёжа на спине: пятка скользит по коврику к ягодице и обратно
  'n100621': (fig, log) => {
    const M = heelSlide(fig, log);
    return cycle(M.b, log, { rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2.6 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.6 }]), pose: (u) => { M.pose(u); }, levels: { 'hamstring@r': 1, 'quadriceps@r': 0.7, 'iliacus@r': 0.5, 'psoas_major@r': 0.5 }, gear: () => [matGear(-0.02, { length: 1.86 })] });
  },

  // Лёжа на спине, руки в стороны: оба согнутых колена лежат на полу справа, взгляд влево
  'n100650': (fig, log) => {
    const L = twister(fig, { turn: (w) => 60 * w, chest: 2.5, want: { seat: -4, loin: 6, ribs: 2 }, legs: kneesOver({ x: 0.041, z: 0.5, yaw: 3, tilt: 81.5, knees: 0.075 }) }, log), { b } = L, head = headAside(b, 62);
    const air = tide([[0, -0.2, 0.05], [2, 0.55, 0.6], [4.6, -0.25, 0.05], [7, 0.5, 0.6], [11, -0.2, 0.05]]);
    for (const w of [0, 0.5, 1]) { L.report(w); log(`голова довёрнута на ${head(w).toFixed(1)}° на сустав`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'hold', dur: 6 }, { id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.3 }]),
      pose: (u, t) => { L.pose(u, 'r'); head(u); return { tracks: { air: L.air(air(t)) } }; },
      levels: { 'external_oblique@l': 0.9, 'internal_oblique@l': 0.7, 'erector_spinae@l': 1, 'gluteus_medius@l': 0.8, 'gluteus_maximus@l': 0.8, 'tensor_fasciae_latae@l': 0.5 },
      gear: () => [matGear(-0.05, { length: 1.76 }), BREATHING],
    });
  },

  // Лёжа на животе: руки выпрямляются и поднимают грудь, таз и ноги лежат
  'n100634': (fig, log) => {
    const M = pressUp(fig, log, { bend: 16, palm: [0.22, 0.02] });
    return cycle(M.b, log, { rhythm: tempo([{ id: 'top', dur: 1.8 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 2.4 }]), pose: (u) => { M.pose(u, 30); }, levels: { lower_back: 1, triceps: 0.6, abs: 0.3 }, gear: () => [{ kind: 'mat', ...YOGA, length: 1.9, z: -0.09 }] });
  },

  // Сидя, под коленом валик: бедро напрягается и прижимает колено на пять секунд
  'n100619': (fig, log) => {
    const M = kneePress(fig, log), air = tide([[0, 0.1, 0.1], [2, 0.3, 0.6], [4.6, 0, 0.05], [6.3, 0.45, 0.6], [8, 0.1, 0.1]]);
    return cycle(M.b, log, {
      rhythm: tempo([{ id: 'hold', dur: 5 }, { id: 'down', dur: 0.9 }, { id: 'touch', dur: 1.2 }, { id: 'up', dur: 0.9 }]),
      pose: (u, t) => { const { down } = M.pose(u); return { tracks: { air: M.P.air(air(t)), squash: [Math.round(Math.max(0, down) * 1e4) / 1e4] } }; },
      levels: { 'quadriceps@r': 1, 'tibialis_anterior@r': 0.15 }, gear: () => [matGear(0.22, { length: 1.7 }), M.gear, BREATHING],
    });
  },

  // Сидя, руки держат голени: перекат на лопатки и обратно на стопы
  'n100638': (fig, log) => {
    const M = rocker(fig, log), ride = (k) => 1.5 * k ** 2 + k ** 3 - 1.5 * k ** 4;
    return cycle(M.b, log, { rhythm: pace([{ id: 'top', dur: 0.9 }, { id: 'down', dur: 1.7, ease: ride }, { id: 'up', dur: 1.7, ease: (k) => 1 - ride(1 - k) }]), warm: false, pose: (u) => void M.pose(u), levels: { rectus_abdominis: 1, transversus_abdominis: 0.7, obliques: 0.4, lower_back: 0.7, iliacus: 0.4, psoas_major: 0.4 }, gear: () => [matGear(-0.12, { length: 1.7 })] });
  },

  // Сидя: голень лежит поперёк на двух ладонях и покачивается
  'n100639': (fig, log) => {
    const M = cradle(fig, log, { up: 46 }), half = 1.5;
    return cycle(M.b, log, {
      rhythm: { total: half * 2, u: () => 1, phases: [{ id: 'hold', from: 0, to: half }, { id: 'top', from: half, to: half * 2 }] },
      pose: (_, t) => { M.pose(Math.cos((Math.PI * t) / half)); },
      levels: { 'gluteus_maximus@r': 1, 'piriformis@r': 1, 'deep_hip_rotators@r': 0.8, 'gluteus_medius@r': 0.7, 'adductor_magnus@r': 0.4 }, gear: () => [matGear(0.28, { length: 1.55 })],
    });
  },
};
