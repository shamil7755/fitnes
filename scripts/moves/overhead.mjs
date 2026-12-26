// Жимы над головой и подъёмы перед собой, часть вторая.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, cm, taking } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { OVER } from './lib/hang.mjs';
import { press } from './lib/row.mjs';
import { barOnBack, stance } from './lib/squat-body.mjs';
import { BENCH, overhead, seated, step } from './lib/delts-press.mjs';
import { raise } from './lib/delts-raise.mjs';
import { onHead } from './lib/neck-plate.mjs';
import { loose } from './lib/skulls.mjs';
import { bezier, clear, dipped, drive, hinged, plateRaise, turns, wheelGrip } from './lib/overhead.mjs';

/** Жим: пауза с прямыми руками, опускание, пауза у плеч, усилие. */
const PRESS = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.5 }];
const LEVELS = { deltoid_anterior: 1, deltoid_lateral: 0.75, triceps: 0.6, trapezius_upper: 0.35, serratus_anterior: 0.35 };
/** Направление рукояти правой гантели у вертикального предплечья: 0° — ладонь вперёд, 90° — ладони друг к другу. */
const palm = (a) => V(-Math.cos(rad(a)), 0, Math.sin(rad(a)));
const barbell = (kg) => ({ kind: 'barbell', plates: [kg] });
const barTrack = (_, p) => ({ bar: [round(p.y), round(p.z)] });

/** Гантели стоя: внизу они у головы, локти согнуты под прямым углом и разведены, предплечья отвесны. */
function dumbbellPress(fig, log) {
  const b = new Body(fig, { ...gripFor(fig, KNURL, 10, log), slant: 10 }), feet = { x: 0.15, z: 0, yaw: 10 };
  const body = () => {};
  stand(b, { feet, hip: 0.872, lean: 0, spine: 0, neck: 0, load: [[0.3, V(0, 1.7, b.arch(feet))]] }, log);
  const S = b.joint('upper_arm_r').clone(), at = (x, y, z) => V(-x, S.y + y, S.z + z);
  const way = (v, high) => ({
    p: bezier(at(0.37, 0.19, 0.075), at(0.395, 0.32, 0.06), at(0.35, 0.5, 0.035), V(-0.158, high, S.z + 0.015), v), axis: palm(lerp(16, 8, v)),
    pole: V(-0.45, -1, 0.1).lerp(V(-1, 0, 0.15), step(0, 1, v)), wrist: lerp(-12, -10, v),
  });
  return { b, how: { way, body, protraction: [2, 12], elevation: [-2, 2], begin: { wrist: V(0, -0.07, 0), twist: -60 }, levels: LEVELS } };
}

