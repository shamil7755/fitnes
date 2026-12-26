// Упор лёжа, на коленях и на боку: планки, четвереньки, ролик. Голова — к +z, лицом вниз; опора — носки, колени, предплечья или ладони.
import * as THREE from 'three';
import { V, deg, rad } from './kit.mjs';
import { Y, at, spin, xyz } from './body.mjs';
import { kneeling } from './base.mjs';
import { dress, planted } from './hands.mjs';
import { root } from './solve.mjs';

export const DOWN = V(0, -1, 0);
const UPPER = 0.2708, FORE = 0.2476, THIGH = 0.4223; // плечо, предплечье и бедро фигуры, м
/** Середина между плечевыми суставами. */
export const shoulders = (b, w = b.world()) => b.joint('upper_arm_r', w).add(b.joint('upper_arm_l', w)).multiplyScalar(0.5);
/** Самая низкая точка участка, м. */
export const lowest = (b, part, w) => b.gap(part, Y, 0, w);
/** Передняя сторона коленей: ею стоят на полу. */
export const knees = (b) => b.patch('knees', /^(thigh|shin)(_ease\d)?_[rl]/, (p, n) => n[2] > 0 && p[1] > 0.3 && p[1] < 0.48);
/** Участок руки ниже плеча вместе с кистью. */
export const armPart = (b, s) => b.patch('fore' + s, new RegExp(`^(forearm|radius|upper_arm)(_ease\\d)?_${s}`), (p) => p[1] < 1.1);
export const handPart = (b, s) => b.patch('hand' + s, new RegExp(`^(hand|(index|middle|ring|little|thumb)_0\\d)_${s}`));

/** Мягко сжатый кулак: пальцы собраны, большой лежит на них снаружи. */
export const FIST = {
  index_01: { flexion: 88, spread: -4 }, index_02: { flexion: 104 }, index_03: { flexion: 66 },
  middle_01: { flexion: 85, spread: -7 }, middle_02: { flexion: 100 }, middle_03: { flexion: 56 },
  ring_01: { flexion: 80, spread: -11 }, ring_02: { flexion: 97 }, ring_03: { flexion: 46 },
  little_01: { flexion: 82, spread: -16 }, little_02: { flexion: 97 }, little_03: { flexion: 46 },
  thumb_01: { flexion: 10, abduction: 21, rotation: 10 }, thumb_02: { flexion: 26 }, thumb_03: { flexion: 46 },
};

/**
 * Стоит на коленях, голени и подъёмы стоп лежат на коврике высотой floor. half — колено от середины, z — где колени.
 * set(thigh) — бёдра под таким углом к отвесу (плюс — таз впереди коленей): колено перекатывается по коврику, его передняя сторона всегда вдавлена на sink.
 * legs() — поставить ноги заново, если после этого поменялся наклон таза. hip — точка между тазобедренными суставами.
 */
export function onKnees(b, { floor = 0, half = 0.095, z = 0, sink = 0.004, drop = 29 } = {}) {
  const knee = V(-half, floor + 0.046, z), ankle = V(0.005 - half, floor + 0.036, z - 0.3994), q = kneeling(b.fig, drop), part = knees(b), hip = V(0, 0, 0);
  const legs = () => {
    b.hipsAt(hip);
    const leg = b.legTo('r', { p: ankle, q, pole: V(0, -0.3, 1) });
    b.mirror('r', ['leg']);
    return leg;
  };
  const set = (thigh) => {
    const a = rad(thigh);
    for (let i = 0; i < 3; i++) { hip.set(0, knee.y + THIGH * Math.cos(a), z + THIGH * Math.sin(a)); legs(); knee.y -= lowest(b, part) - floor + sink; }
    return legs();
  };
  return { set, legs, hip, knee };
}

/**
 * Правая стопа упёрта в пол носком: пальцы лежат, подушечка стоит на месте, пятка над ней. x — от середины, z — где сустав большого пальца,
 * yaw — носок наружу, floor — высота коврика. on(lift) → { p, q, toes } для legTo: lift — угол подошвы к полу, °; angle(p) — какой он, если голеностоп в точке p.
 */
export function tiptoe(fig, { x = 0.075, z = 0, yaw = 4, floor = 0, sink = 0.002 } = {}) {
  const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r'), P = fig.surface(w, fig.select(/^toes_r/)).P;
  let low = Infinity;
  for (let i = 1; i < P.length; i += 3) low = Math.min(low, P[i]);
  const flat = spin(Y, deg(Math.atan2(a.x - t.x, t.z - a.z)) - yaw), dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), axis = Y.clone().cross(dir).normalize();
  const ball = V(-x, floor - sink + t.y - low, z), heel = a.sub(t).applyQuaternion(flat), r = Math.hypot(heel.y, heel.z), rest = Math.atan2(heel.y, -heel.z);
  return {
    ball, r,
    on(lift) { const q = new THREE.Quaternion().setFromAxisAngle(axis, rad(lift)); return { p: heel.clone().applyQuaternion(q).add(ball), q: q.multiply(flat), toes: flat }; },
    angle: (p) => deg(Math.atan2(p.y - ball.y, ball.z - p.z) - rest),
  };
}

/**
 * Тело между плечами и носками: плечи — в точке up, подушечки стоп стоят (toe — из tiptoe), сгиб бёдер и коленей задан, а наклон корпуса подбирается так,
 * чтобы голеностоп попал на дугу вокруг подушечки. Возвращает угол подошвы и сгиб коленей, °.
 */
