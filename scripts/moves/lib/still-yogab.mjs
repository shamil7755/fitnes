// Общее для неподвижных поз йоги сидя, лёжа и на коленях: сесть, лечь, поставить стопу и кисть, проверить касания.
// Голова сидящего — вверх, лицом к +z; лёжа на спине — головой к −z. Правая сторона — x < 0.
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { SIDES, X, Y, Z, at, cm, elbowTo, facing, flip, flipQ, other, sign, spin } from './body.mjs';
import { openHand, planted } from './hands.mjs';
import { minimize } from './solve.mjs';
import { ONE } from './still.mjs';
import { lay, touch } from './stretch-touch.mjs';
import { into } from './stretch2-skin.mjs';
import { F, footTurn } from './yoga-floor.mjs';

export const bisect = (f, a, c, n = 20) => { const fa = f(a); for (let i = 0; i < n; i++) { const m = (a + c) / 2; if (f(m) * fa <= 0) c = m; else a = m; } const m = (a + c) / 2; f(m); return m; };
export const text3 = (v) => v.toArray().map(cm).join(' ');

/** Спокойная кисть: пальцы чуть согнуты. k — насколько. */
export const calm = (k = 1) => {
  const c = { index: [11, 19, 8, -1], middle: [15, 22, 9, -2], ring: [18, 24, 10, -3], little: [20, 24, 10, -4] };
  return { ...Object.fromEntries(Object.entries(c).flatMap(([n, [a, m, d, s]]) => [[n + '_01', { flexion: a * k, spread: s }], [n + '_02', { flexion: m * k }], [n + '_03', { flexion: d * k }]])), thumb_01: { flexion: 6, abduction: 10, rotation: 6 }, thumb_02: { flexion: 8 }, thumb_03: { flexion: 12 } };
};

// ---------- части тела и касания ----------
const PART = {
  кисть: (s) => new RegExp(`^(hand|index|middle|ring|little|thumb)(_0\\d)?_${s}$`), предплечье: (s) => new RegExp(`^(forearm|radius)(_ease\\d)?_${s}$`), плечо: (s) => new RegExp(`^upper_arm(_ease\\d)?_${s}$`),
  бедро: (s) => new RegExp(`^thigh(_ease\\d)?_${s}$`), голень: (s) => new RegExp(`^shin(_ease\\d)?_${s}$`), стопа: (s) => new RegExp(`^(foot|toes)_${s}$`), корпус: () => /^(pelvis|spine|scapula|clavicle)/, голова: () => /^(head|neck)/,
};
export const part = (b, name) => { const [n, s = ''] = name.split(' '); return b.patch('часть ' + name, PART[n](s)); };
const ALL = ['корпус', 'голова', ...['кисть', 'предплечье', 'плечо', 'бедро', 'голень', 'стопа'].flatMap((n) => SIDES.map((s) => `${n} ${s}`))];
const JOINED = [['корпус', 'голова'], ['корпус', 'плечо'], ['корпус', 'бедро'], ['плечо', 'предплечье'], ['предплечье', 'кисть'], ['бедро', 'голень'], ['голень', 'стопа']];
/** Отчёт: что касается коврика и какие части тела заходят друг в друга глубже limit мм. */
export function report(b, log, limit = 5) {
  const w = b.world(), deep = [];
  log(`над ковриком, мм: ${ALL.map((n) => `${n} ${(b.gap(part(b, n), Y, F, w) * 1000).toFixed(0)}`).join(', ')}`);
  for (let i = 0; i < ALL.length; i++) for (let j = i + 1; j < ALL.length; j++) {
    const [n, s] = ALL[i].split(' '), [m, k] = ALL[j].split(' ');
    if (JOINED.some(([p, q]) => ((p === n && q === m) || (p === m && q === n)) && (!s || !k || s === k)) || (n === 'бедро' && m === 'бедро')) continue;
    const r = into(b, part(b, ALL[i]), part(b, ALL[j]), w);
    if (r.mm < -limit) deep.push(`${ALL[i]} / ${ALL[j]} ${r.mm.toFixed(0)} (${r.count}; ${r.where.map((v) => v.toFixed(2)).join(' ')})`);
  }
  log(`заходят друг в друга: ${deep.join('; ') || 'нет'}`);
  log(`суставы: ${['thigh_r', 'shin_r', 'foot_r', 'thigh_l', 'shin_l', 'foot_l', 'upper_arm_r', 'forearm_r', 'hand_r', 'upper_arm_l', 'forearm_l', 'hand_l', 'head'].map((n) => `${n} ${text3(b.joint(n, w))}`).join(', ')}`);
}
/** Коврик под всем телом; more — запас по краям. */
export function matUnder(b, { width = 0.66, more = 0.1, along = 'z', length } = {}) {
  const P = b.fig.surface(b.world()).P, k = along === 'z' ? 2 : 0;
  let lo = Infinity, hi = -Infinity;
  for (let i = k; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); }
  const long = round(length ?? Math.max(1.5, hi - lo + 2 * more), 1e3);
  return { kind: 'mat', width: along === 'z' ? width : long, length: along === 'z' ? long : width, thick: F, z: round(along === 'z' ? (lo + hi) / 2 : 0, 1e3) };
}
/** Готовая картинка: одна поза. */
export function done(b, log, { levels, gear, quiet, limit }) {
  if (!quiet) report(b, log, limit);
  const { q, world } = b.fig.pose(b.angles(), b.shift), f = { t: 0, q, world, shift: b.shift.clone() };
  return { frames: [f, f, f], tempo: ONE, extra: { levels, gear } };
}

