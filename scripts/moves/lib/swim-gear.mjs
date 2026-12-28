// Снаряды для плавания, которые держатся на теле: лопатки на ладонях, колобашка между бёдрами, доска под руками.
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { SIDES, X, Y, Z, flip, flipQ, spin } from './body.mjs';

export const seven = (p, q) => [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
/** Поворот по двум осям: z — точно, y — насколько получится. */
export const frameOf = (z, y) => { const c = z.clone().normalize(), b = y.clone().addScaledVector(c, -y.dot(c)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(b.clone().cross(c), b, c)); };

/** Верхняя половина выпуклой оболочки точек [x, y] слева направо. */
const over = (pts) => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), out = [];
  for (const q of p) { while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (q[1] - out.at(-2)[1]) - (out.at(-1)[1] - out.at(-2)[1]) * (q[0] - out.at(-2)[0]) >= 0) out.pop(); out.push(q); }
  return out;
};

/**
 * Лопатки: пластина прижата к ладони, ремешки облегают кожу. S — пловец (кисть раскрыта), size — [ширина у пальцев, у запястья, длина, толщина], mid — середина пластины от запястья.
 * Возвращает { gear, tracks(b) }.
 */
export function pads(S, { size = [0.15, 0.122, 0.196, 0.004], mid = 0.098, r = 0.0032, at = [0.036, 0.112] } = {}) {
  const { fig, palm } = S, Q = palm.turn(Y, Z), w = fig.pose(Object.fromEntries(Object.entries(palm.fingers).map(([k, v]) => [`${k}_r`, v]))).world, H = w[fig.rig.index.get('hand_r')].clone().invert();
  const place = (part) => { const { P } = fig.surface(w, part), out = []; for (let i = 0; i < P.length; i += 3) out.push(V(P[i], P[i + 1], P[i + 2]).applyMatrix4(H).applyQuaternion(Q).add(V(0, palm.lift, 0))); return out; };
  const hand = place(fig.select(/^(hand|radius|index_01|middle_01|ring_01|little_01)_r/, undefined, 0.4)), finger = place(fig.select(/^middle_0[123]_r$/, undefined, 0.5));
  const strap = (pts, z, wide) => { // ремешок лежит на коже в сечении z и уходит под пластину
    const line = over(pts.filter((p) => Math.abs(p.z - z) < wide).map((p) => [p.x, p.y])), c = line.reduce((s, p) => s + p[0], 0) / line.length, up = line.map(([x, y]) => { const d = Math.hypot(x - c, y * 0.9) || 1; return [x + (x - c) / d * r * 1.1, y + y * 0.9 / d * r * 1.1]; });
    const thin = up.filter((p, i) => !i || i === up.length - 1 || Math.hypot(p[0] - up[i - 1][0], p[1] - up[i - 1][1]) > 0.004);
    return [[thin[0][0], -0.003], ...thin, [thin.at(-1)[0], -0.003]].map(([x, y]) => [round(x), round(y), round(z)]);
  };
  const straps = [strap(hand, at[0], 0.006), strap(finger, at[1], 0.005)], back = Q.clone().invert(), from = V(0, -palm.lift, 0).applyQuaternion(back);
  const own = { r: { p: from, q: back }, l: { p: flip(from), q: flipQ(back) } };
  return {
    gear: { kind: 'swimpads', size, mid, straps, r }, own,
    tracks: (b) => { const world = b.world(); return Object.fromEntries(SIDES.map((s) => { const m = world[b.id(`hand_${s}`)], q = new THREE.Quaternion().setFromRotationMatrix(m).multiply(own[s].q).normalize(); return [s === 'r' ? 'padR' : 'padL', seven(own[s].p.clone().applyMatrix4(m), q)]; })); },
  };
}

/** Колобашка между бёдрами: along — на какой доле бедра её середина. */
export function buoy(S, { r = 0.041, d = 0.046, waist = 0.021, l = 0.21, along = 0.5 } = {}) {
  return {
    gear: { kind: 'swimbuoy', r, d, waist, l },
    tracks: (b) => {
      const w = b.world(), J = (n) => b.joint(n, w), p = J('thigh_r').lerp(J('shin_r'), along).add(J('thigh_l').lerp(J('shin_l'), along)).multiplyScalar(0.5);
      const z = J('thigh_r').add(J('thigh_l')).sub(J('shin_r')).sub(J('shin_l')), side = J('thigh_l').lerp(J('shin_l'), along).sub(J('thigh_r').lerp(J('shin_r'), along));
      return { swimbuoy: seven(p, frameOf(z, z.clone().cross(side))) };
    },
  };
}

/** Доска: край у пальцев — дуга; место одно на весь повтор или своё в каждом кадре. */
export const BOARD = { kind: 'swimboard', w: 0.28, l: 0.36, h: 0.032, arc: 0.05 };
/** Пальцы, согнутые через передний край доски. */
export const HOOK = { spread: 1, curl: [2, 78, 40] };
/**
 * Доска на воде: front — середина переднего края её верха, tilt — на сколько он приподнят, °. Возвращает { track, n, along, under(x) } —
 * under: точка верха доски под запястьем, если пальцы обхватывают передний край в x от середины.
 */
export function afloat(front, tilt, g = BOARD, reach = 0.142) {
  const q = spin(X, -tilt), along = V(0, 0, 1).applyQuaternion(q), n = V(0, 1, 0).applyQuaternion(q), mid = front.clone().addScaledVector(along, -g.l / 2);
  return { track: seven(mid, q), n, along, under: (x) => mid.clone().add(V(x, 0, 0)).addScaledVector(along, frontOf(x, g) - reach) };
}
/** Передний край доски на расстоянии x от середины: на сколько он дальше середины доски. */
export const frontOf = (x, g = BOARD) => g.l / 2 - g.arc * Math.min(1, Math.abs(x) / (g.w / 2)) ** 2.4;
export { V, X, Y, Z, rad, spin };
