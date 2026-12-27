import * as THREE from 'three';
import { SIDES, type Kit, type Sample } from './kit';
import { wall, type Wall } from './stretch';

// Снаряды: икры, голень и стопа: растяжка и раскатка.

/** Стена без плинтуса: на неё у самого пола ложатся пальцы стопы. Размеры — как у wall. */
export interface PlainWall extends Omit<Wall, 'kind'> { kind: 'plainwall' }

export function plainwall(k: Kit, g: PlainWall) {
  wall(k, { ...g, kind: 'wall' });
  const o = k.group.children[k.group.children.length - 1];
  o.remove(o.children[1]);
}

/**
 * Ручной массажный ролик, вроде скалки: на стержне длиной 2 × half крутится мягкая бочка (от середины до её края — roll, радиус r), по концам — две рукояти радиуса handle.
 * Пути: stick — [x, y, z] середины и поворот (x — вдоль стержня), spin — угол бочки, радианы.
 */
export interface RollStick { kind: 'rollstick'; half: number; r: number; roll: number; handle: number }
/** Массажный мяч радиуса r с крупной ребристой сеткой. Путь ball: [x, y, z] середины и поворот вокруг оси x, радианы. */
export interface MassBall { kind: 'massball'; r: number }

export function rollstick(k: Kit, g: RollStick) {
  const { bar, mat } = k, o = new THREE.Group(), drum = new THREE.Group(), S = mat('steel'), R = mat('rubber'), P = mat('pad');
  o.userData.moving = drum.userData.moving = true;
  k.group.add(o);
  o.add(drum);
  bar(o, S, [-g.half + 0.01, 0, 0], [g.half - 0.01, 0, 0], 0.006, 20);
  for (const s of SIDES) {
    // рукоять: утолщается к концам, у бочки — бортик
    bar(o, R, [s * (g.roll + 0.009), 0, 0], [s * g.half, 0, 0], g.handle, 28);
    bar(o, R, [s * (g.roll + 0.006), 0, 0], [s * (g.roll + 0.013), 0, 0], g.handle + 0.0035, 28);
    bar(o, R, [s * (g.half - 0.012), 0, 0], [s * g.half, 0, 0], g.handle + 0.003, 28);
  }
  // бочка из шести шипованных колец: по продольным рёбрам видно, как она крутится
  const n = 6, w = (g.roll * 2) / n, ribs = 10, rib: THREE.Vector2[] = [];
  for (let i = 0; i <= ribs * 8; i++) { const a = (i / (ribs * 8)) * Math.PI * 2, q = g.r - 0.0035 * (0.5 - 0.5 * Math.cos(a * ribs)) ** 2; rib.push(new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q)); }
  for (let i = 0; i < n; i++) {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(rib), { depth: w - 0.007, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelOffset: -0.002, bevelSegments: 2, curveSegments: 1 });
    geo.translate(0, 0, -(w - 0.007) / 2);
    geo.rotateY(Math.PI / 2);
    geo.rotateX(((i % 2) * Math.PI) / ribs);
    k.add(drum, geo, P, -g.roll + (i + 0.5) * w, 0, 0);
  }
  bar(drum, R, [-g.roll + 0.001, 0, 0], [g.roll - 0.001, 0, 0], g.r - 0.0055, 32);
  const put = ({ at }: Sample) => { const v = at.stick; o.position.set(v[0], v[1], v[2]); o.quaternion.set(v[3], v[4], v[5], v[6]).normalize(); drum.rotation.x = at.spin[0]; };
  k.poses.push(put);
  k.reach.push((s) => { put(s); o.updateMatrixWorld(true); return SIDES.map((e) => new THREE.Vector3(e * g.half, 0, 0).applyMatrix4(o.matrixWorld)); });
}

export function massball(k: Kit, g: MassBall) {
  const o = new THREE.Group(), R = g.r;
  o.userData.moving = true;
  k.group.add(o);
  k.add(o, new THREE.SphereGeometry(R - 0.0012, 40, 28), k.mat('rubber'));
  // рёбра: три больших круга и восемь пупырышек между ними
  for (const [x, y, z] of [[0, 0, 0], [Math.PI / 2, 0, 0], [0, Math.PI / 2, 0]]) { const t = new THREE.TorusGeometry(R - 0.0016, 0.0024, 10, 56); t.rotateX(x); t.rotateY(y); t.rotateZ(z); k.add(o, t, k.mat('pad')); }
  const c = R / Math.sqrt(3);
  for (const x of SIDES) for (const y of SIDES) for (const z of SIDES) k.add(o, new THREE.SphereGeometry(0.0058, 16, 12), k.mat('pad'), x * (c - 0.0024), y * (c - 0.0024), z * (c - 0.0024));
  const put = ({ at }: Sample) => { const [x, y, z, a] = at.ball; o.position.set(x, y, z); o.rotation.x = a; };
  k.poses.push(put);
  k.reach.push((s) => { put(s); return SIDES.flatMap((e) => [new THREE.Vector3(o.position.x + e * R, o.position.y, o.position.z), new THREE.Vector3(o.position.x, o.position.y + e * R, o.position.z)]); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Calves4Gear = PlainWall | RollStick | MassBall;
export const CALVES4 = { plainwall, rollstick, massball };
