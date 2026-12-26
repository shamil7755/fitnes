// Единоборства, одна поза на упражнение: стойка левосторонняя, противник или мешок — в стороне +z. Помощники — lib/still-martial.mjs.
import * as THREE from 'three';
import { LONG, SHORT, V, X, Y, Z, around, bag, bagFor, cm, done, fighter, flip, fromGrip, gloveSkin, inBag, onFloor, pose, rad, round, skin, taut, xyz } from './lib/still-martial.mjs';
import { gripFor } from './lib/grip.mjs';
import { Body, along, at } from './lib/body.mjs';
import { openHand, planted } from './lib/hands.mjs';
import { LOOSE } from './lib/posterior-arms.mjs';
import { ropeEnds, ropeLine } from '../../src/body/gear/jumps.ts';
import { SPEED } from '../../src/body/gear/stills/martial.ts';

/** Руки в защите: запястья от сустава головы. */
const GUARD = { l: { at: [0.1, -0.12, 0.25], pole: [0.45, -1, 0.05], twist: 15, dev: -6 }, r: { at: [-0.085, -0.11, 0.185], pole: [-0.5, -1, -0.1], twist: 25, dev: -6 } };
/** Боевая стойка. */
const STANCE = { l: { x: 0.12, z: 0.2, yaw: -18 }, r: { x: 0.15, z: -0.27, yaw: 38, heel: 22 } };
const GLOVES = { kind: 'boxgloves' };
const BOX = { deltoid_anterior: 1, obliques: 0.7, abs: 0.5, triceps: 0.5, quadriceps: 0.45, calves: 0.35, serratus_anterior: 0.6 };
const KICK = { gluteal: 1, quadriceps: 0.9, obliques: 0.7, abs: 0.6, hamstring: 0.4, calves: 0.4, gluteus_medius: 1 };
/** Всё тело, кроме названного, не заходит в мешок. */
const clear = (b, at, size, log) => {
  const parts = ['head|neck', 'spine|pelvis|clavicle|scapula', 'upper_arm\\w*_r', 'upper_arm\\w*_l', '(forearm|radius)\\w*_r', '(forearm|radius)\\w*_l', '(hand|index|middle|ring|little|thumb)\\w*_r', '(hand|index|middle|ring|little|thumb)\\w*_l', 'thigh\\w*_r', 'thigh\\w*_l', 'shin\\w*_r', 'shin\\w*_l', '(foot|toes)_r', '(foot|toes)_l'];
  const deep = parts.map((p) => [p, inBag(skin(b, new RegExp(`^(${p})`)), at, size.r, size.y)]).filter(([, d]) => d > 1).map(([p, d]) => `${p} ${d.toFixed(0)}`);
  log(`мешок ${at.join(' ')}; в нём, мм: ${deep.join(', ') || 'ничего'}; перчатки ${inBag([...gloveSkin(b, 'r'), ...gloveSkin(b, 'l')], at, size.r, size.y).toFixed(0)}`);
};

