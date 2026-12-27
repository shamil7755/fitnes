// Пакет matquad: общее для упражнений на четвереньках и на коленях.
// Голова — к +z, лицом вниз; правая сторона — x < 0. Верх коврика — F. Углы — в градусах, длины — в метрах.
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, X, Y, cm, flip, flipQ, other, spin } from './body.mjs';
import { FORE, UPPER, arc, armMix, aside, legMix, side, sideQ, twoHands } from './deadbug-prone.mjs';
import { armTo, legBy, wristOf } from './flow-limbs.mjs';
import { skinOf } from './pilates2-mat.mjs';
import { mixHands, turnOf } from './plankwork.mjs';
import { FIST, onForearms, tiptoe } from './prone.mjs';
import { FLAT, above, balance, mixLeg, onFours, thigh } from './quadruped.mjs';
import { minimize, root } from './solve.mjs';
import { F, SHIN, THIGH, armSpan, elbowBack, footTurn, kneel, legSpan, palmDown, shape, shinDown } from './yoga-floor.mjs';

export const say = (p) => p.toArray().map(cm).join(' ');

/**
 * Ритм из отрезков, у каждого — числа, к которым он приводит: [{ id, dur, to: { u, … } }], первый отрезок — тот, с которого начинается цикл.
 * at(t) → эти числа в момент t: между отрезками они меняются плавно и останавливаются на каждом стыке.
 */
export function stages(list) {
  let from = 0;
  const phases = list.map((p) => ({ id: p.id, from: round(from), to: round(from += p.dur) })), total = round(from);
  const at = (t) => {
    const x = ((t % total) + total) % total, i = Math.max(0, phases.findIndex((p) => x < p.to)), a = list.at(i - 1).to, c = list[i].to, k = s5((x - phases[i].from) / list[i].dur);
    return Object.fromEntries(Object.keys(c).map((n) => [n, lerp(a[n], c[n], k)]));
  };
  return { total, phases, at, u: (t) => at(t).u };
}

/**
 * Когда рабочая нога касается коврика: 0 — стоит на нём, 1 — снята. Пока бедро неподвижно (отрезок touch), колено опускается последние миллиметры и поднимается обратно:
 * так оно не чиркает по коврику, когда нога уходит в сторону или назад.
 */
export function offFloor(rhythm) {
  const rests = rhythm.phases.filter((p) => p.id === 'touch');
  return (t) => { const x = ((t % rhythm.total) + rhythm.total) % rhythm.total, p = rests.find((q) => x >= q.from && x < q.to); return p ? 1 - s5(Math.min(1, (2.05 * Math.min(x - p.from, p.to - x)) / (p.to - p.from))) : 1; };
}
/** Наклон таза вокруг продольной оси тела: правая сторона выше на tilt °. Плечи остаются ровными — позвоночник поворачивается обратно; twist — добавочный поворот плеч (левое ниже). */
export function lean(b, tilt = 0, twist = 0) {
  b.pelvis = tilt ? { quat: spin(Y, -tilt) } : {};
  b.spine = { ...b.spine, rotation: Array(5).fill((tilt * TURN + twist) / 5) };
}
const TURN = 1; // знак поворота позвоночника, при котором плечи возвращаются на место

/**
 * Упор на ладонях и коленях. stand({ x, tilt, sway, arms, knees, line }) ставит корпус, опорные руки и колени: x — таз к левой стороне, м; tilt — см. lean; arms и knees — доли веса { r, l }.
 * arm(s, k, free) и leg(s, k, free) — рука и нога от опоры (0) до свободного положения (1); air(s, { turn, knee, ankle, toes }) и rest(s) — нога по углам, как в onFours.
 */
