// Задняя дельта с гантелями и штангой: разводки лёжа на скамье, тяги с локтями в стороны, протяжки, подъёмы рук буквами Y, T, W, L.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, Z, cm, toLine } from './lib/body.mjs';
import { ezAxis, ezBar, stand } from './lib/base.mjs';
import { onDesk, deskGear } from './lib/chainbench.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { OVER } from './lib/hang.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { LOOSE } from './lib/posterior-arms.mjs';
import { chestDown } from './lib/raises-chest.mjs';
import { axisOf, curve, press, row, trunk } from './lib/row.mjs';
import { only } from './lib/still-raises.mjs';
import { FLAT, HANG, SLIGHT, astride, benchOf, between, browOn, flat, inTrunk, legOf, onPost, rear, stood, thumbsUp } from './lib/reardelt.mjs';
import { hipPull } from './lib/reardelt-pull.mjs';
import { fly, road } from './lib/sideraise.mjs';
import { Girdle } from './lib/traps-shrug.mjs';

const held = (fig, log, slant = 8, r = KNURL) => ({ ...gripFor(fig, r, slant, log), slant });
/** Задняя часть плеч работает, середина спины сводит лопатки. (trapezius_middle у фигуры — узкая полоса у плеч, большой ромб между лопатками — trapezius_lower.) */
const REAR = { deltoid_posterior: 1, trapezius_middle: 0.55, trapezius_lower: 0.45, rhomboids: 0.5, infraspinatus: 0.4, teres_minor: 0.4 };

/** Разводка: повтор начинается наверху — это кадр для картинки; top — пауза там. */
function flies(b, log, { way = rear(), top = 1, up = 1.4, down = 2, one = false, levels = REAR, kg = 8, begin = 60, gear = [], fit }) {
  return fly(b, log, {
    road: road([{ id: 'up', dur: up, way, a: 0, b: 1 }, { id: 'top', dur: top, way, a: 1 }, { id: 'down', dur: down, way, a: 1, b: 0 }, { id: 'touch', dur: 0.3, way, a: 0 }], up), hang: way(0), lead: [[way, 0, 1]], begin, one, fit,
    levels: one ? only(levels) : levels, gear: (frames) => [...dumbbells(kg, one ? { only: 'r' } : {})(b, frames), ...gear],
  });
}

/** Грудью на горизонтальной скамье: лицо смотрит в пол за её краем. */
function onFlat(fig, log, slant) {
  const b = flat(new Body(fig, held(fig, log, slant)), FLAT, { edge: -0.05, neck: [-4, -4, -4] }, log), z = -0.05 - FLAT.back;
  return { b, bench: benchOf(FLAT, z), post: legOf(FLAT, z) };
}
/** Грудью на скамье с небольшим наклоном: колени на сиденье. */
function onSlight(fig, log) {
  const b = new Body(fig, held(fig, log));
  b.setArms({ flexion: 75, abduction: 6, elbow: 14, supination: -80, protraction: 10 });
  chestDown(b, { ...SLIGHT, rise: 0 }, { over: 0.03, neck: [-1, -1, -1] }, log);
  return { b, bench: benchOf(SLIGHT), post: legOf(SLIGHT) };
}
/** Свободная рука держится за ножку скамьи. */
function holdPost(b, post, log) {
  b.grasp(held(b.fig, null, 18), ['l']);
  onPost(b, { x: post.x, z: post.z, y: post.top - 0.075, start: [-90, -45, 0, 45] }, log);
}

