import * as THREE from 'three';
import type { Move, View } from './stage';

// Как показ вписан в кадр. Отдельно от сцены, чтобы то же самое могла посчитать проверка scripts/moves/frame.mjs.

/** Угол зрения камеры, градусы. */
export const FOV = 26;

/** Кадры, снаряды которых должны поместиться: внизу, наверху и на полпути; move.fit — если снаряд уходит дальше в другое время. */
export const spotsOf = (move: Move) => {
  const work = move.phases.filter((p) => p.id === 'up');
  const spots = work.length ? work.flatMap((p) => [0, 0.25, 0.5, 0.75, 1].map((k) => p.from + (p.to - p.from) * k)) : [0];
  return [...spots, ...(move.fit ?? [])].map((t) => Math.round(t * move.fps) % move.count);
};

/** Крайние точки тела; несимметричное записано как есть, иначе — вместе с отражением. */
export const hullOf = (move: Move) => move.hull.flatMap(([x, y, z]) => (move.sided ? [new THREE.Vector3(x, y, z)] : [new THREE.Vector3(x, y, z), new THREE.Vector3(-x, y, z)]));

/** Точка и расстояние, при которых всё нужное вписано в кадр с этой стороны; крупный план — как задан. */
export function fitView(points: THREE.Vector3[], { az, el: up, at, dist }: View, aspect: number, margin: number) {
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(up);
  const back = new THREE.Vector3(-Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  if (at && dist) { const target = new THREE.Vector3(...at); return { target, position: target.clone().addScaledVector(back, dist), d: dist }; }
  const right = new THREE.Vector3(0, 1, 0).cross(back).normalize(), upv = back.clone().cross(right);
  const ty = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * (1 - 2 * margin), tx = ty * aspect;
  const target = new THREE.Vector3(0, 0.55, 0.25);
  let d = 4;
  for (let it = 0; it < 24; it++) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of points) {
      const v = p.clone().sub(target), depth = d - v.dot(back), x = v.dot(right) / depth / tx, y = v.dot(upv) / depth / ty;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    target.addScaledVector(right, ((x0 + x1) / 2) * tx * d * 0.8).addScaledVector(upv, ((y0 + y1) / 2) * ty * d * 0.8);
    d *= 1 + (Math.max(x1 - x0, y1 - y0) / 2 - 1) * 0.8;
  }
  return { target, position: target.clone().addScaledVector(back, d), d };
}
