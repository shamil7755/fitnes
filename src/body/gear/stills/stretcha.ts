import * as THREE from 'three';
import type { Kit } from '../kit';

// Снаряды неподвижных картинок: растяжка — гимнастическая палка и дверной проём.

/** Палка в двух руках: середина и поворот — в tracks.stick (ось — x). half — половина длины, r — радиус. */
interface Stick { kind: 'gymstick'; half: number; r: number }
function gymstick(k: Kit, g: Stick) {
  const o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  k.rod(o, k.mat('pad'), g.r, g.half * 2 - 0.04, 0);
  for (const s of [-1, 1]) k.rod(o, k.mat('rubber'), g.r + 0.002, 0.05, s * (g.half - 0.025));
  const put = (t: number[]) => { o.position.set(t[0], t[1], t[2]); o.quaternion.set(t[3], t[4], t[5], t[6]); };
  k.poses.push(({ at }) => put(at.stick));
  k.reach.push((s) => { put(s.at.stick); return [-1, 1].map((e) => new THREE.Vector3(e * g.half, 0, 0).applyQuaternion(o.quaternion).add(o.position)); });
}

/**
 * Стена с дверным проёмом поперёк z: z — лицевая сторона (смотрит назад, на −z), x — [левый край стены, начало проёма, конец проёма, правый край], по возрастанию;
 * height — высота стены, top — высота проёма, thick — толщина. Наличник (trim — его ширина) — светлая рамка вокруг проёма, на 12 мм ближе к человеку, чем стена.
 */
interface Doorway { kind: 'doorway'; z: number; x: [number, number, number, number]; height: number; top: number; thick: number; trim?: number }
function doorway(k: Kit, g: Doorway) {
  const base = k.mat('frame') as THREE.MeshStandardMaterial, [a, b, c, d] = g.x, mid = g.z + g.thick / 2, trim = g.trim ?? 0.06, out = 0.012;
  const skin = (tone: number) => { const m = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.92 }); return (o: THREE.Mesh) => {
    o.material = m; o.castShadow = false; o.userData.live = true;
    o.onBeforeRender = () => { const light = base.color.g > 0.3; m.color.copy(base.color).multiplyScalar(tone * (light ? 0.8 : 0.5)); m.emissive.copy(base.color).multiplyScalar(tone * (light ? 0.75 : 0.3)); };
  }; };
  const wall = skin(0.9), edge = skin(1.45), put = (paint: (o: THREE.Mesh) => void, x0: number, x1: number, y0: number, y1: number, t: number) => { if (x1 - x0 > 0.001) paint(k.box(k.group, base, x1 - x0, y1 - y0, t, (x0 + x1) / 2, (y0 + y1) / 2, mid, 0.003)); };
  put(wall, a, b - trim, 0, g.height, g.thick);
  put(wall, c + trim, d, 0, g.height, g.thick);
  put(wall, b - trim, c + trim, g.top + trim, g.height, g.thick);
  put(edge, b - trim, b, 0, g.top + trim, g.thick + out * 2);
  put(edge, c, c + trim, 0, g.top + trim, g.thick + out * 2);
  put(edge, b, c, g.top, g.top + trim, g.thick + out * 2);
}

export const GEAR = { gymstick, doorway };
