// Подвижность плеч и груди: круги руками, движения по стене, растяжка груди и шеи, хлопки, прямые удары, буквы руками.
import * as THREE from 'three';
import { V, lerp, rad, round, s5, tempo } from './lib/kit.mjs';
import { flat, person } from './lib/barbench.mjs';
import { Body, SIDES, cm } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { swing, wide } from './lib/dbfly.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { LONG, LOOSE, part, stay, trunk } from './lib/hamstretch.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { armTo } from './lib/flow-limbs.mjs';
import { FPS, curve, loop } from './lib/jumps-air.mjs';
import { ball, back, fighter, omit, put, track } from './lib/boxing.mjs';
import { stand } from './lib/base.mjs';
import { FLAT } from './bench-press.mjs';
import { armPath, arms, atDoor, backToWall, calmRoll, longFingers, onShoulders, onWall, pose as armAt, sidePalm, standing, straight, toward, twistOf, wheel } from './lib/mobchest.mjs';

const FEET = { x: 0.125, z: 0, yaw: 8 };
const TAU = Math.PI * 2;
/** Поворот грудной клетки в мире. */
const chestTurn = (b) => new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('spine_05')]);

// ---------- круги ----------
const ROUND = { deltoid_anterior: 0.9, deltoid_lateral: 0.8, deltoid_posterior: 0.8, supraspinatus: 0.5, infraspinatus: 0.5, trapezius_middle: 0.45, trapezius_upper: 0.4, serratus_anterior: 0.4 };
/**
 * Круг за period секунд: way 1 — руки идут вперёд и вверх (вращение назад), −1 — вверх сзади (вращение вперёд). from — с какой доли круга он начинается.
 * ring — рука по кругу (wheel); отрезки — вверх и вниз — делятся там, где руки выше и ниже всего.
 */
function circling(b, log, { ring, way, from, period, stand, levels = ROUND, body }) {
  const spin = (t) => from + (way * t) / period, high = (f) => ring.at(f).y, N = 720, all = Array.from({ length: N }, (_, i) => (i / N) * period);
  const top = all.reduce((p, t) => (high(spin(t)) > high(spin(p)) ? t : p)), low = all.reduce((p, t) => (high(spin(t)) < high(spin(p)) ? t : p)), snap = (t) => round(Math.round(t * 15) / 15);
  const [a, c] = [snap(top), snap(low)], phases = a < c ? [{ id: 'up', from: 0, to: a }, { id: 'down', from: a, to: c }, { id: 'up', from: c, to: period }] : [{ id: 'down', from: 0, to: c }, { id: 'up', from: c, to: a }, { id: 'down', from: a, to: period }];
  const pose = (t) => { const f = spin(t), u = ring.at(f); body(u); ring.put(f); stand(); return {}; };
  let worst = 0;
  for (let i = 0; i < 24; i++) { pose((i / 24) * period); worst = Math.max(worst, twistOf(b)); }
  log(`круг ${period} с: выше всего в ${top.toFixed(2)}, ниже всего в ${low.toFixed(2)} с, поворот плеча до ${worst.toFixed(0)}°`);
  return loop(b, log, { rhythm: { total: period, phases: phases.filter((p) => p.to - p.from > 0.01), u: (t) => 0.5 + 0.5 * Math.cos((TAU * (t - top)) / period) }, pose, levels, gear: () => [], fps: 15 });
}
/** Грудь расправляется, когда руки сверху и сзади, и чуть округляется, когда они спереди и внизу. */
const chestWith = (b) => (u) => { const open = -0.9 * (0.5 + 0.5 * u.y) - 0.8 * (0.5 - 0.5 * u.z); b.pitch = 0.6; b.spine = { flexion: [0, 0, 0.4 + open * 0.6, 0.6 + open, 0.6 + open] }; b.neck = { flexion: [-0.4 - open * 0.8, -0.4 - open * 0.8, -0.4 - open * 0.8] }; };

