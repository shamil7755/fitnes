// Раскатка мячом на полу: мяч лежит на коврике, часть веса — на нём, остальное держат руки, стопы и колени. Тело едет, мяч катится под ним вдвое медленнее.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, Y, Z, cm, flip, flipQ, sign, xyz } from './body.mjs';
import { footTurn } from './asana-pose.mjs';
import { kneeling } from './base.mjs';
import { sitter } from './calves4-strap.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { dress, openHand } from './hands.mjs';
import { R, play, pressed } from './mobball.mjs';
import { footOnShin } from './quadruped.mjs';
import { F, bisect, mat } from './rollers.mjs';
import { holdHead } from './rollers2.mjs';
import { stacked } from './sidelying.mjs';
import { touches } from './still-stretcha.mjs';
import { legSpan } from './stretch-pose.mjs';
import { keep, legShell, palmOn } from './stretch2-skin.mjs';
import { alongside, lieDown } from './supine.mjs';

export { F, V, Y, bisect, mat };
const UPPER = 0.2708, FORE = 0.2476, THIGH = 0.4223, SHIN = 0.3995;
const BALL = { kind: 'mfrball', r: R };

/** Корпус по двум направлениям в мире: up — от таза к голове, face — куда смотрит грудь. */
export function turned(b, up, face) {
  const y = up.clone().normalize(), z = face.clone().addScaledVector(y, -face.dot(y)).normalize(), e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z), 'YXZ');
  b.yaw = deg(e.y); b.pitch = deg(e.x); b.roll = -deg(e.z);
}

const PARTS = { таз: /^(pelvis|spine_01)/, спина: /^(spine_0[2345]|scapula|clavicle)/, голова: /^(head|neck)/, ...Object.fromEntries(SIDES.flatMap((s) => [['бедро ' + s, `^thigh(_ease\\d)?_${s}$`], ['голень ' + s, `^shin(_ease\\d)?_${s}$`], ['стопа ' + s, `^(foot|toes)_${s}$`], ['локоть ' + s, `^(upper_arm|forearm|radius)(_ease\\d)?_${s}$`], ['кисть ' + s, `^(hand|thumb|index|middle|ring|little)\\w*_${s}$`]].map(([n, re]) => [n, new RegExp(re)]))) };
/** Сколько от частей тела до опоры, мм (минус — вдавлена); далёкие не пишутся. */
export const floorText = (b, plane = F, w = b.world()) => Object.entries(PARTS).map(([n, re]) => [n, b.gap(b.patch('до опоры ' + n, re), Y, plane, w) * 1000]).filter(([, v]) => v < 60).map(([n, v]) => `${n} ${v.toFixed(0)}`).join(', ');
/** Записать в журнал начало каждого отрезка: где тело, сгибы, до опоры, что чего касается. */
export function tell(b, log, M, { plane = F, pairs = [], more = () => '' } = {}) {
  for (const { id, i, t } of M.keys) {
    M.show(i);
    const w = b.world(), v = wristOf;
    log(`${id} ${t.toFixed(1)} с: корпус ${b.pitch.toFixed(0)}/${b.yaw.toFixed(0)}/${b.roll.toFixed(0)}, таз ${xyz(b.hips(w))}, плечи ${xyz(b.joint('upper_arm_r', w))} | ${xyz(b.joint('upper_arm_l', w))}, колени ${SIDES.map((s) => `${xyz(b.joint('shin_' + s, w))} (${(b.leg[s].shin.flexion ?? 0).toFixed(0)}°)`).join(' | ')}, стопы ${SIDES.map((s) => xyz(b.joint('foot_' + s, w))).join(' | ')}, мяч ${xyz(M.road[i].c)}; руки ${SIDES.map((s) => `${b.text(s)}${b.arm[s].fixed ? ` запястье ${v(b, s).map((k) => k.toFixed(0)).join('/')}` : ''}`).join(' | ')}; до коврика, мм: ${floorText(b, plane, w)}${pairs.length ? '; ' + touches(b, pairs) : ''}${more()}`);
  }
}

