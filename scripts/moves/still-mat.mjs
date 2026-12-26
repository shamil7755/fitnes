// Неподвижные картинки: упражнения на коврике со своим весом (пакет mat).
import { round } from './lib/kit.mjs';
import { Body, flipQ, spin } from './lib/body.mjs';
import { onBlades, bend as kink, soles } from './lib/bridges-floor.mjs';
import { FIST, armPart, forearm, handPart, lowest, onForearms } from './lib/prone.mjs';
import { root } from './lib/solve.mjs';
import { air, alongside, backOf, behindEars, lieDown, settle } from './lib/supine.mjs';
import { allFours, elbowBack, palmDown, shape, shinDown } from './lib/yoga-floor.mjs';
import { mat as pushMat, onToes, setup } from './lib/pushups.mjs';
import { F, LOOSE, Pose, THREE, V, Y, armSpan, deg, facingTo, legSpan, mat, openHand, rad } from './lib/still-mat.mjs';

const CORE = { rectus_abdominis: 1, external_oblique: 0.6, internal_oblique: 0.6, transversus_abdominis: 0.6 };
const palmOf = (fig, how = {}) => openHand(fig, { spread: 5, ...how });

/** Упор на прямых руках: ладони под плечами (z = 0), голова к +z. feet(b) — ставит ноги; line — чья нога должна продолжать корпус. */
function highPlank(fig, { feet, line = 'r', lift = 70, spine = [1, 1, 1, 0, 0], neck = -3 } = {}) {
  const b = new Pose(fig, V(0, 0.36, 1), V(0, -1, 0.36)), H = palmOf(fig);
  b.bend({ flexion: spine }, { flexion: neck }, { protraction: 8, elevation: -4 });
  b.hipsAt(V(0, 0.45, -0.47));
  const R = b.palm('r', H, { x: -0.19, z: 0, dir: V(-0.08, 0, 1) }), L = b.palm('l', H, { x: 0.19, z: 0, dir: V(0.08, 0, 1) });
  let zt = -1.25, last;
  const limbs = () => { last = feet(b, zt); };
  const solve = () => b.fit((w) => {
    const h = b.joint('thigh_' + line, w), a = b.joint('foot_' + line, w).sub(h).normalize(), f = V(0, 0, 1).transformDirection(w[b.id('pelvis')]);
    return [b.armOff('r', R.p, 3, w), b.armOff('l', L.p, 3, w), (b.joint('upper_arm_r', w).z + b.joint('upper_arm_l', w).z) * 500 - 5, a.dot(f) * 200, (last.lift - lift) * 5, last.off * 1000];
  }, { limbs, more: [[zt, (v) => { zt = v; }, 0]], calm: [0.05, 0.6, 0.6, 0.3, 0.02, 0.02] });
  solve();
  const pole = V(-0.25, 0, -1);
  b.prop(R, pole); b.prop(L, V(0.25, 0, -1));
  solve();
  b.prop(R, pole, { first: false }); b.prop(L, V(0.25, 0, -1), { first: false });
  return b;
}

/** «Медведь»: ладони под плечами, колени под тазом в high м над ковриком, стопы на носках. */
function bear(fig, { high = 0.05, sway = 0, spine = [2, 2, 1, 0, 0], hands = ['r', 'l'] } = {}) {
  const b = new Pose(fig, V(0, 0.12, 1), V(0, -1, 0.12)), H = palmOf(fig), at = { r: b.palm('r', H, { x: -0.18, z: 0, dir: V(-0.08, 0, 1) }), l: b.palm('l', H, { x: 0.18, z: 0, dir: V(0.08, 0, 1) }) };
  b.bend({ flexion: spine }, { flexion: -4 }, { protraction: 8, elevation: -4 });
  b.hipsAt(V(0, 0.52, -0.47));
  let zt = -0.8, lift = 78;
  const limbs = () => { b.toe('r', { x: -0.09, z: zt, lift, pole: V(0, -0.3, 1) }); b.toe('l', { x: 0.09, z: zt, lift, pole: V(0, -0.3, 1) }); };
  const want = (w) => {
    const k = b.joint('shin_r', w), h = b.joint('thigh_r', w);
    return [hands.map((s) => b.armOff(s, at[s].p, 3, w)), hands.map((s) => (b.joint('upper_arm_' + s, w).z) * 1000), (k.y - F - 0.045 - high) * 1000, (h.z - k.z) * 1000, (b.hips(w).x - sway) * 1000];
  };
  const go = () => b.fit(want, { limbs, more: [[zt, (v) => { zt = v; }, 0], [lift, (v) => { lift = v; }, 0.3]], calm: [0.05, 0.6, 0.6, 0.02, 0.02, 0.02] });
  go();
  for (const first of [true, false]) { for (const s of hands) b.prop(at[s], V(s === 'r' ? -0.25 : 0.25, 0, -1), { first }); go(); }
  for (const s of hands) b.prop(at[s], V(s === 'r' ? -0.25 : 0.25, 0, -1), { first: false });
  return b;
}
const bothToes = (b, z, o = {}) => { const r = b.toe('r', { x: -0.08, z, bend: 2, ...o }); b.toe('l', { x: 0.08, z, bend: 2, ...o }); return r; };

/** Нижняя или верхняя точка классического отжимания: дальше ноги можно поставить по-своему. */
function pushUp(fig, log, u) {
  const H = palmOf(fig), dir = V(-Math.sin(rad(8)), 0, Math.cos(rad(8))), s = setup(fig, () => {}, { hand: { ...H, q: H.turn(Y, dir) }, width: 0.3, tuck: 45, gap: 0.05, feet: (b) => onToes(b, { floor: F }) });
  s.body(u, s.low + (s.high - s.low) * u); s.arms(u);
  return { b: Pose.from(s.b), gear: [pushMat(s.b, { from: s.legs.back })] };
}