export function quad(fig, log, { bend = 3, ...more } = {}) {
  const Q = onFours(fig, () => {}, { bend, ...more }), { b, palm, palms, spot } = Q, hands = twoHands(fig, log), far = armSpan(fig, bend), pole = elbowBack(90, 25), at = [spot.K.z, palm.p.z], K = { r: spot.K, l: flip(spot.K) };
  const plant = (s) => armTo(b, s, { ...palms[s], pole: side(s, pole) }, { straight: -8 });
  const stand = ({ x = 0, tilt = 0, sway = 0, arms = { r: 1, l: 1 }, knees = { r: 1, l: 1 }, line = FLAT } = {}) => {
    shape(b, line); lean(b, tilt);
    const A = SIDES.filter((s) => arms[s] > 0).map((s) => ({ s, p: palms[s].p, far, w: arms[s] })), L = SIDES.filter((s) => knees[s] > 0).map((s) => ({ s, p: K[s], w: knees[s] }));
    let error, off = 0;
    for (let i = 0; i < 2; i++) { error = settle(b, { arms: A, knees: L, x, sway, at }); for (const { s } of A) { b.fingers[s] = hands.H.fingers; plant(s); } }
    for (const { s } of L) off = Math.max(off, kneel(b, s, spot).off);
    return { error, off };
  };
  const arm = (s, k = 0, free = null) => armMix(b, s, hands, palm, pole, free, k), leg = (s, k = 0, free = null, o = {}) => legWay(b, s, spotOf(s, spot), free, k, { clear: 0.006 * Math.min(1, k * 12), ...o });
  const tell = (what) => { const w = b.world(), j = (n) => say(b.joint(n, w)); return `${what}: корпус ${b.pitch.toFixed(1)}°, таз ${say(b.hips(w))}, плечи ${j('upper_arm_r')} | ${j('upper_arm_l')}, правая нога ${b.leg.r.shin.flexion.toFixed(0)}° колено ${j('shin_r')}, голеностоп ${j('foot_r')}, над ковриком ${above(b, 'r', w).toFixed(0)} мм, центр тяжести ${say(b.com([], w))}`; };
  return { ...Q, hands, far, pole, K, at, plant, stand, arm, leg, air: Q.leg, tell };
}

/** Правая нога поднимается в сторону согнутой (lift), потом выпрямляется в сторону (open); off — снята ли с коврика. */
export function hydrant(fig, log, { bent, straight, x = [0.022, 0.014], shed = 2.6, top = 3 }) {
  const Q = quad(fig, log), { b } = Q;
  const pose = ({ lift, open, off = 1 }) => {
    const h = 4 * lift * (1 - lift), r = Q.stand({ x: x[0] * Math.max(lift, 0.2 * off) + x[1] * open, tilt: lerp(shed * off, top, lift), knees: { r: 0, l: 1 } }), p = mixLeg(Q.rest('r'), mixLeg(bent, straight, open), lift);
    p.knee += 6 * h; p.ankle -= 9 * h; p.toes -= 9 * h; // на полпути стопа не цепляет коврик
    return { ...r, ...Q.air('r', p) };
  };
  for (const [lift, open, off] of [[0, 0, 0], [0, 0, 1], [0.25, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1]]) { const r = pose({ lift, open, off }); log(`${Q.tell(`вверх ${lift}, выпрямление ${open}`)}; внутри опоры ${balance(b, Q, ['l']).toFixed(1)} см, ошибка ${r.error.toFixed(2)}, опорное колено мимо ${r.off.toFixed(1)} мм`); }
  return { ...Q, pose };
}

/** Прямая правая нога вытянута в сторону: внизу стопа касается пола внутренним краем (рядом с ковриком), наверху — на уровне таза. Корпус не двигается. */
export function sideRaise(fig, log, { top = 89, knee = 3, ankle = 82, x = 0.034, tilt = 2 }) {
  const Q = quad(fig, log), { b } = Q, foot = b.patch('стопа целиком', /^(foot|toes)_r/);
  const pose = (side) => ({ ...Q.stand({ x, tilt, knees: { r: 0, l: 1 } }), ...Q.air('r', { turn: thigh({ side }), knee, ankle }) });
  pose(58);
  const low = root((side) => { pose(side); return (b.gap(foot, Y, 0) + 0.002) * 100; }, 57, 60, 1e-3);
  for (const u of [0, 0.5, 1]) { const at = lerp(low, top, u), r = pose(at); log(`${Q.tell(`в сторону ${at.toFixed(1)}°`)}; стопа над полом ${(b.gap(foot, Y, 0) * 1000).toFixed(0)} мм, внутри опоры ${balance(b, Q, ['l']).toFixed(1)} см, ошибка ${r.error.toFixed(2)}`); }
  return { ...Q, low, pose: (u) => pose(lerp(low, top, u)) };
}

