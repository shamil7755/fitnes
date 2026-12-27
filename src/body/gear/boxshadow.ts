import * as THREE from 'three';
import { gameball } from './balls';
import { headguard, rival, type HeadGuard, type Rival } from './boxshadow-rival';
import type { Kit, P3, Sample } from './kit';

/** Разметка на полу для шагов по кругу: кольцо и точка посередине, где стоит воображаемый соперник. */
export interface BoutRing { kind: 'boutring'; /** радиус кольца, м */ r: number }
export function boutring(k: Kit, g: BoutRing) {
  const M = k.mat('cord'), lay = (geo: THREE.BufferGeometry) => { const o = k.add(k.group, geo, M, 0, 0.0025, 0); o.castShadow = false; return o; };
  const line = (r: number, w: number) => new THREE.LatheGeometry([[r + w, 0], [r + w * 0.7, 0.002], [r - w * 0.7, 0.002], [r - w, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 160);
  lay(line(g.r, 0.011));
  lay(new THREE.CylinderGeometry(0.034, 0.036, 0.003, 48));
}

/** Верёвка, натянутая между двумя стойками вдоль взгляда: y — высота, half — от середины до стойки, м. */
export interface DuckLine { kind: 'duckline'; y: number; half: number }
export function duckline(k: Kit, g: DuckLine) {
  const F = k.mat('frame'), R = k.mat('rubber'), C = k.mat('cord'), top = g.y + 0.07;
  for (const s of [1, -1] as const) {
    const z = s * g.half, disc = (r: number, q: number, h: number, y: number, m: THREE.Material) => k.add(k.group, new THREE.CylinderGeometry(q, r, h, 56), m, 0, y + h / 2, z);
    disc(0.15, 0.15, 0.008, 0, R); disc(0.146, 0.128, 0.022, 0.008, F); disc(0.03, 0.024, 0.05, 0.03, R);
    k.bar(k.group, F, [0, 0.03, z], [0, top, z], 0.0145, 28);
    k.add(k.group, new THREE.SphereGeometry(0.0175, 24, 16), R, 0, top, z);
    // верёвка обходит стойку двумя витками, хвост висит
    for (const d of [-0.0065, 0.0065]) k.add(k.group, new THREE.TorusGeometry(0.0195, 0.0062, 12, 36), C, 0, g.y + d, z).rotation.x = Math.PI / 2;
    k.tube(k.group, C, [[0.017, g.y - 0.004, z + s * 0.012], [0.028, g.y - 0.03, z + s * 0.02], [0.026, g.y - 0.15, z + s * 0.021]], 0.0052, 0.02, 12);
  }
  // под своим весом чуть провисает посередине
  const n = 24, at = (i: number) => new THREE.Vector3(0, g.y - 0.006 * (1 - (2 * i / n - 1) ** 2), (2 * i / n - 1) * (g.half - 0.017));
  k.add(k.group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => at(i))), 48, 0.0062, 12), C);
}

/** Теннисный мяч, который бросают: toss — [x, y, z, 0…1 — виден ли]; seen — точки пути, которые должны поместиться в кадр. */
export interface TossBall { kind: 'tossball'; r: number; seen: P3[] }
export function tossball(k: Kit, g: TossBall) {
  const i = k.group.children.length, p = k.poses.length, r = k.reach.length;
  gameball(k, { kind: 'gameball', style: 'tennis', r: g.r });
  k.poses.length = p; k.reach.length = r;
  const o = k.group.children[i], far = g.seen.map((v) => new THREE.Vector3(...v));
  k.poses.push(({ at: { toss } }: Sample) => { if (!toss) return; o.position.set(toss[0], toss[1], toss[2]); o.scale.setScalar(Math.max(1e-4, toss[3])); o.rotation.set(toss[2] * 2.4, 0.5, 0.3); });
  k.reach.push(() => far);
}

export type BoxshadowGear = BoutRing | DuckLine | TossBall | Rival | HeadGuard;
export const BOXSHADOW = { boutring, duckline, tossball, rival, headguard };
