import * as THREE from 'three';
import { type Kit } from './kit';

// Снаряды: барре: махи у станка.

/** Черта на полу, которую ведёт носок: точки [x, z] по порядку, width — ширина черты. */
export interface FloorArc { kind: 'barrearc'; way: [number, number][]; width?: number }

function barrearc(k: Kit, { way, width = 0.01 }: FloorArc) {
  const line = new THREE.CatmullRomCurve3(way.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = 120, P: number[] = [], I: number[] = [], up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= n; i++) {
    const p = line.getPointAt(i / n), side = line.getTangentAt(i / n).cross(up).normalize().multiplyScalar(width / 2);
    P.push(p.x - side.x, 0.0012, p.z - side.z, p.x + side.x, 0.0012, p.z + side.z);
    if (i < n) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setIndex(I);
  geo.computeVertexNormals();
  k.add(k.group, geo, k.mat('cord')).castShadow = false;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Barre1Gear = FloorArc;
export const BARRE1 = { barrearc };