const DOWN = Y.clone().negate();
/** Тяга начинается наверху: это кадр для картинки. */
const FROM_TOP = [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.3 }];
/** Тяга с локтями в стороны: задняя часть плеч и середина спины работают вместе, помогают широчайшие, бицепс и поясница. */
const PULL = { deltoid_posterior: 1, trapezius_middle: 0.85, trapezius_lower: 0.8, rhomboids: 0.6, infraspinatus: 0.4, teres_minor: 0.4, latissimus_dorsi: 0.4, biceps: 0.4, lower_back: 0.4 };
/** Встать в наклон: груз висит под плечами, центр тяжести — над стопами. */
function bend(b, set, share, log) {
  const load = V(0, 0.45, 0.2);
  for (let i = 0; i < 4; i++) { stand(b, { feet: { x: 0.14, z: 0, yaw: 10 }, spine: [0, 0, -1, -1, -1], neck: [-8, -8, -8], ...set, load: [[share, load]] }, i > 2 ? log : null); load.z = b.joint('upper_arm_r').z - 0.02; }
  return axisOf(b);
}
/** Что стало наверху: на сколько локоть и рукоять выше или ниже плеча. */
const atTop = (b, log) => ({ frames, tempo: r }) => { const f = frames[Math.round((r.phases.find((p) => p.id === 'top')?.from ?? 0) * 15)], h = b.hand('r', f.world); log(`наверху: плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, рукоять ${h.hold.toArray().map(cm).join(' ')}`); };

/** Протяжка стоя: рукоять идёт вдоль тела, движение ведут локти. */
const UPRIGHT = { deltoid_lateral: 1, trapezius_upper: 0.9, trapezius_middle: 0.8, deltoid_anterior: 0.45, biceps: 0.35, forearm: 0.2 };
const FEET = { x: 0.13, z: 0, yaw: 10 };
/** Лопатки в протяжке поднимаются и поворачиваются вместе с локтями. */
const turning = (b, up = 12) => (u) => { for (const s of SIDES) b.arm[s].upward = lerp(0, up, u); };

/** Маленькие гантели для подъёмов большими пальцами вверх. */
const light = (kg) => (b, frames) => dumbbells(8)(b, frames).map((g) => (g.kind === 'dumbbells' ? { ...g, kind: 'lightbells', kg } : g));
/** Буква «Y» стоит на задних и средних дельтах, на середине и низе трапеций. */
const YRAISE = { trapezius_lower: 1, trapezius_middle: 0.8, deltoid_lateral: 0.9, deltoid_posterior: 0.8, deltoid_anterior: 0.5, rhomboids: 0.35, infraspinatus: 0.35 };
/** Лечь грудью на наклонную скамью: ноги прямые, носки в полу. */
function onIncline(fig, log, S, kg) {
  const b = new Girdle(fig, held(fig, log));
  b.setArms({ flexion: 60, abduction: 6, elbow: 14, supination: -90, protraction: 10 });
  onDesk(b, S, { over: 0.05, neck: [0, 0, 0], feet: { x: 0.4, yaw: 14, heel: 50, knee: 5 } }, log);
  return { b, T: inTrunk(S.tilt), gear: (frames) => [...light(kg)(b, frames), deskGear(S)] };
}