/**
 * Ладони стоят на полу позади таза, пальцы — к стопам: место по z выбирается по всем кадрам M так, чтобы рука нигде не была длиннее reach. half — ладонь от середины, м.
 * Возвращает arms() — поставить обе руки.
 */
export function palmsBehind(b, M, { half = { r: 0.24, l: 0.24 }, reach = 0.5, yaw = 13, floor = F } = {}) {
  const H = openHand(b.fig, { spread: 3 }), a = rad(yaw), q = H.turn(Y, V(Math.sin(a), 0, Math.cos(a))), P = Object.fromEntries(SIDES.map((s) => [s, V(sign(s) * half[s], floor + H.lift, -Infinity)]));
  dress(b, H);
  for (let i = 0; i < M.N; i += 3) { M.show(i); for (const s of SIDES) { const S = b.joint('upper_arm_' + s), y = S.y - P[s].y, x = S.x - P[s].x; P[s].z = Math.max(P[s].z, S.z - Math.sqrt(Math.max(1e-4, reach * reach - y * y - x * x))); } }
  return () => SIDES.map((s) => armTo(b, s, { p: P[s], q: s === 'r' ? q : flipQ(q), pole: V(sign(s) * 0.3, 0, -1) }));
}

/** Предплечья лежат на коврике ладонями вниз и стоят на месте. half — локоть и запястье от середины, z — где локти, high — локоть над ковриком, м. arms() ставит руки и возвращает, на сколько мм локти мимо. */
export function onElbows(b, { half = [0.185, 0.15], z = 0, high = 0.043 } = {}) {
  const H = openHand(b.fig, { spread: 3 }), E = {}, W = {}, Q = {};
  dress(b, H);
  for (const s of SIDES) {
    const k = sign(s), y = F + H.lift, dx = k * (half[1] - half[0]), d = V(dx, y - F - high, Math.sqrt(FORE ** 2 - (F + high - y) ** 2 - dx * dx));
    E[s] = V(k * half[0], F + high, z); W[s] = E[s].clone().add(d); Q[s] = palmOn(H, s, Y, d.clone().setY(0));
  }
  return { E, W, arms: () => SIDES.map((s) => { armTo(b, s, { p: W[s], q: Q[s], pole: (S) => E[s].clone().sub(S.clone().add(W[s]).multiplyScalar(0.5)) }); return b.joint('forearm_' + s).distanceTo(E[s]) * 1000; }) };
}

/** Правая лодыжка лежит на левом бедре у колена («четвёрка») и ходит вместе с ним. k — где на бедре. Считается один раз в нынешней позе; возвращает cross() — поставить правую ногу. */
export function fourOnThigh(b, log, { k = 0.88, press = 0.003, point = 6 } = {}) {
  const w = b.world(), hip = b.joint('thigh_l', w), knee = b.joint('shin_l', w), th = knee.clone().sub(hip), L = th.length(), inv = w[b.id('thigh_l')].clone().invert();
  th.normalize();
  const front = b.joint('foot_l', w).sub(knee).negate(); front.addScaledVector(th, -front.dot(th)).normalize();
  const out = X.clone().addScaledVector(th, -th.x).addScaledVector(front, -front.x).normalize(), shell = legShell(b, 'l', { face: front, world: w }), lower = b.patch('низ голени r', /^(shin_r|foot_r)$/, (p) => p[1] < 0.12), v = V(0, 0, 0);
  let ankle;
  const cross = () => { const m = b.world()[b.id('thigh_l')], l = b.legTo('r', { p: ankle.p.clone().applyMatrix4(m), q: new THREE.Quaternion(), pole: ankle.pole.clone().transformDirection(m) }); b.leg.r.foot = { dorsiflexion: point }; b.leg.r.toes = {}; return l; };
  const put = (h) => { ankle = { p: hip.clone().addScaledVector(th, k * L).addScaledVector(front, h).applyMatrix4(inv), pole: out.clone().negate().addScaledVector(front, 0.15).transformDirection(inv) }; return cross(); };
  const h = bisect((x) => { put(x); const P = b.surface(lower); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, shell.gap(v.set(P[i], P[i + 1], P[i + 2]))); return m + press; }, 0.05, 0.16), l = put(h);
  log?.(`лодыжка на бедре: ${cm(h)} см от его оси, колено ${l.knee.toFixed(0)}°`);
  return cross;
}

