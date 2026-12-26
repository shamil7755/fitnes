// Плечи со штангой и гантелями: жимы над головой, подъёмы гантелей в стороны, вперёд и в наклоне.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, cm, taking, toLine } from './lib/body.mjs';
import { sit, stand } from './lib/base.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { OVER } from './lib/hang.mjs';
import { BENCH, overhead, seated, step } from './lib/delts-press.mjs';
import { raise, reachOut } from './lib/delts-raise.mjs';

/** Жим: пауза с прямыми руками, опускание, пауза у плеч, усилие. */
const PRESS = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.5 }];
/** Подъём гантелей: начинается наверху. */
const RAISE = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.3 }];

/** Скамья под человеком: место сгиба находит посадка. */
const benchOf = (b) => ({ kind: 'upright', ...BENCH, z: round(b.hinge) });
/** Направление рукояти правой гантели у вертикального предплечья: 0° — ладонь вперёд, 90° — ладони друг к другу, 180° — ладонь к лицу. */
const palm = (a) => V(-Math.cos(rad(a)), 0, Math.sin(rad(a)));
/** Точка на кривой с двумя опорными точками. */
const bezier = (a, b, c, d, t) => a.clone().multiplyScalar((1 - t) ** 3).addScaledVector(b, 3 * t * (1 - t) ** 2).addScaledVector(c, 3 * t * t * (1 - t)).addScaledVector(d, t ** 3);

