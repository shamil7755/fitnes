// Растяжка ног одной позой: выпад с коленом на полу, стойка на одной ноге, наклоны, кисти на поясе и на своей ноге.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, Z, at, cm, elbowTo, facing, flip, flipQ, sign, spin } from './body.mjs';
import { cycle } from './cycle.mjs';
import { ONE } from './still.mjs';
import { minimize } from './solve.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { lay, touch } from './stretch-touch.mjs';
import { F, MAT, kneel, palmDown, shinDown } from './yoga-floor.mjs';
import { onBall } from './calves-raise.mjs';

export const THIGH = 0.4223, SHIN = 0.3995;
/** Готовая поза → запись движения из одного кадра. */
export const done = (b, log, { levels, gear = [], grips = '', tracks = {}, at: held }) => {
  const c = b.com(), w = b.world();
  log(`центр тяжести ${c.toArray().map(cm).join(' ')}; ${['hand', 'forearm', 'shin', 'foot'].flatMap((n) => SIDES.map((s) => `${n}_${s} ${b.joint(`${n}_${s}`, w).toArray().map(cm).join(' ')}`)).join('; ')}`);
  return cycle(b, log, { rhythm: ONE, warm: false, grips, levels, pose: () => ({ tracks, at: held }), gear: (frames, tracks) => (typeof gear === 'function' ? gear(frames, tracks) : gear) });
};
/** Коврик под телом. */
export const mat = (b, more = {}) => {
  const { P } = b.fig.surface(b.world());
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < P.length; i += 3) if (P[i + 1] < 0.12) { lo = Math.min(lo, P[i + 2]); hi = Math.max(hi, P[i + 2]); }
  return { kind: 'mat', ...MAT, z: round((lo + hi) / 2, 1e3), ...more };
};

/** Поворот таза от прямой стойки. */
const turnOf = (b, name, w = b.world()) => { const q = (m) => new THREE.Quaternion().setFromRotationMatrix(m), i = b.id(name); return q(w[i]).multiply(q(b.fig.pose({}).world[i]).invert()); };
/** Руки на поясе: ладони на боках таза, пальцы вперёд и чуть вниз. */
export function waist(b, log) {
  for (const s of ['r']) {
    const side = (v) => (s === 'r' ? v : flip(v)), Q = turnOf(b, 'pelvis'), go = (x, y, z) => side(V(x, y, z)).applyQuaternion(Q), h = b.joint('thigh_' + s), pole = go(-1, 0, -0.35);
    b.setArm(s, { flexion: 0, abduction: 8, elbow: 12, supination: -80 });
    const held = lay(b, s, { host: /^(pelvis|spine|thigh)/, hold: 'pelvis', to: h.clone().add(go(-0.065, 0.165, 0.012)), n: go(-1, 0.2, 0), dir: go(0.2, -0.35, 1), thumb: [-10, 50, 5], flex: [12, 22], pole, wrist: -45 }, log);
    const r = touch(b, s, held, { pole, iters: 60, wrist: -45 });
    log(`пояс ${s}: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text(s)}`);
  }
  b.fingers.l = b.fingers.r;
  b.mirror('r', ['arm']);
}
/** Кисть s на своей ноге leg: k — место от таза до колена (или от колена до голеностопа, если bone = 'shin'), n — с какой стороны, dir — куда пальцы. */
export function onLeg(b, s, leg, { bone = 'thigh', k = 0.7, n, dir, pole, off = 0.06, wrist = -20, ...more }, log) {
  const end = bone === 'thigh' ? 'shin' : bone === 'shin' ? 'foot' : 'toes', a = b.joint(`${bone}_${leg}`), c = b.joint(`${end}_${leg}`), d = c.clone().sub(a).normalize(), m = n.clone().addScaledVector(d, -n.dot(d)).normalize();
  const to = a.lerp(c, k).addScaledVector(m, off);
  const held = lay(b, s, { host: new RegExp(`^(thigh|shin|foot|toes)(_ease\\d)?_${leg}`), hold: `${bone}_${leg}`, to, n: m, dir, pole, wrist, flex: [16, 22], thumb: [0, 24, 8], ...more }, log);
  const r = touch(b, s, held, { pole, iters: 60, wrist });
  log(`кисть ${s} на ноге: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text(s)}`);
  return held;
}
/** Ладонь s на полу: x — от середины, z, yaw — пальцы наружу. */
export function floorPalm(b, H, s, { x, z, yaw = 0, pole = null, floor = F, lim }, log) {
  const side = (v) => (s === 'r' ? v : flip(v)), g = palmDown(H, { x, z, yaw }), p = side(g.p), q = s === 'r' ? g.q : flipQ(g.q);
  p.y += floor - F;
  b.fingers[s] = H.fingers;
  // локоть чуть согнутой руки может смотреть по-разному: берётся сторона, при которой запястье гнётся прямо
  let best = null;
  for (const turn of pole ? [pole] : [V(-0.2, 0, -1), V(-0.7, 0, -0.7), V(-1, 0, -0.1), V(-0.7, 0, 0.7)]) for (const twist of [-130, -80]) {
    const e = side(turn);
    b.arm[s] = { ...b.arm[s], fixed: undefined };
    b.aimAt(s, p, e, twist);
    b.arm[s].hand = -80;
    let r;
    for (let i = 0; i < 2; i++) r = planted(b, s, { p, q, pole: e, wrist: -80, k: 60, lim: { elbow: [-6, 150], ...lim } }, { iters: 80 });
    const cost = r.tilt + r.error + Math.abs(b.arm[s].deviation) * 0.3 + Math.max(0, b.arm[s].supination + 70) * 0.5;
    if (!best || cost < best.cost) best = { cost, r, arm: b.arm[s] };
  }
  b.arm[s] = best.arm;
  const { r } = best;
  log?.(`ладонь ${s} на полу: ошибка ${r.error.toFixed(1)}, мимо ${(b.joint('hand_' + s).distanceTo(p) * 1000).toFixed(1)} мм, доворот ${r.tilt.toFixed(0)}°, ${b.text(s)}`);
  return r;
}

