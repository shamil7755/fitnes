// Кисти и предплечья: рычаг в опущенной руке, предплечье на опоре, которое только поворачивается, гибкий стержень и ритм удержаний.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, tempo } from './kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo, facing, spin } from './body.mjs';
import { onThigh, stand } from './base.mjs';
import { cycle } from './cycle.mjs';
import { SOFT } from './gait.mjs';
import { gripFor } from './grip.mjs';
import { openHand, planted } from './hands.mjs';
import { onKnees } from './prone.mjs';
import { onLap, turnHand, wristOf } from './wrists-lap.mjs';
import { handTurn } from './wrists2-hold.mjs';

/** Только с правой стороны. */
export const right = (levels) => Object.fromEntries(Object.entries(levels).map(([k, v]) => [k + '@r', v]));
/** Обычный повтор: цикл начинается наверху — это кадр для картинки. */
export const LIFTS = [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }];
/** Удержание: стоит, потом выход из позы и вход обратно. */
export const HOLD = [{ id: 'hold', dur: 4 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }];
/** Дыхание во время удержания: 0…1…0, dur — сколько оно длится; два вдоха за удержание. */
export const breath = (t, dur = 4, times = 2) => (t < dur ? (1 - Math.cos((2 * Math.PI * times * t) / dur)) / 2 : 0);

/** Плавный ход отрезка: k от 0 до 1. */
export const smooth = (k) => { const x = Math.min(1, Math.max(0, k)); return x * x * x * (10 - 15 * x + 6 * x * x); };

/** Стойка: стопы на ширине таза, корпус прямой. */
export const STANCE = { feet: { x: 0.125, z: 0, yaw: 10 }, hip: 0.872, lean: 1, spine: [0, 0, 0, 0, 0], neck: 0 };

/** Свободная рука просто висит. */
export function loose(b, s = 'l') {
  b.fingers[s] = SOFT;
  b.aim(s, { u: V(s === 'r' ? -0.14 : 0.14, -1, 0.03).normalize(), m: V(s === 'r' ? 0.35 : -0.35, 0, 1), bend: 14, twist: -8 });
}

/**
 * Рука опущена вдоль тела, ладонь к бедру; почти прямая рука у этой фигуры согнута на 16°. side, fore — плечо в сторону и вперёд, bend — угол между плечом и предплечьем, °.
 * Кисть стоит так, что отклоняется ровно в плоскости yz: снаряд в ней ходит вперёд-назад, а не вбок. Возвращает руку (Body.hand).
 */
export function armDown(b, { side = 0.17, fore = -0.1, bend = 16.5, palm = X } = {}, log) {
  const u = V(-side, -1, fore).normalize(), m = Z.clone().addScaledVector(u, -u.z).normalize(), f = u.clone().multiplyScalar(Math.cos(rad(bend))).addScaledVector(m, Math.sin(rad(bend))), axle = V(0, 0, 0);
  Object.assign(b.arm.r, { protraction: 0, elevation: -2 });
  b.aim('r', { u, m, bend, twist: 0 });
  let r;
  for (let i = 0; i < 3; i++) r = b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), u), along(h.wrist.clone().sub(h.elbow).normalize(), f), along(axle.copy(Z).transformDirection(h.m), palm), h.a.deviation * 2], { stiff: 0.2 });
  b.arm.r.deviation = 0;
  const h = b.hand('r');
  log?.(`рука опущена: ошибка ${r.error.toFixed(2)}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, рукоять ${h.hold.toArray().map(cm).join(' ')}, при прямой кисти конец у большого пальца под ${deg(Math.asin(-h.dir.y)).toFixed(0)}° к полу, ${b.text()}`);
  return h;
}

/**
 * Рычаг в опущенной руке: гантель с блинами на одном конце или кувалда. Стоя, работает только кисть: она отклоняется в сторону большого пальца или мизинца.
 * range — [внизу, наверху]: отклонение кисти, ° (плюс — к мизинцу); toe — конец рукояти, где груз: −1 — у большого пальца, 1 — у мизинца; load — [доля веса тела, от кулака до груза, м].
 */
