// Растяжка: скручивание на стуле с руками за головой, перекаты в глубоком приседе, связка с выпадом.
import * as THREE from 'three';
import { V, lerp, rad, s5 } from './kit.mjs';
import { Body, SIDES, Y, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { sit } from './base.mjs';
import { openHand } from './hands.mjs';
import { armTo, footing } from './flow-limbs.mjs';
import { wristOf } from './neck-hands.mjs';
import { skull } from './neck-skull.mjs';
import { lock, onHead } from './neck3.mjs';
import { lowest } from './stretch-pose.mjs';
import { skinText, table } from '../stretch2.mjs';

const mix = (a, u) => (Array.isArray(a[0]) ? a[0].map((v, i) => lerp(v, a[1][i], u)) : lerp(a[0], a[1], u));
const one = V(1, 1, 1), turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);

/**
 * Ритм из шагов [{ id, dur, …значения }]: каждое значение плавно идёт от прошлого шага к этому. Возвращает { rhythm, at(t) } — значения в этот момент.
 * Цикл начинается с первого шага и замыкается сам.
 */
export function course(steps) {
  let from = 0;
  const r4 = (v) => Math.round(v * 1e4) / 1e4, spans = steps.map((s) => ({ ...s, from: r4(from), to: r4(from += s.dur) })), total = r4(from), keys = Object.keys(steps[0]).filter((k) => !['id', 'dur'].includes(k));
  const at = (t) => {
    const x = ((t % total) + total) % total, i = Math.max(0, spans.findIndex((s) => x < s.to)), a = spans.at(i - 1), b = spans[i], k = s5((x - b.from) / (b.to - b.from));
    return Object.fromEntries(keys.map((n) => [n, lerp(a[n], b[n], k)]));
  };
  return { at, rhythm: { total, u: () => 1, phases: spans.map(({ id, from, to }) => ({ id, from, to })) } };
}

/**
 * Сидя на стуле, пальцы в замке на затылке. turn — поворот вправо 0…1, lean — наклон с поворотом 0…1: левый локоть идёт вниз, внутрь от правого колена.
 */
export function chairTwist(fig, { chair, feet, twist, bend, elbows }, log) {
  const S = skull(fig), b = new Body(fig), H = lock(fig, S, { y: 0.055 }, log), top = b.id('spine_05');
  const shape = (turn, lean) => {
    const t = lerp(twist.spine * turn, bend.twist, lean);
    b.pitch = lerp(0, bend.pitch, lean); b.pelvis = {};
    b.spine = { flexion: bend.spine.map((v, i) => lerp([0, 0, -1, -1, -1][i], v, lean)), rotation: [0.7, 0.9, 1.1, 1.2, 1.1].map((k) => -t * k), side_bend: bend.side.map((v) => v * lean) };
    b.neck = { flexion: lerp(3, bend.neck, lean), rotation: -twist.neck * turn * (1 - lean) };
  };
  const seat = table(6, (k) => { shape(0, k); const f = b.spine; sit(b, { top: chair.top, lean: b.pitch, spine: f.flexion, neck: 0, feet, seat: [chair.from, chair.to] }); return [b.hips().y]; });
  const pole = { r: V(-1, 0, 0), l: V(-1, 0, 0) };
  const hand = (s) => onHead(b, S, s, { held: H[s], pole: pole[s], wrist: -10, girdle: { elevation: 5, protraction: 0 } }, log), arms = [hand('r'), hand('l')];
  const pose = (turn, lean, start) => {
    shape(turn, lean);
    b.hipsAt(V(0, seat(lean)[0], 0));
    const legs = b.steps(feet), q = turnOf(b.world()[top]);
    pole.r.copy(elbows.r[0]).lerp(elbows.r[1], lean).normalize().applyQuaternion(q);
    pole.l.copy(flip(elbows.l[0])).lerp(flip(elbows.l[1]), lean).normalize().applyQuaternion(q); pole.l.x *= -1; // onHead сам отражает
    for (const a of arms) if (start) a.start(1); else a.put(1);
    return legs;
  };
  pose(1, 0, true);
  for (const a of arms) Object.assign(a.state, { worst: 0, miss: 0 });
  const show = () => { for (const [t, l] of [[1, 0], [0.3, 0], [0.5, 0.5], [0, 1]]) { for (let i = 0; i < 6; i++) pose(t, l); log(`поворот ${t}, наклон ${l}: таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_r'))} / ${xyz(b.joint('upper_arm_l'))}, локти ${xyz(b.joint('forearm_r'))} / ${xyz(b.joint('forearm_l'))}, колено пр ${xyz(b.joint('shin_r'))}; ${arms.map((a) => `${a.s}: доворот ${a.state.worst.toFixed(0)}, ошибка ${a.state.miss.toFixed(1)}, запястье ${wristOf(b, a.s).map((v) => v.toFixed(0)).join('/')}`).join(' | ')}; ${skinText(b, ['плечо l/бедро r', 'предплечье l/бедро r', 'предплечье l/голень r', 'предплечье r/бедро r', 'плечо l/бедро l', 'корпус/бедро r', 'корпус/бедро l', 'голова/бедро r', 'предплечье l/голова', 'кисть l/корпус'])}`); } };
  return { b, S, pose, show };
}

