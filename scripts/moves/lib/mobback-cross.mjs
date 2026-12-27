// «Скорпион» из упора лёжа: колено к груди, согнутая нога вверх, таз разворачивается, и стопа уходит за опорную ногу. Ладони и грудь остаются на месте.
// Голова — к +z, лицом вниз; правая сторона — x < 0. Считается правая нога; левая — отражение всего тела.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, Y, Z, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { reflect } from './calves3-skater.mjs';
import { side, sideQ } from './deadbug-prone.mjs';
import { armTo, legBy, wristOf } from './flow-limbs.mjs';
import { dress, openHand } from './hands.mjs';
import { mixAll } from './mobback-lean.mjs';
import { TALL, part, tallPlank, turnOf } from './plankwork.mjs';
import { minimize, root } from './solve.mjs';
import { into } from './stretch2-skin.mjs';
import { F, SHIN, THIGH, armSpan, elbowBack, footTurn, legSpan, palmDown } from './yoga-floor.mjs';

/** Стопа, если голень идёт вдоль shin, а ось колена — axis (для правой): point — насколько вытянут носок, °. */
export function footOf(fig, shin, axis, point) {
  const f = shin.clone().cross(axis).normalize(), c = Math.cos(rad(point)), k = Math.sin(rad(point));
  return footTurn(fig, f.clone().multiplyScalar(c).addScaledVector(shin, k), shin.clone().multiplyScalar(-c).addScaledVector(f, k));
}

/**
 * Правая нога в воздухе — по углам от таза: flex — бедро вперёд (назад — минус), out — в сторону, spin — бедро повёрнуто наружу вокруг себя (голень при согнутом колене уходит к другой ноге),
 * knee — сгиб колена, point — насколько вытянут носок, toes — пальцы поджаты (отогнуты — минус), °. Таз может быть повёрнут как угодно.
 */
export function swingLeg(b, { flex, out, spin: turn, knee, point, toes = 10 }) {
  const M = b.world()[b.rig.joints[b.id('thigh_r')].parent], Q = turnOf(M), [f, a, r, k] = [flex, out, turn, knee].map(rad), H = b.joint('thigh_r');
  const t = V(-Math.sin(a), -Math.cos(f) * Math.cos(a), Math.sin(f) * Math.cos(a)), back = V(0, -Math.sin(f), -Math.cos(f)), c = V(Math.cos(a), -Math.cos(f) * Math.sin(a), Math.sin(f) * Math.sin(a));
  const axis = c.clone().multiplyScalar(Math.cos(r)).addScaledVector(back, -Math.sin(r)), bend = back.multiplyScalar(Math.cos(r)).addScaledVector(c, Math.sin(r)), h = t.clone().multiplyScalar(Math.cos(k)).addScaledVector(bend, Math.sin(k));
  for (const v of [t, h, axis]) v.applyQuaternion(Q);
  const q = footOf(b.fig, h, axis, point);
  return legBy(b, 'r', { p: H.addScaledVector(t, THIGH).addScaledVector(h, SHIN), q, axis, toes: q.clone().multiply(spin(X, toes)) }, M);
}
/** Те же углы у ноги, которая уже поставлена (для правой). */
export function anglesOf(b) {
  const w = b.world(), Q = turnOf(w[b.rig.joints[b.id('thigh_r')].parent]).invert(), [H, K, A, T] = ['thigh_r', 'shin_r', 'foot_r', 'toes_r'].map((n) => b.joint(n, w));
  const t = K.clone().sub(H).normalize().applyQuaternion(Q), h = A.clone().sub(K).normalize().applyQuaternion(Q), g = T.clone().sub(A).normalize().applyQuaternion(Q);
  return { flex: deg(Math.atan2(t.z, -t.y)), out: deg(Math.asin(-t.x)), knee: deg(t.angleTo(h)), point: 90 - deg(h.angleTo(g)) };
}

/**
 * Опорная стопа переваливается с носка на наружный край. toe — стопа на носке (tiptoe), описание — для правой, она заваливается пяткой наружу.
 * at(lift, tip) → { p, q, toes } для legBy: lift — наклон подошвы, пока стопа на носке, tip — насколько она завалилась, °. Наружный край подушечки остаётся на месте, кожа лежит на полу.
 */
