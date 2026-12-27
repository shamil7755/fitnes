// Бой с тенью: удары, защита, шаги, уклоны и нырки, спарринг. Стойка и удары — lib/boxing.mjs, шаги и удар ногой — lib/boxshadow.mjs.
import * as THREE from 'three';
import { Body, CROSS, JAB, PUNCH, SIDES, V, alive, arm, back, ball, beats, between, bout, cm, curve, ease, fighter, floorFoot, home, hump, lerp, march, mirrored, mix, omit, pick, place, pose, round, skin, stance, strike, toSegment, xyz } from './lib/boxshadow.mjs';
import { armBetween, armShape, curling, lean, liftsText, matGear, onMat, report, swingArm } from './lib/boxshadow-floor.mjs';
import { tempo } from './lib/kit.mjs';
import { openHand } from './lib/hands.mjs';
import { FPS, leap, loop } from './lib/jumps-air.mjs';
import { gripFor } from './lib/grip.mjs';
import { apart, clock, gloveAt, gloves, headShape, rival, toWorld } from './lib/boxshadow-rival.mjs';

/** Рукоять килограммовой гантели, радиус. */
const HANDLE = 0.0135;
/** Боец с лёгкими гантелями в кулаках. */
const armed = (fig, log) => new Body(fig, { ...gripFor(fig, HANDLE, 8, log), slant: 8 });
/** Стойка с гантелями: кулаки чуть дальше друг от друга и от лица, чтобы гантели не касались ни подбородка, ни друг друга. */
const loaded = (b) => pose(stance(b), { arms: { l: { at: [0.13, -0.125, 0.25] }, r: { at: [-0.106, -0.112, 0.2] } } });
const bells = (b, frames) => SIDES.map((hand) => ({ kind: 'lightbell', kg: 1, r: HANDLE, spin: b.upright(hand, frames[0].world), hand }));
/** Место и поворот сустава из его матрицы: точка — в p, поворот — четыре числа. */
const gripQ = (m, p) => { const q = new THREE.Quaternion(); m.decompose(p, q, V(1, 1, 1)); return q.toArray().map((v) => round(v, 1e5)); };
/** Прямые без жёсткого разгибания: локоть в конце удара чуть согнут. */
const LEFT = pose(JAB, { arms: { l: { at: [0.02, -0.1, 0.61] } } }), RIGHT = pose(CROSS, { arms: { r: { at: [-0.03, -0.1, 0.565] } } });
/** Стойка, в которой левая рука ещё прикрывает лицо так, как во время удара правой: из неё сразу бьёт левая. */
const after = (S) => pose(S, { arms: { l: { at: CROSS.arms.l.at } } });

// ---------- уходы с линии удара: добавка к стойке ----------
/** Нырок влево: колени сгибаются, голова уходит вниз и в сторону. */
const DUCK = { yaw: -6, turn: 2, pitch: 17, roll: 11, side: 1.5, flex: 3, hip: 0.645, cx: 0.075, cz: 0.02, look: [0, 0.02, 1], feet: { l: { yaw: -12 }, r: { yaw: 24, heel: 32 } } };
/** Уклон вправо: вес на задней ноге, левое плечо впереди, а кулак ещё дальше: иначе локоть сложился бы сильнее, чем может. */
const SLIP = { yaw: -44, turn: -2, pitch: 12, roll: -10, side: -1.8, flex: 3, hip: 0.72, cx: -0.09, cz: -0.02, feet: { r: { heel: 12, yaw: 42 } }, arms: { l: { at: [0.095, -0.045, 0.32] } } };

/** Стойка для ныряния из стороны в сторону: стопы шире и почти на одной линии, корпус развёрнут меньше. */
const wide = (b) => pose(stance(b), { yaw: -14, flex: 2.5, turn: 0, feet: { l: { ...ball(b, { x: 0.205, z: 0.12, yaw: -2 }), yaw: -2 }, r: { ...ball(b, { x: 0.225, z: -0.2, yaw: 32 }), yaw: 32, heel: 14 } } });
/** Кожа головы, кулаков, корпуса: что не должно задеть верёвку или мяч. */
const parts = (b) => ({ голова: skin(b, 'голова', /^(head|neck)/), руки: skin(b, 'руки', /^(forearm|radius|hand|index|middle|ring|little|thumb)/), плечи: skin(b, 'плечи', /^(upper_arm|clavicle|scapula|spine)/) });

