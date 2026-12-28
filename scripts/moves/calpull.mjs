// Подтягивания воркаута: пауза вверху и посередине, узкий хват снизу, смена хвата, кольца, хлопок, австралийские подтягивания, вис с махом и подъёмы ног.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { OVER, legs } from './lib/hang.mjs';
import { Climber, reps } from './lib/pullups2.mjs';
import { BAR, BICEPS, LATS, PULL, course, held, paused, ringPull, shape, toFists, under } from './lib/calpull.mjs';
import { clapPull } from './lib/calpull-clap.mjs';
import { kneeTwist, pendulum, toesHold } from './lib/calpull-hang.mjs';
import { oneArmRow } from './lib/calpull-rows.mjs';
import { swapPull } from './lib/calpull-swap.mjs';
import { underBar } from './lib/trx.mjs';

const POLE = [V(-1, 0, 0.25), V(-0.55, -1, 0.1)];
const stand = [{ kind: 'pullup', ...BAR }];
/** Мышцы в подтягиваниях под низкой перекладиной и в подъёмах ног. */
const ROW = { latissimus_dorsi: 1, rhomboids: 0.6, trapezius_middle: 0.6, teres: 0.5, biceps: 0.5, brachialis: 0.4, back_deltoids: 0.5, forearm: 0.25, abs: 0.2, gluteal: 0.25, lower_back: 0.2 };
const CORE = { rectus_abdominis: 1, external_oblique: 0.5, internal_oblique: 0.5, transversus_abdominis: 0.5, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.35 };
/** Обычный хват сверху чуть шире плеч. */
const over = (fig, log, P = PULL) => new Climber(fig, { hold: held(fig, 15, log), hands: { r: { p: V(-0.29, BAR.height, 0), axis: OVER, pole: ({ k }) => POLE[0].clone().lerp(POLE[1], k) } }, posture: (b, { k, w }) => shape(b, k, w, P) });
/** Тело чуть оседает и поднимается вместе с дыханием, м. */
const sag = 0.004;