/** Правая нога выпрямляется назад; turn — на сколько она уходит наружу от прямой назад, °. pose(u, снята ли с коврика). */
export function legBack(fig, log, { turn, back = 89, x = 0.026, shed = 2.6, top = 0, point = 14 }) {
  const Q = quad(fig, log), { b } = Q, dir = (up) => V(-Math.sin(rad(turn)) * Math.cos(rad(up)), Math.sin(rad(up)), -Math.cos(rad(turn)) * Math.cos(rad(up))), free = { thigh: dir(back - 90), shin: dir(back - 88), point };
  const pose = (u, off = 1) => { const r = Q.stand({ x: x * Math.max(u, 0.2 * off), tilt: lerp(shed * off, top, u), knees: { r: 0, l: 1 } }); return { ...r, l: Q.leg('r', u, free, { slow: 1.8 }) }; };
  for (const [u, off] of [[0, 0], [0, 1], [0.1], [0.25], [0.5], [0.75], [1]]) { const r = pose(u, off); log(`${Q.tell(`назад ${u}`)}; внутри опоры ${balance(b, Q, ['l']).toFixed(1)} см, поднята на ${r.l.lift === undefined ? 0 : (r.l.lift * 1000).toFixed(0)} мм`); }
  return { ...Q, pose };
}

/** Таз уходит назад к пяткам: ладони и колени стоят, руки прямые, спина ровная. back — на сколько таз и плечи вместе уходят назад, м. */
export function rocking(fig, log, { back = 0.45 } = {}) {
  const Q = quad(fig, log), { b } = Q;
  const pose = (u) => Q.stand({ sway: -back * u, line: { ...FLAT, neck: FLAT.neck.map((v) => v * (1 - 0.5 * u)) } });
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const r = pose(u), w = b.world(), H = b.joint('thigh_r', w), d = b.joint('shin_r', w).sub(H).setX(0), t = b.joint('upper_arm_r', w).sub(H).setX(0);
    log(`${Q.tell(`назад ${u}`)}; бедро от отвеса ${(Math.atan2(d.z, -d.y) * 180 / Math.PI).toFixed(0)}°, сгиб в тазобедренном ${(180 - d.angleTo(t) * 180 / Math.PI).toFixed(0)}°, ошибка ${r.error.toFixed(2)}, колено мимо ${r.off.toFixed(1)} мм, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}`);
  }
  return { ...Q, pose };
}

/** «Птица-собака» с опорой на ладонь и колено: левая рука и правая нога вытягиваются. pose(u, вдох, сняты ли с коврика). */
export function birdDog(fig, log, { free, shed = 2.6, limit = 0.05, line = FLAT, base = 0.485, hand = 0.165, half = 0.095 }) {
  const Q = quad(fig, log, { base, hand, half }), { b } = Q;
  let x = 0;
  const pose = (u, air = 0, off = 1) => {
    const e = 1 - s5(Math.min(1, 6 * u)), r = Q.stand({ x: x * u, tilt: shed * off * (1 - u), arms: { r: 1, l: e }, knees: { r: 0, l: 1 }, line: { ...line, spine: line.spine.map((v, i) => v - [0, 0, 0.3, 0.8, 0.8][i] * air), neck: line.neck.map((v) => v + 0.5 * air) } });
    return { ...r, a: Q.arm('l', u, free.arm), l: Q.leg('r', u, free.leg, { slow: 1.8 }) };
  };
  x = overLine(b, (v) => { x = v; pose(1); }, Q.palm.p.clone().add(V(0, 0, 0.06)), flip(Q.spot.K).add(V(0, 0, -0.12)), { limit }, log);
  for (const [u, off] of [[0, 0], [0, 1], [0.1], [0.25], [0.5], [0.75], [1]]) { const r = pose(u, 0, off); log(`${Q.tell(`вытянуты ${u}`)}; рука ${r.a.bend.toFixed(0)}° ${say(b.joint('hand_l'))}, кисть над ковриком ${handOver(b, 'l').toFixed(0)} мм, опорное колено мимо ${r.off.toFixed(1)}`); }
  return { ...Q, pose };
}

// ---------- опоры на полу ----------
/**
 * Поставить корпус между опорами. arms — руки, на которых он держится: [{ s, p, far, w }] (точка опоры, длина руки до неё, доля веса), knees — колени: [{ s, p, w }],
 * x — таз от середины, sway — на сколько таз и плечи вместе впереди своих опор, м; at — [z колен, z рук].
 */
