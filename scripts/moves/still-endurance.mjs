// Плавание, лыжи, велосипед, поход: одна поза на упражнение. Помощники — lib/still-endurance.mjs, снаряды — src/body/gear/stills/endurance.ts.
import { SIDES, V, X, Y, deg, done, flat, flip, handleOf, holder, loose, near, nums, one, openHand, pedal, pole, pose, rad, round, sideOf, skin, spin, strap, taut, xyz } from './lib/still-endurance.mjs';
import { moves as cardio } from './cardio.mjs';
import { LOOSE } from './lib/posterior-arms.mjs';
import { CYCLE } from '../../src/body/gear/stills/endurance.ts';

const quiet = () => {};
const A = nums;
/** Обе стороны: правая — как задано, левая — отражение (стороны заданы от середины наружу). */
const both = (f) => ({ r: f('r', -1), l: f('l', 1) });

// ---------- велотренажёр ----------
/** Тренажёр и посадка из готовой анимации. */
function machine(fig, log) {
  const res = cardio['exercise-bike'](fig, quiet), G = res.extra.gear[0], [back, down] = G.turn.map(rad);
  const hip = (w) => { const j = (n) => V(0, 0, 0).setFromMatrixPosition(w[fig.rig.index.get(n)]); return j('thigh_r').add(j('thigh_l')).multiplyScalar(0.5); };
  const at = hip(res.frames[0].world), axis = V(-Math.cos(back) * Math.cos(down), -Math.sin(down), -Math.sin(back) * Math.cos(down));
  const axle = (a) => V(0, G.axle[0] + G.crank * Math.cos(a), G.axle[1] + G.crank * Math.sin(a)), tip = (a) => 20 + 14 * Math.cos(a - rad(285));
  log(`седло ${G.saddle}, таз сидя ${xyz(at)}`);
  return { G, at, axis, axle, tip, foot: (a) => pedal({ axle: axle(a), x: G.pedal[0], tip: tip(a), top: G.pedal[1] }), tracks: (a) => ({ crank: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)], tip: [round(rad(tip(a)), 1e5), round(rad(tip(a + Math.PI)), 1e5)] }), hands: (b, elbow) => { for (const s of SIDES) { const k = sideOf(s); one(b, s, { p: k(V(...G.grip)), axis: k(axis), pole: k(V(...elbow)) }, log); } } };
}

// ---------- резина ----------
/** Рукояти, шнуры к крюку на стойке. via[s] — через что шнур идёт вначале. */
function band(b, { z, y, height, via = {}, r = 0.0062 }) {
  const R = 0.03, hook = V(0, y, z - R - 0.04), grips = SIDES.map((s) => handleOf(b, s, via[s]?.[0] ?? hook));
  return [{ kind: 'post', x: 0, z, r: R, height }, { kind: 'pulls', r, grips, hook: { at: [0, y, z], r: R }, lines: SIDES.map((s, i) => taut(b, V(...grips[i].tail), via[s] ?? [V(...grips[i].tail).lerp(hook, 0.5)], hook.clone().add(V(s === 'r' ? -0.006 : 0.006, 0, 0)), r)) }];
}
const PULL = { latissimus_dorsi: 1, triceps: 0.5, deltoid_posterior: 0.5, abs: 0.35, forearm: 0.3 };

// ---------- вода ----------
const LEVEL = 0.56;
const water = (z, x = [-0.52, 0.52]) => ({ kind: 'water', level: LEVEL, x, z, deep: 0.3 });
/** Руки вытянуты вдоль dir, ладонь на ладони; front — куда смотрит перед тела. */
function streamline(fig, b, dir, front, { reach = 0.51, gap = 0.026 } = {}, log) {
  const H = openHand(fig, { spread: -8, curl: [3, 4, 3], thumb: LOOSE.thumb }), n = front.clone().negate(), m = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5).addScaledVector(dir, reach);
  const out = V(1, 0, 0).addScaledVector(n, 0.25);
  for (const [s, k] of [['l', 0], ['r', gap]]) { const p = m.clone().addScaledVector(n, k).setX(s === 'l' ? 0.012 : -0.012), side = sideOf(s); flat(b, s, H, { p: side(p).toArray(), n: n.toArray(), dir: side(dir.clone().setX(s === 'l' ? -0.16 : 0.16)).toArray(), pole: flip(out).toArray() }, log); }
  log(`руки к голове: ${SIDES.map((s) => (near(b, /^(head|neck)/, new RegExp(`^(upper_arm|forearm|radius|hand)\\w*_${s}`)) * 1000).toFixed(0)).join(' и ')} мм`);
}

