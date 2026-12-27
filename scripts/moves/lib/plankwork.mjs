// Планки в движении: тело стоит на предплечьях или ладонях и на носках. Вес заранее переходит на опоры, которые останутся, и только потом рука или нога отрывается от пола.
// Голова — к +z, лицом вниз; правая сторона — x < 0. Верх коврика — F. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, lerp, rad, s5, tempo } from './kit.mjs';
import { Body, SIDES, X, Y, at, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { FIST, armPart, forearm, handPart, lowest, onForearms, profile, shoulders, straight } from './prone.mjs';
import { minimize, root } from './solve.mjs';
import { F, armSpan, legSpan, palmDown, shape } from './yoga-floor.mjs';
import { FORE, UPPER, arc, legMix, side, sideQ, twoHands } from './deadbug-prone.mjs';

export { F, SIDES, V, arc, cm, lerp, rad, side, sideQ, xyz };
export const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);
export const mixAll = (a, c, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Array.isArray(a[n]) ? a[n].map((v, i) => lerp(v, c[n][i], k)) : lerp(a[n], c[n], k)]));
/** Доля пути между a и c: плавно, со стоянкой на концах. */
export const part = (t, a, c) => s5(Math.min(1, Math.max(0, (t - a) / (c - a))));
export const fromTop = (top, down, touch, up) => tempo([{ id: 'top', dur: top }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]);

/** Пальцы на полпути между двумя кистями. */
export function mixHands(a, c, k) {
  const names = new Set([...Object.keys(a), ...Object.keys(c)]);
  return Object.fromEntries([...names].map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n] ?? {}), ...Object.keys(c[n] ?? {})])].map((d) => [d, lerp(a[n]?.[d] ?? 0, c[n]?.[d] ?? 0, k)]))]));
}

/**
 * Куда перенесён вес в поочерёдном упражнении (ритм — taking из body.mjs): 1 — работает правая сторона, вес слева, −1 — наоборот.
 * Переход идёт, пока обе стороны на полу (touch), и захватывает ещё lead секунд до и после.
 */
export function weight(rhythm, lead = 0.12) {
  const T = rhythm.total, rests = rhythm.phases.filter((p) => p.id === 'touch').map((p) => ({ from: p.from - lead, to: p.to + lead, was: p.side === 'r' ? 1 : -1 }));
  return (t) => {
    for (const r of rests) for (const x of [t - T, t, t + T]) if (x >= r.from && x < r.to) return r.was * (1 - 2 * s5((x - r.from) / (r.to - r.from)));
    return (rhythm.phases.find((p) => t < p.to) ?? rhythm.phases.at(-1)).side === 'r' ? 1 : -1;
  };
}

export const LINE = { spine: [2, 2, 1, 0, 0], neck: [-2, -2, -2], protraction: 9, elevation: -4 };
/** Рука вытянута вперёд вдоль линии тела, большой палец сверху (для правой). */
export const AHEAD = { upper: V(-0.16, 0.12, 1), fore: V(0.02, 0.15, 1), back: V(-1, 0.3, 0.05), dir: V(0.02, 0.12, 1), pole: V(-0.8, -0.6, 0) };

/**
 * Планка на предплечьях, в которой руки и ноги отрываются по одной. set({ sx, hx, z, arms, legs }) ставит корпус: sx и hx — на сколько плечи и таз сдвинуты вбок,
 * z — вперёд, arms и legs — доли веса на руках и ногах { r, l }. arm(s, k, free) и leg(s, k, free) — рука и нога от опоры (0) до свободного положения (1).
 */
