// Упражнения на предплечья: сгибания рук обратным хватом и «молотки», сгибания и разгибания запястий сидя.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, X, Z, taking } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { handle, square, stand } from './lib/base.mjs';
import { KNURL, dumbbells, elbows, toThighs } from './lib/elbow.mjs';
import { wristCurl } from './lib/wrists-lap.mjs';
import { STANCE } from './biceps.mjs';

/** Сгибание рук: цикл начинается наверху — это кадр для картинки. */
const CURL = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.3 }];
/** Тыльная сторона предплечья: поднимает кисть. */
const EXTENSORS = (k) => ({ extensor_carpi_radialis_longus: k, extensor_carpi_radialis_brevis: k, extensor_carpi_ulnaris: k, extensor_digitorum: k });
const LEVELS = { brachioradialis: 1, brachialis: 0.8, biceps_brachii_long: 0.5, biceps_brachii_short: 0.5, ...EXTENSORS(0.5) };
/** Плечо: насколько отведено в сторону и подано вперёд. */
const hang = (side, fore) => V(-side, -1, fore).normalize();
const curls = (fig, log, set) => elbows(fig, log, { rhythm: tempo(CURL), levels: LEVELS, ...set });
/** Рукоять лежит в кулаке не строго поперёк предплечья: конец у большого пальца подан вперёд на tip °, запястье прямое. */
const tipped = (arm, tip) => {
  const { u, m, bend } = arm, fore = u.clone().multiplyScalar(Math.cos(rad(bend))).addScaledVector(m, Math.sin(rad(bend)));
  return { ...arm, axis: handle('r', arm).multiplyScalar(Math.cos(rad(tip))).addScaledVector(fore, -Math.sin(rad(tip))) };
};

/** Кисть: короткое движение, наверху — пауза. */
const WRIST = [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.2 }];
const SEAT = 0.43, FRONT = 0.1; // высота скамьи и её передний край от тазобедренных суставов
const BENCH = { kind: 'bench', top: SEAT, width: 0.28, length: 1.1, thick: 0.08, from: -0.55, alone: true, at: [0, round(FRONT - 0.14), 90] }; // скамья стоит поперёк: человек сидит на её длинном краю
const BAR = { kind: 'shortbar', plates: [5] };
/** Посадка на краю скамьи: стопы под коленями, корпус наклонён вперёд. */
const LAP = { seat: SEAT, front: FRONT, feet: { x: 0.22, z: 0.42, yaw: 13 }, spine: [4, 5, 5, 5, 4], neck: [-6, -6, -6] };
const FLEXORS = { flexor_carpi_radialis: 1, palmaris_longus: 1, flexor_carpi_ulnaris: 1, flexor_digitorum_superficialis: 1 };

export const moves = {
  // Предплечья лежат на бёдрах ладонями вверх, двигаются только кисти
  'barbell-wrist-curl': (fig, log) => wristCurl(fig, log, {
    b: new Body(fig, { slant: 14 }), lap: { ...LAP, up: true, wrist: [0.21, 0.02], elbow: 0.18, slope: 26 }, range: [-50, 46],
    rhythm: tempo(WRIST), levels: FLEXORS, gear: () => [BAR, BENCH],
  }),

  // То же ладонями вниз: кисти поднимает тыльная сторона предплечий
  'barbell-wrist-extension': (fig, log) => wristCurl(fig, log, {
    b: new Body(fig, { slant: 16 }), lap: { ...LAP, up: false, wrist: [0.19, 0.028], elbow: 0.17, slope: 21, press: 0.008 }, range: [44, -50],
    rhythm: tempo(WRIST), levels: EXTENSORS(1), gear: () => [BAR, BENCH],
  }),

  // То же с гантелями, ладони вверх: рукояти стоят поперёк предплечий
  'dumbbell-wrist-curl': (fig, log) => wristCurl(fig, log, {
    b: new Body(fig, { ...gripFor(fig, KNURL, 10, log), slant: 10 }), lap: { ...LAP, up: true, wrist: [0.21, 0.025], elbow: 0.18, slope: 26, free: 11 }, range: [-50, 46],
    rhythm: tempo(WRIST), levels: FLEXORS, bar: false, gear: (b, frames) => [...dumbbells(8)(b, frames), BENCH],
  }),

  // Хват сверху на ширине плеч: ладони смотрят вниз, кисти прямые
  'reverse-barbell-curl': (fig, log) => {
    const b = stand(new Body(fig, { slant: 14 }), STANCE, log), u = hang(0.14, 0.07), m = square(u, Z);
    return curls(fig, log, {
      b, arm: (k) => ({ u, m, bend: lerp(15, 124, k), twist: -90, axis: X.clone().negate(), half: 0.215, wrist: -8 }),
      track: ({ hold }) => ({ bar: [round(hold.y), round(hold.z)] }),
      gear: () => [{ kind: 'barbell', plates: [5] }], near: toThighs(b, log),
    });
  },

  // То же с гантелями: рукояти поперёк тела, внизу гантели перед бёдрами
  'reverse-dumbbell-curl': (fig, log) => {
    const b = stand(new Body(fig, { ...gripFor(fig, KNURL, 12, log), slant: 12 }), STANCE, log), u = hang(0.2, 0.1), m = square(u, Z);
    return curls(fig, log, { b, grips: 'r', arm: (k) => ({ u, m, bend: lerp(16, 124, k), twist: -86, wrist: -8 }), gear: dumbbells(8) });
  },

  // Ладони всё время смотрят друг на друга, руки работают по очереди
  'alternate-hammer-curl': (fig, log) => {
    const b = stand(new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), STANCE, log), u = hang(0.2, 0.03), m = square(u, Z);
    return curls(fig, log, {
      b, rhythm: taking([{ id: 'up', dur: 1.3 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.15 }], { first: 1 }), turns: true, grips: 'rl',
      arm: (k) => tipped({ u, m, bend: lerp(12, 126, k), twist: 4, wrist: -4 }, 8),
      gear: (body, frames) => dumbbells(12, { spinL: body.upright('l', frames[0].world) })(body, frames),
    });
  },
};
