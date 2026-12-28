// Раскатка мячом сидя на стуле: подошва на мяче, ладонь и предплечье на мяче, который лежит на столе.
import * as THREE from 'three';
import { V, rad } from './kit.mjs';
import { Body, SIDES, Y, cm, flipQ, sign, spin, xyz } from './body.mjs';
import { footTurn } from './asana-pose.mjs';
import { sit } from './base.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { openHand } from './hands.mjs';
import { R, play, pressed } from './mobball.mjs';
import { onThigh } from './mobroll.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { keep } from './stretch2-skin.mjs';
import { floorText } from './mobball-floor.mjs';

export const CHAIR = { kind: 'neckchair', top: 0.45, half: 0.21, from: -0.25, to: 0.17, thick: 0.034, back: 0.86 };
/** Ладонь лежит на своём бедре и ходит вместе с ним: место на бедре находится один раз, дальше рука ставится точно. */
function lap(b, s, log, palm = 0.55) {
  onThigh(b, s, log, { palm, out: (th, front) => front.clone().add(V(sign(s) * 0.15, 0, 0)), dir: (th) => th.clone().add(V(-sign(s) * 0.75, 0, 0)), elbow: V(sign(s) * 0.75, 0.1, -1), twist: -70 })(200);
  const w = b.world(), p = b.joint('hand_' + s, w), q = new THREE.Quaternion().setFromRotationMatrix(w[b.id('hand_' + s)]), pole = b.joint('forearm_' + s, w).sub(b.joint('upper_arm_' + s, w).lerp(p, 0.5)), follow = keep(b, 'thigh_' + s, { p, q }, w);
  return () => armTo(b, s, { ...follow(), pole });
}
const text = (b) => SIDES.map((s) => `${b.text(s)}${b.arm[s].fixed ? ` запястье ${wristOf(b, s).map((k) => k.toFixed(0)).join('/')}` : ''}, локоть ${xyz(b.joint('forearm_' + s))}`).join(' | ');

/**
 * Сидя на стуле, правая стопа катает мяч по полу от пятки к пальцам. Числа way: [стопа вперёд, носок вверх, °]. foot — где голеностоп правой в середине пути, left — левая стопа на полу.
 */
export function soleOnBall(fig, log, { spot, way, foot = { x: 0.12, z: 0.44 }, left = { x: 0.13, z: 0.4, yaw: 7 }, yaw = 6, lean = 2, spine = [1, 2, 3, 3, 2], neck = [6, 6, 5], levels }) {
  const b = new Body(fig), rest = {};
  sit(b, { top: CHAIR.top, lean, spine, neck, feet: { r: { x: foot.x, z: foot.z, yaw }, l: left }, seat: [CHAIR.from, CHAIR.to] }, log);
  const seat = b.shift.clone();
  const place = (s, air, d) => {
    const a = rad(s[1]), t = rad(yaw);
    b.pitch = lean; b.spine = { flexion: spine.map((v, i) => (i > 2 ? v - 0.5 * air : v)) }; b.neck = { flexion: neck.map((v) => v + 0.2 * air) }; b.shift.copy(seat);
    const l = b.step('l', left);
    return [b.legTo('r', { p: V(-foot.x, d, foot.z + s[0]), q: footTurn(b, 'r', V(0, Math.cos(a), -Math.sin(a)), V(-Math.sin(t) * Math.cos(a), Math.sin(a), Math.cos(t) * Math.cos(a))), pole: V(-0.1, 1, 0.6) }), l];
  };
  place(way.at(0).map(() => 0), 0, 0.15);
  for (const s of SIDES) rest[s] = lap(b, s, log);
  const M = pressed(b, { n: Y, way, spots: [spot], place, after: () => SIDES.map((s) => rest[s]()), start: 0.15 });
  for (const { id, i, t } of M.keys) { const l = M.show(i), o = SIDES.map((s) => rest[s]()); log(`${id} ${t.toFixed(1)} с: таз ${xyz(b.hips())}, колено ${xyz(b.joint('shin_r'))} ${l[0].knee.toFixed(0)}°/${l[0].miss.toFixed(0)}, голеностоп ${xyz(b.joint('foot_r'))}, мяч ${xyz(M.road[i].c)}; ладони мимо ${o.map((v) => v.miss.toFixed(1)).join(' ')}, ${text(b)}; до пола, мм: ${floorText(b, 0)}`); }
  return play(b, log, way, M, { levels, gear: [{ kind: 'mfrball', r: R }, CHAIR] });
}

