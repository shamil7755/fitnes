// Кисть, которая не сжимает рукоять, а опирается ладонью или поддерживает снаряд: угол пальцев и как её поставить в мире.
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { SIDES, X, Y, Z, at, elbowTo, facing, flip, flipQ, sign } from './body.mjs';
import { flatHand } from './palm.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'];

/** Поворот, в котором ладонь лежит на плоскости с нормалью n (от плоскости к кисти), пальцы смотрят вдоль dir. */
function onPlane(palm, n, dir) {
  const y = n.clone().normalize(), z = dir.clone().addScaledVector(y, -dir.dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)).multiply(palm.rotation(0));
}

/**
 * Раскрытая ладонь: curl — насколько согнуты пальцы [основание, середина, кончик] поверх ровного положения (например, через край скамьи).
 * Возвращает { fingers, lift, turn(n, dir) }: lift — сустав кисти над плоскостью, turn — поворот правой кисти.
 */
export function openHand(fig, { spread = 3, curl = [0, 0, 0], thumb = null } = {}, log) {
  const palm = flatHand(fig, spread, log), fingers = structuredClone(palm.hand);
  for (const f of FINGERS) curl.forEach((c, i) => { const k = `${f}_0${i + 1}`; fingers[k] = { ...fingers[k], flexion: (fingers[k].flexion ?? 0) + (Array.isArray(c) ? c[FINGERS.indexOf(f)] : c) }; });
  if (thumb) Object.assign(fingers, thumb);
  return { fingers, lift: palm.lift, turn: (n, dir) => onPlane(palm, n, dir) };
}

/**
 * Гантель, которую держат за верхнюю голову двумя руками: ладони лежат под ней, рукоять проходит между большими и указательными пальцами.
 * place(w, dir): w — от нижней головы к верхней (в плоскости yz), dir — куда смотрят пальцы → { q, from }: поворот правой кисти и её сустав от середины гантели.
 * track(c, w) — гантель для приложения: середина c.
 */
export function cup(fig, { turn = 14, spread = 3, curl = [0, 4, 12], thumb } = {}, log) {
  const hand = openHand(fig, { spread, curl, thumb }, log), HALF = GRIP_LEN / 2;
  return {
    ...hand,
    place(w, dir) {
      const n = w.clone().negate(), z = dir.clone().addScaledVector(w, -dir.dot(w)).normalize().multiplyScalar(Math.cos(rad(turn))).addScaledVector(X, Math.sin(rad(turn))), x = n.clone().cross(z);
      return { q: hand.turn(n, z), from: w.clone().multiplyScalar(HALF).addScaledVector(n, hand.lift).addScaledVector(x, -0.058).addScaledVector(z, -0.065) };
    },
    track(c, w) {
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(w, X.clone().cross(w), X));
      return [...c.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
    },
  };
}
const GRIP_LEN = 0.128; // рукоять гантели между головами — как в src/body/gear/free.ts

/** Поставить кисти: у обеих рук такие пальцы. */
export function dress(b, hand, sides = SIDES) { for (const s of sides) b.fingers[s] = hand.fingers; return b; }

/**
 * Рука упёрлась ладонью: p — сустав кисти в мире, q — её поворот (для правой; left отражается сам, если mirror).
 * pole — куда смотрит локоть; soft — насколько важно, чтобы запястье гнулось в своих пределах.
 */
export function planted(b, s, { p, q, pole, wrist = -60, turnTo = 10, k = 200, rest, lim }, { extra, iters } = {}) {
  const r = b.reach(s, (h, x) => [at(h.wrist, p), facing(h.m, q, turnTo), pole ? elbowTo(h, pole, k) : 0, rest?.(h, x) ?? 0], { extra, iters, wrist, stiff: 0.2, lim: { hand: [-105, 60], ...lim } });
  return { ...r, tilt: b.plant(s, q) };
}
export { X, Y, Z, deg, flip, flipQ, rad, sign };
