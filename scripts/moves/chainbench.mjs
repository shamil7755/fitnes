// Жим с цепями и резиной, пуловеры со штангой, протракция лопаток.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { inclineGear, onBench } from './lib/base.mjs';
import { Body, SIDES, elbowTo } from './lib/body.mjs';
import { dumbbells } from './lib/elbow.mjs';
import { handleAxis, onDecline, onFloor, toChest, toFloor } from './lib/presses.mjs';
import { matGear } from './lib/supine.mjs';
import { POWER, barTrack, bench, flat, lift, person } from './lib/barbench.mjs';
import { arc, chains, deskGear, handleChain, hookOf, loopTracks, loops, onDesk, palmOnBelly, pressOut, pressSkull, punch, toLap } from './lib/chainbench.mjs';
import { FLAT, LYING } from './bench-press.mjs';
import { INCLINE, SITTING } from './incline-bench-press.mjs';

/** Повтор начинается там, где вариант узнаётся лучше всего. */
const from = (id, list) => { const i = list.findIndex((p) => p.id === id); return tempo([...list.slice(i), ...list.slice(0, i)]); };
const KNURL = 0.0165;
const CHEST = { chest: 1, triceps: 0.45, deltoid_anterior: 0.45 }, TRICEPS = { triceps: 1, chest: 0.55, deltoid_anterior: 0.45 };
const OVERHAND = { u: V(-0.8, -0.3, 0.5).normalize(), m: V(0, 1, 0.1), bend: 95, twist: -90 };
/** Техника пауэрлифтинга, как в n72: дуга в спине, пауза внизу груди, быстрый подъём. */
const STRONG = {
  from: { ...OVERHAND, y: 0.78 }, low: { x: 0.38, z: 0.195, until: toChest() }, high: { z: 0.02 }, back: 1.3, retract: [-16, -13], raise: -8, wrist: -18,
  rhythm: from('touch', [{ id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.8 }, { id: 'up', dur: 1.0 }, { id: 'top', dur: 0.7 }]), levels: { ...CHEST, triceps: 0.55 }, track: barTrack,
};
/** Пуловер. */
const LATS = { latissimus_dorsi: 1, teres_major: 0.8, pectoralis_major_sternocostal: 0.6, pectoralis_major_abdominal: 0.6, triceps_long: 0.5 };
/** Прямая скамья, голова у самого её края. */
const EDGE = { ...FLAT, from: -0.29 };
const DECK = { top: 0.47, tilt: 15, width: 0.29, thick: 0.075, head: -0.33, length: 1.12 };
/** Человек с опущенными руками: так он ложится грудью на скамью. */
const relaxed = (fig, slant, protraction) => { const b = new Body(fig, { slant }); for (const s of SIDES) Object.assign(b.arm[s], { protraction }); return b; };
/** Наклонная скамья, на которой лежат грудью. */
const DESK = { top: 0.37, width: 0.27, thick: 0.07, back: 0.88, seat: 0.36, rise: 4, tilt: 42 };
/** Выталкивание плечами: работают мышцы, которые тянут лопатку вперёд. */
const REACH = { serratus_anterior: 1, chest: 0.8, deltoid_anterior: 0.5 };
const SHORT = [{ id: 'up', dur: 1.1 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.4 }];

