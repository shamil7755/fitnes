// Махи в стороны: удержания, частичный мах, до подбородка, сочетания махов вперёд и в стороны, одной рукой с гантелью и на блоке.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, cm } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { onWaist } from './lib/cablecurls-hold.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { LOOSE } from './lib/posterior-arms.mjs';
import { oneArm } from './lib/raises-one.mjs';
import { only } from './lib/still-raises.mjs';
import { ahead, arc, fly, front, onBack, onRail, reachOut, road, side, sweep, tilted } from './lib/sideraise.mjs';

const held = (fig, log, slant = 8, r = KNURL) => ({ ...gripFor(fig, r, slant, log), slant });
const SIDE = { deltoid_lateral: 1, deltoid_anterior: 0.5, supraspinatus: 0.5, trapezius_upper: 0.45, serratus_anterior: 0.3 };
/** Мах и вперёд, и в стороны: работают передняя и средняя часть плеч. */
const BOTH = { deltoid_anterior: 1, deltoid_lateral: 0.9, pectoralis_major_clavicular: 0.45, trapezius_upper: 0.45, supraspinatus: 0.4, serratus_anterior: 0.35 };
const FEET = { x: 0.125, z: 0, yaw: 10 };
/** Повтор начинается наверху: это кадр для картинки. */
const RAISE = [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.3 }];
/** Рука идёт от другого бедра: путь длиннее, поэтому и времени больше. */
const FAR = [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.75 }];
/** Одиночная рукоять блока. */
const HANDLE = 0.0165;
const upright = (b, log, more = {}) => stand(b, { feet: FEET, hip: 0.872, lean: 2, spine: 0, neck: [-1, -1, 0], ...more }, log);

/** Удержание на высоте top: вход, несколько секунд ровного напряжения с дыханием, выход. */
function hold(fig, log, { feet = FEET, hip = 0.872, way, dur = 3.6, levels = SIDE, kg = 8 }) {
  const b = upright(new Body(fig, held(fig, log)), log, { feet, hip, lean: 0.5 }), spine = b.spine;
  const r = road([{ id: 'hold', dur, way, a: 1 }, { id: 'down', dur: 2, way, a: 1, b: 0 }, { id: 'touch', dur: 0.4, way, a: 0 }, { id: 'up', dur: 1.8, way, a: 0, b: 1 }]);
  return fly(b, log, {
    road: r, hang: way(0), lead: [[way, 0, 1]], levels, gear: (f) => dumbbells(kg)(b, f),
    live: (t, w) => { // вдох и выдох за время удержания, плечи чуть дрожат от усилия
      const x = t < dur ? (1 - Math.cos((t / dur) * Math.PI * 2)) / 2 : 0, shake = x * Math.sin(t * Math.PI * 2 * 1.9);
      b.spine = { ...spine, flexion: [0, 0, 0, 0, 0].map((k, i) => k - (i > 1 ? 0.55 * x : 0)) };
      return { girdle: [w.girdle[0], w.girdle[1] + 0.5 * x + 0.25 * shake] };
    },
  });
}

/** Махи вперёд и в стороны стоя: когда гантели впереди, тело чуть отклоняется назад и уравновешивает их. */
function mixed(fig, log, { legs, start = 0, hang, lead, fit, bend = 14, levels = BOTH }) {
  const b = new Body(fig, held(fig, log, 9)), mid = b.arch(FEET);
  const body = (w) => { const d = w.d.clone().normalize(), out = Math.max(0, d.z); stand(b, { feet: FEET, hip: 0.872, lean: lerp(1, -0.8, out), spine: 0, neck: [-0.5, -0.5, 0.5], load: [[0.08, V(0, 1, mid + 0.6 * d.z)]] }); };
  return fly(b, log, { road: road(legs, start), hang, lead, body, fit, levels, gear: (f) => dumbbells(8)(b, f) });
}

