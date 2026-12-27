import { type Kit, type Sample } from './kit';
import { kettlebell } from './squats2';

// Снаряды: жим гантелей и гирь лёжа.

/**
 * Гири в жиме лёжа: рукоять лежит в ладони, шар — на предплечье. Каждая движется по своему пути из tracks (середина рукояти и поворот, семь чисел):
 * в кисти гиря чуть проворачивается, поэтому одной рукояти grip мало. kg — вес из KETTLEBELLS (squats2.ts).
 */
export interface FloorBells { kind: 'floorbells'; kg: number; tracks: string[] }

export function floorbells(k: Kit, g: FloorBells) {
  for (const name of g.tracks) {
    const own: Kit = { ...k, poses: [], reach: [] }, as = (s: Sample): Sample => ({ ...s, at: { ...s.at, bell: s.at[name] } });
    kettlebell(own, { kind: 'kettlebell', kg: g.kg });
    for (const put of own.poses) k.poses.push((s) => put(as(s)));
    for (const box of own.reach) k.reach.push((s) => box(as(s)));
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type DbbenchGear = FloorBells;
export const DBBENCH = { floorbells };
