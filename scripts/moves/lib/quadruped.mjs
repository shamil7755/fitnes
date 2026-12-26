// Упор на ладонях и коленях, в котором одна нога (или рука) свободна: опорные ладони и колено стоят на месте, таз чуть смещается к опорной ноге.
// Голова — к +z, лицом вниз; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, rad } from './kit.mjs';
import { Body, SIDES, X, Y, flip, flipQ, other, sign, spin } from './body.mjs';
import { kneeling } from './base.mjs';
import { planted } from './hands.mjs';
import { lay } from '../../../src/body/gear/bands.ts';
import { skinOf } from './pilates2-mat.mjs';
import { minimize } from './solve.mjs';
import { F, SHIN, THIGH, armSpan, dress, elbowBack, kneel, openHand, palmDown, shape, shinDown } from './yoga-floor.mjs';

const DOWN = V(0, -1, 0);
/** Ровная спина на четвереньках, взгляд в пол чуть впереди ладоней. */
export const FLAT = { spine: [0, 0, 0, 0, 0], neck: [-3, -4, -4], protraction: 6, elevation: -2 };

/**
 * Человек на четвереньках: ладони под плечами, колени под тазом. Возвращает { b, palm, spot, stand, leg, rest }.
 * stand({ x, roll, sway, arms, knees, form, iters }) — поставить корпус, руки и опорные колени; leg(s, turn, knee, ankle) — свободная нога.
 */
export function onFours(fig, log, { base = 0.47, hand = 0.19, half = 0.1, bend = 6, lift = 0, yaw = 6 } = {}) {
  const b = new Body(fig), H = openHand(fig, { spread: 4 }, log);
  dress(b, H);
  const palm = palmDown(H, { x: hand, z: base / 2, yaw }), spot = shinDown(fig, { x: half, z: -base / 2 }), far = armSpan(fig, bend);
  palm.p.y += lift;
  const palms = { r: palm, l: { p: flip(palm.p), q: flipQ(palm.q) } }, K = { r: spot.K, l: flip(spot.K) };

  /** x — таз и плечи к левой стороне, м; roll и yaw — поворот корпуса, °; arms и knees — на что он опирается. */
  const stand = ({ x = 0, roll = 0, turn = 0, sway = 0, arms = SIDES, knees = SIDES, form = FLAT, iters } = {}) => {
    shape(b, form);
    b.roll = roll; b.yaw = turn;
    let error = 0, tilt = 0;
    for (let i = 0; i < 2; i++) {
      const s = minimize([b.pitch, b.shift.y * 100, b.shift.z * 100], ([p, y, z]) => {
        b.pitch = p; b.shift.y = y / 100; b.shift.z = z / 100;
        let w = b.world();
        b.shift.x += x - (b.joint('thigh_r', w).x + b.joint('thigh_l', w).x) / 2;
        w = b.world();
        const S = arms.map((k) => b.joint('upper_arm_' + k, w).distanceTo(palms[k].p)), T = knees.map((k) => b.joint('thigh_' + k, w).distanceTo(K[k]));
        const mean = (l) => l.reduce((a, v) => a + v, 0) / l.length;
        return [(mean(S) - far) * 1000, (mean(T) - THIGH) * 1000, (b.hips(w).z - spot.K.z + (b.joint('upper_arm_r', w).z + b.joint('upper_arm_l', w).z) / 2 - palm.p.z - sway) * 1000];
      }, [], { iters: 25, h: 1e-3 });
      b.pitch = s.x[0]; b.shift.y = s.x[1] / 100; b.shift.z = s.x[2] / 100;
      for (const k of arms) { const r = planted(b, k, { ...palms[k], pole: k === 'r' ? elbowBack(90) : flip(elbowBack(90)), lim: { elbow: [-6, 150] } }, { iters }); error = Math.max(error, r.error); tilt = Math.max(tilt, r.tilt); }
    }
    const off = knees.map((k) => kneel(b, k, spot).off);
    return { error, tilt, off: Math.max(...off) };
  };

  /**
   * Свободная нога по углам. turn — поворот бедра в мире (без поворота оно висит отвесно, колено гнётся назад), knee — сгиб колена,
   * ankle — угол подошвы к голени: 90 — стопа прямая, 30 — носок вытянут. Всё — для правой, левая отражается.
   */
  const leg = (s, { turn, knee, ankle, toes = ankle }) => {
    const side = (v) => (s === 'r' ? v : flip(v)), sideQ = (q) => (s === 'r' ? q : flipQ(q)), shin = turn.clone().multiply(spin(X, knee));
    const p = DOWN.clone().multiplyScalar(THIGH).applyQuaternion(turn).addScaledVector(DOWN.clone().applyQuaternion(shin), SHIN), at = turn.clone().multiply(spin(X, knee - 90));
    return b.legTo(s, { p: side(p).add(b.joint('thigh_' + s)), q: sideQ(at.clone().multiply(kneeling(fig, ankle))), toes: sideQ(at.clone().multiply(kneeling(fig, toes))), pole: side(V(0, 0, 1).applyQuaternion(turn)) });
  };
  /** Нога, которая стоит на коленях, теми же углами: отсюда она начинает движение. */
  const rest = (s) => {
    const side = (v) => (s === 'r' ? v : flip(v)), H0 = side(b.joint('thigh_' + s)), t = side(K[s].clone()).sub(H0), e = spot.A.clone().sub(spot.K);
    const knee = deg(t.angleTo(e)), n = X.clone(), d = t.clone().normalize(), up = d.clone().cross(e).normalize(); // up — ось колена
    // оси: бедро вниз, колено вокруг x
    const frame = (dir, axis) => new THREE.Matrix4().makeBasis(axis, dir, axis.clone().cross(dir));
    const q = new THREE.Quaternion().setFromRotationMatrix(frame(d, up.dot(n) < 0 ? up.negate() : up).multiply(frame(DOWN, X).invert()));
    return { turn: q, knee, ankle: 30, toes: 17 };
  };

  b.pitch = 90; b.hipsAt(V(0, 0.47, -base / 2));
  for (const s of SIDES) b.aimAt(s, palms[s].p, s === 'r' ? elbowBack(90) : flip(elbowBack(90)), -80);
  const first = stand({ iters: 200 });
  log(`на четвереньках: корпус ${b.pitch.toFixed(1)}°, плечи ${b.joint('upper_arm_r').toArray().map((v) => (v * 100).toFixed(1)).join(' ')}, таз ${b.hips().toArray().map((v) => (v * 100).toFixed(1)).join(' ')}, ошибка ${first.error.toFixed(1)}, кисть довёрнута ${first.tilt.toFixed(0)}°, колено мимо ${first.off.toFixed(1)} мм, ${b.text()}`);
  return { b, palm, palms, spot, stand, leg, rest, hand: H };
}