/** Прямая рука по кругу в осях груди, по ходу вращения назад: перед собой, вверх, за спиной вниз. u — куда смотрит рука, m — куда согнулся бы локоть. */
const ARMS = [
  { u: V(-0.10, 0.02, 1), m: V(0.25, 1, 0), protraction: 9, elevation: 1 },
  { u: V(-0.15, 0.7, 0.7), m: V(0.35, 0.7, -0.7), protraction: 5, elevation: 5 },
  { u: V(-0.26, 0.96, 0.02), m: V(0.75, 0.2, -0.65), protraction: -3, elevation: 9 },
  { u: V(-0.68, 0.68, -0.27), m: V(0.68, 0.74, 0.15), protraction: -10, elevation: 5 },
  { u: V(-0.85, 0.02, -0.52), m: V(-0.21, 0.906, 0.363), protraction: -13, elevation: 0 },
  { u: V(-0.55, -0.7, -0.45), m: V(-0.56, 0.19, 0.4), protraction: -9, elevation: -3 },
  { u: V(-0.16, -0.98, -0.05), m: V(-0.15, 0, 1), protraction: -1, elevation: -4 },
  { u: V(-0.10, -0.7, 0.7), m: V(0.1, 0.7, 0.7), protraction: 5, elevation: -2 },
];
const armCircles = (fig, log, { way, from, period = 2.8 }) => {
  const b = new Body(fig);
  longFingers(b);
  b.setArms({ flexion: 2, abduction: 8, elbow: 8, supination: -80 });
  const stand = standing(b, FEET, { knee: 4 }, log), keys = ARMS.map((k) => ({ ...k, quat: toward(b, k.u, k.m), elbow: 8, supination: -82, hand: 0, deviation: 0 })), first = wheel(b, keys).when(from);
  return circling(b, log, { ring: wheel(b, calmRoll(b, keys)), way, from: first, period, stand, body: chestWith(b) });
};

/** Локоть по кругу, пальцы на плече, по ходу вращения назад: вперёд, вверх, назад, вниз. */
const ELBOWS = [
  { u: V(-0.30, -0.05, 0.95), m: V(-0.1, 1, 0.05), protraction: 13, elevation: 3 },
  { u: V(-0.42, 0.6, 0.68), m: V(0, 0.7, -0.7), protraction: 8, elevation: 11 },
  { u: V(-0.66, 0.75, 0.05), m: V(0.4, 0.4, -0.8), protraction: -2, elevation: 15 },
  { u: V(-0.85, 0.42, -0.32), m: V(0.5, 0.7, -0.5), protraction: -12, elevation: 9 },
  { u: V(-0.86, -0.2, -0.46), m: V(-0.1, 1, -0.1), protraction: -16, elevation: 1 },
  { u: V(-0.72, -0.67, -0.12), m: V(-0.17, 0.2, 0.97), protraction: -11, elevation: -4 },
  { u: V(-0.48, -0.86, 0.18), m: V(0, 0.1, 1), protraction: -2, elevation: -6 },
  { u: V(-0.30, -0.66, 0.69), m: V(0, 0.72, 0.69), protraction: 8, elevation: -3 },
];
const elbowCircles = (fig, log, { way, from, period = 2.6 }) => {
  const b = new Body(fig);
  b.setArms({ flexion: 2, abduction: 8, elbow: 8, supination: -80 });
  const stand = standing(b, FEET, { knee: 4 }, log), body = chestWith(b);
  body(V(0, 0, 0)); stand();
  const ring = onShoulders(b, ELBOWS, { spots: [[0.045, 0.06, -0.01], [0.02, 0.06, 0.04]] }, log);
  const res = circling(b, log, { ring, way, from, period, stand, body });
  log(`пальцы до плеча между местами подбора, мм: ${[0.02, 0.15, 0.27, 0.4, 0.52, 0.65, 0.77, 0.9].map((f) => { ring.put(f); return ring.check().map((v) => v.toFixed(1)).join('/'); }).join('  ')}; плечо ${cm(b.joint('upper_arm_r').y)}`);
  return res;
};

// ---------- стена ----------
const WALL = { kind: 'wall', z: 0, width: 1.7, height: 2.25 };
/** Внизу и наверху короткая пауза, вверх и вниз — одинаково медленно. Цикл начинается внизу. */
const SLIDE = [{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.0 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.0 }];
const BLADES = { trapezius_lower: 1, trapezius_middle: 0.9, rhomboids: 0.8, serratus_anterior: 0.35, infraspinatus: 0.6, teres_minor: 0.6, deltoid_lateral: 0.5, deltoid_posterior: 0.5 };
/**
 * Спиной к стене: локти, предплечья и тыльная сторона кистей скользят по ней вверх и вниз. up — плечо к горизонтали [внизу, наверху], °; fore — предплечье от отвеса наружу [внизу, наверху], °;
 * girdle — лопатка: { protraction, elevation } [внизу, наверху].
 */