/** Апперкот правой: кулак идёт вверх, ладонь к себе. */
const UPPERCUT = {
  yaw: 14, pitch: 4, spine: { rotation: 4, flexion: 1 }, hip: 0.81, over: [0.02, 0.0],
  feet: { l: { x: 0.14, z: 0.2, yaw: 5 }, r: { x: 0.13, z: -0.24, yaw: 5, heel: 36 } },
  arms: { l: { ...GUARD.l, at: [0.1, -0.12, 0.18] }, r: { at: [-0.05, -0.2, 0.36], pole: [-0.3, -1, 0], twist: 95, pro: 10 } },
};
/** Насколько глубоко точки заходят в валики [от, до, радиус, радиус], м. */
const deepIn = (points, parts) => Math.max(0, ...parts.map(([a, c, r, q]) => { const A = V(...a), d = V(...c).sub(A), l = Math.max(1e-9, d.lengthSq()); let m = 0; for (const p of points) { const w = p.clone().sub(A), t = Math.max(0, Math.min(1, w.dot(d) / l)); m = Math.max(m, r + (q - r) * t - w.addScaledVector(d, -t).length()); } return m; }));
const CLINCH = { abs: 1, quadriceps: 0.9, iliacus: 1, psoas_major: 1, gluteal: 0.7, biceps: 0.5, lats: 0.4 };
/** Удар коленом: опорная нога вытянута на носок, таз вперёд. */
const KNEE = {
  yaw: 4, pitch: 15, spine: { flexion: 1 }, hip: 0.89, over: [0.05, 0.06],
  feet: { l: { x: 0.06, z: -0.12, yaw: 20, heel: 24 } }, kick: { r: { u: V(0.02, 0.8, 0.6), bend: 142, m: V(0, -1, -0.1), point: 58 } },
};
const roundKick = { low: {
  yaw: 48, roll: 14, pitch: 2, spine: { rotation: -2, side_bend: 1 }, hip: 0.885, over: [0.05, 0.02],
  feet: { l: { x: 0.05, z: 0, yaw: 62, heel: 14 } }, kick: { r: { u: V(-0.02, -0.44, 0.88), bend: 28, m: V(-1, -0.3, 0), point: 42 } },
  arms: { l: GUARD.l, r: { chest: true, at: [-0.2, -0.42, -0.12], pole: [-0.3, 0, -1], twist: -10 } },
}, mid: {
  yaw: 62, roll: 30, pitch: 4, spine: { rotation: -3, side_bend: 1 }, hip: 0.9, over: [0.05, 0.0],
  feet: { l: { x: 0.05, z: 0, yaw: 80, heel: 16 } }, kick: { r: { u: V(0.02, 0.08, 1), bend: 28, m: V(-1, 0.15, 0), point: 42 } },
  arms: { l: GUARD.l, r: { chest: true, at: [-0.25, -0.38, -0.2], pole: [-0.3, 0, -1], twist: -10 } },
} };