export function lever(fig, log, { b, range, toe, load, rhythm, levels, gear, arm, neck = 0, lean = 1 }) {
  b.neck = {};
  const at0 = V(-0.27, 0.8, toe < 0 ? 0.25 : -0.2);
  stand(b, { ...STANCE, neck, lean, load: [[load[0], at0]] }, log);
  loose(b);
  armDown(b, arm, log);
  const hold = rhythm.phases.find((p) => p.id === 'hold'), rest = [...STANCE.spine];
  const pose = (u, t = 0) => {
    const k = hold ? 0.45 * breath(t, hold.to) : 0;
    b.spine.flexion = rest.map((v, i) => (i > 1 ? v - k : v));
    b.arm.r.deviation = lerp(...range, u);
    const h = b.hand('r');
    return { at: { r: h.hold }, tracks: {} };
  };
  for (const [u, name] of [[0, 'внизу'], [1, 'наверху']]) {
    pose(u);
    const h = b.hand('r'), tip = h.dir.clone().multiplyScalar(toe), end = h.hold.clone().addScaledVector(tip, load[1]);
    log(`${name}: конец с грузом под ${deg(Math.asin(tip.y)).toFixed(0)}° к полу, сам груз ${end.toArray().map(cm).join(' ')}, кулак ${h.hold.toArray().map(cm).join(' ')}`);
  }
  return cycle(b, log, { rhythm, pose, levels, gear: (frames) => gear(b, frames), grips: 'r', warm: false });
}

/** Поворот кисти сейчас (мир). */
export const turnOf = ({ m }) => new THREE.Quaternion().setFromRotationMatrix(m);
/** Точка и поворот для tracks: x — ось, y — направление поперёк неё. */
export function frameOf(p, x, y) {
  const a = x.clone().normalize(), b = y.clone().addScaledVector(a, -y.dot(a)).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, a.clone().cross(b)));
  return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
}

/**
 * Дыхание, при котором руки остаются на своих местах: грудь поднимается, а кисти и локти стоят, где стояли. Вызывать, когда поза готова; возвращает breathe(k), k — 0…1, насколько полон вдох.
 * amount — на сколько ° разгибается каждый из трёх верхних суставов спины. Кисть после этого можно повернуть отдельно (turnHand).
 */
export function breathing(b, { amount = 0.45, sides = SIDES } = {}) {
  const spine = [...b.spine.flexion], was = sides.map((s) => { const h = b.hand(s); return { s, wrist: h.wrist, elbow: h.elbow, q: turnOf(h), arm: { ...b.arm[s] } }; });
  return (k) => {
    b.spine.flexion = spine.map((v, i) => (i > 1 ? v - amount * k : v));
    for (const { s, wrist, elbow, q, arm } of was) {
      b.arm[s] = { ...arm, quat: arm.quat.clone() };
      b.reach(s, (h) => [at(h.wrist, wrist), at(h.elbow, elbow, 300), facing(h.m, q, 20)], { calm: 0.001 });
      b.plant(s, q);
    }
  };
}

// ---------- сидя на краю скамьи, предплечья на бёдрах ----------
const SEAT = 0.43, FRONT = 0.1;
export const BENCH = { kind: 'bench', top: SEAT, width: 0.28, length: 1.1, thick: 0.08, from: -0.55, alone: true, at: [0, round(FRONT - 0.14), 90] };
export const LAP = { seat: SEAT, front: FRONT, feet: { x: 0.22, z: 0.42, yaw: 13 }, spine: [4, 5, 5, 5, 4], neck: [-6, -6, -6] };
/** Правое предплечье лежит на своём бедре (см. onLap), левая ладонь — на втором. */
export function oneArm(b, lap, log) {
  const L = onLap(b, { ...LAP, ...lap }, log);
  onThigh(b, 'l', { k: 0.72, up: V(0.15, 1, 0), pole: V(1, 0.1, -0.6), slant: 0 }, log);
  return L;
}

// ---------- на коленях, предплечье на скамье, большой палец вверх ----------
/** Скамья поперёк и посадка на коленях за ней — как у сгибаний запястий на скамье. */
export const KNEEL = { mat: 0.012, thigh: 38, lean: 34, half: 0.12, spine: [3, 4, 5, 5, 4], neck: [-8, -8, -8], bench: { top: 0.43, width: 0.28, length: 1.1, thick: 0.08 }, girdle: { protraction: 8, elevation: 2 } };

/**
 * Встать на колени за скамьёй и положить на неё правое предплечье ребром: ладонь смотрит внутрь, большой палец вверх, кисть за дальним краем. Левая ладонь лежит на скамье.
 * wrist — [x сустава кисти, на сколько он дальше края]; elbow — x локтя; slope — наклон предплечья к полу, °; slant — насколько наискось рукоять в кулаке; press — насколько предплечье вдавлено, м; left — где левая ладонь [x, от дальнего края].
 */