function slidingBack(fig, log, { feet, knee, lumbar, tilt, up, fore, girdle, rhythm = SLIDE, levels = BLADES }) {
  const b = new Body(fig), H = openHand(fig, { spread: 2 });
  dress(b, H);
  const angle = (h) => [rad(lerp(...up, h)), rad(lerp(...fore, h))], hold = (h) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(...girdle.protraction, h), elevation: lerp(...girdle.elevation, h) }); };
  b.setArms({ flexion: -8, abduction: 88, elbow: 88, supination: -90 });
  b.aim('r', { u: V(-1, 0, -0.25), m: V(0, 1, 0), bend: 88, twist: 0 });
  hold(0.5);
  b.mirror('r', ['arm']);
  const stand = backToWall(b, { feet, knee, lumbar, tilt }, log);
  const where = (h, S, L, off) => {
    const [a, c] = angle(h), dz = off[0] - S.z, l1 = Math.sqrt(L.upper ** 2 - dz ** 2), l2 = Math.sqrt(L.fore ** 2 - (off[1] - off[0]) ** 2);
    const elbow = V(S.x - l1 * Math.cos(a), S.y + l1 * Math.sin(a), off[0]), dir = V(-Math.sin(c), Math.cos(c), 0);
    return { elbow, wrist: elbow.clone().addScaledVector(dir, l2).setZ(off[1]), q: H.turn(V(0, 0, -1), dir) };
  };
  const slide = onWall(b, { n: 1, body: (h) => { hold(h); stand.put(); }, where }, log);
  for (const u of [0, 0.5, 1]) { slide.put(u); log(`  u ${u}: таз, лопатки, затылок до стены ${stand.gaps().map((g) => g.toFixed(1)).join(' ')} мм`); }
  return cycle(b, log, { rhythm: tempo(rhythm), levels, pose: (u) => { slide.put(u); return {}; }, gear: () => [{ ...WALL, turn: 180 }] });
}

/** Лицом к стене: предплечья стоят на ней ребром, лопатки уходят вперёд, и предплечья скользят вверх. low и high — локоть относительно плечевого сустава [наружу, вверх], м. */
function slidingFront(fig, log, { low, high, fore, blades, rhythm, levels }) {
  const b = new Body(fig), H = openHand(fig, { spread: 1 }), feet = { x: 0.11, z: -0.36, yaw: 6 };
  dress(b, H);
  b.setArms({ flexion: 60, abduction: 5, elbow: 100, supination: -80 });
  const stand = standing(b, feet, { knee: 4, share: 0 }, log), pro = (h) => lerp(...blades.protraction, part(h, 0, 0.42)), at = (h) => part(h, 0.1, 1);
  let lean = 2;
  const where = (h, S, L, off) => {
    const k = at(h), dx = lerp(low[0], high[0], k), dy = lerp(low[1], high[1], k), c = rad(lerp(...fore, k)), dir = V(-Math.sin(c), Math.cos(c), 0), elbow = V(S.x - dx, S.y + dy, -off[0]);
    return { elbow, wrist: elbow.clone().addScaledVector(dir, Math.sqrt(L.fore ** 2 - (off[1] - off[0]) ** 2)).setZ(-off[1]), q: H.turn(V(-Math.cos(c), -Math.sin(c), 0), dir), need: -off[0] - Math.sqrt(L.upper ** 2 - dx ** 2 - dy ** 2) };
  };
  // тело наклоняется в стене целиком, от голеностопов: ровно настолько, чтобы локоть остался на ней
  const trunk = (a, air = 0) => { b.pitch = a; b.spine = { flexion: [0, 0, 0.5, 0.8 - 0.3 * air, 0.8 - 0.3 * air] }; b.neck = { flexion: [-0.6 - a / 3, -0.6 - a / 3, -0.6 - a / 3] }; return stand(0.8 * Math.sin(rad(a))); };
  const body = (h, off, air = 0) => {
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: pro(h), elevation: lerp(...blades.elevation, at(h)) });
    for (let i = 0; i < 6; i++) { trunk(lean, air); const S = b.joint('upper_arm_r'), d = where(h, S, arms(b), off).need - S.z; if (Math.abs(d) < 5e-5) break; lean += (d / 1.32) * 57.3; }
  };
  const slide = onWall(b, { n: -1, body, where }, log);
  for (const u of [0, 0.4, 1]) { slide.put(u); log(`  u ${u}: наклон тела ${lean.toFixed(1)}°, голова z ${cm(b.joint('head').z)}, локоть на ${cm(b.joint('forearm_r').y - b.joint('head').y)} см выше основания головы`); }
  return cycle(b, log, { rhythm: tempo(rhythm), levels, pose: (u) => { slide.put(u); return {}; }, gear: () => [{ ...WALL, width: 1.3 }] });
}

// ---------- растяжка ----------
const OPEN = { 'pectoralis_major_clavicular@r': 1, 'pectoralis_major_sternocostal@r': 1, 'pectoralis_major_abdominal@r': 0.8, 'deltoid_anterior@r': 0.5, 'biceps_brachii_short@r': 0.4, 'coracobrachialis@r': 0.4 };
/** Весь повтор растяжки: pose(u, t, breath) ставит тело; u — глубина, 1 — сильнее всего. */
const stretching = (b, log, { S, pose, levels, gear = () => [], ...more }) => {
  for (const t of [0, 0.5, 1]) pose(S.u(t), t, S.breath(t));
  const res = cycle(b, log, { rhythm: S, levels, gear, ...more, pose: (_, t) => pose(S.u(t), t, S.breath(t)) ?? {} });
  return res;
};
/** На каком отрезке повтора мы сейчас и какая его доля прошла. */
const stage = ({ phases, total }, t) => { const x = ((t % total) + total) % total, p = phases.find((q) => x < q.to) ?? phases.at(-1); return [p.id, (x - p.from) / (p.to - p.from)]; };