// ---------- корпус ----------
/** Форма корпуса: углы таза, позвоночника (снизу вверх) и шеи; числа — на каждый сустав. */
export function trunk(b, { pitch = 0, yaw = 0, roll = 0, spine = {}, neck = {}, pelvis = {}, scap = {}, scapR, scapL }) {
  Object.assign(b, { pitch, yaw, roll, pelvis, spine, neck });
  Object.assign(b.arm.r, scapR ?? scap); Object.assign(b.arm.l, scapL ?? scap);
  return b;
}
const butt = (b) => b.patch('ягодицы на полу', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.68 && p[1] < 1.0 && p[2] < 0.08);
/** Сесть на коврик: таз в точке x, z; legs() ставит ноги. */
export function sit(b, legs, { x = 0, z = 0, y = 0.11, floor = F, sink = 0.006 } = {}) {
  for (let i = 0; i < 5; i++) { b.hipsAt(V(x, y, z)); legs(); y += floor - sink - b.gap(butt(b), Y, 0); }
  b.hipsAt(V(x, y, z));
  return legs();
}
/** Лечь на спину: таз, лопатки и затылок на коврике; спина — spine; тазобедренные суставы в z = 0. head — шея задана, а не лежит. */
export function lieDown(b, { spine = [1, 1, -1, -3, -4], head = null, floor = F, sink = { hips: 0.008, back: 0.006, head: 0.004 } } = {}) {
  const hips = b.patch('hips', /^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1.0), back = b.patch('back', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.08), nape = b.patch('nape', /^head/, (p, n) => n[2] < -0.1);
  b.spine = { ...b.spine, flexion: spine }; b.shift.set(0, 0, 0);
  bisect((p) => { b.pitch = p; return b.gap(hips, Y, 0) + sink.hips - b.gap(back, Y, 0) - sink.back; }, -112, -72);
  b.shift.y = floor - sink.back - b.gap(back, Y, 0);
  if (head === null) bisect((f) => { b.neck = { flexion: f }; return b.gap(nape, Y, floor) + sink.head; }, -15, 14); else b.neck = { flexion: head };
  b.shift.z -= b.hips().z; b.shift.x -= b.hips().x;
  return b;
}

