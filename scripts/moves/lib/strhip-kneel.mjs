// Растяжка сгибателей бедра: выпад с коленом на коврике, голень вдоль стены, стопа в руке, посадка боком на край стула, стойка в шаге.
// Мир: y вверх, пол y = 0, лицом к +z; правая сторона — x < 0, растягивается она. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, rad } from './kit.mjs';
import { X, Y, flip, flipQ, spin } from './body.mjs';
import { onBall } from './calves-raise.mjs';
import { kneeling } from './base.mjs';
import { lay } from './stretch-touch.mjs';
import { F, SHIN, THIGH, legSpan, shinDown } from './yoga-floor.mjs';
import { bisect, table } from './yoga4.mjs';

/** Правый тазобедренный сустав — над коленом K, бедро наклонено вперёд на a °. */
export function overKnee(b, K, a) {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a));
  for (let i = 0; i < 3; i++) { const h = b.joint('thigh_r'), L = Math.sqrt(THIGH ** 2 - (h.x - K.x) ** 2); b.shift.y += K.y + L * c - h.y; b.shift.z += K.z + L * s - h.z; }
}

/**
 * Правая голень стоит вдоль стены за спиной, стопа — подъёмом на ней, колено на коврике. wall — плоскость стены (z), gap — от стены до сустава колена, high — его высота над ковриком.
 * Возвращает то же, что shinDown, — для kneel.
 */
export function shinOnWall(fig, { x, wall, gap = 0.08, high = 0.046, ankle = 0.033, drop = 27, toes = 17 }) {
  const lie = shinDown(fig, { x, z: 0, drop, toes, knee: gap, ankle }), R = spin(X, 90), up = (p) => p.clone().setY(p.y - F).applyQuaternion(R).add(V(0, F + high, wall));
  return { K: up(lie.K), A: up(lie.A), q: R.clone().multiply(lie.q), toes: R.clone().multiply(lie.toes) };
}

/**
 * Опора на правое колено, голень на весу: a(u) — бедро наклонено вперёд от отвеса, s(u) — голень поднята от пола, ° (90 — отвесно), point — носок оттянут от голени, °; x, z — место колена.
 * Кожа колена всё время вдавлена в коврик на sink. Возвращает set(u): поставить таз и правую ногу.
 */
export function onKnee(b, { x, z, a, s, point = 38, sink = 0.005 }) {
  const skin = b.patch('колено r снизу', /^(shin(_ease\d)?|thigh_ease2)_r$/);
  const put = (u, y) => {
    const K = V(-x, F + y, z), up = s(u), A = K.clone().add(V(0, Math.sin(rad(up)), -Math.cos(rad(up))).multiplyScalar(SHIN)), foot = (d) => spin(X, up).multiply(kneeling(b.fig, d));
    overKnee(b, K, a(u));
    const l = b.legTo('r', { p: A, q: foot(point), toes: foot(point - 8), pole: K.clone().sub(b.joint('thigh_r')) });
    return { ...l, off: b.joint('shin_r').distanceTo(K) * 1000 };
  };
  const rise = table(6, (u) => [bisect((y) => { put(u, y); return b.gap(skin, Y, F) + sink; }, 0.02, 0.09, 14)]);
  return (u) => put(u, rise(u)[0]);
}

/** Оси правой стопы в нынешней позе: toe — к носку, top — к подъёму, out — наружу. */
export function footAxes(b, w = b.world()) {
  const turn = new THREE.Quaternion().setFromRotationMatrix(w[b.id('foot_r')]).multiply(new THREE.Quaternion().setFromRotationMatrix(b.fig.pose({}).world[b.id('foot_r')]).invert());
  const a = b.joint('foot_r', w), toe = b.joint('toes_r', w).sub(a).normalize(), top = Y.clone().applyQuaternion(turn);
  top.addScaledVector(toe, -top.dot(toe)).normalize();
  const out = V(-1, 0, 0).applyQuaternion(turn);
  out.addScaledVector(toe, -out.dot(toe)).addScaledVector(top, -out.dot(top)).normalize();
  return { a, toe, top, out };
}

/**
 * Правая кисть держит правую стопу. Пробуются места spots — [с какой стороны ладонь (0 — на подъёме, 90 — на наружном крае), от голеностопа к пальцам 0…1, пальцы к носку, °];
 * берётся то, где кисть лежит на коже, не заходя в неё, а запястье прямее. Возвращает то же, что lay.
 */