export const moves = {
  // Подбородок над перекладиной, три с половиной секунды неподвижно, потом медленно вниз
  'n100660': (fig, log) => {
    const C = over(fig, log, { ...PULL, lean: [2, -22], thigh: [2, 1] }), top = 0.07;
    return reps(C, log, {
      state: ({ k, w }) => ({ k, w, ...(w ? { y: BAR.height - top - sag * w } : {}) }), top, levels: { ...LATS, trapezius_lower: 0.6, rhomboids: 0.55, trapezius_middle: 0.55 }, gear: () => stand,
      rhythm: paused({ k: 1 }, [{ id: 'hold', dur: 3.6 }, { id: 'down', dur: 2.9, to: { k: 0 } }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4, to: { k: 1 } }], 'hold'),
    });
  },

  // На пути вверх остановка: плечи вдоль пола, предплечья отвесно; потом подбородок над перекладиной и медленно вниз
  'n100705': (fig, log) => {
    const C = over(fig, log), MID = 0.573; // доля сгиба локтя, при которой плечо и предплечье стоят под прямым углом
    let rise = null;
    return reps(C, log, {
      state: ({ k, w }) => ({ k, w, ...(w && rise ? { y: rise(k) - sag * w } : {}) }), top: 0.08, levels: { ...LATS, biceps_brachii_long: 0.55, biceps_brachii_short: 0.55, brachialis: 0.55 }, gear: () => stand,
      ready: (b, S) => { rise = (k) => S({ k, w: 0 }).y; },
      rhythm: paused({ k: MID }, [{ id: 'hold', dur: 2.6 }, { id: 'up2', dur: 0.95, to: { k: 1 } }, { id: 'top', dur: 0.45 }, { id: 'down', dur: 2.7, to: { k: 0 } }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.05, to: { k: MID } }], 'hold'),
    });
  },

  // Кулаки почти рядом, ладони к себе: локти идут вниз перед корпусом, грудь поднимается к кистям
  'n100656': (fig, log) => {
    const P = { ...PULL, lean: [1, -23], neck: [-1, -3], protraction: [7, -9], elevation: [6, -5], thigh: [2, 4], knee: [7, 22] }, C = new Climber(fig, {
      hold: held(fig, 28, log), hands: { r: under(0.1, V(-0.02, -1, 0.42), 20) }, posture: (b, { k }) => shape(b, k, 0, P),
    });
    return reps(C, log, {
      state: ({ k }) => ({ k }), top: 0.12, levels: { ...LATS, ...BICEPS }, gear: () => stand,
      rhythm: course({ k: 1 }, [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.4, to: { k: 0 } }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.35, to: { k: 1 } }]),
      ready: (b) => log(`грудь до кулаков ${(toFists(b, b.patch('перед', /^(spine|clavicle|neck|head)/, (p, n) => n[2] > 0)) * 1000).toFixed(0)} мм`),
    });
  },

  // Кольца висят отвесно: в висе ладони вперёд, по пути вверх кисти поворачиваются ладонями друг к другу
  'n100708': (fig, log) => {
    const G = { bar: 2.86, half: 0.255, hang: 2.2, z: 0, R: 0.103, r: 0.0145 }, P = { ...PULL, lean: [2, -17], neck: [-1, -2], thigh: [4, -2], knee: [24, 34] };
    return ringPull(fig, log, {
      rig: G, turn: [78, 6], x: [0.262, 0.222], top: 0.1, slant: 18, pole: [V(-1, 0, 0.35), V(-0.3, -1, 0.4)], posture: (b, k) => shape(b, k, 0, P),
      rhythm: course({ k: 1 }, [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.3, to: { k: 0 } }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5, to: { k: 1 } }]),
      levels: { ...LATS, biceps_brachii_long: 0.55, biceps_brachii_short: 0.55, brachialis: 0.6, forearm: 0.35 },
      gear: () => [{ kind: 'freebar', height: G.bar, r: 0.02, half: 0.78, deep: 0.55 }, { kind: 'dipringpair', bar: G.bar, barR: 0.02, z: 0, half: G.half, R: G.R, r: G.r }],
    });
  },

  // Одна ладонь к себе, другая от себя; после каждого повтора руки по очереди меняют хват, не спускаясь на пол
  'n100704': (fig, log) => swapPull(fig, log, {
    time: [['top', 0.35], ['down', 1.85], ['touch', 0.35], ['swap', 3.1], ['up', 1.35]], left: [0.55, 1.6], right: [1.95, 3],
    levels: { ...LATS, biceps_brachii_long: 0.6, biceps_brachii_short: 0.6, brachialis: 0.55, forearm: 0.35 }, gear: stand,
  }),

  // Рывок, треть секунды полёта, хлопок над перекладиной, мягко поймать её согнутыми руками
  'n100659': (fig, log) => clapPull(fig, log, {
    body: { ...PULL, lean: [2, -13], spine: [[0, -1], [0, -2], [-1, -3], [-1, -3], [0, -1]], neck: [-1, -2], thigh: [4, 26], knee: [10, 52] },
    levels: { ...LATS, trapezius_lower: 0.6, biceps_brachii_long: 0.55, biceps_brachii_short: 0.55, brachialis: 0.55, forearm: 0.35 }, gear: [{ kind: 'freebar', height: BAR.height, r: BAR.r, half: 0.72, deep: 0.55 }],
  }),

  // Одна рука тянет, другая лежит на поясе; колени согнуты, от них до головы — прямая линия
  'n100692': (fig, log) => oneArmRow(fig, log, {
    hold: held(fig, 12, log, 0.016), bar: 1.02, r: 0.016, x: 0.17, shin: 20, feet: { x: 0.15, yaw: 8 }, pole: [V(-0.55, -1, -0.2), V(-0.55, -0.7, -1)],
    rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]), levels: { ...ROW, external_oblique: 0.35, internal_oblique: 0.35, biceps: 0.55 }, gear: [{ kind: 'lowbar', height: 1.02, z: 0, half: 0.68, r: 0.016 }],
  }),

  // Пятки на скамье: внизу тело вдоль пола, поэтому тянуть тяжелее, чем с ногами на полу
  'n100693': (fig, log) => {
    const bar = 1, r = 0.016, top = 0.43;
    return underBar(fig, log, {
      hold: held(fig, 12, log, r), bar, r, half: 0.31, level: 0.15, feet: { x: 0.075, yaw: 5, y: top }, pole: [V(-0.6, -1, -0.2), V(-0.62, -0.75, -1)], protraction: [8, -14], elevation: [2, -6], spine: [0, -1, -1, -1, -1], neck: [2, 2, 2],
      rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]), levels: { ...ROW, gluteal: 0.35 },
      gear: ({ heel }) => [{ kind: 'lowbar', height: bar, z: 0, half: 0.68, r }, { kind: 'bench', top, width: 0.29, length: 1.2, thick: 0.075, from: -0.6, alone: true, at: [0, round(heel), 90] }],
    });
  },

  // Колени идут вверх и вбок, таз поворачивается к одной руке, потом к другой; грудь висит спокойно
  'n100669': (fig, log) => kneeTwist(fig, log, {
    time: [['top', 0.5], ['down', 1.7], ['touch', 0.4], ['up', 1.2]], levels: { ...CORE, external_oblique: 0.9, internal_oblique: 0.9, forearm: 0.25 }, gear: stand,
  }),

  // Прямые ноги у перекладины две секунды, потом медленно вниз
  'n100701': (fig, log) => toesHold(fig, log, {
    pause: 2.2, rhythm: tempo([{ id: 'hold', dur: 2.2 }, { id: 'down', dur: 2.8 }, { id: 'touch', dur: 0.45 }, { id: 'up', dur: 2.15 }]), levels: { ...CORE, latissimus_dorsi: 0.5, teres_major: 0.35, forearm: 0.3 }, gear: stand,
  }),

  // Всё тело качается вокруг перекладины, как маятник; размах медленно растёт и убывает
  'n100667': (fig, log) => pendulum(fig, log, {
    levels: { forearm: 1, latissimus_dorsi: 0.6, teres_major: 0.45, trapezius_lower: 0.35, rectus_abdominis: 0.3 }, gear: [{ kind: 'freebar', height: BAR.height, r: BAR.r, half: 0.72, deep: 0.55 }],
  }),
};
