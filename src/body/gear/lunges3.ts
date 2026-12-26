import * as THREE from 'three';
import { barbell } from './free';
import type { Kit } from './kit';

// Снаряды: выпады и приседания со штангой.

/** Штанга, которая едет вместе с телом куда угодно: середина и поворот — в tracks.rod (ось грифа — x). plates — блины с одной стороны, кг. */
export interface BodyBar { kind: 'bodybar'; plates: number[] }
/** Ящик для приседаний: top — высота сиденья, width — вдоль x, depth — вдоль z, z — где передний край. Сверху — плотная накладка. */
export interface SquatBox { kind: 'squatbox'; top: number; width: number; depth: number; z: number }

export function bodybar(k: Kit, g: BodyBar) {
  const o = new THREE.Group(), reach: Kit['reach'] = [];
  k.group.add(o);
  o.userData.moving = true;
  barbell({ ...k, group: o, poses: [], reach }, { kind: 'barbell', plates: g.plates });
  const put = (r: number[]) => { o.position.set(r[0], r[1], r[2]); o.quaternion.set(r[3], r[4], r[5], r[6]); };
  k.poses.push(({ at }) => put(at.rod));
  k.reach.push((s) => { put(s.at.rod); o.updateMatrix(); return reach.flatMap((f) => f({ ...s, bar: [0, 0] })).map((p) => p.applyMatrix4(o.matrix)); });
}

export function squatbox(k: Kit, g: SquatBox) {
  const { box, bar, group, mat } = k, F = mat('frame'), R = mat('rubber'), z = g.z - g.depth / 2, pad = 0.045, h = g.top - pad, w = g.width / 2, d = g.depth / 2;
  box(group, mat('pad'), g.width, pad, g.depth, 0, g.top - pad / 2, z, 0.014);
  // корпус из листов: стенки с рёбрами по углам
  box(group, mat('plate'), g.width - 0.03, h - 0.04, g.depth - 0.03, 0, h / 2 + 0.01, z, 0.006);
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) {
      box(group, F, 0.04, h - 0.02, 0.04, s * (w - 0.02), h / 2 + 0.01, z + f * (d - 0.02), 0.006);
      box(group, R, 0.05, 0.024, 0.05, s * (w - 0.022), 0.012, z + f * (d - 0.022), 0.008);
    }
    for (const y of [0.045, h - 0.02]) box(group, F, 0.03, 0.04, g.depth - 0.05, s * (w - 0.016), y, z, 0.005);
    // ручка сбоку, чтобы переставлять
    bar(group, R, [s * (w - 0.008), h * 0.62, z - 0.06], [s * (w - 0.008), h * 0.62, z + 0.06], 0.012, 18);
  }
  for (const f of [-1, 1]) for (const y of [0.045, h - 0.02]) box(group, F, g.width - 0.05, 0.04, 0.03, 0, y, z + f * (d - 0.016), 0.005);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Lunges3Gear = BodyBar | SquatBox;
export const LUNGES3 = { bodybar, squatbox };