export const moves = {
  // Гриф идёт от ключиц мимо лица; голова отходит назад, а потом возвращается под гриф
  'overhead-press': (fig, log) => {
    const feet = { x: 0.14, z: 0, yaw: 10 }, half = 0.28, b = new Body(fig, { slant: 12 }), mid = b.arch(feet);
    const body = (v, p) => {
      const past = step(0, 0.12, v) * (1 - step(0.4, 0.75, v)), done = step(0.45, 0.95, v);
      stand(b, { feet, hip: 0.872, lean: lerp(-4, 1, done), spine: [0, 0, lerp(-1, 0, done), lerp(-1, 0, done), 0], neck: [lerp(-8, 3, done) - 3 * past, lerp(-5, 2, done) - 2 * past, lerp(2, 0, done) + 2 * past], load: [[0.5, p]] });
    };
    const way = (v, high) => ({ p: V(-half, lerp(1.43, high, v), mid + lerp(lerp(0.037, 0.047, step(0, 0.16, v)), 0.006, step(0.3, 1, v))), axis: OVER, pole: V(-0.55, -1, 0.35).lerp(V(-1, 0, 0.6), step(0, 0.5, v)).lerp(V(-1, 0, 0.1), step(0.45, 1, v)), wrist: lerp(-14, -16, v) });
    return overhead(b, log, {
      way, body, protraction: [4, 10], elevation: [-6, 1], begin: { wrist: V(0, -0.06, 0), twist: -90 },
      rhythm: tempo(PRESS), track: (_, p) => ({ bar: [round(p.y), round(p.z)] }), gear: () => [{ kind: 'barbell', plates: [10] }],
      levels: { deltoid_anterior: 1, deltoid_lateral: 0.7, triceps: 0.6, trapezius_upper: 0.35, serratus_anterior: 0.35 },
      near: ({ frames, extra }) => { // гриф не задевает ни лицо, ни грудь
        for (const [name, part] of [['лица', b.patch('head', /^(head|neck)/)], ['груди', b.patch('trunk', /^(spine|scapula|clavicle|upper_arm)/)]]) {
          const gaps = frames.map((f, i) => { const [y, z] = extra.bar[i]; return toLine(b.surface(part, f.world), V(-0.2, y, z), V(0.2, y, z)).gap - 0.014; }), low = Math.min(...gaps);
          log(`гриф до ${name}: ${cm(low)} см (${frames[gaps.indexOf(low)].t.toFixed(2)} с)`);
        }
      },
    });
  },

  // Внизу гантели у ушей; предплечья почти отвесны, пока гантели не поднимутся над головой
  'seated-dumbbell-press': (fig, log) => {
    const b = seated(new Body(fig, { ...gripFor(fig, KNURL, 10, log), slant: 10 }), {}, log), S = b.joint('upper_arm_r').clone(), at = (x, y, z) => V(-x, S.y + y, S.z + z);
    const way = (v, high) => ({
      p: bezier(at(0.35, 0.155, 0.1), at(0.395, 0.29, 0.08), at(0.35, 0.5, 0.04), V(-0.158, high, S.z + 0.015), v), axis: palm(lerp(28, 8, v)),
      pole: V(-0.3, -1, 0.1).lerp(V(-1, 0, 0.15), step(0, 1, v)), wrist: lerp(-12, -10, v),
    });
    return overhead(b, log, {
      way, body: () => {}, protraction: [2, 12], elevation: [-2, 2], begin: { wrist: V(0, -0.07, 0), twist: -60 }, grips: 'r', rhythm: tempo(PRESS),
      levels: { deltoid_anterior: 1, deltoid_lateral: 0.75, triceps: 0.6, trapezius_upper: 0.35, serratus_anterior: 0.35 },
      gear: (frames) => [...dumbbells(12)(b, frames), benchOf(b)],
    });
  },

  // Внизу ладони смотрят на лицо; локти раскрываются в стороны, и предплечья на ходу разворачиваются
  'arnold-press': (fig, log) => {
    const b = seated(new Body(fig, { ...gripFor(fig, KNURL, 10, log), slant: 10 }), {}, log), S = b.joint('upper_arm_r').clone(), at = (x, y, z) => V(-x, S.y + y, S.z + z);
    const way = (v, high) => ({
      p: bezier(at(0.155, 0.09, 0.2), at(0.36, 0.1, 0.19), at(0.48, 0.42, 0.04), V(-0.158, high, S.z + 0.015), v),
      // разворот задаёт предплечье: от ладоней к лицу до ладоней вперёд; рукоять при этом почти горизонтальна
      turn: (h) => [(h.a.supination - lerp(-16, -101, step(0, 0.9, v))) * 0.6, (h.dir.y - lerp(-0.17, 0, step(0, 0.5, v))) * 57],
      pole: V(-0.1, -1, 0.1).lerp(V(-0.5, -0.8, 0.1), step(0, 0.4, v)).lerp(V(-1, 0, 0.15), step(0.3, 1, v)), wrist: lerp(-2, -10, v),
    });
    return overhead(b, log, {
      way, body: () => {}, protraction: [6, 12], elevation: [-2, 2], begin: { wrist: V(0, -0.07, 0), twist: 60 }, grips: 'r', rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.2 }]),
      levels: { deltoid_anterior: 1, deltoid_lateral: 0.75, triceps: 0.6, trapezius_upper: 0.35, serratus_anterior: 0.35 },
      gear: (frames) => [...dumbbells(12)(b, frames), benchOf(b)],
    });
  },

  // Руки поднимаются чуть впереди корпуса до высоты плеч, мизинец не ниже большого пальца
  'lateral-raise': (fig, log) => {
    const b = stand(new Body(fig, { ...gripFor(fig, KNURL, 8, log), slant: 8 }), { feet: { x: 0.125, z: 0, yaw: 10 }, hip: 0.872, lean: 3, spine: 0, neck: [-1, -1, 0] }, log);
    return raise(b, log, {
      arm: (u) => ({ d: reachOut(lerp(11, 90, u), lerp(22, 14, u)), bend: 15, axis: V(-lerp(0.2, 0.36, u), lerp(0, 0.12, u), -1).normalize(), pole: V(lerp(-0.6, 0, u), lerp(0, 0.45, u), -1), wrist: 0 }),
      protraction: [2, 2], elevation: [-2, 0], begin: 0, rhythm: tempo(RAISE), gear: (frames) => dumbbells(8)(b, frames),
      levels: { deltoid_lateral: 1, deltoid_anterior: 0.5, supraspinatus: 0.5, trapezius_upper: 0.4, serratus_anterior: 0.3 },
    });
  },

  // Гантели висят перед бёдрами; руки поднимаются по очереди до высоты плеч
  'front-raise': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 10, log), slant: 10 }), stance = { feet: { x: 0.125, z: 0, yaw: 10 }, hip: 0.872, lean: 0, spine: 0, neck: 0 };
    stand(b, stance, log);
    const rhythm = taking([{ id: 'up', dur: 1.3 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.15 }], { sides: ['l', 'r'], first: 1 }); // на картинке поднята левая рука: она не заслоняет корпус
    return raise(b, log, {
      turns: true, grips: 'rl', begin: -70, rhythm,
      arm: (u) => ({ d: V(-lerp(0.02, 0.03, u), -Math.cos(rad(lerp(15.5, 90, u))), Math.sin(rad(lerp(15.5, 90, u)))), bend: 12, axis: V(-1, lerp(0, -0.12, u), lerp(-0.25, 0, u)).normalize(), pole: V(-1, lerp(0, -0.35, u), lerp(-0.5, 0, u)), wrist: 0 }),
      protraction: [4, 6], elevation: [-2, 0],
      gear: (frames) => dumbbells(8, { spinL: b.upright('l', frames[0].world) })(b, frames),
      levels: { deltoid_anterior: 1, deltoid_lateral: 0.4, pectoralis_major_clavicular: 0.45, trapezius_upper: 0.3, serratus_anterior: 0.35 },
    });
  },

  // Корпус почти лежит на бёдрах; гантели от голеней идут через стороны до высоты плеч
  'seated-rear-delt-raise': (fig, log) => {
    const seat = 0.43, b = new Body(fig, { ...gripFor(fig, KNURL, 8, log), slant: 8 });
    sit(b, { top: seat, z: 0, lean: 56, spine: [3, 4, 4, 4, 3], neck: [-8, -8, -6], feet: { x: 0.085, z: 0.53, yaw: 5 }, seat: [-0.2, 0.1] }, log);
    const low = V(-0.12, -1, -0.39).normalize(), out = V(-1, 0, 0), all = Math.acos(low.dot(out)), side = out.clone().addScaledVector(low, -out.dot(low)).normalize();
    return raise(b, log, {
      arm: (u) => { const a = all * u, d = low.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)); return { d, bend: 17, axis: V(lerp(-0.04, 0.16, u), lerp(0.38, 0.1, u), -1).normalize(), pole: side.clone().multiplyScalar(Math.cos(a)).addScaledVector(low, -Math.sin(a)), wrist: 0 }; },
      protraction: [10, -6], elevation: [0, 0], begin: 0, rhythm: tempo(RAISE),
      gear: (frames) => [...dumbbells(8)(b, frames), { kind: 'bench', top: seat, width: 0.28, length: 1.1, thick: 0.08, from: -1.0, alone: true }],
      levels: { deltoid_posterior: 1, trapezius_middle: 0.5, rhomboids: 0.45, infraspinatus: 0.4, teres_minor: 0.4, deltoid_lateral: 0.35 },
    });
  },
};
