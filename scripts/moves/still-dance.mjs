// Неподвижные картинки: барре, степ, танцы, прыжки и броски. Общее — в lib/still-dance.mjs; правая сторона — x < 0, левая рука и нога описаны как правые и отражаются.
import { Body, FIST, LOOSE, SOFT, V, X, Y, Z, arm, arms, bent, cm, deg, dir, flip, hold, onBall, onTips, put, side, still } from './lib/still-dance.mjs';
import { planted } from './lib/hands.mjs';
import { lieDown, matGear } from './lib/supine.mjs';

// ---------- барре ----------
const BARRE = { kind: 'dancebarre', x: 0.54, z: 0.16, high: 1.05, low: 0.76, r: 0.019, half: 0.72 };
/** Левая кисть сверху на станке. */
const onBarre = (b, log, z = 0.26, more = {}) => hold(b, 'l', { p: V(BARRE.x, BARRE.high, z), axis: V(0, 0, -1), palm: V(0.35, -1, 0), pole: V(0.35, -1, -0.35), r: BARRE.r, slant: [4, 14, 24, -10, -20], twist: -70, firm: 57, ...more }, log);
/** Положения рук в балете: вторая позиция — в сторону, первая — перед собой, третья — над головой. */
const SECOND = { u: dir(80, 86), m: V(0.4, 0.12, 1), bend: 20, twist: 62, hand: -8, elevation: -3, fingers: SOFT };
const FRONT = { u: dir(52, 32), m: V(1, 0.1, 0.35), bend: 62, twist: 78, elevation: -3, protraction: 6, fingers: SOFT };
const HIGH = { u: dir(158, 62), m: V(1, 0.5, 0.25), bend: 46, twist: 50, hand: -6, elevation: 4, fingers: SOFT };
const barre = () => [BARRE];
/** Мышцы одной ноги: q — перед бедра, g — ягодицы, h — зад бедра, c — икра, a — внутренняя сторона, m — средняя ягодичная, f — сгибатели бедра. */
const legL = (s, { q = 0, g = 0, h = 0, c = 0, a = 0, m = 0, f = 0 }) => Object.fromEntries(Object.entries({ rectus_femoris: Math.max(q, f), vastus_lateralis: q, vastus_medialis: q, vastus_intermedius: q, gluteus_maximus: g, gluteus_medius: m, hamstring: h, gastrocnemius_medial: c, gastrocnemius_lateral: c, soleus: c * 0.8, adductor_longus: a, adductor_magnus: a, iliacus: f, psoas_major: f }).filter(([, v]) => v).map(([k, v]) => [`${k}@${s}`, v]));

const BOX = (x, z, top, w = 0.6, d = 0.5) => ({ kind: 'dancebox', at: [x, z], top, w, d });
const BALL = 0.125, medball = (c) => ({ kind: 'danceball', at: c.toArray(), r: BALL });
const JUMP = { quadriceps: 1, gluteal: 0.8, calves: 0.8, soleus: 0.6, hamstring: 0.4 };