export const moves = {
  // Скамья 30°, носки в полу. Внизу гантели в одну линию, по дороге кисти поворачиваются большими пальцами к голове
  'n595': (fig, log) => {
    const S = { top: 0.41, width: 0.27, thick: 0.07, back: 0.72, seat: 0.36, rise: 4, tilt: 30 }, b = new Body(fig, held(fig, log)), T = inTrunk(S.tilt);
    b.setArms({ flexion: 60, abduction: 6, elbow: 14, supination: -90, protraction: 10 });
    onDesk(b, S, { over: 0.05, neck: [-1, -1, -1], feet: { x: 0.4, yaw: 14, heel: 50, knee: 5 } }, log);
    const feet = T(0, -1, 0), way = rear({ low: T(0.12, 0, -1), out: T(1, 0.02, 0), axis: (k, d, go) => { const f = rad(lerp(0, 98, k)); return go.clone().multiplyScalar(Math.cos(f)).addScaledVector(feet, Math.sin(f)); } });
    return flies(b, log, { way, top: 0.6, up: 1.6, down: 2.2, begin: [-90, -45, 0, 45], gear: [deskGear(S)] });
  },

  // Обе руки, скамья приподнята на 15°
  'n233': (fig, log) => { const { b, bench } = onSlight(fig, log); return flies(b, log, { gear: [bench] }); },

  // Одна рука, другая держится за ножку скамьи
  'n231': (fig, log) => {
    const { b, bench, post } = onSlight(fig, log);
    holdPost(b, post, log);
    return flies(b, log, { one: true, gear: [bench] });
  },

  // Скамья горизонтальная и высокая
  'n457': (fig, log) => { const { b, bench } = onFlat(fig, log); return flies(b, log, { gear: [bench] }); },

  'n455': (fig, log) => {
    const { b, bench, post } = onFlat(fig, log);
    holdPost(b, post, log);
    return flies(b, log, { one: true, gear: [bench] });
  },

  // Стоя, корпус параллелен полу, лоб касается верхнего края спинки
  'n80': (fig, log) => {
    const b = new Body(fig, held(fig, log)), load = V(0, 0.4, 0.3);
    b.setArms({ flexion: 78, elbow: 14, supination: -80 });
    for (let i = 0; i < 3; i++) { stand(b, { feet: { x: 0.14, z: 0, yaw: 10 }, hip: 0.825, lean: 83, spine: [0, 0, -1, -1, -1], neck: [-3, -3, -3], load: [[0.12, load]] }, i > 1 ? log : null); load.z = b.joint('upper_arm_r').z; }
    const bench = browOn(b, { top: 0.42, width: 0.27, thick: 0.07, tilt: 45, seat: 0.36, rise: 4 }, {}, log);
    return flies(b, log, { levels: { ...REAR, lower_back: 0.3, hamstring: 0.2 }, gear: [bench] });
  },

  // Плечи расходятся точно в стороны, предплечья висят отвесно: наверху руки и корпус — как буква «Т»
  'n1201': (fig, log) => {
    const b = new Body(fig, held(fig, log)), T = bend(b, { hip: 0.81, lean: 80, neck: [-5, -5, -5] }, 0.35, log), far = V(-0.21, 0.4, T.s.z + 0.01), sh = b.joint('upper_arm_r');
    const near = V(-0.44, sh.y - 0.27, sh.z + 0.01);
    return row(b, log, {
      grips: 'r', far, out: DOWN, path: (v, at) => ({ p: curve(at, V(lerp(at.x, near.x, 0.42), lerp(at.y, near.y, 0.55), sh.z + 0.01), near, v), axis: OVER }), twist: -90,
      pole: [V(-1, 0, -0.15), V(-1, 1, 0)], protraction: [10, -12], elevation: [2, -3], rhythm: tempo(FROM_TOP), levels: PULL, gear: (frames) => dumbbells(12)(b, frames), near: atTop(b, log),
    });
  },

  // Локти высоко, кисти идут к вискам: гантели останавливаются по обе стороны от лица
  'n1410': (fig, log) => {
    const b = new Body(fig, held(fig, log)), T = bend(b, { hip: 0.81, lean: 80, neck: [-5, -5, -5] }, 0.3, log), far = V(-0.21, 0.4, T.s.z + 0.02), sh = b.joint('upper_arm_r');
    const near = V(sh.x - 0.115, sh.y - 0.035, sh.z + 0.28);
    return row(b, log, {
      grips: 'r', far, out: DOWN, path: (v, at) => ({ p: curve(at, V(-0.32, lerp(at.y, near.y, 0.5), sh.z + 0.12), near, v), axis: OVER }), twist: -90,
      pole: [V(-1, 0, -0.15), V(-1, 0.55, -0.6)], protraction: [10, -12], elevation: [2, -2], rhythm: tempo(FROM_TOP), levels: { ...PULL, deltoid_lateral: 0.8, latissimus_dorsi: 0.2, biceps: 0.35, lower_back: 0.35 }, gear: (frames) => dumbbells(10)(b, frames), near: atTop(b, log),
    });
  },

  // Корпус наклонён совсем немного: гантели идут вдоль ног и живота к груди, локти поднимаются выше кистей
  'n894': (fig, log) => {
    const b = new Girdle(fig, held(fig, log, 14)), T = bend(b, { hip: 0.845, lean: 34, neck: [-5, -5, -4] }, 0.3, log), sh = b.joint('upper_arm_r');
    const front = b.patch('front', /^(thigh|pelvis|spine|scapula|clavicle)/), skin = (y, gap) => press(b, front, V(0, y, 0.75), Z.clone().negate(), 0.054 / Math.cos(rad(30)) + gap, 0.28).z;
    const far = V(-0.2, 0.7, sh.z), top = V(-0.215, sh.y - 0.185, skin(sh.y - 0.185, 0.02)), mid = V(-0.21, sh.y - 0.42, Math.max(sh.z, skin(sh.y - 0.42, 0.04))), side = (a) => V(-Math.cos(rad(a)), -Math.sin(rad(a)), 0);
    log(`корпус: плечи ${T.s.toArray().map(cm).join(' ')}, у груди гантель ${top.toArray().map(cm).join(' ')}, на полпути ${mid.toArray().map(cm).join(' ')}`);
    return row(b, log, {
      grips: 'r', far, out: DOWN, path: (v, at) => ({ p: curve(at, mid, top, v), axis: side(lerp(0, 12, v)) }), twist: -90, body: (u) => { for (const s of SIDES) b.arm[s].upward = lerp(0, 10, u); },
      pole: [V(-1, 0, -0.2), V(-0.9, 1, -0.2)], protraction: [6, -4], elevation: [-4, 8], rhythm: tempo(FROM_TOP),
      levels: { deltoid_lateral: 1, deltoid_posterior: 0.8, trapezius_upper: 0.85, trapezius_middle: 0.85, trapezius_lower: 0.6, biceps: 0.5, rhomboids: 0.35, lower_back: 0.3 }, gear: (frames) => dumbbells(10)(b, frames), near: atTop(b, log),
    });
  },

  // Широкий хват, корпус параллелен полу: гриф идёт к верху груди, как в жиме лёжа наоборот
  'n55': (fig, log) => {
    const b = new Body(fig, { slant: 14 }), half = 0.41, T = bend(b, { feet: { x: 0.15, z: 0, yaw: 12 }, hip: 0.79, lean: 82, neck: [-5, -5, -5] }, 0.45, log);
    const end = press(b, trunk(b), T.point(0.13).addScaledVector(T.front, 0.25), T.front.clone().negate(), 0.016), near = V(-half, end.y, end.z), low = V(-half, 0.3, T.s.z + 0.005);
    return row(b, log, {
      far: low, out: DOWN, path: (v, at) => ({ p: curve(at, V(-half, lerp(at.y, near.y, 0.5), T.s.z), near, v), axis: OVER }), twist: -90, wrist: [0, 6],
      pole: [V(-1, 0, -0.1), V(-1, 1, 0)], protraction: [10, -14], elevation: [2, -3], rhythm: tempo(FROM_TOP), levels: PULL,
      track: (_, v, p) => ({ bar: [round(p.y), round(p.z)] }), gear: () => [{ kind: 'barbell', plates: [10] }],
      near: (res) => { atTop(b, log)(res); const part = b.patch('legs', /^(thigh|shin)/), k = res.extra.bar.map(([y, z], i) => toLine(b.surface(part, res.frames[i].world), V(-0.25, y, z), V(0.25, y, z)).gap - 0.014); log(`гриф до ног: самое близкое ${cm(Math.min(...k))} см, внизу он на ${cm(Math.min(...res.extra.bar.map(([y]) => y)))} см`); },
    });
  },

  // Одна гантель перед бедром, другая рука висит вдоль тела: локоть ведёт и всё время выше кисти
  'n237': (fig, log) => {
    const b = new Girdle(fig, held(fig, log, 14)), front = b.patch('front', /^(thigh|pelvis|spine|scapula|clavicle)/);
    dress(b, openHand(fig, LOOSE), ['l']);
    b.setArm('l', { flexion: 1, abduction: 7, elbow: 14, supination: -95 });
    for (let i = 0; i < 2; i++) stand(b, { feet: FEET, hip: 0.873, lean: 2, spine: 0, neck: [-1, -1, -1], load: [[0.14, V(-0.14, 0.95, 0.16)]] }, i ? log : null);
    const skin = (y, gap) => press(b, front, V(0, y, 0.45), Z.clone().negate(), 0.058 / Math.cos(rad(30)) + gap, 0.28).z, low = V(-0.165, 0.78, skin(0.78, 0.004)), mid = V(-0.17, 0.98, skin(0.98, 0.03)), top = V(-0.175, 1.235, skin(1.235, 0.014)), side = (a) => V(-Math.cos(rad(a)), -Math.sin(rad(a)), 0);
    b.arm.l.upward = 0;
    return row(b, log, {
      one: true, grips: 'r', far: low, out: DOWN, path: (v, at) => ({ p: curve(at, mid, top, v), axis: side(lerp(0, 14, v)) }), twist: -90, straight: 9, protraction: [0, 0], elevation: [-6, 9], body: (u) => { b.arm.r.upward = lerp(0, 12, u); },
      pole: [V(-0.8, 0, -0.2), V(-0.9, 1, -0.1)], rhythm: tempo([{ id: 'top', dur: 1 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.4 }]), levels: only(UPRIGHT), gear: (frames) => dumbbells(12, { only: 'r' })(b, frames), near: atTop(b, log),
    });
  },

  // Кисти на внутренних скосах EZ-грифа: хват узкий, поэтому локти поднимаются выше кистей и образуют букву «V»
  'n1059': (fig, log) => {
    const b = new Girdle(fig, { slant: 14 }), G = { x: 0.108, y: -0.026, slope: -0.448 }, front = b.patch('front', /^(thigh|pelvis|spine|scapula|clavicle)/);
    for (let i = 0; i < 2; i++) stand(b, { feet: { ...FEET, x: 0.17 }, hip: 0.868, lean: 2, spine: 0, neck: [-1, -1, -1], load: [[0.25, V(0, 0.95, 0.14)]] }, i ? log : null);
    const skin = (y, gap) => Math.max(...[y, y - G.y, y - 0.026].map((h) => press(b, front, V(0, h, 0.45), Z.clone().negate(), 0.014 + gap, 0.2).z)), at = (y, gap) => V(-G.x, y, skin(y, gap));
    const low = at(0.78, 0.004), mid = at(1.0, 0.05), top = at(1.25, 0.022), axis = ezAxis(Y, G.slope).negate();
    return row(b, log, {
      far: low, out: DOWN, path: (v, far) => ({ p: curve(far, mid, top, v), axis }), twist: -45, straight: 7, protraction: [2, 2], elevation: [-6, 10], body: turning(b), wrist: [0, 4],
      pole: [V(-0.8, 0, -0.2), V(-0.9, 1, -0.1)], rhythm: tempo(FROM_TOP), levels: UPRIGHT, track: (_, v, p) => ({ bar: ezBar(p, Y, G.y).map((k) => round(k)) }), gear: () => [{ kind: 'ezbar', plates: [5] }], near: atTop(b, log),
    });
  },

  // Гриф от колен вверх разгоняют таз и ноги, руки включаются в самом конце
  'n952': (fig, log) => hipPull(new Girdle(fig, { slant: 14 }), log, {
    feet: FEET, levels: { gluteus_maximus: 1, deltoid_lateral: 0.9, trapezius_upper: 1, trapezius_middle: 0.8, quadriceps: 0.5, hamstring: 0.5, lower_back: 0.5, deltoid_anterior: 0.35, calves: 0.3, forearm: 0.3 }, gear: () => [{ kind: 'barbell', plates: [10] }],
  }),

  // Сидя верхом лицом к спинке 45°, стопы на полу: руки поднимаются вперёд и в стороны почти до горизонтали
  'n1546': (fig, log) => {
    const b = new Girdle(fig, held(fig, log));
    b.setArms({ flexion: 45, abduction: 6, elbow: 14, supination: -90, protraction: 10 });
    const S = astride(b, { top: 0.45, width: 0.27, thick: 0.07, tilt: 45, seat: 0.4, rise: 4 }, { behind: 0.11, sink: 0.03, feet: { x: 0.42, z: 0.13, yaw: 38 } }, log);
    const a = rad(33), e = rad(16), way = thumbsUp({ low: HANG.d, out: V(-Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), bend: 13, girdle: [HANG.girdle, [0, 8, 10]] });
    return fly(b, log, {
      road: road([{ id: 'up', dur: 1.6, way, a: 0, b: 1 }, { id: 'top', dur: 0.8, way, a: 1 }, { id: 'down', dur: 2.2, way, a: 1, b: 0 }, { id: 'touch', dur: 0.3, way, a: 0 }], 1.6),
      hang: way(0), lead: [[way, 0, 1]], begin: [-45, 0, 45], levels: { ...YRAISE, deltoid_anterior: 0.8, deltoid_posterior: 0.5 }, gear: (frames) => [...light(3)(b, frames), deskGear(S)],
    });
  },

  // Лёжа грудью на скамье 35°, ноги прямые: прямые руки поднимаются на одну линию с корпусом
  'n1502': (fig, log) => {
    const { b, T, gear } = onIncline(fig, log, { top: 0.41, width: 0.27, thick: 0.07, back: 0.72, seat: 0.36, rise: 4, tilt: 35 }, 3), way = thumbsUp({ low: HANG.d, out: T(Math.sin(rad(37)), Math.cos(rad(37)), 0.03), bend: 7, girdle: [HANG.girdle, [-6, 8, 14]] });
    return fly(b, log, {
      road: road([{ id: 'up', dur: 1.6, way, a: 0, b: 1 }, { id: 'top', dur: 1, way, a: 1 }, { id: 'down', dur: 2.2, way, a: 1, b: 0 }, { id: 'touch', dur: 0.3, way, a: 0 }], 1.6),
      hang: way(0), lead: [[way, 0, 1]], begin: [-45, 0, 45], levels: YRAISE, gear,
    });
  },

  // Четыре буквы подряд, между ними руки возвращаются в вис
  'n1550': (fig, log) => {
    const { b, T, gear } = onIncline(fig, log, { top: 0.41, width: 0.27, thick: 0.07, back: 0.72, seat: 0.36, rise: 4, tilt: 35 }, 2);
    const hang = stood(b, HANG, -45), up = (out, girdle) => thumbsUp({ low: HANG.d, out, bend: HANG.bend, girdle: [HANG.girdle, girdle] });
    const y = up(T(0.7, 0.71, 0.03), [-8, 8, 14]), t = up(T(1, 0, 0.03), [-14, 2, 4]), w = between(hang, { upper: T(0.8, -0.45, 0.22), fore: T(0.45, 0.8, 0.12), axis: T(0.5, -0.1, -0.85), girdle: [-18, -4, 0] });
    const side = { upper: T(0.2, -0.98, 0.02), fore: T(0.05, 0, -1), axis: T(0, -1, 0), girdle: [-6, -4, 0] }, l0 = between(hang, side), l = between(side, { ...side, fore: T(0.966, 0.03, -0.2), girdle: [-14, -5, 0] });
    const letter = (id, way) => [{ id, dur: 1.4, way, a: 0, b: 1 }, { id, dur: 0.8, way, a: 1 }, { id, dur: 1.5, way, a: 1, b: 0 }, { id, dur: 0.2, way, a: 0 }];
    return fly(b, log, {
      road: road([...letter('hold', y), ...letter('t', t), ...letter('w', w), { id: 'l', dur: 1.1, way: l0, a: 0, b: 1 }, { id: 'l', dur: 1.1, way: l, a: 0, b: 1 }, { id: 'l', dur: 0.8, way: l, a: 1 }, { id: 'l', dur: 1.1, way: l, a: 1, b: 0 }, { id: 'l', dur: 1.1, way: l0, a: 1, b: 0 }, { id: 'l', dur: 0.2, way: l0, a: 0 }], 1.4),
      hang: y(0), lead: [[y, 0, 1]], begin: [-45, 0, 45], gear,
      levels: { trapezius_lower: 1, trapezius_middle: 0.9, rhomboids: 0.6, deltoid_posterior: 0.6, infraspinatus: 0.5, teres_minor: 0.5, deltoid_lateral: 0.4 },
    });
  },
};
