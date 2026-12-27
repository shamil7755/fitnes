// Планки в движении: тело стоит на предплечьях или ладонях и на носках. Вес заранее переходит на опоры, которые останутся, и только потом рука или нога отрывается от пола.
// Голова — к +z, лицом вниз; правая сторона — x < 0. Верх коврика — F. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, lerp, rad, s5, tempo } from './kit.mjs';
import { Body, SIDES, X, Y, at, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { armTo, legBy, wristOf } from './flow-limbs.mjs';
import { FIST, armPart, between, forearm, handPart, lowest, onForearms, profile, shoulders, straight, tiptoe } from './prone.mjs';
import { minimize, root } from './solve.mjs';
import { F, SHIN, THIGH, armSpan, elbowBack, footTurn, legSpan, palmDown, shape } from './yoga-floor.mjs';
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
  const hinge = Object.fromEntries(SIDES.map((s) => [s, fig.rig.joints[b.id('shin_' + s)].dof.find(([n]) => n === 'flexion')[1]])); // ось колена
  const leg = (s, k = 0, free = null, more = {}) => {
    const o = spot(s), r = { ...legMix(b, s, o, free, k, { clear: 0.006, ...more }), sole: o.a };
    if (k > 0 && k < 0.4 && free) { // пока стопа только отрывается, ось колена переходит от той, что была на полу, плавно, а не сразу
      const w = b.world(), n = (j) => w[b.id(`${j}_${s}`)], e = hinge[s].clone().transformDirection(n('thigh'));
      if (e.x < 0) e.negate();
      legBy(b, s, { p: b.joint('foot_' + s, w), q: turnOf(n('foot')), toes: turnOf(n('toes')), axis: X.clone().lerp(e, s5(k / 0.4)) }, w[b.id('pelvis')]);
    }
    return r;
  };
  /** На сколько центр тяжести не доходит до линии между опорным предплечьем и дальней опорной стопой, см (минус — за ней, внутри опоры). */
  const steady = (s) => { const c = b.com(), a = s === 'r' ? 1 : -1, e = E.clone().lerp(W, 0.5).setX(-a * E.x), f = P.toe.ball.clone().setX(a * P.toe.ball.x), k = (c.z - f.z) / (e.z - f.z); return cm(a * (lerp(f.x, e.x, k) - c.x)); };
  return { b, E, W, Q, toe: P.toe, set, arm, leg, spot, steady };
}

/**
 * Пятка стоит на полу и перекатывается по своему скруглению, когда стопа наклоняется от from до to, °: точка касания не проскальзывает. o — как в Body.heelOn, без z и up.
 * Возвращает roll(up): где по z голеностоп, если при наклоне from пятка касалась пола в нуле.
 */
export function heelRoll(b, o, from, to, n = 200) {
  const at = (up) => b.heelOn('r', { ...o, z: 0, up }).p, list = [], d = rad((to - from) / n), floor = o.y ?? 0;
  let was = at(from), touch = 0;
  for (let i = 0; i <= n; i++) {
    const p = at(lerp(from, to, i / n));
    if (i) touch += was.z * Math.cos(d) - (was.y - floor) * Math.sin(d) - p.z;
    list.push(touch + p.z);
    was = p;
  }
  return (up) => { const k = Math.min(n - 1e-6, Math.max(0, ((up - from) / (to - from)) * n)), i = Math.floor(k); return lerp(list[i], list[i + 1], k - i); };
}

/**
 * Лицом вверх на ладонях и пятках: пятки и ладони стоят, прямые руки и ноги качаются вокруг них. up и sit — корпус наверху и сидя:
 * { spine, neck, protraction, elevation, sole — наклон стоп к полу, thigh — сгиб бёдер }; lead — на сколько плечи наверху не доходят до ладоней, м.
 * Возвращает pose(u): 1 — тело прямое, 0 — ягодицы на коврике.
 */
