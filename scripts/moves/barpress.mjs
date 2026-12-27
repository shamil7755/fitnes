// Жимы над головой: штанга спереди и из-за головы, с упоров, удержание, трастер и толчок, вывод на плечи, EZ-гриф, эспандер, нижние блоки.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, cm } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { gripFor } from './lib/grip.mjs';
import { OVER } from './lib/hang.mjs';
import { press } from './lib/row.mjs';
import { BENCH, overhead, seated } from './lib/delts-press.mjs';
import { clear } from './lib/overhead.mjs';
import { FEET, FRONT, barTrack, barbell, bezier, bradford, step, strict } from './lib/barpress.mjs';
import { balance, behindDrive, delivery, thruster } from './lib/barpress-lifts.mjs';
import { ezPress, onRopes } from './lib/barpress-hands.mjs';

const R = 0.014;
/** Хват за рукоять блока. */
const HANDLE = 0.0165, held = (fig, log, slant = 14, r = HANDLE) => ({ ...gripFor(fig, r, slant, log), slant });
/** Нижний ролик справа: чуть позади человека, чтобы трос проходил за предплечьем. */
const LOWER = (z, x = 0.72) => ({ pulley: [x, 0.31, round(z)], from: V(-x, 0.31, z) });
/** Повтор начинается внизу: там видно, чем жим отличается от обычного. */
const LOW = [{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }];
const LEGS = { rectus_femoris: 0.8, vastus_lateralis: 0.8, vastus_medialis: 0.8, vastus_intermedius: 0.8 };
const benchOf = (b, bench) => ({ kind: 'upright', ...bench, z: round(b.hinge) });

