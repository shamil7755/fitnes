import * as THREE from 'three';
import { hands } from './cable';
import { SIDES, type Kit } from './kit';

// Снаряды: жимы штанги, резины и блоков над головой.

/** Гимнастическая палка в двух руках: r — радиус, half — половина длины, м. Место — tracks.bar: [высота, z], как у штанги. */
export interface PressStick { kind: 'pressstick'; r: number; half: number }

export function pressstick(k: Kit, g: PressStick) {
  const o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  // деревянная палка с тонкими кольцами слоёв и резиновыми наконечниками
  k.rod(o, k.mat('pad'), g.r, g.half * 2 - 0.04, 0);
  for (const s of SIDES) {
    k.rod(o, k.mat('rubber'), g.r + 0.0022, 0.045, s * (g.half - 0.0225));
    k.rod(o, k.mat('steel'), g.r + 0.0009, 0.006, s * (g.half - 0.05));
  }
  k.poses.push(({ bar }) => { if (bar) o.position.set(0, bar[0], bar[1]); });
  k.reach.push(({ bar }) => (bar ? SIDES.map((s) => new THREE.Vector3(s * g.half, bar[0], bar[1])) : []));
}

/**
 * Трубчатый эспандер с двумя рукоятями, человек стоит на его середине. r и rest — радиус трубки и её длина от стопы до стропы в покое, м; grip — радиус рукояти;
 * foot — где трубка выходит из-под правой стопы: [от середины, z]. Куда уходит от правой руки стропа, которая обходит предплечье сзади, — в tracks.strap, а где трубка лежит на предплечье — в tracks.tube.
 */
export interface StandTube { kind: 'standtube'; r: number; rest: number; grip: number; foot: [number, number] }

/** Длина стропы от середины рукояти до втулки, в которую вставлена трубка, м. Её знает и scripts/moves/barpress.mjs. */
const STRAP = 0.17;
export function standtube(k: Kit, g: StandTube) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), [x, z] = g.foot, flat = g.r * 0.62;
  // под стопами трубка сплющена, между ними лежит на полу
  k.tube(k.group, k.mat('cord'), [[-x, flat * 2.6, z], [-x + 0.012, flat, z], [x - 0.012, flat, z], [x, flat * 2.6, z]], flat, 0.012, 14);
  const sides = SIDES.map((s) => {
    // трубка тонкая и человека не закрывает, поэтому сбоку она не бледнеет: материалы общие
    const o = new THREE.Group(), R = k.mat('rubber'), C = k.mat('cord');
    const lines = [0, 1].map(() => k.add(k.group, new THREE.CylinderGeometry(g.r, g.r, 1, 16), C)), bend = k.add(k.group, new THREE.SphereGeometry(g.r, 16, 10), C);
    for (const m of [o, bend, ...lines]) m.userData.moving = true;
    for (const m of [bend, ...lines]) m.userData.live = true;
    k.group.add(o);
    // рукоять: резиновая накладка, две ветви тканевой стропы и стальная втулка
    k.handle(o, [-0.058, 0, 0], [0.058, 0, 0], g.grip);
    for (const e of SIDES) k.beam(o, R, [e * 0.068, -0.012, 0], [e * 0.012, STRAP - 0.02, 0], 0.004, 0.022, 0.002);
    k.bar(o, R, [-0.072, 0, 0], [0.072, 0, 0], 0.006, 14);
    k.bar(o, k.mat('steel'), [0, STRAP - 0.03, 0], [0, STRAP + 0.005, 0], 0.011, 20);
    return { o, lines, bend, foot: V(s * x, flat * 2.4, z) };
  });
  const end = V(), over = V(), d = V(), Y = V(), Z = V(), basis = new THREE.Matrix4();
  k.poses.push((sample) => {
    const { strap: to, tube } = sample.at;
    if (sample.grip && to && tube) hands(sample).forEach(({ p, d: axis }, i) => {
      const { o, lines, bend, foot } = sides[i], s = -SIDES[i];
      Y.set(s * to[0], to[1], to[2]);
      Y.addScaledVector(axis, -Y.dot(axis)).normalize();
      o.position.copy(p);
      o.quaternion.setFromRotationMatrix(basis.makeBasis(axis, Y, Z.crossVectors(axis, Y)));
      end.copy(p).addScaledVector(Y, STRAP);
      over.set(s * tube[0], tube[1], tube[2]);
      const thin = 1 / Math.sqrt(Math.max(1, (end.distanceTo(over) + over.distanceTo(foot)) / g.rest)); // резина тянется и становится тоньше
      for (const [j, a, b] of [[0, end, over], [1, over, foot]] as const) {
        d.copy(b).sub(a);
        lines[j].scale.set(thin, d.length(), thin);
        lines[j].position.copy(a).add(b).multiplyScalar(0.5);
        lines[j].quaternion.setFromUnitVectors(UP, d.normalize());
      }
      bend.position.copy(over);
      bend.scale.setScalar(thin);
    });
  });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type BarpressGear = PressStick | StandTube;
export const BARPRESS = { pressstick, standtube };