/** Корпус: наклон, таз, спина, шея. */
export function trunk(b, { pitch = 0, yaw = 0, roll = 0, pelvis = {}, spine = 0, turn = 0, side = 0, neck = 0, look = 0 }) {
  Object.assign(b, { pitch, yaw, roll, pelvis });
  b.spine = { flexion: spine, rotation: turn, side_bend: side };
  b.neck = { flexion: neck, rotation: look };
}
/** Правое колено на коврике (x, z), бедро от него наклонено вперёд на a °; левая стопа впереди (x, z, yaw). */
export function halfKneel(b, { knee = { x: 0.095, z: -0.2 }, a, foot, drop = 27 }, log) {
  const K = shinDown(b.fig, { ...knee, drop }), f = { x: 0.11, y: F, yaw: 4, ...foot };
  for (let i = 0; i < 4; i++) {
    const h = b.joint('thigh_r'), dx = h.x - K.K.x, L = Math.sqrt(THIGH ** 2 - dx * dx);
    b.shift.y += K.K.y + L * Math.cos(rad(a)) - h.y; b.shift.z += K.K.z + L * Math.sin(rad(a)) - h.z;
  }
  const r = kneel(b, 'r', K), l = b.step('l', f);
  log(`на колене: колено мимо ${r.off.toFixed(1)} мм, переднее согнуто на ${l.knee.toFixed(0)}°, не достаёт ${l.miss.toFixed(0)} мм`);
  return { K: K.K, l };
}
/** Длина от тазобедренного сустава до голеностопа при таком сгибе колена, м. */
export const legLong = (k) => Math.sqrt(THIGH ** 2 + SHIN ** 2 + 2 * THIGH * SHIN * Math.cos(rad(k)));
/** Стоять на ноге s: колено согнуто на knee, центр тяжести — над серединой стопы (+ over). Остальное тело уже поставлено; again() переставляет то, что с ним связано. */
export function oneLeg(b, s, { foot, knee, over = V(0, 0, 0), times = 10, again = () => {} }, log) {
  b.hipsAt(V(0, 0.75, 0)); b.step(s, foot);
  const A = b.joint('foot_' + s), goal = V(A.x * 0.94 + over.x, 0, b.arch(foot) + over.z);
  let r;
  for (let i = 0; i < times; i++) {
    const c = b.com();
    b.shift.x += goal.x - c.x; b.shift.z += goal.z - c.z;
    const h = b.joint('thigh_' + s);
    b.shift.y += A.y + Math.sqrt(legLong(knee) ** 2 - (h.x - A.x) ** 2 - (h.z - A.z) ** 2) - h.y;
    r = b.step(s, foot); again();
  }
  log?.(`на одной ноге: колено ${r.knee.toFixed(0)}°, не достаёт ${r.miss.toFixed(0)} мм, таз ${b.hips().toArray().map(cm).join(' ')}`);
  return r;
}
/** Задняя нога в выпаде: подушечка стоит так далеко, чтобы колено было согнуто на knee; пятка поднята на tilt °. */
export function rearLeg(b, s, { x, knee = 6, tilt = 58 }, log) {
  const h = b.joint('thigh_' + s), z = bisect((k) => { const { p } = onBall(b.fig, { x, z: k, y: F, yaw: 5 }, tilt); return (s === 'r' ? p : flip(p)).distanceTo(h) - legLong(knee); }, h.z - 1, h.z - 0.3), r = ballFoot(b, s, { x, z, y: F }, tilt);
  log(`задняя нога: колено ${r.knee.toFixed(0)}°, подушечка z ${z.toFixed(3)}`);
}
/** Стопа s на подушечке: пятка поднята на tilt °. */
export function ballFoot(b, s, { x, z, y = 0, yaw = 5, pole }, tilt) {
  const f = onBall(b.fig, { x, z, y, yaw }, tilt), side = (v) => (s === 'r' ? v : flip(v)), sq = (q) => (s === 'r' ? q : flipQ(q));
  return b.legTo(s, { p: side(f.p), q: sq(f.q), pole: pole ?? side(f.dir), toes: sq(f.toes) });
}

