// Жимы в машине Смита (вниз головой, пологая и крутая скамья), тяга к подбородку одной рукой, рычажные тренажёры, узкая «бабочка», сани с жимом.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, Y, Z, cm, toLine } from './lib/body.mjs';
import { inclineGear, onBench, stand } from './lib/base.mjs';
import { gripFor } from './lib/grip.mjs';
import { OVER } from './lib/hang.mjs';
import { onDecline, toChest } from './lib/presses.mjs';
import { press, row } from './lib/row.mjs';
import { loose } from './lib/skulls.mjs';
import { Girdle } from './lib/traps-shrug.mjs';
import { barTrack, lift, person } from './lib/barbench.mjs';
import { HANDLE, inSeat, level, leverPress, seatGear, smith, span } from './lib/machpress.mjs';
import { sledPress } from './lib/machpress-sled.mjs';
import { pecDeck } from './lib/seated.mjs';
import { LYING } from './bench-press.mjs';
import { INCLINE, SITTING } from './incline-bench-press.mjs';
import { SEAT, SITTING as UPRIGHT } from './pec-deck.mjs';

/** Опустить, пауза на груди, выжать. */
const PAUSED = [{ id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.6 }];
const OVERHAND = { u: V(-0.8, -0.3, 0.5).normalize(), m: V(0, 1, 0.1), bend: 95, twist: -90 };
const DECK = { top: 0.47, tilt: 15, width: 0.29, thick: 0.075, head: -0.42, length: 1.2 };

/** Повтор начинается на прямых руках: там сразу видно, куда идёт жим — вниз, вперёд или вверх. */
const PRESS = [{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }];
/** Рычажный тренажёр с блинами: человек сидит у спинки, рычаги идут по дуге вокруг своей оси. */
const plated = (fig, log, { seat, spine = [-1, -1, 0, 1, 1], neck, feet, frame, ...press }) => {
  const b = inSeat(fig, { seat, spine, neck, feet }, log);
  return leverPress(b, log, { rhythm: tempo(PRESS), ...press, gear: (lever) => [{ kind: 'platepress', seat: seatGear(b, seat), axle: press.axle, r: HANDLE, ...lever, ...frame }] });
};

/** Жим в Смите на скамье со спинкой: tilt — наклон спинки, z — где ходит гриф. */
const inclined = (fig, log, { tilt, z, x, feet, plates, levels, rhythm = PAUSED, wrist = -20 }) => {
  const S = { ...INCLINE, tilt, rise: tilt > 40 ? 8 : 10 }, b = onBench(person(fig, 12), { bench: S, sink: { ...SITTING.sink, ...(tilt > 40 ? { seat: 0.013 } : {}) }, spine: SITTING.arch, feet }, log);
  return lift(b, log, {
    from: { ...OVERHAND, y: b.joint('upper_arm_r').y + 0.12 }, low: { x, z, until: toChest() }, high: { z }, wrist, rhythm: tempo(rhythm), levels, track: barTrack,
    gear: ({ tracks }) => [inclineGear(b, S, { adjust: true }), smith(tracks.bar, plates)],
  });
};