/** Ладони вместе у груди: считается от грудной клетки. out — локти в стороны. */
export function prayer(b, { at = V(-0.0325, 1.15, 0.285), fingers = V(0, 1, 0.25), pole = V(-1, -0.35, 0) } = {}) {
  const { fig } = b, H = openHand(fig, { spread: -1 }), top = fig.rig.joints[fig.rig.joints[b.id('upper_arm_r')].parent].parent, rest = fig.pose({}).world[top].clone().invert();
  for (const s of SIDES) b.fingers[s] = H.fingers;
  return () => {
    const m = b.world()[top].clone().multiply(rest), q = turnOf(m), own = H.turn(V(-1, 0, 0), fingers);
    return SIDES.map((s) => { const f = s === 'r' ? (v) => v.clone() : flip; return armTo(b, s, { p: f(at).applyMatrix4(m), q: q.clone().multiply(s === 'r' ? own : flipQ(own)), pole: f(pole).applyQuaternion(q) }); });
  };
}

/** Стопа, которая перекатывается на пятку: k = 0 — стоит целиком, 1 — носок поднят на up ° и повёрнут наружу до yaw[1]. Пятка с места не сходит. */
export function heelRoll(b, { x, z, yaw, up, floor = 0 }) {
  const { fig } = b, w = fig.pose({}).world, A = fig.joint(w, 'foot_r'), T = fig.joint(w, 'toes_r'), own = Math.atan2(-(T.x - A.x), T.z - A.z) * 180 / Math.PI;
  const turn = (k) => { const y = mix(yaw, k), dir = V(-Math.sin(rad(y)), 0, Math.cos(rad(y))); return new THREE.Quaternion().setFromAxisAngle(Y.clone().cross(dir).normalize(), rad(-up * k)).multiply(spin(Y, own - y)); };
  const part = fig.select(/^(foot|toes)_r/), heel = V(0, 0, 0), dir0 = V(T.x - A.x, 0, T.z - A.z).normalize(), v = V(0, 0, 0);
  // круглая часть пятки: её середина над полом остаётся на месте, пока стопа катится
  let back = Infinity, low = Infinity;
  for (const i of part.ids) { v.fromArray(fig.rest.P, i * 3).sub(A); back = Math.min(back, v.x * dir0.x + v.z * dir0.z); low = Math.min(low, v.y); }
  heel.copy(dir0).multiplyScalar(back + 0.028).setY(low + 0.028);
  const q0 = turn(0), place = V(-x, floor - 0.002 - low, z).add(heel.clone().applyQuaternion(q0));
  return (s, k) => {
    const q = turn(k), p = place.clone().sub(heel.clone().applyQuaternion(q));
    p.y = floor - 0.002 - lowest(fig, q);
    return s === 'r' ? { p, q } : { p: flip(p), q: flipQ(q) };
  };
}

