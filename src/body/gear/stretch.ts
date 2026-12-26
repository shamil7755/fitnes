import * as THREE from 'three';
import { SIDES, type Kit } from './kit';

// Снаряды: растяжка, первая половина.

/**
 * Кусок стены с плинтусом. x, z — середина лицевой стороны у пола; turn — куда она смотрит, °: 0 — назад, на человека перед ней,
 * плюс — с поворотом к его левой руке. width, height, thick — размеры. С обратной стороны стена почти прозрачная и человека не закрывает.
 */
export interface Wall { kind: 'wall'; z: number; x?: number; turn?: number; width: number; height: number; thick?: number }
/** Угол из двух таких стен: z — сам угол, от него стены расходятся к человеку на 45° вправо и влево; width — длина каждой. */
export interface Corner { kind: 'corner'; z: number; width: number; height: number; thick?: number }

const DEG = Math.PI / 180;

/** Одна стена; more — на сколько она длиннее с правого края, если смотреть на лицевую сторону: закрывает стык в углу. */
function panel(k: Kit, { x = 0, z, turn = 0, width, height, thick = 0.09 }: Omit<Wall, 'kind'>, more = 0) {
  const o = new THREE.Group(), face = new THREE.Vector3(x, 0, z), n = new THREE.Vector3(Math.sin(turn * DEG), 0, -Math.cos(turn * DEG));
  // в осях стены: x — вдоль неё, z — от лицевой стороны к человеку
  o.position.copy(face);
  o.rotation.y = Math.PI - turn * DEG;
  k.group.add(o);
  const base = k.mat('frame') as THREE.MeshStandardMaterial, eye = new THREE.Vector3();
  // лицевая сторона отвёрнута от главного света, поэтому часть цвета она светит сама: стена ровная с любого ракурса
  const skin = (tone: number, solid: number, back: number) => {
    const m = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.92, transparent: true });
    return { m, before: (_r: unknown, _s: unknown, camera: THREE.Camera) => {
      const t = Math.min(1, Math.max(0, (eye.setFromMatrixPosition(camera.matrixWorld).sub(face).dot(n) + 0.35) / 0.5)), s = t * t * (3 - 2 * t), light = base.color.g > 0.3;
      m.color.copy(base.color).multiplyScalar(tone * (light ? 0.8 : 0.5));
      m.emissive.copy(base.color).multiplyScalar(tone * (light ? 0.75 : 0.3));
      m.opacity = back + (solid - back) * s;
      m.depthWrite = s > 0.5;
    } };
  };
  const put = ({ m, before }: ReturnType<typeof skin>, w: number, h: number, d: number, px: number, py: number, pz: number, r: number) => {
    const b = k.box(o, m, w, h, d, px, py, pz, r);
    b.castShadow = false; // стена стоит между светом и человеком
    b.userData.live = true;
    b.onBeforeRender = before;
  };
  put(skin(0.9, 0.75, 0.16), width + more, height, thick, more / 2, height / 2, -thick / 2, 0.004);
  put(skin(1.35, 0.95, 0.22), width, 0.075, 0.014, 0, 0.0375, 0.007, 0.004);
}

export const wall = (k: Kit, g: Wall) => panel(k, g);
export function corner(k: Kit, { z, width, height, thick = 0.09 }: Corner) {
  for (const s of SIDES) panel(k, { x: s * width / 2 * Math.SQRT1_2, z: z - width / 2 * Math.SQRT1_2, turn: -45 * s, width, height, thick }, s > 0 ? thick : 0);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type StretchGear = Wall | Corner;
export const STRETCH = { wall, corner };