export const moves = {
  // Тяжёлые цепи висят на короткой основной цепи: внизу большая их часть лежит на полу, наверху почти вся — на грифе
  'n74': (fig, log) => lift(flat(person(fig, 12), log, POWER), log, { ...STRONG, gear: ({ top, tracks }) => [...bench(top, [20]), chains(tracks.bar, { x: 0.805, drop: 0.24 }, log)] }),

  // Лёжа на полу, цепи перекинуты прямо через концы грифа
  'n278': (fig, log) => {
    const F = 0.012, b = person(fig, 12);
    onFloor(b, { floor: F, feet: { x: 0.17, z: 0.42, yaw: 10 } }, log);
    return lift(b, log, {
      from: { ...OVERHAND, y: 0.4 }, low: { x: 0.3, z: 0.21, until: toFloor(F) }, high: { z: 0.03 }, back: 1.3, wrist: -18, elbow: (h) => elbowTo(h, V(-0.7, -1, 0.7), 40), levels: TRICEPS, track: barTrack,
      rhythm: from('touch', [{ id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.8 }, { id: 'up', dur: 1.0 }, { id: 'top', dur: 0.6 }]),
      gear: ({ top, tracks }) => [matGear(0.3, { width: 1, length: 1.7 }), { kind: 'lowrack', width: 1.12, z: -0.3, hook: round(top - 0.08) }, { kind: 'barbell', plates: [20] }, chains(tracks.bar, { x: 0.805 }, log)],
    });
  },

  // Рукояти блока, на каждой висит цепь: внизу часть её складывается на пол
  'n148': (fig, log) => {
    const lean = 28, hooks = [];
    return lift(flat(person(fig, 10, { r: KNURL }, log), log), log, {
      from: { ...OVERHAND, y: 0.78 }, low: { x: null, z: 0.1, y: 0.77 }, high: { x: 0.2, z: 0.03 }, axis: (u) => handleAxis(lerp(20, 6, u)), wrist: -10, lockout: 9, levels: CHEST, grips: 'r',
      rhythm: from('touch', [{ id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.6 }]),
      track: (h) => { hooks.push(hookOf(h, lean)); return {}; },
      gear: () => [{ kind: 'bench', ...FLAT, alone: true }, { kind: 'chainhandles', r: KNURL, lean, ...handleChain(hooks, { tail: [-0.3, -0.4] }, log) }],
    });
  },

  // Петли на перекладине рамы тянут гриф вверх: сильнее всего — внизу
  'n585': (fig, log) => {
    const beam = [1.75, 0.09], r = 0.017, x = 0.49;
    return lift(flat(person(fig, 12), log, POWER), log, {
      ...STRONG, track: (h, u, p) => ({ ...barTrack(h, u, p), ...loopTracks(p, x) }),
      gear: ({ top }) => [{ kind: 'bench', ...FLAT }, { kind: 'bandrack', width: 1.12, z: -0.3, hook: round(top - 0.09), beam, r }, { kind: 'barbell', plates: [25, 20] }, ...loops(x, { beam, r, width: 0.05, rest: 1.3 })],
    });
  },

  // Трубка эспандера проходит под ножкой скамьи у головы
  'n73': (fig, log) => lift(flat(person(fig, 10, { r: KNURL }, log), log), log, {
    from: { ...OVERHAND, y: 0.78 }, low: { x: null, z: 0.1, y: 0.77 }, high: { x: 0.2, z: 0.07 }, axis: (u) => handleAxis(lerp(20, 6, u)), wrist: -10, lockout: 9, levels: CHEST, grips: 'r',
    rhythm: from('top', [{ id: 'down', dur: 2.6 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.25 }, { id: 'top', dur: 1.0 }]),
    // скамья длиннее обычной: чем дальше за головой ножка, тем свободнее трубка проходит мимо предплечий
    gear: () => [{ kind: 'bench', ...FLAT, from: -0.5, length: 1.28, alone: true }, { kind: 'tubepress', r: 0.0095, rest: 0.6, grip: KNURL, foot: [0.17, -0.34] }],
  }),

  // Полукруг от бёдер до положения за головой: руки почти прямые, кисти в 38 см друг от друга
  'n295': (fig, log) => {
    let low = 24;
    return arc(flat(person(fig, 8), log, { bench: EDGE }), log, {
      way: (u) => ({ a: lerp(180, low, u), bend: 15, half: 0.19, girdle: { protraction: lerp(2, 0, u), elevation: lerp(9, -6, u) } }),
      tune: (solve, b) => { for (let i = 0; i < 6; i++) { const h = solve(1, 80); low -= deg(toLap(b, h) / 0.56); } log(`гриф на бёдрах: руки на ${low.toFixed(1)}° выше горизонтали`); },
      rhythm: from('touch', [{ id: 'down', dur: 3.0 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.6 }, { id: 'top', dur: 0.5 }]), levels: { ...LATS, deltoid_anterior: 0.45 },
      gear: () => [{ kind: 'bench', ...EDGE, alone: true }, { kind: 'barbell', plates: [5] }],
    });
  },

  // Скамья вниз головой, хват шире плеч, руки прямые: от отвесных до параллельных полу
  'n863': (fig, log) => {
    const b = person(fig, 14), G = onDecline(b, { deck: DECK, sink: LYING.sink, spine: LYING.arch }, log);
    return arc(b, log, {
      way: (u) => ({ a: lerp(180, 90, u), bend: 7, half: 0.36, girdle: { protraction: lerp(2, -4, u), elevation: lerp(9, -4, u) } }), side: 1.5,
      rhythm: from('touch', [{ id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }, { id: 'top', dur: 0.5 }]), levels: LATS, gear: () => [G, { kind: 'barbell', plates: [10] }],
    });
  },

  // Локти согнуты и угол в них не меняется: от грифа над грудью до растяжения за головой
  'n76': (fig, log) => arc(flat(person(fig, 12), log, { bench: EDGE }), log, {
    way: (u) => ({ a: lerp(192, 78, u), bend: 60, half: 0.2, girdle: { protraction: lerp(0, -4, u), elevation: lerp(10, -4, u) } }), side: 0.35,
    rhythm: from('touch', [{ id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }, { id: 'top', dur: 1.0 }]), levels: LATS, gear: () => [{ kind: 'bench', ...EDGE, alone: true }, { kind: 'barbell', plates: [10] }],
  }),

  // В одном повторе два движения: узкий жим к груди и французский жим ко лбу
  'n196': (fig, log) => {
    const b = person(fig, 2), G = onDecline(b, { deck: { ...DECK, head: -0.42, length: 1.2 }, sink: LYING.sink, spine: LYING.arch }, log);
    return pressSkull(b, log, {
      half: 0.17, low: { z: 0.23 }, high: { z: 0.045 }, until: toChest(), elbow: (h) => elbowTo(h, V(-0.6, -1, 0.7), 40), start: { u: V(-0.45, -0.2, 0.85).normalize(), m: V(0, 1, 0), bend: 90, twist: -90, y: 0.8 },
      rhythm: tempo([{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.2 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.15 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.7 }]), split: [1.75, 5.25],
      levels: { triceps: 1, chest: 0.5, deltoid_anterior: 0.45 }, gear: (top) => [G, { kind: 'rack', width: 1.12, z: -0.47, hook: round(top - 0.09) }, { kind: 'barbell', plates: [10] }],
    });
  },

  // Лёжа грудью на наклонной скамье: гриф уходит от груди вперёд, руки всё время параллельны полу
  'n23': (fig, log) => pressOut(onDesk(relaxed(fig, 8, 4), DESK, { over: 0.07, feet: { x: 0.33, yaw: 14, heel: 54, knee: 5 } }, log), log, {
    half: 0.29, near: 0.17, drop: 0.02, girdle: [[-2, 2], [6, 8]], levels: { deltoid_anterior: 1, deltoid_lateral: 0.9, triceps: 0.5, trapezius_upper: 0.4, trapezius_lower: 0.5 },
    rhythm: from('touch', [{ id: 'up', dur: 1.4 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.35 }]), gear: () => [{ kind: 'barbell', plates: [5] }, deskGear(DESK)],
  }),

  // Лёжа грудью на наклонной скамье: прямые руки поднимают штангу снизу вперёд, перед голову
  'n803': (fig, log) => arc(onDesk(relaxed(fig, 10, 8), DESK, { over: 0.07, feet: { x: 0.33, yaw: 14, heel: 54, knee: 5 } }, log), log, {
    hang: true, way: (u) => ({ a: lerp(-90, 4, u), bend: 8, half: 0.23, girdle: { protraction: lerp(10, 6, u), elevation: lerp(-2, 8, u) } }), wrist: -4,
    levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, trapezius_lower: 0.5, trapezius_middle: 0.4, trapezius_upper: 0.35, pectoralis_major_clavicular: 0.35 },
    rhythm: from('top', [{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.35 }]), gear: () => [{ kind: 'barbell', plates: [5] }, deskGear(DESK)],
  }),

  // Прямые руки со штангой: гриф поднимают только лопатки
  'n53': (fig, log) => {
    const S = { ...INCLINE }, b = onBench(person(fig, 12), { bench: S, sink: SITTING.sink, spine: SITTING.arch, feet: SITTING.feet }, log);
    return punch(b, log, {
      low: [-14, -6], high: [24, -4], half: 0.25, rhythm: from('top', SHORT), levels: REACH, track: (h) => ({ bar: [round(h.hold.y), round(h.hold.z)] }),
      gear: (frames, { bar }) => [inclineGear(b, S), { kind: 'rack', width: 1.12, z: -0.36, hook: round(Math.min(...bar.map(([y]) => y)) - 0.07) }, { kind: 'barbell', plates: [15] }],
    });
  },

  // То же с гантелями, ладони вперёд
  'n229': (fig, log) => {
    const S = { ...INCLINE }, b = onBench(person(fig, 10, { r: KNURL }, log), { bench: S, sink: SITTING.sink, spine: SITTING.arch, feet: SITTING.feet }, log);
    return punch(b, log, { low: [-14, -6], high: [24, -4], half: 0.195, rhythm: from('top', SHORT), levels: REACH, grips: 'r', gear: (frames) => [inclineGear(b, S, { adjust: true }), ...dumbbells(16)(b, frames)] });
  },

  // На прямой скамье, одна рука: гантель выталкивает вверх только плечо
  'n1383': (fig, log) => {
    const b = flat(person(fig, 10, { r: KNURL }, log), log);
    palmOnBelly(b, {}, log);
    return punch(b, log, {
      one: true, low: [-14, -6], high: [24, -4], rhythm: from('top', SHORT), levels: Object.fromEntries(Object.entries(REACH).map(([k, v]) => [`${k}@r`, v])), grips: 'r',
      gear: (frames) => [{ kind: 'bench', ...FLAT, alone: true }, ...dumbbells(16, { only: 'r' })(b, frames)],
    });
  },
};