export function catchFoot(b, { spots = [[60, 0.25, 0]], off = 0.04, pole, flex = [30, 40], thumb = [0, 40, 8], ...more }, log) {
  const { a, toe, top, out } = footAxes(b), t = b.joint('toes_r'), was = { ...b.arm.r };
  let best = null;
  for (const [on, k, tilt] of spots) {
    const c = rad(on), n = top.clone().multiplyScalar(Math.cos(c)).addScaledVector(out, Math.sin(c)), dir = top.clone().multiplyScalar(Math.sin(c)).addScaledVector(out, -Math.cos(c)).multiplyScalar(Math.cos(rad(tilt))).addScaledVector(toe, Math.sin(rad(tilt))), lines = [];
    b.arm.r = { ...was };
    const h = lay(b, 'r', { host: /^(foot|toes|shin(_ease\d)?)_r$/, hold: 'foot_r', to: a.clone().lerp(t, k).addScaledVector(n, off), n, dir, thumb, flex, pole, wrist: 0, ...more }, (l) => lines.push(l));
    const g = h.gaps, cost = Object.values(g).reduce((e, d) => e + Math.max(0, -2.5 - d) * 3, 0) + ['palm', 'indexBase', 'littleBase', 'heel'].reduce((e, n) => e + Math.max(0, g[n]) * 0.5, 0) + ['index3', 'middle3', 'ring3', 'little3', 'thumb3'].reduce((e, n) => e + Math.max(0, g[n]), 0) + Math.abs(b.arm.r.deviation) * 0.25 + Math.abs(b.arm.r.hand) * 0.05;
    log?.(`захват ${on}/${k}/${tilt}: ${cost.toFixed(1)}, запястье ${b.arm.r.hand.toFixed(0)}/${b.arm.r.deviation.toFixed(0)}`);
    if (!best || cost < best.cost) best = { cost, h, arm: { ...b.arm.r }, lines };
  }
  b.arm.r = best.arm; b.fingers.r = best.h.fingers;
  best.lines.forEach((l) => log?.(l));
  return best.h;
}

/**
 * Боком на краю стула: на сиденье только левая ягодица. edge — край сиденья (x), top — его верх, half — половина его ширины (z), sink — насколько ягодица вдавлена, x и z — середина таза.
 * legs() ставит ноги. Возвращает высоту таза.
 */
export function perch(b, { x, z, top, edge, half = 0.2, sink = 0.016 }, legs) {
  const part = b.patch('сидит слева', /^(pelvis|thigh(_ease\d)?_l)$/, (p) => p[1] > 0.5 && p[1] < 1 && p[0] > 0);
  let y = b.hips().y > top + 0.05 && b.hips().y < top + 0.13 ? b.hips().y : top + 0.09;
  for (let i = 0; i < 5; i++) {
    b.hipsAt(V(x, y, z)); legs();
    const P = b.surface(part);
    let low = Infinity;
    for (let k = 0; k < P.length; k += 3) if (P[k] > edge + 0.012 && Math.abs(P[k + 2]) < half) low = Math.min(low, P[k + 1]);
    y += top - sink - low;
  }
  b.hipsAt(V(x, y, z)); legs();
  return y;
}

/** Стопа s сзади на подушечке (см. onToes): z — основание пальцев, tilt — подъём пятки, °; колено смотрит вниз. */
export function rearToes(b, s, { x, z, y = 0, yaw = 5 }, tilt, pole = V(0, -1, 0)) {
  const f = onBall(b.fig, { x, z, y, yaw }, tilt), own = s === 'r' ? f : { p: flip(f.p), q: flipQ(f.q), toes: flipQ(f.toes) };
  return b.legTo(s, { p: own.p, q: own.q, toes: own.toes, pole });
}
/** Подъём пятки, при котором колено задней ноги s согнуто ровно на knee °: таз уже на месте. */
export function rearTilt(b, s, { x, z, y = 0, yaw = 5 }, knee, [lo, hi] = [15, 82]) {
  const h = b.joint('thigh_' + s), H = s === 'r' ? h : flip(h), L = legSpan(b.fig, knee);
  return bisect((t) => onBall(b.fig, { x, z, y, yaw }, t).p.distanceTo(H) - L, lo, hi, 26);
}
