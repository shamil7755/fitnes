import * as THREE from 'three';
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

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type MatdeadGear = ShinChair;
export const MATDEAD = { shinchair };
