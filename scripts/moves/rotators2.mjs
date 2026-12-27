// Вращения плеча с лёгкими гантелями и резиной: лёжа на боку, на животе, сидя, стоя; маятник; тяга грифа поперёк корпуса.
import { V, lerp, round, s5, tempo } from './lib/kit.mjs';
import { Body, Y } from './lib/body.mjs';
import { elbowOnly, onThigh } from './lib/base.mjs';
import { otherSide } from './lib/crunches.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { INWARD, OUTWARD, TURN, bell, dial, holding, report, rotate } from './lib/rotators2.mjs';
import { Blades } from './lib/rearcable.mjs';
import { rowAcross } from './lib/rotators2-across.mjs';
import { proneOnArm, sideOnIncline } from './lib/rotators2-bench.mjs';
import { bandClear, chain, straight } from './lib/rotators2-chain.mjs';
import { circles, pendulum } from './lib/rotators2-hang.mjs';
import { F, armOnSide, headOnArm, headOnPillow, matGear, onto, overRoll } from './lib/rotators2-side.mjs';
import { elbowOnKnee } from './lib/rotators2-sit.mjs';
import { ready, tether, tucked } from './lib/rotators2-stand.mjs';
import { palmOnHip } from './lib/sidelying.mjs';

const FRONT = V(-1, 0, 0); // куда смотрит лежащий на левом боку
const AHEAD = V(0, 0, 1), ASIDE = V(-1, 0, 0); // у стоящего: вперёд и вправо, наружу от правой руки
/** Поворот с резиной: в конце пауза, обратно медленнее. */
const PULL = tempo([{ id: 'top', dur: 0.9 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.5 }]);

