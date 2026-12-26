// Сгибания и разгибания запястий: предплечья стоят на месте (на бёдрах, на скамье, за спиной), двигаются только кисти.
import * as THREE from 'three';
import { V, lerp, rad, round } from './kit.mjs';
import { SIDES, X, Y, Z, along, at, cm, facing, spin, toLine } from './body.mjs';
import { cycle } from './cycle.mjs';
import { onKnees } from './prone.mjs';
import { turnHand, wristOf } from './wrists-lap.mjs';

const UNDER = /^(upper_arm|forearm|radius|hand)(_ease\d)?_r$/;
/** Поворот правой кисти: рукоять лежит вдоль axis, ладонь смотрит вдоль palm. */
export const handTurn = (b, axis, palm) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(axis, palm, axis.clone().cross(palm))).multiply(b.holds.r.frame.clone().invert());

/**
 * Кисть на горизонтальном предплечье (опущенном к полу на slope °): функция hand(turn) — согнута в сторону ладони на turn °.
 * over — вокруг чего она поворачивается; cant — насколько рукоять в ней наискось (большой палец дальше), °.
 */
export function hinge(b, { up, slope, over = X, cant = 0 }) {
  const palm = Y.clone().multiplyScalar(up ? 1 : -1), axis = over.clone().multiplyScalar(up ? 1 : -1).applyAxisAngle(Y, rad((up ? 1 : -1) * cant)), base = handTurn(b, axis, palm);
  return (turn) => spin(over, slope + (up ? -turn : turn)).multiply(base);
}

/**
 * Встать на колени лицом к скамье, лежащей поперёк, и положить на неё предплечья: ладони вверх (up) или вниз.
 * thigh — наклон бёдер назад, lean — наклон таза вперёд, °; bench — { top, width, thick, length }; wrist — [x сустава кисти, на сколько он дальше края скамьи]; elbow — x локтя;
 * slope — наклон предплечья к полу, °; free — у каждой руки своя рукоять, лежит наискось на столько °; press — насколько предплечье вдавлено в подушку, м.
 */
export function onPad(b, { up, mat, thigh, lean, spine, neck, half, bench, wrist, elbow, slope, free = null, press = 0.006, girdle = {} }, log) {
  const L1 = b.rig.joints[b.id('forearm_r')].offset.length(), L2 = b.joint('forearm_r').distanceTo(b.joint('hand_r')), arm = b.patch('под рукой', UNDER);
  const side = (wrist[0] - elbow) / L2, down = Math.sin(rad(slope)), dir = V(-side, -down, Math.sqrt(1 - side * side - down * down)), over = free === null ? X : Y.clone().cross(dir).normalize();
  const hand = hinge(b, { up, slope, over, cant: free ?? 0 }), kneel = onKnees(b, { floor: mat, half });
  b.pitch = lean; b.spine = { flexion: spine }; b.neck = { flexion: neck };
  for (const s of SIDES) Object.assign(b.arm[s], girdle);
  kneel.set(-thigh);
  let y = bench.top + 0.04, far = 0.4, W, E, gaps;
  for (let i = 0; i < 8; i++) {
    const S = b.joint('upper_arm_r');
    E = V(-elbow, y + L2 * down, 0);
    E.z = S.z + Math.sqrt(Math.max(1e-4, L1 * L1 - (E.x - S.x) ** 2 - (E.y - S.y) ** 2)); // плечо ровно дотягивается до локтя
    W = E.clone().addScaledVector(dir, L2);
    far = W.z - wrist[1];
    if (!i) b.aim('r', { u: E.clone().sub(S).normalize(), m: dir, bend: 80, twist: up ? 90 : -90 });
    b.reach('r', (h) => [at(h.wrist, W), at(h.elbow, E, 300), facing(h.m, hand(0), 20)]);
    const A = b.surface(arm), v = V(0, 0, 0);
    gaps = Array(12).fill(Infinity);
    for (let k = 0; k < A.length; k += 3) {
      const t = Math.floor(v.set(A[k], A[k + 1], A[k + 2]).sub(E).dot(dir) / L2 * 10) + 1;
      if (t >= 0 && t < 12 && A[k + 2] < far - 0.012 && A[k + 2] > far - bench.width + 0.012) gaps[t] = Math.min(gaps[t], A[k + 1] - bench.top);
    }
    y -= Math.min(...gaps) + press;
  }
  b.mirror('r', ['arm']);
  const h = b.hand('r'), w = b.world();
  log?.(`на коленях: плечи ${h.shoulder.toArray().map(cm).join(' ')}, таз ${b.hips(w).toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')} (не дошёл ${(h.elbow.distanceTo(E) * 1000).toFixed(1)} мм), запястье ${h.wrist.toArray().map(cm).join(' ')}, скамья по z от ${cm(far - bench.width)} до ${cm(far)}, центр тяжести z ${cm(b.com().z)}, ${b.text()}`);
  log?.(`предплечье над скамьёй, мм, от локтя к кисти: ${gaps.map((g) => (g * 1000).toFixed(0)).join(' ')}`);
  return { hand, far, gear: [{ kind: 'bench', ...bench, from: -bench.length / 2, alone: true, at: [0, round(far - bench.width / 2), 90] }, { kind: 'mat', width: 0.6, length: round(far - bench.width / 2 + 0.52), thick: mat, z: round((far - bench.width / 2 - 0.6) / 2) }] };
}

