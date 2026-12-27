import * as THREE from 'three';
import type { Skin } from './bands';
import type { Kit } from './kit';
import { edgechair } from './pushrings';

// Снаряды: мёртвый жук и лёжа на спине.

/**
 * Стул, на сиденье которого лежащий человек кладёт голени: повёрнут к нему передним краем. z — этот край, top — верх сиденья, width и depth — его ширина и глубина.
 * Сам стул — edgechair из pushrings.ts, развёрнутый кругом.
 */
export interface ShinChair { kind: 'shinchair'; z: number; top: number; width: number; depth: number }

export function shinchair(k: Kit, { z, top, width, depth }: ShinChair) {
  const o = new THREE.Group();
  o.position.z = z;
  o.rotation.y = Math.PI;
  k.group.add(o);
  edgechair({ ...k, group: o }, { kind: 'edgechair', top, width, depth });
}

/**
 * Виток ленты вокруг стопы: сама лента (band) приходит к краю подошвы и уходит от другого края, а виток держит её на стопе.
 * track — место подошвы в каждом кадре (семь чисел), at — где в её осях середина витка и как он повёрнут; местная y — вдоль стопы. skin — кожа под ним, как у Band.
 * lift — от кожи до изнанки, м. Всё это считает soleBand (scripts/moves/lib/matdead.mjs).
 */
export interface FootWrap { kind: 'footwrap'; track: string; at: number[]; skin: Skin; width: number; thick: number; lift: number }

export function footwrap(k: Kit, { track, at, skin: { r, step }, width, thick, lift }: FootWrap) {
  const AROUND = 64, LANES = [-1, -0.9, -0.45, 0, 0.45, 0.9, 1], ROW = LANES.length + 2, m = r[0].length, mid = (r.length - 1) / 2;
  // от оси до кожи: по кругу — плавно, поперёк ленты — от сечения к сечению
  const skinAt = (a: number, h: number) => {
    const y = Math.min(r.length - 1.001, Math.max(0, h / step + mid)), i = Math.floor(y), x = (a / (Math.PI * 2)) * m, j = Math.floor(x), f = x - j;
    const round = (row: number[]) => { const [p, q, s, t] = [-1, 0, 1, 2].map((d) => row[(j + d + m) % m]); return q + 0.5 * f * (s - p + f * (2 * p - 5 * q + 4 * s - t + f * (3 * (q - s) + t - p))); };
    return (round(r[i]) + (round(r[i + 1]) - round(r[i])) * (y - i)) / 1000 + lift;
  };
  const pos: number[] = [], index: number[] = [];
  for (let i = 0; i < AROUND; i++) {
    const a = (i / AROUND) * Math.PI * 2, put = (h: number, out: number) => { const d = skinAt(a, h) + out; pos.push(Math.sin(a) * d, h, Math.cos(a) * d); };
    LANES.forEach((l, j) => put((l * width) / 2, j && j < LANES.length - 1 ? thick : thick * 0.6)); // края чуть скруглены
    put(width / 2, 0); put(-width / 2, 0);
    for (let j = 0; j < ROW; j++) { const n = (j + 1) % ROW, p = i * ROW, q = ((i + 1) % AROUND) * ROW; index.push(p + j, q + j, p + n, q + j, q + n, p + n); }
  }
  const geo = new THREE.BufferGeometry(), o = new THREE.Group(), own = new THREE.Group();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(index); geo.computeVertexNormals();
  own.position.set(at[0], at[1], at[2]); own.quaternion.set(at[3], at[4], at[5], at[6]);
  o.add(own); k.group.add(o);
  k.add(own, geo, k.mat('cord'));
  o.userData.moving = true;
  k.poses.push(({ at: now }) => { const v = now[track]; o.position.set(v[0], v[1], v[2]); o.quaternion.set(v[3], v[4], v[5], v[6]).normalize(); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type MatdeadGear = ShinChair | FootWrap;
export const MATDEAD = { shinchair, footwrap };