export function edging(fig, toe, { sink = 0.002, curl = 6 } = {}) {
  const w = fig.pose({}).world, A = fig.joint(w, 'foot_r'), T = fig.joint(w, 'toes_r').sub(A), sel = fig.select(/^(foot|toes)_r/), it = fig.rig.index.get('toes_r'), n = sel.ids.length;
  const P = sel.ids.map((v) => V(...fig.rest.P.subarray(v * 3, v * 3 + 3)).sub(A)), W = sel.ids.map((v) => { let s = 0; for (let k = 0; k < 4; k++) if (fig.J[v * 4 + k] === it) s += fig.W[v * 4 + k]; return s; });
  const v = V(0, 0, 0), u = V(0, 0, 0);
  /** Кожа стопы от голеностопа: самая низкая точка; reach — ещё и край с наружной стороны среди тех, что лежат на полу. */
  const low = (q, toes, edge) => {
    const T1 = T.clone().applyQuaternion(q);
    let m = Infinity, x = Infinity;
    const at = (i) => { v.copy(P[i]).applyQuaternion(q); if (W[i] > 0) v.lerp(u.copy(P[i]).sub(T).applyQuaternion(toes).add(T1), W[i]); return v; };
    for (let i = 0; i < n; i++) m = Math.min(m, at(i).y);
    if (edge) for (let i = 0; i < n; i++) if (at(i).y < m + 0.005) x = Math.min(x, v.x);
    return edge ? { y: m, x } : m;
  };
  const o = toe.on(60), E = V(o.p.x + low(o.q, o.toes, true).x, 0, toe.ball.z);
  return (lift, tip) => {
    const { p, q, toes } = toe.on(lift), R = spin(Z, tip), k = Math.min(1, Math.max(0, tip / 45)), s = k * k * (3 - 2 * k);
    q.premultiply(R);
    const fingers = R.clone().multiply(toes).slerp(q.clone().multiply(spin(X, curl)), s), at = p.sub(E).applyQuaternion(R).add(E);
    at.y = F - sink - low(q, fingers);
    return { p: at, q, toes: fingers };
  };
}

/** Как встречный поворот делится между позвонками (снизу вверх). */
const SHARE = [0.12, 0.18, 0.24, 0.25, 0.21];

/**
 * keys — положения { plank, knee, lift, cross }: корпус { turn — поворот таза (минус — правый бок вверх), tip — насколько завалилась опорная стопа, high — таз над полом, lead — плечи впереди ладоней, side — таз к опорной ноге,
 * spine, neck, blade — [протракция, подъём], shear — на сколько ° правая лопатка дальше от позвоночника, чем левая } и leg — углы свободной ноги (swingLeg). У plank таз и нога берутся из самой планки.
 * Возвращает { put(body, leg, down), report(name, …), mix(k) }: down — доля, с которой нога стоит на полу.
 */
