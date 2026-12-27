// Блин, который держат обеими руками за верхний край: пальцы на одной стороне, большие пальцы на другой. Сгибание рук с ним.
import * as THREE from 'three';
import { V, deg, round } from './kit.mjs';
import { X, along, cm, facing, spin } from './body.mjs';
import { pinching } from './grips-fingers.mjs';
import { cycle } from './cycle.mjs';

/** Блин 10 кг: радиус и толщина — как у PLATES из src/body/gear/free.ts. */
export const DISC = { R: 0.1625, w: 0.03 };

/**
 * Хват за край в точке на at ° от верха (30 — «11 и 1 час»). В осях блина: лицо (там пальцы) — +z, верх — +y, середина — в нуле.
 * Возвращает хват для Body.grasp, поворот правой кисти в осях блина и место хвата от его середины.
 */
export function edgeGrip(fig, { at = 30, ...more } = {}, log) {
  const { R, w } = DISC, H = pinching(fig, { wide: w, r: R, fingers: [[27, 6, 3], [29, 8, 4], [28, 8, 4], [25, 6, 3]], thumb: [6, 30, 30, 2, 2], tilt: -20, ...more }, log);
  const s = Math.sin(at * Math.PI / 180), c = Math.cos(at * Math.PI / 180), n = V(0, 0, -1), down = V(s, -c, 0), side = n.clone().cross(down);
  const base = (a, b, d) => new THREE.Matrix4().makeBasis(a, b, d), q = new THREE.Quaternion().setFromRotationMatrix(base(side, n, down).multiply(base(H.along, H.n, H.down).invert()));
  return { grip: { grip: H.grip, offset: H.offset, slant: H.slant }, q, p: down.clone().multiplyScalar(-R) };
}

/** Сгибание с блином: arm(k) → { u, m, bend, wrist } правой руки; блин поворачивается вместе с кистями. */
export function plateCurl(b, log, { hold, arm, rhythm, levels, gear, near }) {
  let a = 0, worst = 0, tilt = 0;
  b.grasp(hold.grip);
  const pose = (k, iters) => {
    const { u, m, bend, wrist } = arm(k), turned = (x) => spin(X, -x).multiply(hold.q);
    const r = b.reach('r', (h, [x]) => {
      const up = h.elbow.clone().sub(h.shoulder).normalize(), fore = h.wrist.clone().sub(h.elbow).normalize();
      return [along(up, u, 30), (h.hold.x - hold.p.x) * 1000, deg(Math.atan2(fore.dot(m), fore.dot(u))) - bend, facing(h.m, turned(x))];
    }, { extra: [[a, -40, 230]], iters, wrist, stiff: 3, lim: { hand: [-45, 40], deviation: [-32, 34], supination: [-178, 20] } });
    a = r.extra[0];
    const t = b.plant('r', turned(a));
    b.mirror('r', ['arm']);
    const S = spin(X, -a), C = b.hand('r').hold.clone().sub(hold.p.clone().applyQuaternion(S)).setX(0);
    worst = Math.max(worst, r.error); tilt = Math.max(tilt, t);
    return { C, S, tracks: { disc: [...C.toArray().map((v) => round(v)), ...S.toArray().map((v) => round(v, 1e5))] } };
  };
  b.aim('r', { ...arm(0), twist: -80 });
  for (let i = 0; i < 6; i++) pose(0, 150);
  const k0 = rhythm.u(0, 'r');
  for (let i = 0; i <= 16; i++) { const f = pose(k0 * i / 16, 60); if (i % 4 === 0) log(`${(k0 * i / 16).toFixed(2)}: блин ${f.C.toArray().map(cm).join(' ')}, наклон ${a.toFixed(0)}°, ${b.text()}`); }
  worst = tilt = 0;
  const res = cycle(b, log, { rhythm, levels, gear, pose: (k) => ({ tracks: pose(k, 40).tracks }) });
  log(`самая большая ошибка подбора ${worst.toFixed(1)}, кисть доворачивается до ${tilt.toFixed(1)}°`);
  near?.(res);
  return res;
}
