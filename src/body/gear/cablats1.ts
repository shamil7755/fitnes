import * as THREE from 'three';
import { clip, column, hands, leave } from './cable';
import { SIDES, type Kit, type Sample } from './kit';
import { latpull, type LatPull } from './pull';

// Снаряды: тяги верхнего блока.

/** Верхний блок с грифом, на котором две параллельные ручки: ладони смотрят друг на друга. half — от середины до ручки, r — её радиус, rope — самая короткая длина троса. Рукоять — в grip. */
export interface CabNeutral extends Omit<LatPull, 'kind' | 'bend'> { kind: 'cabneutral'; half: number }
/**
 * Блочная стойка с одиночной рукоятью, которую берут то одной, то другой рукой, а между подходами она висит под роликом: z — передняя труба, pulley — высота ролика, r — радиус рукояти,
 * rope — самая короткая длина троса. Где рукоять — в tracks.handle: середина и поворот (ось рукояти — x, скоба — вдоль y).
 */
export interface CabSwap { kind: 'cabswap'; z: number; pulley: number; r: number; rope: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const WHEEL = 0.045, LINE = 0.062;

/** Готовый тренажёр без его рукояти и последнего троса: их место занимают свои. Возвращает то, что двигает груз. */
function bare(k: Kit, make: (own: Kit) => void) {
  const root = new THREE.Group(), poses: Kit['poses'] = [];
  k.group.add(root);
  make({ ...k, group: root, poses, reach: [] });
  const line = root.children.filter((c) => c.userData.live).at(-1);
  for (const c of [...root.children]) if (c.userData.moving || c === line) { c.removeFromParent(); c.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); }
  return (s: Sample) => poses.forEach((f) => f(s));
}

export function cabneutral(k: Kit, g: CabNeutral) {
  const { bar, tube, box, mat } = k, S = mat('steel'), R = mat('rubber'), load = bare(k, (own) => latpull(own, { ...g, kind: 'latpull', bend: [0.35, 16] }));
  const h = new THREE.Group(), up = 0.085, w = g.half + 0.05;
  h.userData.moving = true;
  k.group.add(h);
  bar(h, S, [-w, up, 0], [w, up, 0], 0.0145, 28);
  for (const s of SIDES) {
    bar(h, R, [s * w, up, 0], [s * (w + 0.012), up, 0], 0.019, 24);
    bar(h, R, [s * g.half, 0, -0.058], [s * g.half, 0, 0.058], g.r, 28);
    for (const e of SIDES) bar(h, S, [s * g.half, 0, e * 0.058], [s * g.half, 0, e * 0.07], g.r * 1.2, 24);
    tube(h, S, [[s * g.half, 0, -0.065], [s * g.half, 0.05, -0.065], [s * g.half, up, -0.03], [s * g.half, up, 0.03], [s * g.half, 0.05, 0.065], [s * g.half, 0, 0.065]], 0.0075, 0.03, 14);
  }
  bar(h, S, [-0.024, up, 0], [0.024, up, 0], 0.0195, 28);
  box(h, S, 0.012, 0.05, 0.026, 0, up + 0.034, 0, 0.004);
  clip(k, h, up + 0.052);
  const [yp, zp] = g.pulley, wheel = V(0, yp, zp + WHEEL), line = k.cable(k.group), x = V(1, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), m = new THREE.Matrix4();
  k.poses.push((s) => {
    if (!s.grip) return;
    const [a, b] = hands(s);
    h.position.copy(a.p).add(b.p).multiplyScalar(0.5);
    z.copy(a.d).add(b.d).setX(0).normalize();
    y.set(0, yp, zp).sub(h.position).setX(0);
    y.addScaledVector(z, -y.dot(z)).normalize();
    h.quaternion.setFromRotationMatrix(m.makeBasis(x.crossVectors(y, z), y, z));
    const end = h.position.clone().addScaledVector(y, 0.2), from = leave(wheel, end, WHEEL, -1);
    line.set(from, end);
    load({ ...s, bar: [yp - from.distanceTo(end), zp] });
  });
  k.reach.push((s) => hands(s).map(({ p }) => p.clone().setX(p.x * 1.2)));
}

export function cabswap(k: Kit, g: CabSwap) {
  const { bar, tube, handle, mat } = k, S = mat('steel'), load = bare(k, (own) => column(own, { ...g, kind: 'column', hold: 'bar' })), h = new THREE.Group();
  h.userData.moving = true;
  k.group.add(h);
  // накладка в стальной скобе, как у других одиночных рукоятей (pulldowns.ts)
  handle(h, [-0.056, 0, 0], [0.056, 0, 0], g.r);
  tube(h, S, [[-0.07, -0.006, 0], [-0.07, 0.085, 0], [-0.008, 0.195, 0], [0.008, 0.195, 0], [0.07, 0.085, 0], [0.07, -0.006, 0]], 0.0052, 0.03, 12);
  bar(h, S, [-0.074, 0, 0], [0.074, 0, 0], 0.0062, 14);
  clip(k, h, 0.189);
  const wheel = V(0, g.pulley, g.z - LINE - WHEEL), line = k.cable(k.group), q = new THREE.Quaternion();
  k.poses.push((s) => {
    const t = s.at.handle;
    if (!t) return;
    h.position.set(t[0], t[1], t[2]);
    h.quaternion.set(t[3], t[4], t[5], t[6]);
    const end = V(0, 0.253, 0).applyQuaternion(h.quaternion).add(h.position), from = leave(wheel, end, WHEEL, -1);
    line.set(from, end);
    load({ ...s, gripL: undefined, grip: { p: V(0, g.pulley, wheel.z - Math.hypot(from.distanceTo(end), WHEEL) - 0.115), q } });
  });
  k.reach.push((s) => (s.at.handle ? [V(s.at.handle[0], s.at.handle[1], s.at.handle[2])] : []));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Cablats1Gear = CabNeutral | CabSwap;
export const CABLATS1 = { cabneutral, cabswap };