export const moves = {
  // ---------- машина Смита ----------
  // Скамья вниз головой, гриф ходит над низом груди
  'n205': (fig, log) => {
    const b = person(fig, 12), G = onDecline(b, { deck: DECK, sink: LYING.sink, spine: LYING.arch }, log), z = 0.14;
    return lift(b, log, {
      from: { ...OVERHAND, y: 0.75 }, low: { x: 0.38, z, until: toChest() }, high: { z }, wrist: -20, rhythm: tempo(PAUSED), track: barTrack,
      levels: { pectoralis_major_abdominal: 1, pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.35, triceps: 0.45, deltoid_anterior: 0.5 },
      gear: ({ tracks }) => [G, smith(tracks.bar, [20])],
    });
  },

  // Спинка чуть приподнята, гриф опускается под ключицы
  'n1090': (fig, log) => inclined(fig, log, {
    tilt: 20, z: 0.086, x: null, feet: { x: 0.29, z: 0.89, yaw: 24 }, plates: [15, 5],
    levels: { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.85, pectoralis_major_abdominal: 0.35, triceps: 0.45, deltoid_anterior: 0.5 },
  }),

  // Спинка 52°: человек почти сидит, вместе с верхом груди работают плечи
  'n1347': (fig, log) => inclined(fig, log, {
    tilt: 52, z: 0.135, x: null, feet: { x: 0.27, z: 0.76, yaw: 22 }, plates: [15],
    levels: { pectoralis_major_clavicular: 1, deltoid_anterior: 0.9, pectoralis_major_sternocostal: 0.45, deltoid_lateral: 0.35, triceps: 0.5 },
  }),

  // Гриф держит одна рука широким хватом, вторая висит; плечо поднимается до горизонтали
  'n714': (fig, log) => {
    const b = new Girdle(fig, { slant: 16 }), half = 0.38, high = 1.115;
    stand(b, { feet: { x: 0.12, z: 0, yaw: 9 }, hip: 0.873, lean: 1, spine: 0, neck: [-1, -1, -1], load: [[0.12, V(-0.38, 0.95, 0.14)]] }, log);
    loose(b, 'l');
    const front = b.patch('front', /^(thigh|pelvis|spine|scapula|clavicle)/), z = Math.max(...span(0.78, 1.16).map((y) => press(b, front, V(0, y, 0.45), Z.clone().negate(), 0.014, 0.2).z)) + 0.01;
    log(`гриф в ${cm(z)} см`);
    return row(b, log, {
      one: true, far: V(-half, 0.83, z), out: Y.clone().negate(), path: (v, far) => ({ p: far.clone().lerp(V(-half, high, z), v), axis: OVER }), twist: -90, straight: 8,
      protraction: [0, 0], elevation: [-5, 6], body: (u) => { b.arm.r.upward = lerp(0, 12, u); }, pole: [V(-0.8, 0, -0.35), V(-1, 0.5, -0.05)],
      rhythm: tempo([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]),
      levels: { 'deltoid_lateral@r': 1, 'trapezius_upper@r': 0.85, 'deltoid_anterior@r': 0.45, 'deltoid_posterior@r': 0.35, 'biceps@r': 0.35, 'forearm@r': 0.3 },
      track: (_, v, p) => ({ bar: [round(p.y), round(z)] }), gear: (frames) => [smith(frames.map((f) => [b.hand('r', f.world).hold.y, z]), [10], { kind: 'smith' })],
      near: ({ frames, extra }) => {
        const gaps = extra.bar.map(([y], i) => toLine(b.surface(front, frames[i].world), V(-0.2, y, z), V(0.2, y, z)).gap - 0.014), h = b.hand('r', frames[0].world);
        log(`гриф до тела: ${cm(Math.min(...gaps))}…${cm(Math.max(...gaps))} см; наверху плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')} (к горизонтали ${level(h).toFixed(0)}°), гриф ${cm(h.hold.y)}`);
      },
    });
  },

  // ---------- рычажные тренажёры ----------
  // Стопка грузов; ось рычагов высоко и впереди, поэтому рукояти идут от низа груди вперёд и вниз
  'n421': (fig, log) => {
    const seat = { ...SEAT, tilt: 80, back: 0.72 }, axle = [1.66, 0.7], b = inSeat(fig, { seat, spine: UPRIGHT.spine, neck: -2, feet: { x: 0.2, z: 0.45, yaw: 14 } }, log);
    return leverPress(b, log, {
      axle, start: [-0.2, 0.17], half: 0.29, begin: { u: V(-0.6, -0.7, -0.35).normalize(), m: V(0.2, 0.4, 1), bend: 95, twist: -90 }, pole: (u) => V(-0.7, -0.6, -0.4).lerp(V(-1, -0.3, -0.2), u), guide: [[0, 1], [0, 1]],
      rhythm: tempo(PRESS), dial: (t) => t + Math.PI / 2, levels: { pectoralis_major_abdominal: 1, pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.35, triceps: 0.5, deltoid_anterior: 0.45 },
      gear: ({ arm, half, from }) => [{ kind: 'chestpress', seat: seatGear(b, seat), axle, arm, half, r: HANDLE, from }],
    });
  },

  // «Бабочка» с коротким рычагом: локти согнуты почти под прямым углом, кисти ходят близко к телу
  'n905': (fig, log) => pecDeck(fig, log, {
    seat: SEAT, tech: { ...UPRIGHT, handle: HANDLE, slant: 20, wrist: -6, depress: -4, scapula: [-10, 8], pivot: { x: 0.158, z: 0.03 }, low: -0.022, elbow: 88, drop: 0.08, open: 42, gap: 0.05 },
    rhythm: tempo([{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.8 }, { id: 'down', dur: 2.2 }]), levels: { chest: 1, deltoid_anterior: 0.45 },
  }),

  // Ось у пола по бокам от сиденья: рукояти идут от низа груди вперёд и вниз, плечо с блинами сзади поднимается
  'n1508': (fig, log) => plated(fig, log, {
    seat: { top: 0.42, width: 0.3, thick: 0.07, tilt: 80, back: 0.72, seat: 0.36, rise: 0 }, feet: { x: 0.2, z: 0.44, yaw: 14 }, neck: -2,
    axle: [0.16, -0.05], start: [-0.2, 0.17], half: 0.27, way: -1, begin: { u: V(-0.5, -0.8, -0.35).normalize(), m: V(0.2, 0.4, 1), bend: 95, twist: -90 }, pole: (u) => V(-0.5, -0.75, -0.4).lerp(V(-0.9, -0.3, -0.3), u), guide: [[0, 1], [0, 1]],
    levels: { pectoralis_major_abdominal: 1, pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.35, triceps: 0.5, deltoid_anterior: 0.45 },
    frame: { horn: [0.46, 1.54], plates: [15], post: null },
  }),

  // Ось за головой: рукояти идут от верха груди вверх и чуть вперёд, блины висят на рычагах сбоку
  'n1486': (fig, log) => plated(fig, log, {
    seat: { top: 0.42, width: 0.3, thick: 0.07, tilt: 45, back: 0.82, seat: 0.34, rise: 2 }, feet: { x: 0.24, z: 0.71, yaw: 16 }, neck: 2,
    axle: [1.45, -0.45], start: [0.06, 0.15], half: 0.335, begin: { u: V(-0.75, -0.6, 0.25).normalize(), m: V(0, 1, 0.2), bend: 110, twist: -90 },
    levels: { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.6, pectoralis_major_abdominal: 0.3, triceps: 0.5, deltoid_anterior: 0.6 },
    frame: { horn: [0.45, 0], plates: [15], post: -0.45 },
  }),

  // Ось над головой: рукояти идут от груди прямо вперёд, плечо с блинами смотрит вперёд и поднимается
  'n1569': (fig, log) => plated(fig, log, {
    seat: { top: 0.41, width: 0.3, thick: 0.07, tilt: 84, back: 0.72, seat: 0.36, rise: 0 }, feet: { x: 0.2, z: 0.44, yaw: 14 }, neck: -3,
    axle: [1.66, 0.27], start: [-0.13, 0.17], begin: { u: V(-0.85, -0.3, -0.35).normalize(), m: V(0.1, 0.1, 1), bend: 100, twist: -90 }, lift: 0.02, half: 0.335,
    levels: { chest: 1, triceps: 0.45, deltoid_anterior: 0.45 }, frame: { horn: [0.42, 1.34], plates: [15], post: -0.3 },
  }),

  // Спинка чуть откинута, гриф поперёк тела идёт от уровня плеч вперёд и вверх
  'n924': (fig, log) => plated(fig, log, {
    seat: { top: 0.41, width: 0.3, thick: 0.07, tilt: 72, back: 0.76, seat: 0.36, rise: 3 }, feet: { x: 0.21, z: 0.5, yaw: 14 }, neck: 0,
    axle: [1.57, -0.38], start: [0.05, 0.27], half: 0.31, begin: { u: V(-0.6, -0.75, 0.3).normalize(), m: V(0, 0.8, 0.6), bend: 100, twist: -90 }, pole: (u) => V(-0.6, -1, 0.1).lerp(V(-1, -0.4, 0), u), guide: [[0, 1], [0, 1]],
    levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, triceps: 0.55, pectoralis_major_clavicular: 0.35 }, frame: { horn: [0.4, 0], plates: [10], post: -0.4, bar: true },
  }),

  // ---------- сани ----------
  // Стропы идут от рукоятей назад к саням: шаг к рукоятям, остановка, жим — и сани подъезжают на столько же
  'n281': (fig, log) => {
    const slant = 14, r = 0.016, b = new Body(fig, { ...gripFor(fig, r, slant), slant }), eye = [0.25, 0.12], z = 0.5;
    return sledPress(b, log, {
      dur: { top: 0.4, down: 1.3, touch: 0.3, up: 1.0 }, at0: [0.3, -0.11, 0.15], x1: 0.26, eye, reach: 1.62,
      feet: { x: 0.1, yaw: 6, front: 0.07, heel: 27, clear: 0.05 }, body: { hip: 0.846, z, lean: 22, press: 1.5, spine: [0, 0, 0, 0, 0], neck: -4.5, turn: 3, sway: 0.018, bob: 0.014 },
      begin: { u: V(-0.75, -0.6, -0.3).normalize(), m: V(0.2, 0.4, 1), bend: 100, twist: -90 }, pole: [V(-1, -0.7, 0), V(-1, -0.45, 0)], axis: (u) => { const a = 0.26 * Math.sin(Math.PI * u) + 0.08; return V(-Math.cos(a), 0, Math.sin(a)); },
      levels: { chest: 1, deltoid_anterior: 0.6, triceps: 0.5, quadriceps: 0.45, gluteal: 0.45, hamstring: 0.2, calves: 0.2, abs: 0.25 },
      gear: ({ D, hook }) => [{ kind: 'strapsled', eye, r, yoke: 0.2, plates: [20, 10], road: { loop: round(D * 2), marks: 2, top: 0.014, length: round(z + 0.52 - hook[0] + 0.77, 1e2), width: 0.96, z: round((hook[0] - 0.77 + z + 0.52) / 2) } }],
      near: ({ frames }) => {
        const com = b.com([], frames[0].world), out = [0, 24].map((i) => { const c = b.com([], frames[i].world); return cm(c.z - z); });
        log(`центр тяжести впереди таза на ${out.join(' и ')} см, высота ${cm(com.y)}`);
      },
    });
  },
};