// ---------- буквы руками ----------
/**
 * Три буквы по очереди, каждая — из опущенных рук: подъём, задержка, медленный возврат, короткая пауза. letters — [{ id, way: [[доля пути, рука], …], time: [подъём, возврат], с }]; цикл начинается с задержки первой буквы.
 * hang — рука внизу; body(k, id) ставит тело: k — насколько поднята буква.
 */
function spelling(b, log, { hang, letters, body, levels, held = 0.7, rest = 0.2 }) {
  const list = [], add = (id, dur, i, f) => { const from = list.at(-1)?.to ?? 0; list.push({ id, from, to: round(from + dur), i, f }); };
  letters.forEach(({ id, time: [up, down] }, i) => { if (i) add(id, up, i, s5); add(id, held, i, () => 1); add('down', down, i, (k) => 1 - s5(k)); add('touch', rest, i, () => 0); });
  add(letters[0].id, letters[0].time[0], 0, s5);
  const total = list.at(-1).to, way = letters.map((l) => armPath(b, [[0, hang], ...l.way])), now = (t) => { const x = ((t % total) + total) % total, p = list.find((q) => x < q.to) ?? list.at(-1); return [p, p.f((x - p.from) / (p.to - p.from))]; };
  const pose = (t) => { const [p, k] = now(t); way[p.i](k); body(k, letters[p.i].id); return {}; };
  for (const { id, from } of list.filter((p, i) => p.f(1) === 1 && p.f(0) === 1)) { pose(from + 0.1); const h = b.hand('r'); log(`буква ${id.toUpperCase()}: локоть ${h.elbow.toArray().map(cm).join(' ')}, кисть ${h.wrist.toArray().map(cm).join(' ')}, поворот плеча ${twistOf(b).toFixed(0)}°, центр тяжести ${b.com().toArray().map(cm).join(' ')}`); }
  // отрезки с одним именем подряд склеиваются
  const phases = list.reduce((out, { id, from, to }) => { if (out.at(-1)?.id === id) out.at(-1).to = to; else out.push({ id, from, to }); return out; }, []);
  return cycle(b, log, { rhythm: { total, phases, u: (t) => now(t)[1] }, pose: (_, t) => pose(t), levels, gear: () => [] });
}