const SKI = { latissimus_dorsi: 1, triceps: 0.8, abs: 0.8, obliques: 0.4, quadriceps: 0.6, gluteal: 0.5, teres: 0.6 };

export const moves = {
  // Езда стоя: таз над педалями впереди седла, ближняя нога давит вниз
  's100976': (fig, log) => {
    const m = machine(fig, log), b = holder(fig, m.G.r, 5), a = rad(128), feet = { r: m.foot(a), l: m.foot(a + Math.PI) };
    pose(b, { pitch: 30, roll: -1.5, spine: { flexion: [2, 2, 3, 3, 2] }, at: [0, m.at.y + 0.062, 0.03], look: V(0, -0.22, 1), feet }, log);
    m.hands(b, [-0.8, -0.9, -0.5]);
    return done(b, log, { levels: { quadriceps: 1, gluteal: 0.9, calves: 0.7, hamstring: 0.5, abs: 0.35, triceps: 0.3 }, gear: [m.G], tracks: m.tracks(a) });
  },
  // Одной ногой: вторая стоит на подставке сбоку
  's100983': (fig, log) => {
    const m = machine(fig, log), b = holder(fig, m.G.r, 5), a = rad(95), box = { top: 0.36, at: [0.42, 0.04] };
    pose(b, { pitch: 15, spine: { flexion: [2, 2.5, 3, 3, 2] }, at: m.at.toArray(), look: V(0, -0.16, 1), feet: { r: m.foot(a), l: { x: 0.36, z: -0.02, y: box.top, yaw: 14, pole: V(0.4, 0.2, 1) } } }, log);
    m.hands(b, [-0.7, -1, -0.2]);
    return done(b, log, { levels: { 'quadriceps@r': 1, 'gluteal@r': 0.8, 'hamstring@r': 0.8, 'calves@r': 0.6, abs: 0.3 }, gear: [m.G, { kind: 'stepbox', top: box.top, width: 0.34, depth: 0.4, at: box.at }], tracks: m.tracks(a) });
  },
  // Прыжок «конькобежец»: приземление на одну ногу, вторая скрестно сзади
  's100995': (fig, log) => {
    const b = loose(fig);
    pose(b, {
      yaw: 6, pitch: 42, roll: 6, spine: { flexion: 3, rotation: 3 }, hip: 0.66, over: [0.02, 0.03], look: V(0.05, -0.35, 1),
      feet: { l: { x: 0.02, z: 0, yaw: 4 } }, kick: { r: { u: V(0.22, -0.92, -0.3), bend: 62, m: V(0.45, 0.1, -1), point: 35 } },
      arms: { r: { chest: true, at: [0.16, -0.38, 0.22], pole: [-1, -0.3, 0.2], twist: 0 }, l: { chest: true, at: [0.24, 0.02, -0.4], pole: [0.4, 0.5, -0.6], twist: 0 } },
    }, log);
    return done(b, log, { levels: { gluteal: 1, 'gluteus_medius@l': 1, 'quadriceps@l': 0.9, abductors: 0.5, calves: 0.5, abs: 0.3 } });
  },
  // Баттерфляй с резиной: крепление над головой, обе руки идут вниз и назад
  's100946': (fig, log) => {
    const b = holder(fig, 0.0135, 8), feet = both(() => ({ x: 0.12, z: 0, yaw: 8 }));
    pose(b, { pitch: 24, spine: { flexion: 2.5 }, hip: 0.84, over: [0, 0.045], look: V(0, -0.1, 1), feet }, log);
    for (const s of SIDES) { const k = sideOf(s), S = b.joint('upper_arm_' + s); one(b, s, { p: S.clone().add(k(V(-0.07, -0.42, 0.24))), axis: k(V(-1, -0.12, 0.1)).normalize(), pole: k(V(-1, 0.1, -0.35)) }, log); }
    return done(b, log, { levels: { ...PULL, teres: 0.7, chest: 0.4 }, gear: band(b, { z: 0.85, y: 2.0, height: 2.1 }) });
  },
  // Брасс с резиной: ладони разошлись в стороны, локти выше кистей
  's100945': (fig, log) => {
    const b = holder(fig, 0.0135, 8), feet = both(() => ({ x: 0.12, z: 0, yaw: 8 }));
    pose(b, { pitch: 12, spine: { flexion: 2 }, hip: 0.85, over: [0, 0.045], look: V(0, 0, 1), feet }, log);
    for (const s of SIDES) { const k = sideOf(s), S = b.joint('upper_arm_' + s); one(b, s, { p: S.clone().add(k(V(-0.27, -0.14, 0.33))), axis: k(V(-0.93, -0.1, -0.15)).normalize(), pole: k(V(-1, 0.75, -0.3)) }, log); }
    return done(b, log, { levels: { chest: 1, latissimus_dorsi: 0.9, deltoid_anterior: 0.5, deltoid_posterior: 0.4, teres: 0.6, biceps: 0.4, forearm: 0.3 }, gear: band(b, { z: 1.25, y: 1.36, height: 1.6 }) });
  },
  // Кроль с резиной в наклоне: одна рука вытянута к опоре, другая закончила гребок у бедра
  's100944': (fig, log) => {
    const b = holder(fig, 0.0135, 8), feet = both(() => ({ x: 0.14, z: 0, yaw: 8 }));
    pose(b, { pitch: 66, spine: { flexion: 1, rotation: 2 }, hip: 0.79, over: [0, 0.05], look: V(0, -0.8, 1), feet }, log);
    const S = (s) => b.joint('upper_arm_' + s);
    one(b, 'l', { p: S('l').add(V(0.0, 0.02, 0.57)), axis: V(0.95, -0.2, 0).normalize(), pole: V(1, -0.2, 0) }, log);
    one(b, 'r', { p: S('r').add(V(-0.12, -0.24, -0.3)), axis: V(-0.8, -0.3, 0.3).normalize(), pole: V(-0.6, 1, -0.1) }, log);
    return done(b, log, { levels: { ...PULL, 'latissimus_dorsi@r': 1, lower_back: 0.5, teres: 0.7 }, gear: band(b, { z: 1.42, y: 1.02, height: 1.25, via: { r: [S('r').add(V(-0.2, -0.32, 0.2))] } }) });
  },
  // Попеременный ход: длинный шаг, рука и противоположная нога впереди
  's100961': (fig, log) => {
    const b = holder(fig), L = 1.24;
    pose(b, { pitch: 22, yaw: 3, spine: { flexion: 2, rotation: 1.5 }, hip: 0.8, over: [0, 0.12], look: V(0, -0.1, 1), feet: { l: { x: 0.08, z: 0.24, yaw: 2 }, r: { x: 0.08, z: -0.46, yaw: 4, heel: 48 } } }, log);
    const S = (s) => b.joint('upper_arm_' + s), at = (s, d) => flipR(s, S(s).add(V(...d)));
    const list = [pole(b, 'r', { h: at('r', [-0.06, -0.1, 0.48]), L, pole: [-0.4, -1, -0.2] }, log), pole(b, 'l', { h: at('l', [0.09, -0.42, -0.14]), L, lift: 0.34, pole: [-0.4, 0.2, -1] }, log)];
    return done(b, log, { levels: { ...SKI, quadriceps: 0.9, gluteal: 0.8, calves: 0.7 }, gear: [{ kind: 'skipoles', r: 0.0145, list }] });
  },
  // Одновременный бесшажный ход: корпус навалился на палки
  's100962': (fig, log) => {
    const b = holder(fig), L = 1.3, feet = both(() => ({ x: 0.1, z: 0, yaw: 3 }));
    pose(b, { pitch: 44, spine: { flexion: 4 }, hip: 0.82, over: [0, 0.08], look: V(0, -0.35, 1), feet }, log);
    const S = b.joint('upper_arm_r'), h = [S.x - 0.1, S.y - 0.34, S.z + 0.24];
    const list = SIDES.map((s) => pole(b, s, { h, L, pole: [-1, 0.2, -0.3] }, log));
    return done(b, log, { levels: { ...SKI, abs: 1 }, gear: [{ kind: 'skipoles', r: 0.0145, list }] });
  },
  // Коньковый ход без лыж: вес на согнутой ноге, другая выпрямлена в сторону толчка
  's100964': (fig, log) => {
    const b = holder(fig), L = 1.34;
    pose(b, { pitch: 36, yaw: 8, roll: 5, spine: { flexion: 3 }, hip: 0.69, over: [0.08, 0.05], look: V(0.08, -0.15, 1), feet: { l: { x: 0.1, z: 0.05, yaw: 10 }, r: { x: 0.52, z: -0.12, yaw: 24, heel: 14, pole: V(-0.5, 0.1, 1) } } }, log);
    const list = SIDES.map((s) => { const S = flipR(s, b.joint('upper_arm_' + s)); return pole(b, s, { h: [S[0] - 0.15, S[1] - 0.27, S[2] + 0.24], L, x: 0.1, lift: 0.56, pole: [-1, 0.1, -0.3] }, log); });
    return done(b, log, { levels: { gluteal: 1, 'gluteus_medius@r': 1, quadriceps: 0.9, abductors: 0.7, latissimus_dorsi: 0.6, triceps: 0.5, abs: 0.5 }, gear: [{ kind: 'skipoles', r: 0.0145, list }] });
  },
  // Баттерфляй: обе руки проносятся над водой, голова поднята на вдох
  's100959': (fig, log) => {
    const b = loose(fig, { curl: [6, 8, 5] });
    pose(b, {
      pitch: 78, spine: { flexion: [-1, -2, -4, -4, -4] }, at: [0, 0.47, 0], look: V(0, 0.05, 1),
      kick: both((s, k) => ({ u: V(k * 0.02, -0.2, -1), bend: 34, m: V(0, 1, 0), point: 62 })),
      arms: both((s, k) => ({ chest: true, at: [k * 0.4, 0.13, 0.27], pole: [k * 0.2, 1, -0.6], twist: -60, pro: 6, up: 8, hand: 6 })),
    }, log);
    return done(b, log, { levels: { latissimus_dorsi: 1, deltoid_lateral: 0.9, deltoid_posterior: 0.7, chest: 0.6, triceps: 0.5, abs: 0.6, lower_back: 0.5, gluteal: 0.4 }, gear: [water([-1.02, 1.02], [-0.8, 0.8])] });
  },
  // С доской: руки вытянуты, ноги работают попеременно от бедра
  's100954': (fig, log) => {
    const b = loose(fig), H = openHand(fig, { spread: -4, curl: [2, 4, 4] }), board = { w: 0.3, l: 0.42, h: 0.034 }, top = LEVEL + 0.026;
    pose(b, { pitch: 86, spine: { flexion: -0.5 }, at: [0, 0.49, 0], look: V(0, -1, 0.22), kick: { r: { u: V(-0.03, 0.03, -1), bend: 6, m: V(0, 1, 0), point: 62 }, l: { u: V(0.03, -0.32, -1), bend: 20, m: V(0, 1, 0), point: 62 } } }, log);
    const z = b.joint('upper_arm_r').z + 0.53;
    for (const s of SIDES) { Object.assign(b.arm[s], { protraction: 8, elevation: 10 }); flat(b, s, H, { p: [-0.085, top + H.lift - 0.003, z], n: [0, 1, 0], dir: [0.16, 0, 1], pole: [-1, 0.2, 0], wrist: -5 }, log); }
    return done(b, log, { levels: { quadriceps: 1, gluteal: 0.9, hamstring: 0.6, calves: 0.4, iliacus: 0.6, psoas_major: 0.6, abs: 0.4, lower_back: 0.3 }, gear: [water([-1.05, 1.5]), { kind: 'kickboard', at: [0, top, round(z + board.l / 2 - 0.02)], tilt: 0, ...board }] });
  },
  // С колобашкой: ноги неподвижны, гребут только руки
  's100953': (fig, log) => {
    const b = loose(fig, { curl: [6, 8, 5] });
    pose(b, {
      pitch: 87, pelvis: { rotation: -10 }, spine: { flexion: -0.5, rotation: -4 }, at: [0, 0.5, 0], look: V(-0.15, -1, 0.25),
      kick: both((s, k) => ({ u: V(k * 0.15, 0.0, -1), bend: 11, m: V(-k * 0.8, 1, 0), point: 60 })),
      arms: { l: { chest: true, at: [-0.02, -0.03, 0.505], pole: [1, 0.1, 0], twist: -85, pro: 10, up: 14 }, r: { chest: true, at: [-0.26, -0.02, 0.16], pole: [-0.35, 1, -0.35], twist: -30, pro: 0, up: 6, hand: 8 } },
    }, log);
    const p = b.joint('thigh_r').add(b.joint('thigh_l')).multiplyScalar(0.5).add(V(0, 0, -0.27));
    return done(b, log, { levels: { latissimus_dorsi: 1, teres: 0.7, deltoid_posterior: 0.6, deltoid_lateral: 0.7, triceps: 0.6, chest: 0.4, obliques: 0.4 }, gear: [water([-1.02, 1.32]), { kind: 'pullbuoy', at: A(p), along: [0, 0, 1], out: [1, 0, 0], r: 0.045, l: 0.21, gap: 0.056 }] });
  },
  // Поход: шаг с пятки, рюкзак на двух лямках и поясе
  's101000': (fig, log) => {
    const b = loose(fig), slope = 3;
    pose(b, {
      pitch: 11, yaw: 2, spine: { flexion: 1, rotation: 1 }, hip: 0.828, over: [0, 0.04], look: V(0, -0.05, 1),
      feet: { l: { x: 0.075, z: 0.31, y: 0.018, yaw: 6, tip: 16 }, r: { x: 0.075, z: -0.36, y: -0.0189, yaw: 6, heel: 36, tip: slope } },
      arms: { r: { chest: true, at: [-0.08, -0.42, 0.24], pole: [-0.4, -0.2, -1], twist: 0 }, l: { chest: true, at: [0.1, -0.47, -0.17], pole: [0.3, 0, -1], twist: 0 } },
    }, log);
    return done(b, log, { levels: { quadriceps: 1, gluteal: 0.8, calves: 0.8, hamstring: 0.5, trapezius_upper: 0.5, lower_back: 0.4 }, gear: [pack(b, log), { kind: 'trail', slope, width: 0.8, z: [-0.85, 0.85], stones: STONES }] });
  },
  // В гору с палками
  's100970': (fig, log) => {
    const b = holder(fig), L = 1.2, slope = 13, t = Math.tan(rad(slope)), g = (z) => t * z;
    pose(b, { pitch: 20, yaw: -2, spine: { flexion: 1.5, rotation: -1 }, hip: 0.85, over: [0, 0.1], look: V(0, 0.08, 1), feet: { r: { x: 0.085, z: 0.27, y: g(0.27), yaw: 5, tip: slope }, l: { x: 0.085, z: -0.22, y: g(-0.22), yaw: 5, heel: 28, tip: slope } } }, log);
    const S = (s) => b.joint('upper_arm_' + s), at = (s, d) => flipR(s, S(s).add(V(...d)));
    const list = [pole(b, 'l', { h: at('l', [0.07, -0.2, 0.42]), L, ground: g, pole: [-0.4, -1, -0.3] }, log), pole(b, 'r', { h: at('r', [-0.1, -0.36, 0.08]), L, ground: g, pole: [-0.4, 0, -1] }, log)];
    return done(b, log, { levels: { quadriceps: 1, gluteal: 1, calves: 0.7, hamstring: 0.6, latissimus_dorsi: 0.6, triceps: 0.5 }, gear: [{ kind: 'trail', slope, width: 0.9, z: [-1.05, 0.95], thick: 0.04, stones: STONES }, { kind: 'skipoles', r: 0.0145, list }] });
  },
  // Стрела: лёжа на животе, руки и ноги чуть над полом, ладонь на ладони
  's100951': (fig, log) => {
    const b = loose(fig), T = 0.012, part = b.patch('front', /^(pelvis|spine|thigh)/, (p, n) => n[2] > 0.3 && p[1] > 0.45 && p[1] < 1.3);
    const at = [0, 0.15, 0], spec = () => ({ pitch: 88, spine: { flexion: [-4, -4, -4, -3, -2] }, at, look: V(0, -1, 0.12), kick: both((s, k) => ({ u: V(k * 0.02, 0.14, -1), bend: 3, m: V(0, 1, 0), point: 66 })) });
    for (let i = 0; i < 3; i++) { pose(b, spec(), i === 2 ? log : null); at[1] += T - 0.0065 - (b.gap(part, Y, 0)); }
    pose(b, spec(), log);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: 16 });
    const e = rad(24);
    streamline(fig, b, V(0, Math.sin(e), Math.cos(e)), V(0, -Math.cos(e), Math.sin(e)), {}, log);
    return done(b, log, { levels: { lower_back: 1, gluteal: 0.8, hamstring: 0.4, trapezius_lower: 0.5, trapezius_middle: 0.4, deltoid_posterior: 0.3, abs: 0.4 }, gear: [{ kind: 'mat', width: 0.62, length: 2.3, thick: T, z: 0.05 }] });
  },
  // Старт пловца: полёт, тело вытянуто в линию, руки над головой
  's100952': (fig, log) => {
    const b = loose(fig), p = 40, d = V(0, Math.cos(rad(p)), Math.sin(rad(p))), f = V(0, -Math.sin(rad(p)), Math.cos(rad(p)));
    pose(b, { pitch: p, spine: { flexion: -1 }, at: [0, 0.95, 0], look: d.clone().multiplyScalar(0.25).add(f), kick: { r: { u: V(-0.01, -0.86, -0.5), bend: 8, m: V(0, 0.5, -1), point: 60 }, l: { u: V(0.01, -0.8, -0.6), bend: 14, m: V(0, 0.5, -1), point: 60 } } }, log);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: 16 });
    const t = rad(p - 8); // руки чуть позади ушей
    streamline(fig, b, V(0, Math.cos(t), Math.sin(t)), V(0, -Math.sin(t), Math.cos(t)), {}, log);
    return done(b, log, { levels: { quadriceps: 1, gluteal: 1, calves: 1, hamstring: 0.6, lower_back: 0.4, abs: 0.4, deltoid_anterior: 0.4 }, gear: [{ kind: 'mat', width: 0.7, length: 1.0, thick: 0.012, z: -0.35 }] });
  },
  // Подъём на велосипеде стоя на педалях
  's100982': (fig, log) => {
    const slope = 8, S = (v) => v.clone().applyQuaternion(spin(X, -slope)), b = holder(fig, 0.0155, 5), C = CYCLE, a = rad(118), sw = rad(C.sweep);
    const axle = (t) => S(V(0, C.bb[0] + Math.cos(t) * C.crank, C.bb[1] + Math.sin(t) * C.crank)), tip = (t) => 14 + 12 * Math.cos(t - rad(285)), foot = (t) => pedal({ axle: axle(t), x: C.pedal, tip: tip(t), top: C.top });
    pose(b, { pitch: 36, roll: -2, spine: { flexion: [2, 3, 4, 3, 2] }, at: S(V(0, 1.085, 0.0)).toArray(), look: V(0, -0.05, 1), feet: { r: foot(a), l: foot(a + Math.PI) } }, log);
    for (const s of SIDES) { const k = sideOf(s); one(b, s, { p: k(S(V(-C.grip[0], C.grip[1], C.grip[2]))), axis: k(S(V(-Math.cos(sw), 0, -Math.sin(sw)))), pole: k(V(-0.9, -0.8, -0.4)) }, log); }
    return done(b, log, { levels: { quadriceps: 1, gluteal: 1, calves: 0.8, hamstring: 0.6, abs: 0.3, lower_back: 0.3 }, gear: [{ kind: 'cycle', slope, crank: a, tip: [rad(tip(a)), rad(tip(a + Math.PI))] }, { kind: 'trail', slope, width: 0.6, z: [-0.95, 1.15] }] });
  },
  // Хлопки канатами: руки взметнулись вверх, дальше — удар об пол
  's101010': (fig, log) => {
    const r = 0.019, b = holder(fig, r, 6), feet = both(() => ({ x: 0.2, z: 0, yaw: 16 }));
    pose(b, { pitch: 10, spine: { flexion: 0.5 }, hip: 0.8, over: [0, 0.04], look: V(0, 0.0, 1), feet }, log);
    const z1 = 2.3, y1 = 0.045, lines = SIDES.map((s) => {
      const k = sideOf(s), S = b.joint('upper_arm_' + s);
      one(b, s, { p: S.clone().add(k(V(0.0, 0.3, 0.4))), axis: k(V(0, -0.86, 0.5)).normalize(), pole: k(V(-0.8, -0.8, 0.2)) }, log);
      const h = b.hand(s), at = (d) => h.hold.clone().addScaledVector(h.dir, d), e = at(0.1), x = Math.abs(e.x);
      const W = [[x, e.y - 0.3, e.z + 0.17], [x * 0.98, 0.72, e.z + 0.42], [x * 0.92, 0.3, e.z + 0.7], [x * 0.8, 0.1, e.z + 0.92], [x * 0.66, 0.06, e.z + 1.08], [x * 0.52, 0.22, e.z + 1.3], [x * 0.42, 0.06, e.z + 1.52], [0.07, 0.025, z1 - 0.16], [0.06, y1, z1]];
      return [A(at(-0.09)), A(at(0)), A(e), ...W.map(([a, c, d]) => A(V(s === 'r' ? -a : a, c, d)))];
    });
    return done(b, log, { levels: { deltoid_anterior: 1, deltoid_lateral: 0.7, latissimus_dorsi: 0.8, abs: 0.7, forearm: 0.6, quadriceps: 0.5, trapezius: 0.5 }, gear: [{ kind: 'battleropes', r, lines, anchor: [z1, y1] }] });
  },
};
const STONES = [[-0.3, 0.55, 0.035], [0.3, -0.5, 0.045], [-0.32, -0.1, 0.025], [0.31, 0.35, 0.03], [0.33, 0.44, 0.02], [-0.28, -0.68, 0.03]];
/** Точка для правой стороны, если рука s левая — отражённая. */
function flipR(s, v) { return (s === 'r' ? v : flip(v)).toArray(); }
/** Рюкзак на спине: спинка у лопаток, лямки через плечи под мышки, пояс на тазе. */
function pack(b, log) {
  const J = (n) => b.joint(n), up = J('spine_05').sub(J('spine_01')).normalize(), back = V(0, 0, -1).addScaledVector(up, up.z).normalize(), h = 0.5, w = 0.31, d = 0.2;
  const c = J('spine_01').lerp(J('spine_05'), 0.62).setX(0), P = skin(b, /^(spine|scapula|clavicle|pelvis)/).filter((p) => Math.abs(p.x) < 0.11 && Math.abs(p.clone().sub(c).dot(up)) < h * 0.47), out = Math.max(...P.map((p) => p.clone().sub(c).dot(back))) - 0.006, at = c.clone().addScaledVector(back, out);
  const on = (x, y, z) => at.clone().add(V(x, 0, 0)).addScaledVector(up, y).addScaledVector(back, z), straps = [];
  for (const s of [-1, 1]) { const S = J('upper_arm_' + (s < 0 ? 'r' : 'l')), N = V(s * 0.095, S.y + 0.09, S.z + 0.02), F = V(s * 0.12, S.y - 0.06, S.z + 0.16), U = V(s * 0.2, S.y - 0.24, S.z + 0.03); straps.push(strap(b, [on(s * 0.07, 0.19, 0.02), N, F, U, on(s * 0.13, -0.17, 0.02)], 0.05, { n: 60, iters: 60 })); }
  const H = J('pelvis'), y = -0.215;
  straps.push(strap(b, [on(-0.14, y, 0.02), V(-0.19, H.y + 0.06, H.z), V(0, H.y + 0.04, H.z + 0.16), V(0.19, H.y + 0.06, H.z), on(0.14, y, 0.02)], 0.045, { n: 60, iters: 60 }));
  log(`рюкзак: спинка ${xyz(at)}, от спины ${(out * 100).toFixed(1)} см`);
  return { kind: 'backpack', at: A(at), up: A(up), back: A(back), w, h, d, straps };
}
