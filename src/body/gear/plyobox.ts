import * as THREE from 'three';
import { type Kit } from './kit';
import { stepbox } from './lunge';

// Снаряды: прыжки с тумбой.

/**
 * Ряд одинаковых тумб, который едет навстречу человеку: step — через сколько метров они стоят, length — длина видимого участка (середина — в нуле, у концов тумбы тают), floor — на чём стоят.
 * Путь — tracks.way: [cos, sin] угла, полный оборот — loop метров, на них целое число тумб. at — где одна из них, пока ничего не проехало.
 */
export interface BoxLane { kind: 'boxlane'; top: number; width: number; depth: number; step: number; length: number; loop: number; at: number; floor: number }

function boxlane(k: Kit, g: BoxLane) {
  const n = Math.ceil(g.length / g.step) + 1, all = n * g.step, rows = Array.from({ length: n }, () => {
    // тумбы тают порознь: у каждой свои материалы, а цвет — общий, из темы
    const o = new THREE.Group(), skins = new Map<string, THREE.MeshStandardMaterial>();
    const mat = ((name: Parameters<Kit['mat']>[0]) => {
      const base = k.mat(name), m = skins.get(name) ?? base.clone();
      m.color = base.color;
      skins.set(name, m);
      return m;
    }) as Kit['mat'];
    o.userData.moving = true;
    o.position.y = g.floor;
    k.group.add(o);
    stepbox({ ...k, group: o, mat }, { kind: 'stepbox', top: g.top, width: g.width, depth: g.depth });
    return { o, skins };
  });
  const place = (gone: number) => rows.forEach(({ o, skins }, i) => {
    const p = ((((g.at + i * g.step - gone + all / 2) % all) + all) % all) - all / 2, solid = Math.min(1, Math.max(0, (g.length / 2 - g.depth / 2 - Math.abs(p)) / 0.24)), clear = solid < 1;
    o.position.z = p;
    o.visible = solid > 0.01;
    for (const m of skins.values()) { if (m.transparent !== clear) { m.transparent = clear; m.needsUpdate = true; } m.opacity = solid; m.depthWrite = !clear; }
    o.traverse((c) => { c.castShadow = solid > 0.6; });
  });
  place(0);
  k.poses.push(({ at: { way } }) => { if (way) place((Math.atan2(way[1], way[0]) / (2 * Math.PI)) * g.loop); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type PlyoboxGear = BoxLane;
export const PLYOBOX = { boxlane };