export const moves = {
  // Прямые руки, одна нога отведена в сторону
  's100395': (fig, log) => {
    const b = highPlank(fig, { line: 'l', feet: (p, z) => {
      p.air('r', { dir: p.dir(-Math.sin(rad(38)), -Math.cos(rad(38)), -0.02), pole: p.dir(0.25, 0, 1), point: 5, bend: 2 });
      return p.toe('l', { x: 0.07, z, bend: 2 });
    } });
    return b.done(log, { levels: { ...CORE, 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.8, 'tensor_fasciae_latae@r': 0.6, deltoid_anterior: 0.4, serratus_anterior: 0.35 }, gear: [mat(-0.56, 1.9)] });
  },
  // Колени на коврике: от коленей до макушки прямая линия, руки прямые
  's100391': (fig, log) => {
    const b = new Pose(fig, V(0, 0.55, 1), V(0, -1, 0.55)), H = palmOf(fig), at = [b.palm('r', H, { x: -0.19, z: 0, dir: V(-0.08, 0, 1) }), b.palm('l', H, { x: 0.19, z: 0, dir: V(0.08, 0, 1) })];
    b.bend({ flexion: [1, 1, 1, 0, 0] }, { flexion: -4 }, { protraction: 8, elevation: -4 });
    b.hipsAt(V(0, 0.33, -0.44));
    let zk = -0.8;
    const limbs = () => { for (const s of ['r', 'l']) b.shin(s, { x: 0.09, z: zk }); };
    const go = () => b.fit((w) => { const h = b.joint('thigh_r', w), k = b.joint('shin_r', w), a = k.clone().sub(h).normalize(), f = V(0, 0, 1).transformDirection(w[b.id('pelvis')]); return [at.map((p) => b.armOff(p.s, p.p, 3, w)), b.joint('upper_arm_r', w).z * 1000, (h.distanceTo(k) - 0.4223) * 1000, (k.y - b.spots.r.K.y) * 1000, (a.dot(f) - 0.03) * 250]; }, { limbs, more: [[zk, (v) => { zk = v; }, 0]], calm: [0.02, 1, 1, 0.5, 0.02, 0.02] });
    go();
    for (const first of [true, false]) { b.prop(at[0], V(-0.25, 0, -1), { first }); b.prop(at[1], V(0.25, 0, -1), { first }); go(); }
    b.prop(at[0], V(-0.25, 0, -1), { first: false }); b.prop(at[1], V(0.25, 0, -1), { first: false });
    return b.done(log, { levels: { ...CORE, deltoid_anterior: 0.4, serratus_anterior: 0.4, gluteus_maximus: 0.25 }, gear: [mat(-0.42, 1.75)] });
  },
  // Планка на предплечьях, одна нога поднята
  's100393': (fig, log) => {
    const { b: p, z } = elbows(fig, log), b = Pose.from(p);
    b.air('r', { dir: b.dir(-0.02, -Math.cos(rad(17)), -Math.sin(rad(17))), pole: b.dir(0, 0, 1), point: 30, bend: 2 });
    return b.done(log, { levels: { ...CORE, 'gluteus_maximus@r': 0.9, 'hamstring@r': 0.4, deltoid_anterior: 0.35, serratus_anterior: 0.35 }, gear: [mat(z)] });
  },
  // Предплечья на коврике, стопы на низкой платформе
  's100418': (fig, log) => {
    const top = 0.3, { b: p, toe } = elbows(fig, log, { foot: { floor: top } }), b = Pose.from(p), z = toe.ball.z;
    return b.done(log, { levels: { ...CORE, deltoid_anterior: 0.5, serratus_anterior: 0.4 }, gear: [{ kind: 'stepbox', top, width: 0.62, depth: 0.36, at: [0, round(z + 0.0)] }, mat(-0.28, 1.35)] });
  },
  // Планка на предплечьях, таз развёрнут и опущен правым бедром к полу
  's100400': (fig, log) => {
    const { b: p, toe, z } = elbows(fig, log), b = Pose.from(p), S = ['r', 'l'].map((s) => p.joint('upper_arm_' + s)), front = V(Math.sin(rad(42)), -Math.cos(rad(42)), 0.12);
    const hip = b.hips(), hold = { r: b.joint('hand_r'), l: b.joint('hand_l') }, elbow = { r: b.joint('forearm_r'), l: b.joint('forearm_l') };
    const q = new Pose(fig, V(0, 0.12, 1), front); b.quat = q.quat;
    b.spine = { flexion: [0, 0, 1, 1, 1], rotation: [-7, -8, -9, -9, -8], side_bend: [0, 0, 0, 0, 0] };
    b.hipsAt(V(-0.02, hip.y - 0.1, hip.z));
    let k = 0, e = 0;
    const limbs = () => { b.spine.side_bend = Array(5).fill(k); b.spine.flexion = Array(5).fill(e); for (const s of ['r', 'l']) b.toe(s, { x: s === 'r' ? -0.075 : 0.075, z: toe.ball.z, bend: s === 'r' ? 6 : 8, pole: b.dir(0, 0, 1) }); };
    b.fit((w) => [S.map((t, i) => b.joint('upper_arm_' + 'rl'[i], w).sub(t).multiplyScalar(1000).toArray()), (b.joint('thigh_r', w).y - F - 0.135) * 1000], { limbs, more: [[0, (v) => { k = v; }, 1], [0, (v) => { e = v; }, 1]], calm: [0.3, 0.3, 0.3, 0.05, 0.02, 0.02] });
    for (const s of ['r', 'l']) forearmOn(b, s, elbow[s], hold[s]);
    return b.done(log, { levels: { rectus_abdominis: 0.7, external_oblique: 1, internal_oblique: 1, deltoid_anterior: 0.3 }, gear: [mat(z)] });
  },
  's100445': (fig, log) => bear(fig).done(log, { levels: { ...CORE, quadriceps: 0.8, deltoid_anterior: 0.4, serratus_anterior: 0.4 }, gear: [mat(-0.4, 1.4)] }),
  's100446': (fig, log) => {
    const b = bear(fig, { hands: ['l'], sway: 0.03 }), H = openHand(fig, { spread: -3, curl: [6, 8, 6] });
    // правая ладонь лежит спереди на левом плече
    const n = V(-0.05, 0.4, 1).normalize(), d = V(0.92, 0.36, -0.1).normalize(), p = b.joint('upper_arm_l').addScaledVector(d, -0.075).addScaledVector(n, 0.1);
    b.lay('r', H, { p, n, dir: d, on: /^(upper_arm(_ease\d)?_l|spine_0[45]|clavicle_l|scapula_l)$/, pole: V(-0.6, -1, -0.2), twist: 20, slack: 9 });
    return b.done(log, { levels: { ...CORE, quadriceps: 0.7, 'deltoid_anterior@l': 0.6, serratus_anterior: 0.5, 'triceps@l': 0.3 }, gear: [mat(-0.4, 1.4)] });
  },
  // Отжимание, колено подтянуто к локтю сбоку
  's100423': (fig, log) => {
    const { b, gear } = pushUp(fig, log, 0.12);
    b.bent('r', { thigh: b.dir(-0.8, 0.44, -0.08), shin: b.dir(-0.12, -1, -0.06), point: 5 });
    return b.done(log, { levels: { chest: 1, triceps: 0.6, deltoid_anterior: 0.5, external_oblique: 0.6, 'external_oblique@r': 1, 'iliacus@r': 0.6 }, gear });
  },
  's100425': (fig, log) => {
    const { b, gear } = pushUp(fig, log, 0.12);
    b.air('r', { dir: b.dir(-0.02, -Math.cos(rad(20)), -Math.sin(rad(20))), pole: b.dir(0, 0, 1), point: 40, bend: 2 });
    return b.done(log, { levels: { chest: 1, triceps: 0.6, deltoid_anterior: 0.5, 'gluteus_maximus@r': 0.8, abs: 0.4 }, gear });
  },
  // Середина дуги: грудь проходит между ладонями у самого пола, таз ещё высоко
  's100424': (fig, log) => {
    const b = new Pose(fig, V(0, -0.65, 1), V(0, -1, -0.65)), H = palmOf(fig), at = [b.palm('r', H, { x: -0.27, z: 0, dir: V(-0.1, 0, 1) }), b.palm('l', H, { x: 0.27, z: 0, dir: V(0.1, 0, 1) })];
    b.bend({ flexion: [0, -2, -4, -5, -4] }, { flexion: [-8, -8, -8] }, { protraction: -4, elevation: 0 });
    b.hipsAt(V(0, 0.62, -0.5));
    let zt = -1.2, lift;
    b.fit((w) => [(b.joint('upper_arm_r', w).y - 0.24) * 1000, (b.joint('upper_arm_r', w).z + 0.09) * 1000, (b.hips(w).y - 0.6) * 1000, (lift.lift - 58) * 5, lift.off * 1000], { limbs: () => { lift = bothToes(b, zt, { }); }, more: [[zt, (v) => { zt = v; }, 0]], calm: [0.02, 1, 1, 0.5, 0.02, 0.02] });
    for (const first of [true, false]) { b.prop(at[0], V(-0.7, 0.4, -0.7), { first }); b.prop(at[1], V(0.7, 0.4, -0.7), { first }); }
    return b.done(log, { levels: { chest: 1, deltoid_anterior: 0.8, triceps: 0.8, abs: 0.25 }, gear: [mat(-0.42, 1.8)] });
  },
  // Перевёрнутая V на носках
  's100419': (fig, log) => {
    const b = new Pose(fig, V(0, -1.6, 1), V(0, -1, -1.6)), H = palmOf(fig), at = [b.palm('r', H, { x: -0.18, z: 0, dir: V(-0.06, 0, 1) }), b.palm('l', H, { x: 0.18, z: 0, dir: V(0.06, 0, 1) })];
    b.bend({ flexion: [3, 2, 0, -1, -2] }, { flexion: [2, 2, 2] }, { protraction: 2, elevation: 14 });
    b.hipsAt(V(0, 0.95, -0.42));
    let lift;
    const go = () => b.fit((w) => { const s = b.joint('upper_arm_r', w), h = b.joint('thigh_r', w), a = s.clone().sub(at[0].p).setX(0).normalize(), t = h.clone().sub(s).setX(0).normalize(); return [at.map((p) => b.armOff(p.s, p.p, 3, w)), (deg(Math.atan2(t.y, -t.z) - Math.atan2(a.y, -a.z)) - 4) * 4, (lift.lift - 52) * 5, lift.off * 1000]; }, { limbs: () => { lift = bothToes(b, -0.86, {}); }, calm: [0.02, 1, 1, 0.5, 0.02, 0.02] });
    go();
    for (const first of [true, false]) { b.prop(at[0], V(-0.6, 0.2, -0.6), { first }); b.prop(at[1], V(0.6, 0.2, -0.6), { first }); go(); }
    b.prop(at[0], V(-0.6, 0.2, -0.6), { first: false }); b.prop(at[1], V(0.6, 0.2, -0.6), { first: false });
    return b.done(log, { levels: { deltoid_anterior: 1, deltoid_lateral: 0.7, trapezius: 0.5, triceps: 0.5, abs: 0.6, serratus_anterior: 0.6 }, gear: [mat(-0.36, 1.5)] });
  },
  // Нога проведена под корпусом в другую сторону, ладони на месте
  's100454': (fig, log) => {
    const b = new Pose(fig, V(-0.1, 0.25, 1), V(0.75, -0.62, 0)), H = palmOf(fig), at = [b.palm('r', H, { x: -0.19, z: 0, dir: V(-0.1, 0, 1) }), b.palm('l', H, { x: 0.19, z: 0, dir: V(0.1, 0, 1) })];
    b.bend({ flexion: [3, 3, 2, 1, 0], rotation: [-6, -7, -8, -8, -6] }, { flexion: 0, rotation: 6 }, { protraction: 6, elevation: 0 });
    b.hipsAt(V(-0.02, 0.4, -0.43));
    const limbs = () => { b.air('r', { dir: V(0.92, -0.26, 0.28), pole: V(0.1, 1, 0.2), point: 15, bend: 4 }); b.toe('l', { x: 0.14, z: -0.78, lift: 62, yaw: 20, pole: V(0.75, 0.2, 0.6) }); };
    const go = () => b.fit((w) => [at.map((p) => b.armOff(p.s, p.p, 6, w)), (b.joint('upper_arm_r', w).z + b.joint('upper_arm_l', w).z) * 400, (b.hips(w).y - 0.38) * 500, b.hips(w).x * 300], { limbs, calm: [0.2, 0.2, 0.2, 0.05, 0.05, 0.05] });
    go();
    for (const first of [true, false]) { b.prop(at[0], V(-0.25, 0, -1), { first }); b.prop(at[1], V(0.25, 0, -1), { first }); go(); }
    b.prop(at[0], V(-0.25, 0, -1), { first: false }); b.prop(at[1], V(0.25, 0, -1), { first: false });
    return b.done(log, { levels: { ...CORE, external_oblique: 1, deltoid_anterior: 0.6, triceps: 0.4, 'gluteal@l': 0.6, 'quadriceps@r': 0.5 }, gear: [mat(-0.4, 1.5, 0.9)] });
  },

  // ---------- лёжа на спине ----------
  // Прямые ноги отвесно вверх, плечи оторваны, руки тянутся к носкам
  's100383': (fig, log) => {
    const { b } = supine(fig, { legs: (p) => two(p, { thigh: 99, shin: 95, x: 0.066, point: 12 }), up: { spine: [7, 9, 13, 14, 13], neck: [5, 5, 4] } });
    for (const s of ['r', 'l']) { const k = s === 'r' ? 1 : -1; Object.assign(b.arm[s], { protraction: 18, elevation: 4 }); const u = b.joint('foot_' + s).add(V(-0.13 * k, 0.02, 0.05)).sub(b.joint('upper_arm_' + s)); b.free(s, u, V(0.4 * k, 0.6, -1), 3, 0, { flexion: 0 }); }
    return b.done(log, { levels: { ...CORE, iliacus: 0.3, psoas_major: 0.3, rectus_femoris: 0.3 }, gear: [mat(-0.25, 1.5)] });
  },
  // Обе прямые ноги описывают круг: сейчас они сбоку и чуть ниже
  's100384': (fig, log) => {
    const { b } = supine(fig, { arms: true, legs: (p) => two(p, { thigh: 68, shin: 64, x: 0.055, point: 45 }) });
    together(b, V(-0.44, 0.8, 0.34), { point: 45 });
    return b.done(log, { levels: { ...CORE, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.5 }, gear: [mat(0, 1.75)] });
  },
  // Одна нога стоит, другая поднята: бедро отвесно, голень параллельна полу
  's100369': (fig, log) => {
    const { b } = supine(fig, { arms: true, legs: (p) => { p.step('l', { x: 0.1, z: 0.45, y: F, yaw: 5, pole: V(0.08, 1, 0.3) }); air(p, 'r', { thigh: 92, shin: 2, x: 0.09, point: 15 }); } });
    return b.done(log, { levels: { ...CORE, 'iliacus@r': 0.7, 'psoas_major@r': 0.7, 'rectus_femoris@r': 0.5 }, gear: [mat(-0.08, 1.7)] });
  },
  // Одна нога согнута и стоит, другая прямая поднята до уровня её колена
  's100372': (fig, log) => {
    const { b } = supine(fig, { arms: true, legs: (p) => { p.step('l', { x: 0.1, z: 0.48, y: F, yaw: 5, pole: V(0.08, 1, 0.3) }); air(p, 'r', { thigh: 38, shin: 35, x: 0.09, point: 8 }); } });
    return b.done(log, { levels: { 'quadriceps@r': 1, 'iliacus@r': 0.8, 'psoas_major@r': 0.8, abs: 0.6 }, gear: [mat(0, 1.75)] });
  },
  's100385': (fig, log) => {
    const b = twisted(fig, 40, (p) => together(p, V(-0.86, 0.5, 0.06), { point: 35 }));
    return b.done(log, { levels: { ...CORE, external_oblique: 1, internal_oblique: 1, iliacus: 0.3, psoas_major: 0.3 }, gear: [mat(-0.3, 1.5, 0.8)] });
  },
  's100377': (fig, log) => {
    const b = twisted(fig, 48, (p) => { p.bent('r', { thigh: V(-0.33, 0.03, 0.24), shin: V(0.29, -0.06, 0.26), point: 5 }); p.bent('l', { thigh: V(-0.36, 0.09, 0.19), shin: V(0.25, -0.17, 0.27), point: 5 }); });
    return b.done(log, { levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.5, erector_spinae: 0.5 }, gear: [mat(-0.12, 1.5, 0.8)] });
  },
  // «Лодочка» в качании: лежит серединой спины, руки за головой, прямые ноги на весу
  's100363': (fig, log) => {
    const b = new Pose(fig, V(0, -0.45, -1), V(0, 1, -0.45));
    b.bend({ flexion: [9, 9, 8, 7, 6] }, { flexion: [7, 7, 6] }, { protraction: 4, elevation: 12 });
    b.hipsAt(V(0, 0.2, 0));
    const back = b.patch('вся спина', /^(pelvis|spine|scapula|clavicle|thigh)/, (p, n) => n[2] < -0.2 && p[1] > 0.7);
    for (const s of ['r', 'l']) { const k = s === 'r' ? 1 : -1; b.air(s, { dir: b.dir(-0.02 * k, -Math.cos(rad(8)), Math.sin(rad(8))), pole: b.dir(0, 0, 1), point: 50, bend: 1 }); }
        for (const s of ['r', 'l']) { const k = s === 'r' ? 1 : -1; b.free(s, b.dir(-0.08 * k, 1, 0.2, 'spine_05'), b.dir(0.5 * k, 0, -1, 'spine_05'), 4, 0, { flexion: 0 }); }
    b.rest(back, Y, F, 0.007);
    return b.done(log, { levels: { ...CORE, rectus_femoris: 0.4, iliacus: 0.4, psoas_major: 0.4 }, gear: [mat(-0.2, 1.8)] });
  },

  // ---------- мостики ----------
  's100430': (fig, log) => {
    const b = arch(fig, (p) => { for (const s of ['r', 'l']) p.heel(s, { x: s === 'r' ? -0.1 : 0.1, z: 0.79, yaw: 5, up: 35, pole: V(0, 1, 0.5) }); });
    return b.done(log, { levels: { gluteal: 1, hamstring: 0.8, erector_spinae: 0.3, tibialis_anterior: 0.4 }, gear: [mat(0.32, 1.6)] });
  },
  's100427': (fig, log) => {
    let put;
    const b = arch(fig, (p) => { (put ??= soles(p, { z: 0.8 }))(); }, 19);
    return b.done(log, { levels: { gluteal: 1, gluteus_medius: 0.7, abductors: 0.6, hamstring: 0.3 }, gear: [mat(0.28, 1.55, 0.9)] });
  },

  // ---------- упор сзади, грудью вверх ----------
  's100415': (fig, log) => {
    let zf = 0.89;
    const b = behind(fig, { head: V(0, 0.2, -1), hip: V(0, 0.48, 0.47), spine: [0, 0, -1, -2, -2], neck: [4, 6, 8], limbs: (p) => { for (const s of ['r', 'l']) p.flat(s, { x: s === 'r' ? -0.1 : 0.1, z: zf, yaw: 4 }); }, more: [[zf, (v) => { zf = v; }, 0]],
      want: (p, w) => { const h = p.joint('thigh_r', w), k = p.joint('shin_r', w), a = k.clone().sub(h).normalize(), f = V(0, 0, 1).transformDirection(w[p.id('pelvis')]); return [(k.z - p.joint('foot_r', w).z) * 1000, a.dot(f) * 300]; } });
    return b.done(log, { levels: { gluteal: 1, hamstring: 0.6, triceps: 0.5, deltoid_posterior: 0.5, erector_spinae: 0.35 }, gear: [mat(0.42, 1.5)] });
  },
  's100461': (fig, log) => {
    const b = behind(fig, { head: V(0, 0.45, -1), hip: V(0, 0.38, 0.44), limbs: (p) => { p.flat('l', { x: 0.1, z: 0.82, yaw: 4 }); p.air('r', { dir: V(0.03, 0.72, 0.7), pole: V(0, 0.7, -0.7), point: 25, bend: 3 }); }, want: (p, w) => [(p.hips(w).y - 0.38) * 1000] });
    return b.done(log, { levels: { 'gluteal@l': 1, 'hamstring@l': 0.5, abs: 0.7, 'rectus_femoris@r': 0.7, 'iliacus@r': 0.6, triceps: 0.5, deltoid_posterior: 0.4 }, gear: [mat(0.42, 1.5)] });
  },
  // Одна рука тянется к голени противоположной ноги
  's100448': (fig, log) => {
    const b = behind(fig, { hands: ['l'], head: V(0, 0.62, -0.8), hip: V(0, 0.34, 0.4), spine: [5, 5, 5, 4, 3], rot: 7, neck: [4, 4, 4], limbs: (p) => { p.flat('r', { x: -0.11, z: 0.72, yaw: 6 }); p.bent('l', { thigh: V(-0.15, 0.9, 0.38), shin: V(-0.05, 0.85, 0.5), point: 20 }); }, want: (p, w) => [(p.hips(w).y - 0.34) * 1000, p.hips(w).x * 200] });
    const H = openHand(fig, { spread: 0, curl: [6, 8, 6] }), k = b.joint('shin_l'), a = b.joint('foot_l'), shin = a.clone().sub(k).normalize(), S = b.joint('upper_arm_r');
    const c = k.clone().lerp(a, 0.24), out = S.clone().sub(c).addScaledVector(shin, -S.clone().sub(c).dot(shin)).normalize(), dir = shin.clone().multiplyScalar(0.75).add(V(0.5, 0.1, 0.4)).normalize();
    b.lay('r', H, { p: c.addScaledVector(out, 0.05 + H.lift).addScaledVector(dir, -0.07), n: out, dir, on: /^(shin|foot)(_ease\d)?_l$/, pole: V(-0.7, -0.7, -0.2), wrist: -10 });
    return b.done(log, { levels: { abs: 1, obliques: 0.7, 'gluteal@r': 0.8, 'triceps@l': 0.6, 'deltoid_posterior@l': 0.5, 'iliacus@l': 0.5, 'rectus_femoris@l': 0.4 }, gear: [mat(0.36, 1.4)] });
  },
  // Шаг: одна рука и противоположная стопа в воздухе
  's100447': (fig, log) => {
    const b = behind(fig, { hands: ['l'], head: V(0, 0.55, -1), hip: V(0, 0.34, 0.43), limbs: (p) => { p.flat('r', { x: -0.11, z: 0.74, yaw: 6 }); const w = p.step('l', { x: 0.11, z: 0.92, y: F + 0.11, yaw: 4, pole: V(0.08, 1, 0.3) }); return w; }, want: (p, w) => [(p.hips(w).y - 0.34) * 1000, p.hips(w).x * 100] });
    const H = palmOf(fig, { curl: [8, 10, 6] }), S = b.joint('upper_arm_r');
    b.prop(b.palm('r', H, { x: S.x - 0.05, z: S.z + 0.17, y: F + 0.09, dir: V(-0.05, 0.12, 1) }), V(-0.25, 0.1, -1), { wrist: -40 });
    return b.done(log, { levels: { gluteal: 0.8, triceps: 1, deltoid_posterior: 0.6, hamstring: 0.4, quadriceps: 0.4, abs: 0.4 }, gear: [mat(0.42, 1.6)] });
  },
  's100413': (fig, log) => {
    const b = reverse(fig, { raised: true });
    return b.done(log, { levels: { 'gluteal@r': 1, 'hamstring@r': 0.7, abs: 0.4, erector_spinae: 0.4, triceps: 0.5, deltoid_posterior: 0.5, 'rectus_femoris@l': 0.6, 'iliacus@l': 0.5 }, gear: [mat(0.6, 1.85)] });
  },
  's100414': (fig, log) => {
    const b = reverse(fig, { elbows: true });
    return b.done(log, { levels: { gluteal: 1, hamstring: 0.7, erector_spinae: 0.6, deltoid_posterior: 0.6, abs: 0.35 }, gear: [mat(0.6, 1.85)] });
  },
  // Сидя с опорой на руки сзади, колени у груди, стопы на весу
  's100388': (fig, log) => {
    const b = new Pose(fig, V(0, 1, -0.75), V(0, 0.75, 1)), H = palmOf(fig), at = [b.palm('r', H, { x: -0.23, z: -0.42, dir: V(-0.15, 0, 1) }), b.palm('l', H, { x: 0.23, z: -0.42, dir: V(0.15, 0, 1) })];
    b.bend({ flexion: [5, 5, 4, 3, 2] }, { flexion: [3, 3, 3] }, { protraction: -6, elevation: 0 });
    b.hipsAt(V(0, 0.11, 0));
    const sit = b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.62 && p[1] < 1.0), limbs = () => { for (const s of ['r', 'l']) b.bent(s, { thigh: V(s === 'r' ? 0.03 : -0.03, 0.92, 0.36), shin: V(0, -0.44, 0.9), point: 25 }); };
    limbs();
    const go = () => b.fit((w) => [at.map((p) => b.armOff(p.s, p.p, 14, w)), b.over(sit, 0.005, w), b.hips(w).z * 500], { limbs, calm: [0.05, 1, 1, 0.3, 0.02, 0.02], iters: 15 });
    go();
    for (const first of [true, false]) { b.prop(at[0], V(-0.4, 0, -1), { first }); b.prop(at[1], V(0.4, 0, -1), { first }); go(); }
    b.prop(at[0], V(-0.4, 0, -1), { first: false }); b.prop(at[1], V(0.4, 0, -1), { first: false });
    return b.done(log, { levels: { ...CORE, iliacus: 0.6, psoas_major: 0.6, rectus_femoris: 0.5, triceps: 0.25 }, gear: [mat(0, 1.3)] });
  },
  // Турецкий подъём: опора на ладонь и стопу, таз поднят, другая рука отвесно вверх
  's100456': (fig, log) => {
    const b = new Pose(fig, V(0.05, 0.6, -0.85), V(0.35, 0.8, 0.5)), H = palmOf(fig), at = b.palm('l', H, { x: 0.3, z: -0.03, dir: V(0.9, 0, -0.45) });
    b.bend({ flexion: [0, 0, 0, 0, 0], rotation: [6, 7, 8, 8, 7] }, { flexion: 0, rotation: [-10, -14, -14] }, { r: { protraction: 0, elevation: 0 }, l: { protraction: -6, elevation: -4 } });
    b.hipsAt(V(0.02, 0.4, 0.42));
    let zl = 1.25;
    const limbs = () => { b.flat('r', { x: -0.14, z: 0.74, yaw: 10 }); b.heel('l', { x: 0.16, z: zl, yaw: 8, up: 62 }); };
    const go = () => b.fit((w) => { const S = b.joint('upper_arm_l', w); return [b.armOff('l', at.p, 8, w), (S.z - at.p.z + 0.02) * 600, (S.x - at.p.x + 0.1) * 600, (b.hips(w).y - 0.42) * 600, (b.joint('thigh_l', w).distanceTo(b.joint('foot_l', w)) - legSpan(fig, 2)) * 1000]; }, { limbs, more: [[zl, (v) => { zl = v; }, 0]], calm: [0.3, 0.3, 0.3, 0.05, 0.02, 0.02] });
    go();
    for (const first of [true, false]) { b.prop(at, V(0.1, 0, -1), { first }); go(); }
    b.prop(at, V(0.1, 0, -1), { first: false });
    b.free('r', V(-0.02, 1, 0.02), V(0, 0, 1), 4, 0, { flexion: 0 });
    return b.done(log, { levels: { 'deltoid@r': 0.8, 'deltoid@l': 0.6, 'triceps@l': 0.5, gluteal: 0.9, abs: 0.7, obliques: 0.8 }, gear: [mat(0.45, 1.8, 0.95)] });
  },

  // ---------- на коленях ----------
  's100442': (fig, log) => {
    const lean = 42, u = V(0, Math.cos(rad(lean)), -Math.sin(rad(lean))), b = new Pose(fig, u, V(0, Math.sin(rad(lean)), Math.cos(rad(lean))));
    b.bend({ flexion: [1, 1, 1, 1, 1] }, { flexion: [5, 5, 5] }, { protraction: 8, elevation: 0 });
    b.hipsAt(V(0, F + 0.0425 + 0.4223 * u.y, 0.4223 * u.z));
    for (const s of ['r', 'l']) { const k = s === 'r' ? -1 : 1, r = b.shin(s, { x: 0.1, z: 0 }); b.note.push(`колено мимо ${r.off.toFixed(1)}`); b.free(s, V(0.05 * k, 0.12, 1), V(-0.3 * k, 1, 0), 8, 0, { flexion: 4 }); }
    return b.done(log, { levels: { quadriceps: 1, abs: 0.45, gluteal: 0.35, iliacus: 0.3 }, gear: [mat(-0.1, 1.5)] });
  },
  's100434': (fig, log) => {
    const a = new Body(fig), H = openHand(fig, { spread: 4 }), base = 0.485, spot = shinDown(fig, { x: 0.1, z: -base / 2 });
    for (const s of ['r', 'l']) a.fingers[s] = H.fingers;
    shape(a, { spine: [1, 1, 1, 0, 0], neck: [-3, -3, -3], protraction: 6, elevation: 0 });
    const palm = palmDown(H, { x: 0.19, z: base / 2, yaw: 6 });
    a.pitch = 86; a.hipsAt(V(0, 0.47, -base / 2)); a.aimAt('r', palm.p, elbowBack(90), -80);
    allFours(a, { palm, spot, bend: 3, times: 4 });
    const b = Pose.from(a);
    b.air('r', { dir: V(-1, -0.02, 0.06), pole: V(0, -0.45, 1), point: 8, bend: 2 });
    return b.done(log, { levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.9, 'gluteus_maximus@r': 0.6, 'tensor_fasciae_latae@r': 0.6, abs: 0.3, obliques: 0.4 }, gear: [mat(-0.1, 1.5)] });
  },
  // Колени на коврике, ладони на дисках уехали вперёд
  's100422': (fig, log) => {
    const b = new Pose(fig, V(0, 0.3, 1), V(0, -1, 0.3)), H = palmOf(fig), thick = 0.018, lean = 42;
    b.bend({ flexion: [3, 4, 4, 3, 1] }, { flexion: [-1, -1, -1] }, { protraction: 8, elevation: 10 });
    b.hipsAt(V(0, F + 0.0425 + 0.4223 * Math.cos(rad(lean)), 0.4223 * Math.sin(rad(lean))));
    b.fit((w) => [(b.joint('upper_arm_r', w).y - 0.36) * 1000, (b.hips(w).y - F - 0.0425 - 0.4223 * Math.cos(rad(lean))) * 1000, (b.hips(w).z - 0.4223 * Math.sin(rad(lean))) * 1000], { calm: [0.02, 1, 1, 1, 0.02, 0.02] });
    for (const s of ['r', 'l']) { const r = b.shin(s, { x: 0.1, z: 0 }); b.note.push(`колено мимо ${r.off.toFixed(1)}`); }
    const S = b.joint('upper_arm_r'), y = thick - 0.002, far = armSpan(fig, 5), dx = 0.21 + S.x, z = S.z + Math.sqrt(far ** 2 - (S.y - y - H.lift) ** 2 - dx ** 2);
    b.prop(b.palm('r', H, { x: -0.21, z, y, dir: V(-0.05, 0, 1) }), V(-0.8, 0.2, -0.5)); b.prop(b.palm('l', H, { x: 0.21, z, y, dir: V(0.05, 0, 1) }), V(0.8, 0.2, -0.5));
    return b.done(log, { levels: { ...CORE, lats: 0.5, deltoid_anterior: 0.4, serratus_anterior: 0.5 }, gear: [{ kind: 'sliders', at: [[-0.215, round(z + 0.075)], [0.215, round(z + 0.075)]], r: 0.115, thick }, mat(-0.1, 1.1)] });
  },

  // ---------- на боку ----------
  's100410': (fig, log) => {
    const b = sideHigh(fig, 36, true), m = b.world()[b.id('pelvis')], own = (x, y, z) => V(x, y, z).normalize().transformDirection(m);
    // свободная ладонь лежит на поясе
    b.lay('r', openHand(fig, { spread: 0, curl: [8, 10, 8] }), { p: V(-0.21, 0.99, 0.0).sub(fig.joint(fig.pose({}).world, 'pelvis')).applyMatrix4(m), n: own(-1, 0.1, -0.05), dir: own(0.05, -0.55, 0.85), on: /^(pelvis|spine_0[123]|thigh(_ease\d)?_r)$/, pole: own(-0.9, 0.1, -0.8), twist: 0 });
    return b.done(log, { levels: { rectus_abdominis: 0.5, 'external_oblique@l': 1, 'internal_oblique@l': 1, 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.8, 'gluteus_medius@l': 0.5, 'deltoid_lateral@l': 0.35 }, gear: [mat(-0.55, 1.83)] });
  },
  's100409': (fig, log) => {
    const b = sideHigh(fig, 1);
    b.fingers.r = (b.soft = openHand(fig, LOOSE)).fingers;
    onHip(b);
    return b.done(log, { levels: { rectus_abdominis: 0.5, 'external_oblique@l': 1, 'internal_oblique@l': 1, 'external_oblique@r': 0.5, 'gluteus_medius@l': 0.5, 'deltoid@l': 0.5, 'triceps@l': 0.3 }, gear: [mat(-0.5, 1.8)] });
  },
  's100411': (fig, log) => {
    const b = sideHigh(fig, 42);
    b.free('r', V(-0.04, 1, 0.12), V(-1, 0, 0), 4, 0, { flexion: 0 });
    return b.done(log, { levels: { rectus_abdominis: 0.5, 'external_oblique@l': 1, 'internal_oblique@l': 1, 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.8, 'gluteus_medius@l': 0.6, 'deltoid@l': 0.6, 'deltoid_lateral@r': 0.4 }, gear: [mat(-0.5, 1.8)] });
  },
  // На боку: корпус и ноги подняты навстречу друг другу, верхняя кисть за головой
  's100387': (fig, log) => {
    const a = new Body(fig);
    a.yaw = -90; a.roll = 78;
    a.spine = { flexion: [2, 2, 2, 2, 2], side_bend: [-6, -7, -8, -8, -6] }; a.neck = { flexion: [3, 3, 3], side_bend: [-4, -4, -4] };
    const ears = behindEars(a, { elbow: V(-1, 0.1, 0.15) });
    const b = Pose.from(a);
    b.hipsAt(V(0, 0.15, 0));
    const side = b.patch('бок', /^(pelvis|thigh|spine_0[12])(_ease\d)?(_l)?$/, (p) => p[0] > 0.05 && p[1] > 0.7);
    b.air('l', { dir: V(-0.12, 0.31, -1), pole: V(-1, 0, 0.1), point: 40, bend: 3 }); b.air('r', { dir: V(-0.12, 0.4, -1), pole: V(-1, 0, 0.1), point: 40, bend: 3 });
    b.rest(side, Y, F, 0.012);
    a.quat = null; a.shift = b.shift; ears.put(['r'], { pole: V(-1, -0.15, 0.25) }); b.arm = a.arm;
    const H = palmOf(fig), S = b.joint('upper_arm_l'), t = V(-0.32, 0, 0.92).normalize(), far = Math.sqrt(armSpan(fig, 14) ** 2 - (S.y - F - H.lift) ** 2);
    b.prop(b.palm('l', H, { x: S.x + t.x * far, z: S.z + t.z * far, dir: t }), V(0.6, 0.6, 0.5));
    return b.done(log, { levels: { external_oblique: 0.6, internal_oblique: 0.6, 'external_oblique@r': 1, 'internal_oblique@r': 1, rectus_abdominis: 0.5, 'gluteus_medius@r': 0.5 }, gear: [mat(0.02, 2.15, 0.9)] });
  },
};

