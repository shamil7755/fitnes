// Неподвижные картинки: трицепс, предплечья, шея. Позы берутся из готовых движений или считаются теми же помощниками.
import * as THREE from 'three';
import { V, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Y, Z, along, at as mm, cm, elbowTo, facing, flip, flipQ } from './lib/body.mjs';
import { ezBar, onBench, onThigh, square, stand } from './lib/base.mjs';
import { barEnd, shortest, wheelOf } from './lib/cable.mjs';
import { cables } from './lib/cablefly.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL, dumbbells, elbows } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { cup, dress, openHand, planted } from './lib/hands.mjs';
import { barbellPress } from './lib/lying.mjs';
import { armsUp, blades, onFloor, press, toChest } from './lib/presses.mjs';
import { onToes, pushUp } from './lib/pushups.mjs';
import { loose } from './lib/skulls.mjs';
import { root } from './lib/solve.mjs';
import { layPalm, tangent } from './lib/neck-hands.mjs';
import { skull as skullOf } from './lib/neck-skull.mjs';
import { lay, touch } from './lib/stretch-touch.mjs';
import { SOFT } from './lib/gait.mjs';
import { ONE, frameAt, freeze } from './lib/still.mjs';
import { EZ, chestOn, ezOver, skull } from './lib/still-arms.mjs';
import { STANCE } from './biceps.mjs';
import { FLAT, LYING } from './bench-press.mjs';
import { TECH as DIP, dips } from './dips.mjs';
import { SITTING as SEATED } from './pec-deck.mjs';
import { INCLINE, SITTING } from './incline-bench-press.mjs';