export function onEdge(b, { mat, thigh, lean, spine, neck, half, bench, girdle, wrist, elbow, slope, slant, press = 0.006, left = [0.2, 0.17] }, log) {
  const { fig } = b, L1 = b.rig.joints[b.id('forearm_r')].offset.length(), L2 = b.joint('forearm_r').distanceTo(b.joint('hand_r')), arm = b.patch('ребро предплечья', /^(forearm|radius)(_ease\d)?_r$/);
  const side = (wrist[0] - elbow) / L2, down = Math.sin(rad(slope)), dir = V(-side, -down, Math.sqrt(1 - side * side - down * down)), palm = Y.clone().cross(dir).normalize(), up = dir.clone().cross(palm).normalize();
  const q = handTurn(b, up.clone().multiplyScalar(-Math.cos(rad(slant))).addScaledVector(dir, -Math.sin(rad(slant))), palm), kneel = onKnees(b, { floor: mat, half });
  b.pitch = lean; b.spine = { flexion: spine }; b.neck = { flexion: neck };
  for (const s of SIDES) Object.assign(b.arm[s], girdle);
  kneel.set(-thigh);
  let y = bench.top + 0.05, far = 0.4, W, E, gaps, r;
  for (let i = 0; i < 8; i++) {
    const S = b.joint('upper_arm_r');
    E = V(-elbow, y + L2 * down, 0);
    E.z = S.z + Math.sqrt(Math.max(1e-4, L1 * L1 - (E.x - S.x) ** 2 - (E.y - S.y) ** 2)); // плечо ровно дотягивается до локтя
    W = E.clone().addScaledVector(dir, L2);
    far = W.z - wrist[1];
    if (!i) b.aim('r', { u: E.clone().sub(S).normalize(), m: dir, bend: 80, twist: 0 });
    r = b.reach('r', (h) => [at(h.wrist, W), at(h.elbow, E, 300), facing(h.m, q, 20)]);
    const A = b.surface(arm), v = V(0, 0, 0);
    gaps = Array(12).fill(Infinity);
    for (let k = 0; k < A.length; k += 3) {
      const t = Math.floor(v.set(A[k], A[k + 1], A[k + 2]).sub(E).dot(dir) / L2 * 10) + 1;
      if (t >= 0 && t < 12 && A[k + 2] < far - 0.012 && A[k + 2] > far - bench.width + 0.012) gaps[t] = Math.min(gaps[t], A[k + 1] - bench.top);
    }
    y -= Math.min(...gaps) + press;
  }
  // левая рука опирается ладонью
  const flat = openHand(fig, { spread: 4 }), p = V(left[0], bench.top + flat.lift - 0.004, far - left[1]), pole = V(0.8, 0.1, -1), qr = flat.turn(Y, V(0.75, 0, 1));
  b.fingers.l = flat.fingers;
  b.aimAt('l', p, pole, -90);
  let l;
  for (let i = 0; i < 4; i++) l = planted(b, 'l', { p, q: new THREE.Quaternion(qr.x, -qr.y, -qr.z, qr.w), pole, wrist: -70 });
  const h = b.hand('r');
  log?.(`на коленях: плечи ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')} (ошибка ${r.error.toFixed(2)}), рукоять ${h.hold.toArray().map(cm).join(' ')}, направление ${h.dir.toArray().map((v) => v.toFixed(2)).join(' ')}, скамья по z от ${cm(far - bench.width)} до ${cm(far)}, центр тяжести z ${cm(b.com().z)}, ${b.text()}`);
  log?.(`предплечье над скамьёй, мм, от локтя к кисти: ${gaps.map((g) => (g * 1000).toFixed(0)).join(' ')}; левая рука: ошибка ${l.error.toFixed(1)}, доворот ${l.tilt.toFixed(0)}°, ${b.text('l')}`);
  return { far, gear: [{ kind: 'bench', ...bench, from: -bench.length / 2, alone: true, at: [0, round(far - bench.width / 2), 90] }, { kind: 'mat', width: 0.6, length: round(far - bench.width / 2 + 0.52), thick: mat, z: round((far - bench.width / 2 - 0.6) / 2) }] };
}

// ---------- гибкий стержень ----------
/** Размеры стержня: радиус, длина, от середины до середины кулака, м. */
export const FLEX = { kind: 'flexbar', r: 0.0175, long: 0.305, half: 0.105 };
/** Направление v после переноса вдоль стержня от конца с осью from к концу с осью to, без поворота вокруг самого стержня. */
export const carried = (v, from, to) => v.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(from, to));

