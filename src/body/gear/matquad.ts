import * as THREE from 'three';
import { corners, type Kit, type Sample } from './kit';

// Снаряды: на четвереньках и на коленях.

/**
 * Сложенные полотенца на гладком полу. track — путь полотенца, которое едет вместе с кистью или стопой: [x, z] его середины; at — оно лежит на месте.
 * size — [ширина, длина, толщина]; pad — не полотенце, а сложенный коврик под опорным коленом.
 */
export interface SlideTowels { kind: 'slidetowels'; items: { track?: string; at?: [number, number]; size: [number, number, number]; pad?: boolean }[] }

export function slidetowels(k: Kit, g: SlideTowels) {
  for (const { track, at, size: [w, l, t], pad } of g.items) {
    const o = new THREE.Group();
    k.group.add(o);
    if (pad) k.box(o, k.mat('pad'), w, t, l, 0, t / 2, 0, 0.004);
    // три слоя: верхний чуть короче, видно, что полотенце сложено
    else for (let i = 0; i < 3; i++) k.box(o, k.mat('frame'), w - i * 0.007, t / 3, l - i * 0.014, 0, ((i + 0.5) * t) / 3, -i * 0.003, 0.0034);
    if (!track) { if (at) o.position.set(at[0], 0, at[1]); continue; }
    o.userData.moving = true;
    const put = (s: Sample) => { const p = s.at[track]; if (p) o.position.set(p[0], 0, p[1]); };
    k.poses.push(put);
    k.reach.push((s) => { put(s); return corners(o); });
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type MatquadGear = SlideTowels;
export const MATQUAD = { slidetowels };
