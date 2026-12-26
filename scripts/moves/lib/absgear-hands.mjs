// Две руки на одной одиночной рукояти: левая держит её, правая накрывает левый кулак сверху. Стойка — onecable из src/body/gear/raises.ts, side: 'l'.
import * as THREE from 'three';
import { V, deg, round } from './kit.mjs';
import { Body, along, at, cm, elbowTo } from './body.mjs';
import { gripFor } from './grip.mjs';
import { planted } from './hands.mjs';
import { THUMB, nearest, skin, wrap } from './pilates-hold.mjs';

const DOWN = V(0, -1, 0), OFF = 0.009, END = 0.262, LINE = 0.062, WHEEL = 0.045; // размеры рукояти и стойки — как в raises.ts и cable.ts

/**
 * Подобрать хват: r — радиус рукояти. Правая ладонь лежит на согнутых пальцах левой, пальцы обхватывают кулак спереди.
 * Возвращает { dress(b), over(b, pole, iters) }: пальцы обеих рук; поставить правую кисть на левую в этом кадре.
 */
export function bothHands(fig, { r = 0.0165, slant = 8, palm = V(0.92, 0, 0.4), big = 0.045 } = {}, log) {
  const a = new Body(fig), P = V(0, 1.22, 0.42), left = { ...gripFor(fig, r, slant), slant }, right = gripFor(fig, big, 0);
  a.grasp(left, ['l']); a.grasp({ ...right, slant: 0 }, ['r']);
  a.fingers.r = { ...right.grip, ...THUMB };
  const pl = V(1, -0.9, 0), pr = V(-1, -0.9, 0), lim = { hand: [-45, 45] };
  a.aimAt('l', P.clone().add(V(0.05, 0, -0.07)), pl, 0);
  a.reach('l', (h) => [at(h.hold, P), along(h.dir, DOWN), elbowTo(h, pl, 100)], { iters: 200, lim });
  const w = a.world(), dist0 = skin(fig, w, a.patch('кулак', /^(hand|index|middle|ring|little|thumb).*_l$/)), bar = P.clone();
  const dist = (x, y, z, far) => { // кулак вместе с рукоятью в нём
    const k = Math.hypot(x - bar.x, z - bar.z) - r, d = dist0(x, y, z, far);
    return Math.abs(y - bar.y) < 0.075 ? Math.min(k, d) : d;
  };
  const o = fig.joint(fig.pose({}).world, 'hand_r'), pick = (n, keep, re = /^hand_r$/) => a.patch('ладонь ' + n, re, (p, m) => m[2] > 0 && keep(p[0] - o.x, p[1] - o.y), 0.45);
  const parts = [pick('низ', (x, y) => y > -0.035), pick('середина', (x, y) => y < -0.03 && y > -0.075), pick('указательный', (x, y) => y < -0.065 && x < -0.012, /^(hand|index_01)_r$/), pick('мизинец', (x, y) => y < -0.06 && x > 0.004, /^(hand|little_01)_r$/)];
  const bones = ['index', 'middle', 'ring', 'little', 'thumb'].flatMap((f) => [1, 2, 3].map((k) => a.patch(`${f}${k}`, new RegExp(`^${f}_0${k}_r$`), undefined, 0.34)));
  const n = palm.clone().normalize(), seat = [0.1, 0.7, 0.6, 0.6];
  a.aimAt('r', P.clone().addScaledVector(n, -0.08).add(V(-0.02, 0, -0.07)), pr, 0);
  for (const k of [3, 1]) a.reach('r', (h) => [at(h.hold, P), along(h.dir, DOWN), along(h.palm, n, 20 * k), elbowTo(h, pr, 60)], { iters: 120, lim });
  const gaps = (world) => parts.map((p) => nearest(fig, world, p, dist, 0.05) * 1000), inside = (world) => bones.map((p) => Math.min(0, nearest(fig, world, p, dist, 0.04) * 1000 + 0.5));
  for (let lap = 0; lap < 3; lap++) {
    a.reach('r', (h) => [gaps(h.world).map((v, i) => (v + 1) * (v < -1 ? 1 : seat[i])), inside(h.world), (h.hold.y - P.y) * 600, along(h.dir, DOWN, 15), along(h.palm, n, 8), elbowTo(h, pr, 40)], { iters: 40, stiff: 2, lim });
    a.fingers.r = wrap(a, a.fingers.r, dist, {}, lap === 2 ? log : null);
  }
  const end = a.world(), L = end[a.id('hand_l')], own = L.clone().invert().multiply(end[a.id('hand_r')]);
  log?.(`ладонь на кулаке: до него ${gaps(end).map((v) => v.toFixed(1)).join(' ')} мм, глубже всего палец ${Math.min(...bones.map((p) => nearest(fig, end, p, dist, 0.04) * 1000)).toFixed(1)} мм, ${a.text('r')} | ${a.text('l')}`);
  const rel = { p: V(0, 0, 0).setFromMatrixPosition(own), q: new THREE.Quaternion().setFromRotationMatrix(own) };
  return {
    arms: { r: { ...a.arm.r }, l: { ...a.arm.l } },
    dress(b) { b.grasp(left, ['l']); b.fingers.r = a.fingers.r; b.arm.r = { ...b.arm.r, ...a.arm.r }; b.arm.l = { ...b.arm.l, ...a.arm.l }; return b; },
    /** Левая рука: рукоять в точке p, её ось axis (от большого пальца к мизинцу); правая ложится на левую. roll — куда смотрит левая ладонь (примерно). */
    put(b, { p, axis, poles, roll, firm = 6 }, iters = 40) {
      const l = b.reach('l', (h) => [at(h.hold, p), along(h.dir, axis.clone().normalize()), elbowTo(h, poles.l, 100), roll ? along(h.palm, roll.clone().normalize(), firm) : 0], { iters, stiff: 1.5, lim });
      const m = b.world()[b.id('hand_l')], q = new THREE.Quaternion().setFromRotationMatrix(m).multiply(rel.q), t = rel.p.clone().applyMatrix4(m);
      const e = planted(b, 'r', { p: t, q, pole: poles.r, wrist: 0, k: 100, lim: { hand: [-50, 50] } }, { iters });
      return { l: l.error, r: e.error, tilt: e.tilt, off: b.joint('hand_r').distanceTo(t) * 1000 };
    },
  };
}

/** Самая короткая длина троса за повтор: рукоять в левой руке по кадрам (gripL — записана как отражённая). */
export function ropeOf({ at: [x, z], turn, pulley }, grips) {
  const w = V(0, 0, LINE + WHEEL).applyAxisAngle(V(0, 1, 0), turn * Math.PI / 180).add(V(x, pulley, z));
  return round(Math.min(...grips.map((g) => {
    const p = V(-g[0], g[1], g[2]), d = V(1, 0, 0).applyQuaternion(new THREE.Quaternion(g[3], g[4], g[5], g[6])); d.x = -d.x;
    const y = w.clone().sub(p); y.addScaledVector(d, -y.dot(d)).normalize();
    return Math.sqrt(p.addScaledVector(d, OFF).addScaledVector(y, END).distanceToSquared(w) - WHEEL ** 2);
  })));
}
export { cm, deg };
