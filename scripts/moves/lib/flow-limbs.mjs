// Конечности для связок (flow-keys.mjs) — точно, без подбора: рука из двух костей и стопа, которая перекатывается по полу без скольжения.
// Точки — в мире, метры; углы — в градусах. Всё задаётся для своей стороны: у левой x > 0.
import * as THREE from 'three';
import { V, deg, rad } from './kit.mjs';
import { X, Y, flip, flipQ, spin } from './body.mjs';
import { minimize } from './solve.mjs';

const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Две кости: a — от верхнего сустава до среднего, c — от среднего до нижнего при сгибе 0, e — ось сгиба. span(сгиб) — расстояние между концами, bend(расстояние) — обратно. */
function chain(a, e, c) {
  const K = a.lengthSq() + c.lengthSq() + 2 * a.dot(e) * c.dot(e), M = a.dot(c) - a.dot(e) * c.dot(e), N = a.dot(e.clone().cross(c)), R = 2 * Math.hypot(M, N), f0 = Math.atan2(N, M);
  return { a, e, c, span: (f) => Math.sqrt(K + R * Math.cos(rad(f) - f0)), bend: (d) => deg(f0 + Math.acos(clamp((d * d - K) / R, -1, 1))), end: (f) => c.clone().applyAxisAngle(e, rad(f)).add(a) };
}
/** Кости руки (плечо — запястье) и ноги (таз — голеностоп) этой стороны. */
export function bones(fig, what, s) {
  const J = (n) => fig.rig.joints[fig.rig.index.get(`${n}_${s}`)], axis = (n) => J(n).dof.find(([k]) => k === 'flexion')[1];
  return ((fig._bones ??= {})[what + s] ??= what === 'arm' ? chain(J('forearm').offset, axis('forearm'), J('radius').offset.clone().add(J('hand').offset)) : chain(J('shin').offset, axis('shin'), J('foot').offset));
}

/** Где плечевой сустав, если грудная клетка стоит как chest, а плечо повёрнуто в ней как quat: лопатка идёт за плечом (то же правило — в scripts/body/lib/rig.mjs). */
function shoulder(b, s, chest, quat) {
  const { rig } = b, { from, share, limit } = rig.rhythm, own = rig.arms[s === 'r' ? 0 : 1], sc = rig.joints[own.scapula], a = b.arm[s];
  const dir = own.bone.clone().applyQuaternion(quat), lift = (d) => clamp((d - from) * share, 0, limit);
  const upward = lift(deg(Math.acos(clamp(own.bone.dot(dir), -1, 1)))) - 2 * lift(deg(Math.asin(clamp(-dir.z, 0, 1))));
  return rig.joints[own.arm].offset.clone().applyQuaternion(rig.compose(own.scapula, { protraction: a.protraction, elevation: a.elevation, upward })).add(sc.offset).applyMatrix4(chest);
}

/**
 * Рука: запястье — точно в точке p, кисть повёрнута как q, локоть смотрит в сторону pole. p и pole могут быть функциями от места плечевого сустава:
 * лопатка идёт за плечом сама, поэтому сустав чуть сдвигается, и рука считается в несколько проходов.
 * Возвращает сгиб локтя, поворот предплечья и сколько не хватило длины, мм. straight — сильнее локоть не разгибается.
 */
