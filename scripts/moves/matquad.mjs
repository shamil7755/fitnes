// Пакет matquad: на четвереньках — отведения ноги, «птица-собака», «медведь», покачивание назад; на коленях — наклон и жим Паллофа.
import { V, tempo } from './lib/kit.mjs';
import { taking } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { mat } from './lib/deadbug-prone.mjs';
import { weight } from './lib/plankwork.mjs';
import { thigh } from './lib/quadruped.mjs';
import { bear, birdDog, hydrant, legBack, lowDog, offFloor, overLine, rocking, shoulderTap, sideRaise, stages } from './lib/matquad.mjs';
import { bandDog, bandGap, slideDog } from './lib/matquad-gear.mjs';
import { kneelingHinge, kneelingPallof } from './lib/matquad-knees.mjs';

/** Цикл начинается наверху: задержка, вниз, пауза, вверх. */
const fromTop = (top, down, touch, up) => tempo([{ id: 'top', dur: top }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]);
/** То же с удержанием: hold секунд неподвижно. */
const holding = (hold, move, rest = 0.5) => tempo([{ id: 'hold', dur: hold }, { id: 'down', dur: move }, { id: 'touch', dur: rest }, { id: 'up', dur: move }]);
/** Спокойное дыхание за удержание: 0 в начале и в конце, times вдохов. */
const breath = (t, hold, times = 1) => (t < hold ? (1 - Math.cos((2 * Math.PI * times * t) / hold)) / 2 : 0);
/** Вытянутые рука и нога «птицы-собаки» (для правой стороны): нога на уровне таза, рука продолжает линию спины, большой палец сверху. */
const LONG = { upper: V(-0.12, 0.13, 1), fore: V(0.03, 0.12, 1), back: V(-1, 0.3, 0), dir: V(0, 0.1, 1), pole: V(-0.7, -0.7, 0), thigh: V(-0.05, -0.01, -1), shin: V(0, 0.02, -1), point: 12 };
const DOG = { lower_back: 1, 'gluteus_maximus@r': 1, 'hamstring@r': 0.5, 'deltoid_anterior@l': 0.5, 'deltoid_lateral@l': 0.4, trapezius: 0.4, abs: 0.5, 'gluteus_medius@l': 0.35 };

/** Жим Паллофа: руки впереди — задержка, к груди, пауза, вперёд. */
function pallof(fig, log, how) {
  const { b, pose, post, band } = kneelingPallof(fig, log, how), rhythm = tempo([{ id: 'hold', dur: 1.6 }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }]);
  const res = cycle(b, log, {
    rhythm, pose: (u) => ({ at: pose(u).at }), grips: 'rl', levels: { rectus_abdominis: 0.8, external_oblique: 1, internal_oblique: 1, transversus_abdominis: 0.8, deltoid_anterior: 0.3, chest: 0.25, triceps: 0.25, ...(how.one ? { gluteus_maximus: 0.3 } : {}) },
    gear: (_, list) => [mat(how.one ? -0.08 : -0.18, 1.5, 0.64), post, band.gear(list, log)],
  });
  log(`лента до кожи, мм: ${bandGap(b, res, res.extra.gear[2], { skip: /^(hand|index|middle|ring|little|thumb)/ })}`);
  return res;
}