/**
 * Гибкий стержень на коленях: левая рука неподвижно держит один конец, правая кисть гнётся и скручивает его. up — ладони вверх; range — [внизу, наверху]: сгиб правой кисти к ладони, °;
 * still — на какой доле этого пути стоит левая кисть; share и give — насколько правая и левая рукояти отклоняются вслед за стержнем: резина упругая, и кулаки ей чуть уступают. Внизу стержень прямой и не скручен.
 */
export function flexLap(fig, log, { up, lap, range, slant = 10, still = 0.4, share = 0.65, give = 0.5, rhythm, levels }) {
  const b = new Body(fig, { ...gripFor(fig, FLEX.r, slant, log), slant }), out = up ? -1 : 1, right = X.clone().negate();
  const L = onLap(b, { ...LAP, feet: { x: 0.12, z: 0.42, yaw: 5 }, up, ...lap }, log);
  turnHand(b, L.hand(lerp(...range, still)));
  b.mirror('r', ['arm']);
  const left = turnOf(b.hand('l')), swing = (from, to) => new THREE.Quaternion().setFromUnitVectors(from, to);
  let rest = right.clone();
  for (let i = 0; i < 6; i++) { // внизу обе рукояти смотрят вдоль прямого стержня
    b.plant('l', swing(X, rest.clone().negate()).multiply(left));
    turnHand(b, swing(right, rest).multiply(L.hand(range[0])));
    rest = b.hand('r').hold.clone().sub(b.hand('l').hold).normalize();
  }
  const l0 = b.hand('l'), r0 = b.hand('r'), rib = carried(r0.palm, r0.dir.clone().multiplyScalar(-out), l0.dir.clone().multiplyScalar(out)).applyQuaternion(turnOf(l0).invert()); // ребро стержня в левом кулаке
  const hold = () => { const l = b.hand('l'), x = l.dir.clone().multiplyScalar(out); return { l, x, y: rib.clone().applyQuaternion(turnOf(l)) }; };
  let last = [rest, rest];
  const pose = (u) => {
    const q = L.hand(lerp(...range, u));
    let [to, back] = last;
    for (let i = 0; i < 8; i++) {
      turnHand(b, swing(right, to).multiply(q));
      b.plant('l', swing(X, back.clone().negate()).multiply(left));
      const chord = b.hand('r').hold.clone().sub(b.hand('l').hold).normalize();
      to = rest.clone().lerp(chord, share).normalize(); back = rest.clone().lerp(chord, give).normalize();
    }
    last = [to, back];
    const h = b.hand('r'), { l, x, y } = hold();
    return { at: { r: h.hold.clone(), l: l.hold.clone() }, tracks: { flexR: frameOf(h.hold, h.dir.clone().multiplyScalar(out), h.palm), flexL: frameOf(l.hold, x, y) } };
  };
  for (const [u, name] of [[0, 'внизу'], [0.5, 'на полпути'], [1, 'наверху']]) {
    pose(u); pose(u);
    const h = b.hand('r'), { l, x: xl, y: yl } = hold(), x = h.dir.clone().multiplyScalar(out), y = carried(h.palm, x.clone().negate(), xl), turn = deg(Math.atan2(y.clone().cross(yl).dot(xl), y.dot(yl)));
    log(`${name}: правый кулак ${h.hold.toArray().map(cm).join(' ')}, левый ${l.hold.toArray().map(cm).join(' ')}, между ними ${cm(h.hold.distanceTo(l.hold))} см, стержень скручен на ${turn.toFixed(0)}°, изгиб у правого ${deg(x.angleTo(h.hold.clone().sub(l.hold))).toFixed(0)}°, у левого ${deg(xl.angleTo(l.hold.clone().sub(h.hold))).toFixed(0)}°, кисть [к ладони, к мизинцу, скручена] ${wristOf(b).map((v) => v.toFixed(0)).join(' ')}°`);
  }
  return cycle(b, log, { rhythm, pose, levels, gear: () => [FLEX, BENCH], warm: false });
}