export const moves = {
  // Бой с тенью: лоу-кик задней ногой
  's100734': (fig, log) => { const b = fighter(fig); pose(b, roundKick.low, log); return done(b, log, { levels: KICK }); },
  // Уклон влево с кроссом: голова ушла с линии, ноги согнуты
  's100731': (fig, log) => {
    const b = fighter(fig);
    pose(b, {
      yaw: 12, pitch: 14, roll: 13, spine: { rotation: 4, side_bend: 2, flexion: 3 }, hip: 0.68, over: [0.05, -0.01],
      feet: { l: { x: 0.2, z: 0.22, yaw: 2 }, r: { x: 0.17, z: -0.3, yaw: 8, heel: 34 } },
      arms: { l: { ...GUARD.l, at: [0.09, -0.12, 0.17] }, r: { at: [-0.12, -0.06, 0.62], pole: [-0.8, -0.6, 0], twist: -80, pro: 14 } },
    }, log);
    return done(b, log, { levels: { ...BOX, quadriceps: 1, gluteal: 0.6 } });
  },
  // Шаг вперёд передней ногой
  's100736': (fig, log) => {
    const b = fighter(fig);
    pose(b, { yaw: -32, pitch: 3, spine: { flexion: 2, rotation: 1 }, hip: 0.83, over: [0, 0.03], feet: { l: { x: 0.12, z: 0.3, yaw: -12, y: 0.035, heel: -14 }, r: { x: 0.15, z: -0.27, yaw: 34, heel: 30 } }, arms: GUARD }, log);
    return done(b, log, { levels: { calves: 1, quadriceps: 0.9, gluteal: 0.5, tibialis_anterior: 0.5, deltoid_anterior: 0.4, abs: 0.35 } });
  },
  // Мах по кругу: колено вынесено к цели, голень ещё согнута
  's100799': (fig, log) => {
    const b = fighter(fig);
    pose(b, {
      yaw: 45, roll: 24, pitch: 2, spine: { rotation: -3, side_bend: 0 }, hip: 0.87, over: [0.05, 0.0],
      feet: { l: { x: 0.05, z: 0, yaw: 66, heel: 0 } }, kick: { r: { u: V(-0.55, 0.12, 0.83), bend: 98, m: V(-1, -0.25, -0.3), point: 40 } },
      arms: { l: GUARD.l, r: { ...GUARD.r, at: [-0.07, -0.1, 0.24], pole: [-1, -0.7, 0.1], pro: 12 } },
    }, log);
    return done(b, log, { levels: { ...KICK, hamstring: 0.8 } });
  },
  // Апперкот правой по мешку
  's100744': (fig, log) => {
    const b = fighter(fig);
    pose(b, UPPERCUT, log);
    const at = bagFor(gloveSkin(b, 'r'), Z, SHORT);
    clear(b, at, SHORT, log);
    return done(b, log, { levels: { ...BOX, biceps: 0.6, quadriceps: 0.7 }, gear: [GLOVES, bag(at, SHORT)] });
  },
  // Левый боковой: предплечье параллельно полу, локоть на уровне кулака
  's100743': (fig, log) => {
    const b = fighter(fig);
    pose(b, {
      yaw: -42, pitch: 2, spine: { rotation: -4 }, hip: 0.82, over: [0.0, 0.0],
      feet: { l: { x: 0.14, z: 0.2, yaw: -46, heel: 26 }, r: { x: 0.14, z: -0.24, yaw: 48 } },
      arms: { r: GUARD.r, l: { at: [0.13, -0.13, 0.45], pole: [1, 0.12, -0.1], twist: -25, pro: 8, up: 8 } },
    }, log);
    const at = bagFor(gloveSkin(b, 'l'), V(-0.62, 0, 0.78), SHORT);
    clear(b, at, SHORT, log);
    return done(b, log, { levels: { ...BOX, chest: 0.8, obliques: 0.9 }, gear: [GLOVES, bag(at, SHORT)] });
  },
  's100747': (fig, log) => {
    const b = fighter(fig);
    pose(b, roundKick.low, log);
    const at = bagFor(skin(b, /^(shin|foot|toes)\w*_r/), V(0.94, 0, 0.34), { ...LONG, from: b.joint('shin_r').lerp(b.joint('foot_r'), 0.62) });
    clear(b, at, LONG, log);
    return done(b, log, { levels: KICK, gear: [GLOVES, bag(at, LONG)] });
  },
  's100748': (fig, log) => {
    const b = fighter(fig);
    pose(b, roundKick.mid, log);
    const at = bagFor(skin(b, /^(shin|foot|toes)\w*_r/), V(0.94, 0, 0.34), { ...LONG, from: b.joint('shin_r').lerp(b.joint('foot_r'), 0.62) });
    clear(b, at, LONG, log);
    return done(b, log, { levels: KICK, gear: [GLOVES, bag(at, LONG)] });
  },
  // Прямой удар ногой: подошва толкает мешок
  's100750': (fig, log) => {
    const b = fighter(fig);
    pose(b, {
      yaw: 16, pitch: -20, spine: { flexion: 3 }, hip: 0.86, over: [0.04, -0.02],
      feet: { l: { x: 0.05, z: 0, yaw: 30, heel: 0 } }, kick: { r: { u: V(0.02, 0.06, 1), bend: 10, m: V(0, -1, 0), point: -4, toes: 22 } },
      arms: { l: { ...GUARD.l, at: [0.1, -0.12, 0.2] }, r: { ...GUARD.r, at: [-0.1, -0.13, 0.17] } },
    }, log);
    const at = bagFor(skin(b, /^(foot|toes)_r/), Z, LONG);
    clear(b, at, LONG, log);
    return done(b, log, { levels: { ...KICK, quadriceps: 1, gluteal: 0.8 }, gear: [GLOVES, bag(at, LONG)] });
  },
  // Удар локтем сверху по диагонали: рука сложена, кулак у своего уха
  's100751': (fig, log) => {
    const b = fighter(fig);
    pose(b, {
      yaw: 22, pitch: 4, spine: { rotation: 5 }, hip: 0.82, over: [0.02, 0.01],
      feet: { l: { x: 0.14, z: 0.2, yaw: 5 }, r: { x: 0.13, z: -0.24, yaw: 5, heel: 34 } },
      arms: { l: { ...GUARD.l, at: [0.13, -0.08, 0.15] }, r: { at: [-0.16, -0.035, 0.12], pole: [-0.05, -0.1, 1], twist: 0, pro: 14, up: 10 } },
    }, log);
    const at = bagFor(skin(b, /^(upper_arm|forearm)\w*_r/), V(0.1, 0, 1), SHORT);
    clear(b, at, SHORT, log);
    return done(b, log, { levels: { ...BOX, chest: 0.7 }, gear: [bag(at, SHORT)] });
  },
  // Скоростная груша: правый кулак бьёт, левый готов
  's100763': (fig, log) => {
    const b = fighter(fig);
    pose(b, {
      yaw: 6, spine: { rotation: 1 }, hip: 0.85, over: [0, 0.03], feet: { l: { x: 0.14, z: 0.08, yaw: 8 }, r: { x: 0.14, z: -0.08, yaw: 14 } },
      arms: { l: { at: [0.13, 0.0, 0.2], pole: [1, -0.55, 0.1], twist: -20, up: 6 }, r: { at: [-0.07, 0.04, 0.3], pole: [-1, -0.5, 0.1], twist: -30, up: 6 } },
    }, log);
    const F = skin(b, /^(hand|index|middle|ring|little)\w*_r/), tip = F.reduce((a, p) => (p.z > a.z ? p : a)), swing = 26, l = SPEED.stem + 0.62 * SPEED.length, a = rad(swing);
    const c = V(tip.x, tip.y, tip.z + SPEED.r - 0.003), at = [0, round(c.y + l * Math.cos(a)), round(c.z - l * Math.sin(a))].map((v, i) => (i ? v : round(c.x)));
    log(`вертлюг ${at.join(' ')}, макушка ${cm(b.joint('head').y + 0.163)}`);
    return done(b, log, { levels: { deltoid_anterior: 1, deltoid_lateral: 0.9, triceps: 0.5, biceps: 0.4, forearm: 0.5, trapezius: 0.4 }, gear: [{ kind: 'speedbag', at, swing, back: round(at[2] + 0.62) }] });
  },
  // Уивинг: глубокий нырок, корпус ушёл влево
  's100761': (fig, log) => {
    const b = fighter(fig);
    pose(b, {
      yaw: -8, pitch: 20, roll: 20, spine: { flexion: 3, side_bend: 3 }, hip: 0.5, over: [0.1, 0.03],
      feet: { l: { x: 0.24, z: 0.12, yaw: 18 }, r: { x: 0.24, z: -0.14, yaw: 28, heel: 12 } },
      arms: { l: { ...GUARD.l, at: [0.1, -0.11, 0.2] }, r: { ...GUARD.r, at: [-0.09, -0.11, 0.18] } },
    }, log);
    return done(b, log, { levels: { quadriceps: 1, gluteal: 0.9, obliques: 0.8, abs: 0.6, deltoid_anterior: 0.35, hamstring: 0.4 } });
  },
  // Двойные прыжки: высокий прыжок, шнур проходит под прямыми ногами
  's100740': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, 0.0135, 4), slant: 4 }), leg = { u: V(0, -1, 0.1), bend: 14, m: V(0, 0, -1), point: 52 }, arm = { angles: { flexion: -14, abduction: 12, rotation: 14, elbow: 58, supination: -4 } };
    pose(b, { pitch: 5, spine: { flexion: 1 }, at: [0, 1.09, 0.02], look: V(0, -0.06, 1), kick: { r: { ...leg, u: V(-0.015, -1, 0.1) }, l: { ...leg, u: V(0.015, -1, 0.1) } }, arms: { r: arm, l: arm } }, log);
    const G = { kind: 'ropestill', length: 0, r: 0.0062, grip: 0.0135, tip: 0.1, lag: rad(12) }, turn = Math.PI + G.lag, g = b.grip('r', b.world()), grip = { p: V(...g), q: new THREE.Quaternion(...g.slice(3)) }, [e0, e1] = ropeEnds({ grip }, G.tip);
    let lo = 1.5, hi = 4;
    for (let i = 0; i < 30; i++) { G.length = (lo + hi) / 2; if (Math.min(...ropeLine(e0, e1, G.length, turn, { lag: G.lag }).map((p) => p.y)) > 0.05) lo = G.length; else hi = G.length; }
    G.length = round(G.length);
    log(`шнур ${G.length} м, рукояти ${xyz(e0)}`);
    return done(b, log, { grips: 'r', levels: { calves: 1, quadriceps: 0.6, forearm: 0.7, deltoid_lateral: 0.35, abs: 0.3 }, gear: [G], tracks: { rope: [round(Math.cos(turn), 1e5), round(Math.sin(turn), 1e5)] } });
  },
  // Лапы: правый апперкот в лапу, повёрнутую вниз; вторая ждёт боковой
  's100756': (fig, log) => {
    const b = fighter(fig);
    pose(b, UPPERCUT, log);
    const w = V(0, 0.9, 0.44).normalize(), P = gloveSkin(b, 'r'), hit = P.reduce((a, p) => (p.dot(w) > a.dot(w) ? p : a)), at = hit.clone().addScaledVector(w, -0.006), side = b.joint('head').add(V(0.2, 0.05, 0.7)), A = (v) => v.toArray().map((x) => round(x));
    return done(b, log, { levels: { ...BOX, biceps: 0.6, quadriceps: 0.7 }, gear: [GLOVES, { kind: 'mitts', list: [{ at: A(at), face: A(w.clone().negate()), up: [0, 0.44, -0.9] }, { at: A(side), face: [0.75, 0, -0.66], up: [0, 1, -0.25] }] }] });
  },
  // Кросс с эспандером: шнуры идут от стойки за спиной под руками к кулакам
  's100765': (fig, log) => {
    const grip = gripFor(fig, 0.0135, 8), b = new Body(fig, { ...grip, slant: 8 });
    pose(b, {
      yaw: 16, pitch: 6, spine: { rotation: 5, flexion: 1 }, hip: 0.8, over: [0.02, 0.07],
      feet: { l: { x: 0.13, z: 0.24, yaw: 2 }, r: { x: 0.14, z: -0.28, yaw: 8, heel: 34 } },
      arms: { l: { ...GUARD.l, at: [0.11, -0.13, 0.17] }, r: { at: [-0.05, -0.13, 0.64], pole: [-0.7, -0.8, 0], twist: -78, pro: 14 } },
    }, log);
    const TAIL = [0.036, 0.05, -0.115], from = V(0, 1.2, -1.15), sh = (s) => b.joint('upper_arm_' + s), el = (s) => b.joint('forearm_' + s), r = 0.0062;
    const lines = [
      taut(b, fromGrip(b, 'r', TAIL), [el('r').add(V(-0.07, -0.08, 0)), sh('r').add(V(-0.14, -0.2, -0.05))], from.clone().add(V(-0.035, 0, 0)), r),
      taut(b, fromGrip(b, 'l', TAIL), [el('l').add(V(0.09, 0.02, 0.02)), sh('l').add(V(0.14, -0.14, -0.05))], from.clone().add(V(0.035, 0, 0)), r),
    ];
    return done(b, log, { levels: { ...BOX, chest: 0.8, triceps: 0.8 }, gear: [{ kind: 'post', x: 0, z: -1.15, r: 0.03, height: 1.5 }, { kind: 'tubes', lines, r }, { kind: 'tubegrip', r: 0.0135, tail: TAIL }] });
  },
  // Техническое вставание: опора на ладонь и дальнюю стопу, таз поднят, нога уходит назад
  's100781': (fig, log) => {
    const b = fighter(fig, 'open');
    pose(b, {
      yaw: -12, pitch: -50, roll: -42, spine: { flexion: 4, side_bend: -1 }, at: [0.03, 0.33, 0.0], look: V(0.05, 0, 1),
      feet: { l: { x: 0.17, z: 0.42, yaw: 10 }, r: { x: 0.12, z: -0.16, yaw: 25, heel: 58, pole: V(-0.55, -0.35, 1) } },
      arms: { l: { at: [0.1, -0.02, 0.27], pole: [1, -0.6, 0.5], twist: -60, pro: 10 } },
    }, log);
    onFloor(b, 'r', { at: [-0.42, -0.32], dir: [-0.8, 0, -0.6], pole: [-0.3, 0, -1] }, log);
    log(`плечо ${xyz(b.joint('upper_arm_r'))}, колено ${xyz(b.joint('shin_r'))}`);
    return done(b, log, { levels: { quadriceps: 1, gluteal: 1, abs: 0.7, obliques: 0.7, triceps: 0.5, deltoid_posterior: 0.5 } });
  },
  // Проход в ноги: глубокий шаг, колено задней ноги у самого пола, руки вытянуты к ногам соперника
  's100786': (fig, log) => {
    const b = fighter(fig, 'open'), arm = { chest: true, at: [0.03, -0.2, 0.44], pole: [-0.7, -0.8, 0], twist: 20, pro: 14 };
    pose(b, {
      pitch: 16, spine: { flexion: 1 }, at: [0, 0.46, 0], look: V(0, 0.02, 1),
      feet: { l: { x: 0.11, z: 0.36, yaw: 4 }, r: { x: 0.12, z: -0.5, yaw: 4, heel: 58 } }, arms: { r: arm, l: { ...arm, at: [-0.03, -0.2, 0.44], pole: [0.7, -0.8, 0] } },
    }, log);
    log(`колено ${xyz(b.joint('shin_r'))}`);
    return done(b, log, { levels: { quadriceps: 1, gluteal: 0.9, hamstring: 0.6, calves: 0.35, lower_back: 0.35 } });
  },
  // Колено в клинче: руки обхватили мешок, бедро опорной ноги вытянуто
  's100749': (fig, log) => {
    const b = fighter(fig, 'open'), size = { ...LONG, r: 0.15 };
    pose(b, KNEE);
    const at = bagFor(skin(b, /^(thigh|shin)\w*_r/), Z, size), y = b.joint('head').y - 0.02;
    pose(b, { ...KNEE, arms: { r: { at: [-0.2, 0, 0.3], pole: [-1, -0.5, 0], pro: 18 }, l: { at: [0.2, 0, 0.3], pole: [1, -0.5, 0], pro: 18 } } }, log);
    around(b, 'r', { c: at, r: size.r, y: y - 0.05, a: 18, pole: [-1, -0.5, 0] }, log);
    around(b, 'l', { c: at, r: size.r, y: y + 0.05, a: 18, pole: [1, -0.5, 0] }, log);
    clear(b, at, size, log);
    return done(b, log, { levels: CLINCH, gear: [bag(at, size)] });
  },
  // Тайский клинч: ладони за шеей тренажёра-торса, предплечья лежат над его плечами, колено в корпус
  's100803': (fig, log) => {
    const b = fighter(fig, 'open');
    pose(b, KNEE);
    const [x, z] = bagFor(skin(b, /^(thigh|shin)\w*_r/), Z, { r: 0.135 }), y = 1.5, arm = (k) => ({ at: [k * 0.14, 0.02, 0.3], pole: [k, -0.55, -0.2], pro: 18, up: 12 });
    pose(b, { ...KNEE, arms: { r: arm(-1), l: arm(1) } }, log);
    const hold = { c: [x, z], r: 0.062, a: 24, tip: 0.1, curl: [38, 34, 20] };
    around(b, 'r', { ...hold, y: y - 0.045, pole: [-1, -0.55, -0.2] }, log);
    around(b, 'l', { ...hold, y: y + 0.045, pole: [1, -0.55, -0.2] }, log);
    const slope = (k) => [[x + k * 0.04, 1.31, z], [x + k * 0.14, 1.26, z], 0.066, 0.06];
    const parts = [[[x, 0.86, z], [x, 1.08, z], 0.122, 0.135], [[x - 0.05, 1.21, z], [x + 0.05, 1.21, z], 0.122, 0.122], slope(-1), slope(1), [[x, 1.31, z], [x, 1.55, z], 0.066, 0.056]], head = [x, 1.645, z - 0.015, 0.096];
    for (const re of ['(forearm|radius)', 'upper_arm', '(hand|index|middle|ring|little|thumb)', '(spine|head|neck)', '(thigh|shin|foot|toes)']) for (const s of ['r', 'l']) log(`${re} ${s} в торсе на ${(deepIn(skin(b, new RegExp(`^${re}\\w*${/spine/.test(re) ? '' : `_${s}`}`)), [...parts, [head.slice(0, 3), head.slice(0, 3), head[3], head[3]]]) * 1000).toFixed(0)} мм`);
    return done(b, log, { levels: CLINCH, gear: [{ kind: 'dummy', parts, head, base: [x, 0.79, z] }] });
  },
  // Бросок через бедро: манекен лежит животом на пояснице, правая рука обхватила его спину, левая тянет за руку
  's100791': (fig, log) => {
    const b = fighter(fig);
    pose(b, {
      yaw: 10, pitch: 50, roll: 0, spine: { flexion: 4, rotation: 5 }, hip: 0.72, over: [0, 0.07], look: V(0.35, -0.25, 1),
      feet: { l: { x: 0.17, z: 0.02, yaw: 12 }, r: { x: 0.17, z: -0.02, yaw: 12 } },
      arms: { l: { at: [0.12, -0.3, 0.2], pole: [1, -0.2, -0.3], twist: -60 }, r: { at: [-0.3, -0.2, 0.2], pole: [-1, 0.2, 0], twist: -30 } },
    }, log);
    // манекен: ось от таза к голове, belly — куда смотрит живот
    const up = V(-0.84, -0.22, 0.5).normalize(), belly = V(0, -1, 0.25).addScaledVector(up, 0).normalize();
    belly.addScaledVector(up, -belly.dot(up)).normalize();
    const side = up.clone().cross(belly), P = (u, f = 0, l = 0) => V(0, 0, 0).addScaledVector(up, u).addScaledVector(belly, f).addScaledVector(side, l);
    const legs = (k) => { const hip = P(-0.02, 0, k * 0.09), knee = hip.clone().add(P(-0.36, 0.1 * (k > 0 ? 1 : -0.4), k * 0.06)), foot = knee.clone().add(P(-0.36, -0.06, k * 0.02)); return [[hip, knee, 0.082, 0.056], [knee, foot, 0.056, 0.042], [foot, foot.clone().add(P(-0.03, 0.12, 0)), 0.042, 0.034]]; };
    const body = [[P(0, 0, -0.05), P(0, 0, 0.05), 0.105, 0.105], [P(0, 0), P(0.3, 0), 0.115, 0.125], [P(0.34, 0, -0.1), P(0.34, 0, 0.1), 0.1, 0.1], [P(0.4), P(0.54), 0.056, 0.05], ...legs(1), ...legs(-1)];
    const S = skin(b, /^(spine|pelvis|scapula|thigh)/), gap = (o) => Math.min(...S.map((p) => Math.min(...body.map(([a, c, r, q]) => { const d = c.clone().sub(a), w = p.clone().sub(o).sub(a), t = Math.max(0, Math.min(1, w.dot(d) / Math.max(1e-9, d.lengthSq()))); return w.addScaledVector(d, -t).length() - (r + (q - r) * t); }))));
    const hips = b.hips(), start = hips.clone().add(V(0.12, 0, -0.1)); // над поясницей
    let lo = 0, hi = 1;
    for (let y = 1; y > 0; y -= 0.01) if (gap(start.clone().setY(hips.y + y)) < -0.012) { lo = y; hi = y + 0.01; break; }
    const o = start.setY(hips.y + (lo + hi) / 2), W = (v) => v.clone().add(o), A = (v) => v.toArray().map((x) => round(x));
    log(`манекен: таз ${xyz(o)}, шея ${xyz(W(P(0.47)))}, плечи ${xyz(W(P(0.34, 0, -0.17)))} и ${xyz(W(P(0.34, 0, 0.17)))}, side ${xyz(side)}, плечо человека ${xyz(b.joint('upper_arm_r'))} и ${xyz(b.joint('upper_arm_l'))}`);
    // руки манекена: одну тянет левая рука, другая свисает
    const near = W(P(0.34, 0, 0.17)), far = W(P(0.34, 0, -0.17)), hold = b.joint('head').add(V(-0.1, -0.42, 0.06)), elbow = near.clone().lerp(hold, 0.5).add(V(-0.2, -0.08, 0.0));
    const arms = [[near, elbow, 0.055, 0.042], [elbow, hold.clone().add(hold.clone().sub(elbow).setLength(0.09)), 0.042, 0.031], [far, far.clone().add(V(-0.06, -0.24, -0.03)), 0.055, 0.042], [far.clone().add(V(-0.06, -0.24, -0.03)), far.clone().add(V(-0.02, -0.48, 0)), 0.042, 0.031]];
    const G = gripFor(fig, 0.032, 6), way = hold.clone().sub(elbow).normalize();
    b.grasp({ ...G, slant: 6 }, ['l']);
    const best = (tries) => tries.map((f) => { const r = f(); return { r, a: { ...b.arm.l }, c: { ...b.arm.r } }; }).sort((x, y) => x.r.sum - y.r.sum)[0];
    const l = best([-150, -90, -30, 30].flatMap((twist) => [1, -1].map((k) => () => {
      b.aimAt('l', hold.clone().add(V(0.05, 0.08, 0)), V(1, -0.1, -0.2), twist);
      const r = b.reach('l', (h) => [at(h.hold, hold), along(h.dir, way.clone().multiplyScalar(k), 30)], { iters: 200 });
      return { ...r, sum: r.error };
    })));
    b.arm.l = l.a;
    // правая рука обхватила его спину: ладонь лежит между лопаток
    const H = openHand(fig, { spread: -3, curl: [16, 20, 12], thumb: LOOSE.thumb }), n = V(0.1, 1, 0.3).addScaledVector(up, 0).normalize();
    n.addScaledVector(up, -n.dot(up)).normalize();
    const over = V(-0.35, 0, -0.9), palm = W(P(0.27)).addScaledVector(n, 0.124 + H.lift - 0.004).addScaledVector(over.clone().addScaledVector(n, -over.dot(n)).normalize(), -0.07);
    b.fingers.r = H.fingers;
    const f = best([-150, -90, -30, 30].flatMap((twist) => [V(-0.8, 0.6, 0.6), V(-0.3, 1, 0.3), V(-0.6, -0.3, 1)].map((pole) => () => { b.aimAt('r', palm, pole, twist); const r = planted(b, 'r', { p: palm, q: H.turn(n, over), wrist: 0 }, { iters: 200 }); return { ...r, sum: r.error + r.tilt }; })));
    b.arm.r = f.c;
    log(`левая держит руку: ошибка ${l.r.error.toFixed(1)}, правая на спине: ${f.r.error.toFixed(1)}, довёрнута ${f.r.tilt.toFixed(0)}°, локти ${b.arm.l.elbow.toFixed(0)} ${b.arm.r.elbow.toFixed(0)}, кисть ${b.text('l')}`);
    const parts = [...body.map((k) => [W(k[0]), W(k[1]), k[2], k[3]]), ...arms].map(([a, c, r, q]) => [A(a), A(c), r, q]);
    const head = [...A(W(P(0.63, 0.02))), 0.098];
    return done(b, log, { levels: { gluteal: 1, quadriceps: 0.8, lats: 0.8, lower_back: 0.7, obliques: 0.6, hamstring: 0.5, biceps: 0.4 }, gear: [{ kind: 'dummy', parts, head }] });
  },
};
