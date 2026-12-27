// Раскатка мячом: у стены, на полу, на столе и на стуле.
import { V, lerp, rad } from './lib/kit.mjs';
import { flip, flipQ } from './lib/body.mjs';
import { armTo } from './lib/flow-limbs.mjs';
import { openHand } from './lib/hands.mjs';
import { atWall, feetAt, route } from './lib/mobball.mjs';
import { F, backPair, belly, calfOnBall, hipCorner, innerThigh, kneesUp, seatFour, skullBase } from './lib/mobball-floor.mjs';
import { forearmOnBall, palmOnBall, soleOnBall } from './lib/mobball-seat.mjs';
import { behindBack } from './lib/neck3.mjs';
import { LOOSE, crossArms } from './lib/posterior-arms.mjs';
import { hang } from './lib/still-mobility.mjs';

/** Руки скрещены на груди: лопатки расходятся, и мяч ложится на мышцы между ними. */
const HUG = { girdle: { protraction: 16, elevation: 0 }, hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } } };
const BACK = /^(spine|scapula|clavicle)/;

export const moves = {
  // Спиной к стене, мяч сверху на правой трапеции: человек покачивается вдоль стены, мяч катится от шеи к плечу и обратно
  'n100592': (fig, log) => atWall(fig, log, {
    spot: { near: [-0.09, 1.415, 0.01], on: /^(spine|scapula|clavicle|neck)/ }, hips: [0, 0.8], feet: feetAt(0, { out: 0.54, half: 0.115 }),
    shape: (b, s, air) => { b.pitch = -17; b.spine = { flexion: [0, 0, 0, -1 - 0.5 * air, -1 - 0.5 * air] }; b.neck = { flexion: [9, 9, 8 + air], side_bend: 3 }; for (const k of ['r', 'l']) hang(b, k, { out: 0.16, fwd: -0.06, bend: 14 }); },
    way: route([['hold', 3, [0, 0]], ['out', 2.2, [0.05, 0.02]], ['in', 3, [-0.04, -0.03]], ['back', 1.4, [0, 0]]]),
    levels: { 'trapezius_upper@r': 1, 'trapezius_middle@r': 0.5, 'levator_scapulae@r': 0.6 },
  }),

  // Лицом к стене, мяч под правой ключицей, правая рука за спиной, левая ладонь на стене: мяч катится вверх-вниз, потом в стороны
  'n100580': (fig, log) => {
    const H = openHand(fig, { spread: 4 }), FACE = 168, n = V(Math.sin(rad(FACE)), 0, Math.cos(rad(FACE))), t = V(n.z, 0, -n.x), palm = { p: t.clone().multiplyScalar(-0.34).addScaledVector(n, H.lift - 0.001).setY(1.31), q: flipQ(H.turn(flip(n), flip(t.clone().multiplyScalar(0.12).setY(1)))), pole: V(0.7, -1, -0.3) };
    return atWall(fig, log, {
      face: FACE, spot: { near: [-0.115, 1.3, 0.17], on: /^(spine|scapula|clavicle|upper_arm(_ease\d)?_r)/ }, hips: [0, 0.8], feet: feetAt(FACE, { out: 0.44, along: -0.02, half: 0.12 }),
      prep: (b) => { behindBack(b, 'r', { to: V(-0.03, 1.0, -0.1), dir: V(1, 0.3, 0), pole: V(-1, -0.2, -0.9) }, log).start(1); b.fingers.l = H.fingers; b.setArm('l', { flexion: 70, abduction: 30, elbow: 90, supination: -120 }); },
      shape: (b, s, air) => { b.pitch = 8; b.spine = { flexion: [-0.5, -0.5, -0.5 * air, -0.5 * air, 0] }; b.neck = { flexion: [-4, -4, -3 - air], rotation: 13 }; },
      hands: (b) => armTo(b, 'l', palm),
      way: route([['hold', 3, [0, 0]], ['down', 1.8, [0, -0.05]], ['up', 2.6, [0, 0.045]], ['mid', 1.5, [0, 0]], ['side', 1.6, [-0.045, 0]], ['back', 1.6, [0, 0]]]),
      levels: { 'chest@r': 1, 'deltoid_anterior@r': 0.5 },
    });
  },

  // Правым плечом сзади к стене, рука расслаблена: мяч катается по задней части дельты
  'n100578': (fig, log) => atWall(fig, log, {
    face: 38, spot: { near: [-0.185, 1.295, -0.02], on: /^(spine|scapula|clavicle|upper_arm)/ }, hips: [0, 0.81], feet: feetAt(38, { out: 0.42, half: 0.115 }),
    prep: (b) => { hang(b, 'r', { out: 0.03, fwd: 0.24, bend: 24, girdle: { protraction: 8, elevation: -3 } }); hang(b, 'l', { out: 0.12, fwd: 0.05 }); },
    shape: (b, s, air) => { b.pitch = -4; b.roll = -4; b.spine = { flexion: [1, 1, 0, -0.5 * air, -0.5 * air] }; b.neck = { flexion: [3, 3, 2 + air], side_bend: 1 }; },
    way: route([['hold', 3, [0, 0]], ['down', 2, [0, -0.045]], ['up', 2.6, [0, 0.04]], ['back', 1.4, [0, 0]]]),
    levels: { 'deltoid_posterior@r': 1, 'infraspinatus@r': 0.5, 'teres_minor@r': 0.5 },
  }),

  // Правым боком поясницы к стене, руки скрещены: ноги чуть приседают, корпус немного наклоняется, мяч катается между рёбрами и тазом
  'n100593': (fig, log) => atWall(fig, log, {
    face: 32, spot: { near: [-0.112, 0.985, -0.01], on: /^(spine|pelvis)/ }, hips: [0, 0.795], feet: feetAt(32, { out: 0.36, half: 0.115 }),
    prep: (b) => crossArms(fig, b, HUG, log),
    shape: (b, s, air) => { b.pitch = 1; b.roll = 3.5; b.spine = { flexion: [1, 1, 0, -0.5 * air, -0.5 * air], side_bend: 0.8 + (s[2] ?? 0) }; b.neck = { flexion: [3, 2, 1 + air] }; },
    way: route([['hold', 3, [0, 0, 0]], ['down', 2.2, [0, -0.05, 1.5]], ['up', 2.8, [0, 0.035, -1]], ['back', 1.4, [0, 0, 0]]]),
    levels: { 'quadratus_lumborum@r': 1, 'lower_back@r': 1 },
  }),

  // Мяч под правой лопаткой: сначала прокат ногами, потом мяч стоит на месте, а предплечье поворачивается вверх и обратно
  'n100579': (fig, log) => {
    const O = openHand(fig, LOOSE).fingers;
    return atWall(fig, log, {
      face: 24, spot: { near: [-0.15, 1.244, -0.032], on: /^(spine|scapula|clavicle|upper_arm)/ }, hips: [0, 0.8], feet: feetAt(24, { out: 0.42, half: 0.115 }),
      prep: (b) => { hang(b, 'l', { out: 0.12, fwd: 0.05 }); b.fingers.r = O; Object.assign(b.arm.r, { protraction: 6, elevation: 0 }); },
      shape: (b, s, air) => {
        b.pitch = -5; b.spine = { flexion: [1, 1, 0, -0.5 * air, -0.5 * air] }; b.neck = { flexion: [3, 2, 1 + air] };
        const a = rad(lerp(-20, 72, s[2])), u = V(-0.35, -0.42, 0.84).normalize(), side = V(1, 0, 0).addScaledVector(u, -u.x).normalize(), up = side.clone().cross(u).multiplyScalar(-1);
        for (let i = 0; i < 2; i++) b.aim('r', { u, m: side.multiplyScalar(Math.cos(a)).addScaledVector(up.y < 0 ? up.multiplyScalar(-1) : up, Math.sin(a)), bend: 88, twist: 0 });
        Object.assign(b.arm.r, { hand: 4, deviation: 0, fixed: undefined });
      },
      way: route([['hold', 3, [0, 0, 0]], ['down', 2, [0, -0.035, 0]], ['up', 2.4, [0, 0.035, 0]], ['back', 1.3, [0, 0, 0]], ['turn', 2.8, [0, 0, 1]], ['return', 2.8, [0, 0, 0]]]),
      levels: { 'infraspinatus@r': 1, 'teres_minor@r': 0.6, 'deltoid_posterior@r': 0.4 },
    });
  },

  // Спиной к стене, мяч между позвоночником и правой лопаткой, руки скрещены: приседая и вставая, человек катает его вдоль внутреннего края лопатки
  'n100581': (fig, log) => atWall(fig, log, {
    spot: { near: [-0.05, 1.262, -0.05], on: BACK }, hips: [0, 0.8], feet: feetAt(0, { out: 0.36, half: 0.115 }),
    prep: (b) => crossArms(fig, b, HUG, log),
    shape: (b, s, air) => { b.pitch = -5; b.spine = { flexion: [1, 1, 0, -0.5 * air, -0.5 * air] }; b.neck = { flexion: [3, 2, 1 + air] }; },
    way: route([['hold', 3, [0, 0]], ['down', 2.4, [0, -0.07]], ['up', 3, [0, 0.045]], ['back', 1.4, [0, 0]]]),
    levels: { 'rhomboids@r': 1, 'trapezius_middle@r': 1, 'trapezius_lower@r': 0.8 },
  }),

  // Правым боком к стене, мяч на боковой части ягодицы, руки скрещены: колени сгибаются и разгибаются, мяч катается вверх-вниз
  'n100586': (fig, log) => atWall(fig, log, {
    face: 62, spot: { near: [-0.115, 0.935, 0.005], on: /^(pelvis|thigh|spine_01)/ }, hips: [0, 0.8], feet: feetAt(62, { out: 0.33, half: 0.1 }),
    prep: (b) => crossArms(fig, b, HUG, log),
    shape: (b, s, air) => { b.pitch = 1; b.roll = 2; b.spine = { flexion: [1, 1, 0, -0.5 * air, -0.5 * air], side_bend: 1.2, rotation: 3.2 }; b.neck = { flexion: [3, 2, 1 + air], side_bend: -1.5, rotation: -2 }; },
    way: route([['hold', 3, [0, 0]], ['down', 2.2, [0, -0.045]], ['up', 2.6, [0, 0.045]], ['back', 1.4, [0, 0]]]),
    levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.8, 'gluteus_maximus@r': 0.4 },
  }),

  // Сидя правой ягодицей на мяче, правая лодыжка на левом бедре, ладони сзади: тело покачивается, в остановке корпус наклонён к мячу
  'n100585': (fig, log) => seatFour(fig, log, {
    spot: { near: [-0.08, 0.88, -0.05], on: /^(pelvis|thigh)/ }, pitch: -58, spine: [6, 6, 5, 4, 2], neck: [7, 8, 8],
    way: route([['hold', 3, [0, 1]], ['forth', 2.2, [0.045, 0.3]], ['away', 3, [-0.045, 0.3]], ['back', 1.6, [0, 1]]]),
    levels: { 'gluteus_maximus@r': 1, 'piriformis@r': 1, 'deep_hip_rotators@r': 0.8, 'gluteus_medius@r': 0.5 },
  }),

  // Сидя, правая голень на мяче ниже икроножной мышцы, левая лодыжка сверху: голень едет по мячу, в остановке стопа тянется на себя
  'n100589': (fig, log) => calfOnBall(fig, log, {
    spot: { near: [-0.09, 0.115, 0.02], on: /^(shin(_ease\d)?|foot)_r$/ }, pitch: -45,
    way: route([['hold', 3, [0, 1, 0]], ['forth', 2.2, [0.04, 0, 1]], ['away', 3, [-0.04, 0, 1]], ['back', 1.8, [0, 1, 0]]]),
    levels: { 'soleus@r': 1, 'gastrocnemius_medial@r': 0.5, 'gastrocnemius_lateral@r': 0.5, 'tibialis_anterior@r': 0.3 },
  }),

  // Лёжа спиной на двух мячах в носке, ладони держат голову: ноги толкают тело, мячи катятся вдоль позвоночника от нижних рёбер до лопаток
  'n100582': (fig, log) => backPair(fig, log, {
    spots: [-1, 1].map((k) => ({ near: [k * 0.036, 1.16, -0.05], on: /^(spine|scapula|clavicle)/ })), half: 0.036, foot: kneesUp({ x: 0.12, z: 0.47, y: F, yaw: 8 }),
    way: route([['hold', 3, [0]], ['up', 2.4, [-0.09]], ['down', 3.8, [0.09]], ['back', 2.2, [0]]]),
    levels: { erector_spinae: 1, trapezius_lower: 1, trapezius_middle: 0.6, rhomboids: 0.6, lower_back: 0.5 },
  }),

  // На правом боку с поворотом к полу, мяч спереди-сбоку под тазовой костью: опора на предплечье, ладонь и левую стопу
  'n100584': (fig, log) => hipCorner(fig, log, {
    spot: { near: [-0.125, 0.838, 0.12], on: /^(pelvis|spine_01|thigh)/ }, turn: 35, twist: 4.2,
    way: route([['hold', 3, [0]], ['forth', 2, [0.035]], ['away', 2.6, [-0.035]], ['back', 1.4, [0]]]),
    levels: { 'tensor_fasciae_latae@r': 1, 'gluteus_medius@r': 0.5 },
  }),

  // Лёжа на животе на предплечьях, мяч под правой передней стороной таза: вес медленно переходит с рук на мяч
  'n100583': (fig, log) => belly(fig, log, {
    spot: { near: [-0.065, 0.97, 0.19], on: /^(pelvis|spine)/ }, up: { spine: [-4, -4, -4, -4, -3], neck: [-6, -7, -7] }, down: { spine: [-3, -3, -3, -3, -2], neck: [3, 5, 6] },
    way: route([['hold', 6, [0]], ['lift', 2.2, [1]], ['stay', 0.8, [1]], ['press', 3, [0]]]),
    levels: { 'psoas_major@r': 1, 'iliacus@r': 1, rectus_abdominis: 0.4 },
  }),

  // Лёжа на спине, два мяча в носке под основанием черепа: шея расслаблена, голова медленно поворачивается в стороны
  'n100591': (fig, log) => skullBase(fig, log, {
    spots: [-1, 1].map((k) => ({ near: [k * 0.034, 1.46, -0.02], on: /^(head|neck)/ })), half: 0.036,
    way: route([['hold', 4, [0]], ['right', 2, [-5]], ['right2', 1.2, [-5]], ['left', 3.4, [5]], ['left2', 1.2, [5]], ['back', 2, [0]]]),
    levels: { splenius: 1, semispinalis_capitis: 1, trapezius_upper: 0.4 },
  }),

  // Лицом вниз на предплечьях, ноги «лягушкой», мяч под внутренней стороной правого бедра: тело покачивается вдоль этого бедра
  'n100594': (fig, log) => innerThigh(fig, log, {
    spot: { near: [-0.03, 0.64, 0.1], on: /^thigh(_ease\d)?_r$/ }, spine: [-3, -4, -4, -4, -3], neck: [-3, -4, -4],
    way: route([['hold', 3, [0]], ['out', 2.2, [0.04]], ['in', 2.8, [-0.04]], ['back', 1.4, [0]]]),
    levels: { 'adductor_magnus@r': 1, 'adductor_longus@r': 1, 'gracilis@r': 0.6 },
  }),

  // Сидя на стуле, правая стопа на мяче: мяч катится под подошвой от пятки к пальцам и обратно
  'n100587': (fig, log) => soleOnBall(fig, log, {
    spot: { near: [-0.095, -0.07, 0.12], on: /^(foot|toes)_r$/, wide: 0.16 },
    way: route([['hold', 3, [0, 2]], ['heel', 2.2, [0.12, 7]], ['toes', 4, [-0.12, -4]], ['back', 2.2, [0, 2]]]),
    levels: { 'flexor_digitorum_brevis@r': 1, 'abductor_hallucis@r': 1, 'calves@r': 0.3 },
  }),

  // Сидя за столом, правая ладонь катает маленький мяч от основания кисти до пальцев
  'n100648': (fig, log) => palmOnBall(fig, log, {
    spot: { near: [-0.297, 0.748, 0.145], on: /^(hand|index|middle|ring|little)\w*_r$/, wide: 0.13 }, lean: (x) => 6 + x * 30, spine: [1, 2, 3, 3, 2], neck: [7, 7, 6],
    way: route([['hold', 3, [0]], ['heel', 2.2, [0.1]], ['fingers', 3.6, [-0.1]], ['back', 2, [0]]]),
    levels: { 'flexor_digitorum_superficialis@r': 1, 'palmaris_longus@r': 0.8, 'flexor_carpi_radialis@r': 0.6 },
  }),

  // Сидя за столом, правое предплечье лежит на мяче ладонью вверх: оно едет вперёд и назад, потом кисть сгибается и разгибается, а мяч стоит на точке
  'n100590': (fig, log) => forearmOnBall(fig, log, {
    spot: { near: [-0.285, 0.91, 0.045], on: /^(forearm|radius)(_ease\d)?_r$/ }, lean: (x) => 7 + x * 70, spine: [1, 2, 3, 3, 2], neck: [7, 7, 6],
    way: route([['hold', 3, [0, 0]], ['forth', 2, [0.05, 0]], ['away', 2.6, [-0.05, 0]], ['back', 1.4, [0, 0]], ['curl', 1.6, [0, 1]], ['extend', 2.4, [0, -1]], ['rest', 1.4, [0, 0]]]),
    levels: { 'extensor_digitorum@r': 1, 'extensor_carpi_ulnaris@r': 1, 'extensor_carpi_radialis_longus@r': 0.6, 'extensor_carpi_radialis_brevis@r': 0.6 },
  }),
};