/** Сидя на мяче правой ягодицей, правая лодыжка на левом бедре, ладони сзади. Числа way: [вперёд, наклон корпуса к мячу 0…1]. */
export function seatFour(fig, log, { spot, way, pitch, lean = [10, 5], spine, neck, foot = { x: 0.1, z: 0.5, yaw: 4, y: F, pole: V(0.06, 1, 0.5) }, half, reach = 0.5, levels, place: rug = [0.1, 1.46] }) {
  const b = new Body(fig);
  let cross = null, arms = null;
  const place = (s, air, d) => {
    b.roll = -(lean[0] + lean[1] * s[1]); b.pitch = pitch; b.spine = { flexion: spine.map((v, i) => (i > 2 ? v - 0.5 * air : v)), side_bend: [1, 1, 1, 1, 0] }; b.neck = { flexion: neck.map((v) => v + 0.3 * air), side_bend: 2.5 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -8, elevation: -2 });
    b.shift.add(V(0, d, s[0]).sub(b.hips()));
    const l = b.step('l', foot);
    return cross ? [l, cross()] : [l];
  };
  b.leg.r = { thigh: { flexion: 95, abduction: 30, rotation: 40 }, shin: { flexion: 100 }, foot: {}, toes: {} };
  place([0, 0], 0, 0.17);
  cross = fourOnThigh(b, log);
  const M = pressed(b, { n: Y, plane: F, way, spots: [spot], place, after: () => arms?.(), start: 0.17 });
  arms = palmsBehind(b, M, { half, reach });
  tell(b, log, M, { pairs: ['голень r/бедро l', 'стопа r/бедро l', 'бедро r/корпус'] });
  return play(b, log, way, M, { levels, gear: [BALL, { ...mat(...rug), width: 0.86 }] });
}

/**
 * Сидя, ладони сзади: правая голень лежит на мяче, левая лодыжка — на ней сверху. В остановке таз сидит на коврике, а чтобы катить, ладони чуть приподнимают его, и тело едет вперёд и назад.
 * Числа way: [тело вперёд, стопа на себя 0…1, таз приподнят 0…1]. ankle — [от середины, от таза] голеностопа, over — где левая лодыжка по правой голени, foot — [стопа расслаблена, стопа на себя], °; up — подъём таза, м.
 */