export function lowPlank(fig, log, { line = LINE, foot = { x: 0.1 }, sole = 64, knee = 5, half = null } = {}) {
  const b = new Body(fig), soft = twoHands(fig).soft;
  shape(b, line);
  if (!half) { onForearms(b, { floor: F, foot, sole, knee }); half = -b.joint('upper_arm_r').x; } // локти — ровно под плечами
  const P = onForearms(b, { floor: F, foot, sole, knee, half: [half, half - 0.03] }, log);
  P.pose({});
  const w0 = b.world(), E = b.joint('forearm_r', w0), W = b.joint('hand_r', w0), Q = turnOf(w0[b.id('hand_r')]), U = b.joint('upper_arm_r', w0).distanceTo(E), span = legSpan(fig, knee);
  // прямое тело: середина между голеностопами в осях таза; грудь считается по позвоночнику, а не по плечам — те сдвигаются вслед за рукой
  const on = { r: E, l: flip(E) }, C0 = b.joint('neck_01', w0), hip = b.id('pelvis'), ball = P.toe.ball, mid = V(0, b.joint('foot_r', w0).y, b.joint('foot_r', w0).z), far = Math.hypot(mid.y - ball.y, mid.z - ball.z), own = mid.applyMatrix4(w0[hip].clone().invert());
  const set = ({ sx = 0, hx = 0, z = 0, arms = { r: 1, l: 1 } } = {}) => {
    const mean = (f) => (arms.r * f('r') + arms.l * f('l')) / (arms.r + arms.l);
    const put = ([p, yaw, x, y, d]) => { b.pitch = p; b.yaw = yaw; b.shift.set(x / 100, y / 100, d / 100); };
    const m = minimize([b.pitch, b.yaw, b.shift.x * 100, b.shift.y * 100, b.shift.z * 100], (v) => {
      put(v);
      const w = b.world(), c = b.joint('neck_01', w), h = b.hips(w), a = own.clone().applyMatrix4(w[hip]);
      return [mean((s) => b.joint('upper_arm_' + s, w).distanceTo(on[s]) - U) * 1000, (c.x - sx) * 1000, (c.z - C0.z - z) * 1000, (h.x - hx) * 1000, (Math.hypot(a.y - ball.y, a.z - ball.z) - far) * 1000];
    }, [], { iters: 20, h: 1e-3 });
    put(m.x);
    return Math.sqrt(m.cost);
  };
  const arm = (s, k = 0, free = AHEAD) => {
    const pole = (S) => { const v = side(s, S), u = arc(E.clone().sub(v), free.upper, k); return side(s, arc(u, free.pole, 0.8 * k * k)); };
    if (k <= 0) { b.fingers[s] = FIST; return armTo(b, s, { p: side(s, W), q: sideQ(s, Q), pole }, { straight: -8 }); }
    b.fingers[s] = mixHands(FIST, soft.fingers, k);
    const q = Q.clone().slerp(soft.turn(free.back, free.dir), k), peel = 0.16 * Math.sin(Math.PI * k ** 0.8) ** 2; // сначала от пола отходит кулак, за ним локоть
    const p = (S) => { const v = side(s, S), u = arc(E.clone().sub(v), free.upper, k), f = arc(W.clone().sub(E), free.fore, k).add(V(0, peel, 0)).normalize(); return side(s, v.clone().addScaledVector(u, UPPER).addScaledVector(f, FORE)); };
    return armTo(b, s, { p, q: sideQ(s, q), pole }, { straight: -8 });
  };
  /** Наклон подошвы, при котором нога почти прямая. */
  const spot = (s) => {
    const H = b.joint('thigh_' + s), a = root((v) => (H.distanceTo(side(s, P.toe.on(v).p)) - span) * 100, sole, sole + 1, 1e-6), o = P.toe.on(a);
    return { p: side(s, o.p), q: sideQ(s, o.q), toes: sideQ(s, o.toes), a };
  };
  const leg = (s, k = 0, free = null, more = {}) => { const o = spot(s); return { ...legMix(b, s, o, free, k, { clear: 0.006, ...more }), sole: o.a }; };
  /** На сколько центр тяжести не доходит до линии между опорным предплечьем и дальней опорной стопой, см (минус — за ней, внутри опоры). */
  const steady = (s) => { const c = b.com(), a = s === 'r' ? 1 : -1, e = E.clone().lerp(W, 0.5).setX(-a * E.x), f = P.toe.ball.clone().setX(a * P.toe.ball.x), k = (c.z - f.z) / (e.z - f.z); return cm(a * (lerp(f.x, e.x, k) - c.x)); };
  return { b, E, W, Q, toe: P.toe, set, arm, leg, spot, steady };
}

/**
 * Лицом вверх на ладонях и пятках: пятки и ладони стоят, прямые руки и ноги качаются вокруг них. up и sit — корпус наверху и сидя:
 * { spine, neck, protraction, elevation, sole — наклон стоп к полу, thigh — сгиб бёдер }; lead — на сколько плечи наверху не доходят до ладоней, м.
 * Возвращает pose(u): 1 — тело прямое, 0 — ягодицы на коврике.
 */
