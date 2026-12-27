import * as THREE from 'three';
import { clip, column, hands, leave, rope } from './cable';
import type { Kit } from './kit';

// Снаряды: трицепс на блоках и с резиной.

/** Общее у стоек этого файла: x — сдвиг вбок, z — передняя труба, pulley — высота ролика, face — куда он смотрит, r — радиус того, что в руке, rope — самая короткая длина троса, picked — сколько плиток поднято. */
interface Tower { x: number; z: number; pulley: number; face?: 1 | -1; r: number; rope: number; picked: number }
/** Канат с длинными прядями: long — от кулака до карабина, м (у обычного каната — 0.26). Такой огибает корпус спереди, когда руки прижаты к бокам. */
export interface CabRope extends Tower { kind: 'cabrope'; long: number }
/** Трос без рукояти в правой руке: он входит в кулак со стороны большого пальца, а за мизинцем — шарик-упор и карабин. */
export interface CabBare extends Tower { kind: 'cabbare' }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const WHEEL = 0.045, LINE = 0.062; // как у стойки в cable.ts

/** Блочная стойка из cable.ts, которую можно сдвинуть вбок: ролик и функция, которая подводит трос к точке и поднимает груз. */
function tower(k: Kit, g: Tower) {
  // ей показывают равноценную прямую рукоять прямо под роликом, лишние детали не берутся
  const spare = new THREE.Group(), own: Kit['poses'] = [], place = new THREE.Group(), face = g.face ?? -1;
  place.position.x = g.x;
  k.group.add(place);
  column({ ...k, group: spare, poses: own, reach: [], stack: (to, o) => k.stack(to, { ...o, picked: g.picked }) }, { kind: 'column', z: g.z, pulley: g.pulley, face, hold: 'bar', r: g.r, rope: g.rope });
  place.add(spare.children[0]);
  const wheel = V(g.x, g.pulley, g.z + face * (LINE + WHEEL)), line = k.cable(k.group), low = V(0, 0, 0), q = new THREE.Quaternion();
  return {
    wheel,
    pull: (to: THREE.Vector3) => {
      line.set(leave(wheel, to, WHEEL, face), to);
      low.set(0, g.pulley - wheel.distanceTo(to) - 0.115, wheel.z);
      own.forEach((f) => f({ grip: { p: low, q }, at: {} }));
    },
  };
}

export function cabrope(k: Kit, g: CabRope) {
  const { wheel, pull } = tower(k, g);
  rope(k, g.r, () => wheel, pull, g.long);
}

export function cabbare(k: Kit, g: CabBare) {
  const { pull } = tower(k, g), C = k.mat('cord'), h = new THREE.Group(), tail = new THREE.Group(), x = V(1, 0, 0);
  h.userData.moving = true;
  k.group.add(h);
  // в кулаке — конец троса в резиновой оболочке, дальше за мизинцем упор и карабин
  k.bar(h, k.mat('rubber'), [-0.05, 0, 0], [0.056, 0, 0], g.r, 20);
  k.add(h, new THREE.SphereGeometry(g.r, 16, 12), k.mat('rubber'), -0.05, 0, 0);
  k.bar(h, C, [0.05, 0, 0], [0.066, 0, 0], 0.003, 12);
  tail.rotation.z = Math.PI / 2;
  h.add(tail);
  clip(k, tail, -0.133);
  k.poses.push((s) => {
    const [{ p, d }] = hands(s);
    h.position.copy(p);
    h.quaternion.setFromUnitVectors(x, d);
    pull(p.clone().addScaledVector(d, -0.05));
  });
  k.reach.push((s) => { const [{ p, d }] = hands(s); return [p.clone().addScaledVector(d, 0.13), p.clone().addScaledVector(d, -0.06)]; });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CabtriGear = CabRope | CabBare;
export const CABTRI = { cabrope, cabbare };