export const moves = {
  // Арабеск: корпус чуть вперёд, прямая нога высоко сзади, свободная рука вперёд
  's100541': (fig, log) => {
    const b = new Body(fig), yaw = 30;
    put(b, { pitch: 36, spine: [-9, -8, -7, -5, -3], neck: -6, legs: { l: { x: 0.06, z: 0, yaw }, r: { to: dir(80, 176), bend: 3, pole: V(-1, -0.6, 0), point: 46 } }, on: 'l', knee: 3, over: [0.07, b.arch({ z: 0, yaw })] }, log);
    arm(b, 'r', { u: dir(98, 8), m: Y, bend: 8, twist: -70, hand: 0, fingers: SOFT });
    onBarre(b, log, 0.42);
    return still(b, log, { ...legL('r', { g: 1, h: 0.7 }), lower_back: 0.8, ...legL('l', { g: 0.4, m: 0.4 }) }, barre());
  },
  // Аттитюд: нога сзади согнута, колено выше стопы, рука над головой
  's100542': (fig, log) => {
    const b = new Body(fig), yaw = 35;
    put(b, { pitch: 26, spine: [-8, -7, -6, -4, -2], neck: -3, legs: { l: { x: 0.06, z: 0, yaw }, r: bent(dir(72, 152), V(0.85, -0.12, -0.75), { point: 44 }) }, on: 'l', knee: 3, over: [0.07, b.arch({ z: 0, yaw })] }, log);
    arm(b, 'r', HIGH);
    onBarre(b, log, 0.32);
    return still(b, log, { ...legL('r', { g: 1, h: 0.9, m: 0.5 }), lower_back: 0.4 }, barre());
  },
  // Тандю в сторону: прямая нога скользит по полу до вытянутого носка
  's100534': (fig, log) => {
    const b = new Body(fig), yaw = 48;
    put(b, { legs: { l: { x: 0.065, z: 0, yaw }, r: { to: dir(30, 84), bend: 2, pole: V(-0.7, 0.3, 0.8), point: 46, touch: 0 } }, on: 'l', knee: 2, over: [0.05, b.arch({ z: 0, yaw })] }, log);
    arm(b, 'r', SECOND);
    onBarre(b, log, 0.24);
    return still(b, log, { ...legL('r', { m: 1, g: 0.6, a: 0.7, c: 0.4 }), ...legL('l', { m: 0.5, a: 0.5 }) }, barre());
  },
  // Тандю вперёд
  's100533': (fig, log) => {
    const b = new Body(fig), yaw = 48;
    put(b, { legs: { l: { x: 0.065, z: 0, yaw }, r: { to: dir(32, -6), bend: 2, pole: V(-0.8, 0.3, 0.7), point: 46, touch: 0 } }, on: 'l', knee: 2, over: [0.05, b.arch({ z: 0, yaw })] }, log);
    arm(b, 'r', SECOND);
    onBarre(b, log, 0.24);
    return still(b, log, { ...legL('r', { q: 1, f: 0.8, c: 0.4 }), ...legL('l', { g: 0.6, m: 0.4 }) }, barre());
  },
  // Гранд батман: прямая нога взлетает вперёд
  's100539': (fig, log) => {
    const b = new Body(fig), yaw = 45;
    put(b, { pelvis: -10, spine: [2, 2, 2, 1, 0], neck: 0, legs: { l: { x: 0.065, z: 0, yaw }, r: { to: dir(100, 4), bend: 2, pole: V(-0.5, 1, 0.1), point: 46 } }, on: 'l', knee: 2, over: [0.05, b.arch({ z: 0, yaw }) + 0.02] }, log);
    arm(b, 'r', SECOND);
    onBarre(b, log, 0.24);
    return still(b, log, { ...legL('r', { q: 1, f: 1, h: 0.4 }), ...legL('l', { g: 0.5, q: 0.4 }), abs: 0.35 }, barre());
  },
  // Гранд-плие: глубокий присед, пятки вместе и подняты, колени над носками
  's100711': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.13, z: 0, yaw: 58, heel: 34 };
    put(b, { pitch: 1, neck: 0, legs: foot, knee: 118, over: [0, 0.075] }, log);
    arm(b, 'r', SECOND);
    onBarre(b, log, 0.24, { pole: V(0.6, -1, -0.1) });
    return still(b, log, { quadriceps: 1, gluteal: 0.9, abductors: 0.9, calves: 0.5, soleus: 0.4 }, barre());
  },
  // Пассе на полупальцах: носок рабочей ноги у колена опорной
  's100538': (fig, log) => {
    const b = new Body(fig), yaw = 38;
    const legs = { l: { x: 0.05, z: 0, yaw, heel: 44 }, r: { toe: () => b.joint('shin_l').add(V(-0.068, -0.005, 0.035)), pole: V(-1, 0.1, 0.45), point: 42 } };
    put(b, { legs, on: 'l', knee: 2, over: [0.05, 0.075] }, log);
    log(`носок ${b.joint('toes_r').toArray().map(cm).join(' ')}, колено опорной ${b.joint('shin_l').toArray().map(cm).join(' ')}`);
    arm(b, 'r', FRONT);
    onBarre(b, log, 0.2);
    return still(b, log, { ...legL('l', { c: 1, q: 0.8, g: 0.4 }), ...legL('r', { f: 0.7, q: 0.4, m: 0.6, a: 0.3 }) }, barre());
  },
  // Перегиб назад: стопы в первой позиции, руки раскрыты
  's100547': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.085, z: 0, yaw: 50 };
    put(b, { pitch: -3, spine: [-5, -8, -9, -9, -8], neck: -6, legs: foot, knee: 3, over: [0, b.arch({ z: 0, yaw: 50 })] }, log);
    arms(b, { u: dir(112, 88), m: V(0.4, 0.7, 0.8), bend: 24, twist: 60, elevation: 3, fingers: SOFT });
    return still(b, log, { lower_back: 1, abs: 0.8, obliques: 0.4, gluteal: 0.4 });
  },

  // ---------- танцы и степ ----------
  's100713': (fig, log) => {
    const b = new Body(fig);
    put(b, { pelvis: { side_bend: 15, rotation: 16 }, spine: { side_bend: [-5, -4, -3, -2, 0], rotation: -4 }, neck: { side_bend: 0, rotation: 2 }, legs: { r: { x: 0.03, z: 0.28, yaw: 16 }, l: { x: 0.1, z: -0.2, yaw: 24, heel: 40 } }, on: 'r', knee: 9, over: [-0.03, 0.2] }, log);
    arm(b, 'r', { u: dir(42, 110), m: V(0.3, 0.3, 1), bend: 86, twist: 0, fingers: SOFT });
    arm(b, 'l', { u: dir(50, 62), m: V(0.5, 0.35, 1), bend: 74, twist: 0, fingers: SOFT });
    return still(b, log, { quadriceps: 1, gluteal: 1, calves: 0.6, obliques: 0.5 });
  },
  's100553': (fig, log) => {
    const b = new Body(fig), top = 0.15;
    put(b, { pitch: 6, legs: { r: { x: 0.07, z: 0.0, y: top, yaw: 8 }, l: { to: dir(30, 14), bend: 5, pole: V(-0.2, 0, 1), point: 38, touch: 0 } }, on: 'r', knee: 56, over: [-0.06, 0.09] }, log);
    arm(b, 'r', { u: dir(48, 6), m: V(0.2, 1, 0.3), bend: 70, twist: 0, fingers: SOFT });
    arm(b, 'l', { u: dir(38, 165), m: V(0, 0.2, 1), bend: 50, twist: 0, fingers: SOFT });
    return still(b, log, { quadriceps: 1, gluteal: 0.9, calves: 0.6 }, [{ kind: 'dancestep', at: [0, -0.06], top, w: 1.0, d: 0.4 }]);
  },
  's100556': (fig, log) => {
    const b = new Body(fig), top = 0.15;
    put(b, { pitch: -2, pelvis: -6, spine: 1.5, legs: { r: { x: 0.06, z: 0, y: top, yaw: 8 }, l: { to: dir(86, -2), bend: 5, pole: V(-0.05, 1, 0), point: 34 } }, on: 'r', knee: 8, over: [-0.05, 0.05] }, log);
    arm(b, 'r', { u: dir(62, 6), m: V(0.25, 1, 0.2), bend: 72, twist: 0, fingers: FIST });
    arm(b, 'l', { u: dir(34, 165), m: V(0, 0, 1), bend: 82, twist: 0, fingers: FIST });
    return still(b, log, { ...legL('l', { q: 1, f: 0.9, h: 0.5 }), ...legL('r', { q: 0.7, g: 0.8, c: 0.5 }), abs: 0.35 }, [{ kind: 'dancestep', at: [0, 0], top, w: 1.0, d: 0.4 }]);
  },
  's100570': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.17, z: 0, yaw: 14 };
    put(b, { pelvis: { side_bend: 19, rotation: 10 }, spine: { side_bend: [-7, -6, -4, -2, 0], rotation: -2 }, legs: { r: foot, l: { ...foot, heel: 16 } }, on: 'r', knee: 9, over: [-0.1, b.arch(foot)] }, log);
    arms(b, { u: dir(56, 84), m: V(0.2, 0.35, 1), bend: 34, twist: -30, elevation: -2, fingers: SOFT });
    return still(b, log, { obliques: 1, abs: 0.7, gluteal: 1, abductors: 0.3 });
  },
  's100572': (fig, log) => {
    const b = new Body(fig), t = 30;
    put(b, { pitch: 4, pelvis: { rotation: 32 }, spine: { rotation: -10, flexion: 1 }, neck: { rotation: 6 }, legs: { r: { x: 0.07, z: 0.05, yaw: -t, heel: 30 }, l: { x: 0.1, z: -0.03, yaw: t, heel: 30 } }, on: 'r', knee: 52, over: [0.03, 0.09] }, log);
    arm(b, 'r', { u: dir(38, 120), m: V(-0.2, 0.3, 1), bend: 84, twist: 0, fingers: FIST });
    arm(b, 'l', { u: dir(40, 0), m: V(0.9, 0.35, 0.6), bend: 84, twist: 0, fingers: FIST });
    return still(b, log, { obliques: 1, abs: 0.8, gluteal: 0.8, quadriceps: 0.7, calves: 0.7 });
  },
  's100716': (fig, log) => {
    const b = new Body(fig);
    put(b, { pitch: -3, pelvis: -6, spine: 2, legs: { l: { x: 0.06, z: 0, yaw: 8 }, r: { to: dir(88, 0), bend: 3, pole: V(-0.05, 1, 0), point: 20 } }, on: 'l', knee: 16, over: [0.05, 0.05] }, log);
    arms(b, { u: dir(34, 48), m: V(0.45, 0.8, 0.8), bend: 104, twist: 0, fingers: FIST });
    return still(b, log, { ...legL('r', { q: 1, f: 0.9, h: 0.4 }), ...legL('l', { q: 0.8, g: 1, c: 0.4 }), abs: 0.35 });
  },

  // ---------- прыжки ----------
  's409': (fig, log) => {
    const b = new Body(fig);
    put(b, { pitch: 20, roll: -5, spine: 2, neck: -5, hips: V(-0.12, 1.08, -0.05), legs: { r: bent(dir(78, 14), V(-0.1, -0.9, -0.42), { point: 14 }), l: bent(dir(84, 14), V(0.02, -0.9, -0.42), { point: 14 }) } }, log);
    arms(b, { u: dir(52, 62), m: V(0.3, 0.6, 1), bend: 70, twist: 0, fingers: SOFT });
    return still(b, log, { ...JUMP, abductors: 1 }, [BOX(0.03, 0.08, 0.36, 0.56, 0.5)]);
  },
  's408': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.1, z: 0, yaw: 6 };
    put(b, { pitch: 36, pelvis: { side_bend: 4 }, spine: { flexion: 2, rotation: 4 }, neck: { flexion: -8, rotation: -5 }, legs: { r: foot, l: { to: V(0.6, -0.72, -0.5), bend: 44, pole: V(-0.1, -0.5, 1), point: 26 } }, on: 'r', knee: 68, over: [-0.09, b.arch(foot)] }, log);
    arm(b, 'r', { u: dir(62, 150), m: V(0, -0.3, 1), bend: 46, twist: 0, fingers: SOFT });
    arm(b, 'l', { u: dir(40, 0), m: V(1, -0.1, 0.5), bend: 44, twist: 0, fingers: SOFT });
    return still(b, log, { ...legL('r', { q: 1, g: 1, a: 1, m: 0.8, c: 0.7, h: 0.4 }), 'adductor_longus@l': 0.6, 'adductor_magnus@l': 0.6 });
  },
  's679': (fig, log) => {
    const b = new Body(fig), top = 0.32;
    put(b, { pitch: 26, spine: 1, neck: -6, legs: { r: { x: 0.27, z: 0.02, y: top, yaw: 8 }, l: { x: 0.17, z: 0, yaw: 10, heel: 18 } }, on: 'l', knee: 40, over: [0.03, 0.07] }, log);
    arm(b, 'r', { u: dir(58, 160), m: V(0, 0, 1), bend: 40, twist: 0, fingers: SOFT });
    arm(b, 'l', { u: dir(54, 160), m: V(0, 0, 1), bend: 40, twist: 0, fingers: SOFT });
    return still(b, log, JUMP, [BOX(-0.36, 0.06, top, 0.5, 0.5)]);
  },
  's737': (fig, log) => {
    const b = new Body(fig);
    put(b, { pitch: 5, spine: 0, neck: -2, hips: V(0, 1.0, 0), legs: { r: bent(dir(74, 4), dir(12, 180), { point: 24 }), l: bent(dir(24, 178), dir(70, 180), { point: 40 }) } }, log);
    arm(b, 'l', { u: dir(62, 4), m: V(0.2, 1, 0.2), bend: 78, twist: 0, fingers: FIST });
    arm(b, 'r', { u: dir(58, 160), m: V(-0.2, 0, 1), bend: 64, twist: 0, fingers: FIST });
    return still(b, log, JUMP);
  },
  's99': (fig, log) => {
    const b = new Body(fig);
    put(b, { pitch: 28, spine: 2, neck: -7, hips: V(0, 1.16, 0.16), legs: bent(dir(88, 8), dir(14, 172), { point: 10 }) }, log);
    arms(b, { u: dir(86, 12), m: V(0.2, 1, 0), bend: 30, twist: 0, fingers: SOFT });
    return still(b, log, { ...JUMP, hamstring: 0.8 }, [BOX(0, 0.62, 0.52, 0.62, 0.6)]);
  },
  's144': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.03, z: 0, yaw: 6, heel: 24 };
    put(b, { pelvis: { rotation: 16, flexion: -3 }, spine: { rotation: -4 }, neck: { rotation: 1 }, legs: { l: foot, r: bent(V(0.42, 0.02, 0.9), V(0.12, -0.97, -0.2), { point: 14 }) }, on: 'l', knee: 10, over: [0.03, 0.07] }, log);
    arms(b, { u: dir(84, 74), m: V(0.4, 0.15, 1), bend: 34, twist: -50, elevation: 0, fingers: SOFT });
    return still(b, log, { ...legL('r', { a: 1, f: 0.9, q: 0.7 }), ...legL('l', { c: 0.9, a: 0.8, m: 0.8, g: 0.5 }), obliques: 0.4 });
  },
  's793': (fig, log) => {
    const b = new Body(fig);
    put(b, { pitch: 0, spine: -1, neck: -2, hips: V(0, 1.02, 0), legs: { to: dir(33, 86), bend: 4, pole: V(-0.45, 0, 1), point: 26 } }, log);
    arms(b, { u: dir(134, 84), m: V(0.3, 0.5, 0.8), bend: 10, twist: 50, elevation: 8, fingers: { ...LOOSE } });
    return still(b, log, { ...JUMP, front_deltoids: 0.6, gluteus_medius: 0.8 });
  },
  's331': (fig, log) => {
    const b = new Body(fig);
    put(b, { pitch: 26, spine: 2, neck: -7, hips: V(0, 1.12, -0.12), legs: bent(dir(92, 8), dir(28, 180), { point: 16 }) }, log);
    arms(b, { u: dir(62, 24), m: V(0.2, 1, 0.3), bend: 62, twist: 0, fingers: SOFT });
    return still(b, log, { ...JUMP, hamstring: 0.8, abs: 0.35 }, [{ kind: 'dancehurdles', z: [-0.95, 0, 0.95], top: 0.46, half: 0.32 }]);
  },
  's290': (fig, log) => {
    const b = new Body(fig);
    put(b, { pitch: 14, spine: 0, neck: -4, hips: V(0, 1.15, -0.06), legs: bent(dir(46, 6), dir(40, 180), { point: 30 }) }, log);
    arms(b, { u: dir(96, 18), m: V(0.2, 1, 0), bend: 34, twist: 0, elevation: 3, fingers: SOFT });
    return still(b, log, JUMP, [{ kind: 'dancecones', z: [-0.85, 0, 0.85], top: 0.3 }]);
  },
  's207': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.12, z: 0, yaw: 8, heel: 6 };
    put(b, { pitch: 40, spine: 1, neck: -9, legs: foot, knee: 84, over: [0, 0.075] }, log);
    arms(b, { u: dir(56, 170), m: V(0, 0, 1), bend: 24, twist: 0, fingers: SOFT });
    return still(b, log, JUMP, [BOX(0, -0.72, 0.36, 0.6, 0.46), BOX(0, 0.86, 0.58, 0.6, 0.5)]);
  },

  // ---------- броски, кувалда, старт ----------
  's811': (fig, log) => {
    const b = new Body(fig), T = 0.012;
    const legs = () => ['r', 'l'].map((s) => b.step(s, { x: 0.13, z: 0.42, yaw: 6, y: T, pole: V(s === 'r' ? -0.08 : 0.08, 1, 0.5) }));
    arms(b, { u: V(-0.05, 0.1, -1), m: Y, bend: 10, twist: 0 });
    lieDown(b, T, legs, {}, log);
    const C = b.joint('upper_arm_r').setX(0).add(V(0, 0, -0.645)).setY(T + BALL + 0.001);
    onBall(b, C, BALL, { n: V(1, 0.1, -0.12), f: V(0, 0.2, -1), pole: V(-0.6, 0.5, 0.2) }, log);
    return still(b, log, { abs: 1, lats: 0.7, triceps: 0.5, chest: 0.4 }, [medball(C), matGear(-0.2, { length: 1.95 })]);
  },
  's792': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.15, z: 0, yaw: 10 };
    put(b, { pitch: -4, spine: [-2, -4, -5, -5, -4], neck: 3, legs: foot, knee: 26, over: [0, b.arch(foot)] }, log);
    const C = b.joint('head').add(V(0, 0.07, -0.27));
    onBall(b, C, BALL, { n: V(1, 0.15, 0.15), f: V(0, -0.2, -1), pole: V(-0.45, 0.6, 1), twist: -20 }, log);
    return still(b, log, { front_deltoids: 1, back_deltoids: 0.6, lats: 0.7, triceps: 0.8, abs: 0.7 }, [medball(C)]);
  },
  's32': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.16, z: 0, yaw: 10, heel: 26 };
    put(b, { pitch: -6, spine: [-2, -3, -4, -4, -3], neck: -6, legs: foot, knee: 5, over: [0, 0.07] }, log);
    const C = b.joint('upper_arm_r').setX(0).add(V(0, 0.61, -0.2));
    onBall(b, C, BALL, { n: V(1, 0.1, -0.1), f: V(0, 1, -0.5), pole: V(-1, 0.2, 0.4) }, log);
    return still(b, log, { front_deltoids: 1, back_deltoids: 0.6, gluteal: 0.9, lower_back: 0.7, calves: 0.6, quadriceps: 0.5 }, [medball(C)]);
  },
  's466': (fig, log) => {
    const b = new Body(fig);
    put(b, { pitch: 8, neck: -2, legs: { r: { x: 0.11, z: -0.2, yaw: 14, heel: 24 }, l: { x: 0.11, z: 0.22, yaw: 6 } }, on: 'l', knee: 28, over: [0.02, 0.12] }, log);
    const C = b.joint('upper_arm_r').setX(0).add(V(0, -0.06, 0.44));
    onBall(b, C, BALL, { n: V(1, 0, 0.3), f: V(0, 0.5, 1), pole: V(-1, -0.45, -0.1) }, log);
    return still(b, log, { chest: 1, triceps: 0.8, front_deltoids: 0.7 }, [medball(C)]);
  },
  's702': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.16, yaw: 12 };
    put(b, { pitch: 0, spine: [-1, -2, -2, -2, -1], neck: 2, legs: { l: { ...foot, z: 0.14 }, r: { ...foot, z: -0.16, yaw: 20, heel: 14 } }, on: 'l', knee: 16, over: [0, 0.05] }, log);
    const S = b.joint('upper_arm_r').setX(0), d = V(-0.12, 0.62, -0.78).normalize(), E = S.clone().add(V(0.05, 0.3, 0.3)), to = E.clone().addScaledVector(d, 0.86);
    for (const [s, k] of [['l', 0.07], ['r', 0.3]]) hold(b, s, { p: E.clone().addScaledVector(d, k), axis: d.clone().negate(), pole: side(s, V(-0.8, -0.1, 0.8)), r: 0.0165, slant: 8, twist: 0 }, log);
    return still(b, log, { abs: 1, obliques: 0.8, lats: 0.8, front_deltoids: 0.6, forearm: 0.6, gluteal: 0.4 }, [{ kind: 'dancesledge', from: E.toArray(), to: to.toArray(), face: [0, 0.7, 0.6], r: 0.0165 }, { kind: 'dancetire', at: [0, 0.98], r: 0.44, h: 0.24 }]);
  },
  's427': (fig, log) => {
    const b = new Body(fig), top = 0.012;
    put(b, { pitch: 96, spine: [1, 1, 1, 1, 0], neck: [2, 0, -6], hips: V(0, 0.705, -0.69), legs: { l: { x: 0.08, z: -0.53, y: top, yaw: 3, heel: 20 }, r: { x: 0.09, z: -0.87, y: top, yaw: 3, heel: 42 } } }, log);
    arm(b, 'l', { u: V(-0.2, 0.2, -1), m: V(0, -1, 0.2), bend: 18, twist: 0, fingers: FIST });
    const H = onTips(fig, { tilt: 32 }, log), p = V(-0.17, top + H.lift + 0.001, -0.035 - H.ahead);
    b.fingers.r = H.fingers;
    b.aimAt('r', p, V(-0.5, 0, -1), -90);
    const e = planted(b, 'r', { p, q: H.turn(-6), pole: V(-0.5, 0, -1), wrist: -40, k: 40 });
    log(`кисть: ошибка ${e.error.toFixed(2)}, довёрнуто ${e.tilt.toFixed(1)}°, мимо ${(b.joint('hand_r').distanceTo(p) * 1000).toFixed(1)} мм, ${b.text()}, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
    return still(b, log, { ...legL('l', { h: 1, g: 1, q: 0.8, c: 0.7 }), ...legL('r', { h: 0.6, g: 0.6, q: 0.7, c: 0.8 }) }, [{ kind: 'dancetrack', from: -1.25, to: 0.55, half: 0.42, line: 0, top }]);
  },
};