export function settle(b, { arms, knees, x = 0, roll = 0, turn = 0, sway = 0, at }) {
  b.roll = roll; b.yaw = turn;
  const mean = (l, f) => l.reduce((a, o) => a + o.w * f(o), 0) / l.reduce((a, o) => a + o.w, 0);
  const put = ([p, y, z]) => { b.pitch = p; b.shift.y = y / 100; b.shift.z = z / 100; b.shift.x += x - b.hips().x; return b.world(); };
  const m = minimize([b.pitch, b.shift.y * 100, b.shift.z * 100], (v) => {
    const w = put(v), S = (s) => b.joint('upper_arm_' + s, w), H = (s) => b.joint('thigh_' + s, w);
    return [mean(arms, (o) => S(o.s).distanceTo(o.p) - o.far) * 1000, mean(knees, (o) => H(o.s).distanceTo(o.p) - THIGH) * 1000, (mean(arms, (o) => S(o.s).z) - at[1] + mean(knees, (o) => H(o.s).z) - at[0] - sway) * 1000];
  }, [], { iters: 25, h: 1e-3 });
  put(m.x);
  return Math.sqrt(m.cost);
}
/** Сдвиг таза вбок, при котором центр тяжести встаёт над линией опор a — c: берётся доля part, но не больше limit, м. pose(x) ставит тело. */
export function overLine(b, pose, a, c, { part = 0.8, limit = 0.05 } = {}, log) {
  const off = (x) => { pose(x); pose(x); return aside(b, a, c); }, a0 = off(0), a1 = off(0.01), full = (0.01 * a0) / (a0 - a1), x = Math.max(-limit, Math.min(limit, full * part));
  log(`центр тяжести без сдвига в стороне от линии опор на ${cm(a0)} см, нужен сдвиг ${cm(full)}, взят ${cm(x)}, осталось ${cm(off(x))}`);
  return x;
}
/**
 * Нога от опоры (k = 0) до свободного положения (k = 1), как legMix, но пальцы стопы расправляются относительно самой стопы:
 * так они не выворачиваются, когда стопа переворачивается подошвой вверх. spot — { p, q, toes } (и K, если нога стоит на колене), free — { thigh, shin, point }.
 * out, inward, fold — на полпути колено уходит наружу, голень — внутрь, пятка — вверх; slow — насколько стопа запаздывает с поворотом.
 */
export function legWay(b, s, spot, free, k, { out = 0, inward = 0, fold = 0, clear = 0.004, toes = 8, slow = 1.4 } = {}) {
  const r0 = legMix(b, s, spot, null, 0);
  if (k <= 0 || !free) return r0;
  const w = b.world(), M = w[b.rig.joints[b.id('thigh_' + s)].parent], H = b.joint('thigh_' + s, w), K = b.joint('shin_' + s, w), A = b.joint('foot_' + s, w), h0 = (4 * k * (1 - k)) ** 1.5;
  const t = arc(side(s, K.clone().sub(H)), free.thigh, k).add(V(-out * h0, 0, 0)).normalize(), h = arc(side(s, A.clone().sub(K)), free.shin, k).add(V(inward * h0, fold * h0, 0)).normalize();
  const kf = k ** slow, axis = t.clone().cross(h), flat = axis.clone().addScaledVector(X, 0.3 * (1 - Math.min(1, axis.length())) ** 2).normalize(), f = h.clone().cross(flat).normalize(), c = Math.cos(rad(free.point ?? 30)), d = Math.sin(rad(free.point ?? 30));
  const q1 = footTurn(b.fig, f.clone().multiplyScalar(c).addScaledVector(h, d), h.clone().multiplyScalar(-c).addScaledVector(f, d)), q = spot.q.clone().slerp(sideQ(s, q1), kf);
  const p = side(s, t.clone().multiplyScalar(THIGH).addScaledVector(h, SHIN)).clone().add(H), curl = spot.q.clone().invert().multiply(spot.toes).slerp(spin(X, toes), kf), a = side(s, flat.clone()).clone();
  if (s === 'l') a.negate();
  const put = () => legBy(b, s, { p, q, toes: q.clone().multiply(curl), axis: a }, M);
  let r = put();
  const low = b.gap(b.patch('стопа ' + s, new RegExp(`^(foot|toes|shin)_${s}`)), Y, F), want = Math.min(1, k * 60) * clear;
  if (low < want) { p.y += want - low; r = put(); }
  return { ...r, low, lift: Math.max(0, want - low) };
}

/** Место голени на коврике для своей стороны: { K, p, q, toes }. */
export const spotOf = (s, k) => ({ K: side(s, k.K), p: side(s, k.A), q: sideQ(s, k.q), toes: sideQ(s, k.toes) });

