// Хват за гимнастическое кольцо: рукоять изогнута, поэтому каждый палец ложится на свою часть дуги.
import { V, rad } from './kit.mjs';
import { gripFor } from './grip.mjs';
import { minimize } from './solve.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'];
/** Размеры кольца: R — радиус осевой линии, r — радиус трубы, м. */
export const RING = { R: 0.103, r: 0.0145 };

/**
 * Начинается с хвата за прямую рукоять (gripFor) и правит сгибы пальцев так, чтобы до изогнутой трубы каждой фаланге было столько же, сколько до прямой.
 * up — куда от ладони смотрит середина кольца: 1 — к пальцам (вис: кольцо над кистью), −1 — к запястью (упор: кольцо уходит вверх мимо предплечья).
 */
export function ringGrip(fig, { R = RING.R, r = RING.r, slant = 0, up = 1 } = {}, log) {
  const base = gripFor(fig, r, slant), palm = fig.meta.anchors.palm_r, parts = fig._phalanges, hand = fig.rig.index.get('hand_r');
  const d = V(...palm.along).applyAxisAngle(V(...palm.back).normalize(), rad(slant)).normalize(), c = V(...base.offset);
  // к пальцам: от запястья (начало осей кисти) к месту рукояти, поперёк неё и вдоль ладони
  const back = V(...palm.back).normalize(), u = c.clone().addScaledVector(back, -c.dot(back)).addScaledVector(d, -c.dot(d)).normalize().multiplyScalar(up), m = d.clone().cross(u).normalize(), O = c.clone().addScaledVector(u, R);
  const grip = structuredClone(base.grip), v = V(0, 0, 0);
  const gap = (angles, part, bent) => { // мм от оси трубы до кожи; всё считается в осях кисти
    const { world } = fig.pose(angles), inv = world[hand].clone().invert(), { P } = fig.surface(world, part);
    let best = Infinity;
    for (let i = 0; i < P.length; i += 3) {
      v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv);
      let l;
      if (bent) { v.sub(O); l = Math.hypot(v.dot(m), Math.hypot(v.dot(u), v.dot(d)) - R); } else { v.sub(c); l = v.addScaledVector(d, -v.dot(d)).length(); }
      best = Math.min(best, l);
    }
    return best * 1000;
  };
  const want = Object.fromEntries(Object.entries(parts).map(([k, p]) => [k, gap(base.grip, p, false)]));
  for (const f of FINGERS) {
    const names = [1, 2, 3].map((k) => `${f}_0${k}`), x0 = names.map((n) => base.grip[n].flexion), set = (x) => names.forEach((n, i) => { grip[n] = { ...base.grip[n], flexion: x[i] }; });
    set(minimize(x0, (x) => { set(x); return names.map((n, i) => (gap(grip, parts[n], true) - want[n]) * [1, 0.6, 1][i]).concat(x.map((a, i) => (a - x0[i]) * 0.03)); }, [[-10, 95], [0, 105], [0, 70]], { h: 0.2 }).x);
  }
  const names = ['thumb_01', 'thumb_02', 'thumb_03'], t0 = [base.grip.thumb_01.flexion, base.grip.thumb_01.abduction, base.grip.thumb_02.flexion, base.grip.thumb_03.flexion];
  const set = (x) => { grip.thumb_01 = { ...base.grip.thumb_01, flexion: x[0], abduction: x[1] }; grip.thumb_02 = { flexion: x[2] }; grip.thumb_03 = { flexion: x[3] }; };
  set(minimize(t0, (x) => { set(x); return names.map((n, i) => (gap(grip, parts[n], true) - want[n]) * [0.3, 1, 1][i]).concat(x.map((a, i) => (a - t0[i]) * 0.04)); }, [[-20, 40], [-5, 60], [-5, 60], [-5, 70]], { h: 0.2 }).x);
  log?.('хват за кольцо, мм до трубы:', Object.keys(parts).map((k) => `${k} ${(gap(grip, parts[k], true) - r * 1000).toFixed(1)}`).join(', '));
  return { grip, offset: base.offset, slant };
}

/** Кольцо для снаряда hangrings: P — середина трубы в правой ладони, axis — направление рукояти там же, up — где середина кольца. */
export const ringAt = (P, axis) => ({ at: P.toArray().map((v) => Math.round(v * 1e4) / 1e4), yaw: Math.round((Math.atan2(-axis.z, axis.x) * 180) / Math.PI * 100) / 100 });
