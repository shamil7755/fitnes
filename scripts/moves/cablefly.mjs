// Сведения и жим на блоках, жим в наклонном тренажёре, жим Свенда, разведение на задние дельты и сгибания на верхних блоках.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, X, cm } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { inclineGear, onBench, square, stand } from './lib/base.mjs';
import { arc, cables } from './lib/cablefly.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { elbows } from './lib/elbow.mjs';
import { chestPress } from './lib/seated.mjs';
import { SITTING } from './pec-deck.mjs';

const HANDLE = 0.0165;
/** Сведение: усилие, пауза, медленное возвращение, растяжение. */
const FLY = [{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.7 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.3 }];
const FROM_LOW = tempo(FLY), FROM_TOP = tempo([FLY[1], FLY[2], FLY[3], FLY[0]]);
const PRESS = [{ id: 'up', dur: 1.4 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.3 }];
/** Стойка между башнями: одна нога впереди, как в кроссовере на верхних блоках. */
const STEP = { r: { x: 0.12, z: -0.3, yaw: 16 }, l: { x: 0.11, z: 0.1, yaw: 8 } };
const held = (fig, log, slant = 22) => ({ ...gripFor(fig, HANDLE, slant, log), slant });
/** Лопатки: руки в стороны — сведены, руки вместе — чуть вперёд. */
const GIRDLE = [{ protraction: -10, elevation: -4 }, { protraction: 10, elevation: -4 }];