/** Глубокий присед с широкими стопами: side = 1 — вес на правой ноге, левая выпрямлена и стоит на пятке; −1 — наоборот, 0 — посередине. */
export function rocking(fig, { wide, yaw, up, hip, straight, lean, out }, log) {
  const b = new Body(fig), foot = heelRoll(b, { x: wide, z: 0, yaw, up }), hands = prayer(b), over = b.arch({ z: 0, yaw: yaw[0] }) - 0.01;
  const put = (side, z) => {
    const m = Math.abs(side), e = m * m * (3 - 2 * m), s = side > 0 ? 'r' : 'l', o = s === 'r' ? 'l' : 'r', k = side > 0 ? 1 : -1;
    b.pitch = mix(lean, e); b.roll = 0; b.yaw = 0;
    b.spine = { flexion: [3, 3, 2, 0, -1], side_bend: [0.8, 0.8, 0.6, 0.4, 0.4].map((v) => v * 0), rotation: 0 }; b.neck = { flexion: -4 };
    b.hipsAt(V(-side * out, mix(hip, e), z));
    const A = foot(s, 0), B = foot(o, e), yawP = (n, a) => (n === 'r' ? -1 : 1) * Math.sin(rad(a));
    const legs = { [s]: b.legTo(s, { ...A, pole: V(yawP(s, lerp(yaw[0] + 12, yaw[0] + 4, e)), 0, 1) }), [o]: b.legTo(o, { ...B, pole: V(yawP(o, lerp(yaw[0] + 12, 52, e)), 0.5 * e, 1).normalize() }) };
    return { legs, arms: hands(), s, o, k };
  };
  const balance = table(8, (h) => { const side = h * 2 - 1; let z = -0.15; for (let i = 0; i < 8; i++) { put(side, z); z += over - b.com().z; } return [z]; });
  const pose = (side) => put(side, balance((side + 1) / 2)[0]);
  const show = () => { for (const v of [1, 0.5, 0]) { const { legs, arms } = pose(v), c = b.com(); log(`вбок ${v}: таз ${xyz(b.hips())}, колени ${SIDES.map((s) => `${s} ${legs[s].knee.toFixed(0)}° не достаёт ${legs[s].miss.toFixed(0)}, ${xyz(b.joint('shin_' + s))}`).join(' | ')}, центр тяжести ${cm(c.x)} ${cm(c.z)} (над стопой ${cm(over)}), стопы ${SIDES.map((s) => xyz(b.joint('foot_' + s))).join(' / ')}; руки ${arms.map((r, i) => `локоть ${r.bend.toFixed(0)}, запястье ${wristOf(b, SIDES[i]).map((a) => a.toFixed(0)).join('/')}`).join(' | ')}; ${skinText(b, ['кисть r/кисть l', 'кисть r/корпус', 'бедро r/корпус', 'голень r/бедро r', 'плечо r/бедро r', 'предплечье r/бедро r', 'бедро l/корпус'])}`); } };
  return { b, pose, show };
}

/** Стопа из связки умеет ещё и поднимать носок, стоя на пятке: наклон подошвы меньше нуля. Пока работает f, у фигуры такая стопа. */
export function withHeel(fig, f) {
  const was = footing(fig), pivot = 0.045;
  fig._footing = { ...was, place(s, o) {
    if (!(o.phi < 0)) return was.place(s, o);
    const flat = was.place('r', { ...o, phi: 0 }), turn = spin(Y, -(o.yaw ?? 0)), axis = V(1, 0, 0).applyQuaternion(turn), r = new THREE.Quaternion().setFromAxisAngle(axis, rad(o.phi)), q = r.clone().multiply(flat.q);
    const heel = flat.p.clone().addScaledVector(V(0, 0, 1).applyQuaternion(turn), -pivot).setY((o.floor ?? 0) + 0.02), p = flat.p.clone().sub(heel).applyQuaternion(r).add(heel);
    p.y = (o.floor ?? 0) - 0.0015 + (o.clear ?? 0) - lowest(fig, q);
    const toes = q.clone(), ball = flat.ball.clone();
    return s === 'r' ? { p, q, toes, ball } : { p: flip(p), q: flipQ(q), toes: flipQ(toes), ball: flip(ball) };
  } };
  try { return f(); } finally { fig._footing = was; }
}
export { one };