export function reverse(b, { up, sit, hand, lead = 0.05, foot = 0.08, bend = 3, knee = 3, sink = 0.006 }, log) {
  const palm = palmDown(hand, { x: 0.2, z: 0, yaw: 4 }), far = armSpan(b.fig, bend), seat = b.patch('seat', /^(pelvis|thigh)/, (p, n) => p[1] > 0.7 && p[1] < 1.0 && n[2] < 0.2);
  b.fingers.r = b.fingers.l = hand.fingers;
  const roll = heelRoll(b, { x: foot, y: F, yaw: 6 }, up.sole, sit.sole);
  let z = 0.95, arm, leg;
  const place = (o, u) => {
    b.spine = { flexion: o.spine }; b.neck = { flexion: o.neck };
    for (const s of SIDES) { Object.assign(b.arm[s], { protraction: o.protraction, elevation: o.elevation }); b.leg[s] = { thigh: { flexion: o.thigh }, shin: { flexion: knee }, foot: {}, toes: {} }; }
    const heel = b.heelOn('r', { x: foot, z, y: F, yaw: 6, up: o.sole });
    heel.p.z = z + roll(o.sole);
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

/** Стопа при голени вдоль shin и оси колена axis (для правой): point — насколько вытянут носок, °. */
function footOf(fig, shin, axis, point) {
  const f = shin.clone().cross(axis).normalize(), c = Math.cos(rad(point)), k = Math.sin(rad(point));
  return footTurn(fig, f.clone().multiplyScalar(c).addScaledVector(shin, k), shin.clone().multiplyScalar(-c).addScaledVector(f, k));
}
/** 0 в начале и в конце пути, 1 — чуть позже середины, когда колено под тазом. k — доля пути, уже сглаженная s5: горб считается по времени, поэтому движение остаётся плавным. */
export const midway = (k) => { let a = 0, c = 1; for (let i = 0; i < 30; i++) { const m = (a + c) / 2; if (s5(m) < k) a = m; else c = m; } return Math.sin(Math.PI * a ** 1.3) ** 2; };
/**
 * Нога из планки (k = 0) проносит колено вперёд, под грудь (k = 1). Бедро длиннее, чем таз над полом, поэтому на полпути колено уходит наружу на wide, м, и не цепляет пол.
 * spot — { p, q, toes } опорной стопы; free — { thigh, shin — направления, point — носок } в конце (для правой); fold — пятка подтягивается вверх; knee в ответе — сгиб колена.
 */
export function kneeThrough(b, s, spot, free, k, { wide = 0.2, fold = 0.3, inward = 0.25, clear = 0.02, toes = 8 } = {}) {
  const w0 = b.world(), M = w0[b.rig.joints[b.id('thigh_' + s)].parent], H = b.joint('thigh_' + s, w0), one = s === 'r' ? 1 : -1;
  const r0 = legBy(b, s, { ...spot, axis: V(1, 0, 0) }, M);
  if (k <= 0) return r0;
  const w = b.world(), K = b.joint('shin_' + s, w), A = b.joint('foot_' + s, w), t0 = side(s, K.clone().sub(H)).normalize(), s0 = side(s, A.clone().sub(K)).normalize(), t1 = free.thigh.clone().normalize(), bump = midway(k);
  // путь колена в плане — от места в планке к месту под грудью с выносом наружу, высота — по длине бедра
  const x = lerp(t0.x, t1.x, k) - (wide / THIGH + (t0.x + t1.x) / 2) * bump, z = lerp(t0.z, t1.z, k), t = V(x, -Math.sqrt(Math.max(0, 1 - x * x - z * z)), z);
  const h = arc(s0, free.shin, k).add(V(inward * bump, fold * bump, 0)).normalize(), axis = t.clone().cross(h);
  const kf = k ** 1.4, q1 = footOf(b.fig, h, axis.clone().addScaledVector(X, 0.3 * (1 - Math.min(1, axis.length())) ** 2).normalize(), free.point ?? 30);
  const p = side(s, t.clone().multiplyScalar(THIGH).addScaledVector(h, SHIN)).add(H), q = spot.q.clone().slerp(sideQ(s, q1), kf), curl = sideQ(s, q1.clone().multiply(spin(X, toes)));
  const put = () => legBy(b, s, { p, q, toes: spot.toes.clone().slerp(curl, kf), axis: side(s, axis.clone()).multiplyScalar(one) }, M);
  let out = put();
  const low = b.gap(b.patch('стопа ' + s, new RegExp(`^(foot|toes|shin)_${s}`)), Y, F), want = Math.min(1, k * 60) * clear;
  if (low < want) { p.y += want - low; out = put(); }
  return { ...out, low, lift: Math.max(0, want - low) };
}

export const TALL = { spine: [1, 1, 1, 1, 1], neck: [-3, -3, -3], protraction: 9, elevation: -4 };
/**
 * Планка на прямых руках: ладони palm (для правой) стоят, плечи на lead впереди них, тело прямое. Находит, где стоят носки. sole — наклон подошвы, knee и bend — сгиб колен и локтей.
 * Возвращает { toe, pitch, shift, chest, hips }: места груди и таза пригодятся, чтобы двигать тело между опорами.
 */
export function tallPlank(b, { palm, foot = { x: 0.085 }, sole = 62, knee = 4, bend = 3, lead = 0.015, line = TALL }, log) {
  const { fig } = b, far = armSpan(fig, bend), up = V(0, palm.p.y + 0.53, palm.p.z + lead);
  let toe = tiptoe(fig, { z: palm.p.z - 1.3, floor: F, ...foot }), leg;
  shape(b, line);
  b.pitch = 76; b.setArms({ flexion: 80, abduction: 10, rotation: 0, elbow: 8, supination: -120 });
  for (let i = 0; i < 10; i++) {
    leg = between(b, { up, toe, knee });
    const arm = armTo(b, 'r', { ...palm, pole: elbowBack(90, 25) }, { straight: -6 }); b.mirror('r', ['arm']);
    const S = b.joint('upper_arm_r');
    up.y += palm.p.y + Math.sqrt(far ** 2 - (S.x - palm.p.x) ** 2 - (S.z - palm.p.z) ** 2) - S.y; up.z += palm.p.z + lead - S.z;
    toe = tiptoe(fig, { floor: F, ...foot, z: toe.ball.z + b.joint('foot_r').z - toe.on(sole).p.z });
    if (i === 9) log?.(`планка: наклон ${b.pitch.toFixed(1)}°, подошва ${leg.lift.toFixed(0)}°, колено ${leg.knee.toFixed(1)}°, от прямой, мм ${JSON.stringify(straight(b))}, плечо ${xyz(S)}, таз ${xyz(b.hips())}, локоть ${arm.bend.toFixed(1)}°, предплечье ${arm.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}`);
  }
  between(b, { up, toe, knee });
  return { toe, pitch: b.pitch, shift: b.shift.clone(), chest: b.joint('neck_01'), hips: b.hips(), up };
}

/**
 * Упор на ладонях и носках с согнутыми ногами: колени висят над ковриком. set({ line, sole, knee, lead }) — ставит корпус: line — спина, шея и лопатки,
 * sole — наклон подошвы, knee — кожа колена над ковриком, м, lead — плечи впереди ладоней, м. base — от коленей до ладоней.
 */
export function onToes(fig, log, { base = 0.48, hand = 0.19, foot = 0.095, bend = 3, sole = 72 } = {}) {
  const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), palm = palmDown(H, { x: hand, z: base / 2, yaw: 6 }), far = armSpan(fig, bend), shin = 0.398;
  dress(b, H);
  const probe = tiptoe(fig, { x: foot, z: 0, floor: F }), toe = tiptoe(fig, { x: foot, floor: F, z: -base / 2 - shin - probe.on(sole).p.z }), front = b.patch('колено спереди', /^(shin|thigh)(_ease\d)?_r/, (p, n) => n[2] > 0.1 && p[1] > 0.3 && p[1] < 0.52);
  let skin = 0.045, arm, leg; // от оси колена до кожи под ним
  const set = ({ line, sole: a = sole, knee, lead = 0 }) => {
    shape(b, line);
    const t = toe.on(a), put = ([p, y, z]) => { b.pitch = p; b.shift.y = y / 100; b.shift.z = z / 100; }, step = () => (leg = b.legTo('r', { ...t, pole: V(-0.05, -0.4, 1) }));
    let m;
    for (let i = 0; i < 3; i++) {
      m = minimize([b.pitch, b.shift.y * 100, b.shift.z * 100], (v) => { put(v); step(); const w = b.world(), S = b.joint('upper_arm_r', w); return [(S.distanceTo(palm.p) - far) * 1000, (S.z - palm.p.z - lead) * 1000, (b.joint('shin_r', w).y - F - skin - knee) * 1000]; }, [], { iters: 20, h: 1e-3 });
      put(m.x); step(); b.mirror('r', ['leg']);
      arm = armTo(b, 'r', { ...palm, pole: elbowBack(90, 25) }, { straight: -6 }); b.mirror('r', ['arm']);
      skin += knee - (b.gap(front, Y, F));
    }
    return { error: Math.sqrt(m.cost), arm, leg };
  };
  b.pitch = 88; b.hipsAt(V(0, 0.5, -base / 2));
  b.setArms({ flexion: 85, abduction: 6, elbow: 6, supination: -120 });
  return { b, set, palm, toe };
}

/**
 * Только шаги ладоней из готового движения res (стойка → наклон → шагами в упор → отжимание → назад): наклон с ладонями на полу, шаги вперёд, планка, шаги обратно.
 * fold и plank — паузы у стоп и в планке, с; from — с какой доли пути вперёд начинается цикл (этот кадр — на картинке).
 */
export function walkOut(res, log, { fold, plank, from, levels }) {
  const FPS = 15, at = (t) => Math.round(t * FPS), P = res.tempo.phases, find = (id, last) => (last ? [...P].reverse() : P).find((p) => p.id === id), cut = (p) => res.frames.slice(at(p.from), at(p.to));
  const [mid, back, first] = [find('out'), find('back'), find('out', true)], hold = (f, t) => Array(at(t)).fill(f), rest = res.frames[at(mid.to)], bow = res.frames[at(first.from)]; // наклон — тот, из которого ладони начинают шагать: ладони стоят там же, куда их вернули шаги назад
  const parts = [['down', [...cut(first), ...cut(mid)]], ['touch', hold(rest, plank)], ['up', cut(back)], ['top', hold(bow, fold)]], list = parts.flatMap(([, f]) => f), n = list.length, lead = Math.round(parts[0][1].length * from);
  const all = parts.map(([id, f]) => ({ id, n: f.length })), phases = [{ id: 'down', n: all[0].n - lead }, ...all.slice(1), { id: 'down', n: lead }];
  let t = 0;
  const spans = phases.map((p) => ({ id: p.id, from: Math.round(t / FPS * 1e4) / 1e4, to: Math.round((t += p.n) / FPS * 1e4) / 1e4 })), total = n / FPS;
  const u = (x) => { const k = ((((x % total) + total) % total) * FPS + lead) % n, [d, p, w] = all.map((a) => a.n); return k < d ? 1 - s5(k / d) : k < d + p ? 0 : k < d + p + w ? s5((k - d - p) / w) : 1; };
  const frames = Array.from({ length: n }, (_, i) => ({ ...list[(i + lead) % n], t: i / FPS }));
  log(`шаги ладоней: ${total.toFixed(2)} с, вперёд ${(all[0].n / FPS).toFixed(1)} с, назад ${(all[2].n / FPS).toFixed(1)} с`);
  return { frames, tempo: { total, phases: spans, u }, extra: { levels, gear: res.extra.gear } };
}

export { Body, X, Y, armSpan, armTo, at, flip, flipQ, legSpan, lowest, minimize, onForearms, openHand, palmDown, planted, root, shape, shoulders, spin, straight, tempo, twoHands, wristOf };
