// Единоборства: стойка, удары руками и ногами, мешок, который касается перчатки или голени.
// Противник (мешок) — в стороне +z; стойка левосторонняя: левая нога впереди, правая рука бьёт сзади.
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, Z, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { minimize } from './solve.mjs';
import { cycle } from './cycle.mjs';
import { ONE } from './still.mjs';
import { gripFor } from './grip.mjs';
import { FIST } from './prone.mjs';
import { openHand, planted } from './hands.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { glovePoint } from '../../../src/body/gear/stills/martial.ts';

export { V, X, Y, Z, rad, deg, spin, round, SIDES };
export const THIGH = 0.4223, SHIN = 0.3995;
const basis = (d, a) => { const x = d.clone().normalize(), y = a.clone().addScaledVector(x, -a.dot(x)).normalize(); return new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)); };
const turnTo = (d0, a0, d, a) => new THREE.Quaternion().setFromRotationMatrix(basis(d, a).multiply(basis(d0, a0).invert()));

/** Тело с кулаками. hands: 'fist' | 'open' | { r, l } */
export function fighter(fig, hands = 'fist') {
  const g = gripFor(fig, 0.009, 8), b = new Body(fig, { ...g, slant: 8 });
  for (const s of SIDES) { const h = hands[s] ?? hands; b.fingers[s] = h === 'fist' ? FIST : h === 'open' ? openHand(fig, LOOSE).fingers : h; }
  return b;
}

/**
 * Свободная нога: u — куда смотрит бедро, bend — сгиб колена, m — в какую сторону от продолжения бедра уходит голень,
 * point — насколько вытянут носок (0 — стопа под прямым углом к голени).
 */
export function swing(b, s, { u, bend, m, point = 45, toes = 0 }) {
  if (!b.fig._sole) b.step('r', { x: 0.1, z: 0 }, 0); // размеры стопы; второй раз нельзя: сбросит уже поставленную правую ногу
  const yaw = b.fig._sole.yaw, H = b.joint('thigh_' + s), d = u.clone().normalize(), n = m.clone().addScaledVector(d, -m.dot(d)).normalize(), c = Math.cos(rad(bend)), k = Math.sin(rad(bend));
  const shin = d.clone().multiplyScalar(c).addScaledVector(n, k), front = d.clone().multiplyScalar(k).addScaledVector(n, -c), p = H.clone().addScaledVector(d, THIGH).addScaledVector(shin, SHIN);
  const t = front.clone().multiplyScalar(Math.cos(rad(point))).addScaledVector(shin, Math.sin(rad(point))), up = front.clone().multiplyScalar(Math.sin(rad(point))).addScaledVector(shin, -Math.cos(rad(point)));
  const d0 = V((s === 'r' ? -1 : 1) * Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), q = turnTo(d0, Y, t, up);
  const bent = toes ? new THREE.Quaternion().setFromAxisAngle(t.clone().cross(up).normalize(), rad(toes)).multiply(q) : q;
  return b.legTo(s, { p, q, pole: n.clone().negate(), toes: bent });
}

/** Повернуть голову так, чтобы лицо смотрело вдоль dir; tilt — наклон темени вбок (к левому плечу), °. */
export function gaze(b, dir, tilt = 0) {
  const want = dir.clone().normalize(), up = V(Math.sin(rad(tilt)), Math.cos(rad(tilt)), 0);
  const n = (x) => { b.neck = { flexion: x[0], rotation: x[1], side_bend: x[2] }; const m = b.world()[b.id('head')]; return [Z.clone().transformDirection(m), X.clone().transformDirection(m)]; };
  const right = up.clone().cross(want).normalize();
  const r = minimize([0, 0, 0], (x) => { const [f, a] = n(x); return [...f.clone().sub(want).multiplyScalar(57).toArray(), ...a.clone().sub(right).multiplyScalar(20).toArray(), x[0] * 0.05, x[2] * 0.15]; }, [[-20, 16], [-24, 24], [-11, 11]]);
  const [f] = n(r.x);
  return deg(f.angleTo(want));
}

/**
 * Поза целиком. hip — высота тазобедренных суставов, over — [x, z] центра тяжести; feet[s] — как у Body.step, kick[s] — как у swing;
 * arms[s] = { at: [x, y, z] запястья от сустава головы (abs — в мире, chest — от плеча), pole, twist, hand, dev, pro, up }: twist 90 — ладонь к себе (вверх), 0 — большой палец вверх, −90 — ладонь вниз.
 */
