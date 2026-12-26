// Неподвижные картинки: бег, прыжки и метания.
import * as THREE from 'three';
import { V, rad, round } from './lib/kit.mjs';
import { Body, SIDES, Y, along, at as pt, cm, elbowTo } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { openHand, planted } from './lib/hands.mjs';
import { strap } from './lib/bands-ring.mjs';
import { shot, take } from './lib/still-press.mjs';
import { BELT, FAST, FIST, ROAD, SOFT, chest, nearest, onRoad, posture, swing, under, waist } from './lib/still-athletics.mjs';

const T = ROAD.top, KNEES = { quadriceps: 1, iliacus: 0.9, psoas_major: 0.9, hamstring: 0.8, calves: 0.8, soleus: 0.7, gluteal: 0.6, tibialis_anterior: 0.4 };
const JUMP = { quadriceps: 1, gluteal: 1, calves: 1, soleus: 0.9, hamstring: 0.7 };

export const moves = {
  // Б-скип: на опоре подскок, другая голень уходит вперёд
  's100856': (fig, log) => onRoad(fig, {
    pitch: 2, legs: { l: { x: 0.05, z: -0.02, y: T, heel: 34 }, r: { t: 78, knee: 28, foot: 4 } }, hips: [0, 0.9, 0.03], bend: ['l', 10],
    arms: { l: swing(38, 88), r: swing(-46, 92) }, pelvis: { rotation: 4 }, spine: { rotation: -2 }, neck: { flexion: 0 },
  }, log, KNEES),
  's100807': (fig, log) => onRoad(fig, {
    pitch: 5, legs: { r: { t: 37, knee: 4, foot: 6 }, l: { x: 0.05, z: -0.33, y: T, heel: 50 } }, hips: [0, 0.9, 0.04], bend: ['l', 7],
    arms: { l: swing(30), r: swing(-44) }, pelvis: { rotation: 5 }, spine: { rotation: -2.5 }, neck: { flexion: -1 },
  }, log, { ...FAST, hamstring: 1, quadriceps: 0.6 }),
  's100809': (fig, log) => onRoad(fig, {
    pitch: 3, legs: { r: { t: 70, knee: 38, foot: 8 }, l: { t: -26, knee: 30, foot: -36 } }, hips: [0, 0.95, 0], low: T + 0.07,
    arms: { l: swing(42, 86), r: swing(-46) }, pelvis: { rotation: 6 }, spine: { rotation: -3 },
  }, log, { ...FAST, hamstring: 1 }),
  // спиной вперёд: нога тянется назад, взгляд через правое плечо
  's100811': (fig, log) => onRoad(fig, {
    pitch: 9, legs: { l: { x: 0.06, z: 0.24, y: T, heel: 22 }, r: { t: -30, knee: 42, foot: -30 } }, hips: [0, 0.85, -0.06], bend: ['l', 30],
    arms: { r: swing(26, 90), l: swing(-40, 92) }, spine: { flexion: 1, rotation: -6 }, neck: { flexion: -3, rotation: -22 },
  }, log, FAST),
  's100806': (fig, log) => onRoad(fig, {
    pitch: 6, legs: { r: { t: 72, knee: 84, foot: 2 }, l: { t: -36, knee: 22, foot: -42 } }, hips: [0, 1, 0], low: T + 0.2,
    arms: { l: swing(62, 80), r: swing(-52, 78) }, pelvis: { rotation: 7 }, spine: { rotation: -4 }, neck: { flexion: -2 },
  }, log, JUMP),
  // на одной ноге: правая толкнулась и летит, левая подобрана
  's100834': (fig, log) => onRoad(fig, {
    pitch: 8, legs: { r: { t: -12, knee: 12, foot: -38 }, l: { t: 38, knee: 98, foot: -8 } }, hips: [0, 1, 0], low: T + 0.09,
    arms: { r: swing(40, 78), l: swing(26, 84) }, spine: { flexion: 1 }, neck: { flexion: -2 },
  }, log, { ...JUMP, 'calves@l': 0.3, 'soleus@l': 0.3 }),
  's100808': (fig, log) => onRoad(fig, {
    pitch: 2, legs: { r: { x: 0.05, z: 0.03, y: T, heel: 36 }, l: { t: 26, knee: 50, foot: -16 } }, hips: [0, 0.9, 0.01], bend: ['r', 12],
    arms: { l: swing(-36, 92), r: swing(18, 92) },
  }, log, { ...FAST, quadriceps: 0.6, hamstring: 0.4, gluteal: 0.4 }),
  // спортивная ходьба: обе ноги на опоре, передняя прямая
  's100853': (fig, log) => onRoad(fig, {
    pitch: 3, pelvis: { rotation: 10, side_bend: 0 }, spine: { rotation: -5 }, legs: { r: { x: 0.03, z: 0.37, y: T, heel: -26, yaw: 2 }, l: { x: 0.03, z: -0.44, y: T, heel: 48, yaw: 4 } }, hips: [0, 0.86, 0.03], bend: ['r', 2],
    arms: { l: swing(30, 88), r: swing(-50, 88) },
  }, log, { ...FAST, tibialis_anterior: 0.8 }),
  // боком через барьер
  's100837': (fig, log) => {
    const b = posture(fig, { pitch: 14, roll: -5, legs: { r: { t: 54, knee: 88, foot: -16, out: 2 }, l: { t: 54, knee: 88, foot: -16, out: 2 } }, hips: [0.02, 1, -0.05], low: 0.36, spine: { flexion: 3 }, neck: { flexion: -5 },
      arms: { r: swing(24, 84, { abduction: 30 }), l: swing(24, 84, { abduction: 34 }) } }, log);
    return shot(b, log, { levels: { ...JUMP, abductors: 0.7, gluteus_medius: 0.9 }, gear: () => [{ kind: 'athhurdle', at: [0.02, 0], height: 0.27, long: 0.8 }] });
  },
  // толчок от доски
  's100840': (fig, log) => {
    const b = posture(fig, { pitch: -2, legs: { l: { x: 0.03, z: -0.2, y: 0.016, heel: 46 }, r: { t: 84, knee: 92, foot: 4 } }, hips: [0, 0.9, 0.06], bend: ['l', 5], pelvis: { rotation: 5 }, spine: { flexion: -1, rotation: -3 }, neck: { flexion: -3 },
      arms: { l: swing(72, 78), r: swing(-34, 84, { abduction: 22 }) } }, log);
    return shot(b, log, { levels: JUMP, gear: () => [{ kind: 'athlongjump', board: -0.12, top: 0.014, width: 0.9, from: -0.95, pit: 0.85 }] });
  },
  // перелёт спиной через планку
  's100839': (fig, log) => {
    const bar = 1.16, b = posture(fig, { pitch: -92, pelvis: { flexion: -8 }, spine: { flexion: [-9, -9, -8, -7, -5] }, neck: { flexion: -7 }, hand: SOFT, legs: { r: { t: 0, knee: 0 }, l: { t: 0, knee: 0 } }, hips: [0, bar + 0.13, 0.05],
      arms: { r: { flexion: -14, abduction: 58, elbow: 22, supination: -80 }, l: { flexion: -14, abduction: 58, elbow: 22, supination: -80 } } }, log);
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: -14, abduction: 9, rotation: 6 }, shin: { flexion: 82 }, foot: { dorsiflexion: -26 }, toes: {} };
    const P = b.surface(b.patch('all', /^(?!hand|index|middle|ring|little|thumb)/)); let low = Infinity;
    for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2]) < 0.02) low = Math.min(low, P[i + 1]);
    b.shift.y += bar + 0.0145 + 0.03 - low;
    log(`над планкой ${cm(low - bar)} → 4.5 см`);
    return shot(b, log, { levels: { gluteal: 1, erector_spinae: 1, hamstring: 0.8, quadriceps: 0.8, calves: 0.6 }, gear: () => [{ kind: 'athhighjump', height: bar, z: 0, half: 0.95, mat: [2, 0.5, 1.3], gap: 0.12 }] });
  },
  // вверх по ступеням через одну
  's100833': (fig, log) => {
    const rise = 0.17, run = 0.32, from = -0.32; // первая ступень
    const b = posture(fig, { pitch: 13, legs: { r: { x: 0.07, z: from + run * 2 + 0.1, y: rise * 3, heel: 8 }, l: { x: 0.07, z: from + 0.1, y: rise, heel: 46 } }, hips: [0, 1, 0.12], bend: ['l', 12], pelvis: { rotation: 6 }, spine: { flexion: 1, rotation: -3 }, neck: { flexion: -4 },
      arms: { l: swing(40), r: swing(-40) } }, log);
    return shot(b, log, { levels: { ...JUMP, hamstring: 0.8 }, gear: () => [{ kind: 'athstairs', from, rise, run, count: 4, width: 1.2, rail: 0.54 }] });
  },
  // санки на поясе
  's100850': (fig, log) => {
    const b = posture(fig, { pitch: 24, legs: { l: { x: 0.05, z: -0.42, y: 0, heel: 52 }, r: { t: 62, knee: 92, foot: 6 } }, hips: [0, 0.85, 0], bend: ['l', 12], pelvis: { rotation: 5 }, spine: { rotation: -3 }, neck: { flexion: -5 },
      arms: { l: swing(52), r: swing(-46) }, clear: 0.02 }, log), belt = waist(b, 0.965), n = belt[0].length;
    const at = (i) => belt[0][i].map((v, k) => round((v + belt[1][i][k]) / 2)), back = [Math.round(n * 0.44), Math.round(n * 0.56)].map(at);
    for (const h of back) h[2] = round(h[2] - 0.016);
    return shot(b, log, { levels: { ...JUMP, hamstring: 0.9 }, gear: () => [{ kind: 'athsled', belt, hooks: back, z: -1.4, plates: 2 }] });
  },
  // «внимание»: таз выше плеч, стопы в колодках
  's100814': (fig, log) => {
    const H = openHand(fig, { spread: 7, curl: [16, 14, 8], thumb: { thumb_01: { flexion: 14, abduction: 46, rotation: 0 }, thumb_02: { flexion: 6 }, thumb_03: { flexion: 4 } } }, log), b = new Body(fig);
    const feet = { l: { x: 0.09, z: -0.7, heel: 52, yaw: 2 }, r: { x: 0.09, z: -0.98, heel: 58, yaw: 2 } }, top = 0;
    posture(fig, { pitch: 98, spine: { flexion: 2.5 }, neck: { flexion: -2 }, legs: feet, hips: [0, 0.76, -0.46], hand: H.fingers }, log, b);
    // кисть «домиком»: запястье выше пальцев, пальцы наружу, большой — внутрь
    const q = H.turn(V(-0.6, 0.72, 0.34), V(-0.8, 0, 0.45)), tips = b.patch('tips', /^(index|middle|ring|little|thumb)_0\d_r/), p = V(-0.2, 0.15, 0.0);
    let r;
    b.aimAt('r', p.clone(), V(-0.5, 0, -1), -60);
    for (let i = 0; i < 5; i++) { r = planted(b, 'r', { p, q, pole: V(-0.5, 0, -1), wrist: -30 }, { iters: 120 }); p.y = b.hand('r').wrist.y - b.gap(tips, Y, 0) + top - 0.002; }
    b.mirror('r', ['arm']);
    log(`запястье ${p.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, довёрнуто ${r.tilt.toFixed(0)}°, ${b.text()}, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
    // подушка колодки касается подошвы
    const pads = SIDES.map((s) => { const f = feet[s], a = rad(f.heel), n = V(0, Math.cos(a), Math.sin(a)), part = b.patch('sole2' + s, new RegExp(`^foot_${s}$`)), d = b.gap(part, n, 0), x = b.joint('toes_' + s).x, y = 0.045, z = (d - y * n.y) / n.z; return { at: [round(x), round(y), round(z)], tilt: f.heel }; });
    log(JSON.stringify(pads));
    return shot(b, log, { levels: { quadriceps: 1, gluteal: 1, hamstring: 0.8, calves: 0.8, soleus: 0.7, front_deltoids: 0.4, triceps: 0.35 }, gear: () => [{ kind: 'athblocks', rail: [-1.2, -0.42], pads, line: 0.1, top: 0 }] });
  },
  // ядро у шеи, вес на правой ноге
  's100841': (fig, log) => {
    const R = 0.058, b = new Body(fig, { ...gripFor(fig, R, 0, log) }), hold = b.fingers.r;
    posture(fig, { pitch: 14, roll: -12, yaw: -14, spine: { flexion: 2, rotation: -7 }, neck: { flexion: -1, rotation: 6, side_bend: -2 }, legs: { r: { x: 0.36, z: -0.06, yaw: 14 }, l: { x: 0.34, z: 0.05, yaw: 32 } }, hips: [-0.13, 0.8, -0.06], bend: ['r', 62], hand: { r: hold, l: SOFT },
      arms: { l: { flexion: 76, abduction: 46, elbow: 30, supination: -100, elevation: 4 } } }, log, b);
    const q = chest(b), on = (x, y, z) => V(x, y, z).applyQuaternion(q), mid = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), neck = b.patch('neck', /^(head|neck|spine|clavicle|scapula)/);
    // ядро прижимается к шее под челюстью
    let d = 0.3, c;
    const at = (k) => mid.clone().add(on(-k, 0.07, 0.1));
    while (nearest(b, neck, at(d)) > R - 0.002 && d > 0.05) d -= 0.001;
    c = at(d);
    log(`ядро в ${cm(d)} см от середины`);
    // ладонь под ядром и сбоку от него, большой палец у ключицы, пальцы сзади; локоть поднят в сторону
    const face = on(0.75, 0.6, -0.25).normalize(), axis = on(-0.34, 0.65, 0.53), pole = on(-1, -0.15, 0.6);
    axis.addScaledVector(face, -axis.dot(face)).normalize();
    let best = null;
    for (const twist of [-90, -30, 30]) {
      b.aimAt('r', c.clone().add(on(-0.09, -0.09, 0.06)), pole, twist);
      let e;
      for (let i = 0; i < 4; i++) e = b.reach('r', (h) => [pt(h.hold, c), along(h.palm, face, 30), along(h.dir, axis, 30), elbowTo(h, pole, 40)], { wrist: -45, stiff: 0.5, iters: 150, lim: { hand: [-80, 30] } }).error;
      if (!best || e < best.e) best = { e, arm: { ...b.arm.r } };
    }
    b.arm.r = best.arm;
    const p = c, h = b.hand('r');
    log(`ошибка ${best.e.toFixed(1)}, промах ${(h.hold.distanceTo(c) * 1000).toFixed(1)} мм, ладонь к цели ${h.palm.dot(face).toFixed(2)}, ось ${h.dir.dot(axis).toFixed(2)}, запястье ${h.wrist.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ${b.text()}`);
    return shot(b, log, { at: { r: p }, levels: { front_deltoids: 1, triceps: 1, quadriceps: 0.9, gluteal: 0.8, obliques: 0.8, chest: 0.5, calves: 0.4 }, gear: () => [{ kind: 'athshot', at: c.toArray().map((v) => round(v)), r: R }] });
  },
  // мяч из-за головы
  's100846': (fig, log) => {
    const R = 0.034, b = new Body(fig, { ...gripFor(fig, R, 0, log) }), hold = b.fingers.r;
    posture(fig, { ...THROW, hand: { r: hold, l: SOFT } }, log, b);
    const p = overhead(b, log, [-0.2, 0.29, -0.16]);
    return shot(b, log, { at: { r: p }, tracks: BELT, levels: THROWN, gear: () => [ROAD, { kind: 'athshot', at: p.toArray().map((v) => round(v)), r: R, soft: true }] });
  },
  // резина над плечом тянет назад
  's100843': (fig, log) => {
    const r = 0.0125, b = new Body(fig, { ...gripFor(fig, r, 6, log), slant: 6 }), hold = b.fingers.r;
    posture(fig, { ...THROW, hand: { r: hold, l: SOFT }, pitch: -5 }, log, b);
    const p = overhead(b, log, [-0.2, 0.28, -0.16]), post = { kind: 'post', x: round(p.x), z: -1.35, r: 0.03, height: 1.75 }, band = strap('band', [{ fist: 'r' }, { at: [post.x, 1.5, post.z], r: post.r }], { width: 0.034, tight: 1.4 });
    return shot(b, log, { at: { r: p }, levels: THROWN, grips: 'r', gear: (_, tracks) => [post, band.gear(tracks, log)] });
  },
  // рука с резиной отведена назад, таз уже разворачивается
  's100844': (fig, log) => {
    const r = 0.0125, b = new Body(fig, { ...gripFor(fig, r, 6, log), slant: 6 }), hold = b.fingers.r;
    posture(fig, { pitch: 4, roll: -4, yaw: 0, pelvis: { rotation: -6 }, spine: { flexion: 2, rotation: -9 }, neck: { rotation: 10 }, legs: { r: { x: 0.36, z: -0.1, yaw: 12, heel: 20 }, l: { x: 0.36, z: 0.14, yaw: 30 } }, hips: [-0.06, 0.78, 0], bend: ['r', 62], hand: { r: hold, l: SOFT },
      arms: { l: { flexion: 76, abduction: 18, elbow: 62, supination: -80 } } }, log, b);
    const sh = b.joint('upper_arm_r'), way = V(-0.72, 0, -0.69), hand = sh.clone().addScaledVector(way, 0.56).add(V(0, -0.05, 0)), post = { kind: 'post', x: round(hand.x + way.x * 0.7), z: round(hand.z + way.z * 0.7), r: 0.03, height: 1.45 };
    const p = take(b, 'r', { p: hand, axis: V(0.69, 0, -0.72), pole: V(0, -1, -0.3), wrist: 0, k: 40 }, log), band = strap('band', [{ fist: 'r' }, { at: [post.x, round(p.y), post.z], r: post.r }], { width: 0.034, tight: 1.3 });
    return shot(b, log, { at: { r: p }, levels: { chest: 0.8, front_deltoids: 1, obliques: 1, gluteal: 0.9, quadriceps: 0.7, calves: 0.4 }, grips: 'r', gear: (_, tracks) => [post, band.gear(tracks, log)] });
  },
};

/** Бросковый шаг: левая нога впереди упирается, правая сзади на носке, грудь вперёд, левая рука показывает цель. */
const THROW = {
  pitch: -8, spine: { flexion: -2, rotation: -5 }, pelvis: { rotation: -8 }, neck: { flexion: 2, rotation: 9 }, legs: { l: { x: 0.08, z: 0.4, y: T, yaw: 4, heel: -8 }, r: { x: 0.1, z: -0.36, y: T, yaw: 24, heel: 36 } }, hips: [0, 0.82, -0.02], bend: ['l', 9],
  arms: { l: { flexion: 84, abduction: 14, elbow: 20, supination: -110 } },
};
const THROWN = { front_deltoids: 1, chest: 0.8, lats: 0.6, triceps: 0.7, obliques: 0.8, abs: 0.6, gluteal: 0.6, quadriceps: 0.6, calves: 0.4 };
/** Кисть за головой и выше плеча: локоть на высоте плеча и впереди кисти. */
function overhead(b, log, to) {
  const q = chest(b), on = (x, y, z) => V(x, y, z).applyQuaternion(q), sh = b.joint('upper_arm_r');
  Object.assign(b.arm.r, { elevation: 8, protraction: -4 });
  return take(b, 'r', { p: sh.add(on(...to)), axis: on(-1, 0.25, 0).normalize(), pole: on(-1, -0.1, 0.8), wrist: -12 }, log);
}
