// Игры и кардио, одна поза на упражнение. Помощники — lib/still-games.mjs, поза целиком — pose из lib/still-martial.mjs, снаряды — gear/stills/games.ts.
import { SHORT, bag, bagFor, cm, done, fighter, gloveSkin, inBag, skin, taut, xyz } from './lib/still-martial.mjs';
import { gripFor } from './lib/grip.mjs';
import { KNURL } from './lib/elbow.mjs';
import { A, Body, R, SIDES, V, Y, Z, ballAt, best, flip, flipQ, grab, inBall, loose, onBall, open, planted, pose, round, turnPalm, wide } from './lib/still-games.mjs';

const RUNNER = { quadriceps: 1, calves: 0.9, gluteal: 0.8, hamstring: 0.7, iliacus: 0.4, psoas_major: 0.4, tibialis_anterior: 0.35 };
const player = (fig) => fighter(fig, 'open');
const ball = (c, look, turn) => ({ kind: 'gameball', at: A(c), r: R[look], look, ...(turn ? { turn } : {}) });
/** Точка на рукояти в мире. */
const J = (b, n) => b.joint(n);

/** Ракетка в руках: рукоять 16 мм, горло в neck м от середины правого кулака. */
const RACKET = { kind: 'racket', r: 0.0158, tail: 0.075, neck: 0.1 };
function tennis(fig, log, spec, { hold, axis, face, hard, pole, left, anchor, height, via = [], levels }) {
  const g = gripFor(fig, RACKET.r, 14), b = new Body(fig, { ...g, slant: 14 }), neck = left ? 0.19 : RACKET.neck;
  if (!left) loose(b, 'l');
  pose(b, spec, log);
  const p = V(...hold).add(J(b, 'head')), d = V(...axis).normalize();
  grab(b, 'r', { p, axis: d, face: V(...face), hard, pole: V(...pole), lim: { hand: [-60, 45] } }, log);
  const h = b.hand('r');
  if (left) grab(b, 'l', { p: h.hold.clone().addScaledVector(h.dir, -0.098), axis: h.dir.clone(), face: V(...left.face), pole: V(...left.pole) }, log);
  const from = h.hold.clone().addScaledVector(h.dir, -(neck + 0.012)), to = V(...anchor), r = 0.0062;
  log(`горло ракетки ${xyz(from)}`);
  return done(b, log, { grips: 'r', levels, gear: [{ ...RACKET, neck }, { kind: 'post', x: to.x, z: to.z, r: 0.03, height }, { kind: 'tubes', lines: [taut(b, from, via.map((v) => V(...v)), to, r)], r }] });
}

/** Человек плывёт на груди: тело вдоль z, лицо вниз. */
function swimmer(fig, spec, log) {
  const b = player(fig), L = 0.42;
  pose(b, { pitch: 88, spine: { flexion: -0.5 }, at: [0, L, 0], kick: { r: { u: V(-0.02, -0.16, -1), bend: 14, m: V(0, 1, 0), point: 62 }, l: { u: V(0.02, 0.1, -1), bend: 8, m: V(0, 1, 0), point: 62 } }, ...spec }, log);
  return b;
}

