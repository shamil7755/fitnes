import * as THREE from 'three';
import { type Kit, type Sample } from './kit';

// Снаряды: пилатес: кольцо.

/**
 * Кольцо для пилатеса, которое пружинит: тонкий обод и две мягкие накладки на концах его оси x. r — от середины до оси обода, pad — толщина накладки снаружи.
 * Место — tracks.ring: середина и поворот (семь чисел); tracks.squeeze — [доля обычной ширины]: сжатое кольцо становится овалом, а длина обода остаётся прежней.
 */
export interface SpringRing { kind: 'springring'; r: number; pad: number }

/** Во сколько раз овал выше круглого кольца, если вширь он сжат до доли k. */
const taller = (k: number) => { let b = 2 - k; for (let i = 0; i < 6; i++) { const h = ((k - b) / (k + b)) ** 2; b = 2 / (1 + h / 4 + (h * h) / 64) - k; } return b; };
/** Скруглённый прямоугольник вместо круга: точка на нём под углом a. */
const soft = (v: number, n: number) => Math.sign(v) * Math.abs(v) ** (2 / n);

/** Накладка на конце оси x: подушечка вокруг обода, снаружи почти плоская, со скруглёнными краями. */
function pillow(r: number, pad: number) {
  const N = 28, M = 28, E = 0.058 / r, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = -Math.cos((Math.PI * i) / N), t = E * u, thick = (1 - Math.abs(u) ** 6) ** 0.4, wide = 0.025 * (1 - Math.abs(u) ** 3.4) ** (1 / 3.4), flat = 0.45 * r * (1 / Math.cos(t) - 1);
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2, s = soft(Math.sin(a), 3.4), d = r + s * thick * (s > 0 ? pad + flat : 0.011);
      pos.push(d * Math.cos(t), d * Math.sin(t), wide * soft(Math.cos(a), 3.4));
      if (i < N) { const p = i * M + j, q = i * M + ((j + 1) % M); idx.push(p, q, p + M, q, q + M, p + M); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function springring(k: Kit, { r, pad }: SpringRing) {
  const o = new THREE.Group(), band: THREE.Vector2[] = [];
  o.userData.moving = true;
  k.group.add(o);
  for (let j = 0; j <= 20; j++) { const a = (j / 20) * Math.PI * 2; band.push(new THREE.Vector2(r + 0.0035 * soft(Math.cos(a), 4), 0.011 * soft(Math.sin(a), 4))); }
  k.add(o, new THREE.LatheGeometry(band, 96).rotateX(Math.PI / 2), k.mat('cord'));
  k.add(o, pillow(r, pad), k.mat('rubber'));
  k.add(o, pillow(r, pad).rotateZ(Math.PI), k.mat('rubber'));
  const put = ({ at }: Sample) => {
    const p = at.ring, w = at.squeeze?.[0] ?? 1;
    if (!p) return;
    o.position.set(p[0], p[1], p[2]); o.quaternion.set(p[3], p[4], p[5], p[6]); o.scale.set(w, taller(w), 1);
  };
  k.poses.push(put);
  k.reach.push((s) => { put(s); o.updateMatrixWorld(true); return Array.from({ length: 12 }, (_, i) => { const a = (i / 6) * Math.PI; return new THREE.Vector3((r + pad) * Math.cos(a), r * Math.sin(a), 0).applyMatrix4(o.matrixWorld); }); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type PilringGear = SpringRing;
export const PILRING = { springring };