export function scorpion(fig, log, { keys, x = 0.19, sole = 62, bend = 3, knee = 5 }) {
  const b = new Body(fig), H = openHand(fig, { spread: 5 }, log), palm = palmDown(H, { x, z: 0, yaw: 6 }), pole = elbowBack(90, 25), far = armSpan(fig, bend), LEG = legSpan(fig, knee);
  dress(b, H);
  const P = tallPlank(b, { palm, sole, knee }, log), spot = edging(fig, P.toe), seen = {};
  const flat = { turn: 0, tip: 0, high: P.hips.y, lead: P.up.z, side: 0, spine: TALL.spine, neck: TALL.neck, blade: [TALL.protraction, TALL.elevation], shear: 0 };
  const trunk = (o) => {
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: o.blade[0] + (s === 'r' ? 0.5 : -0.5) * o.shear, elevation: o.blade[1] });
    b.pelvis = { rotation: o.turn };
    const put = ([p, yaw, sx, y, z, back]) => { b.pitch = p; b.yaw = yaw; b.shift.set(sx / 100, y / 100, z / 100); b.spine = { flexion: o.spine, rotation: SHARE.map((k) => k * back) }; b.neck = { flexion: o.neck, rotation: (-0.85 * (o.turn + back)) / 3 }; };
    // таз повёрнут, грудь скручена обратно ровно настолько, чтобы обе руки остались прямыми
    const m = minimize([b.pitch, b.yaw, b.shift.x * 100, b.shift.y * 100, b.shift.z * 100, seen.back ?? -o.turn], (v) => {
      put(v);
      const w = b.world(), R = b.joint('upper_arm_r', w), L = b.joint('upper_arm_l', w), h = b.hips(w);
      return [(R.distanceTo(palm.p) - far) * 1000, (L.distanceTo(flip(palm.p)) - far) * 1000, ((R.z + L.z) / 2 - o.lead) * 1000, (h.y - o.high) * 1000, ((R.x + L.x) / 2 - o.side * 0.3) * 1000, (h.x - o.side) * 1000];
    }, [], { iters: 24, h: 1e-3 });
    put(m.x); seen.back = m.x[5]; seen.error = Math.sqrt(m.cost);
    for (const s of SIDES) seen[s] = armTo(b, s, { p: side(s, palm.p), q: sideQ(s, palm.q), pole: side(s, pole) }, { straight: -8 });
  };
  /** Нога стоит: наклон подошвы такой, чтобы колено осталось почти прямым. */
  const stand = (s, tip) => {
    const w = b.world(), J = b.joint('thigh_' + s, w), a = root((v) => (J.distanceTo(side(s, spot(v, tip).p)) - LEG) * 100, seen['a' + s] ?? sole, (seen['a' + s] ?? sole) + 1, 1e-6), o = spot(a, tip);
    seen['a' + s] = a;
    return legBy(b, s, { p: side(s, o.p), q: sideQ(s, o.q), toes: sideQ(s, o.toes), axis: side(s, X.clone().applyQuaternion(spin(Z, 0.9 * tip))).multiplyScalar(s === 'r' ? 1 : -1) }, w[b.rig.joints[b.id('thigh_' + s)].parent]);
  };
  let mirrored = false;
  const put = (o, leg, down, s = 'r') => {
    if (mirrored) { reflect(b); mirrored = false; }
    trunk(o);
    seen.support = stand('l', o.tip);
    if (down < 1) seen.free = swingLeg(b, leg);
    if (down > 0) {
      const free = b.leg.r;
      seen.free = stand('r', 0);
      if (down < 1) { // нога подходит к полу: суставы плавно переходят из одного положения в другое
        const on = b.leg.r, q = (l, n) => l[n].quat ?? new THREE.Quaternion();
        b.leg.r = { thigh: { quat: q(free, 'thigh').clone().slerp(q(on, 'thigh'), down) }, shin: { flexion: lerp(free.shin.flexion, on.shin.flexion, down) }, foot: { quat: q(free, 'foot').clone().slerp(q(on, 'foot'), down) }, toes: { quat: q(free, 'toes').clone().slerp(q(on, 'toes'), down) } };
      }
    }
    if (s === 'l') { reflect(b); mirrored = true; }
  };
  put(flat, {}, 1);
  const rest = { spin: 0, toes: -seen.ar, ...anglesOf(b) }, K = { plank: { body: flat, leg: rest }, ...Object.fromEntries(Object.entries(keys).map(([n, { leg, ...body }]) => [n, { body: { ...flat, ...body }, leg: { toes: 10, ...leg } }])) };
  log(`нога в планке: ${JSON.stringify(rest, (_, v) => (typeof v === 'number' ? +v.toFixed(1) : v))}`);
  /** Нога из планки к груди: сначала сгибается колено, бедро чуть уходит в сторону — так колено и носок проходят над полом. */
  const drive = (k) => {
    const [a, c] = [K.plank.leg, K.knee.leg], s = Math.sin(Math.PI * k) ** 2;
    return { flex: lerp(a.flex, c.flex, k ** 1.4), knee: lerp(a.knee, c.knee, Math.sin((Math.PI / 2) * k) ** 1.1), out: lerp(a.out, c.out, k) + 14 * s, spin: lerp(a.spin, c.spin, k), point: lerp(a.point, c.point, k) + 14 * s, toes: lerp(a.toes, c.toes, k) };
  };
  /** Положение по долям пути: k — [таз приподнялся, колено к груди, нога вверх, поворот], back — [корпус, нога] назад в планку. */
  const mix = (k, back = [0, 0]) => {
    const go = (what, first, last) => mixAll(mixAll(mixAll(first, K.lift[what], k[2]), K.cross[what], k[3]), K.plank[what], last);
    return { body: go('body', mixAll(K.plank.body, K.knee.body, k[0]), back[0]), leg: go('leg', drive(k[1]), back[1]) };
  };
  const legs = SIDES.map((s) => b.patch('нога ' + s, new RegExp(`^(thigh|shin|foot|toes)(_ease\\d)?_${s}$`))), foot = b.patch('стопа r', /^(foot|toes)_r/), shank = b.patch('голень r', /^(thigh|shin)(_ease\d)?_r$/, (p) => p[1] > 0.12 && p[1] < 0.62), other = b.patch('опорная стопа', /^(foot|toes)_l/);
  const report = (name, o, leg, down = 0) => {
    put(o, leg, down);
    const w = b.world(), j = (n) => xyz(b.joint(n, w)), chest = V(0, 0, 1).transformDirection(w[b.id('spine_05')]), c = b.com();
    log(`${name}: корпус ${b.pitch.toFixed(0)}/${b.yaw.toFixed(1)}, таз ${xyz(b.hips(w))}, грудь смотрит вправо на ${deg(Math.atan2(-chest.x, -chest.y)).toFixed(0)}°, скручивание ${seen.back.toFixed(0)}°, ошибка ${seen.error.toFixed(2)}; локти ${SIDES.map((s) => `${seen[s].bend.toFixed(1)}${seen[s].miss > 0.05 ? ` НЕ ДОСТАЁТ ${seen[s].miss.toFixed(1)}` : ''}`).join(' | ')}, запястья ${SIDES.map((s) => wristOf(b, s).map((v) => v.toFixed(0)).join('/')).join(' и ')}; `
      + `опора: подошва ${seen.al.toFixed(0)}°, колено ${seen.support.knee.toFixed(1)}°, голеностоп ${j('foot_l')}, до пола ${(b.gap(other, Y, F, w) * 1000).toFixed(1)} мм; свободная: колено ${j('shin_r')} (${seen.free.knee.toFixed(0)}°), голеностоп ${j('foot_r')}, до пола стопа ${(b.gap(foot, Y, F, w) * 1000).toFixed(0)}, колено ${(b.gap(shank, Y, F, w) * 1000).toFixed(0)} мм, до опорной ноги ${into(b, ...legs, w, 0.05).mm.toFixed(0)} мм; тяжесть ${cm(c.x)}:${cm(c.z)}`);
  };
  return { b, put, mix, report, K, part };
}
export { F, SIDES, cm, flipQ };