/**
 * «Птица-собака» с опорой на предплечья: плечи стоят над локтями, таз выше плеч. elbow и half — локти и колени от середины, base — от коленей до локтей, sway — таз и плечи впереди опор.
 * free — { arm: { upper, fore, back, dir, pole }, leg: { thigh, shin, point } } — вытянутые рука и нога (для правой). pose(u, вдох): u = 1 — левая рука и правая нога вытянуты.
 */
export function lowDog(fig, log, { elbow = 0.17, half = 0.1, base = 0.5, sway = 0, line, free, limit = 0.04, shed = 2.6 }) {
  const b = new Body(fig), { soft } = twoHands(fig);
  shape(b, line);
  onForearms(b, { floor: F, half: [elbow, elbow - 0.03] }, log).pose({});
  const w0 = b.world(), E = b.joint('forearm_r', w0), W = b.joint('hand_r', w0), Q = turnOf(w0[b.id('hand_r')]), far = b.joint('upper_arm_r', w0).distanceTo(E), knee = shinDown(fig, { x: half, z: E.z - base });
  const arm = (s, k) => {
    const pole = (S) => { const u = arc(E.clone().sub(side(s, S)), free.arm.upper, k); return side(s, k <= 0 ? u : arc(u, free.arm.pole, 0.8 * k * k)); };
    if (k <= 0) { b.fingers[s] = FIST; return armTo(b, s, { p: side(s, W), q: sideQ(s, Q), pole }, { straight: -8 }); }
    b.fingers[s] = mixHands(FIST, soft.fingers, k);
    const q = Q.clone().slerp(soft.turn(free.arm.back, free.arm.dir), k), peel = 0.16 * Math.sin(Math.PI * k ** 0.8) ** 2; // сначала от пола отходит кулак, за ним локоть
    const p = (S) => { const v = side(s, S), u = arc(E.clone().sub(v), free.arm.upper, k), f = arc(W.clone().sub(E), free.arm.fore, k).add(V(0, peel, 0)).normalize(); return side(s, v.clone().addScaledVector(u, UPPER).addScaledVector(f, FORE)); };
    return armTo(b, s, { p, q: sideQ(s, q), pole }, { straight: -8 });
  };
  let x = 0;
  const pose = (u, air = 0, off = 1) => {
    shape(b, { ...line, spine: line.spine.map((v, i) => v - [0, 0, 0.3, 0.7, 0.7][i] * air) }); lean(b, shed * off * (1 - u));
    b.arm.l.protraction = line.protraction - 7 * off * (1 - s5(Math.min(1, u * 1.3))); // лопатка снимает предплечье с коврика
    let error;
    for (let i = 0; i < 2; i++) {
      error = settle(b, { arms: [{ s: 'r', p: E, far, w: 1 }], knees: [{ s: 'l', p: flip(knee.K), w: 1 }], x: x * u, sway, at: [knee.K.z, E.z] });
      arm('r', 0);
    }
    const a = arm('l', u), stood = legMix(b, 'l', spotOf('l', knee), null, 0), l = legWay(b, 'r', spotOf('r', knee), free.leg, u, { clear: 0.006 * Math.min(1, u * 12), slow: 1.8 });
    return { error, a, l, stood };
  };
  b.pitch = 104; b.hipsAt(V(0, 0.47, knee.K.z));
  for (let i = 0; i < 4; i++) pose(0, 0, 0);
  x = overLine(b, (v) => { x = v; pose(1); }, E.clone().lerp(W, 0.5), flip(knee.K).add(V(0, 0, -0.12)), { limit }, log);
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const r = pose(u), w = b.world();
    log(`${u}: корпус ${b.pitch.toFixed(1)}°, плечи ${say(b.joint('upper_arm_r', w))} | ${say(b.joint('upper_arm_l', w))}, таз ${say(b.hips(w))}, локоть справа мимо ${(b.joint('forearm_r', w).distanceTo(E) * 1000).toFixed(1)} мм, левая рука ${r.a.bend.toFixed(0)}° (не достаёт ${r.a.miss.toFixed(1)}) ${say(b.joint('hand_l', w))}, нога ${r.l.knee.toFixed(0)}° ${say(b.joint('foot_r', w))} над ковриком ${above(b, 'r').toFixed(0)} мм, ошибка ${r.error.toFixed(1)}, опорное колено ${say(b.joint('shin_l', w))}`);
  }
  return { b, pose, E, W, knee };
}