export function armTo(b, s, { p, q, pole }, { straight = 0, tol = 1e-8, chest = null } = {}) {
  const { fig, rig } = b, arm = rig.joints[b.id('upper_arm_' + s)], B = bones(fig, 'arm', s), twist = rig.joints[b.id('radius_' + s)].dof[0][1], get = (v, S) => (typeof v === 'function' ? v(S) : v);
  chest ??= b.world()[rig.joints[arm.parent].parent];
  const back = turnOf(chest).invert();
  let { quat } = b.rebase(s), was = null, bend = 0, miss = 0, Q;
  for (let i = 0; i < 40; i++) {
    const S = shoulder(b, s, chest, quat);
    if (was && S.distanceTo(was) < tol) break;
    was = S;
    const w = get(p, S).clone().sub(S), d = w.length(), dir = w.divideScalar(d);
    miss = d - B.span(straight);
    bend = miss > 0 ? straight : Math.min(150, B.bend(d));
    Q = new THREE.Quaternion().setFromUnitVectors(B.end(bend).normalize(), dir);
    const e = B.e.clone().applyQuaternion(Q), want = get(pole, S).clone().cross(dir).normalize();
    e.addScaledVector(dir, -e.dot(dir)).normalize();
    Q.premultiply(new THREE.Quaternion().setFromAxisAngle(dir, Math.atan2(e.clone().cross(want).dot(dir), e.dot(want))));
    quat = back.clone().multiply(Q);
  }
  // поворот кисти: вокруг предплечья — самим предплечьем, остальное — запястьем
  const rel = Q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(B.e, rad(bend))).invert().multiply(q), along = V(rel.x, rel.y, rel.z).dot(twist);
  let supination = 2 * deg(Math.atan2(along, rel.w));
  while (supination > 90) supination -= 360; // у человека от −175 до 10
  while (supination < -270) supination += 360;
  b.arm[s] = { ...b.arm[s], quat, flexion: 0, abduction: 0, rotation: 0, elbow: bend, supination, hand: 0, deviation: 0, fixed: new THREE.Quaternion().setFromAxisAngle(twist, rad(supination)).invert().multiply(rel).normalize() };
  return { bend, supination, S: was, miss: Math.max(0, miss) * 1000 };
}
/** Углы запястья из готового поворота (для проверки, не заломлено ли): сгиб (минус — к тылу кисти) и отклонение к мизинцу. */
export function wristOf(b, s) {
  const J = b.id('hand_' + s), q = b.arm[s].fixed;
  if (!q) return [b.arm[s].hand, b.arm[s].deviation];
  return minimize([-40, 0], ([f, d]) => { const o = b.rig.compose(J, { flexion: f, deviation: d }).invert().multiply(q), k = o.w < 0 ? -114 : 114; return [o.x * k, o.y * k, o.z * k]; }, [[-140, 120], [-60, 60]], { h: 0.1 }).x;
}

/**
 * Нога: голеностоп — в точке p, стопа повёрнута как q, пальцы — как toes. hip — матрица таза. axis — поперечная ось колена (у ног, смотрящих вперёд, — X):
 * колено гнётся вокруг неё, куда бы ни шла нога — вниз, назад или далеко вперёд, поэтому оно не перескакивает, как бывает с направлением pole у Body.legTo.
 */
export function legBy(b, s, { p, q, axis, toes }, hip) {
  const { rig } = b, J = (n) => rig.joints[b.id(`${n}_${s}`)], B = bones(b.fig, 'leg', s), H = J('thigh').offset.clone().applyMatrix4(hip), w = p.clone().sub(H), d = w.length(), dir = w.divideScalar(d), miss = d - B.span(0);
  const knee = miss > 0 ? 0 : Math.min(158, B.bend(d)), Q = new THREE.Quaternion().setFromUnitVectors(B.end(knee).normalize(), dir), e = B.e.clone().applyQuaternion(Q), want = axis.clone().addScaledVector(dir, -axis.dot(dir)).normalize();
  e.addScaledVector(dir, -e.dot(dir)).normalize();
  Q.premultiply(new THREE.Quaternion().setFromAxisAngle(dir, Math.atan2(e.clone().cross(want).dot(dir), e.dot(want))));
  const shin = Q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(B.e, rad(knee)));
  b.leg[s] = { thigh: { quat: turnOf(hip).invert().multiply(Q) }, shin: { flexion: knee }, foot: { quat: shin.invert().multiply(q) }, toes: { quat: q.clone().invert().multiply(toes) } };
  return { knee, miss: Math.max(0, miss) * 1000 };
}

// ---------- стопа ----------
/** Где кончается опора на подушечку и начинается перекат через пальцы, и где тыл стопы лёг на пол: наклон подошвы, °; toes — наклон пальцев в конце. */
export const ROLL = { from: 80, to: 149, toes: 159 };

/**
 * Стопа на полу. Наклон подошвы phi: 0 — стоит целиком, до 80 — пятка поднята, опора на подушечку и пальцы, дальше перекат через пальцы, 149 — лежит на тыле, носок назад.
 * Перекат честный: точка касания не скользит. place(s, { x, z, yaw, phi, … }) → { p, q, toes } для Body.legTo:
 * x, z, yaw — место стопы, как у Body.step (голеностоп стопы, стоящей целиком: x — наружу, yaw — носок наружу); floor — высота опоры;
 * clear — насколько стопа над полом (перенос); loose — 0…1, насколько пальцы расслаблены, а не прижаты к полу.
 */
