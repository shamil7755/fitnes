// Дыхание, которое видно: живот и рёбра фигуры поднимаются на вдохе. Рисует его снаряд breathing (src/body/gear/breath.ts), здесь — то же для расчёта поз.
import * as THREE from 'three';
import { swell } from '../../../src/body/gear/breath.ts';
import { lerp, round } from './kit.mjs';

export const BREATHING = { kind: 'breathing' };

/** Своя фигура для дышащего тела: остальные упражнения считаются на неподвижной. */
export const lungs = (fig) => Object.assign(Object.create(fig), { ibm: fig.ibm, still: fig.ibm });
/** Набрать воздух: air — [живот, рёбра], см. Breathing. После этого поверхность тела считается вместе с дыханием. */
export function breathe(fig, air) {
  fig.ibm = [...fig.still];
  for (const { name, x, z, dz } of swell(air)) { const i = fig.rig.index.get(name); fig.ibm[i] = new THREE.Matrix4().set(x, 0, 0, 0, 0, 1, 0, 0, 0, 0, z, dz, 0, 0, 0, 1).multiply(fig.still[i]); }
  return fig;
}
/**
 * Дыхание по времени: keys — [[секунда, живот, рёбра], …], первая и последняя строки одинаковые. Между ними — плавно, у каждой строки дыхание на миг замирает.
 * Возвращает (t) → [живот, рёбра].
 */
export const tide = (keys) => (t) => {
  const x = Math.max(keys[0][0], t % keys.at(-1)[0]), i = Math.max(1, keys.findIndex((k) => x < k[0])), [a, b] = [keys[i - 1], keys[i]], u = (1 - Math.cos((Math.PI * (x - a[0])) / (b[0] - a[0]))) / 2;
  return [1, 2].map((k) => round(lerp(a[k], b[k], u), 1e4));
};
