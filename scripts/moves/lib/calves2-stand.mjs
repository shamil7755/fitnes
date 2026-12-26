// Стойка на носках, на всей стопе и на пятках: стопа ставится как надо, а тело находит равновесие над опорой.
import * as THREE from 'three';
import { V, deg, rad } from './kit.mjs';
import { Y, flip, flipQ, spin } from './body.mjs';
import { ankleAt, legLong, onBall, plantBoth } from './calves-raise.mjs';

/** Насколько приподнят низ участка стопы над полом, м (минус — в полу); стопа описана как у onBall. */
export function lowOf(b, name, keep, { p, q }) {
  const part = b.patch(name, /^(foot|toes)_r/, keep), a = b.fig.joint(b.fig.pose({}).world, 'foot_r'), v = V(0, 0, 0), low = V(0, Infinity, 0);
  for (const i of part.ids) { v.fromArray(b.fig.rest.P, i * 3).sub(a).applyQuaternion(q); if (v.y < low.y) low.copy(v); }
  return low.add(p);
}
const heel = (b, foot) => { const z = b.fig.joint(b.fig.pose({}).world, 'foot_r').z; return lowOf(b, 'heel r', (p) => p[2] < z, foot); };

/** Наклон подошвы, при котором пятка опускается точно на пол: носок стоит на подставке. */
export function heelDown(b, place, sink = 0.002) {
  let lo = -45, hi = 10;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (heel(b, onBall(b.fig, place, m)).y > -sink) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
/** Наклон подошвы наверху, при котором голеностоп вытянут на ankle °: set(tilt) ставит тело. */
export function topOf(b, ankle, set) { let t = -ankle; for (let i = 0; i < 12; i++) { set(t); t += ankleAt(b, t) - ankle; } return t; }

/**
 * Стопа на пятке: пятка касается пола там же, где у стопы flat (см. onBall с tilt = 0), подошва поднята на up °.
 * bend — насколько пальцы тянутся вверх дальше стопы, °. rest в ответе — где пятка касается пола, z.
 */
export function onHeel(b, flat, up, bend = 0) {
  const over = Y.clone().cross(flat.dir).normalize(), turn = (a) => new THREE.Quaternion().setFromAxisAngle(over, rad(-a)), q = turn(up).multiply(flat.q);
  const at = heel(b, flat), now = heel(b, { p: V(0, 0, 0), q });
  return { ...flat, p: V(flat.p.x, at.y - now.y, at.z - now.z), q, toes: turn(up + bend).multiply(flat.q), rest: at.z };
}

/**
 * Встать на стопы: правая — foot, левая — отражение; колени согнуты на knee °. Центр тяжести вместе с грузом load() — в z = over;
 * hips — место таза по z, если его держит стена.
 */
export function settle(b, foot, { knee = 6, over, hips = null, load }) {
  const L = legLong(b.fig, knee), hx = Math.abs(b.joint('thigh_r').x - b.shift.x);
  const at = (z) => { b.hipsAt(V(0, foot.p.y + Math.sqrt(L * L - (hx + foot.p.x) ** 2 - (z - foot.p.z) ** 2), z)); return plantBoth(b, foot); };
  let z = hips ?? b.hips().z, leg = at(z);
  if (hips === null) for (let i = 0; i < 12; i++) { const d = over - b.com(load?.() ?? []).z; if (Math.abs(d) < 1e-5) break; z += d; leg = at(z); }
  return { ...leg, foot };
}

/** То же на одной правой ноге: центр тяжести — над стопой и вбок (x). Свободную ногу ставит free(). */
export function settleOne(b, foot, { knee = 6, x, over, free, load }) {
  const L = legLong(b.fig, knee);
  let leg;
  for (let i = 0; i < 16; i++) {
    const h = b.joint('thigh_r');
    b.shift.y += foot.p.y + Math.sqrt(L * L - (h.x - foot.p.x) ** 2 - (h.z - foot.p.z) ** 2) - h.y;
    leg = b.legTo('r', { p: foot.p, q: foot.q, pole: foot.dir, toes: foot.toes });
    free?.();
    const c = b.com(load?.() ?? []), dx = x - c.x, dz = over - c.z;
    if (Math.hypot(dx, dz) < 1e-5 && i) break;
    b.shift.x += dx; b.shift.z += dz;
  }
  return { ...leg, foot };
}
export { deg, flip, flipQ, spin };