export const moves = {
  // Спинка почти отвесная, хват на ширине плеч, локти впереди; наверху руки остаются чуть согнутыми
  'n1021': (fig, log) => {
    const bench = { ...BENCH, tilt: 84, back: 0.66 }, half = 0.225, b = seated(new Body(fig, { slant: 14 }), { bench, neck: -3 }, log), S = b.joint('upper_arm_r').clone();
    const low = press(b, b.patch('trunk', /^(spine|scapula|clavicle|upper_arm)/), V(0, S.y + 0.045, S.z + 0.3), V(0, 0, -1), R + 0.005, 0.2);
    const body = (v) => { const past = step(0, 0.15, v) * (1 - step(0.4, 0.8, v)); b.neck = { flexion: [-3 - 6 * past, -3 - 4 * past, -3 + 2 * past].map((k) => lerp(k, 0, step(0.5, 1, v))) }; };
    const way = (v, high) => ({
      p: bezier(low, V(0, S.y + 0.22, low.z + 0.085), V(0, S.y + 0.4, S.z + 0.1), V(0, high, S.z + 0.04), v).setX(-half), axis: OVER,
      pole: V(-0.28, -1, 0.5).lerp(V(-0.8, -0.3, 0.9), step(0, 0.5, v)).lerp(V(-1, 0, 0.6), step(0.45, 1, v)), wrist: lerp(-18, -16, v),
    });
    return overhead(b, log, {
      way, body, protraction: [6, 10], elevation: [-4, 1], straight: 24, begin: { wrist: V(0, -0.06, 0), twist: -90 }, rhythm: tempo(LOW), track: barTrack, levels: FRONT, near: clear(b, log),
      gear: () => [barbell(10), benchOf(b, bench), { kind: 'pressrack', z: round(b.hinge - 0.2), hook: 1.24, width: 1.14 }],
    });
  },

  // Сидя: спереди от плеч, руки выпрямляются, потом за голову до затылка — и так же назад
  'n105': (fig, log) => {
    const bench = { ...BENCH, tilt: 85, back: 0.5 }, b = seated(new Body(fig, { slant: 16 }), { bench, neck: -1 }, log);
    const body = (v) => { const past = step(0, 0.2, v) * (1 - step(0.5, 0.9, v)), behind = step(1, 1.6, v); b.neck = { flexion: [-1 - 6 * past + 6 * behind, -1 - 4 * past + 5 * behind, -1 + 2 * past - behind] }; };
    return bradford(b, log, {
      half: 0.41, body, front: [0.07, 0.11], top: [0.5, -0.005], back: [0.215, -0.128], bend: 8, out: [0.12, -0.035], girdle: [[4, -3], [4, 2], [-12, 2]], pole: [[-0.6, -1, 0.3], [-1, 0, 0.05], [-1.2, -1, -0.2]],
      times: { up: 1.4, down: 1.9, wait: 0.3, still: 0.3 }, gear: [barbell(10), benchOf(b, bench), { kind: 'pressrack', z: round(b.hinge - 0.24), hook: 1.2, width: 1.14 }],
    });
  },

  // Стоя: гриф проходит над самой головой, локти наверху не выпрямляются
  'n754': (fig, log) => {
    const b = new Body(fig, { slant: 14 });
    const body = (v, p) => {
      const past = step(0, 0.15, v) * (1 - step(0.55, 0.95, v)), behind = step(0.8, 1.8, v);
      stand(b, { feet: FEET, hip: 0.872, lean: lerp(-3, 3, behind), spine: 0, neck: [lerp(-7, 6, behind) - 4 * past, lerp(-4, 5, behind) - 3 * past, lerp(1, 0, behind) + 2 * past], load: [[0.4, p.clone().setX(0)]] });
    };
    return bradford(b, log, {
      half: 0.34, body, front: [0.05, 0.088], top: [0.5, -0.005], back: [0.285, -0.137], bend: 38, out: [0.1, -0.03], flat: true, girdle: [[4, -5], [2, 0], [-12, 2]], pole: [[-0.55, -1, 0.35], [-1, -0.3, 0.35], [-1, -1, -0.15]],
      times: { up: 1.7, down: 1.8, wait: 0.3 }, gear: [barbell(10)],
    });
  },

  // Лёгкая палка широким хватом: на грудь, над головой прямыми руками, на плечи сзади
  'n1377': (fig, log) => {
    const r = 0.0135, b = new Body(fig, { ...gripFor(fig, r, 23, log), slant: 23 });
    const body = (v) => {
      const past = step(0, 0.2, v) * (1 - step(0.55, 0.95, v)), behind = step(0.9, 1.7, v);
      stand(b, { feet: FEET, hip: 0.872, lean: lerp(-1, 2, behind), spine: 0, neck: [lerp(-4, 5, behind) - 4 * past, lerp(-3, 4, behind) - 3 * past, 2 * past] });
    };
    return bradford(b, log, {
      half: 0.42, body, front: [0.05, 0.1], top: [0.46, -0.01], back: [0.069, -0.088], bend: 6, out: [0.11, -0.05], girdle: [[2, -4], [0, 6], [-14, 2]], pole: [[-0.8, -1, 0.2], [-1, 0, 0], [-1.6, -1, -0.3]],
      times: { up: 1.5, down: 1.7, wait: 0.35, still: 0.5 }, levels: { deltoid_anterior: 0.8, deltoid_lateral: 0.8, trapezius_upper: 0.5, trapezius_lower: 0.5, serratus_anterior: 0.5, infraspinatus: 0.4, triceps: 0.35 },
      gear: [{ kind: 'pressstick', r, half: 0.72 }],
    });
  },

  // Штанга лежит на упорах у подбородка: каждый повтор начинается с остановки
  'n1294': (fig, log) => strict(fig, log, {
    low: 1.478, half: 0.285, rhythm: tempo([{ id: 'touch', dur: 1.0 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 1.9 }]),
    gear: (_, { bar }) => { const y = Math.min(...bar.map(([h]) => h)); return [barbell(15), { kind: 'pinrack', width: 1.12, z: -0.42, hook: round(y - 0.4), pin: round(y - R), reach: 0.66 }]; },
  }),

  // Гриф упёрся снизу в неподвижные штанги рамы: человек изо всех сил давит вверх, а сустав не двигается
  'n1632': (fig, log) => {
    const hold = 4, force = (t) => (t > hold ? 0 : step(0, 0.7, t) * (1 - step(hold - 0.5, hold, t))), shake = (t) => force(t) * Math.sin(t * Math.PI * 2 * 1.9);
    return strict(fig, log, {
      half: 0.29, bend: 70, rhythm: tempo([{ id: 'hold', dur: hold }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.5 }]),
      live: (b, t) => { const f = force(t), k = shake(t); for (const s of ['r', 'l']) b.arm[s].elevation += 3.5 * f + 0.35 * k; b.spine.flexion = b.spine.flexion.map((a, i) => a - (i > 1 ? 0.5 * f + 0.12 * k : 0)); },
      levels: { ...FRONT, triceps: 0.6, abs: 0.3 },
      gear: (_, { bar }) => { const y = Math.max(...bar.map(([h]) => h)); log(`гриф под упорами на ${cm(y)} см`); return [barbell(10), { kind: 'powercage', half: 0.56, front: 0.36, back: -0.72, height: 2.2, hook: 1.38, stop: round(y + R + 0.033) }]; },
    });
  },

  // Штанга на верху спины: короткий подсед, толчок ногами и дожим руками
  'n571': (fig, log) => behindDrive(fig, log, {
    levels: { deltoid_anterior: 1, deltoid_lateral: 0.9, triceps: 0.8, ...LEGS, gluteus_maximus: 0.5, trapezius_upper: 0.5, trapezius_middle: 0.4, serratus_anterior: 0.35, calves: 0.3 }, gear: () => [barbell(15)],
  }),

  // Толчок с одним шагом: задняя стопа стоит на месте, передняя уходит вперёд, таз опускается под штангу
  'n369': (fig, log) => balance(fig, log, {
    levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, ...LEGS, triceps: 0.6, gluteus_maximus: 0.6, trapezius_upper: 0.35, serratus_anterior: 0.35, calves: 0.3 }, gear: () => [barbell(15)],
  }),

  // «Пугало»: плечи в стороны, предплечья висят; локти проходят под грифом, и он ложится на плечи
  'n579': (fig, log) => delivery(fig, log, {
    path: [[0, -0.3, 0.15], [0.2, -0.235, 0.16], [0.4, -0.155, 0.18], [0.6, -0.07, 0.185], [0.8, 0.01, 0.127], [1, 0.034, 0.068]],
    elbow: [[0, -0.985, -0.1, 0.12], [0.2, -0.9, -0.22, -0.37], [0.4, -0.72, -0.48, -0.5], [0.6, -0.5, -0.8, -0.33], [0.8, -0.2, -0.95, 0.2], [1, 0.06, -0.64, 0.77]],
    wrist: [[0, 0], [0.2, -8], [0.4, -25], [0.6, -45], [0.8, -65], [1, -75]],
    levels: { deltoid_anterior: 0.9, deltoid_lateral: 1, trapezius_upper: 0.6, trapezius_middle: 0.4, infraspinatus: 0.35, forearm: 0.3 }, gear: () => [barbell(10)],
  }),

  // Фронтальный присед и сразу жим: ноги разгоняют штангу, руки дожимают
  'n1048': (fig, log) => thruster(fig, log, {
    levels: { rectus_femoris: 1, vastus_lateralis: 1, vastus_medialis: 1, vastus_intermedius: 1, gluteus_maximus: 0.9, deltoid_anterior: 0.9, deltoid_lateral: 0.7, triceps: 0.5, hamstring: 0.4, trapezius_upper: 0.35, serratus_anterior: 0.35, lower_back: 0.3 }, gear: () => [barbell(10)],
  }),

  // EZ-гриф: от бёдер на грудь обратным хватом, оттуда над головой, и так же назад
  'n989': (fig, log) => ezPress(new Body(fig, { slant: 12 }), log, { feet: FEET, levels: { ...FRONT, forearm: 0.2, brachialis: 0.2 }, gear: () => [{ kind: 'ezbar', plates: [10] }] }),

  // Нижние блоки: рукояти у плеч, трос каждой идёт вниз и чуть назад
  'n131': (fig, log) => {
    const feet = { x: 0.16, z: 0, yaw: 12 }, b = stand(new Body(fig, held(fig, log)), { feet, hip: 0.87, lean: 1, spine: 0, neck: 0 }, log), z = b.joint('upper_arm_r').z, { pulley, from } = LOWER(z - 0.3);
    return onRopes(b, log, { low: [0.175, 0.08, 0.02], top: [0.25, -0.02], bend: 12, pole: [[-0.85, -1, 0.25], [-1, -0.1, 0.35], [-0.75, 0, 0.65]], from, levels: FRONT, gear: (rope) => [{ kind: 'pulleys', pulley, r: HANDLE, rope }] });
  },
  'n13': (fig, log) => {
    const feet = { x: 0.16, z: 0, yaw: 12 }, b = stand(new Body(fig, held(fig, log)), { feet, hip: 0.87, lean: 1, spine: 0, neck: 0 }, log), z = b.joint('upper_arm_r').z, { pulley, from } = LOWER(z - 0.3);
    return onRopes(b, log, { turns: true, low: [0.175, 0.08, 0.02], top: [0.25, -0.02], bend: 12, pole: [[-0.85, -1, 0.25], [-1, -0.1, 0.35], [-0.75, 0, 0.65]], from, times: { wait: 0.3, up: 1.4, top: 0.4, down: 1.9 }, levels: FRONT, gear: (rope) => [{ kind: 'pulleys', pulley, r: HANDLE, rope }] });
  },

  // Сидя у спинки: внизу плечи в стороны, предплечья отвесно, наверху рукояти сходятся
  'n632': (fig, log) => {
    const bench = { ...BENCH, tilt: 82, back: 0.6 }, b = seated(new Body(fig, held(fig, log)), { bench, neck: 0 }, log), { pulley, from } = LOWER(-0.3);
    return onRopes(b, log, { low: [0.27, 0.3, 0.03], top: [0.12, -0.03], bend: 14, rise: [0.1, 0.12], out: [0, 0.1], pole: [[-1, -0.06, 0.12], [-1, 0, 0.3], [-0.75, 0, 0.65]], from, levels: FRONT, gear: (rope) => [{ kind: 'pulleys', pulley, r: HANDLE, rope }, benchOf(b, bench)] });
  },

  // Человек стоит на трубке: она идёт вверх позади рук и сильнее всего натянута наверху
  'n664': (fig, log) => {
    const feet = { x: 0.2, z: 0, yaw: 10 }, b = stand(new Body(fig, held(fig, log)), { feet, hip: 0.866, lean: 1, spine: 0, neck: 0 }, log), z = b.arch(feet) - 0.02;
    const P = b.surface(b.patch('foot', /^(foot|toes)_r/)), out = [];
    for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2] - z) < 0.012 && P[i + 1] < 0.03) out.push(P[i]);
    const foot = [round(-Math.min(...out) + 0.004), round(z)];
    log(`трубка выходит из-под стопы: ${foot.map(cm).join(' ')}`);
    return onRopes(b, log, { low: [0.175, 0.09, 0.005], top: [0.28, -0.01], bend: 10, pole: [[-0.75, -1, 0.35], [-1, -0.1, 0.42], [-0.75, 0, 0.65]], from: V(-foot[0], 0.012, z), levels: FRONT, strap: 0.17, gear: () => [{ kind: 'standtube', r: 0.0095, rest: 0.62, grip: HANDLE, foot }] });
  },
};
