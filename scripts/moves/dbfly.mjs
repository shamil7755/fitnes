// Разводки, пуловеры и французский жим с гантелями лёжа.
import { V, lerp, rad, tempo } from './lib/kit.mjs';
import { inclineGear, onBench, square } from './lib/base.mjs';
import { KNURL, dumbbells, elbows } from './lib/elbow.mjs';
import { blades, onDecline } from './lib/presses.mjs';
import { flat, person } from './lib/barbench.mjs';
import { acrossBench, right } from './lib/dbbench.mjs';
import { holdBench, onBiceps, pullover, round, swing, tate, wide } from './lib/dbfly.mjs';
import { FLAT, LYING } from './bench-press.mjs';
import { INCLINE, SITTING } from './incline-bench-press.mjs';

/** Повтор начинается там, где вариант узнаётся лучше всего. */
const from = (id, list) => { const i = list.findIndex((p) => p.id === id); return tempo([...list.slice(i), ...list.slice(0, i)]); };
/** Разводка: наверху — пауза в секунду. */
const WIDE = [{ id: 'up', dur: 1.7 }, { id: 'top', dur: 1.0 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.3 }];
const LOW_CHEST = { pectoralis_major_abdominal: 1, pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.35, deltoid_anterior: 0.4 };
const UPPER = { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.55, pectoralis_major_abdominal: 0.3, deltoid_anterior: 0.5 };
const CHEST = { chest: 1, deltoid_anterior: 0.45 };
const BENCH = { kind: 'bench', ...FLAT, alone: true }, DECK = { top: 0.47, tilt: 15, width: 0.29, thick: 0.075, head: -0.42, length: 1.2 };
/** Рука над грудью, ладонь к другой ладони: отсюда начинается подбор разводок. */
const RAISED = { u: V(-0.2, 1, 0.08).normalize(), m: V(1, 0, 0), bend: 28, twist: 0 };
/** Ладонь разворачивается к лицу, предплечье доходит до своего предела. */
const PALMS_UP = { supination: [-175, 20], deviation: [-28, 32] };

/** Пуловер: начинается за головой, над грудью — пауза в секунду. */
const OVER = tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }, { id: 'top', dur: 1.0 }, { id: 'down', dur: 2.3 }]);
const LATS = { latissimus_dorsi: 1, teres_major: 0.8, pectoralis_major_sternocostal: 0.6, pectoralis_major_abdominal: 0.6, triceps_long: 0.45 };
/** Разгибание рук: начинается с согнутых. */
const LOW = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }];
const TRI = { triceps: 1 };
/** Поперёк скамьи: на ней только верх спины, таз ниже, голова чуть свисает. */
const across = (fig, log) => { const b = person(fig, 0, {}, log); return { b, G: acrossBench(b, { tilt: 30, neck: -3, feet: { x: 0.19, z: 0.76, yaw: 14 } }, log) }; };
/** Плечо стоит вдоль u: back — на сколько ° оно отклонено к голове, out — чуть в сторону. */
const upper = (back, out = 0.05) => V(-out, Math.cos(rad(back)), -Math.sin(rad(back))).normalize();

