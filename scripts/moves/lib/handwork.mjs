// Кисти и предплечья: рычаг в опущенной руке, предплечье на опоре, которое только поворачивается, гибкий стержень и ритм удержаний.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, tempo } from './kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo, facing, spin } from './body.mjs';
import { onThigh, stand } from './base.mjs';
import { cycle } from './cycle.mjs';
import { SOFT } from './gait.mjs';
import { gripFor } from './grip.mjs';
import { onLap, turnHand, wristOf } from './wrists-lap.mjs';

/** Только с правой стороны. */
export const right = (levels) => Object.fromEntries(Object.entries(levels).map(([k, v]) => [k + '@r', v]));
/** Обычный повтор: цикл начинается наверху — это кадр для картинки. */
export const LIFTS = [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }];
/** Удержание: стоит, потом выход из позы и вход обратно. */
export const HOLD = [{ id: 'hold', dur: 4 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }];
/** Дыхание во время удержания: 0…1…0, dur — сколько оно длится; два вдоха за удержание. */
export const breath = (t, dur = 4, times = 2) => (t < dur ? (1 - Math.cos((2 * Math.PI * times * t) / dur)) / 2 : 0);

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

// ---------- гибкий стержень ----------
/** Размеры стержня: радиус, длина, от середины до середины кулака, м. */
export const FLEX = { kind: 'flexbar', r: 0.0175, long: 0.305, half: 0.105 };
/** Направление v после переноса вдоль стержня от конца с осью from к концу с осью to, без поворота вокруг самого стержня. */
export const carried = (v, from, to) => v.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(from, to));

/**
 * Гибкий стержень на коленях: левая рука неподвижно держит один конец, правая кисть гнётся и скручивает его. up — ладони вверх; range — [внизу, наверху]: сгиб правой кисти к ладони, °;
 * still — на какой доле этого пути стоит левая кисть, share — насколько правая рукоять отклоняется вслед за стержнем. Внизу стержень прямой и не скручен.
 */
export function flexLap(fig, log, { up, lap, range, slant = 10, still = 0.4, share = 0.65, rhythm, levels }) {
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
  const l = b.hand('l'), xl = l.dir.clone().multiplyScalar(out), r0 = b.hand('r'), yl = carried(r0.palm, r0.dir.clone().multiplyScalar(-out), xl), far = frameOf(l.hold, xl, yl);
  let last = rest;
  const pose = (u) => {
    const q = L.hand(lerp(...range, u));
    let to = last;
    for (let i = 0; i < 5; i++) { turnHand(b, swing(right, to).multiply(q)); to = rest.clone().lerp(b.hand('r').hold.clone().sub(l.hold).normalize(), share).normalize(); }
    last = to;
    const h = b.hand('r');
    return { at: { r: h.hold.clone(), l: l.hold }, tracks: { flexR: frameOf(h.hold, h.dir.clone().multiplyScalar(out), h.palm), flexL: far } };
  };
  for (const [u, name] of [[0, 'внизу'], [0.5, 'на полпути'], [1, 'наверху']]) {
    pose(u);
    const h = b.hand('r'), x = h.dir.clone().multiplyScalar(out), y = carried(h.palm, x.clone().negate(), xl), turn = deg(Math.atan2(y.clone().cross(yl).dot(xl), y.dot(yl)));
    log(`${name}: правый кулак ${h.hold.toArray().map(cm).join(' ')}, левый ${l.hold.toArray().map(cm).join(' ')}, между ними ${cm(h.hold.distanceTo(l.hold))} см, стержень скручен на ${turn.toFixed(0)}°, изгиб у правого ${deg(x.angleTo(h.hold.clone().sub(l.hold))).toFixed(0)}°, у левого ${deg(xl.angleTo(l.hold.clone().sub(h.hold))).toFixed(0)}°, кисть [к ладони, к мизинцу, скручена] ${wristOf(b).map((v) => v.toFixed(0)).join(' ')}°`);
  }
  return cycle(b, log, { rhythm, pose, levels, gear: () => [FLEX, BENCH], warm: false });
}

export { SIDES, X, Y, Z, V, along, at, cm, deg, elbowTo, lerp, onLap, rad, round, spin, tempo, turnHand };