export function footing(fig, { sink = 0.0015 } = {}) {
  if (fig._footing) return fig._footing;
  const w = fig.pose({}).world, A = fig.joint(w, 'foot_r'), T = fig.joint(w, 'toes_r'), part = fig.select(/^(foot|toes)_r/), it = fig.rig.index.get('toes_r');
  const flat = spin(Y, deg(Math.atan2(-(T.x - A.x), T.z - A.z))), ankle = A.clone().sub(T).applyQuaternion(flat), n = part.ids.length, P = new Float32Array(n * 3), W = new Float32Array(n);
  // точки стопы: шарнир пальцев в нуле, носок к +z
  part.ids.forEach((v, i) => {
    V(...fig.rest.P.subarray(v * 3, v * 3 + 3)).sub(T).applyQuaternion(flat).toArray(P, i * 3);
    for (let k = 0; k < 4; k++) if (fig.J[v * 4 + k] === it) W[i] += fig.W[v * 4 + k];
  });
  /** Самая низкая точка стопы относительно шарнира пальцев: [высота, z]. */
  const low = (phi, tau) => {
    const cf = Math.cos(rad(phi)), sf = Math.sin(rad(phi)), ct = Math.cos(rad(tau)), st = Math.sin(rad(tau));
    let m = Infinity, z = 0;
    for (let i = 0; i < n; i++) {
      const y0 = P[i * 3 + 1], z0 = P[i * 3 + 2], t = W[i], y = (1 - t) * (y0 * cf - z0 * sf) + t * (y0 * ct - z0 * st);
      if (y < m) { m = y; z = (1 - t) * (y0 * sf + z0 * cf) + t * (y0 * st + z0 * ct); }
    }
    return [m, z];
  };
  /** Наклон пальцев, пока стопа касается пола. */
  const toesAt = (phi) => { const x = clamp((phi - ROLL.from) / (ROLL.to - ROLL.from), 0, 1); return ROLL.toes * x * x * (3 - 2 * x); };
  // насколько шарнир пальцев уходит вперёд при перекате: у точки касания нет скорости вдоль пола
  const STEP = 0.25, rolled = [0];
  for (let phi = ROLL.from; phi < 160; phi += STEP) {
    const [, z0] = low(phi, toesAt(phi)), zc = (p) => { const c = Math.cos(rad(p)), s = Math.sin(rad(p)); return [c, s]; };
    // та же точка тела до и после шага
    let best = Infinity, id = 0;
    const [c, s] = zc(phi), tau = toesAt(phi), ct = Math.cos(rad(tau)), st = Math.sin(rad(tau));
    for (let i = 0; i < n; i++) { const y = (1 - W[i]) * (P[i * 3 + 1] * c - P[i * 3 + 2] * s) + W[i] * (P[i * 3 + 1] * ct - P[i * 3 + 2] * st); if (y < best) { best = y; id = i; } }
    const [c2, s2] = zc(phi + STEP), t2 = toesAt(phi + STEP), z1 = (1 - W[id]) * (P[id * 3 + 1] * s2 + P[id * 3 + 2] * c2) + W[id] * (P[id * 3 + 1] * Math.sin(rad(t2)) + P[id * 3 + 2] * Math.cos(rad(t2)));
    rolled.push(rolled.at(-1) + z0 - z1);
  }
  const forward = (phi) => { const x = Math.max(0, (phi - ROLL.from) / STEP), i = Math.min(rolled.length - 2, Math.floor(x)); return rolled[i] + (rolled[i + 1] - rolled[i]) * Math.min(1, x - i); };
  const place = (s, { x, z, yaw = 0, phi = 0, floor = 0, clear = 0, loose = 0 }) => {
    const tau = toesAt(phi) * (1 - loose) + Math.max(0, phi - 12) * loose, turn = spin(Y, -yaw), foot = spin(X, phi);
    const ball = V(0, floor - sink + clear - low(phi, tau)[0], forward(phi) - ankle.z).applyQuaternion(turn).add(V(-x, 0, z));
    const p = ankle.clone().applyQuaternion(foot).applyQuaternion(turn).add(ball), q = turn.clone().multiply(foot).multiply(flat), toes = turn.clone().multiply(spin(X, tau)).multiply(flat);
    return s === 'r' ? { p, q, toes, ball } : { p: flip(p), q: flipQ(q), toes: flipQ(toes), ball: flip(ball) };
  };
  return (fig._footing = { place, toesAt, forward, low, ankle });
}