export const moves = {
  // Скамья с обратным наклоном: руки над собой отвесны, гантели расходятся по широкой дуге
  'n199': (fig, log) => {
    const b = person(fig, 14, { r: KNURL }, log), G = onDecline(b, { deck: DECK, sink: LYING.sink, spine: LYING.arch }, log);
    return swing(b, log, {
      way: wide(b, { open: 85, half: 0.105, line: [0.06, 0.03], bend: [32, 27] }), start: RAISED, rhythm: from('touch', WIDE), levels: LOW_CHEST, gear: (frames) => [G, ...dumbbells(12)(b, frames)],
    });
  },

  // Наверху ладони повёрнуты к лицу и мизинцы рядом, внизу ладони смотрят в потолок
  'n344': (fig, log) => {
    const b = onBench(person(fig, 14, { r: KNURL, lim: PALMS_UP }, log), { bench: INCLINE, sink: SITTING.sink, spine: SITTING.arch, feet: SITTING.feet }, log);
    return swing(b, log, {
      way: wide(b, { open: 83, half: 0.158, line: [0.06, 0.04], bend: [30, 24], turn: (u) => 84 * Math.max(0, (u - 0.25) / 0.75) ** 1.6 }), start: { ...RAISED, twist: 80 }, rhythm: from('top', WIDE), levels: UPPER,
      gear: (frames) => [inclineGear(b, INCLINE, { adjust: true }), ...dumbbells(10)(b, frames)],
    });
  },

  // Одна гантель, другая рука держится за край скамьи
  'n489': (fig, log) => {
    const b = holdBench(flat(person(fig, 14, { r: KNURL }, log), log), {}, log);
    return swing(b, log, {
      one: true, way: wide(b, { open: 86, half: 0.09, line: [0.07, 0.05], bend: [32, 27] }), start: RAISED, rhythm: from('touch', WIDE), levels: right(CHEST), gear: (frames) => [BENCH, ...dumbbells(12, { only: 'r' })(b, frames)],
    });
  },

  // Гантели идут над полом от бёдер через стороны за голову, ладони всё время смотрят в потолок
  'n26': (fig, log) => {
    const b = flat(person(fig, 10, { r: KNURL, lim: PALMS_UP }, log), log);
    return swing(b, log, {
      way: round({ from: 24, to: 158, bend: 16, high: 0.025, girdle: [[-4, 10], [-10, -6]] }), start: { u: V(-1, -0.1, 0.4).normalize(), m: V(0, 1, 0), bend: 16, twist: 90 },
      rhythm: from('touch', [{ id: 'up', dur: 2.2 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.4 }]), levels: { chest: 1, deltoid_anterior: 0.55, deltoid_lateral: 0.4 },
      gear: (frames) => [BENCH, ...dumbbells(8)(b, frames)],
    });
  },

  // Поперёк скамьи, руки прямые
  'n800': (fig, log) => {
    const { b, G } = across(fig, log);
    return pullover(b, log, { arc: [-5, 86], bend: [3, 3], tip: [48, -4], rhythm: OVER, levels: LATS, gear: () => [G, { kind: 'dumbbell', kg: 12, r: KNURL }] });
  },

  // Поперёк скамьи, локти согнуты, и угол не меняется
  'n77': (fig, log) => {
    const { b, G } = across(fig, log);
    return pullover(b, log, { arc: [7, 104], bend: [40, 40], tip: [48, 0], crease: [64, 40], rhythm: OVER, levels: LATS, gear: () => [G, { kind: 'dumbbell', kg: 16, r: KNURL }] });
  },

  // Гантели всё время касаются друг друга, локти уходят в стороны
  'n1501': (fig, log) => {
    const b = flat(person(fig, 8, { r: KNURL }, log), log);
    return tate(b, log, { size: [0.054, 0.068], z: [0.12, 0.06], rhythm: tempo([{ id: 'touch', dur: 0.7 }, ...LOW.slice(1)]), levels: { triceps: 1, chest: 0.4, deltoid_anterior: 0.35 }, gear: (frames) => [BENCH, ...dumbbells(10)(b, frames)] });
  },

  // Затылок у края скамьи, плечи отклонены к голове: гантели уходят за голову
  'n938': (fig, log) => {
    const bench = { ...FLAT, from: -0.25, length: 1.05 }, b = blades(onBench(person(fig, 6, { r: KNURL }, log), { bench, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log), [-4, -4]);
    const u = upper(19), m = square(u, V(-0.07, 0, -1));
    return elbows(fig, log, { b, grips: 'r', rhythm: tempo(LOW), levels: TRI, arm: (k) => ({ u, m, bend: lerp(106, 19, k), twist: 0, wrist: 0 }), gear: (body, frames) => [{ kind: 'bench', ...bench, alone: true }, ...dumbbells(8)(body, frames)] });
  },

  // Ладони смотрят к ногам, плечи отвесны
  'n250': (fig, log) => {
    const b = blades(flat(person(fig, 10, { r: KNURL }, log), log), [-4, -4]), u = upper(0, 0.04), m = square(u, V(-0.3, 0, -1));
    return elbows(fig, log, { b, grips: 'r', rhythm: tempo(LOW), levels: TRI, arm: (k) => ({ u, m, bend: lerp(126, 19, k), twist: -70, wrist: 0 }), gear: (body, frames) => [BENCH, ...dumbbells(8)(body, frames)] });
  },

  // Спинка 45°, гантели проходят по бокам головы за неё и не задевают верх спинки
  'n1079': (fig, log) => {
    const bench = { top: 0.43, width: 0.29, thick: 0.07, tilt: 45, back: 0.84, seat: 0.36, rise: 8 };
    const b = blades(onBench(person(fig, 6, { r: KNURL }, log), { bench, sink: { ...SITTING.sink, seat: 0.013 }, spine: [-2, -3, -3, -2, 0], feet: { x: 0.27, z: 0.8, yaw: 22 } }, log), [0, 2]);
    const u = upper(20), m = square(u, V(-0.07, 0, -1));
    return elbows(fig, log, { b, grips: 'r', rhythm: tempo(LOW), levels: TRI, arm: (k) => ({ u, m, bend: lerp(104, 19, k), twist: 0, wrist: 0 }), gear: (body, frames) => [inclineGear(body, bench, { adjust: true }), ...dumbbells(8)(body, frames)] });
  },

  // Скамья с обратным наклоном, плечи отвесны, большие пальцы опускаются к ушам
  'n200': (fig, log) => {
    const b = person(fig, 6, { r: KNURL }, log), G = onDecline(b, { deck: DECK, sink: LYING.sink, spine: LYING.arch }, log), u = upper(3), m = square(u, V(-0.07, 0, -1));
    blades(b, [-4, -4]);
    return elbows(fig, log, { b, grips: 'r', rhythm: tempo(LOW), levels: TRI, arm: (k) => ({ u, m, bend: lerp(124, 19, k), twist: 0, wrist: 0 }), gear: (body, frames) => [G, ...dumbbells(8)(body, frames)] });
  },

  // Одна гантель, ладонь к ногам, другая ладонь поддерживает бицепс
  'n517': (fig, log) => alone(fig, log, { m: V(-0.3, 0, -1), twist: -70, bend: 122 }),
  // То же, ладонь повёрнута к лицу
  'n518': (fig, log) => alone(fig, log, { m: V(-0.18, 0, -1), twist: 78, bend: 122, lim: PALMS_UP }),
};

/** Французский жим одной рукой лёжа: плечо отвесно, левая ладонь лежит на бицепсе рабочей руки. */
function alone(fig, log, { m, twist, bend, lim }) {
  const b = blades(flat(person(fig, 10, { r: KNURL, lim }, log), log), [-4, -4]), u = upper(0, 0.04), arm = (k) => ({ u, m: square(u, m), bend: lerp(bend, 19, k), twist, wrist: 0 });
  b.aim('r', arm(0.5));
  onBiceps(b, {}, log);
  return elbows(fig, log, { b, only: true, grips: 'r', rhythm: tempo(LOW), levels: right(TRI), arm, gear: (body, frames) => [BENCH, ...dumbbells(8, { only: 'r' })(body, frames)] });
}
