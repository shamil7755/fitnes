// Руки в замке: пальцы одной кисти проходят между пальцами другой и ложатся на её тыльную сторону, большие пальцы скрещены сверху.
import * as THREE from 'three';
import { V, rad } from './kit.mjs';
import { Y, flip, flipQ } from './body.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'];
/**
 * Подобрано по сетке фигуры: кончики пальцев касаются чужой кисти (до 1 мм), большой палец правой лежит на большом пальце левой.
 * Строки — пальцы от указательного к мизинцу: [сгиб у основания, в середине, у кончика, разведение]; последняя — большой: [сгиб, отведение, середина, кончик], °.
 */
const RIGHT = [[57, 39, 11, 22], [48, 51, 9, 4], [37, 49, 8, 4], [39, 51, 8, 13], [-20, 19, 24, 14]];
const LEFT = [[47, 47, 8, 9], [41, 50, 8, -5], [35, 50, 8, 5], [47, 53, 9, 2], [19, -9, 0, -10]];

/** Углы пальцев кисти для фигуры. */
function bent(h) {
  const f = {}, t = h[4];
  FINGERS.forEach((n, i) => { f[n + '_01'] = { flexion: h[i][0], spread: h[i][3] }; f[n + '_02'] = { flexion: h[i][1] }; f[n + '_03'] = { flexion: h[i][2] }; });
  return { ...f, thumb_01: { flexion: t[0], abduction: t[1] }, thumb_02: { flexion: t[2] }, thumb_03: { flexion: t[3] } };
}

/**
 * Замок в своих осях: x — к левому плечу, y — вверх (там большие пальцы), z — от груди; начало — между костяшками.
 * yaw — насколько каждая кисть повёрнута внутрь, °; apart — костяшки от середины, м; shift — на сколько пальцы правой кисти выше пальцев левой, м.
 * Возвращает для каждой руки { p, q, fingers }: место и поворот сустава кисти в этих осях и углы пальцев.
 */
export function clasp(fig, { yaw = 34, apart = 0.002, shift = 0.01, r = RIGHT, l = LEFT } = {}) {
  const palm = fig.meta.anchors.palm_r, x = V(...palm.along).normalize(), y = V(...palm.back).negate();
  y.addScaledVector(x, -y.dot(x)).normalize();
  const own = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))).invert();
  const w = fig.pose({}).world, wrist = fig.joint(w, 'hand_r'), knuckles = FINGERS.reduce((s, f) => s.add(fig.joint(w, f + '_01_r')), V(0, 0, 0)).multiplyScalar(0.25).sub(wrist);
  const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)), dir = Y.clone().negate(), face = V(c, 0, -s); // большие пальцы вверх, ладони друг к другу и к груди
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, face, dir.clone().cross(face))).multiply(own);
  const at = (dy) => V(-apart, dy, 0).sub(knuckles.clone().applyQuaternion(q));
  return { r: { p: at(shift / 2), q, fingers: bent(r) }, l: { p: flip(at(-shift / 2)), q: flipQ(q), fingers: bent(l) } };
}