// ---------- ноги ----------
/** Поворот стопы s: носок вдоль toe, up — от подошвы к голеностопу. */
export const footQ = (b, s, toe, up) => (s === 'r' ? footTurn(b.fig, toe, up) : flipQ(footTurn(b.fig, flip(toe), flip(up))));
/** Самая низкая точка стопы от её голеностопа при таком повороте. */
export function lowOf(b, s, q) {
  const w = b.fig.pose({}).world, a = b.fig.joint(w, 'foot_' + s), v = V(0, 0, 0);
  let m = Infinity;
  for (const i of part(b, 'стопа ' + s).ids) m = Math.min(m, v.fromArray(b.fig.rest.P, i * 3).sub(a).applyQuaternion(q).y);
  return m;
}
/** Стопа в точке p (y не задан — лежит на коврике), носок toe, up — от подошвы к голеностопу, колено — в сторону pole. */
export function foot(b, s, { p, toe, up, pole, sink = 0.003, toes = 0 }) {
  const q = footQ(b, s, toe, up), y = p.y || F - sink - lowOf(b, s, q), r = b.legTo(s, { p: V(p.x, y, p.z), q, pole });
  if (toes) b.leg[s].toes = { extension: toes };
  return r;
}
/** Нога, у которой стопа задана углами от голени: ankle — голеностоп. */
export function leg(b, s, { ankle, pole, flex = -20, inv = 0, toes = 0 }) {
  const r = b.legTo(s, { p: ankle, q: new THREE.Quaternion(), pole });
  b.leg[s].foot = { dorsiflexion: flex, inversion: inv }; b.leg[s].toes = { extension: toes };
  return r;
}
export const legSpan = (b, bend) => { const J = (n) => b.rig.joints[b.id(n + '_r')], k = J('shin'); return J('foot').offset.clone().applyAxisAngle(k.dof.find(([n]) => n === 'flexion')[1], rad(bend)).add(k.offset).length(); };
/** Прямая нога лежит на коврике: yaw — в сторону от середины, °; point — носок от себя, °; roll — носок наружу, °. */
export function longLeg(b, s, { yaw = 0, bend = 4, point = 6, roll = 8, sink = 0.004, raise = 0 }) {
  const side = (v) => (s === 'r' ? v : flip(v)), R = spin(Y, -yaw), w = b.fig.pose({}).world, a = b.fig.joint(w, 'foot_r'), t = b.fig.joint(w, 'toes_r');
  const q0 = R.clone().multiply(spin(Z, roll)).multiply(spin(X, -90 + point)).multiply(spin(Y, deg(Math.atan2(a.x - t.x, t.z - a.z)))), q = s === 'r' ? q0 : flipQ(q0);
  const y = F + raise - sink - lowOf(b, s, q), h = b.joint('thigh_' + s), l = Math.sqrt(legSpan(b, bend) ** 2 - (h.y - y) ** 2), d = side(V(0, 0, 1).applyQuaternion(R));
  return b.legTo(s, { p: V(h.x + d.x * l, y, h.z + d.z * l), q, pole: side(V(-Math.sin(rad(roll)), Math.cos(rad(roll)), 0).applyQuaternion(R)) });
}