export const moves = {
  // Буква «Т»: прямые руки точно в стороны на высоте плеч
  'n359': (fig, log) => hold(fig, log, { feet: { x: 0.165, z: 0, yaw: 12 }, hip: 0.868, way: side({ low: 9, turn: [18, 5], bend: 5, pinky: 0.03 }) }),

  // Руки остановлены на высоте пояса
  'n1633': (fig, log) => hold(fig, log, { way: side({ low: 9, top: 50, turn: [22, 12], bend: 10, pinky: 0.05 }), kg: 10 }),

  // Прямые руки поднимаются на две трети обычного маха
  'n555': (fig, log) => {
    const b = upright(new Body(fig, held(fig, log)), log, { feet: { x: 0.155, z: 0, yaw: 10 }, hip: 0.869 }), way = side({ low: 9, top: 70, turn: [20, 12], bend: 6, pinky: 0.2 });
    return fly(b, log, { road: road([{ id: 'top', dur: 1, way, a: 1 }, { id: 'down', dur: 2, way, a: 1, b: 0 }, { id: 'touch', dur: 0.3, way, a: 0 }, { id: 'up', dur: 1.2, way, a: 0, b: 1 }]), hang: way(0), lead: [[way, 0, 1]], levels: SIDE, gear: (f) => dumbbells(12)(b, f) });
  },

  // Локти ведут и всё время выше кистей; гантели кончают путь почти у высоты подбородка
  'n239': (fig, log) => {
    const b = upright(new Body(fig, held(fig, log, 10)), log);
    // предплечье сначала висит под локтем, а к концу почти догоняет его
    const F = [V(-0.09, -1, 0.34), V(-0.66, -0.95, 0.72), V(-0.6, -0.07, 0.8)], fore = (k) => F[0].clone().multiplyScalar((1 - k) ** 2).addScaledVector(F[1], 2 * k * (1 - k)).addScaledVector(F[2], k * k);
    const way = (k) => ({ upper: reachOut(lerp(9, 107, k), lerp(-8, 20, k)), fore: fore(k), axis: V(lerp(-0.88, -0.83, k), lerp(0, 0.04, k), lerp(-0.47, -0.56, k)), girdle: [2, lerp(-3, 0, k)] });
    return fly(b, log, { road: road([{ id: 'top', dur: 1, way, a: 1 }, { id: 'down', dur: 2, way, a: 1, b: 0 }, { id: 'touch', dur: 0.3, way, a: 0 }, { id: 'up', dur: 1.4, way, a: 0, b: 1 }]), hang: way(0), lead: [[way, 0, 1]], begin: -60, levels: SIDE, gear: (f) => dumbbells(8)(b, f) });
  },

  // В стороны, вниз и сразу вперёд, вниз: одно повторение
  'n1298': (fig, log) => {
    const S = side({ bend: 9 }), A = ahead({ bend: 9 });
    return mixed(fig, log, {
      hang: S(0), lead: [[S, 0, 1]], fit: [3.8],
      legs: [{ id: 'hold', dur: 0.45, way: S, a: 1 }, { id: 'down', dur: 1.8, way: S, a: 1, b: 0 }, { id: 'touch', dur: 0.1, way: S, a: 0 }, { id: 'front', dur: 1.25, way: A, a: 0, b: 1 }, { id: 'ahead', dur: 0.45, way: A, a: 1 }, { id: 'down', dur: 1.8, way: A, a: 1, b: 0 }, { id: 'touch', dur: 0.1, way: A, a: 0 }, { id: 'up', dur: 1.25, way: S, a: 0, b: 1 }],
    });
  },

  // Через повторение: раз вперёд, большие пальцы сверху, раз в стороны; между повторениями пауза у боков
  'n14': (fig, log) => {
    const S = side(), A = ahead({ palm: false });
    return mixed(fig, log, {
      hang: A(0), lead: [[A, 0, 1]], fit: [4.3],
      legs: [{ id: 'hold', dur: 0.4, way: A, a: 1 }, { id: 'down', dur: 1.9, way: A, a: 1, b: 0 }, { id: 'touch', dur: 0.6, way: A, a: 0 }, { id: 'side', dur: 1.25, way: S, a: 0, b: 1 }, { id: 'out', dur: 0.4, way: S, a: 1 }, { id: 'down', dur: 1.9, way: S, a: 1, b: 0 }, { id: 'touch', dur: 0.6, way: S, a: 0 }, { id: 'up', dur: 1.25, way: A, a: 0, b: 1 }],
    });
  },

  // Вперёд, на весу в стороны, вниз
  'n672': (fig, log) => {
    const S = side(), A = ahead(), W = sweep();
    return mixed(fig, log, {
      hang: A(0), lead: [[A, 0, 1], [W, 0, 0.5]], start: 0.2 + 0.62, fit: [1.2],
      legs: [{ id: 'hold', dur: 0.2, way: A, a: 1 }, { id: 'hold', dur: 1.6, way: W, a: 0, b: 1 }, { id: 'hold', dur: 0.35, way: W, a: 1 }, { id: 'down', dur: 2, way: S, a: 1, b: 0 }, { id: 'touch', dur: 0.3, way: S, a: 0 }, { id: 'up', dur: 1.3, way: A, a: 0, b: 1 }],
    });
  },

  // В стороны, на весу вперёд, вниз к бёдрам и обратно тем же путём
  'n968': (fig, log) => {
    const S = side(), F = front(), W = sweep();
    return mixed(fig, log, {
      hang: S(0), lead: [[S, 0, 1], [W, 1, 0.5]], start: 0.4 + 0.65, fit: [5.9],
      legs: [{ id: 'hold', dur: 0.4, way: S, a: 1 }, { id: 'hold', dur: 1.5, way: W, a: 1, b: 0 }, { id: 'hold', dur: 0.15, way: F, a: 1 }, { id: 'down', dur: 1.8, way: F, a: 1, b: 0 }, { id: 'touch', dur: 0.2, way: F, a: 0 },
        { id: 'back', dur: 1.25, way: F, a: 0, b: 1 }, { id: 'back', dur: 0.15, way: F, a: 1 }, { id: 'back', dur: 1.5, way: W, a: 0, b: 1 }, { id: 'back', dur: 0.2, way: W, a: 1 }, { id: 'down', dur: 1.8, way: S, a: 1, b: 0 }, { id: 'touch', dur: 0.2, way: S, a: 0 }, { id: 'up', dur: 1.25, way: S, a: 0, b: 1 }],
    });
  },

  // Левая рука держится за спинку скамьи, прямой корпус чуть наклонён от неё; кисть наверху наклонена, как с кувшином
  'n509': (fig, log) => {
    const b = tilted(new Body(fig, held(fig, log)), { tilt: 8, feet: { x: 0.1, z: 0, yaw: 9 }, long: 0.812, share: 0.4, neck: 0.5 }, log), bench = onBack(b, { top: 1.04, z: 0.08, bend: 14, turn: V(-0.55, 0, 0.83) }, log), way = side({ low: 7, turn: [20, 13], bend: 14, pinky: 0.24 });
    return fly(b, log, {
      one: true, road: road([{ id: 'top', dur: 1, way, a: 1 }, { id: 'down', dur: 2, way, a: 1, b: 0 }, { id: 'touch', dur: 0.3, way, a: 0 }, { id: 'up', dur: 1.3, way, a: 0, b: 1 }]), hang: way(0), lead: [[way, 0, 1]],
      levels: only(SIDE), gear: (f) => [...dumbbells(8, { only: 'r' })(b, f), bench],
    });
  },

  // Блок перед человеком: трос тянет руку вперёд, наверху большой палец смотрит вперёд и вверх
  'n1481': (fig, log) => {
    const b = upright(new Body(fig, held(fig, log, 8, HANDLE)), log);
    onWaist(b, log);
    return oneArm(b, log, {
      post: { at: [-0.2, 1.02], turn: 180, pulley: 0.2, r: HANDLE, side: 'r', picked: 2 }, rhythm: tempo(RAISE), protraction: [4, -4], elevation: [-2, 0], begin: -60,
      arm: (u) => ({ d: reachOut(lerp(14, 89, u), lerp(56, 5, u)), bend: 15, axis: V(-lerp(0.85, 0.14, u), -lerp(0.1, 0.4, u), -lerp(0.55, 0.9, u)), pole: V(lerp(-0.9, 0, u), lerp(0, 0.2, u), lerp(-0.6, -1, u)) }),
      levels: only({ deltoid_lateral: 1, deltoid_posterior: 0.9, trapezius_upper: 0.45, trapezius_middle: 0.4, supraspinatus: 0.5, infraspinatus: 0.35 }),
    });
  },

  // Блок за спиной: трос тянет руку назад, рука идёт чуть впереди корпуса
  'n1482': (fig, log) => {
    const b = upright(new Body(fig, held(fig, log, 8, HANDLE)), log);
    dress(b, openHand(fig, LOOSE), ['l']);
    b.setArm('l', { flexion: 1, abduction: 6, elbow: 14, supination: -95 });
    return oneArm(b, log, {
      post: { at: [-0.27, -0.88], turn: 0, pulley: 0.2, r: HANDLE, side: 'r', picked: 2 }, rhythm: tempo(RAISE), protraction: [-4, 4], elevation: [-2, 0], begin: -60,
      arm: (u) => ({ d: reachOut(lerp(13, 89, u), lerp(-34, 18, u)), bend: 15, axis: V(-lerp(0.85, 0.3, u), lerp(0.05, 0.3, u), -lerp(0.55, 1, u)), pole: V(lerp(-0.8, 0, u), lerp(0, 0.45, u), -1) }),
      levels: only({ deltoid_lateral: 1, deltoid_anterior: 0.9, trapezius_upper: 0.45, supraspinatus: 0.5, serratus_anterior: 0.35 }),
    });
  },

  // Стойка слева: рука дотягивается через корпус к рукояти и проводит её перед собой в сторону, большой палец впереди и чуть выше
  'n1261': (fig, log) => {
    const b = upright(new Body(fig, held(fig, log, 8, HANDLE)), log), d = arc(V(0.62, -1, 0.44), reachOut(89, 15));
    onWaist(b, log);
    return oneArm(b, log, {
      post: { at: [0.78, 0.25], turn: -90, pulley: 0.2, r: HANDLE, side: 'r', picked: 2 }, rhythm: tempo(FAR), protraction: [9, 2], elevation: [-2, 0], begin: -30,
      arm: (u) => ({ d: d(u), bend: 16, axis: V(lerp(-0.7, -0.42, u), lerp(-0.6, -0.5, u), lerp(-0.45, -0.76, u)), pole: V(lerp(-1, 0, u), lerp(-0.1, 0.1, u), lerp(-0.6, -1, u)) }), levels: only(SIDE),
    });
  },

  // Блок на высоте пояса: трос идёт перед животом почти горизонтально
  'n1548': (fig, log) => {
    const b = upright(new Body(fig, held(fig, log, 8, HANDLE)), log), d = arc(V(-0.08, -1, 0.34), reachOut(89, 15));
    onWaist(b, log);
    return oneArm(b, log, {
      post: { at: [0.84, 0.27], turn: -90, pulley: 1.0, r: HANDLE, side: 'r', picked: 2 }, rhythm: tempo(RAISE), protraction: [6, 2], elevation: [-2, 0], begin: -20,
      arm: (u) => ({ d: d(u), bend: 15, axis: V(lerp(-0.25, -0.28, u), lerp(-0.05, -0.38, u), -1), pole: V(lerp(-1, 0, u), lerp(-0.1, 0.1, u), lerp(-0.7, -1, u)) }), levels: only(SIDE),
    });
  },

  // Ближняя рука держит раму, прямое тело висит в наклоне от блока; рука идёт от бёдер до высоты плеча
  'n1653': (fig, log) => {
    const b = tilted(new Body(fig, held(fig, log, 8, HANDLE)), { tilt: 18, feet: { x: 0.07, z: 0, yaw: 6 }, long: 0.816, share: 0.3 }, log), y = 1.14, x = onRail(b, { y, z: 0.05 }, log), S = b.joint('upper_arm_r'), H = b.hips(), out = 0.16;
    log(`поручень в ${cm(x)} см от середины стоп`);
    const d = arc(V(H.x + 0.02 - S.x, H.y - 0.13 - S.y, 0.19), reachOut(90, 13));
    return oneArm(b, log, {
      post: { at: [round(x + out), 0.24], turn: -90, pulley: 0.2, r: HANDLE, side: 'r', picked: 2, rail: { y, out, half: 0.29, r: 0.0155 } }, rhythm: tempo(FAR), protraction: [8, 2], elevation: [-2, 0], begin: -30,
      arm: (u) => ({ d: d(u), bend: 15, axis: V(lerp(-0.5, -0.3, u), lerp(-0.35, 0, u), -1), pole: V(lerp(-1, 0, u), lerp(0, 0.4, u), lerp(-0.6, -1, u)) }), levels: { ...only(SIDE), obliques: 0.2, 'latissimus_dorsi@l': 0.3, 'forearm@l': 0.25 },
    });
  },
};