export function calfOnBall(fig, log, { spot, way, pitch = -36, ankle = [0.07, 0.808], over = 0.8, foot = [-20, 14], up = 0.028, half = { r: 0.22, l: 0.22 }, reach = 0.503, levels, place: rug = [0.28, 1.78] }) {
  const b = new Body(fig), sit = sitter(b), low = b.patch('низ голени l', /^(shin(_ease\d)?_l|foot_l)$/, (v) => v[1] < 0.17), top = b.patch('голень и стопа r', /^(shin(_ease\d)?|foot)_r$/);
  footTurn(b, 'r', Y, Z); // подошва считается один раз и при этом ставит ногу
  let seat = 0.1, left = null, arms = null;
  const right = (s, d) => { const l = b.legTo('r', { p: V(-ankle[0], d, ankle[1] + s[0]), q: new THREE.Quaternion(), pole: V(-0.06, 1, 0) }); b.leg.r.foot = { dorsiflexion: lerp(...foot, s[1]) }; b.leg.r.toes = {}; return l; };
  const place = (s, air, d) => {
    b.pitch = pitch + s[0] * 30; b.spine = { flexion: [4, 4, 3, 2 - 0.5 * air, 1 - 0.5 * air] }; b.neck = { flexion: [6, 6, 6 + 0.6 * air] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -8, elevation: -3 });
    b.shift.add(V(0, seat + up * s[2], s[0]).sub(b.hips()));
    const l = right(s, d);
    return left ? [l, left()] : [l];
  };
  b.pitch = pitch; b.spine = { flexion: [4, 4, 3, 2, 1] };
  b.leg.l = { thigh: { flexion: 60 }, shin: { flexion: 20 }, foot: {}, toes: {} };
  sit(() => right([0, 0], 0.1)); seat = b.hips().y;
  // левая лодыжка ложится на правую голень и дальше едет вместе с ней
  const cross = () => {
    const K = b.joint('shin_r'), A = b.joint('foot_r'), put = (h) => { const P = K.clone().lerp(A, over).add(V(0.014, h, 0)), u = b.joint('thigh_l').sub(P).setX(0.25).normalize(); return { p: P, q: footTurn(b, 'l', u, V(0.4, 1, 0.5)) }; };
    const set = (o) => b.legTo('l', { ...o, pole: V(1, 1.1, 0) }), h = bisect((v) => { set(put(v)); return stacked(b, low, top) + 0.004; }, 0.05, 0.17), follow = keep(b, 'shin_r', put(h));
    left = () => set(follow());
    log(`левая лодыжка на ${cm(h)} см выше оси правой голени, колено ${left().knee.toFixed(0)}°`);
  };
  place([0, 0, 0], 0, 0.09); cross();
  const M = pressed(b, { n: Y, plane: F, way, spots: [spot], place, after: () => arms?.(), start: 0.09, gain: 1.4 });
  arms = palmsBehind(b, M, { half, reach });
  tell(b, log, M, { pairs: ['голень l/голень r', 'стопа l/голень r', 'стопа l/стопа r', 'бедро l/бедро r'] });
  return play(b, log, way, M, { levels, gear: [BALL, mat(...rug)] });
}

/** Обе стопы на коврике, колени смотрят вверх и не расходятся. */
export const kneesUp = (foot) => Object.fromEntries(SIDES.map((s) => [s, { ...foot, pole: V(sign(s) * 0.02, 1, 0.35) }]));

/** Лёжа спиной на двух мячах по сторонам позвоночника, таз чуть на весу, ладони держат голову: ноги толкают тело, мячи катятся вдоль спины. Числа way: [к стопам]. */
export function backPair(fig, log, { spots, half, way, pitch = -92, spine = [2, 2, 1, 1, 2], neck = [6, 7, 7], elbows = V(-0.8, 0.1, 1), foot, levels, place: rug = [0.1, 1.8] }) {
  const b = new Body(fig);
  let arms = null;
  const place = (s, air, d) => { b.pitch = pitch; b.spine = { flexion: spine.map((v, i) => (i > 2 ? v - 0.4 * air : v)) }; b.neck = { flexion: neck }; b.shift.add(V(0, d, s[0]).sub(b.hips())); return b.steps(foot); };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 14, elevation: 3 });
  place([0], 0, 0.16);
  arms = holdHead(b, fig, log, { elbows }); arms(200);
  const M = pressed(b, { n: Y, plane: F, way, spots, place, after: () => arms(20), half, axis: X, start: 0.14 });
  tell(b, log, M, { pairs: ['плечо r/голова', 'предплечье r/голова'] });
  return play(b, log, way, M, { levels, gear: [{ kind: 'mfrpair', r: R, half }, mat(...rug)] });
}

/**
 * На правом боку с поворотом к полу, лицом к +x, голова к +z: мяч под передне-боковой частью таза, опора — правое предплечье, левая ладонь и левая стопа; правая нога лежит на коврике.
 * turn — на сколько ° таз повёрнут от ровного бока к полу, twist — ещё поворот каждого позвонка, °. Числа way: [к голове].
 */
