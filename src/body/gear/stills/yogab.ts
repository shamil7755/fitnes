import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Kit, P3 } from '../kit';

// Снаряды только для картинок йоги: валик (болстер) и ремень.

/** Мягкий валик: at — середина нижней стороны, size — ширина, высота, длина (вдоль z), turn — поворот вокруг вертикали, °. */
interface Bolster { kind: 'bolster'; at: P3; size: P3; turn?: number }
/** Ремень по точкам pts; side — куда смотрит его ширина в каждой точке, width — ширина. */
interface Strap { kind: 'strap'; pts: P3[]; side: P3[]; width: number }

function bolster(k: Kit, { at: [x, y, z], size: [w, h, l], turn = 0 }: Bolster) {
  const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, l, 10, Math.min(w, h) * 0.46), k.mat('pad'));
  o.position.set(x, y + h / 2, z); o.rotation.y = turn * Math.PI / 180; o.castShadow = o.receiveShadow = true;
  k.group.add(o);
}

function strap(k: Kit, { pts, side, width }: Strap) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), n = pts.length - 1, STEP = 10, pos: number[] = [], idx: number[] = [], t = 0.0016;
  for (let i = 0; i <= n * STEP; i++) {
    const u = i / (n * STEP), j = Math.min(n - 1, Math.floor(i / STEP)), f = i / STEP - j, p = curve.getPoint(u), d = curve.getTangent(u);
    const s = new THREE.Vector3(...side[j]).lerp(new THREE.Vector3(...side[j + 1]), f).addScaledVector(d, 0);
    s.addScaledVector(d, -s.dot(d)).normalize();
    const m = d.clone().cross(s);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = p.clone().addScaledVector(s, a * width / 2).addScaledVector(m, b * t); pos.push(v.x, v.y, v.z); }
    if (i) for (let e = 0; e < 4; e++) { const a = (i - 1) * 4 + e, b = (i - 1) * 4 + ((e + 1) % 4); idx.push(a, b, a + 4, b, b + 4, a + 4); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const flat = g.toNonIndexed(); flat.computeVertexNormals();
  const m = (k.mat('pad') as THREE.MeshStandardMaterial).clone(); m.side = THREE.DoubleSide;
  const o = new THREE.Mesh(flat, m); o.castShadow = o.receiveShadow = true;
  const base = k.mat('pad') as THREE.MeshStandardMaterial; o.onBeforeRender = () => { m.color.copy(base.color); };
  k.group.add(o);
}

export const GEAR = { bolster, strap };
