// Выход силой на кольцах: ложный хват, кольца висят на стропах, поворачиваются вместе с кистью и всё время остаются под своим креплением.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo, xyz } from './body.mjs';
import { gripFor } from './grip.mjs';
import { minimize } from './solve.mjs';
import { axes } from './grips-fingers.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'], THUMB = ['thumb_01', 'thumb_02', 'thumb_03'];
/** Кольцо (R — радиус осевой линии, r — радиус трубы) и рама: bar — ось верхней балки, half — крепление строп от середины, м. */
export const RINGS = { R: 0.103, r: 0.0145, bar: 3.12, barR: 0.024, half: 0.3 };

/**
 * Ложный хват: труба кольца лежит у основания ладони (low — на сколько ближе к запястью, чем гриф в обычном хвате; out — на сколько дальше от ладони, м),
 * пальцы сомкнуты поверх неё. Труба изогнута, поэтому каждый палец ложится на свою часть дуги. Куда от ладони уходит кольцо, меняется по ходу движения:
 * turn — угол от направления пальцев к тылу кисти, ° (в висе около 50, в упоре около 140). Вместе с кольцом чуть перекатывается и труба в ладони:
 * slants — её наклон к ладони в каждом из положений turns. Возвращает (turn) → { grip, offset, slant } для Body.grasp.
 */
export function falseGrip(fig, { slants = [21, 13, -8], low = 0.028, out = 0.012, turns = [40, 90, 145] } = {}, log) {
  const { R, r } = RINGS, hand = fig.rig.index.get('hand_r'), v = V(0, 0, 0);
  const rows = turns.map((turn, n) => {
    const slant = slants[n], base = gripFor(fig, r, slant), parts = fig._phalanges, A = axes(fig, slant), c = V(...base.offset).addScaledVector(A.tip, -low).addScaledVector(A.out, out);
    const u = A.tip.clone().multiplyScalar(Math.cos(rad(turn))).addScaledVector(A.out, -Math.sin(rad(turn))), m = A.along.clone().cross(u).normalize(), O = c.clone().addScaledVector(u, R), grip = structuredClone(base.grip);
    const gap = (k) => { // мм от кожи фаланги до трубы, всё в осях кисти
      const { world } = fig.pose(grip), inv = world[hand].clone().invert(), { P } = fig.surface(world, parts[k]);
      let best = Infinity;
      for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).sub(O); best = Math.min(best, Math.hypot(v.dot(m), Math.hypot(v.dot(u), v.dot(A.along)) - R)); }
      return (best - r) * 1000;
    };
    for (const f of FINGERS) {
      const names = [1, 2, 3].map((k) => `${f}_0${k}`), x0 = [62, 82, 34], set = (x) => names.forEach((n, i) => { grip[n] = { ...base.grip[n], flexion: x[i] }; });
      set(minimize(x0, (x) => { set(x); const [a, b, d] = names.map(gap); return [Math.min(0, a + 1), (b + 2) * 0.8, d + 2.5, ...x.map((q, i) => (q - x0[i]) * 0.05)]; }, [[-5, 95], [5, 108], [0, 72]], { h: 0.2, iters: 40 }).x);
    }
    const t0 = [-8, 20, 11, 14, 30], put = (x) => { grip.thumb_01 = { flexion: x[0], abduction: x[1], rotation: x[2] }; grip.thumb_02 = { flexion: x[3] }; grip.thumb_03 = { flexion: x[4] }; };
    put(minimize(t0, (x) => { put(x); const [a, b, d] = THUMB.map(gap); return [Math.min(0, a + 4) * 0.5, (b + 1) * 0.6, d + 2, ...x.map((q, i) => (q - t0[i]) * 0.05)]; }, [[-25, 40], [-8, 58], [-10, 30], [-8, 60], [-8, 65]], { h: 0.2, iters: 40 }).x);
    log?.(`ложный хват, кольцо под ${turn}°: до трубы, мм: ${Object.keys(parts).map((k) => `${k} ${gap(k).toFixed(1)}`).join(', ')}`);
    return { grip, offset: c.toArray(), slant };
  });
  return (turn) => {
    const x = Math.min(turns.at(-1) - 1e-6, Math.max(turns[0], turn)), i = turns.findIndex((q, j) => x >= q && x < turns[j + 1]), k = s5((x - turns[i]) / (turns[i + 1] - turns[i])), [a, b] = [rows[i], rows[i + 1]];
    return { grip: Object.fromEntries(Object.keys(a.grip).map((n) => [n, Object.fromEntries(Object.keys(a.grip[n]).map((d) => [d, lerp(a.grip[n][d], b.grip[n][d] ?? a.grip[n][d], k)]))])), offset: a.offset.map((e, j) => lerp(e, b.offset[j], k)), slant: lerp(a.slant, b.slant, k) };
  };
}

