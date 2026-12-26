// Подъём одной правой рукой на блоке: рука почти прямая, вторая стоит на месте. Стойка — onecable из src/body/gear/raises.ts.
import * as THREE from 'three';
import { V, deg, lerp, round } from './kit.mjs';
import { along, cm, elbowTo } from './body.mjs';
import { cycle, edge } from './cycle.mjs';

const OFF = 0.009, END = 0.262, LINE = 0.062, WHEEL = 0.045; // те же размеры, что в raises.ts и cable.ts

/** Самая короткая длина троса за повтор: grips — рукоять по кадрам. */
function shortest({ at, turn, pulley }, grips) {
  const w = V(0, 0, LINE + WHEEL).applyAxisAngle(V(0, 1, 0), turn * Math.PI / 180).add(V(at[0], pulley, at[1]));
  return round(Math.min(...grips.map((g) => {
    const p = V(g[0], g[1], g[2]), x = V(1, 0, 0).applyQuaternion(new THREE.Quaternion(g[3], g[4], g[5], g[6])), y = w.clone().sub(p);
    y.addScaledVector(x, -y.dot(x)).normalize();
    return Math.sqrt(p.addScaledVector(x, OFF).addScaledVector(y, END).distanceToSquared(w) - WHEEL ** 2);
  })));
}

/** arm(u) → { d, bend, axis, pole, wrist } — как в raise из delts-raise.mjs. post — стойка без длины троса: она считается здесь. */
export function oneArm(b, log, { arm, post, protraction = [0, 0], elevation = [0, 0], begin = 0, rhythm, levels }) {
  let worst = 0;
  const place = (u, iters) => {
    const { d, bend, axis, pole, wrist = 0 } = arm(u), dir = d.clone().normalize(), ax = axis.clone().normalize();
    Object.assign(b.arm.r, { protraction: lerp(protraction[0], protraction[1], u), elevation: lerp(elevation[0], elevation[1], u) });
    const r = b.reach('r', (h) => [along(h.wrist.clone().sub(h.shoulder).normalize(), dir, 60), h.a.elbow - bend, along(h.dir, ax), elbowTo(h, pole, 200)], { wrist, stiff: 2, iters, lim: { hand: [-32, 32] } });
    worst = Math.max(worst, r.error);
  };
  const a0 = arm(0);
  b.aim('r', { u: a0.d, m: a0.pole.clone().negate(), bend: a0.bend, twist: begin });
  for (let i = 0; i < 3; i++) place(0, 120);
  for (let i = 1; i <= 12; i++) place(rhythm.u(0, 'r') * i / 12, 60);
  worst = 0;
  const res = cycle(b, log, { rhythm, levels, grips: 'r', pose: (u) => { place(u, 40); }, gear: (_, tracks) => [{ kind: 'onecable', ...post, rope: shortest(post, tracks.grip) }] });
  for (const [k, name] of [[0, 'внизу'], [1, 'наверху']]) {
    const h = b.hand('r', edge(res, k).world), w = h.wrist.clone().sub(h.shoulder);
    log(`${name}: плечо ${h.shoulder.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, рукоять ${h.hold.toArray().map(cm).join(' ')}, рука поднята на ${deg(Math.acos(-w.y / w.length())).toFixed(0)}°`);
  }
  log(`самая большая ошибка подбора ${worst.toFixed(1)}, ${b.text()}`);
  return res;
}
