// Растяжка корпуса и рук: лёжа на коврике, сидя на стуле, стоя с руками в замке, связка с выпадом и перекаты в глубоком приседе.
import * as THREE from 'three';
import { V, lerp, rad, round, s5 } from './lib/kit.mjs';
import { Body, SIDES, X, Y, Z, at, cm, elbowTo, facing, flip, flipQ, spin, xyz } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { breath, hold } from './lib/stretch-pose.mjs';
import { armText, bisect, floorText, holdThigh, layLeg, lieDown, matUnder, skinText, table } from './stretch2.mjs';
import { openHand } from './lib/hands.mjs';
import { flow } from './lib/flow-keys.mjs';
import { ahead, behind } from './lib/stretch4-clasp.mjs';
import { crossed, strapped } from './lib/stretch4-mat.mjs';
import { chairTwist, course, rocking, withHeel } from './lib/stretch4-more.mjs';

/** Смесь двух поз: [начало, растяжение] → число или список для u. */
const mix = (a, u) => (Array.isArray(a[0]) ? a[0].map((v, i) => lerp(v, a[1][i], u)) : lerp(a[0], a[1], u));

export const moves = {
  // Лёжа: каждая ладонь держит своё бедро сзади у колена, колени вместе идут к плечам
  'knees-to-chest': (fig, log) => {
    const b = new Body(fig);
    const shape = (u) => {
      b.spine = { flexion: mix([[2, 2, 1, -2, -2], [10, 9, 5, -3, -5]], u) };
      for (const s of SIDES) {
        b.leg[s] = { thigh: { flexion: mix([115, 128], u), abduction: mix([5, 9], u), rotation: 2 }, shin: { flexion: mix([88, 98], u) }, foot: { dorsiflexion: -16 }, toes: {} };
        Object.assign(b.arm[s], { protraction: mix([16, 2], u), elevation: mix([3, 0], u) });
      }
    };
    const lying = table(6, (u) => { shape(u); return lieDown(b, -0.36); });
    const body = (u) => { shape(u); const [pitch, neck, y, z] = lying(u); b.pitch = pitch; b.neck = { flexion: neck }; b.shift.set(0, y, z); };
    body(1);
    log(`таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, колено ${xyz(b.joint('shin_r'))}, стопа ${xyz(b.joint('foot_r'))}`);
    const holds = SIDES.map((s) => holdThigh(b, s, [{ s, k: 0.56, turn: 38, tilt: 0.12, pole: V(s === 'r' ? -0.9 : 0.9, -0.45, 0) }], log)), arms = () => holds.flatMap((h) => h());
    for (const u of [1, 0.5, 0]) { body(u); log(`u ${u}: ${armText(arms())}`); log('   коврик, мм: ' + floorText(b)); log('   кожа, мм: ' + skinText(b, ['кисть r/голень r', 'кисть r/бедро r', 'кисть r/кисть l', 'кисть r/бедро l', 'предплечье r/бедро r', 'предплечье r/корпус', 'бедро r/корпус', 'бедро r/бедро l', 'голень r/бедро r', 'голень r/голень l', 'стопа r/стопа l'])); }
    return cycle(b, log, { rhythm: hold(), pose: (u, t) => { body(u - 0.03 * breath(t)); arms(); }, levels: { lower_back: 1, gluteus_maximus: 0.8 }, gear: () => [matUnder(b)] });
  },

  // Стоя: пальцы в замке за спиной, прямые руки уходят назад и вверх, лопатки сводятся
  'clasped-hands-chest-stretch': (fig, log) => {
    const b = new Body(fig), feet = { x: 0.11, z: 0, yaw: 9 };
    stand(b, { feet, hip: 0.872 }, log);
    const body = (u, t) => {
      const air = -0.5 * breath(t);
      b.spine = { flexion: mix([[0, 0, 0, 0, 0], [0, -1, -2, -3, -3]], u).map((v, i) => v + (i > 2 ? air : 0)) }; b.neck = { flexion: mix([0, 2.5], u) };
    };
    const arms = behind(b, { angle: [22, 46], girdle: { protraction: [-6, -16], elevation: [0, 1] } });
    const res = cycle(b, log, {
      rhythm: hold(1.8), pose: (u, t) => { body(u, t); arms.put(u); },
      levels: { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 1, pectoralis_major_abdominal: 0.8, deltoid_anterior: 0.8, biceps_brachii_short: 0.4, biceps_brachii_long: 0.4, rhomboids: 0.35 }, gear: () => [],
    });
    for (const u of [1, 0.5, 0]) { body(u, 0); arms.put(u); log(`u ${u}: ${arms.text()}; ${skinText(b, ['кисть r/кисть l', 'кисть r/корпус', 'предплечье r/корпус', 'плечо r/корпус', 'кисть r/бедро r'])}`); }
    return res;
  },

  // Стоя: пальцы в замке ладонями от себя, руки тянутся вперёд, верх спины округляется, лопатки расходятся
  'upper-back-stretch': (fig, log) => {
    const b = new Body(fig), feet = { x: 0.11, z: 0, yaw: 9 };
    stand(b, { feet, hip: 0.872 }, log);
    const body = (u, t) => { const air = -0.5 * breath(t); b.spine = { flexion: mix([[0, 0, 0, 0, 0], [-1, 2, 6, 9, 9]], u).map((v, i) => v + (i > 2 ? air : 0)) }; b.neck = { flexion: mix([[0, 0, 0], [7, 6, 4]], u) }; b.shift.z = z0 - 0.02 * u; b.steps(feet); };
    const z0 = b.shift.z, arms = ahead(b, { drop: [16, 8], bend: [62, 34], girdle: { protraction: [2, 26], elevation: [-1, 0] } });
    body(1, 0); arms.put(1);
    const res = cycle(b, log, { rhythm: hold(1.8), pose: (u, t) => { body(u, t); arms.put(u); }, levels: { rhomboids: 1, trapezius_middle: 1, trapezius_lower: 0.6, deltoid_posterior: 0.6, latissimus_dorsi: 0.4 }, gear: () => [] });
    for (const u of [1, 0.5, 0]) { body(u, 0); arms.put(u); log(`u ${u}: ${arms.text()}; ${skinText(b, ['кисть r/кисть l', 'предплечье r/корпус', 'плечо r/корпус'])}`); }
    return res;
  },

  // Лёжа: левая нога прямая на коврике, правая поднята, ремень на подушечке стопы; кулаки тянут его к груди
  'strap-hamstring-stretch': (fig, log) => {
    const M = strapped(fig, { leg: [76, 93], knee: [9, 4], point: [8, -6], hands: [0.1, 0.43, -0.27] }, log);
    M.show();
    const res = cycle(M.b, log, { rhythm: hold(), grips: 'rl', pose: (u, t) => M.pose(u - 0.03 * breath(t)), levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.6, 'gastrocnemius_lateral@r': 0.6, 'soleus@r': 0.4 }, gear: M.gear });
    return res;
  },

  // Лёжа: таз повёрнут, согнутая левая нога лежит поперёк тела, правая ладонь держит её у колена; лопатки на коврике, голова повёрнута в другую сторону
  'lying-knee-cross-stretch': (fig, log) => {
    const M = crossed(fig, { twist: [30, 66], chest: [2, 9], thigh: [104, 94], adduct: [8, 22], spinout: [0, 16], knee: [92, 82], head: [14, 58], right: { x: 0.09, roll: [16, 40] } }, log);
    M.show();
    return cycle(M.b, log, { rhythm: hold(2), pose: (u, t) => { M.body(u - 0.03 * breath(t)); M.arms(); }, levels: { 'gluteus_maximus@l': 1, 'gluteus_medius@l': 0.8, 'piriformis@l': 0.8, lower_back: 1, 'obliques@l': 0.5 }, gear: () => [M.mat()] });
  },

  // Сидя на стуле: пальцы в замке на затылке, три поворота вправо, потом наклон — левый локоть идёт к полу внутри от правого колена
  'seated-spinal-twist': (fig, log) => {
    const chair = { kind: 'neckchair', top: 0.45, half: 0.21, from: -0.25, to: 0.17, thick: 0.034, back: 0.86 };
    const M = chairTwist(fig, {
      chair, feet: { x: 0.27, z: 0.4, yaw: 24 }, twist: { spine: 9, neck: 4 }, bend: { pitch: 48, spine: [11, 14, 15, 14, 10], twist: 8, side: [-2, -3, -3, -3, -2], neck: 4 },
      elbows: { r: [V(-1, 0, 0.45), V(-1, 0, 0.35)], l: [V(-1, 0, 0.45), V(-0.55, 0, 1)] },
    }, log);
    M.show();
    const { rhythm, at: now } = course([
      { id: 'top', dur: 0.6, turn: 1, lean: 0 }, { id: 'down', dur: 0.9, turn: 0.35, lean: 0 }, { id: 'up', dur: 0.9, turn: 1, lean: 0 }, { id: 'top', dur: 0.4, turn: 1, lean: 0 },
      { id: 'down', dur: 0.9, turn: 0.35, lean: 0 }, { id: 'up', dur: 0.9, turn: 1, lean: 0 }, { id: 'top', dur: 0.4, turn: 1, lean: 0 },
      { id: 'hold', dur: 2.2, turn: 1, lean: 1 }, { id: 'hold', dur: 1.2, turn: 1, lean: 1 }, { id: 'touch', dur: 2.2, turn: 0, lean: 0 }, { id: 'touch', dur: 0.4, turn: 0, lean: 0 }, { id: 'up', dur: 1.2, turn: 1, lean: 0 },
    ]);
    return cycle(M.b, log, { rhythm, pose: (_, t) => { const { turn, lean } = now(t); M.pose(turn, lean); }, levels: { obliques: 1, lower_back: 0.8, latissimus_dorsi: 0.6, rhomboids: 0.4 }, gear: () => [chair] });
  },

  // Глубокий присед с широкими стопами: вес переходит с ноги на ногу, другая нога выпрямляется и стоит на пятке, носок вверх
  'deep-squat-rocking': (fig, log) => {
    const M = rocking(fig, { wide: 0.5, yaw: [32, 62], up: 62, hip: [0.4, 0.31], lean: [30, 34], out: 0.385 }, log);
    M.show();
    const { rhythm, at: now } = course([{ id: 'hold', dur: 0.8, side: 1 }, { id: 'up', dur: 2.2, side: -1 }, { id: 'hold', dur: 0.8, side: -1 }, { id: 'up', dur: 2.2, side: 1 }]);
    return cycle(M.b, log, { rhythm, pose: (_, t) => { M.pose(now(t).side); }, levels: { abductors: 1, gluteal: 0.8, quadriceps: 0.5, hamstring: 0.4 }, gear: () => [] });
  },

  // Связка: выпад с прямым корпусом → левое предплечье у стопы → ладони по бокам стопы, передняя нога прямая, носок поднят
  'worlds-greatest-stretch': (fig, log) => withHeel(fig, () => {
    const palm = openHand(fig, { spread: 4 }, log), b = new Body(fig), MAT = { kind: 'mat', width: 0.72, length: 1.9, thick: 0.012, z: -0.42 };
    const CHEST = { at: V(-0.0325, 1.13, 0.285), fingers: V(0, 1, 0.25), palm: V(1, 0, 0), pole: V(-0.9, -0.55, 0) }; // ладони вместе у груди
    const AWAY = V(-0.2, 1.2, 0.36); // свободная рука идёт к полу и обратно перед грудью
    return flow(b, log, {
      palm, floor: MAT.thick, feet: { front: { x: 0.1, z: 0, yaw: 4 }, back: { x: 0.1, z: -1.02, yaw: 1 } },
      hands: { front: { x: 0.14, z: 0.34, yaw: -8, pole: V(-0.5, -0.6, -0.6) }, inside: { x: -0.04, z: 0.31, yaw: -4, pole: V(0.35, -1, -0.6) }, brace: { x: 0.24, z: 0.27, yaw: -14, pole: V(-1, 0, -0.45) }, out: { x: 0.25, z: 0.12, yaw: -14, pole: V(-1, 0, -0.3) }, near: { x: 0.03, z: 0.12, yaw: -20, pole: V(-1, 0, -0.3) } },
      keys: [
        { id: 'elbow', dur: 2.8, hold: 2.2, phase: ['down', 'hold'], place: { y: 0.42, z: -0.46, shoulder: 0.335 }, by: ['y', 'z', 'pitch'], spine: [5, 5, 4, 2, 0], neck: [-5, -5, -4], girdle: [6, 0], feet: { l: ['front', 0], r: ['back', 64] }, knees: { l: 34, r: 0 }, body: { sway: -0.11 }, hands: { l: 'inside', r: 'brace' }, reach: { l: { line: true, over: V(0.07, 1.35, 0.4) }, r: { line: true, over: AWAY } }, shift: { knees: [-1.3, 0], body: [-1.3, 0] } },
        { id: 'cross', dur: 1.5, phase: ['up', 'up'], place: { y: 0.56, z: -0.42, shoulder: 0.47 }, by: ['y', 'z', 'shoulder'], spine: [6, 7, 6, 4, 2], neck: [-1, -1, -1], girdle: [8, 1], feet: { l: ['front', -6], r: ['back', 62] }, knees: { l: 24, r: 0 }, body: { sway: -0.06 }, hands: { l: 'front', r: 'brace' } },
        { id: 'straight', dur: 1.5, hold: 2.2, phase: ['up', 'hold'], place: { 'knee.l': 5, 'elbow.r': 12, y: 0.7 }, by: ['y', 'z', 'shoulder'], spine: [7, 8, 8, 6, 4], neck: [1, 1, 1], girdle: [8, 2], feet: { l: ['front', -26], r: ['back', 58] }, knees: 0, body: {}, hands: { l: 'out', r: 'near' } },
        { id: 'lunge', dur: 3.2, hold: 2.2, phase: ['touch', 'hold'], place: { y: 0.48, z: -0.42, pitch: 3 }, by: ['y', 'z', 'pitch'], spine: [-1, -1, 0, 0, 0], neck: [0, 0, 0], girdle: [0, 0], feet: { l: ['front', 0], r: ['back', 66] }, knees: { l: 2, r: 0 }, body: {}, hands: CHEST, reach: { line: true, over: AWAY } },
      ],
      levels: { hamstring: 1, 'iliacus@r': 0.9, 'psoas_major@r': 0.9, 'rectus_femoris@r': 0.7, gluteal: 0.6, abductors: 0.5 },
      gear: () => [MAT],
    });
  }),
};