/** Куда смотрит рукоять в правой руке (от большого пальца к мизинцу): 0° — ладони друг к другу над головой, 90° — ладони от себя, 180° — ладони к бёдрам. */
export const axisAt = (a) => V(-Math.sin(rad(a)), 0, Math.cos(rad(a)));

/** Кольцо в этом кадре: p — труба в ладони, a — поворот рукояти, tilt — на сколько кольцо отклонено наружу, к предплечью, °. up — от ладони к середине кольца. */
export function ringPose(p, a, tilt = 0) {
  const d = axisAt(a), top = V(-RINGS.half, RINGS.bar, 0).sub(p), u = top.addScaledVector(d, -top.dot(d)).normalize(), out = d.clone().cross(u);
  if (out.x > 0) out.negate();
  u.multiplyScalar(Math.cos(rad(tilt))).addScaledVector(out, Math.sin(rad(tilt)));
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, u, d.clone().cross(u)));
  return { p, d, u, q, track: [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))] };
}

/** Тело без рук: корпус, шея, лопатки, ноги — по описанию позы. */
function posture(b, p) {
  b.pitch = p.pitch; b.spine = { flexion: p.spine }; b.neck = { flexion: p.neck };
  for (const s of SIDES) {
    Object.assign(b.arm[s], { protraction: p.pro, elevation: p.up });
    b.leg[s] = { thigh: { flexion: p.thigh, abduction: p.spread ?? 1.2 }, shin: { flexion: p.knee }, foot: { dorsiflexion: p.foot ?? -34 }, toes: { extension: -10 } };
  }
}

/**
 * Человек на кольцах. Поза p: y — плечевые суставы от рукояти, м (без него высоту задаёт сгиб локтя straight, °); x, z — рукоять от середины и от крепления; turn — поворот рукояти (axisAt);
 * pole — куда смотрит локоть, hand — сгиб запястья, tilt — отклонение кольца; over — где по z центр тяжести; остальное — поза корпуса и ног.
 * Возвращает { b, place(p, раз, шагов) → { error, ring, P } }.
 */
export function onRings(fig, log, { height, slants, low, out } = {}) {
  const grip = falseGrip(fig, { slants, low, out }, log), b = new Body(fig, grip(50));
  // длина стропы постоянна: чем дальше рукоять от крепления, тем она выше
  let rolled = grip(50).slant, turned = 50;
  const long = RINGS.bar - height, rise = (x, z) => RINGS.bar - Math.sqrt(long ** 2 + 0.07 ** 2 - (x + RINGS.half) ** 2 - z ** 2);
  const place = (p, times = 3, iters = 30) => {
    const P = V(-p.x, rise(-p.x, p.z ?? 0), p.z ?? 0), d = axisAt(p.turn), ring = ringPose(P, p.turn, p.tilt ?? 0);
    posture(b, p);
    let r;
    const arm = () => {
      const q = P.clone(), free = p.y === undefined;
      r = b.reach('r', (h, [e]) => [at(h.hold, free ? q.setY(P.y + e) : P), along(h.dir, d), elbowTo(h, p.pole, 110), free ? (h.a.elbow - p.straight) * 3 : 0], { extra: free ? [[0, -0.5, 0.5]] : [], wrist: p.hand, stiff: 4, iters, lim: { hand: [-72, 62], deviation: [-32, 36] } });
      b.mirror('r', ['arm']);
      if (free) b.shift.y -= r.extra[0];
    };
    for (let i = 0; i < times; i++) {
      if (p.y !== undefined) b.shift.y += P.y + p.y - b.joint('upper_arm_r').y;
      arm();
      b.shift.z += (p.over ?? 0) - b.com().z;
      // куда кольцо уходит от ладони в осях кисти: по нему выбираются пальцы и место трубы в ладони
      const m = b.hand('r').m, A = axes(fig, rolled), tip = A.tip.clone().transformDirection(m), back = A.out.clone().transformDirection(m).negate(), g = grip(turned = deg(Math.atan2(ring.u.dot(back), ring.u.dot(tip))));
      b.grasp(g); rolled = g.slant;
    }
    if (p.y !== undefined) b.shift.y += P.y + p.y - b.joint('upper_arm_r').y;
    arm();
    return { error: r.error, ring, P, turned };
  };
  return { b, place, long };
}