export function hipCorner(fig, log, { spot, way, turn = 42, twist = 3.5, side = [0, 0, 0, 1, 1], neck = { flexion: 1, side_bend: 2 }, foot: step = [0.34, -0.22], palm = { at: [0.1, -0.02], yaw: 50 }, turnLeg = 14, high = 0.052, levels, place: rug = [-0.12, 1.9], width = 1.1 }) {
  const b = new Body(fig), H = openHand(fig, { spread: 3 }), arm = b.patch('локоть r', /^(upper_arm|forearm|radius)(_ease\d)?_r$/), leg = b.patch('низ ноги r', /^(shin(_ease\d)?|foot|toes)_r$/), sole = b.patch('подошва l', /^(foot|toes)_l$/);
  dress(b, H); for (const s of SIDES) footTurn(b, s, Y, Z);
  let E = null, W = null, low = 6, foot = null, P = null;
  const q = H.turn(Y, V(Math.cos(rad(12)), 0, Math.sin(rad(12))));
  const body = (k) => {
    const L = V(0, Math.sin(rad(k)), Math.cos(rad(k))), U = Y.clone().addScaledVector(L, -L.y).normalize();
    turned(b, L, V(Math.cos(rad(turn)), 0, 0).addScaledVector(U, -Math.sin(rad(turn))));
  };
  // правая нога прямая и лежит наружным краем: голеностоп настолько ниже таза (a, °), чтобы нога касалась коврика
  const right = (a) => { const h = b.joint('thigh_r'), t = rad(turnLeg), front = V(Math.cos(t), -Math.sin(t), 0), e = V(-0.04, -Math.sin(rad(a)), -Math.cos(rad(a))).normalize(); return b.legTo('r', { p: h.addScaledVector(e, legSpan(fig, 4)), q: footTurn(b, 'r', e.clone().multiplyScalar(-0.82).addScaledVector(front, 0.57), front.clone().multiplyScalar(0.82).addScaledVector(e, 0.57)), pole: front }); };
  const lay = () => { low = bisect((a) => { right(a); return -b.gap(leg, Y, F) - 0.002; }, 0, 22, 18); return right(low); };
  const place = (s, air, d) => {
    b.spine = { side_bend: side, flexion: [1, 1, 1, 1 - 0.4 * air, 1 - 0.4 * air], rotation: -twist }; b.neck = neck;
    Object.assign(b.arm.r, { protraction: 4, elevation: -3 }); Object.assign(b.arm.l, { protraction: 10, elevation: 0 });
    // лопатка идёт за рукой, поэтому корпус и руки ставятся по очереди несколько раз
    for (let i = 0; i < (E ? 3 : 1); i++) { bisect((k) => { body(k); b.shift.add(V(0, d, s[0]).sub(b.hips())); const S = b.joint('upper_arm_r'), h = E ? E.y + Math.sqrt(UPPER ** 2 - Math.min(0.05, (S.x - E.x) ** 2 + (S.z - E.z) ** 2)) : F + high + UPPER; return S.y - h; }, -5, 45, 20); if (E) arms(); }
    const l = [right(low)];
    if (foot) l.push(b.legTo('l', foot));
    return l;
  };
  const arms = () => { armTo(b, 'r', { p: W, q, pole: (S) => E.clone().sub(S.clone().add(W).multiplyScalar(0.5)) }); return armTo(b, 'l', { p: P, q: flipQ(H.turn(Y, V(-Math.sin(rad(palm.yaw)), 0, Math.cos(rad(palm.yaw))))), pole: V(0.3, 0.4, -1) }); };
  place([0], 0, 0.2);
  const settle = () => { const S = b.joint('upper_arm_r'), y = F + H.lift; E = V(S.x, F + high, S.z); W = E.clone().add(V(Math.cos(rad(12)), 0, Math.sin(rad(12))).multiplyScalar(Math.sqrt(FORE ** 2 - (E.y - y) ** 2))).setY(y); const L = b.joint('upper_arm_l'); P = V(L.x + palm.at[0], y, L.z + palm.at[1]); };
  const M0 = pressed(b, { n: Y, plane: F, way: { total: 0.2, at: () => [0], air: () => 0, phases: [] }, spots: [spot], place, start: 0.2 });
  place([0], 0, M0.d[0]); lay(); settle();
  { const h = b.joint('thigh_r'); foot = { q: footTurn(b, 'l', Y, V(1, 0, -0.35)), p: V(h.x + step[0], 0.1, h.z + step[1]), pole: V(0.6, 1, 0.15) }; for (let i = 0; i < 4; i++) { b.legTo('l', foot); foot.p.y -= b.gap(sole, Y, F) + 0.002; } }
  const M = pressed(b, { n: Y, plane: F, way, spots: [spot], place, after: lay, start: M0.d[0] });
  tell(b, log, M, { pairs: ['бедро l/бедро r', 'голень l/бедро r', 'голень l/голень r', 'локоть r/корпус'].slice(0, 3), more: () => `; локоть мимо ${cm(b.joint('forearm_r').distanceTo(E))}, предплечье ${(b.gap(arm, Y, F) * 1000).toFixed(0)}, левая рука не достаёт ${arms().miss.toFixed(0)}` });
  return play(b, log, way, M, { levels, gear: [BALL, { ...mat(...rug), width }] });
}

