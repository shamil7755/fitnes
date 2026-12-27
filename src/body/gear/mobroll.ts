import * as THREE from 'three';
import { towelroll } from './breath';
import { corners, type Kit, type Sample } from './kit';

// Снаряды: раскатка роллом и лёжа.

/**
 * Полотенце, свёрнутое валиком, под одним коленом: x, z — середина, floor — на чём лежит, radius — его радиус, width — длина.
 * Путь squash — на сколько м валик примят сверху: он становится ниже и чуть шире, а с пола не съезжает.
 */
export interface KneeRoll { kind: 'kneeroll'; radius: number; floor: number; x: number; z: number; width: number }

export function kneeroll(k: Kit, g: KneeRoll) {
  const o = new THREE.Group();
  o.userData.moving = true;
  towelroll({ ...k, group: o }, { kind: 'towelroll', radius: g.radius, floor: 0, z: 0, width: g.width });
  o.position.set(g.x, g.floor, g.z);
  k.group.add(o);
  const put = ({ at }: Sample) => { const s = 1 - (at.squash?.[0] ?? 0) / (g.radius * 2); o.scale.set(1, s, 1 / Math.sqrt(s)); };
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type MobrollGear = KneeRoll;
export const MOBROLL = { kneeroll };