/** Рука отдельно от коврика: ниже самой низкой точки кисти, мм. */
export const handOver = (b, s, floor = F) => (b.gap(b.patch('кисть ' + s, new RegExp(`^(hand|index|middle|ring|little|thumb).*_${s}$`)), Y, floor) * 1000);

// ---------- «медведь»: ладони и носки, колени на весу ----------
export const BEAR = { spine: [1, 1, 1, 0, 0], neck: [-2, -3, -3], protraction: 7, elevation: -3 };
/**
 * Упор на ладонях и носках, колени под тазом и чуть выше коврика. hand и foot — ладони и носки от середины, base — от коленей до ладоней, sole — наклон подошвы, °.
 * set({ x, roll, hover, lead, arms, legs, line }): hover — кожа колена над ковриком, м; lead — плечи впереди ладоней; arms и legs — доли веса { r, l }.
 * arm(s, k, free) и leg(s, k, free) — рука и нога от опоры (0) до свободного положения (1), как armMix и legMix; tap(s, k) — ладонь идёт к другому плечу.
 */
export function bear(fig, log, { base = 0.48, hand = 0.17, foot = 0.1, bend = 3, sole = 76, yaw = 5, toeOut = 4 } = {}) {
  const b = new Body(fig), hands = twoHands(fig, log), palm = palmDown(hands.H, { x: hand, z: base / 2, yaw }), far = armSpan(fig, bend), pole = elbowBack(90, 25);
  const own = { x: foot, floor: F, yaw: toeOut }, probe = tiptoe(fig, { ...own, z: 0 }), toe = tiptoe(fig, { ...own, z: -base / 2 - 0.398 - probe.on(sole).p.z }), on = toe.on(sole);
  const spot = Object.fromEntries(SIDES.map((s) => [s, { p: side(s, on.p), q: sideQ(s, on.q), toes: sideQ(s, on.toes) }]));
  const front = Object.fromEntries(SIDES.map((s) => [s, b.patch('колено ' + s, new RegExp(`^(shin|thigh)(_ease\d)?_${s}`), (p, n) => n[2] > 0.1 && p[1] > 0.3 && p[1] < 0.52)]));
  const over = (s, w) => b.gap(front[s], Y, F, w), P = (s) => side(s, palm.p);
  let skin = 0.045; // от оси колена до кожи под ним
  const arm = (s, k = 0, free = null) => armMix(b, s, hands, palm, pole, free, k), leg = (s, k = 0, free = null, more) => legWay(b, s, spot[s], free, k, { clear: 0.006, ...more });
  const set = ({ x = 0, roll = 0, turn = 0, hover = 0.03, lead = 0, arms = { r: 1, l: 1 }, legs = { r: 1, l: 1 }, line = BEAR } = {}) => {
    shape(b, line); b.roll = roll; b.yaw = turn;
    const mean = (o, f) => (o.r * f('r') + o.l * f('l')) / (o.r + o.l), stand = SIDES.filter((s) => legs[s] > 0);
    const put = ([p, y, z]) => { b.pitch = p; b.shift.y = y / 100; b.shift.z = z / 100; b.shift.x += x - b.hips().x; };
    let m;
    for (let i = 0; i < 3; i++) {
      m = minimize([b.pitch, b.shift.y * 100, b.shift.z * 100], (v) => {
        put(v); for (const s of stand) leg(s);
        const w = b.world(), S = { r: b.joint('upper_arm_r', w), l: b.joint('upper_arm_l', w) };
        return [(mean(arms, (s) => S[s].distanceTo(P(s))) - far) * 1000, (mean(arms, (s) => S[s].z) - palm.p.z - lead) * 1000, (mean(legs, (s) => (legs[s] ? b.joint('shin_' + s, w).y : 0)) - F - skin - hover) * 1000];
      }, [], { iters: 20, h: 1e-3 });
      put(m.x); for (const s of stand) leg(s);
      for (const s of SIDES) if (arms[s] > 0) arm(s);
      const w = b.world(); skin += hover - mean(legs, (s) => (legs[s] ? over(s, w) : 0));
    }
    return Math.sqrt(m.cost);
  };
  b.pitch = 88; b.hipsAt(V(0, 0.5, -base / 2));
  b.setArms({ flexion: 85, abduction: 6, elbow: 6, supination: -120 });
  set();
  const tell = (what = '') => { const w = b.world(), j = (n) => say(b.joint(n, w)); return `${what}: корпус ${b.pitch.toFixed(1)}°, таз ${say(b.hips(w))}, плечи ${j('upper_arm_r')} | ${j('upper_arm_l')}, колени ${j('shin_r')} | ${j('shin_l')}, над ковриком ${SIDES.map((s) => cm(over(s, w))).join(' | ')} см, голеностопы ${j('foot_r')} | ${j('foot_l')}, запястья ${SIDES.map((s) => wristOf(b, s).map((v) => v.toFixed(0)).join('/')).join(' | ')}, центр тяжести ${say(b.com([], w))}`; };
  return { b, set, arm, leg, palm, toe, spot, hands, pole, tell, over };
}
/**
 * Ладонь ложится на другое плечо. chest — ось груди, в которой она держится. Для правой руки: n — от кожи плеча к кисти, dir — куда пальцы (в мире, когда корпус стоит),
 * at — где середина ладони от плечевого сустава. Возвращает tap(s, k): 0 — ладонь на полу, 1 — на плече.
 */
