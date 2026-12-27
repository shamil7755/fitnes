// Жим штанги лёжа, варианты: к шее, с паузой, обратным хватом, с дугой, с досками и упорами, удержание, на наклонной скамье, одной рукой с пола.
import { V, round, tempo } from './lib/kit.mjs';
import { X, Y, Z, elbowTo } from './lib/body.mjs';
import { ezBar, inclineGear, onBench } from './lib/base.mjs';
import { onDecline, onFloor, plumb, toChest, toFloor } from './lib/presses.mjs';
import { ezOver, EZ } from './lib/still-arms.mjs';
import { palmDown } from './lib/still-chest.mjs';
import { matGear } from './lib/supine.mjs';
import { POWER, R, above, barTrack, bench, ezToChest, flat, holding, legsUp, lift, onChest, person, pins, rodTrack, tiltOf } from './lib/barbench.mjs';
import { FLAT, LYING } from './bench-press.mjs';
import { INCLINE, SITTING } from './incline-bench-press.mjs';

/** Повтор начинается внизу: там вариант жима узнаётся лучше всего. */
const from = (id, list) => { const i = list.findIndex((p) => p.id === id); return tempo([...list.slice(i), ...list.slice(0, i)]); };
const EVEN = [{ id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.35 }, { id: 'top', dur: 0.55 }];
/** Опускание вдвое дольше подъёма, внизу пауза в секунду. */
const SLOW = [{ id: 'down', dur: 2.5 }, { id: 'touch', dur: 1.0 }, { id: 'up', dur: 1.2 }, { id: 'top', dur: 0.6 }];
const CHEST = { chest: 1, triceps: 0.45, deltoid_anterior: 0.45 }, TRICEPS = { triceps: 1, chest: 0.55, deltoid_anterior: 0.45 };
const LOW_CHEST = { pectoralis_major_abdominal: 1, pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.35, triceps: 0.4, deltoid_anterior: 0.5 };
const OVERHAND = { u: V(-0.8, -0.3, 0.5).normalize(), m: V(0, 1, 0.1), bend: 95, twist: -90 }, UNDERHAND = { u: V(-0.4, -0.25, 0.88).normalize(), m: V(0, 1, 0.2), bend: 100, twist: 90 }, TUCKED = { u: V(-0.45, -0.2, 0.85).normalize(), m: V(0, 1, 0), bend: 90, twist: -90 };
/** Локти ближе к корпусу: pole — куда они смотрят, если глядеть вдоль руки. */
const near = (pole, k = 40, side = 0.4) => (h, u) => [plumb(h, u) * side, ...elbowTo(h, pole, k)], tucked = near(V(-0.7, -1, 0.6), 30, 1);
/** Предплечье развёрнуто ладонью к голове до предела. */
const PALMS_UP = { supination: [-175, 20], deviation: [-28, 32] };
const DECK = { top: 0.47, tilt: 15, width: 0.29, thick: 0.075, head: -0.42, length: 1.2 };

/** Гриф идёт к шее, локти широко: gap — сколько до неё остаётся, z — где он проходит. */
const neck = (fig, log, { z, gap }) => lift(flat(person(fig, 14), log), log, {
  from: { u: V(-0.85, -0.5, 0.12).normalize(), m: V(0, 1, -0.2), bend: 105, twist: -90, y: 0.68 }, low: { x: 0.4, z, until: above(gap) }, high: { z: z + 0.005 },
  elbow: (h) => elbowTo(h, V(-0.45, -1, 0.3), 60), wrist: -16, rhythm: from('touch', SLOW), levels: { chest: 1, deltoid_anterior: 0.55, triceps: 0.4 }, track: barTrack, gear: ({ top }) => bench(top, [15]),
});