/** Лицом вниз: нога лежит на коврике расслабленно, колено и носок касаются его. out — на сколько м голеностоп дальше от середины, чем тазобедренный сустав. Наклон стопы считается один раз. */
export function restLeg(b, s, { out = 0.03, knee = 0.054, ankle = 0.052, yaw = 10 } = {}) {
  const foot = b.patch('тыл стопы ' + s, new RegExp(`^(foot|toes)_${s}$`));
  const put = (drop) => {
    const k = sign(s), h = b.joint('thigh_' + s), ky = F + knee, ay = F + ankle, far = Math.sqrt(THIGH ** 2 - (h.y - ky) ** 2) + Math.sqrt(SHIN ** 2 - (ay - ky) ** 2), p = V(h.x + k * out, ay, h.z - Math.sqrt(far * far - out * out)), q = new THREE.Quaternion().setFromAxisAngle(Y, rad(yaw)).multiply(kneeling(b.fig, drop));
    return b.legTo(s, { p, q: s === 'r' ? q : flipQ(q), pole: V(0, -1, 0) });
  };
  b[`_drop_${s}`] ??= bisect((a) => { put(a); return -b.gap(foot, Y, F) - 0.002; }, 10, 70, 18);
  return put(b[`_drop_${s}`]);
}

/**
 * Лёжа на животе на предплечьях: мяч под правой передней стороной таза. Числа way: [на сколько вес ещё на руках 0…1] — 0: тело расслаблено и лежит на мяче, 1: грудь приподнята на предплечьях.
 * up и down — позвоночник (минус — прогиб) и шея приподнятого и расслабленного тела, tip — на сколько ° правая сторона выше, press — [мяч вдавлен, когда вес на руках; когда он на мяче], м.
 */
export function belly(fig, log, { spot, way, pitch = 89, tip = 5, up, down, press = [0.004, 0.011], half = [0.2, 0.15], high = 0.05, levels, place: rug = [-0.64, 2.1] }) {
  const b = new Body(fig), O = onElbows(b, { half, high });
  const mix = (n, u) => down[n].map((v, i) => lerp(v, up[n][i], u));
  const place = (s, air, d) => {
    const u = s[0], a = rad(90 - pitch), t = rad(tip);
    turned(b, V(0, Math.sin(a), Math.cos(a)), V(-Math.sin(t), -Math.cos(t), 0));
    b.spine = { flexion: mix('spine', u).map((v, i) => (i > 1 ? v - 0.5 * air : v)), rotation: tip / 5 }; b.neck = { flexion: mix('neck', u) };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(2, 6, u), elevation: lerp(4, -2, u) });
    // плечи едут за локтями: чем ниже грудь, тем дальше они назад; лопатка идёт за рукой, поэтому корпус и руки — по очереди
    for (let i = 0; i < 4; i++) {
      b.shift.add(V(0, d, 0).sub(b.hips()).setZ(0));
      const S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), dy = S.y - O.E.r.y;
      b.shift.z += O.E.r.z - Math.sqrt(Math.max(0, UPPER ** 2 - dy * dy - 0.015 ** 2)) - S.z;
      O.arms();
    }
    return SIDES.map((s) => restLeg(b, s));
  };
  const M = pressed(b, { n: Y, plane: F, way, spots: [spot], place, soft: (s) => lerp(press[1], press[0], s[0]), start: 0.17 });
  tell(b, log, M, { more: () => `; локти мимо ${O.arms().map((v) => v.toFixed(0)).join(' ')}` });
  return play(b, log, way, M, { levels, gear: [BALL, mat(...rug)] });
}