/**
 * Встать со штангой за спиной: руки опущены и чуть отведены назад, ладони смотрят назад, гриф не касается ног на clear м.
 * side — насколько плечо отведено в сторону; bend — сгиб локтя, °; half — хват от середины.
 */
export function behind(b, { side, bend, half, turn, clear, girdle = {} }, log) {
  for (const s of SIDES) Object.assign(b.arm[s], girdle);
  const body = b.patch('сзади', /^(pelvis|thigh|shin|spine_01)/), base = handTurn(b, X.clone().negate(), Z.clone().negate());
  let back = 0.2, tilt = 0, gap;
  const hand = (t) => spin(X, tilt + t).multiply(base);
  for (let i = 0; i < 10; i++) {
    const u = V(-side, -1, -back).normalize(), m = Z.clone().addScaledVector(u, -u.z).normalize();
    if (!i) b.aim('r', { u, m, bend, twist: -90 });
    b.reach('r', (h) => { const up = h.elbow.clone().sub(h.shoulder).normalize(); return [along(up, V(up.x, u.y, u.z).normalize(), 40), (h.hold.x + half) * 1000, h.a.elbow - bend, facing(h.m, hand(0), 20)]; });
    const h = b.hand('r'), f = h.wrist.clone().sub(h.elbow);
    tilt = Math.atan2(-f.z, -f.y) * 180 / Math.PI;
    turnHand(b, hand(turn));
    const { hold } = b.hand('r');
    gap = toLine(b.surface(body), V(-half - 0.1, hold.y, hold.z), V(half + 0.1, hold.y, hold.z)).gap - 0.014 - clear;
    back -= gap * 1.6;
  }
  b.mirror('r', ['arm']);
  const h = b.hand('r');
  log?.(`за спиной: плечо отведено назад на ${(Math.atan(back) * 57.3).toFixed(0)}°, рукоять ${h.hold.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, предплечье от отвеса ${tilt.toFixed(0)}°, зазор грифа не сошёлся на ${(gap * 1000).toFixed(1)} мм, ${b.text()}`);
  return { hand };
}

/**
 * Повтор: кисть идёт от range[0] (внизу) до range[1] (наверху), ° в сторону ладони.
 * what — bar (штанга в обеих руках), grips (рукояти в кистях) или one (одна правая рука); spinBy — куда крутится гриф: 1 или −1.
 */
export function wristMove(b, log, { hand, range, rhythm, levels, gear, what = 'bar', spinBy = 1, near = [] }) {
  const at0 = lerp(range[0], range[1], rhythm.u(0, 'r')), fist = b.patch('кулак', /^(hand|index|middle|ring|little|thumb)(_\d\d)?_r$/, undefined, 0.5);
  const pose = (u) => {
    const turn = lerp(range[0], range[1], u);
    turnHand(b, hand(turn));
    if (what !== 'one') b.mirror('r', ['arm']);
    const { hold } = b.hand('r');
    return { at: { r: hold.clone() }, tracks: what === 'bar' ? { bar: [round(hold.y), round(hold.z), round(rad(spinBy * (turn - at0)))] } : {} };
  };
  for (const [u, name] of [[0, 'внизу'], [0.5, 'на полпути'], [1, 'наверху']]) {
    pose(u);
    const h = b.hand('r'), F = b.surface(fist);
    let low = Infinity;
    for (let i = 1; i < F.length; i += 3) low = Math.min(low, F[i]);
    log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, кисть [к ладони, к мизинцу, скручена] ${wristOf(b).map((v) => v.toFixed(0)).join(' ')}°, низ кулака ${cm(low)} см${near.map((f) => `, ${f(h, F)}`).join('')}`);
  }
  return cycle(b, log, { rhythm, pose, levels, gear: (frames) => gear(b, frames), grips: what === 'bar' ? '' : 'r', warm: false });
}