export const moves = {
  // Согнутое колено уходит в сторону, потом нога выпрямляется в сторону; обратно — тем же путём
  'n100438': (fig, log) => {
    const { b, pose } = hydrant(fig, log, { bent: { turn: thigh({ side: 78 }), knee: 90, ankle: 62, toes: 62 }, straight: { turn: thigh({ side: 88 }), knee: 4, ankle: 80, toes: 80 } });
    const rhythm = stages([
      { id: 'hold', dur: 0.7, to: { u: 1, lift: 1, open: 1 } },
      { id: 'fold', dur: 1.1, to: { u: 1, lift: 1, open: 0 } },
      { id: 'down', dur: 1.4, to: { u: 0, lift: 0, open: 0 } },
      { id: 'touch', dur: 0.7, to: { u: 0, lift: 0, open: 0 } },
      { id: 'up', dur: 1.2, to: { u: 1, lift: 1, open: 0 } },
      { id: 'open', dur: 1.1, to: { u: 1, lift: 1, open: 1 } },
    ]), off = offFloor(rhythm);
    return cycle(b, log, { rhythm, pose: (_, t) => { pose({ ...rhythm.at(t), off: off(t) }); }, levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.8, 'tensor_fasciae_latae@r': 0.35, 'gluteus_medius@l': 0.3, abs: 0.25 }, gear: () => [mat(-0.12, 1.73, 0.64)] });
  },

  // Прямая нога вытянута в сторону и поднимается от пола до уровня таза; корпус неподвижен
  'n100434': (fig, log) => {
    const { b, pose } = sideRaise(fig, log, {});
    return cycle(b, log, { rhythm: fromTop(0.9, 1.8, 0.3, 1.4), pose: (u) => { pose(u); }, levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.5, 'tensor_fasciae_latae@r': 0.35, 'gluteus_medius@l': 0.35, abs: 0.25 }, gear: () => [mat(-0.12, 1.73, 0.64)] });
  },

  // Нога выпрямляется назад и наружу по диагонали и поднимается до уровня таза
  'n100435': (fig, log) => {
    const { b, pose } = legBack(fig, log, { turn: 34 }), rhythm = fromTop(0.8, 1.7, 0.7, 1.4), off = offFloor(rhythm);
    return cycle(b, log, { rhythm, pose: (u, t) => { pose(u, off(t)); }, levels: { 'gluteus_maximus@r': 1, 'gluteus_medius@r': 0.8, 'hamstring@r': 0.5, 'gluteus_medius@l': 0.3, lower_back: 0.3, abs: 0.25 }, gear: () => [mat(-0.22, 1.9, 0.64)] });
  },

  // Таз плавно уходит назад к пяткам и возвращается; ладони и колени на месте, спина ровная
  'n100371': (fig, log) => {
    const { b, pose } = rocking(fig, log, { back: 0.45 });
    const rhythm = tempo([{ id: 'hold', dur: 1.2 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.4 }]);
    return cycle(b, log, { rhythm, pose: (u) => { pose(u); }, levels: { gluteus_maximus: 0.5, lower_back: 0.4, adductor_magnus: 0.35, abs: 0.3 }, gear: () => [mat(-0.12, 1.73, 0.64)] });
  },

  // ---------- «птица-собака» ----------
  // Рука и нога вытянуты в одну линию от кисти до пятки, долгое удержание с ровным дыханием
  'n100355': (fig, log) => {
    const { b, pose } = birdDog(fig, log, { free: { arm: LONG, leg: LONG } }), rhythm = holding(5, 1.9, 0.8), off = offFloor(rhythm);
    return cycle(b, log, { rhythm, pose: (u, t) => { pose(u, breath(t, 5, 2), off(t)); }, levels: DOG, gear: () => [mat(-0.2, 2.05, 0.64)] });
  },

  // Опора — на предплечья: плечи ниже таза, вытянутые рука и нога продолжают линию спины
  'n100357': (fig, log) => {
    const { b, pose } = lowDog(fig, log, {
      line: { spine: [0, 0, 0, 0, 0], neck: [-3, -4, -4], protraction: 9, elevation: -3 },
      free: { arm: { upper: V(-0.1, -0.24, 1), fore: V(0.03, -0.2, 1), back: V(-1, 0.3, 0), dir: V(0.02, -0.15, 1), pole: V(-0.8, -0.6, 0) }, leg: { thigh: V(-0.05, 0.17, -1), shin: V(0, 0.2, -1), point: 12 } },
    });
    const rhythm = holding(2.6, 1.7, 0.8), off = offFloor(rhythm);
    return cycle(b, log, { rhythm, pose: (u, t) => { pose(u, breath(t, 2.6), off(t)); }, levels: DOG, gear: () => [mat(-0.22, 2, 0.64)] });
  },

  // Кисть и противоположная стопа лежат на полотенцах и разъезжаются по полу, не отрываясь от него
  'n100356': (fig, log) => {
    const { b, pose, tracks, cloths } = slideDog(fig, log);
    return cycle(b, log, { rhythm: fromTop(0.9, 2.3, 0.5, 2.3), pose: (u) => { pose(u); return { tracks: tracks(u) }; }, levels: { rectus_abdominis: 1, external_oblique: 0.7, internal_oblique: 0.7, transversus_abdominis: 0.8, 'deltoid_anterior@l': 0.5, serratus_anterior: 0.35, 'gluteus_maximus@r': 0.5, lower_back: 0.35 }, gear: () => [{ kind: 'slidetowels', items: cloths }] });
  },

  // Петля от правой стопы к левой руке: на полу лежит под ладонью, в воздухе зажата в кулаке; чем дальше вытянуты рука и нога, тем сильнее она натянута
  'n100354': (fig, log) => {
    const { b, pose, tracks, gear } = bandDog(fig, log, { free: { arm: { upper: V(0.13, -0.26, 1), fore: V(0.13, -0.24, 1), back: V(0, 1, 0.2), dir: V(0.12, -0.2, 1), pole: V(-1, -0.25, 0), lift: 0.075 }, leg: { thigh: V(-0.1, -0.15, -1), shin: V(-0.1, -0.14, -1), point: 2 } } });
    const rhythm = holding(2, 1.8, 0.8), off = offFloor(rhythm);
    const res = cycle(b, log, { rhythm, pose: (u, t) => { pose(u, off(t)); return { tracks: tracks() }; }, levels: DOG, gear: (_, list) => [mat(-0.2, 2.05, 0.7), gear(list, log)] });
    log(`лента до кожи, мм: ${bandGap(b, res, res.extra.gear[1], { skip: /^(foot|toes)_r|^(hand|index|middle|ring|little|thumb).*_l/ })}`);
    return res;
  },

  // ---------- «медведь» ----------
  // Колени оторваны от пола на несколько сантиметров и всё время висят
  'n100445': (fig, log) => {
    const T = bear(fig, log), { b } = T;
    const pose = (u, air = 0) => { T.set({ hover: 0.045 * u - 0.004 * (1 - u), line: { spine: [1, 1, 1 - 0.4 * air, -0.9 * air, -0.9 * air], neck: [-2, -3 + 0.4 * air, -3 + 0.4 * air], protraction: 7, elevation: -3 } }); };
    for (const u of [0, 0.5, 1]) { pose(u); log(T.tell(`колени ${u}`)); }
    return cycle(b, log, { rhythm: holding(5, 1.2, 0.8), pose: (u, t) => { pose(u, breath(t, 5, 2)); }, levels: { rectus_abdominis: 1, external_oblique: 0.6, internal_oblique: 0.6, transversus_abdominis: 0.8, quadriceps: 0.9, deltoid_anterior: 0.5, serratus_anterior: 0.35, triceps: 0.3 }, gear: () => [mat(-0.2, 1.7, 0.7)] });
  },

  // Колени на весу; ладони по очереди касаются противоположного плеча, таз не качается
  'n100446': (fig, log) => {
    const T = bear(fig, log, { hand: 0.14, foot: 0.17, toeOut: 8 }), { b } = T, tap = shoulderTap(T, log);
    const rhythm = taking([{ id: 'up', dur: 1.1 }, { id: 'hold', dur: 0.5 }, { id: 'down', dur: 1.1 }, { id: 'touch', dur: 0.5 }], { sides: ['r', 'l'], first: 1 }), side = weight(rhythm, 0.16);
    const pose = (kr, kl, w) => { T.set({ x: 0.024 * w, hover: 0.04, lead: -0.015, arms: { r: (1 - w) / 2, l: (1 + w) / 2 } }); return { r: tap('r', kr), l: tap('l', kl) }; };
    for (const k of [0, 0.25, 0.5, 0.75, 1]) { const r = pose(k, 0, 1); log(T.tell(`касание ${k}`)); log(`   рука: локоть ${r.r.bend.toFixed(0)}° ${b.joint('forearm_r').toArray().map((v) => (v * 100).toFixed(1)).join(' ')}, запястье ${b.joint('hand_r').toArray().map((v) => (v * 100).toFixed(1)).join(' ')}`); }
    return cycle(b, log, { rhythm, pose: (_, t) => { pose(rhythm.u(t, 'r'), rhythm.u(t, 'l'), side(t)); }, levels: { rectus_abdominis: 1, external_oblique: 0.6, internal_oblique: 0.6, transversus_abdominis: 0.8, quadriceps: 0.9, deltoid_anterior: 0.6, serratus_anterior: 0.35, triceps: 0.35 }, gear: () => [mat(-0.2, 1.7, 0.7)] });
  },

  // Колени на весу; согнутая правая нога поднимается пяткой к потолку
  'n100436': (fig, log) => {
    const T = bear(fig, log), { b } = T, free = { thigh: V(-0.03, 0.02, -1), shin: V(0, 1, 0.06), point: 6 };
    const pose = (u) => { T.set({ x: 0.012 * Math.min(1, u * 3), hover: 0.025, legs: { r: Math.max(0, 1 - u * 3), l: 1 } }); return T.leg('r', u, free); };
    for (const u of [0, 0.05, 0.15, 0.3, 0.6, 1]) { const r = pose(u); log(T.tell(`нога ${u} (колено ${r.knee.toFixed(0)}°)`)); }
    return cycle(b, log, { rhythm: fromTop(0.7, 1.7, 0.35, 1.3), pose: (u) => { pose(u); }, levels: { 'gluteus_maximus@r': 1, 'hamstring@r': 0.6, 'quadriceps@l': 0.6, abs: 0.6, 'gluteus_medius@l': 0.35, deltoid_anterior: 0.3 }, gear: () => [mat(-0.2, 1.7, 0.7)] });
  },

  // «Птица-собака», в которой опорное колено висит над ковриком: опора — ладонь и носок
  'n100353': (fig, log) => {
    const T = bear(fig, log, { hand: 0.14, foot: 0.075 }), { b } = T;
    let x = 0;
    const pose = (u) => { const k = Math.min(1, u * 4), e = 1 - k; T.set({ x: x * u, hover: 0.028, arms: { r: 1, l: e }, legs: { r: e, l: 1 } }); return { a: T.arm('l', u, LONG), l: T.leg('r', u, LONG) }; };
    x = overLine(b, (v) => { x = v; pose(1); }, T.palm.p.clone().add(V(0, 0, 0.06)), V(-T.toe.ball.x, 0, T.toe.ball.z), { limit: 0.055 }, log);
    for (const u of [0, 0.1, 0.25, 0.5, 0.75, 1]) { const r = pose(u); log(T.tell(`вытянуты ${u} (рука ${r.a.bend.toFixed(0)}°, нога ${r.l.knee.toFixed(0)}°)`)); }
    return cycle(b, log, { rhythm: holding(1.4, 1.7, 0.5), pose: (u) => { pose(u); }, levels: { lower_back: 0.6, 'gluteus_maximus@r': 1, 'hamstring@r': 0.35, 'quadriceps@l': 0.6, 'deltoid_anterior@l': 0.5, 'deltoid_anterior@r': 0.4, rectus_abdominis: 0.9, external_oblique: 0.8, internal_oblique: 0.8, transversus_abdominis: 0.8, trapezius: 0.3 }, gear: () => [mat(-0.2, 2.05, 0.7)] });
  },

  // ---------- на коленях ----------
  // Руки скрещены на груди: таз уходит назад, корпус с ровной спиной наклоняется вперёд
  'n100441': (fig, log) => {
    const { b, pose } = kneelingHinge(fig, log);
    return cycle(b, log, { rhythm: tempo([{ id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }]), pose: (u) => { pose(u); }, levels: { gluteus_maximus: 1, hamstring: 0.6, lower_back: 0.5, adductor_magnus: 0.3 }, gear: () => [mat(-0.26, 1.5, 0.64)] });
  },

  // Боком к стойке, на обоих коленях: лента тянет в сторону, руки выпрямляются вперёд, корпус не поворачивается
  'n100463': (fig, log) => pallof(fig, log, {}),
  // То же на одном колене: внизу ближнее к стойке колено, другая стопа впереди
  'n100464': (fig, log) => pallof(fig, log, { one: true }),
};
