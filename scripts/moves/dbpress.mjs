// Жимы гантелей над головой, кубинский жим, подъём прямыми руками; турецкий подъём, цирковая гантель, бент-пресс.
import { V, lerp, rad, tempo } from './lib/kit.mjs';
import { Body, along, at as hang } from './lib/body.mjs';
import { inclineGear, onBench, sit, stand } from './lib/base.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { OVER } from './lib/hang.mjs';
import { round } from './lib/kit.mjs';
import { BENCH, seated } from './lib/delts-press.mjs';
import { raise } from './lib/delts-raise.mjs';
import { openHand, planted } from './lib/hands.mjs';
import { loose, palmOnThigh } from './lib/skulls.mjs';
import { shifted } from './lib/swings.mjs';
import { Y } from './lib/body.mjs';
import { bezier, clearance, glide, palm, route, solo, step, take } from './lib/dbpress.mjs';
import { seesaw } from './lib/dbpress-seesaw.mjs';
import { getup } from './lib/dbpress-getup.mjs';
import { bellGrip, restSpin } from './lib/dbpress-rig.mjs';
import { underWeight } from './lib/dbpress-bent.mjs';
import { circus } from './lib/dbpress-circus.mjs';

const FRONT = { deltoid_anterior: 1, deltoid_lateral: 0.8, triceps: 0.6, trapezius_upper: 0.35, serratus_anterior: 0.35 };
/** Работает одна правая рука, живот удерживает корпус от наклона. */
const FRONT_ONE = Object.fromEntries(Object.entries(FRONT).map(([k, v]) => [k + '@r', v])), ONE = { ...FRONT_ONE, obliques: 0.35 };
/** Подъём с пола с весом над собой: плечо держит вес, живот и ноги поднимают тело. */
const UPRIGHT = { 'deltoid_anterior@r': 1, 'deltoid_lateral@r': 0.8, 'triceps@r': 0.6, abs: 0.8, obliques: 0.9, quadriceps: 0.5, gluteus_maximus: 0.5, 'trapezius_upper@r': 0.35, 'serratus_anterior@r': 0.35 };
/** Большой коврик: на нём помещается и лежащее тело, и отведённая рука. */
const FLOOR = { kind: 'mat', width: 1.7, length: 1.9, thick: 0.012, z: 0.02 };
const PRESS = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0, to: 0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.5, to: 1 }];
/** Тот же повтор, но цикл начинается у плеч. */
const LOW = [{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.5, to: 1 }, { id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0, to: 0 }];
const held = (fig, log, slant = 10) => ({ ...gripFor(fig, KNURL, slant, log), slant });
const FEET = { x: 0.15, z: 0, yaw: 10 };
const benchOf = (b) => ({ kind: 'upright', ...BENCH, z: round(b.hinge) });
const girdle = (b, [f, u], sides = ['r', 'l']) => { for (const s of sides) Object.assign(b.arm[s], { protraction: f, elevation: u }); };
const from = (b) => { const S = b.joint('upper_arm_r').clone(); return { S, at: (x, y, z) => V(-x, S.y + y, S.z + z) }; };

/** Обычный жим: от точки low по кривой до почти прямой руки в точке top (она отодвигается вдоль pull, пока локоть не согнут на bend). */
function pressTo(b, log, { low, mid, top, bend = 8, pull = V(0, 1, 0), axis, pole, wrist = [-10, -10], move = [[2, 0], [10, 3]], twist = -60, one, ...more }) {
  const both = one ? ['r'] : ['r', 'l'], pose = (v) => [lerp(move[0][0], move[1][0], v), lerp(move[0][1], move[1][1], v)];
  girdle(b, pose(1), both);
  const T = take(b, 'r', { p: top, axis: axis(1), pole: pole(1), wrist: wrist[1], bend, pull }, log);
  if (!one) b.mirror('r', ['arm']);
  girdle(b, pose(0), both);
  return glide(b, log, { way: (v) => ({ p: bezier(low, mid[0], mid[1], T, v), axis: axis(v), pole: pole(v), wrist: lerp(wrist[0], wrist[1], v) }), girdle: pose, begin: { wrist: V(0, -0.07, 0), twist }, levels: one ? ONE : FRONT, one, ...more });
}

