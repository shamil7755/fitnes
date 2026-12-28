// Раскрытая ладонь на полу: пальцы и основание ладони лежат на плоскости.
import * as THREE from 'three';
import { V, rad } from './kit.mjs';
import { minimize } from './solve.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'];

/** Участок кисти: вершины, у которых этот сустав главный, и keep(точка в покое). */
const patch = (fig, re, keep) => fig.select(re, keep, 0.45);

/**
 * Углы пальцев и поворот кисти: { hand, rotation(yaw), lift } — lift: высота сустава кисти над полом.
 * spread — насколько пальцы разведены, °.
 */
const KNOWN = new WeakMap(); // уже подобранные ладони: фигура → разведение пальцев → ответ
export function flatHand(fig, spread = 5, log) {
  const root = 'hand_r', hr = fig.joint(fig.pose({}).world, root);
  const parts = {
    heel: patch(fig, /^hand_r$/, (p) => p[1] > hr.y - 0.035),
    indexBase: patch(fig, /^(hand|index_01)_r$/, (p) => p[1] < hr.y - 0.065 && p[0] < hr.x - 0.012),
    littleBase: patch(fig, /^(hand|little_01)_r$/, (p) => p[1] < hr.y - 0.06 && p[0] > hr.x + 0.004),
  };
  for (const f of FINGERS) for (const k of [1, 2, 3]) parts[f + k] = fig.select(new RegExp(`^${f}_0${k}_r$`), undefined, 0.34);
  parts.thumb = patch(fig, /^thumb_0[23]_r$/);
  const fan = { index: -spread, middle: -spread * 0.2, ring: spread * 0.6, little: spread * 1.4 };
  const angles = (x) => {
    const out = {};
    FINGERS.forEach((f, i) => { out[f + '_01'] = { flexion: x[i * 2], spread: fan[f] }; out[f + '_02'] = { flexion: x[i * 2 + 1] }; out[f + '_03'] = { flexion: x[i * 2 + 1] * 0.6 }; });
    out.thumb_01 = { flexion: x[8], abduction: x[9], rotation: 0 };
    return out;
  };
  // ладонь вниз: в покое она смотрит вперёд (+z); n — нормаль пола в осях кисти
  const heights = (x) => {
    const { world } = fig.pose(angles(x)), inv = world[fig.rig.index.get(root)].clone().invert();
    const n = V(Math.sin(rad(x[11])), Math.sin(rad(x[10])), -Math.cos(rad(x[10])) * Math.cos(rad(x[11]))).normalize();
    const low = (part) => { const { P } = fig.surface(world, part), v = V(0, 0, 0); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).dot(n) + x[12]); return m * 1000; };
    return { n, low };
  };
  const x0 = [-5, -10, -5, -10, -5, -10, -5, -10, 0, 20, 0, 0, 0.03];
  const lim = [...Array(4).fill([[-35, 25], [-45, 15]]).flat(), [-20, 45], [-10, 60], [-50, 50], [-50, 50], [0, 0.08]];
  const known = KNOWN.get(fig) ?? KNOWN.set(fig, new Map()).get(fig), s = known.get(spread) ?? minimize(x0, (x) => {
    const { low } = heights(x), e = [low(parts.heel) + 2, (low(parts.indexBase) + 1) * 0.7, (low(parts.littleBase) + 1) * 0.7, (low(parts.thumb) + 0.5) * 0.5];
    for (const f of FINGERS) e.push((low(parts[f + 1]) - 1) * 0.3, low(parts[f + 2]) * 0.7, low(parts[f + 3]) + 0.5);
    return e.concat(x.slice(0, 10).map((v, i) => (v - x0[i]) * 0.01));
  }, lim, { h: 0.05, iters: 60 });
  known.set(spread, s);
  const { n, low } = heights(s.x);
  if (log) log('ладонь на полу, мм над полом:', Object.keys(parts).map((k) => `${k} ${low(parts[k]).toFixed(1)}`).join(', '));
  // пальцы вперёд: направление от запястья к основанию среднего пальца, проекция на пол
  const dir = fig.joint(fig.pose(angles(s.x)).world, 'middle_01_r').sub(hr);
  dir.addScaledVector(n, -dir.dot(n)).normalize();
  const local = new THREE.Matrix4().makeBasis(dir.clone().cross(n).negate(), n, dir);
  return {
    hand: angles(s.x), lift: s.x[12],
    /** Поворот кисти в мире: пальцы вперёд (+z), yaw — носок ладони наружу, °. */
    rotation: (yaw) => new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rad(-yaw)).multiply(new THREE.Quaternion().setFromRotationMatrix(local).invert()),
  };
}
