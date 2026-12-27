import * as THREE from 'three';
import { type Kit } from './kit';

// Снаряды: растяжка груди, круги руками, стена.

/**
 * Дверной проём, в который человек шагает вперёд: лицевая сторона стены — в z, она смотрит назад, на него. Проём — от x (справа от человека) до x + width, height — его высота,
 * side — сколько стены видно по бокам. С обратной стороны стена почти прозрачная: видно и руку на косяке, и человека.
 */
export interface Doorframe { kind: 'mobdoor'; x: number; z: number; width: number; height: number; side: number; thick?: number }

const ABOVE = 0.14; // кусок стены над проёмом, м

function mobdoor(k: Kit, { x, z, width, height, side, thick = 0.1 }: Doorframe) {
  const F = k.mat('frame') as THREE.MeshStandardMaterial, eye = new THREE.Vector3(), t = 0.032, d = thick + 0.012, far = x + width, zc = z + d / 2;
  // цвет и прозрачность — как у обычной стены (stretch.ts), но стена одним куском: сквозь неё не просвечивают стыки
  const part = (geo: THREE.BufferGeometry, tone: number, solid: number, back: number) => {
    const m = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.92, transparent: true }), o = k.add(k.group, geo, m);
    o.castShadow = false; // стена стоит между светом и человеком
    o.userData.live = true;
    o.onBeforeRender = (_r, _s, camera) => {
      const a = Math.min(1, Math.max(0, (z - eye.setFromMatrixPosition(camera.matrixWorld).z + 0.35) / 0.5)), s = a * a * (3 - 2 * a), light = F.color.g > 0.3;
      m.color.copy(F.color).multiplyScalar(tone * (light ? 0.8 : 0.5));
      m.emissive.copy(F.color).multiplyScalar(tone * (light ? 0.75 : 0.3));
      m.opacity = back + (solid - back) * s;
      m.depthWrite = s > 0.5;
    };
  };
  const wall = new THREE.Shape(([[x - side, 0], [x - side, height + ABOVE], [far + side, height + ABOVE], [far + side, 0], [far, 0], [far, height], [x, height], [x, 0]] as const).map(([a, b]) => new THREE.Vector2(a, b)));
  part(new THREE.ExtrudeGeometry(wall, { depth: thick, bevelEnabled: false }).translate(0, 0, z), 0.9, 0.75, 0.16);
  for (const c of [x - side / 2, far + side / 2]) part(new THREE.BoxGeometry(side, 0.075, 0.014).translate(c, 0.0375, z - 0.007), 1.35, 0.95, 0.22);
  // коробка двери: вровень со стеной со стороны руки, с другой стороны чуть выступает
  for (const c of [x + t / 2, far - t / 2]) k.box(k.group, F, t, height, d, c, height / 2, zc, 0.004).castShadow = false;
  k.box(k.group, F, width - 2 * t, t, d, x + width / 2, height - t / 2, zc, 0.004).castShadow = false;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type MobchestGear = Doorframe;
export const MOBCHEST = { mobdoor };