export const moves = {
  // Прямые с гантелями по килограмму: спокойный темп, локоть в конце удара остаётся согнутым; цикл начинается с кросса
  'n100733': (fig, log) => {
    const b = armed(fig, log), S = loaded(b), T = 4.4;
    const jab = pose(JAB, { arms: { l: { at: [0.02, -0.1, 0.605], up: 4, twist: -105 } } }), cross = pose(CROSS, { arms: { r: { at: [-0.04, -0.1, 0.555], up: 4, twist: -105 }, l: { at: [0.135, -0.122, 0.18] } } });
    return bout(b, log, {
      T, base: S, levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, triceps: 0.8, obliques: 0.35, abs: 0.3, chest: 0.3, forearm: 0.3, quadriceps: 0.25, calves: 0.25 }, grips: 'rl', gear: (frames) => bells(b, frames),
      phases: beats([['top', 0.14], ['down', 0.86], ['touch', 0.35], ['up', 0.9], ['top', 0.12], ['down', 0.78], ['touch', 0.2], ['up', 1.05]]),
      keys: [
        [0, cross], [0.14, cross], ...home(S, cross, 0.93), [1.2, { hip: S.hip - 0.01 }],
        ...strike(S, jab, 'l', 1.35, 2.25, 0.12), ...home(S, jab, 3.08), ...strike(S, cross, 'r', 3.32, T, 0).slice(0, -2),
      ],
    });
  },

  // Блок предплечьем слева и ответ, потом локоть закрывает правый бок и снова ответ; цикл начинается с блока
  'n100735': (fig, log) => {
    const b = fighter(fig), S = stance(b), T = 5.5;
    const HIGH = { yaw: -27, pitch: 11, roll: 3, flex: 4, turn: -1, side: 1, hip: 0.77, cx: 0.0, cz: 0.0, look: [0, -0.08, 1], arms: { l: { at: [0.105, 0.01, 0.2], pole: [0.15, -1, 0.35], twist: 60, dev: 0, pro: 10, up: 12 }, r: { at: [-0.085, -0.07, 0.175], pole: [-0.3, -1, 0.1], up: 9 } }, feet: { r: { heel: 24 } } };
    const LOW = { yaw: -15, pitch: 11, roll: -8, flex: 4, turn: 1, side: -3, hip: 0.745, cx: -0.05, cz: -0.01, look: [0, -0.06, 1], arms: { r: { at: [-0.12, -0.185, 0.115], pole: [-0.12, -1, -0.25], twist: 50, dev: 0, pro: 6, up: -4 }, l: { at: [0.1, -0.11, 0.2], up: 8 } }, feet: { r: { heel: 16 } } };
    return bout(b, log, {
      T, base: S, levels: { ...PUNCH, deltoid_lateral: 0.8, obliques: 0.8, abs: 0.8, triceps: 0.35, quadriceps: 0.3, calves: 0.3 },
      phases: beats([['touch', 0.22], ['up', 1.33], ['down', 1.2], ['touch', 0.2], ['up', 1.3], ['down', 1.25]]),
      keys: [
        [0, HIGH], [0.2, HIGH], ...strike(S, RIGHT, 'r', 0.2, 0.86, 0.05, true), [0.86, { arms: { l: omit(S.arms.l, 'at') } }],
        ...strike(after(S), LEFT, 'l', 0.93, 1.5, 0.05, true), arm(S, 'r', 1.4), [1.5, { feet: { l: { yaw: S.feet.l.yaw } } }], ...home(S, LEFT, 2.02),
        [2.3, back(S, LOW)], [2.75, LOW], [2.93, LOW], ...strike(pose(S, { arms: { l: { at: LOW.arms.l.at } } }), LEFT, 'l', 2.93, 3.48, 0.05, true),
        [3.42, { arms: { r: omit(S.arms.r, 'at') } }], ...strike(S, RIGHT, 'r', 3.42, 4.18, 0.05, true), arm(S, 'l', 4.05), ...home(S, RIGHT, 4.7),
        [5.02, back(S, HIGH)], [T, HIGH],
      ],
    });
  },

  // Джеб и кросс, потом удар голенью по ногам с задней ноги; цикл начинается с удара ногой
  'n100734': (fig, log) => {
    const b = fighter(fig), T = 4.2, S = { ...stance(b), kick: { r: { k: 0, el: 8, az: -8, bend: 58, side: 12, point: 34, toes: 0 } } };
    // центр тяжести — над опорной стопой, когда она уже развёрнута
    const a = floorFoot(b, 'l', { ...S.feet.l, yaw: 62, heel: 12 }).p, on = { cx: a.x + 0.005, cz: a.z + 0.025 };
    const HIT = { yaw: 46, pitch: 2, roll: 13, turn: -2, side: 1, hip: 0.885, ...on, look: [0, -0.1, 1], feet: { l: { yaw: 62, heel: 12 } }, kick: { r: { k: 1, el: 60, az: 6, bend: 26, side: 84, point: 42 } }, arms: { l: { at: [0.1, -0.12, 0.2] }, r: { at: [-0.065, -0.105, 0.285], pole: [-0.8, -0.9, 0] } } };
    const THRU = pose(HIT, { yaw: 52, feet: { l: { yaw: 65 } }, kick: { r: { az: 20, el: 58, bend: 34 } } }), low = { k: 0, el: 8, az: -8, bend: 58, side: 12, point: 34 };
    log(`опорный голеностоп ${xyz(a)}`);
    return bout(b, log, {
      T, base: S, levels: { quadriceps: 1, gluteal: 0.8, gluteus_medius: 0.8, obliques: 0.8, abs: 0.8, hamstring: 0.3, calves: 0.35, front_deltoids: 0.35 },
      phases: beats([['top', 0.12], ['down', 1.08], ['up', 1.8], ['touch', 0.2], ['up', 1]]),
      keys: [
        [0, HIT], [0.1, THRU], [0.38, { yaw: 30, roll: 10, hip: 0.872, feet: { l: { yaw: 44 } }, kick: { r: { el: 48, az: -8, bend: 88, side: 48, point: 34 } } }],
        [0.66, { yaw: 2, roll: 4, hip: 0.85, cx: on.cx * 0.5, cz: 0.13, feet: { l: { yaw: 6, heel: 4 }, r: { heel: 34 } }, kick: { r: { k: 0.42, el: 24, az: -10, bend: 76, side: 22 } } }],
        [0.92, { kick: { r: low } }], [0.96, omit(back(S, HIT), 'kick', 'feet')], [0.96, { feet: { l: S.feet.l } }], [1.04, { feet: { r: { heel: S.feet.r.heel, yaw: S.feet.r.yaw } } }], [1.14, { hip: S.hip - 0.012 }],
        ...strike(S, LEFT, 'l', 1.25, 1.82, 0.05), arm(S, 'l', 2.25), ...strike(S, RIGHT, 'r', 2.2, 2.85, 0.05), [3.3, { arms: { r: { ...S.arms.r, at: [-0.1, -0.085, 0.262] } } }],
        // вес уходит на переднюю ногу, она разворачивается пяткой к цели; задняя нога идёт коленом вперёд
        [3.05, { kick: { r: low } }], [3.12, { yaw: 14, roll: 1, hip: 0.82, cx: a.x * 0.6, cz: 0.13, feet: { l: { yaw: 2, heel: 3 }, r: { yaw: 0, heel: 48 } } }],
        [3.38, { kick: { r: { k: 0.55, el: 16, az: -8, bend: 74, side: 18, point: 34 } } }], [3.5, { yaw: 22, roll: 6, hip: 0.862, ...on, look: S.look, feet: { l: { yaw: 28, heel: 8 } } }],
        [3.62, { kick: { r: { k: 1, el: 36, az: -12, bend: 92, side: 38, point: 34 } } }], [3.9, { yaw: 34, roll: 11, hip: 0.876, feet: { l: { yaw: 47 } }, kick: { r: { el: 56, az: -15, bend: 86, side: 64, point: 37 } } }],
      ],
    });
  },

  // Нырок влево и серия из него, потом уклон вправо и снова серия; цикл начинается с нырка
  'n100731': (fig, log) => {
    const b = fighter(fig), S = stance(b), T = 6.4;
    return bout(b, log, {
      T, base: S, levels: { quadriceps: 1, abs: 0.8, obliques: 0.8, gluteal: 0.35, calves: 0.3, front_deltoids: 0.35, triceps: 0.3 },
      phases: beats([['touch', 0.12], ['up', 1.73], ['down', 1.2], ['touch', 0.1], ['up', 1.7], ['down', 1.55]]),
      keys: [
        [0, DUCK], [0.1, DUCK], ...strike(S, LEFT, 'l', 0.1, 0.8, 0.05, true), [0.8, { ...pick(S, 'roll', 'side', 'flex', 'look'), feet: { l: { yaw: S.feet.l.yaw }, r: { yaw: S.feet.r.yaw } } }], arm(S, 'l', 1.28), ...strike(S, RIGHT, 'r', 1.14, 1.8, 0.05), arm(S, 'r', 2.25), ...home(S, RIGHT, 2.25),
        [2.52, back(S, SLIP)], [3.05, SLIP], [3.14, SLIP], ...strike(pose(S, pick(SLIP, 'arms')), LEFT, 'l', 3.14, 3.78, 0.05, true), [3.78, { ...pick(S, 'roll', 'side', 'flex'), feet: { r: { yaw: S.feet.r.yaw } } }], arm(S, 'l', 4.25), ...strike(S, RIGHT, 'r', 4.12, 4.78, 0.05), ...home(S, RIGHT, 5.24),
        [5.5, back(S, DUCK)],
      ],
    });
  },

  // Руки с гантелями у лица: держим, опускаем вдоль тела и поднимаем снова
  'n100795': (fig, log) => {
    const b = armed(fig, log), S = loaded(b), T = 7.2, w = (2 * Math.PI) / 3.6;
    const DOWN = { pitch: 2, hip: 0.85, look: [0, -0.02, 1], arms: { l: { at: [0.262, -0.612, 0.045], pole: [0.5, 0, -1], twist: 20, dev: 0, pro: 0, up: 0 }, r: { at: [-0.24, -0.615, 0.0], pole: [-0.5, 0, -1], twist: 20, dev: 0, pro: 0, up: 0 } } };
    const MID = { arms: { l: { at: [0.2, -0.42, 0.24], pole: [0.6, -0.7, -0.4] }, r: { at: [-0.2, -0.42, 0.2], pole: [-0.6, -0.7, -0.4] } } };
    return bout(b, log, {
      T, base: S, levels: { deltoid_anterior: 1, deltoid_lateral: 0.9, trapezius: 0.8, biceps: 0.35, forearm: 0.3, quadriceps: 0.2, calves: 0.25 }, grips: 'rl', gear: (frames) => bells(b, frames),
      phases: beats([['hold', 3.6], ['down', 1.5], ['touch', 0.5], ['up', 1.6]]), every: 12,
      keys: [[0, back(S, DOWN)], [3.6, back(S, DOWN)], [4.3, MID], [5.1, DOWN], [5.6, DOWN], [6.4, MID]],
      edit: (p, t) => { const k = 1 - ease(t, 3.3, 3.9) + ease(t, 6.9, 7.2); p.hip += 0.006 * Math.sin(w * t) * k; p.cx += 0.008 * Math.sin((w * t) / 2 + 0.4) * k; p.flex += 0.5 * Math.sin(w * t) * k; for (const s of SIDES) p.arms[s].at[1] += 0.004 * Math.sin(w * t) * k; },
    });
  },

  // По кругу влево лицом к сопернику: пять приставных шагов, шаг вперёд с джебом и шаг назад — и так три раза за круг
  'n100732': (fig, log) => {
    const b = fighter(fig), S = stance(b), LAP = 38 / 12, T = 3 * LAP, R = 0.74, IN = 0.54, place = (r, a) => [r * Math.sin(a), -r * Math.cos(a), (-a * 180) / Math.PI], list = [];
    for (let n = 0; n < 3; n++) {
      const a0 = (n * 2 * Math.PI) / 3, t0 = n * LAP;
      list.push({ t: t0 + 0.08, d: 0.5, to: place(R, a0), first: 'r', push: 4 });
      for (let i = 0; i < 5; i++) list.push({ t: t0 + 0.6 + i * 0.41, d: 0.41, to: place(R, a0 + ((i + 1) * Math.PI) / 7.5), first: 'l' });
      list.push({ t: t0 + LAP - 0.5, d: 0.52, to: place(IN, a0 + (2 * Math.PI) / 3), first: 'l', push: 14, shares: [0, 0.5, 0.36, 0.86], toe: 8 });
    }
    const go = march(S, T, list, { start: place(IN, 0), lift: 0.03, push: 8 });
    return bout(b, log, {
      T, lap: LAP, base: S, fps: 24, every: 17, levels: { calves: 1, soleus: 0.8, quadriceps: 0.8, gluteal: 0.35, front_deltoids: 0.35, triceps: 0.3, obliques: 0.3 },
      phases: beats([0, 1, 2].flatMap(() => [['top', 0.1], ['down', 0.5], ['touch', 2], ['up', LAP - 2.6]])), walk: go, gear: () => [{ kind: 'boutring', r: R }],
      keys: [[0, omit(LEFT, 'cx', 'cz')], [0.06, omit(LEFT, 'cx', 'cz')], ...home(S, omit(LEFT, 'cx', 'cz'), 0.5), ...strike(S, omit(LEFT, 'cx', 'cz'), 'l', LAP - 0.62, LAP, 0).slice(0, -2)],
    });
  },

  // Приставные шаги: три влево, три вправо; первой шагает стопа со стороны движения
  'n100737': (fig, log) => {
    const b = fighter(fig), S = stance(b), T = 4.2, D = 0.24, list = [];
    for (let i = 0; i < 3; i++) list.push({ t: 0.05 + i * 0.6, d: 0.6, to: [(i - 0.5) * D, 0, 0], first: 'l' }, { t: 2.15 + i * 0.6, d: 0.6, to: [(0.5 - i) * D, 0, 0], first: 'r' });
    list.sort((p, q) => p.t - q.t);
    const go = march(S, T, list, { start: [-1.5 * D, 0, 0], lift: 0.035 });
    return bout(b, log, { T, base: S, every: 9, levels: { abductors: 1, calves: 0.8, soleus: 0.8, quadriceps: 0.35, gluteus_medius: 0.35 }, phases: beats([['up', 1.95], ['touch', 0.15], ['down', 1.95], ['touch', 0.15]]), walk: (t) => go(t + 0.2), edit: (p, t) => alive(p, t, T, 6, go(t + 0.2).mid) });
  },

  // Два коротких шага вперёд и два назад: вперёд первой идёт передняя стопа, назад — задняя
  'n100736': (fig, log) => {
    const b = fighter(fig), S = stance(b), T = 3.2, D = 0.26, list = [0, 1].flatMap((i) => [{ t: 0.05 + i * 0.72, d: 0.68, to: [0, (i + 1) * D, 0], first: 'l', toe: 16 }, { t: 1.65 + i * 0.72, d: 0.68, to: [0, (1 - i) * D, 0], first: 'r', push: -2 }]).sort((p, q) => p.t - q.t);
    const go = march(S, T, list, { lift: 0.035, push: 16 });
    return bout(b, log, { T, base: S, every: 6, levels: { calves: 1, soleus: 0.9, quadriceps: 0.8, gluteal: 0.35, tibialis_anterior: 0.3 }, phases: beats([['up', 1.45], ['touch', 0.15], ['down', 1.45], ['touch', 0.15]]), walk: (t) => go(t + 0.2), edit: (p, t) => alive(p, t, T, 4, go(t + 0.2).mid) });
  },

  // Мелкие подскоки на носках, смена ног в прыжке и обратно, короткий выпад вперёд; цикл начинается в воздухе
  'n100738': (fig, log) => {
    const b = fighter(fig), S = pose(stance(b), { hip: 0.845, feet: { l: { heel: 10 } } }), M = mirrored(S), T = 148 / 30, TOP = 0.85, DIP = 0.038;
    // [отрыв, сколько секунд в воздухе]; во втором и четвёртом прыжке повыше стопы меняются местами
    const air = [[-0.05, 0.1], [0.3833, 0.1], [0.8167, 0.1], [1.22, 0.2], [1.77, 0.1], [2.2033, 0.1], [2.62, 0.2], [3.14, 0.1], [4.45, 0.1]], CH = [air[3], air[6]], OUT = [3.3, 3.54], BACK = [3.84, 4.08];
    const low = air.slice(1).flatMap(([t], i) => { const land = air[i][0] + air[i][1]; return i === 7 ? [[3.6, 0.742], [3.72, 0.742], [4.14, TOP - 0.02], [4.31, TOP - DIP]] : [[(land + t) / 2, TOP - DIP * (i === 2 || i === 5 ? 1.5 : 1)]]; });
    const y = curve([...air.flatMap(([t, a]) => leap(t, a, TOP, TOP)), ...low, [(air[8][0] + air[8][1] + T - 0.05) / 2, TOP - DIP]].sort((p, q) => p[0] - q[0]), T);
    return bout(b, log, {
      T, base: S, every: 6, levels: { calves: 1, soleus: 1, quadriceps: 0.35, gluteal: 0.35, abs: 0.2, tibialis_anterior: 0.3 },
      phases: beats([['touch', 1.15], ['up', 0.35], ['touch', 1.05], ['up', 0.35], ['touch', 0.36], ['down', 0.9], ['touch', T - 4.16]]),
      edit: (p, t) => {
        const turnOver = (pad) => ease(t, CH[0][0] - pad, CH[0][0] + CH[0][1] + pad) - ease(t, CH[1][0] - pad, CH[1][0] + CH[1][1] + pad), body = turnOver(0.08), step = turnOver(-0.01), go = ease(t, ...OUT) - ease(t, ...BACK), push = ease(t, 3.3, 3.62) - ease(t, 3.78, 4.12);
        mix(p, between(S, M, body));
        for (const s of SIDES) p.feet[s] = between(S.feet[s], M.feet[s], step);
        const h = y(t), off = (x) => 1.35 * Math.max(0, y(x) - TOP), fly = (off(t - 1 / FPS) + 2 * off(t) + off(t + 1 / FPS)) / 4, press = Math.min(1, Math.max(0, (TOP - h) / DIP)), side = CH.some(([a, d]) => t > a && t < a + d) ? 0.02 : 0;
        p.hip = h;
        for (const s of SIDES) { p.feet[s].heel = lerp(30, 9, Math.min(1, press)) + (s === 'r' ? 8 : 0) * (1 - body) + (s === 'l' ? 8 : 0) * body; p.feet[s].up = fly; p.feet[s].x += side * hump((t - (t < 2 ? CH[0][0] : CH[1][0])) / 0.2); }
        // выпад: передняя стопа уходит вперёд, задняя толкает носком
        p.feet.l.z += 0.27 * go; p.feet.l.up += 0.05 * (hump((t - OUT[0]) / (OUT[1] - OUT[0])) + hump((t - BACK[0]) / (BACK[1] - BACK[0]))); p.feet.l.heel = lerp(p.feet.l.heel, 0, push);
        p.feet.r.heel = lerp(p.feet.r.heel, 46, push); p.cz += 0.155 * push; p.pitch += 3 * push;
      },
    });
  },

  // Голова рисует лежащую восьмёрку: вниз-влево, вверх, через середину, вниз-вправо, вверх; цикл начинается с левого нырка
  'n100761': (fig, log) => {
    const b = fighter(fig), S = wide(b), T = 3.6, path = [];
    const res = bout(b, log, {
      T, base: S, every: 9, levels: { quadriceps: 1, gluteal: 0.8, abs: 0.8, obliques: 0.8, calves: 0.35, abductors: 0.3, lower_back: 0.25 },
      phases: beats([0, 1].flatMap(() => [['touch', 0.1], ['up', 0.7], ['top', 0.1], ['down', 0.9]])),
      edit: (p, t) => {
        const a = 2 * Math.PI * (t / T + 0.125), x = Math.sin(a), y = -Math.sin(2 * a), low = (1 - y) / 2; // x — влево, y — вверх
        Object.assign(p, { roll: 13 * x, side: 1.5 * x, cx: 0.085 * x, yaw: S.yaw + 9 * x, turn: 1.5 * x, hip: 0.705 + 0.11 * y, pitch: 5 + 14 * low, cz: 0.01 + 0.015 * low, look: [0, 0.02 * low, 1] });
        p.feet.r.heel = 14 + 14 * low; p.feet.l.heel = 5 * low;
      },
      more: (t) => { path[Math.round(t * FPS)] = b.joint('head'); return {}; },
    });
    log(`голова: влево-вправо от ${cm(Math.min(...path.map((p) => p.x)))} до ${cm(Math.max(...path.map((p) => p.x)))}, вверх-вниз от ${cm(Math.min(...path.map((p) => p.y)))} до ${cm(Math.max(...path.map((p) => p.y)))} см; ${path.filter((_, i) => i % 9 === 0).map((p) => `${cm(p.x)}/${cm(p.y)}`).join(' ')}`);
    return res;
  },

  // Верёвка натянута вдоль взгляда на высоте плеч: присесть, провести голову под ней, встать с другой стороны; цикл начинается под верёвкой
  'n100760': (fig, log) => {
    const b = fighter(fig), S = wide(b), T = 4.4, ROPE = 1.42, near = [], line = [V(0, ROPE, -0.9), V(0, ROPE, 0.9)];
    const res = bout(b, log, {
      T, base: S, every: 11, levels: { quadriceps: 1, gluteal: 0.9, hamstring: 0.3, calves: 0.35, abs: 0.35, lower_back: 0.3 }, gear: () => [{ kind: 'duckline', y: ROPE, half: 0.86 }],
      phases: beats([0, 1].flatMap(() => [['touch', 0.25], ['up', 0.75], ['top', 0.2], ['down', 0.75], ['touch', 0.25]])),
      edit: (p, t) => {
        const half = T / 2, n = Math.floor(t / half + 0.5), a = t - n * half, way = n % 2 ? -1 : 1, x = way * (1 - 2 * ease(a, -0.56, 0.56)), low = ease(a, -0.98, -0.26) - ease(a, 0.26, 0.98);
        Object.assign(p, { roll: 5 * x, side: 0.8 * x, cx: 0.125 * x, yaw: S.yaw + 5 * x, hip: 0.8 - 0.2 * low, pitch: 5 + 21 * low, flex: 2.5, cz: 0.01 + 0.02 * low, look: [0, 0.03 * low, 1] });
        p.feet.r.heel = 14 + 16 * low; p.feet.l.heel = 7 * low;
      },
      more: (t) => { const m = Object.entries(parts(b)).map(([k, P]) => [k, toSegment(P, ...line).gap]); near[Math.round(t * FPS)] = `${t.toFixed(2)} ${m.map(([k, g]) => `${k} ${(g * 100).toFixed(1)}`).join(', ')}`; near.min = Math.min(near.min ?? 9, ...m.map((q) => q[1])); return {}; },
    });
    log(`до верёвки, см (ближе всего ${(near.min * 100).toFixed(1)}):\n${near.filter((_, i) => i % 6 === 0).join('\n')}`);
    return res;
  },

  // Мячи летят в лицо: уклон влево, уклон вправо, нырок; цикл начинается, когда первый мяч пролетает мимо
  'n100796': (fig, log) => {
    const b = fighter(fig), S = stance(b), T = 4.8, G = 9.81, GAP = T / 3, SPEED = 5.2, R = 0.033, near = [];
    const LEAN = { yaw: -12, turn: 1, pitch: 12, roll: 10, side: 1.8, flex: 3, hip: 0.735, cx: 0.09, cz: 0.02, feet: { r: { heel: 28, yaw: 30 } } }, LOW = { yaw: -26, pitch: 19, roll: 0, flex: 4, hip: 0.67, cz: 0.02, look: [0, 0.03, 1], feet: { r: { heel: 32 } } };
    // где был бы мяч, если бы голова не ушла: два — в лицо, третий чуть выше
    const at = [[0.0, 1.565], [0.0, 1.565], [0.0, 1.6]], fly = (i, d) => [at[i][0], at[i][1] - 1.7 * d - (G * d * d) / 2, 0.12 - SPEED * d], seen = (z) => ease(z, 1.5, 1.32) * ease(z, -1.05, -0.87);
    const toss = (t) => { const i = Math.round(t / GAP) % 3, d = t - Math.round(t / GAP) * GAP, p = fly(i, d); return { i, p: [...p, seen(p[2])] }; };
    const dodge = (t0, P) => [[t0 - 0.44, back(S, P)], [t0 - 0.05, P], [t0 + 0.07, P], [t0 + 0.6, back(S, P)]];
    const res = bout(b, log, {
      T, base: S, levels: { calves: 1, soleus: 0.8, quadriceps: 0.35, obliques: 0.35, abs: 0.35, gluteal: 0.3 }, gear: () => [{ kind: 'tossball', r: R, seen: [1.4, 1, -0.95].flatMap((z) => [0, 2].map((i) => fly(i, (0.12 - z) / SPEED).map((v) => round(v)))) }],
      phases: beats([0, 1, 2].flatMap(() => [['top', 0.1], ['down', 0.5], ['touch', 0.55], ['up', 0.45]])),
      keys: [...dodge(0, LEAN), ...dodge(GAP, SLIP), ...dodge(2 * GAP, LOW)],
      more: (t) => {
        const { i, p } = toss(t), c = V(p[0], p[1], p[2]);
        if (p[3] > 0) { const m = Object.entries(parts(b)).map(([k, P]) => [k, Math.min(...P.map((q) => q.distanceTo(c))) - R]); near.push(`${t.toFixed(2)} мяч ${i + 1} ${xyz(c)}: ${m.map(([k, g]) => `${k} ${(g * 100).toFixed(1)}`).join(', ')}`); }
        return { tracks: { toss: p.map((v) => round(v, 1e4)) } };
      },
    });
    log(`до мяча, см:\n${near.slice(-46).join('\n')}`);
    return res;
  },

  // Скручивания с ударом: лопатки от пола, кулак летит вверх и наискосок; руки по очереди, цикл начинается с правой
  'n100793': (fig, log) => {
    const b = fighter(fig), legs = onMat(b, { x: 0.13, z: 0.42 }), HALF = 2.9, fist = b.fingers.r, H = openHand(fig);
    const shape = (o) => Object.fromEntries(SIDES.map((s) => [s, armShape(b, s, { H, fingers: fist, ...o })]));
    const guard = shape({ u: V(-0.24, -0.92, 0.3), f: V(0.4, 0.86, 0.34), palm: V(0.9, 0, -0.5), girdle: { protraction: 4, elevation: 2 } });
    const tight = shape({ u: V(-0.22, -0.8, 0.55), f: V(0.43, 0.89, 0.16), palm: V(0.9, 0, -0.5), girdle: { protraction: 6, elevation: 2 } }); // наверху корпус повёрнут: локоть у лица впереди, а не под спиной
    const way = shape({ u: V(0.02, -0.62, 0.78), f: V(0.3, 0.45, 0.84), palm: V(0.75, -0.55, -0.2), girdle: { protraction: 10, elevation: 3 } }), hit = shape({ u: V(0.3, -0.3, 0.9), f: V(0.44, -0.1, 0.89), palm: V(0.25, -0.95, 0), girdle: { protraction: 16, elevation: 4 } });
    const c = curling(b, { legs, top: { spine: [9, 11, 13, 14, 12], neck: [3, 3, 3] }, turn: [2, 4, 7, 8, 8], bend: [0, 1, 1, 1, 0], reach: 6 }, log);
    // u — насколько поднялись лопатки, k — насколько вытянулась рука: она вылетает во второй половине подъёма
    const lift = curve([[0, 1], [0.35, 1], [1.7, 0], [2, 0], [HALF, 1]], HALF), out = curve([[0, 1], [0.22, 1], [0.85, 0], [2.3, 0], [HALF, 1]], HALF);
    const at = (t) => {
      const n = Math.floor(t / HALF + 1e-6) % 2, x = t - Math.floor(t / HALF + 1e-6) * HALF, now = x < 1.7 ? n : 1 - n, k = out(x), side = now ? -1 : 1; // side 1 — бьёт правая
      const r = c.put(lift(x), side * lift(x) * (0.25 + 0.75 * k));
      for (const s of SIDES) swingArm(b, s, armBetween(b, s, guard[s], tight[s], lift(x)), way[s], hit[s], s === (now ? 'l' : 'r') ? k : 0);
      return r;
    };
    for (const t of [0, 0.6, 1.2, 1.8, 2.4, 2.7]) { at(t); log(`${t} с: корпус под ${lean(b).toFixed(0)}°, кулаки ${xyz(b.joint('hand_r'))} | ${xyz(b.joint('hand_l'))}, левое колено ${xyz(b.joint('shin_l'))}, ${liftsText(b)}`); }
    return report(b, loop(b, log, {
      rhythm: tempo(beats([0, 1].flatMap(() => [['top', 0.35], ['down', 1.35], ['touch', 0.3], ['up', 0.9]]))), pose: (t) => { at(t); return {}; }, gear: () => [matGear(-0.1, { length: 1.7 })],
      levels: { rectus_abdominis: 1, external_oblique: 0.9, internal_oblique: 0.8, front_deltoids: 0.35, triceps: 0.3, iliacus: 0.25, psoas_major: 0.25 },
    }), log);
  },

  // Присед до параллели, на подъёме — прямой удар; руки по очереди, цикл начинается с удара правой
  'n100794': (fig, log) => {
    const b = fighter(fig), P = { x: 0.2, z: 0.02, yaw: 16 }, foot = { ...ball(b, P), yaw: P.yaw, heel: 0, up: 0 }, A = stance(b).arms, HALF = 2.8, T = 2 * HALF, mid = 0.045;
    const S = { yaw: 0, pitch: 2, roll: 0, flex: 1, turn: 0, side: 0, hip: 0.868, cx: 0, cz: mid, tilt: 0, look: [0, -0.03, 1], feet: { r: { ...foot }, l: { ...foot } }, arms: { r: { ...A.r, at: [-0.1, -0.115, 0.2] }, l: { ...A.r, at: [0.1, -0.115, 0.2], pole: [0.5, -1, -0.1] } } };
    const DOWN = { pitch: 36, flex: 0.5, hip: 0.432, cz: mid + 0.005, look: [0, 0.03, 1] }, RISE = { pitch: 9, flex: 1.5, hip: 0.795, cz: mid + 0.012 };
    const hit = (s) => { const k = s === 'r' ? 1 : -1; return { yaw: 14 * k, turn: 3.5 * k, arms: { [s]: { at: [-0.02 * k, -0.1, 0.55], pole: [-0.85 * k, -0.7, 0], twist: -85, dev: 0, pro: 16, up: 6 } } }; };
    const rep = (s, t0) => {
      const h = hit(s), z = back(S, h), other = s === 'r' ? 'l' : 'r';
      return [
        // подъём и удар к t0, рука домой, ноги выпрямляются, вниз, внизу
        [t0 - 0.78, { yaw: 0, turn: 0 }], [t0 - 0.5, { arms: { [s]: z.arms[s] } }], [t0 - 0.24, { arms: { [s]: { twist: 0 } } }], [t0 - 0.05, { yaw: h.yaw, turn: h.turn, ...RISE }], [t0, h], [t0 + 0.08, h], [t0 + 0.08, { hip: 0.802 }],
        [t0 + 0.52, z], [t0 + 0.55, { pitch: S.pitch, flex: S.flex, hip: S.hip, cz: S.cz, look: S.look }], [t0 + 0.68, { pitch: S.pitch, hip: S.hip, look: S.look }], [t0 + 1.9, DOWN], [t0 + 2.05, DOWN],
        [t0 + 0.6, { arms: { [other]: S.arms[other] } }],
      ];
    };
    const res = bout(b, log, {
      T, base: S, levels: { quadriceps: 1, gluteal: 0.9, abductors: 0.5, hamstring: 0.35, deltoid_anterior: 0.35, triceps: 0.3, abs: 0.3, obliques: 0.35, lower_back: 0.3 },
      phases: beats([0, 1].flatMap(() => [['top', 0.12], ['down', 1.78], ['touch', 0.15], ['up', 0.75]])), keys: [...rep('r', 0), ...rep('l', HALF)],
      more: (t) => { if ([0, 1.9333].some((m) => Math.abs(t - m) < 0.01)) { const H = b.joint('thigh_r'), K = b.joint('shin_r'); log(`${t.toFixed(2)}: бедро к полу ${((Math.asin((H.y - K.y) / H.distanceTo(K)) * 180) / Math.PI).toFixed(0)}°, колено ${xyz(K)}, носок ${xyz(b.joint('toes_r'))}`); } return {}; },
    });
    return res;
  },

  // Зеркало: человек ведёт — вперёд, два шага влево, назад, два вправо; партнёр напротив повторяет чуть позже
  'n100797': (fig, log) => {
    const b = fighter(fig), m = fighter(fig), S = stance(b), D = 1.1, STEP = 0.25, T = 4.8, LATE = 0.13, HALF = [STEP, STEP / 2];
    const way = [[0, 0], [0, 1], [1, 1], [2, 1], [2, 0], [1, 0], [0, 0]], feet = ['l', 'l', 'l', 'r', 'r', 'r'], other = { l: 'r', r: 'l' }, spot = ([x, z], k, dz) => [k * (x * STEP - HALF[0]), k * (z * STEP - HALF[1]) + dz, 0];
    const steps = (k, dz, foot) => march(S, T, way.slice(1).map((p, i) => ({ t: 0.06 + i * 0.8, d: 0.68, to: spot(p, k, dz), first: foot(feet[i]), toe: feet[i] === 'l' && i === 0 ? 10 : 0 })), { start: spot(way[0], k, dz), lift: 0.036, push: 11 });
    const lead = steps(1, -D / 2, (f) => f), back2 = steps(-1, 0, (f) => other[f]), phases = beats([['up', 0.55], ['touch', 1.6], ['down', 0.8], ['touch', 1.6], ['up', 0.25]]);
    const you = bout(m, () => {}, { T, base: S, phases, levels: {}, walk: (t) => back2(t - LATE + 0.25), edit: (p, t) => alive(p, t + 0.5, T, 6, back2(t - LATE + 0.25).mid) });
    const at = [0, D / 2, 180], man = rival(fig, m, you, { at }, log), safe = apart(b, m, toWorld(at), { far: 0.2 });
    const res = bout(b, log, {
      T, base: S, every: 12, fit: [0.6, 2.05, 2.9], levels: { calves: 1, soleus: 0.9, quadriceps: 0.8, gluteal: 0.35, abductors: 0.35 }, phases, walk: (t) => lead(t + 0.25), edit: (p, t) => alive(p, t, T, 6, lead(t + 0.25).mid), gear: () => [man],
      more: (t) => { safe.add(t, b.world(), you.frames[Math.round(t * FPS)].world); return { tracks: { rival: clock(t, T) } }; },
    });
    log(`ближе всего к партнёру, см: ${safe.text()}`);
    return res;
  },

  // Лёгкий спарринг: кросс в поднятую перчатку партнёра, шаг в сторону, джеб — партнёр встречает его ладонью, шаг обратно, уклон от его джеба и снова кросс
  'n100802': (fig, log) => {
    const b = fighter(fig), m = fighter(fig);
    // в перчатках кулаки шире, а локти прямо под ними: иначе перчатки зашли бы друг в друга
    const S = pose(stance(b), { arms: { l: { at: [0.138, -0.128, 0.28], pole: [0.28, -1, 0.05] }, r: { at: [-0.122, -0.11, 0.2], pole: [-0.32, -1, -0.05] } } });
    const D = 1.15, T = 5.8, SIDE = 0.18, IN = 0.38, at = [0, D, 180], M = toWorld(at), I = new THREE.Matrix4(), TOUCH = 0.003;
    // партнёр закрывается от правой: перчатка у виска; джеб встречает правой перчаткой перед подбородком
    const COVER = { yaw: -30, pitch: 11, roll: 2, flex: 4, hip: 0.785, cz: -0.02, look: [0, -0.08, 1], arms: { l: { at: [0.115, 0.0, 0.225], pole: [0.15, -1, 0.3], twist: 60, dev: 0, pro: 8, up: 10 }, r: { at: [-0.1, -0.09, 0.19], up: 8 } }, feet: { r: { heel: 24 } } };
    const CATCH = { yaw: -24, pitch: 6, hip: 0.81, cz: -0.005, arms: { r: { at: [-0.105, -0.07, 0.25], pole: [-0.5, -1, 0.1], twist: 60, pro: 8, up: 6 } } };
    // удар находит перчатку партнёра: кулак наводится на её середину, а дальше тянется, пока перчатки не коснутся
    const heart = (o, s, n) => V(0, 0, 0.012).applyMatrix4(gloveAt(o, s, n));
    const find = (hit, s, pos, t) => {
      place(m, pose(S, pos), { rounds: 12 });
      const goal = heart(m, t, M), h = structuredClone(hit), to = h.arms[s].at, put = (z) => { to[2] = z; place(b, pose(S, h), { rounds: 8 }); return gloves(b, s, I, m, t, M); };
      for (let i = 0; i < 6; i++) { put(0.52); const c = heart(b, s, I); to[0] += goal.x - c.x; to[1] += goal.y - c.y; }
      let lo = 0.4, hi = 0.66;
      for (let i = 0; i < 14; i++) { const z = (lo + hi) / 2; if (put(z) > TOUCH) hi = z; else lo = z; }
      const deep = put(lo);
      log(`${s}: запястье от головы ${to.map((v) => v.toFixed(3)).join(' ')}, локоть ${b.arm[s].elbow.toFixed(0)}°, перчатки вжаты на ${(deep * 1000).toFixed(1)} мм`);
      return h;
    };
    const cross = find(pose(RIGHT, { arms: { l: { at: [0.13, -0.12, 0.2] } } }), 'r', COVER, 'l'), jab = find(LEFT, 'l', CATCH, 'r'), slip = pose(SLIP, { arms: { l: { at: [0.045, -0.16, 0.305] }, r: { at: [-0.145, -0.1, 0.165] } } }), // перчатка закрывает подбородок и не мешает руке партнёра пройти над плечом
      his = pose(LEFT, { arms: { l: { at: [-0.02, -0.1, 0.61] } } });
    const give = (h, s, d) => ({ arms: { [s]: { at: [h.arms[s].at[0], h.arms[s].at[1], h.arms[s].at[2] - d] } } }); // от касания перчатка чуть подаётся назад
    const phases = beats([['top', 0.1], ['down', 0.6], ['touch', 1.05], ['up', 0.6], ['down', 0.6], ['touch', 1.15], ['up', T - 4.1]]);
    const go = march(S, T, [{ t: 0.75, d: 0.62, to: [SIDE, 0, 0], first: 'l' }, { t: 2.95, d: 0.62, to: [0, 0, 0], first: 'r' }], { lift: 0.034 });
    const walk = march(S, T, [{ t: 0.85, d: 0.62, to: [-SIDE, 0, 0], first: 'r' }, { t: 3.06, d: 0.62, to: [0, 0, 0], first: 'l' }, { t: 4.12, d: 0.62, to: [0, IN, 0], first: 'l', push: 16 }, { t: 4.92, d: 0.6, to: [0, 0, 0], first: 'r', push: 4 }], { lift: 0.034 });
    const you = bout(m, () => {}, {
      T, base: S, phases, levels: {}, walk, edit: (p, t) => alive(p, t + 0.4, T, 6, walk(t).mid, { sway: 0.7 }),
      keys: [[0, COVER], [0.09, give(COVER, 'l', 0.01)], [0.6, back(S, COVER)], [1.8, back(S, CATCH)], [2.2, CATCH], [2.31, CATCH], [2.42, give(CATCH, 'r', 0.012)], [2.82, back(S, CATCH)], ...strike(S, his, 'l', 4.1, 4.82, 0.04), ...home(S, his, 5.2, 0.04), [5.25, back(S, COVER)], [5.62, COVER]],
    });
    const shape = headShape(fig), man = rival(fig, m, you, { at, gloves: true, guard: shape }, log), safe = apart(b, m, M, { gloved: true });
    const res = bout(b, log, {
      T, base: S, levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, triceps: 0.35, quadriceps: 0.8, calves: 0.35, obliques: 0.35, abs: 0.3 }, phases, walk: go, edit: (p, t) => alive(p, t, T, 6, go(t).mid, { sway: 0.7 }), grips: 'rl',
      gear: () => [{ kind: 'fistgloves' }, { kind: 'headguard', track: 'head', ...shape }, man],
      keys: [[0, cross], [0.05, cross], ...home(S, cross, 0.55), ...strike(S, jab, 'l', 1.72, 2.3, 0.05), ...home(S, jab, 2.82), [4.12, back(S, slip)], [4.65, slip], [4.92, slip], [5.12, { arms: { l: { at: [0.16, -0.12, 0.25] } } }], ...strike(S, cross, 'r', 4.95, T, 0, true).slice(0, -2), [5.6, pick(S, 'roll', 'side', 'flex')]],
      more: (t) => {
        const w = b.world(), p = V(0, 0, 0), q = gripQ(w[b.id('head')], p);
        safe.add(t, w, you.frames[Math.round(t * FPS)].world);
        return { tracks: { rival: clock(t, T), head: [...p.toArray().map((v) => round(v, 1e4)), ...q] } };
      },
    });
    log(`ближе всего к партнёру, см: ${safe.text()}`);
    return res;
  },
};