/** Сидя за столом: корпус наклоняется за рукой, левая ладонь лежит на столе. top — высота стола, desk — [середина по z, ширина, глубина]. */
function atTable(fig, log, { top = 0.74, desk = [0.51, 1.0, 0.56], lean, spine, neck, feet = { x: 0.13, z: 0.4, yaw: 7 }, hand = { x: 0.2, z: 0.4, turn: 0.25 } }) {
  const b = new Body(fig), O = openHand(fig, { spread: 2, curl: [2, 3, 2] });
  sit(b, { top: CHAIR.top, lean: lean(0), spine, neck, feet, seat: [CHAIR.from, CHAIR.to] }, log);
  const hips = b.hips(), q = flipQ(O.turn(Y, V(hand.turn, 0, 1))), p = V(hand.x, top + O.lift, hand.z);
  b.fingers.l = O.fingers;
  return {
    b, top, gear: [CHAIR, { kind: 'mfrtable', at: [0, 0, desk[0]], size: [desk[1], top, desk[2]] }],
    trunk(x, air) {
      b.pitch = lean(x); b.spine = { flexion: spine.map((v, i) => (i > 2 ? v - 0.5 * air : v)) }; b.neck = { flexion: neck.map((v) => v + 0.2 * air) };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: -2 });
      b.shift.add(hips.clone().sub(b.hips()));
      return b.steps(feet);
    },
    left: () => armTo(b, 'l', { p, q, pole: V(0.35, -1, -0.5) }),
  };
}
const say = (T, M, log, more = () => '') => { for (const { id, i, t } of M.keys) { M.show(i); const { b } = T; log(`${id} ${t.toFixed(1)} с: корпус ${b.pitch.toFixed(1)}°, таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, кисть ${xyz(b.joint('hand_r'))}, мяч ${xyz(M.road[i].c)}, ${text(b)}; до стола, мм: ${floorText(b, T.top)}${more()}`); } };

/** Правая ладонь катает по столу мяч радиуса r от основания кисти до пальцев. Числа way: [ладонь вперёд]. wrist — где запястье в середине пути. */
export function palmOnBall(fig, log, { r = 0.022, soft = 0.004, way, spot, wrist = V(-0.2, 0, 0.3), dir = V(0.12, 0, 1), tilt = 0, curl = [4, 6, 4], levels, ...how }) {
  const T = atTable(fig, log, how), { b } = T, H = openHand(fig, { spread: 3, curl }), q = H.turn(Y, dir).premultiply(spin(V(1, 0, 0), tilt));
  b.fingers.r = H.fingers;
  const place = (s, air, d) => { const l = T.trunk(s[0], air); armTo(b, 'r', { p: V(wrist.x, T.top + d, wrist.z + s[0]), q, pole: V(-0.25, -1, -0.5) }); return l; };
  const M = pressed(b, { n: Y, plane: T.top, way, spots: [spot], place, after: T.left, r, soft, start: 2 * r + 0.02 });
  say(T, M, log);
  return play(b, log, way, M, { levels, gear: [{ kind: 'mfrball', r }, ...T.gear] });
}

/** Правое предплечье лежит на мяче ладонью вверх и катает его по столу вперёд и назад. Числа way: [предплечье вперёд, кисть: −1 — пальцы вниз, 1 — пальцы к себе]. */
export function forearmOnBall(fig, log, { way, spot, wrist = V(-0.2, 0, 0.42), dir = V(0.06, 0, 1), bend = [-38, 34], levels, ...how }) {
  const T = atTable(fig, log, how), { b } = T, H = openHand(fig, LOOSE), axis = Y.clone().cross(dir).normalize();
  b.fingers.r = H.fingers;
  const place = (s, air, d) => {
    const l = T.trunk(s[0], air), a = s[1] < 0 ? -s[1] * bend[0] : s[1] * bend[1];
    armTo(b, 'r', { p: V(wrist.x, T.top + d, wrist.z + s[0]), q: H.turn(V(0, -1, 0), dir).premultiply(spin(axis, -a)), pole: V(-0.25, -1, -0.35) });
    return l;
  };
  const M = pressed(b, { n: Y, plane: T.top, way, spots: [spot], place, after: T.left, start: 0.1, gain: 1.3 });
  say(T, M, log, () => `; предплечье от стола к локтю ${cm(b.joint('forearm_r').y - T.top)}, у кисти ${cm(b.joint('hand_r').y - T.top)}`);
  return play(b, log, way, M, { levels, gear: [{ kind: 'mfrball', r: R }, ...T.gear] });
}
