// Одна поза с руками над головой: рука берёт рукоять в заданной точке, без пути по кадрам. Гиря, лежащая на предплечье.
import * as THREE from 'three';
import { V, lerp, rad, round } from './kit.mjs';
import { SIDES, X, along, at, cm, elbowTo, flip } from './body.mjs';
import { cycle } from './cycle.mjs';
import { ONE } from './still.mjs';

/** Направление рукояти: 0° — ладонь вперёд, 90° — ладони друг к другу, 180° — к лицу. */
export const palm = (a) => V(-Math.cos(rad(a)), 0, Math.sin(rad(a)));
export const girdle = (b, protraction, elevation, sides = SIDES) => { for (const s of sides) Object.assign(b.arm[s], { protraction, elevation }); };

/**
 * Рука s берёт рукоять в точке p (всё — как для правой руки). bend — сгиб локтя: тогда p сдвигается вдоль pull, пока локоть не согнётся ровно настолько.
 * Возвращает место рукояти этой руки.
 */
export function take(b, s, { p, axis, pole, wrist = -10, bend = null, pull = V(0, 1, 0), lim, k = 160, stiff = 1 }, log) {
  const side = (v) => (s === 'r' ? v.clone() : flip(v)), P = side(p), A = side(axis), O = side(pole), D = side(pull), q = P.clone(), errors = (h, d) => [at(h.hold, q.copy(P).addScaledVector(D, d)), along(h.dir, A), elbowTo(h, O, k), bend === null ? 0 : (h.a.elbow - bend) * 3];
  let best = null;
  for (const twist of [-90, -30, 30]) {
    const from = b.joint('upper_arm_' + s).sub(P).normalize();
    b.aimAt(s, P.clone().addScaledVector(from, bend === null ? 0.07 : 0.16), O, twist);
    let r, d = 0;
    for (let i = 0; i < 4; i++) { r = b.reach(s, (h, [x = 0]) => errors(h, x), { wrist, stiff, iters: 150, extra: bend === null ? [] : [[d, -0.5, 0.5]], lim: { hand: [-34, 34], ...lim } }); d = r.extra[0] ?? 0; }
    if (!best || r.error < best.error - 1e-3) best = { error: r.error, d, arm: { ...b.arm[s] } };
  }
  b.arm[s] = best.arm;
  P.addScaledVector(D, best.d);
  const h = b.hand(s);
  log?.(`рука ${s}: рукоять ${h.hold.toArray().map(cm).join(' ')}, промах ${(h.hold.distanceTo(P) * 1000).toFixed(1)} мм, ось ${h.dir.toArray().map((v) => v.toFixed(2)).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${best.error.toFixed(1)}, ${b.text(s)}`);
  return P;
}
export const both = (b, how, log) => { const p = take(b, 'r', how, log); b.mirror('r', ['arm']); return p; };

/** Поза готова: записать её одним кадром. */
export const shot = (b, log, { levels, gear, tracks, at: held, grips = '' }) => cycle(b, log, { rhythm: ONE, pose: () => ({ at: held, tracks }), levels, gear, grips });

export const BELL = { kg: 16, r: 0.0165, R: 0.092, far: 0.158 }; // радиус рукояти, шара и расстояние между их серединами, м
/** Куда от рукояти лежит шар гири (в осях рукояти: из ладони, вдоль пальцев): поворачивается от локтя к тылу руки, пока шар не ляжет на предплечье. */
export function bellOn(b, s, log, { press = 0.003, turn = 0 } = {}) {
  const h = b.hand(s), g = b.grip(s, h.world), q = new THREE.Quaternion(...g.slice(3)), own = (v) => (s === 'r' ? v : flip(v));
  const fore = own(h.elbow.clone().sub(h.wrist)), hold = V(...g.slice(0, 3)), x = X.clone().applyQuaternion(q), back = V(0, -1, 0).applyQuaternion(q);
  fore.addScaledVector(x, -fore.dot(x)).normalize(); back.addScaledVector(fore, -back.dot(fore)).normalize();
  const P = b.surface(b.patch('skin' + s, new RegExp(`^(forearm|radius|upper_arm|hand)(_ease\\d)?_${s}`)), h.world), v = V(0, 0, 0);
  const gap = (w) => { let m = Infinity; const c = hold.clone().addScaledVector(w, BELL.far); for (let i = 0; i < P.length; i += 3) m = Math.min(m, own(v.set(P[i], P[i + 1], P[i + 2])).distanceTo(c)); return m - BELL.R; };
  let a = 0, w;
  for (; a < 175; a += 1) { w = fore.clone().multiplyScalar(Math.cos(rad(a + turn))).addScaledVector(back, Math.sin(rad(a + turn))); if (gap(w) > -press) break; }
  log?.(`гиря ${s}: повёрнута на ${a}° от предплечья, до кожи ${cm(gap(w))} см`);
  const l = w.applyQuaternion(q.invert());
  return [round(l.x), round(l.y), round(l.z)];
}
export { lerp };