export const moves = {
  // «Гильотина»: гриф останавливается над шеей, не касаясь её
  'n49': (fig, log) => neck(fig, log, { z: -0.015, gap: 0.025 }),
  // Жим к шее: гриф слегка касается тела у самого её основания, над ключицами
  'n482': (fig, log) => neck(fig, log, { z: 0.004, gap: 0.001 }),

  // Жим Ларсена: прямые ноги лежат на второй скамье и не помогают
  'n1369': (fig, log) => {
    const b = person(fig, 12), second = legsUp(b, log);
    return lift(b, log, {
      from: { ...OVERHAND, y: 0.74 }, low: { x: null, z: 0.135, until: toChest() }, high: { z: 0.015 }, back: 1.2, wrist: -20, rhythm: from('touch', EVEN), levels: CHEST, track: barTrack,
      gear: ({ top }) => [second, ...bench(top, [20])],
    });
  },

  // Ладони смотрят к голове, хват чуть шире плеч
  'n1004': (fig, log) => lift(flat(person(fig, 14, { lim: PALMS_UP }), log), log, {
    from: { ...UNDERHAND, y: 0.76 }, low: { x: 0.29, z: 0.25, until: toChest() }, high: { z: 0.04 }, axis: () => X, elbow: near(V(-0.15, -0.7, 0.7)), back: 1.5, wrist: -10,
    rhythm: from('touch', EVEN), track: barTrack, levels: { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.8, pectoralis_major_abdominal: 0.5, triceps: 0.55, deltoid_anterior: 0.5 }, gear: ({ top }) => bench(top, [20]),
  }),

  // Гриф две секунды лежит на груди
  'n992': (fig, log) => lift(flat(person(fig, 12), log), log, {
    from: { ...OVERHAND, y: 0.74 }, low: { x: null, z: 0.135, until: toChest() }, high: { z: 0.015 }, back: 1.2, wrist: -20, rhythm: from('touch', [{ id: 'down', dur: 2.1 }, { id: 'touch', dur: 2.0 }, { id: 'up', dur: 1.2 }, { id: 'top', dur: 0.6 }]),
    levels: CHEST, track: barTrack, gear: ({ top }) => bench(top, [20, 5]),
  }),

  // Скамья вниз головой, кисти далеко за плечами
  'n862': (fig, log) => {
    const b = person(fig, 18), G = onDecline(b, { deck: DECK, sink: LYING.sink, spine: LYING.arch }, log);
    return lift(b, log, {
      from: { ...OVERHAND, y: 0.75 }, low: { x: 0.43, z: 0.15, until: toChest() }, high: { z: 0.02 }, back: 1.2, wrist: -18, rhythm: from('touch', SLOW), levels: LOW_CHEST, track: barTrack,
      gear: ({ top }) => [G, ...bench(top, [20]).slice(1)],
    });
  },

  // Гриф на секунду ложится на упоры в «мёртвой точке»
  'n1292': (fig, log) => {
    const pin = 0.83;
    return lift(flat(person(fig, 12), log), log, {
      from: { ...OVERHAND, y: 0.8 }, low: { x: 0.37, z: 0.125, y: pin }, high: { z: 0.015 }, back: 1.2, wrist: -18,
      rhythm: from('touch', [{ id: 'down', dur: 1.9 }, { id: 'touch', dur: 1.0 }, { id: 'up', dur: 1.1 }, { id: 'top', dur: 0.6 }]), levels: TRICEPS, track: barTrack, gear: ({ top }) => pins(top, pin, [20, 10]),
    });
  },

  // Пауэрлифтинг: дуга в спине, стопы под себя, локти ближе к корпусу
  'n72': (fig, log) => lift(flat(person(fig, 12), log, POWER), log, {
    from: { ...OVERHAND, y: 0.78 }, low: { x: 0.38, z: 0.195, until: toChest() }, high: { z: 0.02 }, back: 1.3, retract: [-16, -13], raise: -8, wrist: -18,
    rhythm: from('touch', [{ id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.8 }, { id: 'up', dur: 1.1 }, { id: 'top', dur: 0.7 }]), levels: { ...CHEST, triceps: 0.55 }, track: barTrack, gear: ({ top }) => bench(top, [25, 20]),
  }),

  // Гриф опускается на стопку досок: нижней части жима нет
  'n89': (fig, log) => {
    const b = flat(person(fig, 4), log, POWER), z = 0.215;
    let boards = null;
    return lift(b, log, {
      from: { ...TUCKED, y: 0.86 }, elbow: tucked, wrist: -16, low: { x: 0.3, z, until: (body, p) => { boards ??= onChest(body, { planks: [[0.03, 0.385], [0.045, 0.275], [0.045, 0.275]], band: [0.33, 0.066] }, log); return p.y - boards.top(z) - R; } }, high: { z: 0.03 }, back: 2,
      retract: [-16, -13], raise: -8, rhythm: from('touch', [{ id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.7 }, { id: 'up', dur: 1.1 }, { id: 'top', dur: 0.6 }]), levels: TRICEPS, track: barTrack,
      gear: ({ top }) => [...bench(top, [20, 10]), boards.gear],
    });
  },

  // Каждый повтор начинается с упоров: штанга лежит на них в нескольких сантиметрах от груди
  'n542': (fig, log) => {
    const b = flat(person(fig, 4), log, POWER);
    let pin = 0;
    return lift(b, log, {
      from: { ...TUCKED, y: 0.8 }, low: { x: 0.3, z: 0.215, until: (body, p) => { pin ||= p.y - toChest()(body, p) + 0.055; return p.y - pin; } }, high: { z: 0.03 }, back: 2,
      retract: [-16, -13], raise: -8, elbow: tucked, wrist: -16, rhythm: tempo([{ id: 'touch', dur: 1.0 }, { id: 'up', dur: 1.2 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 1.7 }]), levels: TRICEPS, track: barTrack,
      gear: ({ top, low }) => pins(top, low, [20, 15]),
    });
  },

  // Штангу держат на полпути, предплечья отвесны
  'n1631': (fig, log) => {
    const b = flat(person(fig, 12), log), calm = LYING.arch;
    return lift(b, log, {
      from: { ...OVERHAND, y: 0.74 }, low: { x: null, z: 0.135, until: toChest() }, high: { z: 0.015 }, back: 1.2, wrist: -20, rhythm: holding(0.3), levels: CHEST, track: barTrack,
      body: (u, t) => { const k = 0.4 * Math.sin((t / 3.4) * Math.PI * 2); b.spine.flexion = [calm[0], calm[1], calm[2] - k, calm[3] - k, calm[4] + k]; },
      gear: ({ top }) => bench(top, [20]),
    });
  },

  // Обратный хват на ширине плеч, локти у корпуса
  'n601': (fig, log) => lift(flat(person(fig, 20, { lim: PALMS_UP }), log), log, {
    from: { ...UNDERHAND, y: 0.76 }, low: { x: 0.21, z: 0.255, until: toChest() }, high: { z: 0.045 }, axis: () => X, elbow: near(V(-0.15, -0.7, 0.7)), back: 1.7, wrist: -10, rhythm: from('touch', SLOW), levels: TRICEPS, track: barTrack, gear: ({ top }) => bench(top, [15]),
  }),

  // Лёжа на полу, штанга в одной руке вдоль тела; локоть ложится на пол
  'n515': (fig, log) => {
    const F = 0.012, b = person(fig, 14);
    onFloor(b, { floor: F, feet: { x: 0.13, z: 0.38, y: F, yaw: 6, pole: Y } }, log);
    const sh = b.joint('upper_arm_l');
    palmDown(b, 'l', { x: sh.x + 0.13, z: sh.z + 0.46, floor: F, dir: V(-0.2, 0, 1), pole: V(-1, 0.2, 0) }, log);
    const res = lift(b, log, {
      one: true, from: { u: V(-0.75, 0, 0.6).normalize(), m: V(0, 1, 0), bend: 95, twist: 0, y: 0.42 }, low: { x: 0.33, z: 0.2, until: toFloor(F) }, high: { x: 0.2, z: 0.03 }, axis: () => Z, wrist: 0, stiff: 4, lockout: 10, bow: 1.4,
      elbow: (h, u) => [plumb(h, u), ...elbowTo(h, V(-0.7, -1, 0.7), 40)], rhythm: from('top', [{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }]),
      levels: { 'triceps@r': 1, 'chest@r': 0.55, 'deltoid_anterior@r': 0.45, 'forearm@r': 0.35, obliques: 0.3 }, track: (h) => rodTrack(h, Z),
      gear: () => [matGear(round(b.hips().z - 0.08), { width: 0.9, length: 1.9, thick: F }), { kind: 'sidebar', plates: [5] }],
    });
    log(`наклон штанги ${tiltOf(b.hand('r')).toFixed(1)}°`);
    return res;
  },

  // Наклонная скамья, хват на ширине плеч
  'n1315': (fig, log) => {
    const S = { ...INCLINE }, b = onBench(person(fig, -2), { bench: S, sink: SITTING.sink, spine: SITTING.arch, feet: SITTING.feet }, log);
    return lift(b, log, {
      from: { ...TUCKED, bend: 110, y: 0.95 }, low: { x: 0.25, z: 0.175, until: toChest() }, high: { z: 0.035 }, back: 2, elbow: near(V(-0.8, -1, 0.5), 40, 1), wrist: -16, rhythm: from('touch', EVEN),
      levels: { triceps: 1, pectoralis_major_clavicular: 0.6, pectoralis_major_sternocostal: 0.4, deltoid_anterior: 0.5 }, track: barTrack,
      gear: ({ top }) => [inclineGear(b, S), { kind: 'rack', width: 1.12, z: -0.36, hook: round(top - 0.08) }, { kind: 'barbell', plates: [15] }],
    });
  },

  // EZ-гриф: хват за внутренние изгибы, локти у корпуса
  'n174': (fig, log) => {
    const b = flat(person(fig, 0), log), out = V(0, -Math.sin(0.6), -Math.cos(0.6)); // волна грифа смотрит к голове и вниз: так запястья стоят прямо
    return lift(b, log, {
      from: { u: V(-0.4, -0.1, 0.9).normalize(), m: V(0.2, 1, 0), bend: 100, twist: -65, y: 0.76 }, low: { x: EZ.x, z: 0.24, until: ezToChest(out, EZ.y) }, high: { z: 0.04 }, axis: () => ezOver(out), back: 1.6,
      elbow: near(V(-0.45, -0.8, 0.6)), wrist: -10, rhythm: from('touch', EVEN), track: (h, u, p) => ({ bar: ezBar(p, out, EZ.y).map((v) => round(v)) }), levels: TRICEPS,
      gear: () => [{ kind: 'bench', ...FLAT, alone: true }, { kind: 'ezbar', plates: [10] }],
    });
  },
};
