import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { corners, creased, type Kit, type Sample } from './kit';
import { roller } from './rollers';

// Снаряды: раскатка на ролике, растяжка с резиной.

/**
 * Валик, ось которого повёрнута вокруг отвеса: turn, ° (0 — поперёк, вдоль x, как у roller; 90 — вдоль z). r — наружный радиус, length — длина.
 * smooth — гладкий плотный валик с неглубокими желобками, как у коротких роликов для самомассажа; без него — рельефный, как roller.
 * Путь roll — [x, y, z] середины и поворот вокруг своей оси, радианы.
 */
export interface FoamRoll { kind: 'foamroll'; r: number; length: number; turn?: number; smooth?: boolean }

/** Гладкий валик вдоль оси x: по желобкам видно, как он катится, край отверстия светлее. */
function plain(k: Kit, g: FoamRoll) {
  const o = new THREE.Group(), R = g.r, n = 12, steps = 14, bevel = 0.005, bore = R * 0.4, out: THREE.Vector2[] = [], parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n * steps; i++) {
    const a = (i / (n * steps)) * Math.PI * 2, near = Math.abs((i % steps) / steps - 0.5) * 2, q = R - 0.0032 * Math.max(0, 1 - (1 - near) / 0.2) ** 1.5;
    out.push(new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q));
  }
  const shape = new THREE.Shape(out);
  shape.holes.push(new THREE.Path().absarc(0, 0, bore, 0, Math.PI * 2, true));
  const body = new THREE.ExtrudeGeometry(shape, { depth: g.length - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 40 });
  body.translate(0, 0, -g.length / 2 + bevel);
  body.rotateY(Math.PI / 2);
  k.add(o, creased(body), k.mat('rubber'));
  for (const s of [-1, 1]) { const t = new THREE.TorusGeometry(bore + 0.002, 0.004, 14, 48); t.rotateY(Math.PI / 2); t.translate(s * (g.length / 2 - 0.0015), 0, 0); parts.push(t); }
  k.add(o, mergeGeometries(parts)!, k.mat('frame'));
  return o;
}

export function foamroll(k: Kit, g: FoamRoll) {
  const o = new THREE.Group(), spare = new THREE.Group();
  if (g.smooth) spare.add(plain(k, g)); else roller({ ...k, group: spare, poses: [], reach: [] }, { kind: 'roller', r: g.r, length: g.length });
  const drum = spare.children[0];
  drum.userData.moving = o.userData.moving = true;
  o.rotation.y = ((g.turn ?? 0) * Math.PI) / 180;
  o.add(drum);
  k.group.add(o);
  const put = ({ at }: Sample) => { const [x, y, z, a] = at.roll; o.position.set(x, y, z); drum.rotation.x = a; };
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Rollers2Gear = FoamRoll;
export const ROLLERS2 = { foamroll };
