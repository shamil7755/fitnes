// Предплечья лежат на бёдрах, запястья чуть дальше коленей: работают только кисти.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { X, Y, at, cm, facing, spin, toLine } from './body.mjs';
import { sit } from './base.mjs';
import { cycle } from './cycle.mjs';
import { minimize, root } from './solve.mjs';

const CELL = 0.003, LEG = /^(thigh|shin)(_ease\d)?_r$/, ARM = /^(upper_arm|forearm|radius|hand)(_ease\d)?_r$/;

/** Верх ноги как карта высот: height(x, z) — на какой высоте здесь кожа, м (−∞ — ноги нет). */
export function topOf(b, world = b.world()) {
  const { fig } = b, { P } = fig.surface(world), leg = b.patch('leg', LEG), mine = (leg.set ??= new Set(leg.ids)), map = new Map(), key = (i, k) => i * 4096 + k, T = fig.index;
  for (let t = 0; t < T.length; t += 3) {
    const ids = [T[t], T[t + 1], T[t + 2]];
    if (!ids.every((v) => mine.has(v))) continue;
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = ids.flatMap((v) => [P[v * 3] / CELL + 1024, P[v * 3 + 1], P[v * 3 + 2] / CELL + 1024]);
    const det = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(det) < 1e-9) continue;
    for (let x = Math.ceil(Math.min(ax, bx, cx)); x <= Math.max(ax, bx, cx); x++) for (let z = Math.ceil(Math.min(az, bz, cz)); z <= Math.max(az, bz, cz); z++) {
      const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / det, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / det;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const y = ay + (by - ay) * u + (cy - ay) * v, n = key(x, z);
      if (!(map.get(n) > y)) map.set(n, y);
    }
  }
  return (x, z) => map.get(key(Math.round(x / CELL + 1024), Math.round(z / CELL + 1024))) ?? -Infinity;
}

/** Поворот правой кисти: рукоять лежит вдоль axis, ладонь смотрит вдоль palm. */
const handTurn = (b, axis, palm) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(axis, palm, axis.clone().cross(palm))).multiply(b.holds.r.frame.clone().invert());

/**
 * Сесть и положить предплечья на бёдра. up — ладони вверх (иначе вниз); wrist — [x запястья от середины, на сколько сустав кисти дальше передней стороны колена];
 * elbow — x локтя от середины; slope — наклон предплечья к полу, °; press — насколько оно вдавлено в бедро, м.
 * free — у каждой руки своя рукоять: кисть гнётся точно поперёк предплечья, а рукоять лежит в ней на столько ° наискось (большой палец дальше). null — руки на одном грифе.
 * Наклон корпуса подбирается сам: плечо должно ровно дотянуться до локтя.
 */
export function onLap(b, { up = true, seat, front, feet, lean = 32, spine, neck, wrist, elbow, slope, press = 0.007, free = null, girdle = {} }, log) {
  const L1 = b.rig.joints[b.id('forearm_r')].offset.length(), L2 = b.joint('forearm_r').distanceTo(b.joint('hand_r')), arm = b.patch('arm', ARM), leg = b.patch('leg', LEG);
  const side = (wrist[0] - elbow) / L2, down = Math.sin(rad(slope)), dir = V(-side, -down, Math.sqrt(1 - side * side - down * down));
  const over = free === null ? X : Y.clone().cross(dir).normalize(), palm = Y.clone().multiplyScalar(up ? 1 : -1); // кисть поворачивается вокруг over
  const axis = over.clone().multiplyScalar(up ? 1 : -1).applyAxisAngle(Y, rad((up ? 1 : -1) * (free ?? 0)));
  for (const s of ['r', 'l']) Object.assign(b.arm[s], girdle);
  /** Кисть согнута в сторону ладони на turn ° (минус — в сторону тыла); 0 — продолжает предплечье. */
  const hand = (turn) => spin(over, slope + (up ? -turn : turn)).multiply(handTurn(b, axis, palm));
  let y = 0.56, first = true, gaps, W, E, knee;
  const place = (l) => {
    sit(b, { top: seat, z: 0, lean: l, spine, neck, feet, seat: [-0.2, front] });
    const top = topOf(b), P = b.surface(leg), low = b.joint('shin_r').y - 0.02;
    knee = -Infinity; // передняя сторона колена
    for (let i = 0; i < P.length; i += 3) if (P[i + 1] > low) knee = Math.max(knee, P[i + 2]);
    let debt;
    for (let j = 0; j < 4; j++) {
      W = V(-wrist[0], y, knee + wrist[1]);
      E = W.clone().addScaledVector(dir, -L2);
      const u = E.clone().sub(b.joint('upper_arm_r')), move = (debt = u.length() - L1, u.normalize().clone().multiplyScalar(debt));
      b.shift.add(move); // пока наклон корпуса не найден, плечо достаёт до локтя «в долг»
      if (first) { b.aim('r', { u, m: dir, bend: 80, twist: up ? 90 : -90 }); first = false; }
      const q = hand(0);
      b.reach('r', (h) => [at(h.wrist, W), at(h.elbow, E, 300), facing(h.m, q, 20)]);
      // сколько от предплечья до бедра в каждой десятой части его длины, считая от локтя
      const A = b.surface(arm), v = V(0, 0, 0);
      gaps = Array(12).fill(Infinity);
      for (let i = 0; i < A.length; i += 3) {
        const k = Math.floor(v.set(A[i], A[i + 1], A[i + 2]).sub(E).dot(dir) / L2 * 10) + 1;
        if (k >= 0 && k < 12) gaps[k] = Math.min(gaps[k], A[i + 1] - top(A[i], A[i + 2]));
      }
      y -= Math.min(...gaps.slice(0, 11)) + press;
      b.shift.sub(move);
    }
    return debt;
  };
  const l = root(place, lean, lean + 3, 1e-5, 14), miss = place(l);
  b.mirror('r', ['arm']);
  const h = b.hand('r'), a = b.arm.r;
  log?.(`сидит: таз наклонён на ${l.toFixed(1)}°, плечи ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, колено спереди ${cm(knee)}, не сошлось ${(miss * 1000).toFixed(2)} мм, ${b.text()}`);
  log?.(`предплечье над бедром, мм, от локтя к кисти: ${gaps.map((g) => (g * 1000).toFixed(0)).join(' ')}`);
  return { axis, hand, knee, wrist: h.wrist, lean: l };
}