/** Поворот правой стопы, которая продолжает голень: h, k, a — таз, колено и голеностоп, ankle — угол подошвы к голени, как в leg. Колено должно быть согнуто. */
export function footOnShin(fig, h, k, a, ankle) {
  const e = a.clone().sub(k).normalize(), f = k.clone().sub(h).normalize(), back = e.clone().negate(), up = f.addScaledVector(e, -f.dot(e)).normalize().negate(); // оси: z — от носка голени к колену, y — от голени назад
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(back), up, back)).multiply(kneeling(fig, ankle));
}
/** Между двумя положениями свободной ноги. */
export const mixLeg = (a, c, k) => ({ turn: a.turn.clone().slerp(c.turn, k), ...Object.fromEntries(['knee', 'ankle', 'toes'].map((n) => [n, (a[n] ?? a.ankle) + ((c[n] ?? c.ankle) - (a[n] ?? a.ankle)) * k])) });
/** Поворот бедра: back — назад от отвеса, side — в сторону, out — колено наружу вокруг бедра, °. */
export const thigh = ({ back = 0, side = 0, out = 0 }) => spin(V(0, 0, 1), -side).multiply(spin(X, back)).multiply(spin(Y, -out));
/** Самая низкая точка ноги над ковриком, мм. */
export const above = (b, s, w) => b.gap(b.patch('нога ' + s, new RegExp(`^(shin|foot|toes)(_ease\\d)?_${s}$`)), Y, F, w) * 1000;
/** Где центр тяжести и внутри ли он опоры (ладони и одно колено), см от края. */
export function balance(b, { palms, spot }, knees, arms = SIDES) {
  const c = b.com(), pts = [...arms.map((s) => palms[s].p), ...knees.flatMap((s) => { const m = (v) => (s === 'r' ? v : flip(v)); return [m(spot.K), m(spot.A)]; })], mid = pts.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(pts.length);
  let best = Infinity;
  const hull = pts.sort((p, q) => Math.atan2(p.z - mid.z, p.x - mid.x) - Math.atan2(q.z - mid.z, q.x - mid.x));
  hull.forEach((p, i) => { const q = hull[(i + 1) % hull.length], n = V(-(q.z - p.z), 0, q.x - p.x).normalize(); best = Math.min(best, n.dot(c.clone().sub(p).setY(0))); });
  return best * 100;
}
/** Сколько от свободных участков ленты до кожи ног и рук, мм, в каждом третьем кадре (минус — лента внутри тела); far — дальше от опор ленты, м. */
export function clearance(b, { frames, extra }, band, s, far = 0.085) {
  const part = b.patch('рядом с лентой', /^(thigh|shin|foot|toes|forearm|radius|pelvis)/), out = [];
  for (let i = 0; i < frames.length; i += 3) {
    const at = Object.fromEntries(Object.entries(extra.tracks).map(([k, l]) => [k, l[i]])), skin = skinOf(b, part, frames[i].world, 0.03);
    const ends = band.over.map((o) => V(...(o.track ? at[o.track] : o.at).slice(0, 3)));
    let m = 99;
    for (const rib of lay(band, { at }).ribs) if (ends.every((e) => e.distanceTo(rib[2]) > far)) for (const p of [rib[0], rib[2], rib[4]]) m = Math.min(m, skin(p.x, p.y, p.z) * 1000);
    out.push(m.toFixed(0));
  }
  return out;
}
export { F, SIDES, X, Y, dress, other, elbowBack, flip, flipQ, openHand, palmDown, rad, shape, sign, spin };
