import * as THREE from 'three';
import type { Kit, Sample } from './kit';
import { stretchchair, type StretchChair } from './stretch3';
import { footstrap, type FootStrap } from './stretch4';

// Снаряды: шпагаты, пах, сгибатели бедра.

/** Тот же стул, что stretchchair, но с другой высотой сиденья: top — его верх, м; за верхнюю трубу спинки (height) держатся рукой. */
export interface HipChair extends Omit<StretchChair, 'kind'> { kind: 'hipchair'; top: number }

const TOP = 0.481; // верх сиденья у stretchchair
export function hipchair(k: Kit, { top, height, ...g }: HipChair) {
  const o = new THREE.Group(), s = top / TOP;
  o.scale.y = s;
  k.group.add(o);
  stretchchair({ ...k, group: o }, { ...g, kind: 'stretchchair', height: height / s });
}

/** Ремень вокруг стопы, оба конца — в одном правом кулаке; остальное — как у footstrap. */
export interface OneStrap extends Omit<FootStrap, 'kind'> { kind: 'onestrap' }

/** Второй конец лежит в том же кулаке поверх первого: кадр, в котором «левая» рука — отражение правой, стоящей там же. */
const both = (s: Sample): Sample => {
  const { p, q } = s.grip!, c = new THREE.Vector3(0, 0.0036, 0).applyQuaternion(q).add(p);
  return { ...s, gripL: { p: c.setX(-c.x), q: new THREE.Quaternion(q.x, -q.y, -q.z, q.w) } };
};
export function onestrap(k: Kit, g: OneStrap) {
  const poses: Kit['poses'] = [], reach: Kit['reach'] = [];
  footstrap({ ...k, poses, reach }, { ...g, kind: 'footstrap' });
  k.poses.push((s) => poses.forEach((f) => f(both(s))));
  k.reach.push((s) => reach.flatMap((f) => f(both(s))));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type StrhipGear = HipChair | OneStrap;
export const STRHIP = { hipchair, onestrap };