/** Лёжа на спине, под основанием черепа два мяча в носке: голова лежит на них, медленно поворачивается в стороны, мячи стоят на месте. Числа way: [поворот каждого позвонка шеи, °]. */
export function skullBase(fig, log, { spots, half, way, foot = kneesUp({ x: 0.11, z: 0.42, yaw: 6, y: F }), share = [150, 130, -20], tuck = 3, levels, place: rug = [-0.02, 1.75] }) {
  const b = new Body(fig), L = lieDown(b, F, () => b.steps(foot), { want: { nape: 42 } }, log), hands = alongside(b, F, {}, log), n0 = L.neck, y0 = b.shift.y;
  for (let i = 0; i < 3; i++) hands(80);
  const place = (s, air, d) => {
    b.spine = { flexion: L.spine.map((v, i) => (i > 2 ? v - 0.4 * air : v)) };
    b.neck = { flexion: n0.map((v, i) => v + share[i] * (d - 0.12) + (i === 2 ? tuck : 0)), rotation: s[0] };
    b.shift.y = y0;
    return null;
  };
  const M = pressed(b, { n: Y, plane: F, way, spots, place, after: () => hands(20), half, axis: X, share: 0, start: 0.12, gain: 1.4 });
  tell(b, log, M, { more: () => `; шея ${b.neck.flexion.map((v) => v.toFixed(1)).join(' ')}, поворот ${b.neck.rotation.toFixed(1)}` });
  return play(b, log, way, M, { levels, gear: [{ kind: 'mfrpair', r: R, half }, mat(...rug)] });
}

/**
 * Лицом вниз на предплечьях, «лягушка»: правое бедро отведено и лежит внутренней стороной на мяче, левое колено согнуто и лежит на коврике. Тело едет вбок вдоль правого бедра. Числа way: [вправо].
 * side — на сколько ° правое колено впереди тазобедренного сустава (к голове), bent — сгиб колена, drop — [наклон бедра к колену, наклон голени к стопе], °; left — левая нога: [бедро в сторону, °; сгиб колена, °].
 */