/** Углы пальцев между a и c: k = 0 — a. */
export const blend = (a, c, k) => Object.fromEntries(Object.keys({ ...a, ...c }).map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n] ?? {}), ...Object.keys(c[n] ?? {})])].map((e) => [e, lerp(a[n]?.[e] ?? 0, c[n]?.[e] ?? 0, k)]))]));
/**
 * Свободная левая рука помогает вставать: внизу ладонь лежит на своём бедре у колена, потом отпускает его и повисает. Вызывать в нижней позе.
 * k — где лежит середина ладони (0 — таз, 1 — колено), up — с какой стороны бедра, dir — куда смотрят пальцы, pole — куда смотрит локоть, hang — висящая рука (для Body.aim).
 * Возвращает put(w, from): w = 0 — на бедре, 1 — висит; ответ — ошибка подбора, мм. from — рука, запомненная через put.lay(): выше этой точки до бедра уже не дотянуться,
 * и углы меняются от неё к висящей руке. Так плечо, предплечье и кисть поворачиваются плавно.
 */
export function offKnee(b, { k = 0.92, up = V(0.35, 1, 0), dir = V(-0.6, 0, 0.8), pole = V(1, 0.25, -0.9), hang, curl = [12, 18, 12], press = 0.006 }, log) {
  const H = openHand(b.fig, { spread: 4, curl }), hip = b.joint('thigh_l'), d = b.joint('shin_l').sub(hip), c = hip.clone().addScaledVector(d, k), scale = V(1, 1, 1), M = new THREE.Matrix4();
  d.normalize();
  const n = up.clone().addScaledVector(d, -up.dot(d)).normalize(), P = b.surface(b.patch('leg_l', /^(thigh|shin)(_ease\d)?_l/)), v = V(0, 0, 0);
  let far = 0;
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(c); if (Math.abs(v.dot(d)) < 0.04 && v.clone().addScaledVector(n, -v.dot(n)).addScaledVector(d, -v.dot(d)).length() < 0.025) far = Math.max(far, v.dot(n)); }
  const f = dir.clone().addScaledVector(n, -dir.dot(n)).normalize(), turned = H.turn(V(-n.x, n.y, n.z), V(-f.x, f.y, f.z)), q0 = new THREE.Quaternion(turned.x, -turned.y, -turned.z, turned.w), p0 = c.clone().addScaledVector(n, far + H.lift - press).addScaledVector(f, -0.07);
  const own = b.world()[b.id('thigh_l')].clone().invert().multiply(M.compose(p0, q0, scale)), reach = 0.506, KEYS = ['elbow', 'supination', 'hand', 'deviation'];
  const state = () => ({ ...Object.fromEntries(KEYS.map((e) => [e, b.arm.l[e]])), quat: b.arm.l.quat.clone(), fixed: b.arm.l.fixed?.clone() });
  let was = null, error = 0;
  const lay = () => {
    const p = V(0, 0, 0), q = new THREE.Quaternion();
    b.world()[b.id('thigh_l')].clone().multiply(own).decompose(p, q, scale);
    if (was) Object.assign(b.arm.l, was, { quat: was.quat.clone(), fixed: undefined }); else b.aimAt('l', p, pole, -90);
    const S = b.joint('upper_arm_l'), long = p.distanceTo(S);
    if (long > reach) p.sub(S).multiplyScalar(reach / long).add(S);
    error = b.reach('l', (h) => [at(h.wrist, p), facing(h.m, q, 6), elbowTo(h, pole, 85)], { iters: 60, stiff: 0.05, lim: { hand: [-85, 60] } }).error;
    was = state();
    b.plant('l', q);
    return state();
  };
  const put = (w, from = null) => {
    const knee = from ?? lay();
    b.fingers.l = blend(H.fingers, SOFT, w);
    if (w <= 0 && !from) return error;
    if (hang) { b.aim('l', hang); Object.assign(b.arm.l, { hand: 0, deviation: 0 }); }
    const free = hang ? state() : knee;
    Object.assign(b.arm.l, Object.fromEntries(KEYS.map((e) => [e, lerp(knee[e], free[e], w)])), { quat: knee.quat.clone().slerp(free.quat, w), fixed: knee.fixed.clone().slerp(new THREE.Quaternion(), w) });
    return error;
  };
  log?.(`ладонь на бедре: от оси бедра до кожи ${cm(far)} см, запястье ${p0.toArray().map(cm).join(' ')}, ошибка ${put(0).toFixed(1)}, ${b.text('l')}`);
  return Object.assign(put, { lay });
}

export { SIDES, X, Y, Z, V, along, at, cm, deg, elbowTo, lerp, onLap, rad, round, spin, tempo, turnHand };