export function pose(b, { yaw = 0, pitch = 0, roll = 0, pelvis = {}, spine = {}, look = Z, tilt = 0, hip = 0.83, over, at, feet = {}, kick = {}, arms = {} }, log) {
  Object.assign(b, { yaw, pitch, roll, pelvis, spine });
  b.hipsAt(at ? V(...at) : V(over[0], hip, over[1]));
  const text = [];
  let info = [];
  const legs = () => { info = []; for (const s of SIDES) { const r = kick[s] ? swing(b, s, kick[s]) : feet[s] ? b.step(s, feet[s]) : null; if (r) info.push(`${s} колено ${r.knee.toFixed(0)}°${r.miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${r.miss.toFixed(0)} мм` : ''}`); } };
  const hands = () => {
    for (const s of SIDES) {
      const a = arms[s];
      if (!a) continue;
      Object.assign(b.arm[s], { protraction: a.pro ?? 4, elevation: a.up ?? 2, hand: a.hand ?? 0, deviation: a.dev ?? 0, fixed: undefined });
      if (a.angles) { b.setArm(s, a.angles); continue; }
      const from = a.abs ? V(0, 0, 0) : a.chest ? b.joint('upper_arm_' + s) : b.joint('head'), p = from.add(V(...a.at));
      // у прямой руки предплечье и так чуть согнуто, поэтому цель поправляется, пока запястье не встанет точно
      const q = p.clone();
      for (let i = 0; i < 6; i++) { b.aimAt(s, q, V(...a.pole), a.twist ?? 0); q.add(p).sub(b.joint('hand_' + s)); }
      Object.assign(b.arm[s], { hand: a.hand ?? 0, deviation: a.dev ?? 0 });
      info.push(`${s} локоть ${b.arm[s].elbow.toFixed(0)}° мимо ${(b.joint('hand_' + s).distanceTo(p) * 1000).toFixed(0)} мм`);
    }
  };
  let off = gaze(b, look, tilt);
  for (let i = 0; i < 6; i++) { legs(); hands(); off = gaze(b, look, tilt); hands(); if (!at) { const c = b.com(); b.shift.x += over[0] - c.x; b.shift.z += over[1] - c.z; } }
  legs(); hands();
  const all = b.surface(b.patch('all', /./)); let low = Infinity;
  for (let i = 1; i < all.length; i += 3) low = Math.min(low, all[i]);
  text.push(info.join(', '), `взгляд мимо на ${off.toFixed(0)}°`, `таз ${xyz(b.hips())}`, `центр тяжести ${xyz(b.com())}`, `голова ${xyz(b.joint('head'))}`, `низ ${cm(low)} см`);
  log?.(text.join('; '));
  return b;
}

/** Точки перчаток в мире: где они касаются мешка. */
export function gloveSkin(b, s) {
  const g = b.grip(s, b.world()), p = V(...g), q = new THREE.Quaternion(...g.slice(3)), out = [];
  for (let i = 0; i <= 24; i++) for (let j = 0; j < 40; j++) {
    const a = (i / 24) * Math.PI, c = (j / 40) * 2 * Math.PI, v = glovePoint(V(Math.sin(a) * Math.cos(c), Math.cos(a), Math.sin(a) * Math.sin(c))).applyQuaternion(q).add(p);
    out.push(s === 'r' ? v : flip(v));
  }
  return out;
}
export function skin(b, re) { const P = b.surface(b.fig.select(re)), out = []; for (let i = 0; i < P.length; i += 3) out.push(V(P[i], P[i + 1], P[i + 2])); return out; }

/** Где стоит мешок радиуса r, чтобы точки points вдавились в него на sink: ось движется вдоль dir от середины этих точек или от from. y — низ и верх мешка. */
export function bagFor(points, dir, { r, sink = 0.012, y = [0, 9], from }) {
  const P = points.filter((p) => p.y > y[0] && p.y < y[1]), c = from ?? P.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(P.length), d = V(dir.x, 0, dir.z).normalize();
  const near = (t) => Math.min(...P.map((p) => Math.hypot(p.x - c.x - d.x * t, p.z - c.z - d.z * t))) - r + sink;
  let hi = 1.2, lo = 0;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (near(m) > 0) hi = m; else lo = m; }
  // первое касание при подходе издалека
  for (let t = 1.2; t > 0; t -= 0.002) if (near(t) <= 0) { hi = t; break; }
  return [round(c.x + d.x * hi), round(c.z + d.z * hi)];
}
/** Насколько глубоко точки заходят в вертикальный цилиндр, мм. */
export const inBag = (points, [x, z], r, y) => Math.max(0, ...points.filter((p) => p.y > y[0] && p.y < y[1]).map((p) => (r - Math.hypot(p.x - x, p.z - z)) * 1000));

export const LONG = { r: 0.165, y: [0.22, 1.86], hook: 2.14 }, SHORT = { r: 0.175, y: [0.66, 1.8], hook: 2.08 };
export const bag = (at, size) => ({ kind: 'heavybag', at, ...size });
export const done = (b, log, { levels, gear = [], tracks = {}, grips = 'rl' }) => cycle(b, log, { rhythm: ONE, pose: () => ({ tracks }), levels, gear: () => gear, grips });

/** Ладонь на полу: at — сустав кисти [x, z], dir — куда пальцы, pole — куда локоть. */
export function onFloor(b, s, { at, dir, pole, spread = 4 }, log) {
  const H = openHand(b.fig, { spread }), side = (v) => (s === 'r' ? v : flip(v)), q = H.turn(Y, side(V(...dir)));
  b.fingers[s] = H.fingers;
  const p = V(at[0], H.lift - 0.003, at[1]);
  b.aimAt(s, p, V(...pole), -80);
  const r = planted(b, s, { p, q: s === 'r' ? q : flipQ(q), pole: V(...pole), wrist: -70 }, { iters: 150 });
  log?.(`ладонь на полу: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, локоть ${b.arm[s].elbow.toFixed(0)}°`);
  return b;
}

/** Ладонь обхватывает вертикальный валик: c — его ось [x, z], r — радиус, y — высота запястья, a — на сколько ° оно ушло за бок валика, tip — наклон пальцев вверх, curl — сгиб пальцев. */
export function around(b, s, { c, r, y, a = 20, tip = 0.2, curl = [16, 20, 14], pole, sink = 0.004 }, log) {
  const H = openHand(b.fig, { spread: -4, curl, thumb: LOOSE.thumb }), k = s === 'r' ? -1 : 1, side = (v) => (s === 'r' ? v : flip(v)), n = V(k * Math.cos(rad(a)), 0, Math.sin(rad(a))), t = V(-k * Math.sin(rad(a)), tip, Math.cos(rad(a)));
  b.fingers[s] = H.fingers;
  const q = H.turn(side(n), side(t)), p = V(c[0], y, c[1]).addScaledVector(n, r + H.lift - sink);
  b.aimAt(s, p, V(...pole), 0);
  const e = planted(b, s, { p, q: s === 'r' ? q : flipQ(q), pole: V(...pole), wrist: 20 }, { iters: 150 });
  log?.(`ладонь ${s} на валике: ошибка ${e.error.toFixed(1)}, довёрнута на ${e.tilt.toFixed(0)}°, кисть ${b.arm[s].hand.toFixed(0)} ${b.arm[s].deviation.toFixed(0)}, локоть ${b.arm[s].elbow.toFixed(0)}°`);
  return b;
}

/** Натянутый шнур радиуса r от a до b мимо тела: линия стягивается, но не заходит под кожу. via — через что она идёт вначале. */
export function taut(b, a, via, c, r, { n = 44, iters = 500 } = {}) {
  const { P, N } = b.fig.surface(b.world(), b.patch('all', /./)), ends = [a, ...via, c];
  const curve = new THREE.CatmullRomCurve3(ends, false, 'centripetal'), p = curve.getSpacedPoints(n);
  for (let k = 0; k < iters; k++) {
    for (let i = 1; i < n; i++) p[i].lerp(p[i - 1].clone().add(p[i + 1]).multiplyScalar(0.5), 0.9);
    if (k % 2 && k < iters - 1) continue;
    for (let i = 1; i < n; i++) {
      let m = Infinity, j = -1;
      for (let v = 0; v < P.length; v += 3) { const d = (P[v] - p[i].x) ** 2 + (P[v + 1] - p[i].y) ** 2 + (P[v + 2] - p[i].z) ** 2; if (d < m) { m = d; j = v; } }
      if (m > 0.0225) continue;
      const g = (p[i].x - P[j]) * N[j] + (p[i].y - P[j + 1]) * N[j + 1] + (p[i].z - P[j + 2]) * N[j + 2];
      if (g < r) p[i].add(V(N[j], N[j + 1], N[j + 2]).multiplyScalar(r - g));
    }
  }
  return p.map((v) => v.toArray().map((x) => round(x)));
}
/** Точка из осей рукояти (для правой руки) — в мире. */
export function fromGrip(b, s, p) { const g = b.grip(s, b.world()), v = V(...p).applyQuaternion(new THREE.Quaternion(...g.slice(3))).add(V(...g)); return s === 'r' ? v : flip(v); }
export { flip, flipQ, cm, xyz };
