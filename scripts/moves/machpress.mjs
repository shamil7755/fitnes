// Жимы в машине Смита (вниз головой, пологая и крутая скамья), тяга к подбородку одной рукой, рычажные тренажёры, узкая «бабочка», сани с жимом.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Y, Z, cm, toLine } from './lib/body.mjs';
import { inclineGear, onBench, stand } from './lib/base.mjs';
import { OVER } from './lib/hang.mjs';
import { onDecline, toChest } from './lib/presses.mjs';
import { press, row } from './lib/row.mjs';
import { loose } from './lib/skulls.mjs';
import { Girdle } from './lib/traps-shrug.mjs';
import { barTrack, lift, person } from './lib/barbench.mjs';
import { level, smith, span } from './lib/machpress.mjs';
import { LYING } from './bench-press.mjs';
import { INCLINE, SITTING } from './incline-bench-press.mjs';

/** Опустить, пауза на груди, выжать. */
const PAUSED = [{ id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.6 }];
const OVERHAND = { u: V(-0.8, -0.3, 0.5).normalize(), m: V(0, 1, 0.1), bend: 95, twist: -90 };
const DECK = { top: 0.47, tilt: 15, width: 0.29, thick: 0.075, head: -0.42, length: 1.2 };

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
};
