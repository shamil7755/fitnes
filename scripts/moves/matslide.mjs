// Слайдеры и скалолазы: планки, в которых стопы едут по полу на дисках, выкат с колен, скалолазы и отжимания с движением ног. Помощники — lib/matslide*.mjs.
import { between, ease, legsSlide, onDiscs, rollOut, saw, upDown } from './lib/matslide.mjs';
import { V, X, climb, legPush, raised, spin, toElbow } from './lib/matslide-air.mjs';
import { MAT, Prone, SPINE, elbow, palm, placed } from './lib/pushfloor.mjs';
import { tune, wave } from './lib/pushfloor-flow.mjs';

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

  // ---------- отжимания ----------
  // Из «собаки» грудь ныряет вперёд у самого пола и вверх, в прогиб, и той же дугой возвращается; ладони и носки стоят
  'n100424': (fig, log) => {
    const H = palm(fig, log, 8), b = new Prone(fig, { hand: H, feet: { x: 0.15 } }), spot = placed(H, 0.25, 1.142), how = { straight: elbow(30), bent: elbow(28, 0.45) };
    const dog = { line: 100, elbow: 6, phi: 44, spine: [1, 2, 2, 0, -2], neck: [6, 6, 4], blades: 4 }, dive = { line: 68, elbow: 84, phi: 50, spine: [0, 0, 0, -1, -2], neck: [-1, -1, -1], blades: -4 };
    const arch = { line: -24, elbow: 8, phi: 74, spine: [-8, -8, -7, -6, -4], neck: [-8, -8, -7], blades: 0 };
    // у пола грудь идёт низко и ровно: сначала за ладонями, потом между ними
    const skim = (key, z, gap) => { Object.assign(b, { pitch: 78, phi: { r: 62, l: 62 }, spine: { flexion: SPINE } }); return tune(b, key, ['line', 'elbow'], (o) => [(o.gapOf() - gap) * 100, (o.chest().z - z) * 100], spot, how); };
    const enter = skim({ id: 'у пола', line: 45, elbow: 119, phi: 55, spine: [-1, -2, -2, -3, -3], neck: [-9, -9, -8], blades: -9 }, 1.215, 0.056), low = skim({ id: 'между ладонями', line: 27, elbow: 110, phi: 62, spine: [-2, -3, -3, -3, -3], neck: [-9, -9, -8], blades: -10 }, 1.29, 0.046);
    log(`грудь у пола: излом ${enter.line.toFixed(0)} и ${low.line.toFixed(0)}°, локти ${enter.elbow.toFixed(0)} и ${low.elbow.toFixed(0)}°`);
    return wave(b, log, {
      spot, how, watch: (o) => `грудь и живот над ковриком ${(o.gapOf() * 100).toFixed(1)}, бёдра ${(o.gap(o.patch('бёдра', /^thigh/), V(0, 1, 0), o.floor) * 100).toFixed(1)}`,
      levels: { chest: 1, deltoid_anterior: 0.9, triceps: 0.5, serratus_anterior: 0.35, erector_spinae: 0.3, abs: 0.25 },
      phases: [['cobra', 1.2], ['open', 0.4], ['back', 2.5], ['dog', 0.4], ['dive', 1.2]],
      keys: [{ ...enter, t: 0 }, { ...low, t: 0.33 }, { id: 'прогиб', t: 1.2, ...arch }, { t: 1.6, ...arch }, { ...low, id: 'назад между ладонями', t: 2.5 }, { ...enter, id: 'назад у пола', t: 2.85 }, { id: 'назад', t: 3.4, ...dive }, { id: 'собака', t: 4.1, ...dog }, { t: 4.5, ...dog }, { id: 'нырок', t: 5.15, ...dive }],
      gear: () => [{ kind: 'mat', width: 0.9, length: 1.95, thick: MAT, z: 0.78 }],
    });
  },
  // Колено приходит к локтю ровно тогда, когда грудь внизу; стороны меняются
  'n100423': (fig, log) => {
    let thigh = null;
    return legPush(fig, log, {
      alternate: true, leg: (b, u) => { thigh ??= toElbow(b, [0.068, -0.05, -0.095]); return { free: { thigh, shin: V(0.2, -0.14, -0.97), point: 20 }, k: 1 - u, via: { thigh: V(-1, -0.2, -0.2), shin: V(0, 0.4, -1) }, late: 1.2, soon: 0.8, clear: 0.03 }; },
      time: [['down', 1.8], ['touch', 0.3], ['up', 1.3], ['top', 0.4]], first: 1.95,
      levels: { chest: 1, deltoid_anterior: 0.5, triceps: 0.5, abs: 0.5, obliques: 0.5, serratus_anterior: 0.35, quadriceps: 0.3 },
    });
  },
  // Прямая нога всё время поднята выше линии тела, таз ровный
  'n100425': (fig, log) => legPush(fig, log, {
    leg: (b) => { const d = raised(b, 16); return { free: { thigh: d, shin: d.clone().applyQuaternion(spin(X, 2)), point: 30 }, k: 1 }; },
    time: [['down', 2], ['touch', 0.3], ['up', 1.4], ['top', 0.5]], first: 2.15,
    levels: { chest: 1, triceps: 0.5, deltoid_anterior: 0.5, 'gluteus_maximus@r': 0.35, abs: 0.25 },
  }),
};
