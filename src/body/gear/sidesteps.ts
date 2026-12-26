import * as THREE from 'three';
import { column, type Column } from './cable';
import { grabbar, type GrabBar } from './kick';
import type { Kit, Sample } from './kit';

// Снаряды: шаги в сторону и отдельные навыки.

/**
 * Блочная стойка с манжетой, которую можно поставить с любой стороны от человека: at — место передней трубы [x, z], turn — куда смотрит ролик:
 * 0 — вперёд (стойка за спиной), −90 — вправо от человека (стойка слева), °. rail — поручень для руки: высота, вылет от трубы, половина длины и радиус.
 * Где манжета — в tracks.cuff, в осях мира.
 */
export interface SideCuff extends Omit<Column, 'kind' | 'z' | 'face' | 'hold'> { kind: 'sidecuff'; at: [number, number]; turn: number; rail?: Omit<GrabBar, 'kind' | 'z'> }

export function sidecuff(k: Kit, { at, turn, rail, ...g }: SideCuff) {
  const place = (a: number) => { const o = new THREE.Group(); o.position.set(at[0], 0, at[1]); o.rotation.y = a * Math.PI / 180; o.updateMatrixWorld(true); k.group.add(o); return o; };
  const home = place(turn), back = home.matrix.clone().invert(), poses: Kit['poses'] = [];
  column({ ...k, group: home, poses, reach: [] }, { ...g, kind: 'column', z: 0, face: 1, hold: 'cuff' });
  if (rail) grabbar({ ...k, group: place(turn + 180) }, { kind: 'grabbar', z: 0, ...rail });
  // манжета приходит в осях мира, а стойка собрана в своих
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), spin = new THREE.Quaternion().setFromRotationMatrix(back);
  k.poses.push((s: Sample) => {
    const c = s.at.cuff;
    if (!c) return;
    p.set(c[0], c[1], c[2]).applyMatrix4(back);
    q.set(c[3], c[4], c[5], c[6]).premultiply(spin);
    for (const f of poses) f({ ...s, at: { ...s.at, cuff: [p.x, p.y, p.z, q.x, q.y, q.z, q.w] } });
  });
  k.reach.push(({ at: { cuff } }) => (cuff ? [new THREE.Vector3(cuff[0], cuff[1], cuff[2])] : []));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type SidestepsGear = SideCuff;
export const SIDESTEPS = { sidecuff };