export const moves = {
  // Руки идут вперёд и вниз, поднимаются сзади. Картинка — руки впереди
  'n1112': (fig, log) => armCircles(fig, log, { way: -1, from: 0 }),
  // Руки поднимаются вперёд и вверх, опускаются за спиной. Картинка — руки вверху и чуть сзади
  'n1113': (fig, log) => armCircles(fig, log, { way: 1, from: 3 }),
  // Пальцы на плечах, локти идут вверх сзади и вниз впереди
  'n1120': (fig, log) => elbowCircles(fig, log, { way: -1, from: 0.03 }),
  // То же назад: локти поднимаются впереди и опускаются сзади
  'n1121': (fig, log) => elbowCircles(fig, log, { way: 1, from: 0.4 }),
  // Спиной к стене, пятки у плинтуса: из прямого угла в локтях руки выпрямляются вверх
  'n1064': (fig, log) => slidingBack(fig, log, { feet: { x: 0.1, z: 0.068, yaw: 8 }, knee: 3, lumbar: 1.5, tilt: 0, up: [0, 63], fore: [2, 17], girdle: { protraction: [-14, -9], elevation: [-2, 7] } }),
  // «Ангелы»: стопы на полшага от стены, колени мягкие; локти от рёбер до буквы Y
  'n1427': (fig, log) => slidingBack(fig, log, { feet: { x: 0.13, z: 0.2, yaw: 10 }, knee: 22, lumbar: 2.5, tilt: -2, up: [-46, 48], fore: [24, 26], girdle: { protraction: [-15, -10], elevation: [-5, 5] } }),
  // Предплечья ребром на стене: лопатки вперёд, локти до высоты подбородка
  'n1620': (fig, log) => slidingFront(fig, log, {
    low: [0.04, -0.1], high: [0.08, 0.12], fore: [8, 14], blades: { protraction: [-5, 15], elevation: [-3, 3] }, rhythm: SLIDE,
    levels: { serratus_anterior: 1, trapezius_lower: 0.6, deltoid_anterior: 0.5, trapezius_middle: 0.3, trapezius_upper: 0.25, infraspinatus: 0.3 },
  }),
  // Правое предплечье на косяке, левая нога шагает вперёд, грудь проходит мимо руки
  'n1451': (fig, log) => {
    const b = new Body(fig), S = stay({ hold: 3, out: 2.4, rest: 0.6, back: 2.4, more: 1.6 }), Z = -0.225, LONGER = 0.36;
    const put = atDoor(b, {
      T: { pitch: [1, 3], yaw: [0, 9], pelvis: [0, -2], spine: [[0, 0, 0, 0, 0], [0, 0, -1, -2, -2]], turn: [[0, 0, 0, 0, 0], [0, 1, 2, 2, 2]], neck: [[-0.5, -0.5, 0], [0, 0, 2]], look: [0, -3], protraction: [5, -13], elevation: [-1, -4] },
      hips: (u) => [lerp(0.879, 0.852, u), lerp(-0.175, 0.03, u)], elbow: [-0.425, 0.012],
      // шаг: стопа отрывается носком последней, идёт низко над полом и ставится целиком
      feet: (u, k) => ({ r: { x: 0.1, z: Z, yaw: 6, heel: 15 * part(u, 0.25, 1) }, l: { x: 0.1, z: Z + LONGER * k, y: 0.036 * Math.sin(Math.PI * k) ** 2, yaw: 5, heel: 14 * Math.sin(Math.PI * k) ** 2 * (1 - k) } }),
    }, log);
    const foot = (t) => { const [id, k] = stage(S, t); return id === 'up' ? part(k, 0.06, 0.58) : id === 'down' ? 1 - part(k, 0.42, 0.94) : id === 'touch' ? 0 : 1; };
    return stretching(b, log, { S, levels: OPEN, pose: (u, t, air) => { put(u, foot(t), air); }, gear: () => [{ kind: 'mobdoor', x: -0.395, z: 0, width: 0.9, height: 2.04, side: 0.29 }] });
  },
  // Правая ладонь на стене сбоку, корпус отворачивается от прямой руки
  'n1450': (fig, log) => {
    const b = new Body(fig), S = stay({ hold: 3, out: 2.0, rest: 0.4, back: 2.2, more: 1.8, near: 0.88, give: 0.08 });
    const { put, wall } = sidePalm(b, {
      T: { yaw: [-17, 5], turn: [[-2, -2, -3, -4, -4], [0.5, 0.5, 1, 1.5, 1.5]], look: [2, 4], pitch: [1, 0], spine: [[0, 0, 0, 0.5, 0.5], [0, 0, -0.5, -1.5, -1.5]], protraction: [3, -14], elevation: [-1, -4] },
      feet: { r: { x: 0.12, z: 0, yaw: 6 }, l: { x: 0.12, z: 0, yaw: 10 } }, knee: 4, behind: 32, bend: 5, fingers: V(0, 0.3, -1), pole: V(0, -1, -0.45),
    }, log);
    return stretching(b, log, { S, levels: OPEN, pose: (u, t, air) => { put(u, air); }, gear: () => [{ kind: 'wall', x: round(wall[0], 1e3), z: -0.1, turn: 90, width: 1.4, height: 2.1 }] });
  },
  // Руки вытянуты вперёд, таз смотрит прямо, корпус поворачивается то вправо, то влево
  'n1305': (fig, log) => {
    const b = new Body(fig), S = { total: 8.4, phases: [{ id: 'hold', from: 0, to: 2.1 }, { id: 'up', from: 2.1, to: 4.2 }, { id: 'hold', from: 4.2, to: 6.3 }, { id: 'down', from: 6.3, to: 8.4 }], u: (t) => 0.5 - 0.5 * side(t) };
    // −1 — вправо, 1 — влево; за время задержки поворот становится чуть глубже
    const side = (t) => { const [id, k] = stage(S, t), sgn = (t % 8.4) < 2.1 || id === 'down' ? -1 : 1, near = 0.93; return id === 'hold' ? sgn * lerp(near, 1, s5(k)) : lerp(-sgn, sgn * near, s5(k)); };
    longFingers(b);
    b.setArms({ flexion: 85, abduction: 4, elbow: 8, supination: -82 });
    const stand = standing(b, FEET, { knee: 5, share: 0.6 }, log), TURN = [5, 6, 8, 10, 11];
    const pose = (t) => {
      const k = side(t);
      b.pitch = 1; b.yaw = 2.5 * k;
      b.spine = { flexion: [0, 0, 0.3, 0.3, 0.3], rotation: TURN.map((a) => a * k) }; b.neck = { flexion: -0.5, rotation: 4 * k };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: 9, elevation: -2 });
      b.aim('r', { u: V(-0.03, 0.03, 1).applyQuaternion(chestTurn(b)), m: V(0.25, 1, 0).applyQuaternion(chestTurn(b)), bend: 8, twist: 6 });
      b.mirror('r', ['arm']);
      stand();
      for (const s of SIDES) b.step(s, FEET);
    };
    for (const t of [0, 3.15, 4.2]) { pose(t); const c = V(0, 0, 1).applyQuaternion(chestTurn(b)); log(`${t} с: грудь повёрнута на ${(Math.atan2(c.x, c.z) * 57.3).toFixed(0)}°, таз ${b.hips().toArray().map(cm).join(' ')}, поворот плеча ${twistOf(b).toFixed(0)}°`); }
    return cycle(b, log, { rhythm: S, pose: (_, t) => { pose(t); return {}; }, levels: { obliques: 1, lower_back: 0.6, rhomboids: 0.3 }, gear: () => [] });
  },
  // Голова наклонена к левому плечу, правая рука тянется вниз
  'n1388': (fig, log) => {
    const b = new Body(fig), S = stay({ hold: 3.2, out: 2.0, rest: 0.4, back: 2.2, more: 1.6, near: 0.88, give: 0.08 });
    b.fingers.r = LONG; b.fingers.l = LOOSE;
    b.setArms({ flexion: 2, abduction: 6, elbow: 12, supination: -78 });
    const stand = standing(b, { x: 0.11, z: 0, yaw: 8 }, { knee: 3, share: 0.3 }, log);
    return stretching(b, log, { S, levels: { 'trapezius_upper@r': 1, 'scalenes@r': 0.9, 'sternocleidomastoid@r': 0.8, 'levator_scapulae@r': 0.8, 'splenius@r': 0.5, 'deltoid_lateral@r': 0.4 }, pose: (u, t, air) => {
      trunk(b, { pitch: [0.5, 0.5], spine: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], side: [[0, 0, 0, 0, 0], [0, 0, 0, 0.5, 1.5]], neck: [[-0.2, -0.2, -0.1], [1, 1, 0]] }, u, air);
      b.neck.side_bend = [14 * u, 12.5 * u, 9 * u];
      b.setArm('r', { flexion: 2, abduction: lerp(6, 7.5, u), rotation: lerp(0, -6, u), elbow: lerp(12, 3, u), supination: lerp(-78, -86, u), hand: 0, protraction: 0, elevation: lerp(-1, -10, u) });
      b.setArm('l', { flexion: 2, abduction: 6, elbow: 12, supination: -78, elevation: lerp(-1, -4, u) });
      stand();
    } });
  },
  // Лёжа на прямой скамье: лёгкие гантели тянут руки ниже скамьи, на каждом выдохе чуть глубже
  'n1570': (fig, log) => {
    const b = flat(person(fig, 14, { r: KNURL }, log), log), S = stay({ hold: 3, out: 2.4, rest: 0.4, back: 2.8, more: 1.8, near: 0.94, give: 0.045 });
    // у этой растяжки выход — это подъём гантелей над грудью
    const NAMES = { down: 'up', touch: 'top', up: 'down', hold: 'hold' }, rhythm = { total: S.total, phases: S.phases.map((p) => ({ ...p, id: NAMES[p.id] })), u: (t) => 1 - S.u(t) };
    return swing(b, log, {
      way: wide(b, { open: 91, half: 0.13, line: [0.03, 0.05], bend: [33, 22], girdle: [[-16, -6], [-10, -6]] }), start: { u: V(-0.2, 1, 0.08).normalize(), m: V(1, 0, 0), bend: 28, twist: 0 }, first: 1, rhythm,
      levels: { pectoralis_major_clavicular: 0.9, pectoralis_major_sternocostal: 1, pectoralis_major_abdominal: 0.8, deltoid_anterior: 0.5, biceps_brachii_short: 0.4, coracobrachialis: 0.4 },
      gear: (frames) => [{ kind: 'bench', ...FLAT, alone: true }, ...dumbbells(8)(b, frames)],
    });
  },
  // Руки через стороны вверх, над головой ладони встречаются, и сразу вниз. Цикл начинается с хлопка
  'n1197': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 2 }), T = 1.5;
    dress(b, H);
    const stand = standing(b, FEET, { knee: 4, share: 0.4 }, log), body = (k) => { const x = -2.2 * k; b.pitch = 0.5; b.spine = { flexion: [0, 0, 0.3 * x, 0.4 * x, 0.5 * x] }; b.neck = { flexion: [-0.3 - 0.4 * x, -0.3 - 0.4 * x, -0.3 - 0.3 * x] }; };
    // над головой: ладонь к ладони, локти мягко согнуты и смотрят в стороны
    body(1);
    Object.assign(b.arm.r, armAt(b, { u: V(-0.4, 0.9, 0.1), m: V(0.7, 0.3, 0.6), protraction: 2, elevation: 12, elbow: 30, supination: -60 }));
    stand();
    const top = armTo(b, 'r', { p: (S) => V(-H.lift + 0.001, S.y + 0.462, S.z + 0.03), q: H.turn(V(-1, 0, 0), V(0, 1, 0.1)), pole: V(-1, 0, 0.35) }), clap = { ...b.arm.r, quat: b.arm.r.quat.clone(), fixed: b.arm.r.fixed.clone() };
    log(`хлопок: локоть согнут на ${top.bend.toFixed(0)}°, предплечье ${top.supination.toFixed(0)}°, запястье ${b.joint('hand_r').toArray().map(cm).join(' ')}, поворот плеча ${twistOf(b).toFixed(0)}°`);
    const way = armPath(b, [
      [0, armAt(b, { u: V(-0.17, -0.98, 0.04), m: V(-0.12, 0, 1), elbow: 12, supination: -84, elevation: -2 })],
      [0.42, armAt(b, { u: V(-0.98, -0.02, 0.12), m: V(0.1, 0.25, 1), elbow: 10, supination: -86, protraction: -4, elevation: 1 })],
      [0.8, armAt(b, { u: V(-0.62, 0.78, 0.08), m: V(0.72, 0.5, 0.48), elbow: 16, supination: lerp(-84, top.supination, 0.6), protraction: -2, elevation: 8 })],
      [1, clap],
    ]);
    // к хлопку ладони приходят на ходу и сразу отскакивают
    const k = curve([[0, 1, 0, 0], [0.07, 0.995, -0.35], [0.76, 0, 0], [0.84, 0, 0], [1.499, 1, 0.75]], 0), rhythm = { total: T, phases: [{ id: 'top', from: 0, to: 0.1 }, { id: 'down', from: 0.1, to: 0.8 }, { id: 'up', from: 0.8, to: T }], u: (t) => k(((t % T) + T) % T) };
    return loop(b, log, { rhythm, fps: FPS, levels: { deltoid_lateral: 1, deltoid_anterior: 0.6, supraspinatus: 0.6, trapezius_upper: 0.5, trapezius_middle: 0.4, serratus_anterior: 0.35 }, pose: (t) => { const u = rhythm.u(t); body(u); way(u); stand(); return {}; }, gear: () => [] });
  },
  // Прямые удары по очереди из ровной стойки. Цикл начинается с вытянутой правой
  'n1311': (fig, log) => {
    const b = fighter(fig), T = 1.8, foot = { ...ball(b, { x: 0.155, z: 0, yaw: 8 }), yaw: 8, heel: 0, up: 0 }, arm = (k) => ({ at: [0.098 * k, -0.115, 0.2], pole: [0.5 * k, -1, 0], twist: 20, dev: -6, pro: 4, up: 2 });
    const S = { yaw: 0, pitch: 4, roll: 0, flex: 2, turn: 0, side: 0, hip: 0.862, cx: 0, cz: 0.05, tilt: 0, look: [0, -0.04, 1], feet: { l: { ...foot }, r: { ...foot } }, arms: { l: arm(1), r: arm(-1) } };
    const hit = (s) => { const k = s === 'r' ? -1 : 1, o = s === 'r' ? 'l' : 'r'; return { yaw: -17 * k, turn: -4 * k, pitch: 5, hip: 0.853, cx: 0.015 * -k, cz: 0.062, arms: { [s]: { at: [0.03 * k, -0.1, 0.58], pole: [0.85 * k, -0.7, 0], twist: -80, dev: 0, pro: 16, up: 5 }, [o]: { at: [-0.1 * k, -0.118, 0.175] } }, feet: { [s]: { yaw: -8, heel: 18 } } }; };
    const R = hit('r'), L = hit('l'), home = (o) => back(S, o), H = T / 2;
    const at = track(S, [
      [0, R], [0.05, R], [0.4, { arms: home(R).arms }], [0.45, omit(home(R), 'arms')], ...straight(S, L, 'l', H - 0.4, H),
      [H + 0.05, L], [H + 0.4, { arms: home(L).arms }], [H + 0.45, omit(home(L), 'arms')], ...straight(S, R, 'r', T - 0.4, T).slice(0, -1),
    ], T);
    let worst = 0;
    const res = loop(b, log, {
      rhythm: tempo([0, 1].flatMap(() => [{ id: 'top', dur: 0.1 }, { id: 'down', dur: 0.35 }, { id: 'touch', dur: 0.1 }, { id: 'up', dur: 0.35 }])), levels: { deltoid_anterior: 1, triceps: 0.6, obliques: 0.6, chest: 0.4, deltoid_lateral: 0.35 }, gear: () => [], fps: FPS,
      pose: (t) => { const r = put(b, at(t)); worst = Math.max(worst, r.off); if (Math.abs(t % H) < 0.02 || Math.abs(t % H - 0.47) < 0.02) log(`${t.toFixed(2)} ${r.info}`); return {}; },
    });
    log(`запястья мимо цели до ${worst.toFixed(1)} мм`);
    return res;
  },
  // Стоя: прямые руки через стороны в T, наискось в Y и перед собой в I
  'n1395': (fig, log) => {
    const b = longFingers(new Body(fig)), arm = (u, m, more) => armAt(b, { u, m, elbow: 5, ...more });
    const hang = arm(V(-0.17, -0.98, 0.05), V(-0.14, 0, 1), { elbow: 9, elevation: -2 }), stand = standing(b, { x: 0.105, z: 0, yaw: 8 }, { knee: 3, share: 0.5 }, log);
    return spelling(b, log, {
      hang, letters: [
        { id: 't', time: [1.3, 1.4], way: [[1, arm(V(-0.99, 0.03, -0.13), V(-0.1, 0.5, 0.85), { protraction: -15, elevation: -5 })]] },
        { id: 'y', time: [1.6, 1.7], way: [[0.55, arm(V(-0.72, 0.05, 0.62), V(0.35, 0.75, 0.45), { protraction: -6, elevation: -4 })], [1, arm(V(-0.68, 0.72, -0.05), V(0.5, 0.45, 0.72), { protraction: -12, elevation: -1 })]] },
        { id: 'i', time: [1.9, 2.0], way: [[0.5, arm(V(-0.14, 0.05, 1), V(0.25, 1, 0), { protraction: 2, elevation: -3 })], [1, arm(V(-0.2, 0.97, 0.03), V(0.55, 0.1, -0.7), { protraction: -7, elevation: 3 })]] },
      ],
      body: (k, id) => { const x = -(id === 't' ? 1.6 : 1.1) * k; b.pitch = 0.5; b.spine = { flexion: [0, 0, 0.2 * x, 0.5 * x, 0.5 * x] }; b.neck = { flexion: -0.2 - 0.35 * x }; stand(); },
      levels: { trapezius_middle: 1, trapezius_lower: 1, deltoid_lateral: 0.8, deltoid_posterior: 0.8, rhomboids: 0.6, supraspinatus: 0.5, infraspinatus: 0.4, serratus_anterior: 0.4 },
    });
  },
  // В наклоне: руки свисают и по очереди поднимаются в Y, T и W, лопатки сходятся
  'n1609': (fig, log) => {
    const b = longFingers(new Body(fig)), LEAN = 62, down = V(0, -Math.cos(rad(LEAN)), Math.sin(rad(LEAN))), arm = (u, m, more) => armAt(b, { u, m, elbow: 6, ...more });
    const hang = arm(down.clone().add(V(-0.06, 0, 0)), V(0.1, 1, 0.4), { elbow: 10, protraction: 9, elevation: -1 });
    Object.assign(b.arm.r, hang); b.mirror('r', ['arm']);
    const feet = { x: 0.14, z: 0, yaw: 9 }, set = { feet, hip: 0.832, lean: LEAN, spine: [0, 0, -0.5, -0.5, -0.5], neck: [-7, -8, -8] };
    stand(b, set, log);
    const z = b.hips().z, own = b.com().z;
    return spelling(b, log, {
      hang, letters: [
        { id: 'y', time: [1.4, 1.5], way: [[0.5, arm(V(-0.42, 0.42, 0.8), V(0.3, 0.85, -0.3), { protraction: -2, elevation: 0 })], [1, arm(V(-0.62, 0.77, -0.08), V(0.6, 0.5, 0.62), { protraction: -13, elevation: 0 })]] },
        { id: 't', time: [1.4, 1.5], way: [[0.5, arm(V(-0.72, -0.12, 0.68), V(0.35, 0.8, 0.5), { protraction: -4, elevation: -3 })], [1, arm(V(-0.98, 0.06, -0.14), V(0, 0.55, 0.82), { protraction: -16, elevation: -4 })]] },
        { id: 'w', time: [1.4, 1.5], way: [[0.45, arm(V(-0.42, -0.62, 0.62), V(-0.1, 0.75, 0.6), { elbow: 62, protraction: -4, elevation: -4 })], [1, arm(V(-0.74, -0.56, -0.36), V(-0.35, 0.8, 0.3), { elbow: 92, supination: -84, protraction: -18, elevation: -6 })]] },
      ],
      body: (k) => { b.spine = { flexion: [0, 0, -0.5 - 0.4 * k, -0.5 - 0.8 * k, -0.5 - 0.8 * k] }; for (let i = 0; i < 2; i++) { const h = b.hips(); b.shift.x -= h.x; b.shift.y += 0.832 - h.y; b.shift.z += z - 0.5 * (b.com().z - h.z - (own - z)) - h.z; } b.step('r', feet); b.mirror('r', ['leg']); },
      levels: { trapezius_middle: 1, trapezius_lower: 1, trapezius_upper: 0.2, deltoid_posterior: 0.6, deltoid_lateral: 0.3, rhomboids: 0.6, infraspinatus: 0.5, teres_minor: 0.5, lower_back: 0.2 },
    });
  },
};