export const moves = {
  // Ролики у пола: руки поднимаются от бёдер вверх и сходятся перед лицом
  'low-cable-fly': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log)), { feet: STEP, hip: 0.846, lean: 6, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1] }, log), z = b.joint('upper_arm_r').z;
    const end = (sh) => V(-0.088 - sh.x, 0.06, 0.5), open = V(-0.56, -0.8, -0.06);
    return cables(b, log, {
      way: (u, s, sh) => ({ dir: arc(open, end(sh), u), elbow: lerp(22, 32, u), pole: arc(V(-0.25, 0, -1), V(-0.7, -1, 0), u), axis: arc(V(0.1, -0.1, -1), V(0.4, -0.85, 0.1), u) }),
      pulley: { x: 1.13, y: 0.32, z: z - 0.2 }, shoulders: GIRDLE, rhythm: FROM_TOP,
      levels: { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.6, pectoralis_major_abdominal: 0.3, deltoid_anterior: 0.55 },
    });
  },

  // Ролики на высоте плеч: руки идут параллельно полу
  'cable-fly': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log)), { feet: STEP, hip: 0.846, lean: 7, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1] }, log), z = b.joint('upper_arm_r').z;
    return cables(b, log, {
      way: (u, s, sh) => ({ dir: arc(V(-1, -0.03, 0.08), V(-0.055 - sh.x, -0.09, 0.56), u), elbow: lerp(24, 28, u), pole: arc(V(0, 0.05, -1), V(-1, 0.05, -0.2), u), axis: V(0, -1, 0) }),
      pulley: { x: 1.13, y: 1.32, z: z - 0.2 }, shoulders: GIRDLE, rhythm: FROM_LOW,
      levels: { pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.8, pectoralis_major_abdominal: 0.8, deltoid_anterior: 0.4 },
    });
  },

  // Лёжа на наклонной скамье между нижними роликами
  'incline-cable-fly': (fig, log) => {
    const bench = { top: 0.43, width: 0.29, thick: 0.075, tilt: 40, back: 0.88, seat: 0.36, rise: 4 };
    const b = onBench(new Body(fig, held(fig, log, 14)), { bench, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.018 }, spine: [-1, -1, 0, 1, 1], feet: { x: 0.27, z: 0.76, yaw: 20 } }, log);
    return cables(b, log, {
      way: (u, s, sh) => ({ dir: arc(V(-1, -0.04, 0.12), V(-0.08 - sh.x, 0.54, 0.16), u), elbow: lerp(26, 17, u), pole: arc(V(0, -1, 0.35), V(-0.75, -0.1, 0.8), u), axis: V(0, -0.45, 1) }),
      pulley: { x: 1.13, y: 0.32, z: -0.1 }, shoulders: [{ protraction: -10, elevation: -4 }, { protraction: 4, elevation: -4 }], rhythm: FROM_LOW, picked: 4,
      gear: [inclineGear(b, bench, { adjust: true })],
      levels: { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.6, pectoralis_major_abdominal: 0.3, deltoid_anterior: 0.5 },
    });
  },

  // Ролики на высоте груди, спиной к башням: рукояти от груди вперёд
  'cable-chest-press': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, 18)), { feet: STEP, hip: 0.85, lean: 9, spine: [0, 0, 0, 0, 0], neck: [-2, -2, -2] }, log), z = b.joint('upper_arm_r').z;
    return cables(b, log, {
      way: (u, s, sh) => ({ p: V(lerp(-0.33, -0.09, u), sh.y + lerp(-0.12, -0.07, u), z + lerp(0.13, 0.575, u)), pole: arc(V(-0.8, -0.55, -0.7), V(-1, -0.45, 0), u), axis: V(-0.35, -1, 0) }),
      pulley: { x: 1.13, y: 1.25, z: z - 0.18 }, shoulders: GIRDLE, rhythm: tempo([PRESS[1], PRESS[2], PRESS[3], PRESS[0]]),
      levels: { chest: 1, triceps: 0.5, deltoid_anterior: 0.5 },
    });
  },

  // Лицом к башням, тросы скрещены: прямые руки расходятся назад
  'cable-rear-delt-fly': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log)), { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.862, lean: 4, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1] }, log), z = b.joint('upper_arm_r').z;
    return cables(b, log, {
      way: (u, s, sh) => ({ dir: arc(V(-0.28 - sh.x, (s === 'r' ? 0.045 : -0.045) + 0.01, 0.56), V(-1, (s === 'r' ? 0.035 : -0.035) - 0.02, 0.1), u), elbow: 14, pole: arc(V(-1, -0.1, 0), V(0, 0.05, -1), u), axis: V(0, -1, 0) }),
      pulley: { x: 1.13, y: 1.86, z: z + 0.75 }, cross: true, own: true, picked: 3,
      shoulders: [{ protraction: 10, elevation: -2 }, { protraction: -14, elevation: -4 }], rhythm: FROM_TOP,
      levels: { deltoid_posterior: 1, rhomboids: 0.55, trapezius_middle: 0.55, trapezius_lower: 0.35, teres_minor: 0.4, infraspinatus: 0.4 },
    });
  },

  // Плечи стоят параллельно полу, работают только локти: рукояти идут к ушам
  'high-cable-curl': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, 12)), { feet: { x: 0.14, z: 0, yaw: 10 }, hip: 0.866, spine: 0, neck: 0 }, log), u = V(-1, 0.03, 0.08).normalize(), m = square(u, V(0, 1, 0.12)), P = V(-1.13, 1.96, 0);
    P.z = b.joint('upper_arm_r').z + 0.02;
    return elbows(fig, log, {
      b, grips: 'r', arm: (k) => ({ u, m, bend: lerp(12, 128, k), twist: 90, wrist: 4 }), rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]),
      levels: { biceps: 1, brachialis: 0.7, forearm: 0.3, deltoid_lateral: 0.3 },
      gear: (body, frames) => [{ kind: 'pulleys', pulley: [-P.x, P.y, P.z], r: HANDLE, rope: Math.min(...frames.map((f) => body.hand('r', f.world).hold.distanceTo(P))) }],
    });
  },

  // Спинка наклонена, рычаги висят выше и позади: рукояти идут от верха груди вперёд и вверх
  'incline-chest-press-machine': (fig, log) => chestPress(fig, log, {
    seat: { top: 0.41, width: 0.3, thick: 0.07, tilt: 62, back: 0.76, seat: 0.36, rise: 0 },
    tech: {
      ...SITTING, feet: { x: 0.21, z: 0.58, yaw: 14 }, neck: 1,
      handle: HANDLE, slant: 14, wrist: -12, depress: -4, scapula: [-10, 4],
      axle: { y: 1.86, z: 0.0 }, low: -0.09, start: 0.2, lift: -0.05, lockout: 14,
    },
    rhythm: tempo(PRESS), levels: { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.55, pectoralis_major_abdominal: 0.3, triceps: 0.5, deltoid_anterior: 0.6 },
  }),

  // Два лёгких блина сжаты ладонями: от груди вперёд и обратно
  'svend-press': (fig, log) => {
    const H = openHand(fig, { spread: 0, curl: [2, 3, 3] }, log), half = 0.018, palm = 0.086, load = V(0, 1.2, 0.3);
    const b = dress(new Body(fig), H);
    for (let i = 0; i < 2; i++) { stand(b, { feet: { x: 0.12, z: 0, yaw: 10 }, hip: 0.866, lean: 0, spine: [0, 0, 0, 0, 0], neck: [1, 1, 1], load: [[0.06, load]] }, i ? log : null); load.z = b.joint('upper_arm_r').z + 0.35; }
    const sh = b.joint('upper_arm_r');
    let far = 0.4;
    const way = (u) => { const a = rad(lerp(26, 4, u)); return { p: V(-half - H.lift, sh.y + lerp(-0.18, -0.09, u), sh.z + lerp(0.185, far, u)), dir: V(0, Math.sin(a), Math.cos(a)), a, pole: arc(V(-0.62, -0.75, -0.3), V(-0.9, -0.7, 0), u) }; };
    const pose = (u, more) => {
      for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(-4, 10, u), elevation: -3 });
      const { p, dir, a, pole } = way(u), r = planted(b, 'r', { p, q: H.turn(X.clone().negate(), dir), pole, wrist: lerp(-62, -20, u), ...more });
      b.mirror('r', ['arm']);
      const c = p.clone().addScaledVector(dir, palm);
      return { tracks: { disc: [round(c.y), round(c.z), round(-a)] }, r };
    };
    b.aimAt('r', way(0).p, way(0).pole, 0);
    for (let k = 0; k <= 10; k++) pose(k / 10);
    for (let i = 0; i < 8; i++) { far += (b.arm.r.elbow - 16) * 0.0015; pose(1); }
    const say = (u) => { const { r } = pose(u), h = b.hand('r'); log(`u ${u}: кисть ${h.wrist.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(1)}°, ${b.text()}`); };
    say(1); for (let k = 10; k > 0; k--) pose(k / 10); say(0); for (let k = 0; k < 10; k++) pose(k / 10);
    return cycle(b, log, {
      pose, rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }]),
      levels: { pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.8, pectoralis_major_abdominal: 0.7, deltoid_anterior: 0.5, triceps: 0.4, forearm: 0.3 },
      gear: () => [{ kind: 'palmplates', kg: [2.5, 2.5] }],
    });
  },
};
