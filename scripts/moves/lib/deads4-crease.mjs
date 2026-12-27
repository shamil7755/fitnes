// Гантель, зажатая в сгибе колена: рукоять лежит между голенью и бедром, головы — по бокам ноги.
import * as THREE from 'three';
import { round } from './kit.mjs';
import { toLine } from './body.mjs';

/**
 * Рукоять радиуса r катится по биссектрисе угла к колену, пока не вдавится в кожу на press. half — половина рукояти, side — сдвиг вдоль неё, м.
 * Возвращает crease() → { p, axis, out, far, track }: середина, ось, куда смотрит сгиб, расстояние до сустава и запись для tracks.bell.
 */
export function creased(b, { s = 'r', r, half = 0.055, press = 0.005, side = 0 }) {
  const skin = b.patch('crease', new RegExp(`^(thigh|shin)(_ease\\d)?_${s}`), (p) => p[1] > 0.1 && p[1] < 0.72);
  return () => {
    const K = b.joint('shin_' + s), a = b.joint('thigh_' + s).sub(K).normalize(), c = b.joint('foot_' + s).sub(K).normalize(), axis = a.clone().cross(c).normalize(), out = a.clone().add(c).normalize(), P = b.surface(skin);
    if (axis.x > 0) axis.negate();
    const p = K.clone().addScaledVector(out, 0.3).addScaledVector(axis, side);
    for (let i = 0; i < 60; i++) { const g = toLine(P, p.clone().addScaledVector(axis, -half), p.clone().addScaledVector(axis, half)).gap - r + press; p.addScaledVector(out, -g); if (Math.abs(g) < 1e-5) break; }
    const y = out.clone().addScaledVector(axis, -out.dot(axis)).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(axis, y, axis.clone().cross(y)));
    return { p, axis, out, far: p.distanceTo(K), track: [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))] };
  };
}
