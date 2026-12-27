import * as THREE from 'three';
import { SIDES, type Kit } from './kit';

// Снаряды: брусья.

/**
 * Уличные брусья: две круглые жерди, каждая на двух стойках, стойки прикручены к полу.
 * height — верх жердей, width — между их осями, length — длина жерди, posts — стойки от её середины, r — радиус жерди; z — середина брусьев вдоль жердей.
 * across — жерди поперёк взгляда: одна проходит над z = 0, вторая — на width впереди.
 */
export interface ParallelBars { kind: 'parallelbars'; height: number; width: number; length: number; posts: number; r: number; z?: number; across?: boolean }
/**
 * Длинные брусья, по которым идут на руках: человек остаётся в кадре, а назад едут жерди вместе со стойками. every — расстояние между стойками, close — ближайшая к человеку, когда брусья не сдвинуты.
 * Насколько они уехали — tracks.rail: поворот вокруг x, полный оборот — одно расстояние между стойками (scripts/moves/lib/traps-walk.mjs, wayTrack).
 */
export interface LongBars { kind: 'longbars'; height: number; width: number; r: number; every: number; close: number }

/** Стойка от пола до жерди: из толстой трубы выходит тонкая, между ними муфта, внизу круглая опора на болтах. y — ось жерди. */
function post({ bar, mat }: Kit, to: THREE.Object3D, x: number, z: number, y: number, r: number) {
  const F = mat('frame'), S = mat('steel'), neck = y * 0.62;
  bar(to, F, [x, 0.01, z], [x, neck, z], 0.03, 28);
  bar(to, mat('rubber'), [x, neck - 0.014, z], [x, neck + 0.016, z], 0.036, 28);
  bar(to, S, [x, neck, z], [x, y - r * 0.5, z], 0.0205, 24);
  bar(to, F, [x, 0, z], [x, 0.014, z], 0.085, 36, 0.081);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, c = [x + 0.058 * Math.cos(a), z + 0.058 * Math.sin(a)]; bar(to, S, [c[0], 0.012, c[1]], [c[0], 0.022, c[1]], 0.009, 6); }
}
/** Жердь вдоль z с заглушками на концах. */
function rail({ bar, mat }: Kit, to: THREE.Object3D, x: number, y: number, z0: number, z1: number, r: number) {
  bar(to, mat('steel'), [x, y, z0], [x, y, z1], r, 36);
  for (const [z, s] of [[z0, -1], [z1, 1]]) bar(to, mat('rubber'), [x, y, z - s * 0.012], [x, y, z + s * 0.006], r * 1.06, 32);
}

export function parallelbars(k: Kit, g: ParallelBars) {
  const o = new THREE.Group(), y = g.height - g.r;
  k.group.add(o);
  if (g.across) { o.rotation.y = Math.PI / 2; o.position.z = g.width / 2; } else o.position.z = g.z ?? 0;
  for (const s of SIDES) {
    const x = (s * g.width) / 2;
    rail(k, o, x, y, -g.length / 2, g.length / 2, g.r);
    for (const e of SIDES) post(k, o, x, e * g.posts, y, g.r);
  }
}

export function longbars(k: Kit, g: LongBars) {
  const o = new THREE.Group(), y = g.height - g.r, x = g.width / 2, back = -6, front = 7; // сколько пролётов позади и впереди: концов не видно
  o.userData.moving = true;
  k.group.add(o);
  for (const s of SIDES) {
    rail(k, o, s * x, y, g.close + (back - 0.3) * g.every, g.close + (front + 0.3) * g.every, g.r);
    for (let i = back; i <= front; i++) post(k, o, s * x, g.close + i * g.every, y, g.r);
  }
  k.poses.push(({ at }) => {
    if (!at.rail) return;
    const m = Math.atan2(at.rail[3], at.rail[6]) / Math.PI;
    o.position.z = -(m - Math.floor(m)) * g.every;
  });
  // в кадр помещается пролёт вокруг человека, дальше брусья уходят за край
  k.reach.push(() => SIDES.flatMap((s) => SIDES.flatMap((e) => [0, g.height].map((h) => new THREE.Vector3(s * (x + 0.085), h, e * 0.62)))));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CaldipsGear = ParallelBars | LongBars;
export const CALDIPS = { parallelbars, longbars };