export function innerThigh(fig, log, { spot, way, side = 4, bent = 84, drop = 5, left = [38, 72], sole = [42, 40], half = [0.185, 0.15], high = 0.051, spine, neck, levels, place: rug = [-0.44, 1.86], width = 1.3 }) {
  const b = new Body(fig), O = onElbows(b, { half, high }), inner = b.patch('колено l', /^(thigh|shin)(_ease\d)?_l$/, (p) => p[1] > 0.3 && p[1] < 0.5);
  for (const s of SIDES) footTurn(b, s, Y, Z);
  const thigh = V(-Math.cos(rad(side)) * Math.cos(rad(drop)), -Math.sin(rad(drop)), Math.sin(rad(side)) * Math.cos(rad(drop))), footR = b.patch('стопа и голень r', /^(shin(_ease\d)?|foot|toes)_r$/, (p) => p[1] < 0.2);
  let slope = 6;
  const right = (k = slope) => {
    const back = V(0, -Math.sin(rad(k)), -Math.cos(rad(k))), shin = back.addScaledVector(thigh, -back.dot(thigh)).normalize().multiplyScalar(Math.sin(rad(bent))).addScaledVector(thigh, Math.cos(rad(bent))).normalize();
    const h = b.joint('thigh_r'), K = h.clone().addScaledVector(thigh, THIGH), A = K.clone().addScaledVector(shin, SHIN);
    return b.legTo('r', { p: A, q: footOnShin(fig, h, K, A, sole[0]), toes: footOnShin(fig, h, K, A, sole[0] - 10), pole: K.clone().sub(h.add(A).multiplyScalar(0.5)) });
  };
  // правая стопа лежит внутренним краем на коврике: наклон голени — по коже
  const lay = () => { slope = bisect((k) => { right(k); return -b.gap(footR, Y, F) - 0.002; }, -12, 25, 18); return right(); };
  // левая нога: голеностоп стоит на месте, колено лежит на коврике и чуть скользит за тазом
  let foot = null, ky = 0.056;
  const other = () => {
    const h = b.joint('thigh_l');
    if (!foot) { const a = rad(left[0]), y = F + ky - h.y, f = Math.sqrt(THIGH ** 2 - y * y), K = h.clone().add(V(Math.sin(a) * f, y, -Math.cos(a) * f)), c = rad(left[0] - left[1]); foot = K.clone().add(V(Math.sin(c) * SHIN, 0, -Math.cos(c) * SHIN)); }
    const d = foot.clone().sub(h), D = d.length(), u = d.clone().divideScalar(D), x = (THIGH ** 2 - SHIN ** 2 + D * D) / (2 * D), r = Math.sqrt(Math.max(1e-6, THIGH ** 2 - x * x)), C = h.clone().addScaledVector(u, x), e = Y.clone().cross(u).normalize(), g = u.clone().cross(e);
    if (e.x < 0) e.negate();
    const t = bisect((v) => { const y = C.y + r * (Math.cos(v) * e.y + Math.sin(v) * Math.abs(g.y)); return y - (F + ky); }, -1.4, 1.4, 24), K = C.clone().addScaledVector(e, r * Math.cos(t)).addScaledVector(g.y > 0 ? g : g.negate(), r * Math.sin(t));
    const q = (n) => flipQ(footOnShin(fig, flip(h), flip(K), flip(foot), n));
    return b.legTo('l', { p: foot, q: q(sole[1]), toes: q(sole[1] - 10), pole: K.clone().sub(C) });
  };
  const place = (s, air, d) => {
    b.spine = { flexion: spine.map((v, i) => (i > 2 ? v - 0.4 * air : v)) }; b.neck = { flexion: neck };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: -2 });
    for (let i = 0; i < 3; i++) { b.pitch = bisect((k) => { b.pitch = k; const S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), own = b.joint('upper_arm_l').x - S.x - half[0]; b.shift.x += -s[0] - S.x; b.shift.y += O.E.r.y + Math.sqrt(UPPER ** 2 - (Math.abs(s[0]) + Math.abs(own)) ** 2) - S.y; b.shift.z -= S.z; return b.hips().y - d; }, 55, 100, 20); O.arms(); }
    return [right(), other()];
  };
  place([0], 0, 0.15);
  { const part = b.patch('стопа и голень l', /^(shin(_ease\d)?|foot|toes)_l$/, (p) => p[1] < 0.2); for (let i = 0; i < 4; i++) { foot.y -= b.gap(part, Y, F) + 0.002; other(); } }
  const M = pressed(b, { n: Y, plane: F, way, spots: [spot], place, after: lay, start: 0.15 });
  tell(b, log, M, { pairs: ['голень l/голень r', 'стопа l/голень r', 'бедро r/корпус'], more: () => `; локти мимо ${O.arms().map((v) => v.toFixed(0)).join(' ')}, левое колено над ковриком ${(b.gap(inner, Y, F) * 1000).toFixed(0)}` });
  return play(b, log, way, M, { levels, gear: [BALL, { ...mat(...rug), width }] });
}