export function reverse(b, { up, sit, hand, lead = 0.05, foot = 0.08, bend = 3, knee = 3, sink = 0.006 }, log) {
  const palm = palmDown(hand, { x: 0.2, z: 0, yaw: 4 }), far = armSpan(b.fig, bend), seat = b.patch('seat', /^(pelvis|thigh)/, (p, n) => p[1] > 0.7 && p[1] < 1.0 && n[2] < 0.2);
  b.fingers.r = b.fingers.l = hand.fingers;
  let z = 0.95, arm, leg;
  const place = (o, u) => {
    b.spine = { flexion: o.spine }; b.neck = { flexion: o.neck };
    for (const s of SIDES) { Object.assign(b.arm[s], { protraction: o.protraction, elevation: o.elevation }); b.leg[s] = { thigh: { flexion: o.thigh }, shin: { flexion: knee }, foot: {}, toes: {} }; }
    const heel = b.heelOn('r', { x: foot, z, y: F, yaw: 6, up: o.sole });
    const put = ([p, y, d]) => { b.pitch = p; b.shift.y = y / 100; b.shift.z = d / 100; };
    for (let i = 0; i < 2; i++) {
      const m = minimize([b.pitch, b.shift.y * 100, b.shift.z * 100], (v) => { put(v); const w = b.world(), S = b.joint('upper_arm_r', w), A = b.joint('foot_r', w); return [(S.distanceTo(palm.p) - far) * 1000, (A.y - heel.p.y) * 1000, (A.z - heel.p.z) * 1000]; }, [], { iters: 25, h: 1e-3 });
      put(m.x);
      arm = armTo(b, 'r', { ...palm, pole: V(-0.45, 0, -1) }, { straight: -4 }); b.mirror('r', ['arm']);
    }
    leg = b.legTo('r', { ...heel, pole: V(-0.08, 1, 0) }); b.mirror('r', ['leg']);
    return b.joint('upper_arm_r').z;
  };
  b.pitch = -68;
  { const was = shoulders(b); b.shift.add(V(0, F + far, -lead)).sub(was); }
  for (let i = 0; i < 12; i++) z -= place(up, 1) + lead; // пятки — там, где тело прямое, когда плечи над ладонями
  const down = (thigh) => { place({ ...sit, thigh }, 0); return (b.gap(seat, Y, F) + sink) * 1000; };
  for (let k = 0.2; k < 1; k += 0.2) place(mixAll(up, { ...sit, thigh: sit.thigh }, k), 1 - k);
  sit.thigh = root(down, sit.thigh, sit.thigh + 2, 1e-2);
  log(`сидя: бёдра согнуты на ${sit.thigh.toFixed(1)}°, корпус ${b.pitch.toFixed(0)}°, плечо ${xyz(b.joint('upper_arm_r'))}, таз ${xyz(b.hips())}, пятки z ${z.toFixed(3)}`);
  const pose = (u, more = 0) => { const o = mixAll(sit, up, u); o.spine = o.spine.map((v) => v - more); place(o, u); return { arm, leg }; };
  const text = () => `плечо ${xyz(b.joint('upper_arm_r'))}, таз ${xyz(b.hips())}, локоть ${arm.bend.toFixed(1)}°${arm.miss > 0.05 ? ` НЕ ДОСТАЁТ ${arm.miss.toFixed(1)}` : ''}, предплечье ${arm.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, колено ${leg.knee.toFixed(1)}°${leg.miss > 0.05 ? ` НЕ ДОСТАЁТ ${leg.miss.toFixed(1)}` : ''}`;
  return { pose, text, palm, z: () => z };
}

/**
 * Боковая планка на левом предплечье (как side-plank в core.mjs), в которой таз ходит вниз и вверх. place(u): 0 — бедро лежит на коврике, 1 — тело прямое, больше 1 — таз выше прямой.
 */