export function between(b, { up, toe, thigh = 0, knee = 2, spread = 0 }) {
  const lay = (p) => {
    b.pitch = p;
    for (const s of ['r', 'l']) b.leg[s] = { thigh: { flexion: thigh, abduction: spread }, shin: { flexion: knee }, foot: {}, toes: {} };
    const was = shoulders(b);
    b.shift.add(up).sub(was);
    const a = b.joint('foot_r');
    return (a.y - toe.ball.y - Math.sqrt(Math.max(0, toe.r ** 2 - (a.z - toe.ball.z) ** 2))) * 100; // верхняя половина дуги: пятка над носком
  };
  lay(root(lay, b.pitch, b.pitch + 0.5, 1e-6));
  const lift = toe.angle(b.joint('foot_r')), leg = b.legTo('r', { ...toe.on(lift), pole: DOWN });
  b.mirror('r', ['leg']);
  return { lift, ...leg };
}

/**
 * Предплечье лежит на полу: elbow и wrist — где локоть и кисть (суставы). Плечо должно стоять над локтем.
 * turn — разворот предплечья (−90 — кулак стоит на ребре, −175 — ладонь вниз), hand и deviation — наклон кисти; с q кисть ставится точно в этот поворот.
 */
export function forearm(b, s, { elbow, wrist, q, turn = -95, hand = 0, deviation = 0 }, { iters } = {}) {
  if (q) return planted(b, s, { p: wrist, q, wrist: 0, rest: (h) => at(h.elbow, elbow, 500) }, { iters });
  return b.reach(s, (h) => [at(h.wrist, wrist), at(h.elbow, elbow, 700), (h.a.supination - turn) * 0.5, h.a.hand - hand, h.a.deviation - deviation], { iters, stiff: 0 });
}

/**
 * Планка на предплечьях: находит места локтей, кулаков и носков, при которых плечи стоят над локтями, а предплечья лежат на коврике высотой floor.
 * half — локоть и кулак от середины, м; sole — угол подошвы к полу, когда тело прямое, °; sink — насколько вдавлены предплечье и кулак, м.
 * Возвращает pose({ thigh, knee }, iters): поставить тело с таким сгибом бёдер и коленей.
 */
export function onForearms(b, { half = [0.172, 0.14], floor = 0, sole = 66, foot = {}, turn = -100, knee = 2, sink = [0.005, 0.002] }, log) {
  dress(b, { fingers: FIST });
  const E = V(-half[0], floor + 0.043, 0), W = V(0, floor + 0.036, 0), up = V(0, E.y + UPPER, 0), side = half[0] - half[1], dir = V(side, 0, Math.sqrt(FORE ** 2 - side ** 2)).normalize();
  let toe = tiptoe(b.fig, { z: -1.33, floor, ...foot });
  const lie = () => { const y = W.y; W.copy(E).addScaledVector(dir, Math.sqrt(FORE ** 2 - (E.y - y) ** 2)).setY(y); };
  const pose = ({ thigh = 0, knee: k = knee }, iters) => {
    const leg = between(b, { up, toe, thigh, knee: k }), arm = forearm(b, 'r', { elbow: E, wrist: W, turn }, { iters });
    b.mirror('r', ['arm']);
    return { leg, arm };
  };
  b.pitch = 82;
  between(b, { up, toe, knee });
  lie();
  b.aimAt('r', W, V(-0.2, -1, -0.6), -10);
  let r;
  for (let i = 0; i < 9; i++) {
    r = pose({});
    E.y -= lowest(b, armPart(b, 'r')) - floor + sink[0];
    W.y -= lowest(b, handPart(b, 'r')) - floor + sink[1];
    lie();
    up.y = E.y + Math.sqrt(UPPER ** 2 - (b.joint('upper_arm_r').x - E.x) ** 2);
    toe = tiptoe(b.fig, { floor, ...foot, z: toe.ball.z + b.joint('foot_r').z - toe.on(sole).p.z });
  }
  r = pose({});
  log?.(`планка: наклон ${b.pitch.toFixed(1)}°, подошва ${r.leg.lift.toFixed(0)}°, от прямой плечо — голеностоп, мм: ${JSON.stringify(straight(b))}, плечо ${xyz(b.joint('upper_arm_r'))}, локоть ${xyz(E)}, кисть ${xyz(W)}`);
  log?.(`рука: ошибка ${r.arm.error.toFixed(2)}, ${b.text()}, предплечье над ковриком от локтя к кисти, мм: ${profile(b, armPart(b, 'r'), E, W, floor)}`);
  return { pose, toe, elbow: E, wrist: W, up };
}

/** Прямая ли линия тела: на сколько мм ухо, таз и колено отстоят от прямой плечо — голеностоп (плюс — вверх, к спине). */
export function straight(b, w = b.world()) {
  const s = b.joint('upper_arm_r', w).setX(0), a = b.joint('foot_r', w).setX(0), d = a.clone().sub(s).normalize(), n = V(0, -d.z, d.y);
  if (n.y < 0) n.negate();
  return Object.fromEntries([['голова', 'head'], ['таз', 'thigh_r'], ['колено', 'shin_r']].map(([k, j]) => [k, Math.round(b.joint(j, w).setX(0).sub(s).dot(n) * 1000)]));
}

/** Как участок лежит на полу: зазор по отрезкам вдоль from → to через step м, мм (минус — вдавлен). */
export function profile(b, part, from, to, floor, step = 0.03, w = b.world()) {
  const P = b.surface(part, w), d = to.clone().sub(from).setY(0), L = d.length(), out = [];
  d.normalize();
  for (let i = 0; i < P.length; i += 3) { const k = Math.floor(((P[i] - from.x) * d.x + (P[i + 2] - from.z) * d.z) / step); if (k >= -1 && k <= L / step) out[k + 1] = Math.min(out[k + 1] ?? Infinity, P[i + 1]); }
  return Array.from(out, (v) => (v === undefined ? '—' : ((v - floor) * 1000).toFixed(0))).join(' ');
}