const bisect = (f, a, c, n = 24) => { let fa = f(a); for (let i = 0; i < n; i++) { const m = (a + c) / 2, fm = f(m); if (fa * fm <= 0) c = m; else { a = m; fa = fm; } } return (a + c) / 2; };
/** Лечь на спину: таз, лопатки и затылок на коврике; z — где плечи. */
export function lieDown(b, z = -0.36, sink = { hips: 0.004, back: 0.004, head: 0.003 }) {
  const hips = b.patch('hips', /^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1.0), back = b.patch('back', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.08), head = b.patch('head', /^head/, (p, n) => n[2] < -0.1);
  b.shift.set(0, 0, 0);
  b.pitch = bisect((p) => { b.pitch = p; return b.gap(hips, Y, 0) + sink.hips - b.gap(back, Y, 0) - sink.back; }, -110, -75);
  const y = F - sink.back - b.gap(back, Y, 0);
  b.neck = { flexion: bisect((f) => { b.neck.flexion = f; return b.gap(head, Y, 0) + y - F + sink.head; }, -15, 12) };
  b.shift.set(0, y, z - b.joint('spine_04').z);
}
/** Прямая нога лежит на коврике: пятка вниз, носок вверх. */
export function layLeg(b, s, { x, bend = 4, point = 20, roll = 12, sink = 0.003 }) {
  const side = (v) => (s === 'r' ? v : flip(v)), sideQ = (q) => (s === 'r' ? q : flipQ(q)), w = b.fig.pose({}).world, a = b.fig.joint(w, 'foot_r'), t = b.fig.joint(w, 'toes_r');
  const q = spin(Z, roll).multiply(spin(X, -90 + point)).multiply(spin(Y, deg(Math.atan2(a.x - t.x, t.z - a.z)))), v = V(0, 0, 0);
  let low = Infinity;
  for (const i of b.patch('foot_r', /^(foot|toes)_r/).ids) low = Math.min(low, v.fromArray(b.fig.rest.P, i * 3).sub(a).applyQuaternion(q).y);
  const y = F - sink - low, h = b.joint(`thigh_${s}`), z = h.z + Math.sqrt(legLong(bend) ** 2 - (h.y - y) ** 2 - (Math.abs(h.x) - x) ** 2);
  return b.legTo(s, { p: side(V(-x, y, z)), q: sideQ(q), pole: side(V(-Math.sin(rad(roll)), Math.cos(rad(roll)), 0)) });
}
/** Сесть на коврик: ягодицы на нём, ноги ставит legs(). */
export function sitDown(b, legs, z = 0) {
  const butt = b.patch('butt', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.68 && p[1] < 1.0 && p[2] < 0.08);
  let y = 0.11;
  for (let i = 0; i < 6; i++) { b.hipsAt(V(0, y, z)); legs(); y += F - 0.004 - b.gap(butt, Y, 0); }
  b.hipsAt(V(0, y, z));
  return legs();
}
export { Body, F, MAT, ONE, SIDES, THREE, V, X, Y, Z, at, cm, deg, dress, elbowTo, facing, flip, flipQ, lay, lerp, minimize, openHand, planted, rad, round, sign, spin, touch, bisect };