export const moves = {
  // Восьмёрка: низкая стойка, мяч между ног, правая рука проталкивает его назад, левая ждёт за коленом
  's100912': (fig, log) => {
    const b = player(fig), c = V(0.02, 0.33, 0.1);
    wide(b, 'l');
    pose(b, {
      pitch: 44, spine: { flexion: 4 }, hip: 0.6, over: [0, 0.03], look: V(0, 0.02, 1),
      feet: { l: { x: 0.36, z: 0.2, yaw: 22 }, r: { x: 0.34, z: -0.16, yaw: 28 } },
      arms: { r: { chest: true, at: [0.05, -0.4, 0.2], pole: [-1, 0.2, 0], twist: -60 }, l: { chest: true, at: [0.16, -0.5, -0.2], pole: [1, 0.2, -0.6], twist: 60 } },
    }, log);
    onBall(b, 'r', { c, r: R.basket, n: V(-0.85, 0.3, 0.4), dir: V(0.3, -0.85, 0.3), pole: V(-1, 0.3, 0.3) }, log);
    inBall(b, c, R.basket, log);
    return done(b, log, { levels: { forearm: 1, quadriceps: 0.9, gluteal: 0.6, deltoid_anterior: 0.4, calves: 0.4, lower_back: 0.35 }, gear: [ball(c, 'basket', [20, 40, 20])] });
  },
  // Кроссовер: мяч низко перед собой, правая толкает его к левой
  's100913': (fig, log) => {
    const b = player(fig), c = V(-0.03, 0.5, 0.42);
    wide(b, 'l');
    pose(b, {
      pitch: 36, spine: { flexion: 3 }, hip: 0.63, over: [0, 0.03], look: V(0, 0, 1),
      feet: { l: { x: 0.3, z: 0.06, yaw: 14 }, r: { x: 0.32, z: -0.08, yaw: 16, heel: 16 } },
      arms: { r: { chest: true, at: [0, -0.4, 0.3], pole: [-1, 0, -0.3], twist: -40 }, l: { chest: true, at: [0.04, -0.42, 0.3], pole: [1, 0, -0.4], twist: 30 } },
    }, log);
    turnPalm(b, 'l', V(-1, -0.1, 0.1), log);
    onBall(b, 'r', { c, r: R.basket, n: V(-0.9, 0.4, 0), dir: V(0.2, -0.6, 0.75), pole: V(-1, 0.1, -0.5) }, log);
    inBall(b, c, R.basket, log);
    return done(b, log, { levels: { forearm: 1, deltoid_anterior: 0.7, deltoid_lateral: 0.5, quadriceps: 0.9, gluteal: 0.5, calves: 0.4 }, gear: [ball(c, 'basket', [10, 30, 20])] });
  },
  // Защитная стойка: ноги широко, руки в стороны, правая нога отталкивается
  's100916': (fig, log) => {
    const b = player(fig);
    for (const s of SIDES) wide(b, s);
    const arm = { chest: true, pole: [-0.4, -1, -0.5], twist: 20, pro: 6 };
    pose(b, {
      pitch: 24, spine: { flexion: 1 }, hip: 0.57, over: [0.05, 0.03], look: Z,
      feet: { l: { x: 0.42, z: 0.03, yaw: 26 }, r: { x: 0.46, z: -0.03, yaw: 18, heel: 26 } },
      arms: { r: { ...arm, at: [-0.4, -0.06, 0.22] }, l: { ...arm, at: [0.4, -0.06, 0.22], pole: [0.4, -1, -0.5] } },
    }, log);
    return done(b, log, { levels: { quadriceps: 1, abductors: 0.9, gluteal: 0.9, gluteus_medius: 0.7, calves: 0.4, deltoid_lateral: 0.3 } });
  },
  // Бросок в прыжке: локоть под мячом, левая кисть сбоку
  's100914': (fig, log) => {
    const b = player(fig), leg = { bend: 12, m: V(0, 0, -1), point: 48 };
    const spec = {
      pitch: -2, spine: { flexion: -0.5 }, at: [0, 1.06, 0], look: V(0, 0.32, 1),
      kick: { r: { ...leg, u: V(-0.05, -1, 0.08) }, l: { ...leg, u: V(0.05, -1, 0.02), bend: 20 } },
      arms: { r: { at: [-0.1, 0.25, 0.15], pole: [-0.3, -0.4, 1], twist: -90, up: 14, pro: 6 }, l: { at: [0.12, 0.25, 0.15], pole: [1, -0.3, 0.6], twist: 0, up: 12, pro: 6 } },
    };
    pose(b, spec, log);
    const c = J(b, 'head').add(V(-0.08, 0.4, 0.27));
    onBall(b, 'r', { c, r: R.basket, n: V(-0.05, -0.72, -0.68), dir: V(0.05, 0.75, -0.75), pole: V(-0.35, -0.6, 1) }, log);
    onBall(b, 'l', { c, r: R.basket, n: V(0.9, -0.38, -0.2), dir: V(0.1, 0.9, 0.1), pole: V(0.4, -0.6, 1) }, log);
    inBall(b, c, R.basket, log);
    return done(b, log, { levels: { deltoid_anterior: 1, triceps: 1, deltoid_lateral: 0.5, quadriceps: 0.8, calves: 0.7, forearm: 0.6 }, gear: [ball(c, 'basket', [70, 20, 0]), { kind: 'hoop', at: [-0.05, 2.3, 1.12] }] });
  },
  // Нападающий удар: прогиб в полёте, прямая рука бьёт по мячу над сеткой
  's100924': (fig, log) => {
    const b = player(fig);
    pose(b, {
      yaw: 10, pitch: -4, spine: { flexion: -2, rotation: 2 }, at: [0, 1.3, -0.02], look: V(-0.05, 0.4, 1),
      kick: { r: { u: V(-0.12, -1, -0.12), bend: 62, m: V(0, 0, -1), point: 50 }, l: { u: V(0.12, -1, 0.05), bend: 48, m: V(0, 0, -1), point: 50 } },
      arms: { r: { at: [-0.1, 0.4, 0.15], pole: [-1, 0, 0.2], twist: -90, up: 18, pro: 6 }, l: { chest: true, at: [0.14, -0.2, 0.3], pole: [1, -0.6, -0.3], twist: 20 } },
    }, log);
    const c = J(b, 'head').add(V(-0.16, 0.42, 0.35));
    onBall(b, 'r', { c, r: R.volley, n: V(-0.02, 0.36, -0.93), dir: V(0.02, 0.93, 0.36), pole: V(-1, -0.2, 0.3) }, log);
    inBall(b, c, R.volley, log);
    return done(b, log, { levels: { deltoid_anterior: 1, deltoid_lateral: 0.7, triceps: 0.7, lats: 0.7, abs: 0.8, quadriceps: 0.9, gluteal: 0.6, calves: 0.6 }, gear: [ball(c, 'volley'), { kind: 'vnet', z: 0.78, top: 2.24, half: 0.72 }] });
  },
  // Подача сверху: левая подбросила мяч, правая отведена для удара
  's100922': (fig, log) => {
    const b = player(fig);
    wide(b, 'r');
    pose(b, {
      yaw: -26, pitch: -6, spine: { flexion: -2, rotation: -2 }, hip: 0.86, over: [0, 0.02], look: V(0.02, 0.75, 0.75),
      feet: { l: { x: 0.08, z: 0.22, yaw: 2 }, r: { x: 0.13, z: -0.24, yaw: 40, heel: 14 } },
      arms: { r: { at: [-0.3, 0.12, -0.12], pole: [-1, -0.15, -0.35], twist: -90, up: 10, pro: -8 }, l: { at: [0.11, 0.36, 0.3], pole: [1, -0.3, 0], twist: 90, up: 14, pro: 8 } },
    }, log);
    turnPalm(b, 'r', V(0, 0.3, 1), log); turnPalm(b, 'l', V(0, 1, 0), log);
    const c = V(-0.04, 2.24, 0.34);
    log(`левая кисть ${xyz(J(b, 'hand_l'))}`);
    return done(b, log, { levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, deltoid_posterior: 0.5, abs: 0.8, obliques: 0.6, triceps: 0.6, chest: 0.4, calves: 0.3 }, gear: [ball(c, 'volley')] });
  },
  // Блок: прыжок, обе ладони над сеткой
  's100923': (fig, log) => {
    const b = player(fig), leg = { bend: 16, m: V(0, 0, -1), point: 46 };
    for (const s of SIDES) wide(b, s);
    pose(b, {
      pitch: 2, spine: { flexion: 1 }, at: [0, 1.24, 0], look: V(0, 0.18, 1),
      kick: { r: { ...leg, u: V(-0.06, -1, 0.06) }, l: { ...leg, u: V(0.06, -1, 0.0), bend: 24 } },
      arms: { r: { chest: true, at: [-0.01, 0.48, 0.16], pole: [-1, 0, 0.2], twist: -90, hand: 8, up: 20, pro: 10 }, l: { chest: true, at: [0.01, 0.48, 0.16], pole: [1, 0, 0.2], twist: -90, hand: 8, up: 20, pro: 10 } },
    }, log);
    turnPalm(b, 'r', Z, log); turnPalm(b, 'l', Z, log);
    log(`кисти ${xyz(J(b, 'hand_r'))}, ладонь ${xyz(b.hand('r').palm)}`);
    return done(b, log, { levels: { calves: 1, quadriceps: 0.9, gluteal: 0.6, deltoid_anterior: 0.8, deltoid_lateral: 0.7, triceps: 0.5, abs: 0.4 }, gear: [{ kind: 'vnet', z: 0.42, top: 2.2, half: 0.72 }] });
  },
  // Лестница боком: ближняя к ходу нога переступает в следующую ячейку
  's100876': (fig, log) => {
    const b = player(fig);
    pose(b, {
      pitch: 12, spine: { flexion: 1 }, hip: 0.85, over: [-0.02, 0.05], look: V(0.35, -0.12, 1),
      feet: { r: { x: 0.09, z: 0, yaw: 4, heel: 24 } }, kick: { l: { u: V(0.24, -0.38, 0.9), bend: 84, m: V(0.02, -1, -0.2), point: 14 } },
      arms: { r: { chest: true, at: [-0.02, -0.16, 0.24], pole: [-0.5, -1, -0.6], twist: 10 }, l: { chest: true, at: [0.06, -0.28, -0.02], pole: [0.4, -0.2, -1], twist: 10 } },
    }, log);
    log(`стопы ${xyz(J(b, 'foot_r'))} и ${xyz(J(b, 'foot_l'))}`);
    return done(b, log, { levels: { abductors: 1, calves: 1, quadriceps: 0.8, gluteus_medius: 0.7, iliacus: 0.4, psoas_major: 0.4, abs: 0.3 }, gear: [{ kind: 'floorladder', from: -0.92, n: 5, step: 0.4, half: 0.23, z: 0.06 }] });
  },
  // Змейка: наклон в сторону поворота, обегает фишку
  's100888': (fig, log) => {
    const b = player(fig);
    pose(b, {
      yaw: 14, pitch: 14, roll: -14, spine: { flexion: 1, rotation: -2, side_bend: 1 }, hip: 0.82, over: [0.1, 0.0], look: V(0.35, -0.12, 1),
      feet: { r: { x: 0.2, z: -0.06, yaw: -14, heel: 22 } }, kick: { l: { u: V(0.05, -0.42, 0.9), bend: 82, m: V(0.02, -1, -0.3), point: 16 } },
      arms: { r: { chest: true, at: [0.0, -0.1, 0.27], pole: [-0.5, -1, -0.6], twist: 10 }, l: { chest: true, at: [0.1, -0.24, -0.16], pole: [0.5, 0, -1], twist: 10 } },
    }, log);
    return done(b, log, { levels: { ...RUNNER, gluteus_medius: 0.6, obliques: 0.4 }, gear: [{ kind: 'cones', h: 0.26, list: [[0.42, 0.18], [0.42, 1.0], [0.42, -0.64], [0.42, -1.46]] }] });
  },
  // Бэкхенд двумя руками: удар слева перед собой, резина тянет ракетку назад
  's100930': (fig, log) => tennis(fig, log, {
    yaw: 35, pitch: 12, spine: { flexion: 1, rotation: 2 }, hip: 0.8, over: [0.03, 0.06], look: V(0.35, -0.25, 1),
    feet: { l: { x: 0.2, z: -0.16, yaw: 50, heel: 18 }, r: { x: 0.02, z: 0.26, yaw: -34 } },
    arms: { r: { chest: true, at: [0.2, -0.32, 0.3], pole: [-0.6, -1, 0], twist: -60 }, l: { chest: true, at: [0.0, -0.35, 0.3], pole: [1, -1, -0.3], twist: 0 } },
  }, { hold: [0.25, -0.48, 0.24], axis: [-0.95, -0.15, -0.2], face: [0.3, -0.2, -0.9], pole: [-0.6, -1, 0.2], left: { face: [-0.3, 0, 0.95], pole: [1, -0.8, -0.5] }, anchor: [0.9, 1.0, -0.95], height: 1.3, levels: { obliques: 1, deltoid_posterior: 0.9, 'lats': 0.8, abs: 0.6, forearm: 0.5, quadriceps: 0.5, gluteal: 0.5 } }),
  // Подача: рука с ракеткой тянется вверх, резина закреплена сверху за спиной
  's100931': (fig, log) => tennis(fig, log, {
    yaw: -4, pitch: 2, spine: { flexion: -1, rotation: 3, side_bend: 2 }, hip: 0.875, over: [0.02, 0.05], look: V(-0.05, 0.6, 1),
    feet: { l: { x: 0.1, z: 0.2, yaw: 10, heel: 10 }, r: { x: 0.12, z: -0.2, yaw: 30, heel: 34 } },
    arms: { r: { at: [-0.2, 0.36, 0.1], pole: [-1, 0, 0.3], twist: -90, up: 18, pro: 4 }, l: { chest: true, at: [-0.06, -0.3, 0.2], pole: [1, -0.6, -0.4], twist: 60 } },
  }, { hold: [-0.4, 0.34, 0.2], axis: [-0.35, -0.93, -0.1], face: [0, -0.2, 1], pole: [-1, 0, 0.4], anchor: [-0.12, 2.12, -1.2], height: 2.25, levels: { deltoid_anterior: 1, deltoid_lateral: 0.7, triceps: 0.9, abs: 0.8, obliques: 0.5, lats: 0.4, calves: 0.3 } }),
  // Форхенд: удар справа перед собой, корпус разворачивается за ракеткой
  's100929': (fig, log) => tennis(fig, log, {
    yaw: -30, pitch: 8, spine: { flexion: 1, rotation: 2 }, hip: 0.8, over: [-0.01, 0.05], look: V(-0.3, -0.12, 1),
    feet: { l: { x: 0.12, z: 0.24, yaw: -14 }, r: { x: 0.24, z: -0.18, yaw: 44, heel: 22 } },
    arms: { r: { chest: true, at: [-0.2, -0.3, 0.36], pole: [-0.5, -1, -0.4], twist: -30 }, l: { chest: true, at: [0.2, 0.0, 0.32], pole: [1, -0.8, 0], twist: 0 } },
  }, { hold: [-0.5, -0.38, 0.25], axis: [0.72, -0.68, -0.1], face: [0.1, 0, 1], hard: 14, pole: [-0.3, -1, -0.6], anchor: [-0.95, 1.0, -0.95], height: 1.3, levels: { deltoid_anterior: 1, chest: 0.7, obliques: 0.9, abs: 0.6, gluteal: 0.8, quadriceps: 0.5, forearm: 0.6 } }),
  // Вбрасывание: мяч за головой, корпус прогнут, обе стопы на земле
  's100907': (fig, log) => {
    const b = player(fig);
    pose(b, {
      pitch: -14, spine: { flexion: -3 }, hip: 0.83, over: [0, 0.02], look: V(0, 0.08, 1),
      feet: { l: { x: 0.12, z: 0.2, yaw: 8 }, r: { x: 0.13, z: -0.2, yaw: 14, heel: 26 } },
      arms: { r: { at: [-0.13, 0.16, -0.12], pole: [-0.8, 0.5, 0.8], twist: 0, up: 16 }, l: { at: [0.13, 0.16, -0.12], pole: [0.8, 0.5, 0.8], twist: 0, up: 16 } },
    }, log);
    const c = J(b, 'head').add(V(0, 0.2, -0.27));
    for (const s of SIDES) { const k = s === 'r' ? -1 : 1; onBall(b, s, { c, r: R.foot, n: V(k * 0.9, -0.12, -0.42), dir: V(-k * 0.2, 0.55, -0.85), pole: V(k * 0.8, 0.5, 0.9) }, log); }
    inBall(b, c, R.foot, log);
    return done(b, log, { levels: { deltoid_anterior: 0.9, triceps: 0.8, lats: 0.8, chest: 1, abs: 1, serratus_anterior: 0.6, quadriceps: 0.3 }, gear: [ball(c, 'foot')] });
  },
  // Удар подъёмом: опорная стопа рядом с мячом, корпус над ним
  's100904': (fig, log) => {
    const b = player(fig);
    pose(b, {
      yaw: 16, pitch: 12, roll: 12, spine: { flexion: 2, rotation: -3 }, hip: 0.82, over: [0.09, 0.1], look: V(-0.05, -0.6, 1),
      feet: { l: { x: 0.1, z: 0.24, yaw: 4 } }, kick: { r: { u: V(-0.42, -0.75, 0.85), bend: 46, m: V(0, -0.1, -1), point: 46 } },
      arms: { r: { chest: true, at: [-0.26, -0.32, -0.22], pole: [-0.4, 0, -1], twist: 0 }, l: { chest: true, at: [0.36, -0.1, 0.24], pole: [0.5, -1, 0], twist: -40 } },
    }, log);
    const f = J(b, 'toes_r'), c = ballAt(b, /^(foot|toes|shin)\w*_r/, V(f.x, R.foot, f.z), Z, R.foot);
    inBall(b, c, R.foot, log);
    return done(b, log, { levels: { quadriceps: 1, gluteal: 0.8, abs: 0.6, obliques: 0.5, iliacus: 0.7, psoas_major: 0.7, calves: 0.4, hamstring: 0.4 }, gear: [ball(c, 'foot')] });
  },
  // Приём на грудь: корпус отклонён, руки разведены
  's100905': (fig, log) => {
    const b = player(fig), arm = { chest: true, pole: [-0.5, -0.4, -1], twist: 10, pro: -8 };
    pose(b, {
      pitch: -20, spine: { flexion: -1 }, hip: 0.79, over: [0, 0.03], look: V(0, -0.12, 1),
      feet: { l: { x: 0.15, z: 0.2, yaw: 12 }, r: { x: 0.16, z: -0.14, yaw: 18, heel: 14 } },
      arms: { r: { ...arm, at: [-0.36, -0.16, 0.16] }, l: { ...arm, at: [0.36, -0.16, 0.16], pole: [0.5, -0.4, -1] } },
    }, log);
    const c = ballAt(b, /^(spine|clavicle|scapula|upper_arm|neck|head)/, J(b, 'spine_04').add(V(0, 0.06, 0)), V(0, 0.45, 1), R.foot, 0.006);
    inBall(b, c, R.foot, log);
    return done(b, log, { levels: { quadriceps: 0.9, abs: 0.9, chest: 1, lower_back: 0.4, calves: 0.3, neck: 0.3 }, gear: [ball(c, 'foot')] });
  },
  // Удар головой по подвешенному мячу в небольшом прыжке
  's100906': (fig, log) => {
    const b = player(fig), arm = { chest: true, pole: [-0.6, -0.5, -1], twist: 10 };
    pose(b, {
      pitch: 8, spine: { flexion: 1 }, at: [0, 1.04, 0], look: V(0, 0.02, 1),
      kick: { r: { u: V(-0.07, -1, 0.02), bend: 46, m: V(0, 0, -1), point: 40 }, l: { u: V(0.07, -1, 0.12), bend: 30, m: V(0, 0, -1), point: 40 } },
      arms: { r: { ...arm, at: [-0.26, -0.14, 0.2] }, l: { ...arm, at: [0.26, -0.14, 0.2], pole: [0.6, -0.5, -1] } },
    }, log);
    const c = ballAt(b, /^(head|neck)/, J(b, 'head').add(V(0, 0.085, 0)), V(0, 0.06, 1), R.foot);
    inBall(b, c, R.foot, log);
    return done(b, log, { levels: { neck: 1, sternocleidomastoid: 1, abs: 0.8, quadriceps: 0.8, calves: 0.6, trapezius: 0.4 }, gear: [ball(c, 'foot'), { kind: 'hangcord', from: [round(c.x), round(c.y + R.foot), round(c.z)], top: 2.42 }] });
  },
  // Бросок клюшкой: корпус развёрнут, клюшка идёт по дуге к шайбе
  's100935': (fig, log) => {
    const r = 0.0142, g = gripFor(fig, r, 8), b = new Body(fig, { ...g, slant: 8 });
    pose(b, {
      yaw: 10, pitch: 36, spine: { flexion: 2, rotation: 1 }, hip: 0.72, over: [0.06, 0.05], look: V(0.35, -0.45, 1),
      feet: { l: { x: 0.26, z: 0.06, yaw: 36 }, r: { x: 0.26, z: -0.06, yaw: 14, heel: 20 } },
      arms: { r: { chest: true, at: [0, -0.4, 0.3], pole: [-1, -0.3, -0.3], twist: -40 }, l: { chest: true, at: [0, -0.3, 0.3], pole: [1, -0.2, -0.3], twist: -40 } },
    }, log);
    const heel = V(-0.45, 0.02, 0.75), top = V(0.32, 0.9, 0.4), d = heel.clone().sub(top).normalize(), at = (t) => top.clone().addScaledVector(d, t);
    grab(b, 'l', { p: at(0.07), axis: d.clone().negate(), pole: V(1, 0.4, -0.3) }, log);
    grab(b, 'r', { p: at(0.36), axis: d.clone().negate(), face: V(0.4, 0.2, 1), pole: V(-1, -0.2, -0.3) }, log);
    return done(b, log, { levels: { obliques: 1, abs: 0.8, deltoid_anterior: 0.9, deltoid_posterior: 0.6, forearm: 0.9, triceps: 0.4, quadriceps: 0.6, gluteal: 0.5 }, gear: [{ kind: 'hstick', top: A(top), heel: A(heel), toe: [-0.32, 0, 0.97], puck: [-0.325, 0.83] }] });
  },
  // Слайд-борд: толчок правой от упора, вес на согнутой левой
  's100934': (fig, log) => {
    const b = player(fig);
    pose(b, {
      pitch: 42, spine: { flexion: 3, rotation: -1 }, hip: 0.63, over: [0.2, 0.05], look: V(0.1, -0.15, 1),
      feet: { l: { x: 0.24, z: 0, yaw: 6, y: 0.0115 }, r: { x: 0.44, z: -0.06, yaw: 14, y: 0.0115 } },
      arms: { r: { chest: true, at: [0.22, -0.26, 0.3], pole: [-1, -0.5, 0], twist: 10 }, l: { chest: true, at: [0.24, -0.06, -0.4], pole: [1, 0.4, 0.2], twist: 0 } },
    }, log);
    log(`стопа у упора ${xyz(J(b, 'foot_r'))}, край ${Math.min(...skin(b, /^(foot|toes)_r/).map((p) => p.x)).toFixed(3)}`);
    return done(b, log, { levels: { gluteal: 1, gluteus_medius: 1, abductors: 1, quadriceps: 0.9, hamstring: 0.4, lower_back: 0.4, calves: 0.3 }, gear: [{ kind: 'slideboard', x: 0.33, half: 0.86, z: 0.04, deep: 0.56 }] });
  },
  // Плавание с доской: лицо в воде, прямые руки на доске, ноги работают
  's1611': (fig, log) => {
    const b = swimmer(fig, { arms: { r: { chest: true, at: [0.05, 0.06, 0.5], pole: [-1, -0.2, 0], twist: -90, up: 14 }, l: { chest: true, at: [-0.05, 0.06, 0.5], pole: [1, -0.2, 0], twist: -90, up: 14 } } }, log);
    b.neck = { flexion: -3 };
    const y = 0.5, z = J(b, 'upper_arm_r').z + 0.57;
    for (const s of SIDES) { const k = s === 'r' ? -1 : 1; onPlane(b, s, { p: V(k * 0.09, y + 0.022, z), dir: V(-k * 0.08, 0, 1), pole: V(k, -0.3, 0) }, log); }
    return done(b, log, { levels: { quadriceps: 1, gluteal: 0.9, hamstring: 0.8, calves: 0.7, iliacus: 0.6, psoas_major: 0.6, abs: 0.5, lower_back: 0.35 }, gear: [{ kind: 'gamekickboard', at: [0, round(y + 0.022), round(z + 0.12)], size: [0.3, 0.034, 0.44], pitch: 0 }, { kind: 'poolwater', y, x: [-0.4, 0.4], z: [-1.0, round(z + 0.42)] }] });
  },
  // Вдох у бортика: рука на краю, лицо повёрнуто вбок
  's1613': (fig, log) => {
    const b = swimmer(fig, { roll: 0, arms: { r: { chest: true, at: [0.0, 0.08, 0.5], pole: [-1, -0.2, 0], twist: -90, up: 14 }, l: { angles: { flexion: 4, abduction: 6, rotation: 0, elbow: 10, supination: -80 } } } }, log);
    b.neck = { flexion: 0, rotation: 24 };
    const y = 0.47, top = 0.55, z = J(b, 'upper_arm_r').z + 0.57;
    onPlane(b, 'r', { p: V(-0.12, top, z), dir: V(0.05, 0, 1), pole: V(-1, -0.4, 0) }, log);
    return done(b, log, { levels: { neck: 1, sternocleidomastoid: 1, abs: 0.7, obliques: 0.5, quadriceps: 0.5, gluteal: 0.4, calves: 0.3 }, gear: [{ kind: 'pooledge', z: round(z - 0.03), top, x: [-0.42, 0.42], deep: 0.26 }, { kind: 'poolwater', y, x: [-0.42, 0.42], z: [-1.0, round(z - 0.016)] }] });
  },
  // Прыжок из приседа: колени подтянуты к груди
  's951': (fig, log) => {
    const b = player(fig), leg = { bend: 122, m: V(0, -1, -0.2), point: 34 };
    pose(b, {
      pitch: 14, spine: { flexion: 3 }, at: [0, 0.8, 0], look: Z,
      kick: { r: { ...leg, u: V(-0.16, 0.62, 0.8) }, l: { ...leg, u: V(0.16, 0.62, 0.8) } },
      arms: { r: { chest: true, at: [-0.14, -0.22, 0.38], pole: [-1, -0.8, -0.2], twist: 0 }, l: { chest: true, at: [0.14, -0.22, 0.38], pole: [1, -0.8, -0.2], twist: 0 } },
    }, log);
    return done(b, log, { levels: { quadriceps: 1, calves: 0.9, gluteal: 0.8, hamstring: 0.7, abs: 0.9, iliacus: 0.7, psoas_major: 0.7, chest: 0.3 }, gear: [{ kind: 'mat', width: 0.8, length: 1.2, thick: 0.02, z: 0.1 }] });
  },
  // Скиппинг: толчок левой, правое колено высоко, противоположная рука вверху
  's1243': (fig, log) => {
    const b = player(fig);
    pose(b, {
      yaw: 6, pitch: 2, spine: { flexion: 0, rotation: -2 }, at: [0, 1.09, 0], look: V(0, 0.12, 1),
      kick: { r: { u: V(-0.05, 0.12, 1), bend: 96, m: V(0, -1, 0), point: 8 }, l: { u: V(0.03, -1, -0.12), bend: 6, m: V(0, 0, -1), point: 52 } },
      arms: { l: { chest: true, at: [0.02, 0.4, 0.2], pole: [1, -0.2, 0.3], twist: 0, up: 16 }, r: { chest: true, at: [-0.07, -0.42, -0.14], pole: [-0.2, 0, -1], twist: 0 } },
    }, log);
    return done(b, log, { levels: { quadriceps: 1, gluteal: 0.8, calves: 1, abs: 0.7, iliacus: 0.8, psoas_major: 0.8, biceps: 0.3, triceps: 0.3, deltoid_anterior: 0.4 } });
  },
  // Выпад по диагонали с лёгкими гантелями, на полу — остальные направления
  's1164': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6), slant: 6 }), arm = { angles: { flexion: 6, abduction: 11, rotation: 0, elbow: 10, supination: -84 } };
    pose(b, {
      yaw: 26, pitch: 10, spine: { flexion: 1 }, hip: 0.6, over: [0.2, 0.2], look: V(0.5, 0, 1),
      feet: { r: { x: 0.09, z: 0, yaw: 4, heel: 36 }, l: { x: 0.56, z: 0.56, yaw: 45 } }, arms: { r: arm, l: arm },
    }, log);
    return done(b, log, { levels: { quadriceps: 1, gluteal: 0.9, hamstring: 0.6, abductors: 0.5, calves: 0.4, forearm: 0.3 }, gear: [{ kind: 'dumbbells', kg: 8, r: KNURL }, { kind: 'floorarrows', at: [0, 0], list: [[0, 0.22, 0.95], [45, 0.2, 1.05], [90, 0.24, 0.95], [-45, 0.22, 0.95], [-90, 0.24, 0.95], [180, 0.2, 0.85]] }] });
  },
  // Бег по тропе в подъём: стопа на камне, другая толкает
  's826': (fig, log) => {
    const b = player(fig);
    pose(b, {
      yaw: -4, pitch: 16, spine: { flexion: 1, rotation: 2 }, at: [0, 0.95, 0], look: V(0, -0.12, 1),
      feet: { r: { x: 0.07, z: -0.3, y: 0.111, yaw: 6, heel: 50 } }, kick: { l: { u: V(0.05, -0.1, 1), bend: 88, m: V(0, -1, 0), point: 6 } },
      arms: { r: { chest: true, at: [0.04, -0.12, 0.28], pole: [-0.4, -1, -0.6], twist: 10 }, l: { chest: true, at: [0.1, -0.25, -0.18], pole: [0.4, 0, -1], twist: 10 } },
    }, log);
    log(`левая стопа ${xyz(J(b, 'foot_l'))}`);
    return done(b, log, { levels: RUNNER, gear: [{ kind: 'gametrail', half: 0.42, line: [[-0.95, 0.06], [-0.6, 0.1], [-0.05, 0.1], [0.12, 0.19], [0.5, 0.24], [0.75, 0.33], [1.15, 0.38]], stones: [[-0.3, 0.1, -0.45, 0.09], [0.28, 0.13, 0.08, 0.1], [-0.25, 0.25, 0.42, 0.11], [0.3, 0.33, 0.85, 0.08], [-0.32, 0.36, 0.95, 0.07], [0.32, 0.08, -0.75, 0.07]], firs: [[0.75, 0.6, 1.3], [0.8, -0.3, 0.95]] }] });
  },
  // Мешок: прямой удар правой с разворотом бедра
  's1637': (fig, log) => {
    const b = fighter(fig);
    pose(b, {
      yaw: 24, pitch: 8, spine: { rotation: 4, flexion: 1 }, hip: 0.8, over: [0.02, 0.05],
      feet: { l: { x: 0.13, z: 0.22, yaw: 0 }, r: { x: 0.13, z: -0.28, yaw: -4, heel: 36 } },
      arms: { l: { at: [0.1, -0.13, 0.205], pole: [0.45, -1, 0.05], twist: 15, dev: -6 }, r: { at: [-0.02, -0.1, 0.62], pole: [-0.8, -0.6, 0], twist: -80, pro: 14 } },
    }, log);
    const at = bagFor(gloveSkin(b, 'r'), Z, SHORT);
    log(`мешок ${at.join(' ')}, тело в нём ${inBag(skin(b, /./), at, SHORT.r, SHORT.y).toFixed(0)}`);
    return done(b, log, { levels: { deltoid_anterior: 1, deltoid_lateral: 0.6, triceps: 0.9, biceps: 0.4, chest: 0.5, lats: 0.5, obliques: 0.6, abs: 0.4, calves: 0.4, quadriceps: 0.4 }, gear: [{ kind: 'boxgloves' }, bag(at, SHORT)] });
  },
  // Чередование шага и бега: идёт и смотрит на часы, когда пора менять темп
  's1671': (fig, log) => {
    const b = player(fig);
    pose(b, {
      yaw: 3, pitch: 3, spine: { flexion: 1, rotation: -1 }, hip: 0.85, over: [0, 0.02], look: V(0.02, -0.55, 1),
      feet: { l: { x: 0.06, z: 0.22, yaw: 6, y: 0.032, heel: -16 }, r: { x: 0.06, z: -0.33, yaw: 6, heel: 42 } },
      arms: { l: { chest: true, at: [-0.12, -0.17, 0.3], pole: [1, -0.5, 0], twist: -95 }, r: { angles: { flexion: 14, abduction: 15, rotation: 4, elbow: 34, supination: -76 } } },
    }, log);
    turnPalm(b, 'l', V(0, -1, 0.25), log);
    const w = J(b, 'hand_l'), e = J(b, 'forearm_l'), d = w.clone().sub(e).normalize(), c = w.clone().addScaledVector(d, -0.035), P = skin(b, /^(radius|forearm|hand)\w*_l/).filter((p) => Math.abs(p.clone().sub(c).dot(d)) < 0.011);
    const out = b.hand('l').palm.negate(); out.addScaledVector(d, -out.dot(d)).normalize();
    const wide_ = d.clone().cross(out), mid = P.reduce((a, p) => a.add(p), V()).divideScalar(P.length), size = (u) => Math.max(...P.map((p) => Math.abs(p.clone().sub(mid).dot(u))));
    log(`запястье: ${cm(size(wide_))} × ${cm(size(out))} см, тыл ${xyz(out)}`);
    return done(b, log, { levels: { calves: 1, quadriceps: 0.9, hamstring: 0.6, gluteal: 0.6, tibialis_anterior: 0.5 }, gear: [{ kind: 'wristwatch', at: A(mid), out: A(out), along: A(d), r: [round(size(wide_) + 0.004), round(size(out) + 0.004)] }] });
  },
};

/** Ладонь лежит на горизонтальной плоскости: p — где середина ладони, dir — куда пальцы. */
function onPlane(b, s, { p, dir, pole }, log) {
  const H = open(b.fig), own = (v) => (s === 'r' ? v.clone() : flip(v)), q = H.turn(Y, own(dir)), d = own(dir).setY(0).normalize(), w = own(p).addScaledVector(d, -0.07).setY(p.y + H.lift - 0.002);
  b.fingers[s] = H.fingers;
  const P = own(w), r = best(b, s, [-150, -90, -30].map((t) => () => { b.aimAt(s, P, pole, t); const e = planted(b, s, { p: P, q: s === 'r' ? q : flipQ(q), pole, wrist: -10, k: 30 }, { iters: 180 }); return { ...e, sum: e.error + 2 * e.tilt }; }));
  log(`${s} на плоскости: ошибка ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}°, ${b.text(s)}`);
}