const two = (b, leg) => ['r', 'l'].map((s) => air(b, s, leg));
/** Лечь на спину; up — сгибы, с которыми плечи оторваны; arms — руки вдоль тела. */
function supine(fig, { legs, up, arms }) {
  const a = new Body(fig), B = backOf(a), low = lieDown(a, F, () => legs(a), {});
  if (up) for (let i = 0; i < 2; i++) { a.spine.flexion = up.spine; a.neck.flexion = up.neck; settle(a, F, [[B.seat, 0.004], [B.loin, 0.002]]); a.hipsAt(V(0, a.hips().y, 0)); legs(a); }
  if (arms) alongside(a, F, {});
  return { b: Pose.from(a), low };
}
/** Обе ноги вместе: dir — куда они вытянуты от середины таза. */
function together(b, dir, { point = 40, bend = 2, half = 0.06 } = {}) {
  const c = b.hips().addScaledVector(dir.clone().normalize(), legSpan(b.fig, bend)), x = b.dir(1, 0, 0), up = b.dir(0, 1, 0);
  for (const s of ['r', 'l']) b.air(s, { dir: c.clone().addScaledVector(x, s === 'r' ? -half : half).sub(b.joint('thigh_' + s)), pole: up, point, bend });
}
/** Лёжа на лопатках, руки в стороны, таз повёрнут вправо на twist °. */
function twisted(fig, twist, limbs) {
  const { b } = supine(fig, { legs: (p) => two(p, { thigh: 90, shin: 86, x: 0.06, point: 30 }) }), t = twist * Math.PI / 180, z0 = b.hips().z, low = [...b.spine.flexion];
  b.quat = facingTo(V(0, 0, -1), V(-Math.sin(t), Math.cos(t), 0));
  b.shift.y += 0.02;
  b.spine = { flexion: low, rotation: Array(5).fill(twist / 5) };
  const { blades } = backOf(b), hip = b.patch('таз сбоку', /^(pelvis|thigh)/, (p, n) => p[1] > 0.72 && p[1] < 1 && n[2] < 0.4);
  let k = 0;
  b.fit((w) => { const f = V(0, 0, 1).transformDirection(w[b.id('spine_05')]); return [b.over(blades, 0.005, w), b.over(hip, 0.006, w) * 0.7, f.x * 200, (f.z + 0.05) * 120, (b.hips(w).z - z0) * 300]; }, { limbs: () => { b.spine.side_bend = Array(5).fill(k); limbs(b); }, more: [[0, (v) => { k = v; }, 0.5]], calm: [0.2, 0.2, 0.2, 0.02, 0.02, 0.02], iters: 15 });
  const nape = b.patch('nape', /^head/, (p, n) => n[2] < -0.3);
  root((v) => { b.neck.flexion = [v, v, v]; return b.over(nape, 0.002); }, 0, 4, 1e-2);
  const H = palmOf(fig, { curl: [2, 3, 2] });
  for (const s of ['r', 'l']) {
    const e = s === 'r' ? -1 : 1, S = b.joint('upper_arm_' + s), dir = V(e, 0, -0.08).normalize(), far = Math.sqrt(armSpan(fig, 18) ** 2 - (S.y - F - H.lift) ** 2);
    b.prop(b.palm(s, H, { x: S.x + dir.x * far, z: S.z + dir.z * far, dir }), V(0, -0.4, -1), { wrist: -10 });
  }
  return b;
}
/** Мостик: лопатки и затылок на коврике, от плеч до колен прямая линия, ладони вдоль тела. */
function arch(fig, legs, high = null) {
  const b = new Body(fig), helper = new Pose(fig, Y, V(0, 0, 1)), put = onBlades(b, {}), lay = (t) => put(t, [0, 0, 0, 2, 3], () => legs(b));
  for (const k of ['heel', 'flat', 'foot']) b[k] = helper[k];
  if (high === null) root((t) => { lay(t); return kink(b); }, 22, 24, 1e-3); else lay(high);
  const H = openHand(fig, { spread: 3 }), p = Pose.from(b), S = p.joint('upper_arm_r');
  for (const s of ['r', 'l']) { const k = s === 'r' ? -1 : 1; p.prop(p.palm(s, H, { x: k * 0.29, z: S.z + 0.485, dir: V(k * -0.06, 0, 1) }), V(k, -0.2, 0), { wrist: -10 }); }
  return p;
}
/** Опора сзади на прямые руки (ладони в z = 0, пальцы к стопам), грудь вверх, голова к −z. */
function behind(fig, { head, hip, hands = ['r', 'l'], spine = [2, 2, 1, 0, 0], neck = [6, 6, 6], rot = 0, limbs, want, more = [] }) {
  const b = new Pose(fig, head, V(0, 1, 0.5)), H = palmOf(fig), at = hands.map((s) => b.palm(s, H, { x: s === 'r' ? -0.2 : 0.2, z: 0, dir: V(s === 'r' ? -0.12 : 0.12, 0, 1) })), pole = (s) => V(s === 'r' ? -0.25 : 0.25, 0.1, -1);
  b.bend({ flexion: spine, rotation: Array(5).fill(rot) }, { flexion: neck }, { protraction: -10, elevation: -4 });
  b.hipsAt(hip);
  const go = () => b.fit((w) => [at.map((p) => b.armOff(p.s, p.p, 4, w)), at.map((p) => (b.joint('upper_arm_' + p.s, w).z - 0.0) * 700), want(b, w)], { limbs: () => limbs(b), more, calm: [0.05, 0.5, 0.5, 0.3, 0.02, 0.02] });
  go();
  for (const first of [true, false]) { for (const p of at) b.prop(p, pole(p.s), { first, twist: -76 }); go(); }
  for (const p of at) b.prop(p, pole(p.s), { first: false });
  return b;
}
/** Обратная планка: пятки на коврике, тело прямое; elbows — опора на предплечья, raised — левая нога поднята. */
function reverse(fig, { elbows: low, raised }) {
  const b = new Pose(fig, V(0, low ? 0.2 : 0.42, -1), V(0, 1, 0.3)), H = palmOf(fig), E = V(-0.175, F + 0.043, 0), W = V(-0.165, F + H.lift, 0.245), up = low ? 60 : 55;
  b.bend({ flexion: [0, 0, 0, 0, 0] }, { flexion: [6, 7, 7] }, { protraction: -10, elevation: -4 });
  b.hipsAt(V(0, low ? 0.22 : 0.38, 0.46));
  let zh = 1.32;
  const at = ['r', 'l'].map((s) => b.palm(s, H, { x: s === 'r' ? -0.2 : 0.2, z: 0, dir: V(s === 'r' ? -0.12 : 0.12, 0, 1) }));
  const limbs = () => { b.heel('r', { x: -0.07, z: zh, yaw: 5, up }); if (raised) b.air('l', { dir: b.dir(0.02, -Math.cos(rad(32)), Math.sin(rad(32))), pole: b.dir(0, 0, 1), point: 30, bend: 2 }); else b.heel('l', { x: 0.07, z: zh, yaw: 5, up }); };
  const go = () => b.fit((w) => {
    const S = b.joint('upper_arm_r', w), h = b.joint('thigh_r', w), a = b.joint('foot_r', w), f = V(0, 0, 1).transformDirection(w[b.id('pelvis')]);
    return [low ? [(S.distanceTo(E) - 0.2708) * 1000, (S.z - E.z + 0.01) * 1000] : [at.map((p) => b.armOff(p.s, p.p, 3, w)), S.z * 700], (h.distanceTo(a) - legSpan(fig, 1)) * 1000, a.sub(h).normalize().dot(f) * 300];
  }, { limbs, more: [[zh, (v) => { zh = v; }, 0]], calm: [0.02, 0.8, 0.8, 0.3, 0.02, 0.02] });
  go();
  if (low) {
    b.aimAt('r', W, V(-0.2, -1, -0.6), -80);
    const q = H.turn(Y, V(0, 0, 1));
    for (let i = 0; i < 3; i++) { const r = forearm(b, 'r', { elbow: E, wrist: W, q }); b.mirror('r', ['arm']); go(); E.y -= lowest(b, armPart(b, 'r')) - F + 0.005; b.note.push(`предплечья: ошибка ${r.error.toFixed(1)}, кисть ${r.tilt.toFixed(0)}°`); }
    forearm(b, 'r', { elbow: E, wrist: W, q }); b.mirror('r', ['arm']);
    return b;
  }
  const pole = (s) => V(s === 'r' ? -0.25 : 0.25, 0.1, -1);
  for (const first of [true, false]) { for (const p of at) b.prop(p, pole(p.s), { first, twist: -76 }); go(); }
  for (const p of at) b.prop(p, pole(p.s), { first: false });
  return b;
}
/** Боковая планка на левой руке — прямой или на предплечье (low), лицом к −x; open — на сколько ° поднята верхняя нога. */
function sideHigh(fig, open, low = false) {
  const slope = low ? 9 : 20, b = new Pose(fig, V(0, Math.sin(rad(slope)), Math.cos(rad(slope))), V(-1, 0, 0)), H = palmOf(fig), at = b.palm('l', H, { x: 0, z: 0, dir: V(-1, 0, 0.35) });
  b.bend({ flexion: [1, 1, 0, 0, 0] }, { flexion: 0 }, { protraction: 2, elevation: -6 });
  b.hipsAt(V(0, low ? 0.25 : 0.4, -0.46));
  const E = V(0, F + 0.043, 0), W = V(0, F + 0.036, 0), out = V(-Math.cos(rad(15)), 0, Math.sin(rad(15)));
  const foot = fig.select(/^(foot|toes)_l/), limbs = () => { for (const s of ['r', 'l']) b.leg[s] = { thigh: { flexion: 0, abduction: s === 'r' ? -2 + open : -2 }, shin: { flexion: 1 }, foot: { quat: s === 'r' ? spin(Y, 16.5) : flipQ(spin(Y, 35)) }, toes: {} }; };
  const go = () => b.fit((w) => { const S = b.joint('upper_arm_l', w); return [low ? (S.distanceTo(E) - 0.2708) * 1000 : b.armOff('l', at.p, 3, w), (S.z - at.p.z) * 1000, (S.x - at.p.x) * 700, (b.gap(foot, Y, F, w) + 0.003) * 1000]; }, { limbs, calm: [0.05, 0.4, 0.4, 0.05, 0.02, 0.02] });
  go();
  if (low) {
    b.fingers.l = FIST;
    const lie = () => { const y = W.y; W.copy(E).addScaledVector(out, Math.sqrt(0.2476 ** 2 - (E.y - y) ** 2)).setY(y); };
    lie(); b.aimAt('l', W, V(1, -1, 0), -10);
    for (let i = 0; i < 6; i++) { forearm(b, 'l', { elbow: E, wrist: W, turn: -100 }); E.y -= lowest(b, armPart(b, 'l')) - F + 0.005; W.y -= lowest(b, handPart(b, 'l')) - F + 0.002; lie(); go(); }
    b.note.push(`предплечье: ошибка ${forearm(b, 'l', { elbow: E, wrist: W, turn: -100 }).error.toFixed(1)}`);
    return b;
  }
  for (const first of [true, false]) { b.prop(at, V(1, 0, -0.3), { first }); go(); }
  b.prop(at, V(1, 0, -0.3), { first: false });
  return b;
}
/** Правая ладонь лежит сбоку на бедре, пальцы к колену. */
function onHip(b) {
  const { fig } = b, H = openHand(fig, { spread: 1, curl: [16, 14, 10] }), side = V(-0.99, 0.08, 0.1).normalize(), down = V(0.03, -1, 0.12).normalize(), m = b.world()[b.id('thigh_r')], turn = new THREE.Quaternion().setFromRotationMatrix(m);
  b.fingers.r = H.fingers;
  const p = V(-0.18, 0.735, 0.1).addScaledVector(side, H.lift - 0.004).addScaledVector(down, -0.075).sub(fig.joint(fig.pose({}).world, 'thigh_r')).applyMatrix4(m);
  b.setArm('r', { flexion: 0, abduction: 8, rotation: 0, elbow: 14, supination: -90 });
  b.prop({ s: 'r', p, q: turn.clone().multiply(H.turn(side, down)) }, V(-0.7, 0.2, -1).applyQuaternion(turn), { first: false, wrist: 0 });
}

/** Планка на предплечьях из готовой анимации. */
function elbows(fig, log, how = {}) {
  const b = new Body(fig);
  b.spine = { flexion: [2, 2, 1, 0, 0] }; b.neck = { flexion: [-1, -1, -1] };
  for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 8, elevation: -4 });
  const r = onForearms(b, { floor: F, ...how });
  return { b, ...r, z: round((r.toe.ball.z + r.wrist.z + 0.08) / 2) };
}
/** Предплечье остаётся на коврике, где лежало. */
function forearmOn(b, s, elbow, wrist) {
  const r = b.reach(s, (h) => [h.wrist.clone().sub(wrist).multiplyScalar(1000).toArray(), h.elbow.clone().sub(elbow).multiplyScalar(700).toArray(), (h.a.supination + 100) * 0.5], { iters: 80, stiff: 0 });
  b.note.push(`предплечье ${s}: ошибка ${r.error.toFixed(1)}`);
}