/** Сколько от кожи до кольца и стропы, мм: ближайшее место для каждой части тела, кроме кисти. Минус — внутри. */
export function clearance(b, { p, u, d }, world = b.world()) {
  const { R, r, half, bar } = RINGS, O = p.clone().addScaledVector(u, R), n = d.clone().cross(u), T = p.clone().addScaledVector(u, 2 * R), top = V(-half, bar, 0), dir = top.clone().sub(T), l2 = dir.lengthSq(), v = V(0, 0, 0), out = {};
  for (const [name, re] of [['предплечье', /^(forearm|radius)_r/], ['плечо', /^upper_arm(_ease\d)?_r/], ['корпус', /^(spine|clavicle|scapula|pelvis)/], ['голова', /^(head|neck)/], ['бедро', /^thigh/]]) {
    const P = b.surface(b.patch('near ' + name, re), world);
    let ring = Infinity, strap = Infinity;
    for (let i = 0; i < P.length; i += 3) {
      v.set(P[i], P[i + 1], P[i + 2]).sub(O);
      ring = Math.min(ring, Math.hypot(v.dot(n), Math.hypot(v.dot(u), v.dot(d)) - R) - r);
      v.set(P[i], P[i + 1], P[i + 2]).sub(T);
      strap = Math.min(strap, v.addScaledVector(dir, -Math.min(1, Math.max(0, v.dot(dir) / l2))).length() - 0.004);
    }
    out[name] = [ring * 1000, strap * 1000];
  }
  return out;
}
export const near = (b, ring) => Object.entries(clearance(b, ring)).map(([k, [a, c]]) => `${k} ${a.toFixed(0)}/${c.toFixed(0)}`).join(', ');
export const say = (b, P) => { const h = b.hand('r'), rel = (v) => `${cm(v.y - P.y)} ${cm(v.z)}`; return `плечо от кольца ${rel(h.shoulder)}, локоть ${cm(h.elbow.x)} ${rel(h.elbow)}, запястье ${rel(h.wrist)}, таз ${rel(b.hips())}, стопа ${cm(b.joint('foot_r').y)} ${cm(b.joint('foot_r').z)}, тяжесть z ${cm(b.com().z)}, ${b.text()}`; };
export { Body, SIDES, THREE, V, cm, deg, lerp, rad, round, s5, xyz };

/**
 * Опорные позы → { list, show }. Где задан straight (рука почти прямая, вис или упор), высоту тела находит расчёт; у остальных её задаёт y. После вызова тело стоит в первой позе.
 */
export function ringPath(R, keys, log) {
  const { b, place } = R, h = RINGS.bar - R.long;
  const guess = (p, y, w) => { b.shift.set(0, 0, 0); posture(b, p); b.shift.y = h + y - b.joint('upper_arm_r').y; b.shift.z = (p.over ?? 0) - b.com().z; b.aimAt('r', V(-p.x + w[0], h + w[1], (p.z ?? 0) + w[2]), p.pole, 0); Object.assign(b.arm.r, { hand: p.hand, deviation: 0 }); b.mirror('r', ['arm']); };
  const show = (k, r) => log(`${k.toFixed(2)}: ошибка ${r.error.toFixed(1)}, мимо ${(1000 * b.hand('r').hold.distanceTo(r.P)).toFixed(1)}, кольцо в кисти ${r.turned.toFixed(0)}°, ${say(b, r.P)}\n     кольцо/стропа до тела, мм: ${near(b, r.ring)}`);
  const heights = new Map();
  for (const p of [...keys.filter((q) => q.straight !== undefined)].reverse()) {
    if (p.turn > 90) guess(p, 0.54, [0, 0.055, -0.005]); else guess(p, -0.5, [-0.045, 0.005, -0.02]);
    const r = place(p, 10, 150);
    heights.set(p, b.joint('upper_arm_r').y - r.P.y);
    show(p.k, r);
  }
  return { list: keys.map((p) => { const { straight, ...q } = p; return { ...q, y: heights.get(p) ?? p.y }; }), show };
}
export { posture };
