// Жим с цепями и резиной, пуловеры со штангой, протракция лопаток.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { elbowTo } from './lib/body.mjs';
import { handleAxis, onDecline, onFloor, toChest, toFloor } from './lib/presses.mjs';
import { matGear } from './lib/supine.mjs';
import { POWER, barTrack, bench, flat, lift, person } from './lib/barbench.mjs';
import { arc, chains, handleChain, hookOf, loopTracks, loops, pressSkull, toLap } from './lib/chainbench.mjs';
import { FLAT, LYING } from './bench-press.mjs';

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
};