export function sideDip(fig, log) {
  const b = new Body(fig), H = openHand(fig, { spread: 1, curl: [16, 14, 10] });
  dress(b, { fingers: FIST }, ['l']); dress(b, H, ['r']);
  b.yaw = -90; b.roll = 72;
  Object.assign(b.arm.l, { protraction: 2, elevation: -6 }); Object.assign(b.arm.r, { protraction: 0, elevation: 0 });
  const foot = fig.select(/^(foot|toes)_l/), hip = b.patch('hip', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.1), turnIn = { l: 35, r: 16.5 };
  const posture = (u, tilt) => {
    const k = tilt * (1 - u);
    b.spine = { flexion: [1, 1, 0, 0, 0], side_bend: [-0.22 * k, -0.2 * k, -0.17 * k, -0.12 * k, -0.05 * k] };
    b.neck = { flexion: 0, side_bend: 0.05 * k };
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: 0, abduction: -2 + (s === 'r' ? 0.225 : -0.24) * k }, shin: { flexion: 1 }, foot: { quat: s === 'r' ? spin(Y, turnIn.r) : flipQ(spin(Y, turnIn.l)) }, toes: {} };
  };
  const E = V(0.09, F + 0.043, 0), W = V(0, F + 0.036, 0), out = V(-Math.cos(rad(15)), 0, Math.sin(rad(15)));
  const lie = () => { const y = W.y; W.copy(E).addScaledVector(out, Math.sqrt(FORE ** 2 - (E.y - y) ** 2)).setY(y); };
  lie();
  const put = (roll, lean) => { b.roll = roll; const was = b.joint('upper_arm_l'); b.shift.add(V(E.x, E.y + UPPER * Math.cos(rad(lean)), E.z - UPPER * Math.sin(rad(lean)))).sub(was); };
  let mark = null, z0 = 0, last = 0;
  const low = () => { const P = b.surface(foot); let m = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < P[m + 1]) m = i; return { y: P[m + 1], m, P }; };
  const stand = (u, tilt) => {
    posture(u, tilt);
    const s = minimize([b.roll, last], ([roll, lean]) => { put(roll, lean); const { y, P } = low(); return [(y - F + 0.003) * 1000, mark === null ? lean * 10 : (P[mark + 2] - z0) * 1000]; }, [[40, 110], [-25, 30]], { h: 0.02, iters: 12 });
    put(s.x[0], s.x[1]); last = s.x[1];
    return Math.sqrt(s.cost);
  };
  let Q = null; // как лежит кисть, когда предплечье найдено
  const prop = (iters) => (Q ? armTo(b, 'l', { p: W, q: Q, pole: (S) => E.clone().sub(S) }, { straight: -4 }) : forearm(b, 'l', { elbow: E, wrist: W, turn: -100 }, { iters }));
  const rest = fig.joint(fig.pose({}).world, 'thigh_r'), out1 = V(-0.99, 0.08, 0.1).normalize(), down = V(0.03, -1, 0.12).normalize();
  const lay = (u, iters) => { // свободная рука лежит вдоль тела, ладонь на бедре
    const m = b.world()[b.id('thigh_r')], turn = turnOf(m), skin = V(-0.18, lerp(0.66, 0.735, u), 0.1);
    const p = skin.addScaledVector(out1, H.lift - 0.004).addScaledVector(down, -0.075).sub(rest).applyMatrix4(m), q = turn.clone().multiply(H.turn(out1, down));
    return { p, ...planted(b, 'r', { p, q, pole: V(-0.7, 0.2, -1).applyQuaternion(turn), wrist: 0 }, { iters }) };
  };
  b.aimAt('l', W, V(1, -1, 0), -10);
  posture(1, 0);
  let r;
  for (let i = 0; i < 9; i++) { stand(1, 0); r = prop(); E.y -= lowest(b, armPart(b, 'l')) - F + 0.005; W.y -= lowest(b, handPart(b, 'l')) - F + 0.002; lie(); }
  stand(1, 0); r = prop();
  { const { m, P } = low(); mark = m; z0 = P[m + 2]; }
  log(`боковая планка: корпус поднят на ${(90 - b.roll).toFixed(1)}°, плечо ${xyz(b.joint('upper_arm_l'))}, ошибка ${r.error.toFixed(2)}, предплечье над ковриком, мм: ${profile(b, armPart(b, 'l'), E, W, F)}`);
  Q = turnOf(b.world()[b.id('hand_l')]);
  const over = () => (lowest(b, hip) - F) * 1000, tilt = root((k) => { stand(0, k); prop(20); stand(0, k); return over() + 5; }, 28, 31, 1e-2);
  b.setArm('r', { flexion: 0, abduction: 8, rotation: 0, elbow: 14, supination: -90 });
  const place = (u, iters = 25) => { stand(u, tilt); const p = prop(iters); stand(u, tilt); const a = lay(u, 30); return { prop: p, hand: a, over: over(), lean: last, tilt: tilt * (1 - u) }; };
  return { b, place, tilt };
}

export { Body, X, Y, armSpan, armTo, at, flip, flipQ, legSpan, lowest, minimize, onForearms, openHand, palmDown, planted, root, shape, shoulders, spin, straight, tempo, twoHands, wristOf };