const ONE4 = tempo([{ id: 'up', dur: 1.4 }, { id: 'top', dur: 0.3 }, { id: 'down', dur: 1.4 }, { id: 'touch', dur: 0.3 }]);
const TRI = { triceps: 1 }, BACK = Z.clone().negate(), PALMS_UP = { supination: [-175, 20], deviation: [-28, 32] };
const PUSH = { triceps: 1, chest: 0.5, deltoid_anterior: 0.45 };
const RACK = { width: 1.12, z: -0.3, below: 0.09 };
const girdle = (b, a, sides = SIDES) => { for (const s of sides) Object.assign(b.arm[s], a); return b; };
const held = (fig, slant, log, r = KNURL) => ({ ...gripFor(fig, r, slant, log), slant });
/** На прямой скамье, стопы на полу. */
const flat = (b, log, bench = FLAT) => onBench(b, { bench, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log);
/** Работает только локоть, поза одна. */
const still = (fig, log, set) => elbows(fig, log, { rhythm: ONE, levels: TRI, ...set, arm: () => set.arm });
const at = (res, u) => freeze(res, frameAt(res, u));
/** Узкий хват: локти у корпуса. */
const NARROW = { half: 0.23, curve: 4, lockout: 8, wrist: -16, slant: 12, pole: V(-0.6, -1, 0.7), start: { flexion: -45, abduction: 12, rotation: 0, elbow: 100, supination: -165 } };

export const moves = {
  // Локти вдоль корпуса, ладони друг к другу: гантели внизу у рёбер
  's1342': (fig, log) => {
    const b = flat(blades(armsUp(new Body(fig, held(fig, 8, log))), [-10]), log);
    return at(press(b, log, {
      from: { u: V(-0.2, -0.2, 1).normalize(), m: V(0, 1, -0.1), bend: 95, twist: 0, y: 0.7 }, low: { x: 0.255, z: 0.235, y: 0.7 }, high: { x: 0.19, z: 0.04 }, axis: () => Z, back: 1.4,
      elbow: (h) => [elbowTo(h, V(-0.16, -1, 0.9), 60), along(h.palm, X, 4)], wrist: -6, lockout: 9, rhythm: ONE4, levels: PUSH, grips: 'r',
      gear: ({ frames }) => [{ kind: 'bench', ...FLAT, alone: true }, { kind: 'dumbbells', kg: 16, r: KNURL, spin: b.upright('r', frames[0].world) }],
    }), 0.15);
  },

  's1315': (fig, log) => {
    const res = at(barbellPress(fig, log, {
    bench: INCLINE, plates: [15], rack: { width: 1.12, z: -0.36, below: 0.08 }, free: true,
    tech: { ...SITTING, touch: 0.15, over: 0.03, rise: 0.45, ...NARROW }, rhythm: ONE4, levels: { triceps: 1, pectoralis_major_clavicular: 0.6, deltoid_anterior: 0.5 },
  }), 0.3);
    return { ...res, extra: { ...res.extra, gear: res.extra.gear.map((g) => (g.kind === 'incline' ? { ...g, rise: -2, seat: 0.33 } : g)) } }; // передний край сиденья чуть ниже: бедро лежит на нём, а не в нём
  },

  // Ладони смотрят к голове, большие пальцы наружу
  's601': (fig, log) => {
    const b = flat(blades(armsUp(new Body(fig, { slant: 12, lim: PALMS_UP })), [-10]), log);
    return at(press(b, log, {
      from: { u: V(-0.2, -0.1, 1).normalize(), m: V(0, 1, -0.1), bend: 95, twist: 90, y: 0.75 }, low: { x: 0.2, z: 0.22, until: toChest() }, high: { z: 0.05 }, axis: () => X,
      elbow: (h) => elbowTo(h, V(-0.4, -0.6, 0.8), 60), wrist: -10, rhythm: ONE4, track: (h, u, p) => ({ bar: [round(p.y), round(p.z)] }), levels: PUSH,
      gear: ({ top }) => [{ kind: 'bench', ...FLAT }, { kind: 'rack', width: RACK.width, z: RACK.z, hook: round(top - RACK.below) }, { kind: 'barbell', plates: [15] }],
    }), 0.45);
  },

  // Хват за внутренние изгибы, гриф идёт к низу груди
  's174': (fig, log) => {
    const b = flat(blades(armsUp(new Body(fig, { slant: 14 })), [-10]), log), o = BACK;
    return at(press(b, log, {
      from: { u: V(-0.4, -0.1, 0.9).normalize(), m: V(0.2, 1, 0), bend: 100, twist: -65, y: 0.75 }, low: { x: EZ.x, z: 0.21, until: toChest() }, high: { z: 0.04 }, axis: () => ezOver(o),
      elbow: (h) => elbowTo(h, V(-1, -0.6, 0.5), 30), wrist: -14, rhythm: ONE4, track: (h, u, p) => ({ bar: ezBar(p, o, EZ.y).map((v) => round(v)) }), levels: PUSH,
      gear: () => [{ kind: 'bench', ...FLAT, alone: true }, { kind: 'ezbar', plates: [10] }],
    }), 0.5);
  },

  // Свободная рука опирается о бедро
  's750': (fig, log) => {
    const b = new Body(fig, held(fig, 6, log));
    stand(b, { feet: { r: { x: 0.1, z: -0.12, yaw: 6 }, l: { x: 0.1, z: 0.14, yaw: 5 } }, hip: 0.8, lean: 64, spine: [2, 2, 1, 0, 0], neck: [-9, -9, -9], load: [[0.1, V(-0.2, 0.9, -0.2)]] }, log);
    onThigh(b, 'l', { k: 0.72, up: V(0.25, 0.4, 1), pole: V(1, 0.3, -0.4), slant: 0 }, log);
    const d = b.joint('thigh_r').sub(b.joint('upper_arm_r')).setX(0).normalize(), u = d.add(V(-0.24, 0.42, 0)).normalize(), m = square(u, V(-0.16, -1, 0));
    return still(fig, log, { b, only: true, grips: 'r', arm: { u, m, bend: 3, twist: 4, wrist: 0 }, levels: { 'triceps@r': 1, 'deltoid_posterior@r': 0.35 }, gear: dumbbells(8, { only: 'r' }) });
  },

  // Грудь на спинке, ноги по бокам сиденья, прямые: руки разогнуты назад
  's1337': (fig, log) => {
    const bench = { top: 0.41, width: 0.27, thick: 0.07, tilt: 56, back: 0.88, seat: 0.2, rise: 4 }, a = rad(bench.tilt), b = new Body(fig, held(fig, 6, log));
    girdle(b, { protraction: -8, elevation: 0 });
    b.setArms({ flexion: -40, abduction: 10, elbow: 10 });
    chestOn(b, { edge: V(0, bench.top + Math.sin(a) * bench.back, Math.cos(a) * bench.back), slope: bench.tilt, width: bench.width, length: bench.back }, { over: 0.02, spine: [0, -1, -1, -1, 0], neck: [-3, -3, -3] }, log);
    const toes = (z) => b.steps({ x: 0.27, z, yaw: 12, heel: 34 })[0];
    let far = b.hips().z - 0.8, near = b.hips().z - 0.05;
    for (let i = 0; i < 20; i++) { const z = (far + near) / 2; if (toes(z).knee > 8) near = z; else far = z; }
    const leg = toes(near);
    log(`стопы z ${near.toFixed(3)}, колени ${leg.knee.toFixed(0)}°, не хватает ${leg.miss.toFixed(0)} мм`);
    const u = V(-0.2, 0.02, -1).normalize(), m = square(u, V(-0.1, -1, 0));
    return still(fig, log, { b, grips: 'r', arm: { u, m, bend: 3, twist: 4, wrist: 0 }, levels: { triceps: 1, deltoid_posterior: 0.35 }, gear: (body, frames) => [...dumbbells(8)(body, frames), { ...bench, kind: 'curlincline', z: 0, turned: true }] });
  },

  // Прямая рукоять от нижнего блока за головой
  's121': (fig, log) => {
    const b = flat(new Body(fig, { slant: 14 }), log), a = rad(8), u = V(-0.03, Math.cos(a), -Math.sin(a)).normalize(), m = square(u, BACK), C = { kind: 'column', z: -1.0, pulley: 0.3, face: 1, hold: 'bar', r: 0.0145, width: 0.4 };
    girdle(b, { protraction: -4, elevation: -4 });
    return still(fig, log, {
      b, grips: 'r', arm: { u, m, bend: 78, twist: -90, axis: X.clone().negate(), half: 0.13, wrist: -6 },
      gear: (body, frames) => [{ kind: 'bench', ...FLAT, alone: true }, { ...C, rope: shortest(C, frames.map((f) => barEnd(C, body.hand('r', f.world).hold))) }],
    });
  },

  // На полу: блины касаются пола за головой
  's1316': (fig, log) => {
    const b = armsUp(new Body(fig, { slant: 14 })), low = 0.1625;
    onFloor(b, { floor: 0.012, feet: { x: 0.17, z: 0.42, y: 0.012, yaw: 10 } }, log);
    girdle(b, { protraction: 0, elevation: 4 });
    const spec = (lean, bend) => { const u = V(-0.03, Math.cos(rad(lean)), -Math.sin(rad(lean))).normalize(); return skull(u, square(u, BACK), bend); };
    // плечо и сгиб локтя — такие, чтобы гриф лёг на пол сразу за головой
    const S = b.joint('upper_arm_r'), y = low - S.y, z = -0.395, d = Math.hypot(y, z), l1 = 0.271, l2 = 0.325, c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
    let lean = 90 - (Math.atan2(y, -z) + Math.acos(c)) * 180 / Math.PI, bend = 180 - Math.acos((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)) * 180 / Math.PI, res;
    for (let i = 0; i < 4; i++) {
      const s = spec(lean, bend);
      res = still(fig, log, { b, arm: s, track: ({ hold }) => ({ bar: ezBar(hold, s.o, EZ.y).map((v) => round(v)) }), gear: () => [{ kind: 'mat', width: 0.62, length: 1.7, thick: 0.012, z: 0.42 }, { kind: 'ezbar', plates: [10] }] });
      const [by, bz] = res.extra.bar[0];
      log(`гриф ${cm(by)} см от пола, z ${cm(bz)}, наклон плеч ${lean.toFixed(0)}°, сгиб ${bend.toFixed(0)}°`);
      bend += (by - low) * 170;
    }
    return res;
  },

  // Плечи отклонены к голове, гантели опущены за неё
  's938': (fig, log) => {
    const bench = { ...FLAT, from: -0.24, length: 1.05 }, b = flat(new Body(fig, held(fig, 6, log)), log, bench), a = rad(20);
    girdle(b, { protraction: -2, elevation: 0 });
    const u = V(-0.05, Math.cos(a), -Math.sin(a)).normalize(), m = square(u, V(-0.05, 0, -1));
    return still(fig, log, { b, grips: 'r', arm: { u, m, bend: 88, twist: 0, wrist: 0 }, gear: (body, frames) => [{ kind: 'bench', ...bench, alone: true }, ...dumbbells(10)(body, frames)] });
  },

  // Стоя: одна гантель за головой, верхняя её голова лежит на ладонях
  's764': (fig, log) => {
    const b = new Body(fig), C = cup(fig, { spread: 0, curl: [0, 26, 18] }, log);
    dress(b, C);
    stand(b, { ...STANCE, feet: { x: 0.15, z: 0, yaw: 10 }, neck: [2, 2, 2], load: [[0.2, V(0, 1.7, -0.15)]] }, log);
    const u = V(-0.08, 1, 0.22).normalize(), bend = 108, tip = rad(5), w = V(0, Math.cos(tip), Math.sin(tip)), { q, from } = C.place(w, BACK);
    b.aim('r', { u, m: square(u, V(0.25, 0, -1)), bend, twist: -80 });
    const pose = () => {
      const r = b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), u, 40), h.a.elbow - bend, (h.wrist.x - from.x) * 1000, facing(h.m, q, 10)], { stiff: 0.1, lim: { hand: [-105, 60] } });
      b.plant('r', q);
      b.mirror('r', ['arm']);
      return { tracks: { bell: C.track(b.hand('r').wrist.sub(from), w) }, r };
    };
    log(`ошибка ${pose().r.error.toFixed(1)}, ${b.text()}`);
    return cycle(b, log, { rhythm: ONE, pose, levels: { ...TRI, deltoid_anterior: 0.25, abs: 0.2 }, gear: () => [{ kind: 'dumbbell', kg: 16, r: KNURL }] });
  },

  // Ноги прямые, пятки на второй скамье, таз внизу между ними
  's926': (fig, log) => behind(fig, log, {
    seat: 0.43, x: 0.2, bend: 84, lean: 0, hips: (b) => { const h = b.heelOn('r', { x: 0.08, z: 0.97, y: 0.43, yaw: 5, up: 62 }); return { z: (y) => h.p.z - Math.sqrt(0.8192 ** 2 - (h.p.y - y) ** 2), leg: () => b.legTo('r', { ...h, pole: Y }) }; },
    gear: () => [-0.145, 1.03].map((z) => ({ kind: 'bench', top: 0.43, width: 0.29, length: 1.2, thick: 0.075, from: -0.6, alone: true, at: [0, z, 90] })),
  }),

  // Колени согнуты, стопы на полу, ладони на переднем крае сиденья
  's1487': (fig, log) => behind(fig, log, {
    seat: 0.45, x: 0.185, bend: 72, lean: 0, hips: (b) => ({ z: () => 0.17, leg: () => b.step('r', { x: 0.11, z: 0.6, yaw: 7 }) }),
    gear: () => [{ kind: 'armschair', top: 0.45, front: 0, width: 0.47, depth: 0.42 }],
  }),

  // Сидя в тренажёре: рукояти по бокам от бёдер идут вниз
  's208': (fig, log) => {
    const S = { top: 0.43, width: 0.29, thick: 0.07, tilt: 84, back: 0.7, seat: 0.36, rise: 0 }, r = 0.0165;
    const b = onBench(new Body(fig, held(fig, 10, log, r)), { bench: S, sink: SEATED.sink, spine: SEATED.spine, head: -2, feet: { x: 0.17, z: 0.45, yaw: 10 } }, log), half = 0.275;
    girdle(b, { protraction: -4, elevation: -2 });
    const sh = b.joint('upper_arm_r'), hold = V(-half, sh.y - 0.485, sh.z - 0.05), seat = { ...S, z: round(b.hinge) }, axle = [0.68, round(b.hinge - 0.27)], tilt = rad(18);
    const axis = V(0, -Math.sin(tilt), -Math.cos(tilt));
    b.setArm('r', { flexion: -20, abduction: 12, elbow: 70, supination: -90 });
    const pose = () => { const e = b.reach('r', (h) => [mm(h.hold, hold), along(h.dir, axis), elbowTo(h, V(-0.25, 0, -1), 60)], { wrist: -8 }); b.mirror('r', ['arm']); return { at: { r: hold }, e }; };
    log(`рукоять ${hold.toArray().map(cm).join(' ')}, ошибка ${pose().e.error.toFixed(1)}, ${b.text()}`);
    return cycle(b, log, { rhythm: ONE, pose, levels: { triceps: 1, pectoralis_major_abdominal: 0.45, deltoid_anterior: 0.4 }, gear: () => [{ kind: 'armsdipseat', seat, axle, hand: [round(hold.y), round(hold.z)], half, r, tilt: round(tilt) }] });
  },

  // Упор на кольцах: корпус почти прямой, локти назад
  's605': (fig, log) => {
    const r = 0.0155, bars = { height: 1.2, width: 0.54, length: 1, r }, res = dips(fig, log, {
      tech: { ...DIP, lean: [25, 9], flare: 16, depth: -0.03, thigh: [0, -4], knee: 92, neck: -4, spine: [1, 1, 1, 0, 0], slant: 11 }, bars, rhythm: ONE4,
      levels: { triceps: 1, pectoralis_major_abdominal: 0.6, pectoralis_major_sternocostal: 0.6, deltoid_anterior: 0.45, abs: 0.25 },
    });
    const down = 0.26, f = freeze(res, frameAt(res, 0.2), { gear: [{ kind: 'armsrings', hand: [bars.width / 2, bars.height - r - down, 0], tilt: 20, r, top: 2.08, post: 0.62 }] });
    // кольца ниже, чем брусья: тело опускается вместе с ними
    return { ...f, frames: f.frames.map((k) => ({ ...k, shift: k.shift.clone().add(V(0, -down, 0)) })) };
  },

  // Обе ладони на верхней голове стоящей гантели
  's177': (fig, log) => {
    let bell;
    const kg = 24, top = 0.128 + 2 * 0.097, H = openHand(fig, { spread: 1, curl: [6, 45, 22], thumb: { thumb_01: { flexion: 6, abduction: 4, rotation: 0 }, thumb_02: { flexion: 12 }, thumb_03: { flexion: 14 } } }, log);
    const res = pushUp(fig, log, {
      hand: { ...H, q: H.turn(Y, V(0.42, 0, 1)) }, base: top - 0.002, width: 0.068, tuck: 20, lead: 0.05, gap: 0.05, wrist: -60, pole: V(-0.5, 0, -1), rhythm: ONE4, feet: (b) => onToes(b, { sole: [50, 60] }),
      levels: { triceps: 1, chest: 0.6, deltoid_anterior: 0.45, abs: 0.4 },
      gear: ({ p }) => { bell = [0, round(top / 2), round(p.z + 0.046), 0, 0, round(Math.SQRT1_2, 1e5), round(Math.SQRT1_2, 1e5)]; return [{ kind: 'dumbbell', kg, r: KNURL }]; },
    });
    const f = freeze(res, frameAt(res, 0.7));
    return { ...f, extra: { ...f.extra, tracks: { bell: [bell, bell, bell] } } };
  },

  // Лицом к башням, тросы скрещены: правая рука держит трос левой башни
  's1239': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 16, log)), { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.862, lean: 5, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1] }, log), z = b.joint('upper_arm_r').z, y = b.joint('upper_arm_r').y;
    return cables(b, log, {
      way: (u, s) => ({ p: V(-0.36, y - 0.505 + (s === 'r' ? 0.012 : -0.012), z + 0.13), pole: V(-0.35, 0, -1), axis: V(0, 0, -1) }),
      pulley: { x: 1.13, y: 1.96, z: z + 0.55 }, cross: true, own: true, picked: 3, shoulders: [{ protraction: 0, elevation: -6 }, { protraction: 0, elevation: -6 }], rhythm: ONE, levels: TRI,
    });
  },

  // Спиной к блоку: канат от нижнего ролика уходит за голову
  's126': (fig, log) => {
    const r = 0.0145, b = stand(new Body(fig, held(fig, 6, log, r)), { feet: { r: { x: 0.11, z: -0.24, yaw: 10 }, l: { x: 0.11, z: 0.2, yaw: 8 } }, hip: 0.84, lean: 12, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1] }, log);
    girdle(b, { protraction: 8, elevation: 6 });
    const u = V(-0.05, 1, 0.42).normalize(), m = square(u, V(-0.03, 0, -1)), C = { kind: 'column', z: -1.02, pulley: 0.3, face: 1, hold: 'rope', r }, long = 0.26;
    const knot = ({ hold, dir }) => { const out = hold.clone().addScaledVector(dir, -0.05), mid = V(0, out.y, out.z), d = wheelOf(C).sub(mid).normalize(); return mid.addScaledVector(d, Math.sqrt(Math.max(0.0009, long * long - out.x * out.x)) + 0.09); };
    return still(fig, log, { b, grips: 'r', arm: { u, m, bend: 88, twist: 0, wrist: 0 }, levels: { ...TRI, deltoid_anterior: 0.3, abs: 0.25 }, gear: (body, frames) => [{ ...C, rope: shortest(C, frames.map((f) => knot(body.hand('r', f.world)))) }] });
  },

  // Гирю держат за дужки, шар висит за головой
  's381': (fig, log) => {
    const r = 0.0165, b = stand(new Body(fig, held(fig, 6, log, r)), { ...STANCE, feet: { x: 0.14, z: 0, yaw: 10 }, neck: [2, 2, 2], load: [[0.2, V(0, 1.6, -0.2)]] }, log), K = { kind: 'armskettle', r, half: 0.062, drop: 0.165, ball: 0.085 };
    girdle(b, { protraction: 8, elevation: 6 });
    const u = V(-0.1, 1, 0.2).normalize(), bend = 100, w = V(0, 1, 0.1).normalize(), side = V(-K.half, -0.042, 0);
    b.aim('r', { u, m: square(u, V(0.2, 0, -1)), bend, twist: 0 });
    const pose = () => {
      const e = b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), u, 25), (h.a.elbow - bend) * 1.5, (h.hold.x - side.x) * 1000, along(h.dir, w), along(h.palm, X, 20)], { stiff: 1.5 }), h = b.hand('r').hold;
      b.mirror('r', ['arm']);
      return { at: { r: h }, e, tracks: { kettle: basis(X, w, V(0, h.y, h.z).addScaledVector(w, 0.042)) } };
    };
    log(`ошибка ${pose().e.error.toFixed(1)}, ${b.text()}`);
    return cycle(b, log, { rhythm: ONE, pose, levels: { ...TRI, deltoid_anterior: 0.3, abs: 0.3 }, gear: () => [K] });
  },

  // Дно гири смотрит вверх, предплечье отвесно
  's97': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 8, log)), { ...STANCE, feet: { x: 0.15, z: 0, yaw: 10 }, load: [[0.12, V(-0.25, 1.4, 0.2)]] }, log), a = rad(33);
    loose(b, 'l');
    const u = V(-0.2, -Math.cos(a), Math.sin(a)).normalize(), m = square(u, V(-0.36, 0, 1)), K = { kind: 'armskettle', r: KNURL, half: 0.062, drop: 0.165, ball: 0.085 };
    const res = still(fig, log, {
      b, only: true, grips: 'r', arm: { u, m, bend: 140, twist: 20, wrist: 0 }, levels: { 'forearm@r': 1, 'biceps@r': 0.6, 'brachialis@r': 0.6, 'deltoid_anterior@r': 0.4 }, gear: () => [K],
    }), h = b.hand('r'), x = h.dir.clone(), up = Y.clone().addScaledVector(x, -x.y).normalize();
    res.extra.tracks = { kettle: Array(3).fill(basis(x, up.negate(), h.hold)) };
    return res;
  },

  // Штанга в опущенных вперёд руках: правая кисть поднята, левая опущена
  's875': (fig, log) => {
    const b = stand(new Body(fig, { slant: 14 }), { ...STANCE, load: [[0.12, V(0, 1, 0.3)]] }, log), S = b.joint('upper_arm_r'), hold = (s) => V(s === 'r' ? -0.22 : 0.22, S.y - 0.36, S.z + 0.34), bend = { r: -38, l: 30 };
    for (const s of SIDES) b.aimAt(s, hold(s).add(V(0, bend[s] / 1000, -0.075)), V(s === 'r' ? -0.25 : 0.25, -1, -0.5), -88);
    const pose = () => {
      const e = SIDES.map((s) => b.reach(s, (h) => [mm(h.hold, hold(s)), along(h.dir, V(s === 'r' ? -1 : 1, 0, 0)), elbowTo(h, V(s === 'r' ? -0.2 : 0.2, -1, -0.5), 30)], { wrist: bend[s], stiff: 14 }).error);
      return { at: { r: hold('r'), l: hold('l') }, e, tracks: { bar: [round(hold('r').y), round(hold('r').z)] } };
    };
    log(`ошибки ${pose().e.map((v) => v.toFixed(1))}, ${b.text('r')} | ${b.text('l')}`);
    return cycle(b, log, { rhythm: ONE, pose, levels: { forearm: 1, brachioradialis: 0.6 }, gear: () => [{ kind: 'barbell', plates: [5] }] });
  },

  // Правая рука прямая, ладонью вверх, пальцы вниз; левая тянет их к себе
  's1685': (fig, log) => {
    const b = stand(new Body(fig), STANCE, log), dir = V(0.38, -0.2, 1).normalize(), up = square(dir, Y);
    b.spine = { rotation: -3 }; b.neck = { rotation: 4, flexion: 3 };
    b.fingers.r = openHand(fig, { spread: 1, curl: [4, 6, 5] }).fingers;
    girdle(b, { protraction: 6, elevation: -2 });
    for (let i = 0; i < 2; i++) b.aim('r', { u: dir, m: up, bend: 5, twist: 90 });
    b.arm.r.hand = -72;
    const h = b.hand('r'), mid = b.joint('middle_01_r'), tip = b.joint('middle_03_r'), f = tip.clone().sub(mid).normalize(), to = mid.clone().lerp(tip, 0.75).addScaledVector(h.palm, 0.012);
    log(`пальцы смотрят ${f.toArray().map((v) => v.toFixed(2)).join(' ')}, ладонь ${h.palm.toArray().map((v) => v.toFixed(2)).join(' ')}, место ${to.toArray().map(cm).join(' ')}`);
    b.setArm('l', { flexion: 60, abduction: 5, elbow: 50, supination: -90 });
    Object.assign(b.arm.l, { protraction: 20, elevation: -2 });
    const pole = V(0.8, -1, 0), across = V(-1, -0.15, 0).addScaledVector(h.palm, h.palm.x);
    const hand = lay(b, 'l', { host: /^(hand|index|middle|ring|little).*_r$/, hold: 'hand_r', to, n: h.palm.clone(), dir: across, pole, wrist: 20, stiff: 1, flex: [20, 25], thumb: [0, 25, 10], near: [0.4, 0.3, 0.3] }, log);
    const pose = () => { const e = touch(b, 'l', hand, { pole, iters: 60 }); return { e }; };
    const { e } = pose();
    log(`левая: ошибка ${e.error.toFixed(1)}, доворот ${e.tilt.toFixed(0)}°, ${b.text('l')}`);
    return cycle(b, log, { rhythm: ONE, pose: () => { pose(); return {}; }, levels: { flexor_carpi_radialis: 1, palmaris_longus: 1, flexor_carpi_ulnaris: 1, flexor_digitorum_superficialis: 1 }, gear: () => [] });
  },

  // Голова повёрнута влево и наклонена вниз, левая ладонь лежит на затылке, правая рука — за спиной
  's1128': (fig, log) => {
    const S = skullOf(fig), b = stand(new Body(fig), STANCE, log);
    b.neck = { flexion: [13, 12, 10], rotation: [15, 14, 14], side_bend: [3, 3, 2] };
    const H = layPalm(fig, S.sd, { at: S.at(146, 0.085), dir: tangent(146, 76), spread: [-2, -0.5, 1, 2] }, log), m = b.world()[S.joint], q = new THREE.Quaternion().setFromRotationMatrix(m).multiply(flipQ(H.q)), p = flip(H.p).applyMatrix4(m), pole = V(1, 0.15, 0.25);
    b.fingers.l = H.fingers;
    b.setArm('l', { flexion: 90, abduction: 60, rotation: 0, elbow: 125, supination: -80 });
    Object.assign(b.arm.l, { protraction: 0, elevation: 8 });
    b.aimAt('l', p, pole, -60);
    // правое предплечье лежит поперёк поясницы тыльной стороной кисти к спине
    b.fingers.r = SOFT;
    b.setArm('r', { flexion: -28, abduction: 22, rotation: -50, elbow: 85, supination: -80 });
    Object.assign(b.arm.r, { protraction: -8, elevation: 0 });
    const w = V(-0.045, 1.04, b.hips().z - 0.165);
    const pose = () => {
      const l = planted(b, 'l', { p, q, pole, wrist: -20, k: 60 }, { iters: 60 }), r = b.reach('r', (h) => [mm(h.wrist, w), along(h.palm, V(0, 0, -1), 20), elbowTo(h, V(-1, 0, -0.5), 60)], { wrist: 0 });
      return { l, r };
    };
    for (let i = 0; i < 3; i++) pose();
    const { l, r } = pose();
    log(`левая: ошибка ${l.error.toFixed(1)}, доворот ${l.tilt.toFixed(0)}°, ${b.text('l')} | правая: ${r.error.toFixed(1)}, ${b.text('r')}`);
    return cycle(b, log, { rhythm: ONE, pose: () => { pose(); return {}; }, levels: { 'levator_scapulae@r': 1, 'trapezius_upper@r': 0.7, 'splenius@r': 0.7 }, gear: () => [] });
  },

  // Голова на полпути круга: склонена к левому плечу
  's1130': (fig, log) => {
    const b = stand(new Body(fig), STANCE, log);
    for (const s of SIDES) loose(b, s);
    b.neck = { flexion: [3, 2, 1], side_bend: [11, 12, 11] };
    b.spine = { flexion: [0, 0, 0, 0, 0], side_bend: [0, 0, 0, 0, 2] };
    return cycle(b, log, { rhythm: ONE, pose: () => ({}), levels: { sternocleidomastoid: 1, scalenes: 0.8, splenius: 0.7, semispinalis_capitis: 0.7, trapezius_upper: 0.5, levator_scapulae: 0.6 }, gear: () => [] });
  },
};