export const moves = {
  // Спинка почти отвесная, гриф идёт от верха груди мимо лица
  'seated-barbell-press': (fig, log) => {
    const bench = { ...BENCH, back: 0.6 }, half = 0.3, b = seated(new Body(fig, { slant: 12 }), { bench, neck: -3 }, log), S = b.joint('upper_arm_r').clone();
    const low = press(b, b.patch('trunk', /^(spine|scapula|clavicle|upper_arm)/), V(0, S.y + 0.055, S.z + 0.3), V(0, 0, -1), 0.014 + 0.006, 0.2);
    const body = (v) => { const past = step(0, 0.15, v) * (1 - step(0.4, 0.8, v)); b.neck = { flexion: [-3 - 5 * past, -3 - 3 * past, -3 + 2 * past].map((k) => lerp(k, 0, step(0.5, 1, v))) }; };
    const way = (v, high) => ({
      p: bezier(low, V(0, S.y + 0.24, low.z + 0.055), V(0, S.y + 0.4, S.z + 0.075), V(0, high, S.z + 0.03), v).setX(-half), axis: OVER,
      pole: V(-0.55, -1, 0.3).lerp(V(-1, 0, 0.6), step(0, 0.5, v)).lerp(V(-1, 0, 0.1), step(0.45, 1, v)), wrist: lerp(-14, -16, v),
    });
    return overhead(b, log, {
      way, body, protraction: [4, 10], elevation: [-4, 1], begin: { wrist: V(0, -0.06, 0), twist: -90 }, rhythm: tempo(PRESS), track: barTrack, levels: LEVELS,
      gear: () => [barbell(10), { kind: 'upright', ...bench, z: round(b.hinge) }, { kind: 'pressrack', z: round(b.hinge - 0.2), hook: 1.24, width: 1.14 }], near: clear(b, log),
    });
  },

  'standing-dumbbell-press': (fig, log) => {
    const { b, how } = dumbbellPress(fig, log);
    return overhead(b, log, { ...how, grips: 'r', rhythm: tempo(PRESS), gear: (frames) => dumbbells(12)(b, frames) });
  },

  // Одна рука жмёт, другая ждёт у плеча
  'alternate-dumbbell-press': (fig, log) => {
    const { b, how } = dumbbellPress(fig, log), rhythm = taking([{ id: 'up', dur: 1.3 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.2 }], { sides: ['l', 'r'], first: 1 });
    return turns(b, log, { ...how, rhythm, gear: (frames) => dumbbells(12, { spinL: b.upright('l', frames[0].world) })(b, frames) });
  },

  // Гриф лежит на верху спины и идёт вверх позади головы; голова чуть подана вперёд
  'behind-neck-press': (fig, log) => {
    const feet = { x: 0.16, z: 0, yaw: 12 }, half = 0.38, b = new Body(fig, { slant: 18 }), mid = b.arch(feet), low = V(-half, 1.44, mid - 0.09);
    const body = (v, p) => {
      const past = step(0, 0.15, v) * (1 - step(0.5, 0.9, v));
      stand(b, { feet, hip: 0.872, lean: lerp(4, 1, step(0.3, 1, v)), spine: 0, neck: [lerp(5, 2, v) + 5 * past, lerp(5, 1, v) + 4 * past, -2 * past], load: [[0.5, p]] });
    };
    for (let i = 0; i < 4; i++) { body(0, low); const bar = barOnBack(b, { half, up: 0.055, pole: V(-1.6, -1, -0.3), protraction: -10, elevation: 2, skin: 0.003 }, i > 2 ? log : null)(); low.set(-half, bar.y, bar.z); }
    const way = (v, high) => ({
      p: bezier(low, V(-half, low.y + 0.2, low.z - 0.035), V(-half, lerp(low.y, high, 0.72), low.z + 0.02), V(-half, high, mid - 0.004), v), axis: OVER,
      pole: V(-1.6, -1, -0.3).lerp(V(-1, -0.2, 0), step(0, 0.6, v)).lerp(V(-1, 0, 0.1), step(0.45, 1, v)), wrist: lerp(-10, -14, v),
    });
    return overhead(b, log, {
      way, body, protraction: [-10, 6], elevation: [2, 2], begin: { wrist: V(0, -0.06, 0.02), twist: -60 }, rhythm: tempo([{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.1 }]),
      track: barTrack, gear: () => [barbell(10)], levels: { ...LEVELS, deltoid_lateral: 0.9 }, near: clear(b, log),
    });
  },

  // Короткий подсед с прямым корпусом, толчок ногами, руки только доводят гриф
  'push-press': (fig, log) => {
    const feet = stance({ x: 0.15, yaw: 14, knee: 18 }), half = 0.28, b = new Body(fig, { slant: 12 }), mid = b.arch(feet), D = drive({ stand: 5, dip: 42, soft: 16 });
    let clock = null;
    const torso = (v, knee, p) => {
      const past = step(0, 0.12, v) * (1 - step(0.4, 0.75, v)), done = step(0.45, 0.95, v);
      b.spine = { ...b.spine, flexion: [0, 0, lerp(-1, 0, done), lerp(-1, 0, done), 0] };
      b.neck = { flexion: [lerp(-8, 3, done) - 3 * past, lerp(-5, 2, done) - 2 * past, lerp(2, 0, done) + 2 * past] };
      dipped(b, { feet, knee, lean: lerp(-4, 1, done), load: [[0.5, p]] });
      return b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
    };
    b.hipsAt(V(0, 0.87, mid - 0.05)); b.steps(feet);
    const way = (v, high) => {
      const p = V(-half, lerp(1.43, high, v), mid + lerp(lerp(0.036, 0.047, step(0, 0.16, v)), 0.006, step(0.3, 1, v))), knee = clock === null ? 5 : D.knee(clock), S = torso(v, 5, p);
      if (knee > 5.01) { const q = p.clone(); for (let i = 0; i < 3; i++) p.copy(q).add(torso(v, knee, p)).sub(S); }
      return { p, axis: OVER, pole: V(-0.55, -1, 0.35).lerp(V(-1, 0, 0.6), step(0, 0.5, v)).lerp(V(-1, 0, 0.1), step(0.45, 1, v)), wrist: lerp(-14, -16, v) };
    };
    return overhead(b, log, {
      way, body: () => {}, protraction: [4, 10], elevation: [-6, 1], begin: { wrist: V(0, -0.06, 0), twist: -90 },
      rhythm: { total: D.total, phases: D.phases, u: (t) => { clock = t; return D.u(t); } }, track: barTrack, gear: () => [barbell(15)],
      levels: { deltoid_anterior: 1, deltoid_lateral: 0.7, triceps: 0.7, rectus_femoris: 0.7, vastus_lateralis: 0.8, vastus_medialis: 0.8, vastus_intermedius: 0.8, gluteus_maximus: 0.5, trapezius_upper: 0.4, serratus_anterior: 0.35, calves: 0.3 }, near: clear(b, log),
    });
  },

  // Обе руки поднимаются вместе чуть выше плеч; тело чуть отходит назад и уравновешивает гантели
  'double-front-raise': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 10, log), slant: 10 }), feet = { x: 0.13, z: 0, yaw: 10 }, up = (u) => rad(lerp(15.5, 97, u));
    const body = (u) => stand(b, { feet, hip: 0.872, lean: lerp(0, -1.5, u), spine: 0, neck: [0, 0, lerp(0, 1, u)], load: [[0.08, V(0, 1, b.arch(feet) + 0.62 * Math.sin(up(u)))]] });
    body(0);
    return raise(b, log, {
      body, begin: -70, rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.4 }]),
      arm: (u) => ({ d: V(-lerp(0.02, 0.03, u), -Math.cos(up(u)), Math.sin(up(u))), bend: 13, axis: V(-1, lerp(0, -0.12, u), lerp(-0.25, 0, u)).normalize(), pole: V(-1, lerp(0, -0.35, u), lerp(-0.5, 0, u)), wrist: 0 }),
      protraction: [4, 6], elevation: [-2, 0], gear: (frames) => dumbbells(8)(b, frames),
      levels: { deltoid_anterior: 1, deltoid_lateral: 0.4, pectoralis_major_clavicular: 0.45, trapezius_upper: 0.35, serratus_anterior: 0.35, erector_spinae: 0.25 },
    });
  },

  // Конец грифа закреплён на полу впереди: правая рука выжимает другой конец вверх и вперёд по дуге, стойка — левая нога впереди
  'landmine-press': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, 0.025, 14, log), slant: 14 }), feet = { r: { x: 0.12, z: -0.23, yaw: 16 }, l: { x: 0.11, z: 0.19, yaw: 6 } };
    const rest = () => { Object.assign(b.arm.l, { protraction: 0, elevation: 0, hand: 0, deviation: 0 }); loose(b, 'l'); }; // свободная рука висит вдоль тела
    const body = (v, p) => {
      rest();
      stand(b, { feet, hip: lerp(0.828, 0.82, v), over: 0.06, lean: lerp(4, 13, v), spine: 0, neck: [lerp(-1, -4, v), lerp(-1, -4, v), lerp(-1, -2, v)], load: [[0.12, p]] });
    };
    let worst = [180, 0];
    const first = V(-0.2, 1.3, 0.3);
    body(0, first);
    const S = b.joint('upper_arm_r'), G = { kind: 'landmine', x: -0.1, y: 0.06, z: 0, hold: 2.14, plates: [10] };
    first.set(-0.2, S.y, S.z + 0.265);
    G.z = round(first.z + Math.sqrt(G.hold ** 2 - (first.y - G.y) ** 2 - (first.x - G.x) ** 2));
    const on = hinged(G), end = V(G.x, G.y, G.z);
    let h0; // overhead() ищет верхнюю точку по высоте, а на дуге кисть с высотой ещё и уходит вперёд — поэтому шаг втрое меньше
    const way = (v, high) => { if (v) h0 ??= high; const p = on(lerp(first.x, -0.135, v), lerp(first.y, v ? S.y + 0.3 + (high - h0) / 3 : 0, v)); return { p, axis: end.clone().sub(p).normalize(), pole: V(-0.35, -1, 0.2).lerp(V(-1, -0.75, 0), v), wrist: lerp(-4, 0, v) }; };
    return overhead(b, log, {
      way, body, protraction: [0, 14], elevation: [-2, 3], begin: { wrist: V(-0.01, -0.07, -0.04), twist: 0 }, straight: 8,
      rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }]),
      track: (_, p) => { rest(); worst = [Math.min(worst[0], b.leg.r.shin.flexion, b.leg.l.shin.flexion), Math.max(worst[1], b.leg.r.shin.flexion, b.leg.l.shin.flexion)]; return { mine: p.toArray().map((k) => round(k)) }; },
      gear: () => [G], levels: { 'deltoid_anterior@r': 1, 'pectoralis_major_clavicular@r': 0.7, 'triceps@r': 0.6, 'serratus_anterior@r': 0.4, 'trapezius_upper@r': 0.3, abs: 0.25 },
      near: () => log(`колени от ${worst.map((k) => k.toFixed(0)).join(' до ')}°`),
    });
  },

  // Блин держат за края, как руль: внизу он перед поясом, наверху — чуть выше плеч и стоит отвесно
  'plate-front-raise': (fig, log) => {
    const kg = 10, disc = onHead({ at: () => ({ p: V(0, 0, 0), n: V(0, 0, 1) }) }, { kg, az: 0, y: 0, soft: -0.015 }), b = new Body(fig), feet = { x: 0.13, z: 0, yaw: 10 };
    const hold = wheelGrip(fig, disc, {}, log);
    const front = b.patch('front', /^(thigh|pelvis|spine)/);
    return plateRaise(b, log, {
      hold, arm: (u) => ({ raise: lerp(27, 97, u), tilt: lerp(-45, 4, u) }), pole: (u) => V(-1, lerp(0, -0.8, u), lerp(-0.7, 0, u)),
      body: (u, C) => stand(b, { feet, hip: 0.872, lean: lerp(0, -1.5, u), spine: 0, neck: [0, 0, 1], load: [[0.08, C]] }),
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }]), gear: () => [{ kind: 'heldplate', kg }],
      levels: { deltoid_anterior: 1, deltoid_lateral: 0.4, pectoralis_major_clavicular: 0.45, trapezius_upper: 0.35, serratus_anterior: 0.35, erector_spinae: 0.25 },
      near: (u, C, R) => { const inv = R.clone().invert(), P = b.surface(front), v = V(0, 0, 0); let m = Infinity; for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(C).applyQuaternion(inv); m = Math.min(m, Math.max(disc.outer(v.x, v.y, v.z), disc.inner(v.x, v.y, v.z))); } log(`  блин до тела ${cm(m)} см`); },
    });
  },
};