export const moves = {
  // На боку на коврике, под головой подушка, между локтем и боком свёрнутое полотенце: предплечье от «прямо вперёд» почти до отвеса
  'n1030': (fig, log) => {
    const b = new Body(fig, holding(fig, log)), pillow = 0.16;
    headOnPillow(b, { pillow, legs: { ahead: 14, bend: 40 } }, log);
    b.grasp(holding(fig), ['r']);
    Object.assign(b.arm.r, { protraction: 0, elevation: 0 });
    const { u, roll } = overRoll(b, { k: 0.92, thick: 0.042, r: 0.034 }, log), h = b.joint('head');
    return rotate(b, log, { u, front: FRONT, side: Y, from: 0, to: 78, levels: OUTWARD, kg: 2, floor: F, gear: [matGear(-0.05, 1.83), { kind: 'pillow', top: F + pillow, base: F, at: [round(h.x), round(h.z + 0.08)], size: [0.4, 0.28] }, roll] });
  },

  // На боку на коврике без опор: голова на вытянутой руке, гантель поднимается от коврика перед животом
  'n1453': (fig, log) => {
    const b = new Body(fig, holding(fig, log));
    headOnArm(b, { legs: { ahead: 14, bend: 40 } }, log);
    b.grasp(holding(fig), ['r']);
    Object.assign(b.arm.r, { protraction: 0, elevation: 0 });
    const u = armOnSide(b, {}, log);
    return rotate(b, log, { u, front: FRONT, side: Y, from: -42, to: 70, levels: OUTWARD, kg: 2, floor: F, gear: [matGear(0.17, 2.08)] });
  },

  // На скамье: голова на согнутой руке, предплечье от горизонтали почти до отвеса, наверху пауза
  'n264': (fig, log) => {
    const b = new Body(fig, holding(fig, log)), top = 0.44;
    headOnArm(b, { reach: 40, bend: 135, tip: -8, legs: { ahead: 5, bend: 104 } }, log);
    onto(b, top);
    b.grasp(holding(fig), ['r']);
    Object.assign(b.arm.r, { protraction: 0, elevation: 0 });
    const u = armOnSide(b, {}, log);
    return rotate(b, log, { u, front: FRONT, side: Y, from: 0, to: 88, levels: OUTWARD, kg: 3, floor: top, gear: [{ kind: 'bench', top, width: 0.3, length: 1.3, thick: 0.08, from: -0.42, alone: true, at: [0.1, 0, 0] }] });
  },

  // На скамье работает нижняя рука: плечо лежит на подушке перед грудью, предплечье поднимается от пола рядом со скамьёй к противоположному плечу.
  // Считается на левом боку левой рукой, потом тело отражается: в приложении человек лежит на правом боку
  'n1384': (fig, log) => {
    const b = new Body(fig, holding(fig, log)), top = 0.46, pillow = 0.165, AHEAD = 38 * Math.PI / 180;
    const u = V(-Math.sin(AHEAD), -0.12, -Math.cos(AHEAD)).normalize(), front = V(-Math.cos(AHEAD), 0, Math.sin(AHEAD)), low = -42, high = 64, m = dial(u, front, Y);
    const arm = (iters = 60) => elbowOnly(b, 'l', { u, m: m(low), bend: 90, twist: 0, iters });
    b.setArm('l', { flexion: 60, abduction: 0, rotation: 0, elbow: 90, supination: -80 });
    let first = true;
    headOnPillow(b, { pillow, tip: -14, protraction: 14, legs: { ahead: 5, bend: 104 }, own: () => { if (first) { b.aim('l', { u, m: m(low), bend: 90, twist: 0 }); first = false; } return arm(); } }, log);
    onto(b, top);
    const h = b.joint('head'), put = palmOnHip(b, { up: 0.06 }, log);
    put(200);
    const res = rotate(b, log, { s: 'l', u, front, side: Y, from: low, to: high, levels: {}, kg: 2, floor: top, pose: () => { put(8); } }), out = otherSide(fig, res), { grip, gripL, ...extra } = out.extra, X = -0.1;
    const { hand, ...held } = extra.gear[0];
    return { ...out, extra: { ...extra, grip: gripL, levels: INWARD, gear: [held, { kind: 'bench', top, width: 0.3, length: 1.3, thick: 0.08, from: -0.46, alone: true, at: [X, 0, 0] }, { kind: 'pillow', top: top + pillow, base: top, at: [round(-h.x), round(h.z + 0.06)], size: [0.28, 0.24] }] } };
  },

  // На животе на ровной скамье: плечо отведено в сторону параллельно полу, предплечье висит и поворачивается вперёд, пока не станет параллельно полу
  'n232': (fig, log) => {
    const b = new Body(fig, holding(fig, log)), top = 0.47, hip = proneOnArm(b, { top, reach: 0.75 }, log), from = round(hip - 0.025);
    b.grasp(holding(fig), ['r']);
    Object.assign(b.arm.r, { protraction: -8, elevation: -2 });
    return rotate(b, log, { u: V(-1, 0.02, 0), front: V(0, -1, 0), side: V(0, 0, 1), from: 0, to: 86, levels: { ...OUTWARD, 'deltoid_posterior@r': 0.6, 'trapezius_lower@r': 0.35 }, kg: 2, gear: [{ kind: 'bench', top, width: 0.3, length: round(0.5 - from), thick: 0.08, from, alone: true }] });
  },

  // Боком на наклонной скамье: почти прямая верхняя рука поднимается из положения перед грудью, пока не встанет под 55° к полу
  'n491': (fig, log) => {
    const b = new Body(fig, holding(fig, log)), bench = { kind: 'incline', top: 0.42, z: 0, width: 0.29, thick: 0.07, tilt: 36, back: 0.86, seat: 0.36, rise: 4, adjust: true }, HIGH = 55, kg = 3;
    sideOnIncline(b, bench, { z: 0.07, roll: 42, side: 3.5, feet: { r: { x: 0.48, z: 0.25, toe: V(1, 0, 0.14) }, l: { x: 0.55, z: 0, toe: V(1, 0, -0.06) } } }, log);
    b.grasp(holding(fig), ['r']);
    const way = (k) => { const a = lerp(0, HIGH, k) * Math.PI / 180; Object.assign(b.arm.r, { protraction: lerp(8, -4, k), elevation: lerp(0, 2, k) }); return { u: V(Math.cos(a), Math.sin(a), 0), m: V(0, 0, -1), bend: 12, twist: 0, wrist: 0 }; };
    b.aim('r', way(0));
    for (let i = 0; i < 4; i++) elbowOnly(b, 'r', { ...way(0), iters: 150 });
    for (let i = 1; i <= 10; i++) elbowOnly(b, 'r', way(i / 10));
    let worst = 0;
    const res = cycle(b, log, { rhythm: TURN, grips: 'r', levels: { 'deltoid_lateral@r': 1, 'deltoid_posterior@r': 0.9, 'supraspinatus@r': 0.6, 'trapezius_middle@r': 0.55, 'trapezius_upper@r': 0.45, 'infraspinatus@r': 0.35, 'rhomboids@r': 0.35 }, gear: (frames) => [bell(b, frames, kg), bench], pose: (k) => { worst = Math.max(worst, elbowOnly(b, 'r', way(k)).error); } });
    log(`ошибка подбора до ${worst.toFixed(1)}, ${b.text()}`);
    report(b, log, res, { kg });
    return res;
  },

  // Стоя, локоть прижат к боку: предплечье по очереди уходит наружу и к животу, между ними — через положение «прямо вперёд»
  'n1287': (fig, log) => {
    const b = ready(new Body(fig, holding(fig, log)), {}, log), { u } = tucked(b, { thick: 0.015 }, log), OUT = 48, IN = -42, mid = -IN / (OUT - IN);
    const parts = [['hold', 0.8, 1, 1], ['back', 1.5, 1, mid], ['rest', 0.25, mid, mid], ['in', 1.3, mid, 0], ['in2', 0.7, 0, 0], ['back2', 1.5, 0, mid], ['rest2', 0.25, mid, mid], ['out', 1.3, mid, 1]], phases = [], total = parts.reduce((s, [, d]) => s + d, 0);
    let from = 0;
    for (const [id, dur] of parts) phases.push({ id, from: round(from), to: round(from += dur) });
    const clock = (t) => { let x = ((t % total) + total) % total; for (const [, d, a, z] of parts) { if (x <= d) return lerp(a, z, s5(x / d)); x -= d; } return 1; };
    const res = rotate(b, log, { u, front: AHEAD, side: ASIDE, from: IN, to: OUT, rhythm: { total, phases, u: clock, rising: () => true }, levels: { ...OUTWARD, 'subscapularis@r': 1, 'teres_major@r': 0.5, 'deltoid_posterior@r': 0.4 }, kg: 2 });
    res.extra.fit = [0.4, round(0.8 + 1.5 + 0.25 + 1.3 + 0.35)];
    return res;
  },

  // Стойка справа: лента тянет предплечье наружу, рука поворачивается к животу; между локтем и боком мягкий валик
  'n356': (fig, log) => {
    const b = ready(new Body(fig, holding(fig, log, 14, 0.009)), {}, log), { u, roll } = tucked(b, { thick: 0.05 }, log), h = b.hand('r');
    return rotate(b, log, { u, front: AHEAD, side: ASIDE, from: 38, to: -47, rhythm: PULL, levels: INWARD, kg: 0, gear: (f, t) => [roll, ...tether({ x: -1.16, z: h.elbow.z + 0.24, y: h.elbow.y }, log)(f, t)] });
  },

  // Стойка слева: лента идёт перед животом, рука поворачивается наружу; между локтем и боком мягкий валик
  'n265': (fig, log) => {
    const b = ready(new Body(fig, holding(fig, log, 14, 0.009)), {}, log), { u, roll } = tucked(b, { thick: 0.05 }, log), h = b.hand('r');
    return rotate(b, log, { u, front: AHEAD, side: ASIDE, from: -47, to: 48, rhythm: PULL, levels: OUTWARD, kg: 0, gear: (f, t) => [roll, ...tether({ x: 0.76, z: h.elbow.z + 0.24, y: h.elbow.y }, log)(f, t)] });
  },

  // Маятник: ладонь на сиденье стула, рука с гантелью висит свободно и описывает круги, сначала в одну сторону, потом в другую
  'n1452': (fig, log) => {
    const b = new Body(fig, holding(fig, log)), kg = 2, chair = { kind: 'stretchchair', x: 0.28, z: 0.86, height: 0.94, half: 0.225, r: 0.016, turn: 180 }, plan = circles();
    const res = pendulum(b, log, {
      feet: { r: { x: 0.13, z: -0.28, yaw: 14 }, l: { x: 0.12, z: 0.06, yaw: 6 } }, hip: 0.795, lean: 59, spine: [2, 3, 3, 3, 2], neck: [-3, -3, -3], over: 0.09, palm: [0.215, 0.425], plan,
      levels: { 'supraspinatus@r': 0.6, 'infraspinatus@r': 0.6, 'teres_minor@r': 0.6, 'subscapularis@r': 0.5, 'deltoid_posterior@r': 0.35, erector_spinae: 0.35 }, gear: (frames) => [bell(b, frames, kg), chair],
    });
    res.extra.fit = [0, 1, 2, 3].map((n) => round((n * plan.period) / 4));
    report(b, log, res, { kg });
    return res;
  },

  // Сидя, подошвы вместе: локоть стоит на поднятом и отведённом колене, предплечье от «прямо вперёд» до отвеса
  'n1512': (fig, log) => {
    const b = new Body(fig, holding(fig, log)), { u } = elbowOnKnee(b, {}, log);
    b.grasp(holding(fig), ['r']);
    return rotate(b, log, { u, front: AHEAD, side: Y, from: -8, to: 90, levels: OUTWARD, kg: 2, floor: F, gear: [{ kind: 'mat', width: 1.6, length: 0.7, thick: F, z: 0.1 }] });
  },

  // Гриф лежит поперёк тела, шарнир справа: рука тянет конец грифа под блином к груди, локоть уходит в сторону до уровня плеча
  'n1382': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, 0.025, 14, log), slant: 14 });
    return rowAcross(b, log, {
      body: { feet: { r: { x: 0.13, z: -0.36, yaw: 16 }, l: { x: 0.13, z: 0.17, yaw: 4 } }, hip: 0.745, lean: 45, spine: [1, 1, 1, 1, 0], neck: [-6, -6, -5], over: 0.1 },
      mine: { y: 0.06, hold: 2.1, plates: [20, 10] }, low: [-0.02, 0.02], reach: 0.565, high: [0.26, -0.03], mid: [0.5, 0.01], poles: [V(-0.5, 0, -1), V(-0.9, 0.3, -0.7), V(-0.9, 0.6, -0.45)],
      support: (o) => onThigh(o, 'l', { k: 0.74, up: V(0.1, 1, 0.3), pole: V(1, 0.2, -0.4), slant: 0 }, log),
      rhythm: tempo([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.2 }]),
      levels: { 'latissimus_dorsi@r': 1, 'teres_major@r': 0.8, 'deltoid_posterior@r': 0.9, 'trapezius_middle@r': 0.9, 'trapezius_lower@r': 0.6, 'rhomboids@r': 0.6, 'biceps@r': 0.5, 'brachialis@r': 0.4, erector_spinae: 0.35 },
    });
  },

  // Стойка позади и чуть сбоку, чтобы лента не тёрлась о руку; большой палец смотрит вверх: жим вперёд, поворот предплечья при локте на высоте плеча и подъём прямой руки
  'n1513': (fig, log) => {
    const b = ready(new Blades(fig, holding(fig, log, 14, 0.009)), { feet: { r: { x: 0.12, z: -0.2, yaw: 14 }, l: { x: 0.11, z: 0.17, yaw: 5 } }, hip: 0.845 }, log), side = V(-0.97, 0, 0.24).normalize(), ahead = V(0.24, 0, 0.97).normalize();
    const poses = {
      fold: { u: V(-0.42, -0.86, -0.3).normalize(), f: V(0.13, 0.41, 0.9).normalize(), axis: V(-0.3, -0.95, 0), pull: -8, lift: -2, upward: 0 },
      press: { ...straight(V(-0.05, 0.01, 1), V(-1, -0.6, 0), 13), axis: V(-0.3, -0.95, 0), pull: 20, lift: 0, upward: 4 },
      down: { ...straight(V(-0.07, -1, 0.02), V(-0.5, 0, -0.85)), axis: V(0.72, 0, -0.69), pull: 2, lift: 0, upward: 0 },
      front: { ...straight(V(-0.1, 0, 1), V(-1, -0.4, 0)), axis: V(-0.25, -0.97, 0), pull: 8, lift: 0, upward: 9 },
      over: { ...straight(V(-0.16, 0.8, 0.58), V(-1, -0.1, -0.2)), axis: V(-0.3, 0, 0.95), pull: 4, lift: 7, upward: 26 },
      mid: { u: V(-0.42, -0.9, 0.08).normalize(), f: V(-0.06, 0.2, 1).normalize(), axis: V(-0.5, -0.86, 0), pull: -2, lift: 0, upward: 6 },
      stop: { u: side, f: V(0, 1, 0), axis: V(-0.8, 0, 0.6), pull: -8, lift: 0, upward: 14 },
      turned: { u: side, f: ahead.clone().multiplyScalar(0.94).add(V(0, 0.34, 0)).normalize(), axis: V(-0.8, -0.6, 0), pull: -6, lift: 0, upward: 14 },
    };
    // Из согнутого положения руку сразу вниз не опускаем: верхняя полоса ленты прошла бы сквозь предплечье
    const parts = [['hold', 0.7, 'press'], ['back', 1.3, 'press', 'fold'], ['press', 1.4, 'fold', 'press'], ['press2', 0.3, 'press'], ['back2', 1.3, 'press', 'fold'], ['elbow', 1.2, 'fold', 'stop'], ['wait', 0.2, 'stop'], ['turn', 1.2, 'stop', 'turned'], ['turn2', 0.5, 'turned'], ['turn3', 1.3, 'turned', 'stop'], ['drop', 1.9, 'stop', 'mid', 'down'], ['raise', 1.9, 'down', 'front', 'over'], ['raise2', 0.5, 'over'], ['lower', 1.4, 'over', 'press']];
    const res = chain(b, log, {
      poses, parts, gear: tether({ x: -1.1, z: -1.4, y: 1.6, height: 1.78, tight: 1.15 }, log),
      levels: { 'deltoid_anterior@r': 1, 'deltoid_lateral@r': 0.8, 'pectoralis_major_clavicular@r': 0.5, 'serratus_anterior@r': 0.6, 'subscapularis@r': 0.5, 'infraspinatus@r': 0.4, 'triceps@r': 0.4, 'trapezius_upper@r': 0.3 },
    });
    const at = (id, k = 1) => { const p = res.tempo.phases.find((e) => e.id === id); return round(lerp(p.from, p.to, k)); };
    res.extra.fit = [at('hold', 0.5), at('back'), at('wait', 0.5), at('turn2', 0.5), at('drop'), at('raise', 0.5), at('raise2', 0.5)];
    bandClear(b, res, log, { every: 1 });
    return res;
  },
};