/** Точка и поворот для снаряда: x — вдоль рукояти, y — вверх у снаряда. */
function basis(x, y, p) {
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
}

/** Обратные отжимания у опоры за спиной (как bench-dips): seat — её высота, x — ладони от середины, bend — сгиб локтя; hips(b) — где таз по z и как стоят ноги. */
function behind(fig, log, { seat, x, bend, lean, hips, gear }) {
  const b = new Body(fig), H = openHand(fig, { spread: 1, curl: [58, 45, 20] }, log), tip = rad(24), n = V(0, Math.cos(tip), Math.sin(tip)), ahead = V(0, -Math.sin(tip), Math.cos(tip)), q = H.turn(n, ahead.clone().add(V(-0.1, 0, 0)));
  const p = V(-x, seat - 0.024, -0.024).addScaledVector(n, 0.02 + H.lift).addScaledVector(ahead, -0.045), pole = V(-0.12, 0.1, -1), L = hips(b);
  dress(b, H);
  b.spine = { flexion: [1, 1, 1, 0, 0] };
  const body = (y) => {
    b.pitch = lean; b.neck = { flexion: 0 };
    girdle(b, { elevation: 4 });
    b.hipsAt(V(0, y, L.z(y)));
    const leg = L.leg();
    b.mirror('r', ['leg']);
    return leg;
  };
  const far = Math.sqrt(0.267 ** 2 + 0.2475 ** 2 + 2 * 0.267 * 0.2475 * Math.cos(rad(bend)));
  body(0.35);
  b.aimAt('r', p, pole, -76);
  let y = 0.32, leg, r;
  for (let i = 0; i < 4; i++) { y = root((v) => { body(v); return b.joint('upper_arm_r').distanceTo(p) - far; }, y, y + 0.01, 1e-4, 10); leg = body(y); r = planted(b, 'r', { p, q, pole, lim: { deviation: [-20, 20] } }); b.mirror('r', ['arm']); }
  log(`таз ${b.hips().toArray().map(cm).join(' ')}, колено ${leg.knee.toFixed(0)}°, не достаёт ${leg.miss.toFixed(1)}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`);
  return cycle(b, log, { rhythm: ONE, pose: () => { body(y); planted(b, 'r', { p, q, pole, lim: { deviation: [-20, 20] } }); b.mirror('r', ['arm']); return {}; }, levels: { triceps: 1, pectoralis_major_sternocostal: 0.35, pectoralis_major_abdominal: 0.35, deltoid_anterior: 0.45 }, gear });
}
