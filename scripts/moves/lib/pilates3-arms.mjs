// Рука проходит через заданные положения плавной дугой вокруг плеча: сначала считается путь, потом рука подбирается кадр за кадром.
import * as THREE from 'three';
import { lerp } from './kit.mjs';
import { armTo } from './pilates-supine.mjs';

/** Направление на сфере между a и c. */
const slerp = (a, c, k) => { const q = new THREE.Quaternion().setFromUnitVectors(a, c); return a.clone().applyQuaternion(new THREE.Quaternion().slerp(q, k)); };
/** Дуга от a к c, которую тянет к себе середина m (как кривая Безье, но на сфере). */
const arc = (a, m, c, k) => slerp(slerp(a, m, k), slerp(m, c, k), k);
const turn = (a, m, c, k) => a.clone().slerp(m, k).slerp(m.clone().slerp(c, k), k);

/** Запястье p и кисть q → направление от плеча и расстояние. */
export const fromShoulder = (sh, { p, q, pole }) => { const v = p.clone().sub(sh), l = v.length(); return { d: v.normalize(), l, q, pole }; };
/** Между двумя положениями руки через третье: k = 0…1. Возвращает { p, q, pole } в мире. */
export function between(sh, a, m, c, k) {
  const t = k * k * (3 - 2 * k), l = lerp(a.l, c.l, k) + (m.l - (a.l + c.l) / 2) * 4 * k * (1 - k) * 0.5;
  return { p: sh.clone().addScaledVector(arc(a.d, m.d, c.d, k), l), q: turn(a.q, m.q, c.q, k), pole: a.pole.clone().multiplyScalar((1 - t) ** 2).addScaledVector(m.pole, 2 * t * (1 - t)).addScaledVector(c.pole, t * t) };
}
/** Поставить правую руку и довернуть кисть точно. Возвращает, на сколько она довёрнута и насколько не достала. */
export function putArm(b, { p, q, pole }, { iters = 40, wrist = 0, k = 90 } = {}) {
  const r = armTo(b, 'r', { p, q, pole, k, turn: 22, wrist, exact: true, lim: { deviation: [-28, 34] } }, { iters });
  return { ...r, miss: b.joint('hand_r').distanceTo(p) * 1000 };
}