/** Кисть правой руки поставить в поворот q: предплечье не двигается. */
export const turnHand = (b, q) => {
  const w = b.world(), i = b.id('hand_r');
  b.arm.r.fixed = new THREE.Quaternion().setFromRotationMatrix(w[b.rig.joints[i].parent]).invert().multiply(q);
};
/** Углы кисти в суставе: [к ладони, к мизинцу, скручена вокруг себя], °. */
export function wristOf(b) {
  const j = b.rig.joints[b.id('hand_r')], q = b.arm.r.fixed, along = b.rig.joints[b.id('middle_01_r')].offset.clone().normalize(), to = along.clone().applyQuaternion(q);
  const bent = ([flexion, deviation]) => b.rig.compose(j.i, { flexion, deviation }), s = minimize([0, 0], (x) => along.clone().applyQuaternion(bent(x)).sub(to).multiplyScalar(100).toArray(), [[-110, 90], [-60, 60]]);
  const r = bent(s.x).invert().multiply(q);
  return [...s.x, 2 * deg(Math.atan2(V(r.x, r.y, r.z).dot(along), r.w))].map((v) => (v > 180 ? v - 360 : v));
}

/**
 * Сгибание или разгибание запястий на бёдрах. range — [внизу, наверху]: сгиб кисти в сторону ладони, °.
 * bar — штанга в обеих руках (иначе гантели): её путь и поворот идут за ладонями.
 */
export function wristCurl(fig, log, { b, lap, range, rhythm, levels, gear, bar = true }) {
  const L = onLap(b, lap, log), at0 = lerp(range[0], range[1], rhythm.u(0, 'r')), s = lap.up === false ? 1 : -1;
  const leg = b.patch('leg', LEG), P = b.surface(leg), fist = b.patch('fist', /^(hand|index|middle|ring|little|thumb)(_\d\d)?_r$/, undefined, 0.5);
  const pose = (u) => {
    const turn = lerp(range[0], range[1], u);
    turnHand(b, L.hand(turn));
    b.mirror('r', ['arm']);
    const { hold } = b.hand('r');
    return { at: { r: hold.clone() }, tracks: bar ? { bar: [round(hold.y), round(hold.z), round(rad(s * (turn - at0)))] } : {} };
  };
  for (const [u, name] of [[0, 'внизу'], [0.5, 'на полпути'], [1, 'наверху']]) {
    pose(u);
    const { hold } = b.hand('r'), F = b.surface(fist);
    // ближе всего к ноге: гриф и кулак
    let near = Infinity;
    for (let i = 0; i < F.length; i += 9) for (let k = 0; k < P.length; k += 9) near = Math.min(near, Math.hypot(F[i] - P[k], F[i + 1] - P[k + 1], F[i + 2] - P[k + 2]));
    log(`${name}: рукоять ${hold.toArray().map(cm).join(' ')}, кисть согнута на ${wristOf(b).map((v) => v.toFixed(0)).join('°, вбок ').replace(/, вбок (?=[^,]*$)/, ', скручена ')}°, от грифа до ноги ${cm(toLine(P, V(-0.35, hold.y, hold.z), V(0, hold.y, hold.z)).gap - 0.014)} см, от кулака до ноги ${cm(near)} см`);
  }
  return cycle(b, log, { rhythm, pose, levels, gear: (frames) => gear(b, frames), grips: bar ? '' : 'r', warm: false });
}