// ---------- руки ----------
/** Поворот кисти s: n — от опоры к тыльной стороне, dir — куда пальцы. */
export const palmQ = (H, s, n, dir) => (s === 'r' ? H.turn(n, dir) : flipQ(H.turn(flip(n), flip(dir))));
/** Кисть s: запястье в p, поворот q, локоть — к pole. */
export function hand(b, s, { p, q, pole, twist = -60, ...more }) {
  b.aimAt(s, p, pole, twist);
  return planted(b, s, { p, q, pole, wrist: 0, lim: { hand: [-90, 80], elbow: [-8, 150] }, ...more });
}
/** Опустить или поднять кисть, чтобы она лежала на высоте floor. */
export function handOn(b, s, o, floor = F, sink = 0.002) {
  const p = o.p.clone();
  let r;
  for (let i = 0; i < 4; i++) { r = hand(b, s, { ...o, p }); p.y -= b.gap(part(b, 'кисть ' + s), Y, floor) + sink; }
  return r;
}
/** Опора на пальцы: основание ладони приподнято на a °, пальцы лежат. yaw — пальцы наружу, °; x, z — запястье. */
export function tent(b, s, { x, z, yaw = 0, a = 35, pole = V(0, 0, -1), ...more }) {
  const H = openHand(b.fig, { spread: 5, curl: [-a * 0.8, 0, 0] }), k = sign(s), d = V(k * Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), c = Math.cos(rad(a)), n = Math.sin(rad(a));
  b.fingers[s] = H.fingers;
  return handOn(b, s, { p: V(x, F + 0.1, z), q: palmQ(H, s, d.clone().multiplyScalar(n).addScaledVector(Y, c), d.clone().multiplyScalar(c).addScaledVector(Y, -n)), pole, ...more });
}
/** Рука свободно лежит на полу ладонью вверх: out — в сторону от тела, °. */
export function restArm(b, s, { out = 22, bend = 0, floor = F, k = calm(), up = V(0.1, 1, 0.2), away = V(0, 0, 1) }) {
  const side = sign(s), J = (n) => b.rig.joints[b.id(n + '_' + s)], span = () => J('radius').offset.clone().add(J('hand').offset).applyAxisAngle(J('forearm').dof[0][1], rad(bend)).add(J('forearm').offset).length();
  b.fingers[s] = k;
  let y = floor + 0.03, r;
  b.setArm(s, { flexion: -4, abduction: out, rotation: 25, elbow: 2, supination: -25 });
  for (let i = 0; i < 10; i++) {
    const S = b.joint('upper_arm_' + s), far = span(), l = Math.sqrt(far * far - (S.y - y) ** 2), d = away.clone().multiplyScalar(Math.cos(rad(out))).addScaledVector(X, side * Math.sin(rad(out))), W = V(S.x + d.x * l, y, S.z + d.z * l);
    r = b.reach(s, (h) => [at(h.wrist, W), h.palm.clone().sub(V(-side * up.x, up.y, up.z).normalize()).multiplyScalar(20).toArray(), elbowTo(h, V(-side * 0.4, -1, 0), 40)], { lim: { elbow: [-9, 60], supination: [-100, 10] } });
    y -= b.gap(part(b, 'кисть ' + s), Y, floor) + 0.003;
    bend = Math.max(-8, bend + Math.min(0, b.gap(part(b, 'предплечье ' + s), Y, floor) + 0.01) * 400); // локоть не проваливается сквозь коврик
  }
  return r;
}
/** Точка кожи участка host: от точки c наружу вдоль n. */
export function skinAt(b, host, c, n, wide = 0.02) {
  const P = b.surface(b.fig.select(host)), v = V(0, 0, 0), m = n.clone().normalize();
  let far = -Infinity;
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(c); const h = v.dot(m); if (h > far && h < 0.16 && v.addScaledVector(m, -h).length() < wide) far = h; }
  if (far === -Infinity) throw new Error('здесь нет кожи');
  return c.clone().addScaledVector(m, far);
}
/** Ладонь s лежит на своём теле: c — точка на кости под ладонью, n — наружу, dir — куда пальцы, hold — за каким суставом едет. */
export function palmOnSkin(b, s, { host, c, n, dir, hold, pole, ...more }, log) {
  const h = lay(b, s, { host, to: skinAt(b, host, c, n), n, dir, hold, pole, ...more }, log), r = touch(b, s, h, { pole });
  log?.(`   кисть ${s}: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text(s)}`);
  return h;
}
export { F, SIDES, THREE, V, X, Y, Z, at, cm, deg, elbowTo, facing, flip, flipQ, into, minimize, openHand, other, planted, rad, round, sign, spin };