export const moves = {
  // Гантели проходят над головой вперёд и назад, локти наверху остаются согнутыми
  'n1346': (fig, log) => {
    const b = new Body(fig, held(fig, log)), girdleAt = (v) => [lerp(5, -10, step(0.85, 2, v)), lerp(0, 3, step(0, 1.2, v))];
    const lean = (v) => { stand(b, { feet: FEET, hip: 0.872, lean: lerp(-1, 3, step(0.6, 2, v)), spine: 0, neck: [lerp(-1, 4, step(0.7, 1.8, v)), lerp(-1, 4, step(0.7, 1.8, v)), 0], load: [[0.25, V(0, 1.7, b.arch(FEET) + lerp(0.12, -0.1, v / 2))]] }); };
    lean(1);
    const { at } = from(b), A = at(0.245, 0.1, 0.165), T = at(0.225, 0.475, 0.015), B = at(0.345, 0.16, -0.095);
    const way = (v) => ({
      p: v < 1 ? bezier(A, at(0.32, 0.25, 0.21), at(0.2, 0.478, 0.115), T, v) : bezier(T, at(0.25, 0.472, -0.085), at(0.4, 0.35, -0.14), B, v - 1),
      axis: palm(lerp(35, 0, step(-0.4, 2, v))), pole: V(-0.35, -1, 0.3).lerp(V(-1, -0.45, 0.35), step(0, 1, v)).lerp(V(-0.75, -1, -0.12), step(0.9, 2, v)), wrist: -10,
    });
    return glide(b, log, {
      way, body: lean, girdle: girdleAt, range: [0, 2], begin: { wrist: V(0, -0.07, 0), twist: -60 }, levels: FRONT, gear: (f) => dumbbells(10)(b, f),
      road: route([{ id: 'touch', dur: 0.3 }, { ids: [['up', 0.5], ['down', 0.5]], dur: 3.2, to: 0 }, { id: 'touch', dur: 0.3 }, { ids: [['up', 0.5], ['down', 0.5]], dur: 3.2, to: 2 }], 2),
      near: (res) => log(`гантель до головы ${clearance(b, res, b.patch('head', /^(head|neck)/), 0.132, 0.054)}, до плеч ${clearance(b, res, b.patch('trunk', /^(spine|scapula|clavicle)/), 0.132, 0.054)}`),
    });
  },

  'n660': (fig, log) => seesaw(fig, log, { levels: { ...FRONT, obliques: 0.35 } }),

  // Ладони всё время друг к другу, внизу локти согнуты под прямым углом
  'n785': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, 6)), { feet: FEET, hip: 0.872, lean: -0.5, spine: 0, neck: 0, load: [[0.3, V(0, 1.7, 0.12)]] }, log), { at } = from(b);
    return pressTo(b, log, {
      low: at(0.345, 0.235, 0.175), mid: [at(0.355, 0.35, 0.165), at(0.27, 0.5, 0.075)], top: at(0.2, 0.55, 0.02), axis: () => palm(88), wrist: [-4, -4], twist: 0,
      pole: (v) => V(-0.6, -1, 0.5).lerp(V(-1, -0.1, 0.45), step(0, 1, v)), road: route(LOW, 0), gear: (f) => dumbbells(12)(b, f),
    });
  },

  // Одна рука жмёт, другая спокойно висит
  'n1602': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log)), { feet: FEET, hip: 0.872, lean: 0, spine: 0, neck: 0, load: [[0.2, V(-0.2, 1.8, 0.09)]] }, log);
    loose(b, 'l');
    const keep = solo(b), { at } = from(b);
    return pressTo(b, log, {
      one: true, body: keep, low: at(0.3, 0.1, 0.13), mid: [at(0.36, 0.26, 0.12), at(0.27, 0.5, 0.05)], top: at(0.2, 0.55, 0.02), axis: (v) => palm(lerp(48, 14, step(0, 0.9, v))),
      pole: (v) => V(-0.45, -1, 0.25).lerp(V(-1, 0, 0.15), step(0, 1, v)), road: route(PRESS, 1), gear: (f) => dumbbells(16, { only: 'r' })(b, f),
    });
  },

  // Спина прижата к спинке, свободная ладонь лежит на бедре
  'n235': (fig, log) => {
    const b = seated(new Body(fig, held(fig, log)), {}, log);
    palmOnThigh(b, {}, log);
    const keep = solo(b), { at } = from(b);
    return pressTo(b, log, {
      one: true, body: keep, low: at(0.35, 0.155, 0.1), mid: [at(0.395, 0.29, 0.08), at(0.32, 0.5, 0.04)], top: at(0.19, 0.55, 0.015), axis: (v) => palm(lerp(26, 8, v)),
      pole: (v) => V(-0.3, -1, 0.1).lerp(V(-1, 0, 0.15), step(0, 1, v)), gear: (f) => [...dumbbells(12, { only: 'r' })(b, f), benchOf(b)],
      road: route([{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.4, to: 1 }, { id: 'top', dur: 1.0 }, { id: 'down', dur: 2.0, to: 0 }], 0),
    });
  },

  // Левая рука держится за верх спинки наклонной скамьи, гантель нейтральным хватом
  'n784': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, 6)), { feet: FEET, hip: 0.872, lean: 0, spine: 0, neck: 0, load: [[0.18, V(-0.3, 1.7, 0.09)]] }, log), H = openHand(fig, { spread: 3, curl: [42, 40, 22] });
    const top = V(-0.46, 0.965, 0.2), dir = V(-0.2, 0, 0.98), q = H.turn(Y, dir), p = top.clone().addScaledVector(dir, -0.078).add(V(0, H.lift - 0.004, 0)), pole = V(-0.5, -0.1, -1);
    girdle(b, [2, -2], ['r']);
    b.aimAt('r', p, V(-0.4, -0.2, -1), -60);
    let r;
    for (let i = 0; i < 5; i++) r = planted(b, 'r', { p, q, pole, wrist: -45 });
    b.mirror('r', ['arm']); b.fingers.l = H.fingers;
    log(`рука на скамье: ошибка ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}°, ${b.text('l')}`);
    const keep = solo(b);
    b.setArm('r', {});
    const { at } = from(b);
    return pressTo(b, log, {
      one: true, body: keep, low: at(0.345, 0.235, 0.175), mid: [at(0.355, 0.35, 0.165), at(0.27, 0.5, 0.075)], top: at(0.2, 0.55, 0.02), axis: () => palm(88), wrist: [-4, -4], twist: 0,
      pole: (v) => V(-0.6, -1, 0.5).lerp(V(-1, -0.1, 0.45), step(0, 1, v)), gear: (f) => [...dumbbells(12, { only: 'r' })(b, f), { kind: 'leanbench', at: [round(-top.x), round(top.z)], turn: 0, top: top.y }],
      road: route([{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.5, to: 1 }, { id: 'top', dur: 0.9 }, { id: 'down', dur: 2.0, to: 0 }], 0),
    });
  },

  // Спинка 45°: сверху к плечам, оттуда вперёд ладонями вверх и свести, потом назад тем же путём
  'n1297': (fig, log) => {
    const bench = { top: 0.43, width: 0.29, thick: 0.075, tilt: 45, back: 0.86, seat: 0.36, rise: 5 }, kg = 10, touch = 0.064 + 0.068 + 0.0008;
    const b = onBench(new Body(fig, held(fig, log)), { bench, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.018 }, spine: [-1, -1, 0, 1, 1], feet: { x: 0.25, z: 0.74, yaw: 18 } }, log), { S, at } = from(b);
    const up = 20, dir = (az) => V(-Math.sin(rad(az)) * Math.cos(rad(up)), Math.sin(rad(up)), Math.cos(rad(az)) * Math.cos(rad(up)));
    const ways = [[6, 0], [2, 0], [-2, -2], [8, 3]], pose = (v) => { const i = Math.min(2, Math.floor(v)), k = v - i; return [0, 1].map((c) => lerp(ways[i][c], ways[i + 1][c], k)); };
    // прямые руки: на каком расстоянии от плеча рукоять, если локоть чуть согнут
    girdle(b, pose(1));
    const out = 44, far = take(b, 'r', { p: S.clone().addScaledVector(dir(out), 0.56), axis: V(Math.cos(rad(out)), 0, Math.sin(rad(out))), pole: V(-0.35, -1, 0.1), wrist: 4, bend: 13, pull: dir(out) }, log), L = far.distanceTo(S);
    girdle(b, pose(3));
    const T = take(b, 'r', { p: at(0.155, 0.55, 0.03), axis: palm(8), pole: V(-1, 0, 0.15), wrist: -10, bend: 9 }, log), C = at(0.365, 0.17, 0.1);
    const front = (v) => { const k = Math.min(1, v), side = lerp(S.x + touch, L * Math.sin(rad(out)) * Math.cos(rad(up)), k), fwd = Math.sqrt(L * L * Math.cos(rad(up)) ** 2 - side * side); return V(S.x - side, S.y + L * Math.sin(rad(up)), S.z + fwd); };
    const F = front(1), turn = (v) => (v < 1 ? lerp(180, 180 - out, v) : v < 2 ? lerp(180 - out, 25, step(1, 2, v)) : lerp(25, 8, v - 2));
    return glide(b, log, {
      way: (v) => ({
        p: v <= 1 ? front(v) : v <= 2 ? bezier(F, F.clone().lerp(C, 0.3).add(V(0, 0.04, 0)), F.clone().lerp(C, 0.7).add(V(0, 0, 0.02)), C, v - 1) : bezier(C, at(0.41, 0.3, 0.085), at(0.33, 0.5, 0.05), T, v - 2),
        axis: palm(turn(v)), pole: V(-0.2, -1, 0).lerp(V(-0.4, -1, 0.1), step(0, 1, v)).lerp(V(-1, 0, 0.15), step(2, 3, v)), wrist: lerp(4, -11, step(1, 2, v)),
      }),
      girdle: pose, range: [0, 3], from: 2, begin: { wrist: V(0, -0.07, 0), twist: -60 }, levels: { ...FRONT, triceps: 0.5, pectoralis_major_clavicular: 0.6, pectoralis_major_sternocostal: 0.4 },
      gear: (f) => [...dumbbells(kg)(b, f), inclineGear(b, bench, { adjust: true })],
      road: route([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 0.9, to: 1 }, { id: 'up', dur: 1.2, to: 2 }, { id: 'up', dur: 1.3, to: 3 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.7, to: 2 }, { id: 'down', dur: 1.2, to: 1 }, { id: 'down', dur: 1.0, to: 0 }], 0),
    });
  },

  // «Пугало»: плечи параллельны полу, предплечья висят; поворот вокруг плеча и только потом жим
  'n190': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log)), { feet: FEET, hip: 0.872, lean: 0, spine: 0, neck: 0, load: [[0.22, V(0, 1.4, 0.1)]] }, log), { at } = from(b), ahead = rad(12);
    girdle(b, [0, 0]);
    b.aim('r', { u: V(-Math.cos(ahead), 0, Math.sin(ahead)), m: V(0, 1, 0), bend: 76, twist: -5 });
    b.mirror('r', ['arm']);
    // локоть стоит на месте, предплечье ходит вокруг плеча, как стрелка: a — его угол к горизонтали
    const E = b.joint('forearm_r').clone(), u = palm(12), fore = V(Math.sin(ahead), 0, Math.cos(ahead)), F = (h) => h.wrist.clone().sub(h.elbow).normalize();
    b.reach('r', (h) => [hang(h.elbow, E), along(h.dir, u, 40), along(F(h), V(0, 1, 0))], { wrist: -8, iters: 150 });
    const h0 = b.hand('r'), off = h0.hold.clone().sub(E), long = off.y, wide = off.dot(fore);
    const ring = (v) => { const a = rad(lerp(-80, 88, v)); return E.clone().addScaledVector(u, off.dot(u)).addScaledVector(fore, long * Math.cos(a) + wide * Math.sin(a)).add(V(0, long * Math.sin(a) - wide * Math.cos(a), 0)); }, end = ring(1);
    log(`локоть ${E.toArray().map((v) => (v * 100).toFixed(1)).join(' ')}, рукоять от локтя ${(long * 100).toFixed(1)}, ${(wide * 100).toFixed(1)} и вбок ${(off.dot(u) * 100).toFixed(1)} см`);
    girdle(b, [8, 3]);
    const T = take(b, 'r', { p: at(0.15, 0.55, 0.015), axis: palm(6), pole: V(-1, 0, 0.15), wrist: -10, bend: 8 }, log);
    return glide(b, log, {
      way: (v) => {
        const k = 1 - step(1, 1.5, v), axis = palm(lerp(12, 6, Math.max(0, v - 1))), p = v <= 1 ? ring(v) : bezier(end, end.clone().add(V(0.01, 0.1, -0.005)), at(0.3, 0.54, 0.035), T, v - 1);
        return { p, turn: (h) => [along(h.dir, axis, 40), hang(h.elbow, p.clone().sub(end).multiplyScalar(v <= 1 ? 0 : 0.85).add(E), 160 * k)], pole: V(-1, 0, 0.15), k: 160 * (1 - k), wrist: lerp(-6, -10, step(1, 2, v)) };
      },
      girdle: (v) => (v <= 1 ? [0, 0] : [lerp(0, 8, v - 1), lerp(0, 3, v - 1)]), range: [0, 2], from: 1, begin: { wrist: V(0, -0.08, 0), twist: -80 },
      levels: { deltoid_anterior: 0.9, deltoid_lateral: 1, triceps: 0.5, trapezius_upper: 0.5, trapezius_middle: 0.4, infraspinatus: 0.35, teres_minor: 0.35, supraspinatus: 0.35 }, gear: (f) => dumbbells(8)(b, f),
      road: route([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.9, to: 1 }, { id: 'up', dur: 1.3, to: 2 }, { id: 'top', dur: 0.45 }, { id: 'down', dur: 1.5, to: 1 }, { id: 'down', dur: 2.0, to: 0 }], 0),
    });
  },

  // Гантели идут от плеч вперёд и вверх, по четыре секунды в каждую сторону
  'n1601': (fig, log) => {
    const seat = 0.45, b = new Body(fig, held(fig, log));
    sit(b, { top: seat, z: 0, lean: -3, spine: [0, 0, 0, 0, 0], neck: [1, 1, 0], feet: { x: 0.15, z: 0.4, yaw: 12 }, seat: [-0.2, 0.12] }, log);
    const { S, at } = from(b), dir = V(0.02, Math.sin(rad(48)), Math.cos(rad(48))).normalize();
    return pressTo(b, log, {
      low: at(0.25, 0.03, 0.2), mid: [at(0.27, 0.14, 0.3), at(0.23, 0.32, 0.36)], top: S.clone().addScaledVector(dir, 0.56), pull: dir, bend: 10, move: [[2, -2], [10, 1]],
      axis: (v) => palm(lerp(30, 14, v)).add(V(0, lerp(0, -0.1, v), 0)).normalize(), wrist: [-10, -6], pole: (v) => V(-0.55, -1, 0).lerp(V(-1, -0.6, 0.1), v),
      gear: (f) => [...dumbbells(8)(b, f), { kind: 'bench', top: seat, width: 0.28, length: 1.1, thick: 0.08, from: -0.95, alone: true }],
      road: route([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 4.0, to: 0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 4.0, to: 1 }], 1),
    });
  },

  // Прямые руки идут полукругом от бёдер до положения над головой
  'n763': (fig, log) => {
    const b = new Body(fig, held(fig, log)), feet = { x: 0.13, z: 0, yaw: 10 }, up = (u) => rad(lerp(15, 172, u)), mid = b.arch(feet), k = (u) => Math.sin(up(u));
    const body = (u) => stand(b, { feet, hip: 0.872, lean: lerp(0, -1.5, k(u)), spine: 0, neck: [0, 0, k(u)], load: [[0.14, V(0, 1, mid + 0.6 * k(u))]] });
    body(0);
    const rhythm = shifted(tempo([{ id: 'up', dur: 1.8 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.3 }]), 1.0667);
    return raise(b, log, {
      body, begin: -70, rhythm,
      arm: (u) => {
        const a = up(u), hi = step(0.5, 1, u);
        return { d: V(-lerp(0.02, 0.05, hi), -Math.cos(a), Math.sin(a)), bend: 13, axis: V(-1, lerp(0, -0.12, step(0, 0.5, u)) * (1 - hi), lerp(-0.25, 0, step(0, 0.5, u))).normalize(), pole: V(-1, lerp(0, -0.35, step(0, 0.5, u)), lerp(-0.5, 0, step(0, 0.5, u))).lerp(V(-1, 0, 0.35), hi), wrist: 0 };
      },
      protraction: [4, 8], elevation: [-2, 3], gear: (frames) => dumbbells(8)(b, frames),
      levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, pectoralis_major_clavicular: 0.5, trapezius_upper: 0.35, trapezius_lower: 0.35, serratus_anterior: 0.35 },
    });
  },

  // Турецкий подъём с гантелью: на картинке — сидя с опорой на руку
  'n1054': (fig, log) => getup(fig, log, { hold: held(fig, log), first: 2.4, levels: UPRIGHT, gear: (b, f) => [...dumbbells(12, { only: 'r' })(b, f), FLOOR] }),
  // С гирей через выпад: на картинке — на одном колене
  'n389': (fig, log) => getup(fig, log, { hold: bellGrip(fig, log), first: 6.8, wrist: -3, levels: UPRIGHT, gear: (b) => [{ kind: 'kettlebell', kg: 16, hold: 'r', spin: restSpin(b, 16, log) }, FLOOR] }),
  // С гирей через присед: на картинке — глубокий присед с гирей над головой
  'n390': (fig, log) => getup(fig, log, { hold: bellGrip(fig, log), squat: true, first: 5.2, wrist: -3, levels: UPRIGHT, gear: (b) => [{ kind: 'kettlebell', kg: 16, hold: 'r', spin: restSpin(b, 16, log) }, FLOOR] }),
  // Бент-пресс: тело уходит вбок под гирю, рука выпрямляется, потом встать с гирей над головой
  'n86': (fig, log) => underWeight(fig, log, {
    hold: bellGrip(fig, log), feet: { r: { x: 0.2, z: 0, yaw: 0 }, l: { x: 0.18, z: 0, yaw: 40 } }, first: 3.1,
    levels: { ...ONE, obliques: 1, abs: 0.8, 'deltoid_lateral@r': 0.9, hamstrings: 0.5, gluteus_maximus: 0.5 },
  }),
  // Цирковая гантель: с пола на плечо двумя руками, подсед, толчок одной и тем же путём обратно
  'n162': (fig, log) => circus(fig, log, {
    feet: { x: 0.235, z: 0, yaw: 20 }, release: [1.8, 2.6], grab: [5.35, 6.12], first: 2.6,
    levels: { ...FRONT_ONE, quadriceps: 0.9, gluteus_maximus: 0.9, hamstrings: 0.5, 'triceps@r': 0.6, trapezius_upper: 0.5, erector_spinae: 0.5 },
    phases: [['touch', 0, 0.45], ['up', 0.45, 2.5], ['hold', 2.5, 3.25], ['top', 3.25, 4.65], ['down', 4.65, 7.85]].map(([id, from, to]) => ({ id, from, to })),
    keys: [
      { t: 0, name: 'у пола', stop: true, floor: 0.09, knee: 95, lean: 56, flex: 20, nod: -26, phi: 0, psi: 0, slide: 0.047, pr: 8, up: -4, prL: 8, upL: -4, ax: -1, ay: 0.1, az: -0.6, bx: -1, by: 0.1, bz: -0.6, wrist: -4 },
      { t: 0.45, name: 'у пола', stop: true, floor: 0.09, knee: 95, phi: 0 },
      { t: 1.05, name: 'у колен', hang: 0.1, knee: 58, lean: 44, flex: 14, nod: -16, phi: 8 },
      { t: 1.42, name: 'у бёдер', knee: 16, lean: 12, flex: 2, nod: -4, rx: 0.17, ry: -0.47, rz: 0.225, phi: 42, pr: 4, up: 4, prL: 4, upL: 4, ax: -1, ay: -0.3, az: -0.6, bx: -1, by: -0.3, bz: -0.6 },
      { t: 1.68, name: 'у живота', knee: 5, lean: -4, heel: 12, flex: 0, nod: 0, rx: 0.12, ry: -0.24, rz: 0.29, phi: 84, up: 8, ax: -0.7, ay: -1, az: -0.3, bx: -0.6, by: -1, bz: -0.2 },
      { t: 1.92, name: 'у груди', knee: 10, lean: -3, heel: 5, rx: -0.03, ry: -0.01, rz: 0.265, phi: 126, psi: -8, prL: 10, ax: -0.5, ay: -1, az: 0.1, bx: 0, by: -0.7, bz: 1 },
      { t: 2.06, name: 'через плечо', knee: 18, lean: -1, heel: 1, rx: -0.09, ry: 0.105, rz: 0.165, phi: 154, psi: -11, prL: 8, ax: -0.48, ay: -1, az: 0.2 },
      { t: 2.2, name: 'на плече', knee: 26, lean: 1, heel: 0, rx: -0.12, ry: 0.1, rz: 0.03, phi: 180, psi: -14, up: 4, upL: 0, ax: -0.45, ay: -1, az: 0.3, bx: 0, by: -0.7, bz: 1 },
      { t: 2.6, name: 'стоя с гантелью', stop: true, free: true, knee: 6, lean: 0, slide: 0.0, prL: 0 },
      { t: 2.85, name: 'перед подседом', stop: true, knee: 6 },
      { t: 3.25, name: 'подсед', knee: 34, lean: 0 },
      { t: 3.53, name: 'толчок', knee: 4, heel: 9, rx: -0.12, ry: 0.16, rz: 0.03, up: 5, side: 2, tilt: -1, ax: -0.7, ay: -0.8, az: 0.3 },
      { t: 4.0, name: 'наверху', stop: true, knee: 5, heel: 0, rx: -0.02, ry: 0.592, rz: 0.0, pr: 8, up: 10, side: 9, tilt: -4, hx: 0.02, psi: -24, ax: -1, ay: 0, az: 0.3 },
      { t: 4.65, name: 'наверху', stop: true },
      { t: 5.35, name: 'снова на плече', knee: 24, rx: -0.12, ry: 0.1, rz: 0.03, pr: 4, up: 4, side: 0, tilt: 0, hx: 0, psi: -14, ax: -0.45, ay: -1, az: 0.3 },
      { t: 5.75, name: 'взяться двумя', stop: true, knee: 8, slide: 0.047 },
      { t: 5.95, name: 'через плечо', knee: 9, lean: -1, rx: -0.09, ry: 0.105, rz: 0.165, phi: 154, psi: -11, prL: 6, ax: -0.48, ay: -1, az: 0.2 },
      { t: 6.15, name: 'у груди', knee: 10, lean: -2, rx: -0.03, ry: -0.01, rz: 0.265, phi: 126, psi: -8, prL: 10, ax: -0.5, ay: -1, az: 0.1, bx: 0, by: -0.7, bz: 1 },
      { t: 6.42, name: 'у живота', knee: 12, lean: 0, rx: 0.12, ry: -0.24, rz: 0.29, phi: 84, psi: 0, ax: -0.7, ay: -1, az: -0.3, bx: -0.6, by: -1, bz: -0.2 },
      { t: 6.72, name: 'у бёдер', knee: 24, lean: 16, flex: 2, nod: -4, rx: 0.17, ry: -0.47, rz: 0.225, phi: 42, ax: -1, ay: -0.3, az: -0.6, bx: -1, by: -0.3, bz: -0.6 },
      { t: 7.15, name: 'у колен', hang: 0.1, knee: 60, lean: 44, flex: 14, nod: -16, phi: 8, up: -4, upL: -4, pr: 8, prL: 8, ax: -1, ay: 0.1, az: -0.6, bx: -1, by: 0.1, bz: -0.6 },
      { t: 7.85, name: 'у пола', stop: true, floor: 0.09, knee: 95, lean: 56, flex: 20, nod: -26, phi: 0 },
    ],
  }),
};