export function shoulderTap(T, log, { n = V(-0.12, -0.2, 1), dir = V(0.86, 0.5, -0.05), at = V(0.0, 0, 0), pole = V(-0.55, -1, 0.25), press = 0.001, bulge = 0.05, up = 0.06 } = {}) {
  const { b, hands, palm } = T, N = n.clone().normalize(), D = dir.clone().addScaledVector(N, -dir.dot(N)).normalize(), chest = b.id('spine_05'), M0 = b.world()[chest].clone().invert(), q1 = hands.soft.turn(N, D);
  const back = turnOf(M0).multiply(q1), S0 = b.joint('upper_arm_l'), on = (h) => S0.clone().add(at).addScaledVector(D, -0.075).addScaledVector(N, h), local = V(0, 0, 0);
  /** Кисть — в осях груди; для левой руки — отражение. */
  const place = (s) => { const w = b.world()[chest], p = side(s, local).clone().applyMatrix4(w), q = turnOf(w).multiply(sideQ(s, back)); return { p, q }; };
  const tap = (s, k) => {
    b.fingers[s] = hands.between(k);
    if (k <= 0) return T.arm(s);
    const e = place(s), g = side(s, e.p), qe = sideQ(s, e.q), q = palm.q.clone().slerp(qe, k);
    const p = (S) => { const o = side(s, S), a = palm.p.clone().sub(o), c = g.clone().sub(o), l = lerp(a.length(), c.length(), k) - up * (4 * k * (1 - k)) ** 0.6; return side(s, o.clone().addScaledVector(arc(a, c, k), l).add(V(0, 0, bulge * (4 * k * (1 - k)) ** 1.5))); };
    return armTo(b, s, { p, q: sideQ(s, q), pole: side(s, arc(T.pole, pole, k)) }, { straight: -8 });
  };
  // как далеко от сустава ладонь касается кожи плеча
  const part = b.patch('плечо l', /^(upper_arm(_ease\d)?_l|spine_0[45]|clavicle_l|scapula_l)$/), hand = b.patch('ладонь r', /^(hand|(index|middle|ring|little)_0[123])_r$/), skin = skinOf(b, part, b.world(), 0.06);
  const gap = (h) => { local.copy(on(h)).applyMatrix4(M0); tap('r', 1); const S = b.surface(hand); let m = Infinity; for (let i = 0; i < S.length; i += 3) m = Math.min(m, skin(S[i], S[i + 1], S[i + 2])); return m; };
  let lo = 0.02, hi = 0.2;
  for (let i = 0; i < 24; i++) { const h = (lo + hi) / 2; if (gap(h) > -press) hi = h; else lo = h; }
  const r = tap('r', 1);
  log(`ладонь на плече: от сустава ${cm(hi)} см, зазор ${(gap(hi) * 1000).toFixed(1)} мм, локоть ${r.bend.toFixed(0)}° ${say(b.joint('forearm_r'))}, не достаёт ${r.miss.toFixed(1)}, предплечье ${r.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}`);
  T.arm('r');
  return tap;
}
export { F, FLAT, SHIN, SIDES, THIGH, V, X, Y, aside, elbowBack, flip, flipQ, legMix, legSpan, other, rad, root, shape, side, sideQ, spin, twoHands, wristOf };
