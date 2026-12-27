// Слайдеры и скалолазы: планки, в которых стопы едут по полу на дисках, выкат с колен, скалолазы и отжимания с движением ног. Помощники — lib/matslide*.mjs.
import { between, ease, legsSlide, onDiscs, rollOut, saw, upDown } from './lib/matslide.mjs';
import { V, climb } from './lib/matslide-air.mjs';

const CLIMB = [['up', 1.0], ['top', 0.35], ['down', 1.0], ['touch', 0.25]];
const CORE = { rectus_abdominis: 1, external_oblique: 0.55, internal_oblique: 0.55, transversus_abdominis: 0.55 };

export const moves = {
  // ---------- стопы на дисках, руки прямые ----------
  // Оба колена под грудь, диски едут под таз; таз остаётся на высоте плеч
  'n100405': (fig, log) => {
    const { b, spot, how, place, plank } = onDiscs(fig, log), tuck = { ...plank, hip: 0.575, spine: [5, 6, 5, 3, 2], neck: [0, 0, 0], blades: 13, lift: -2 }, to = { thigh: 51 };
    return legsSlide(b, log, {
      spot, how, at: (u) => ({ trunk: { ...between(plank, tuck, u), hip: plank.hip + (tuck.hip - plank.hip) * u + 0.035 * 4 * u * (1 - u) }, r: { place, k: u, to }, l: { place, k: u, to } }),
      time: [['up', 1.4], ['top', 0.4], ['down', 1.6], ['touch', 0.4]], first: 1.6, way: upDown,
      levels: { ...CORE, deltoid_anterior: 0.5, quadriceps: 0.5, iliacus: 0.35, psoas_major: 0.35, serratus_anterior: 0.35 },
    });
  },
  // Прямые ноги врозь и вместе, корпус неподвижен
  'n100403': (fig, log) => {
    const { b, spot, how, place, plank } = onDiscs(fig, log), wide = 0.42;
    return legsSlide(b, log, {
      spot, how, at: (u) => { const p = { ...place, x: place.x + (wide - place.x) * u, yaw: 4 - 14 * u, turn: 14 * u }; return { trunk: plank, r: { place: p }, l: { place: p } }; },
      time: [['up', 1.4], ['top', 0.4], ['down', 1.4], ['touch', 0.4]], first: 1.6, way: upDown,
      levels: { ...CORE, deltoid_anterior: 0.5, gluteus_medius: 0.5, adductor_longus: 0.5, adductor_brevis: 0.5, adductor_magnus: 0.5, serratus_anterior: 0.35 },
    });
  },
  // Колени по очереди к груди, оба диска едут навстречу друг другу; корпус неподвижен
  'n100404': (fig, log) => {
    const { b, spot, how, place, plank } = onDiscs(fig, log), trunk = { ...plank, hip: 0.508, spine: [2, 2, 2, 1, 0], blades: 11 }, to = { thigh: 50 };
    return legsSlide(b, log, {
      spot, how, at: (u) => ({ trunk, r: { place, k: u, to }, l: { place, k: 1 - u, to } }),
      time: [['top', 0.3], ['down', 0.9], ['touch', 0.3], ['up', 0.9]], first: 0.1, way: upDown,
      levels: { ...CORE, deltoid_anterior: 0.5, quadriceps: 0.5, iliacus: 0.35, psoas_major: 0.35, serratus_anterior: 0.35 },
    });
  },
  // Таз вверх, прямые ноги едут к рукам
  'n100406': (fig, log) => {
    const { b, spot, how, place, plank } = onDiscs(fig, log), pike = { ...plank, hip: 0.885, spine: [1, 1, 0, -1, -1], neck: [2, 3, 3], blades: 4, lift: 7, lean: -0.05 };
    return legsSlide(b, log, {
      spot, how, at: (u) => { const p = { ...place, phi: 64 - 16 * u }; return { trunk: between(plank, pike, u), r: { place: p }, l: { place: p } }; },
      time: [['up', 1.6], ['top', 0.5], ['down', 1.8], ['touch', 0.4]], first: 1.85, way: upDown,
      levels: { ...CORE, deltoid_anterior: 0.6, serratus_anterior: 0.35, latissimus_dorsi: 0.3 },
    });
  },

  // ---------- предплечья и ладони ----------
  // Тело едет назад и вперёд на дисках под стопами, плечи качаются вокруг локтей
  'n100402': (fig, log) => saw(fig, log, {
    ahead: 0.03, back: -0.13, time: [['down', 1.5], ['touch', 0.3], ['up', 1.3], ['top', 0.3]], first: 1.65, way: (p) => 1 - upDown(p),
    levels: { ...CORE, latissimus_dorsi: 0.5, deltoid_anterior: 0.5, serratus_anterior: 0.35, triceps_long: 0.3 },
  }),
  // Ладони на дисках уходят из-под плеч вперёд, пока тело не вытянется в линию; назад первым идёт живот
  'n100422': (fig, log) => rollOut(fig, log, {
    knee: 0.11,
    near: { thigh: 2, arms: 0, spine: [5, 6, 5, 4, 2], neck: [-4, -4, -4], blades: 9, lift: -2, bend: 5 }, far: { thigh: 69, arms: 72, spine: [2, 2, 1, 1, 0], neck: [-5, -5, -5], blades: 2, lift: 10, bend: 5 },
    time: [['down', 2.2], ['touch', 0.5], ['up', 1.8], ['top', 0.4]], first: 2.45,
    way: ({ id, x }) => (id === 'touch' ? [1, 1] : id === 'top' ? [0, 0] : id === 'down' ? [ease(x, 0, 1), ease(x, 0, 1)] : [1 - ease(x, 0.05, 1), 1 - ease(x, 0, 0.96)]),
    levels: { ...CORE, latissimus_dorsi: 0.5, serratus_anterior: 0.35, deltoid_anterior: 0.35, triceps_long: 0.3 },
  }),

  // ---------- скалолазы на коврике ----------
  // Колено выходит наружу, к локтю той же стороны; стороны меняются
  'n100397': (fig, log) => climb(fig, log, {
    body: { pitch: 3, yaw: 0, side: 0, spine: [1, 1, 1, 1, 0], neck: 1, blades: 3 }, free: { past: [0.09, 0, -0.02], shin: V(0.1, -0.2, -0.97), point: 25 }, via: { thigh: V(-0.8, -0.55, -0.1), shin: V(0, 0.8, -1) }, late: 1.2, soon: 0.8, clear: 0.04,
    time: CLIMB, first: 1.17,
    levels: { ...CORE, external_oblique: 0.8, internal_oblique: 0.8, deltoid_anterior: 0.5, quadriceps: 0.45, iliacus: 0.35, psoas_major: 0.35, serratus_anterior: 0.35 },
  }),
  // На предплечьях: колено к груди, таз не поднимается, нога проносится чуть в стороне
  'n100398': (fig, log) => climb(fig, log, {
    low: true, body: { pitch: 0.5, spine: [4, 4, 4, 2, 1], neck: 2, blades: 6 }, free: { thigh: V(-0.07, -0.56, 0.826), shin: V(0, -0.05, -1), point: 60 }, via: { thigh: V(-1, -0.1, 0), shin: V(0, 0.5, -1) }, late: 1.2, soon: 0.8, clear: 0.03,
    time: [['up', 1.1], ['top', 0.3], ['down', 1.1], ['touch', 0.2]], first: 1.25,
    levels: { ...CORE, deltoid_anterior: 0.5, quadriceps: 0.45, iliacus: 0.35, psoas_major: 0.35, serratus_anterior: 0.35 },
  }),
};
