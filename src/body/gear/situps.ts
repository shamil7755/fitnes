import * as THREE from 'three';
import { PLATES, plateGeometry } from './free';
import type { Kit, Sample } from './kit';

// Снаряды: пресс на коврике.

/** Блин в руках. Где он — track plate: середина и поворот; наружная сторона смотрит вдоль +z, верх надписи — вдоль +y. */
export interface HandPlate { kind: 'handplate'; kg: number }

export function handplate(k: Kit, g: HandPlate) {
  const [r, w] = PLATES[g.kg], o = new THREE.Group(), turn = new THREE.Group();
  const put = ({ at }: Sample) => { const b = at.plate; o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); };
  o.userData.moving = true;
  k.group.add(o);
  o.add(turn);
  turn.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)));
  k.add(turn, plateGeometry(r, w), k.mat('plate'), -w / 2, 0, 0);
  for (const s of [1, -1]) {
    const face = k.badge(turn, new THREE.RingGeometry(r * 0.36, r * 0.8, 72, 1), () => weightText(g.kg));
    face.position.set(s * (w * 0.3 + 0.0008), 0, 0);
    face.rotation.y = s * Math.PI / 2;
  }
  const rim = Array.from({ length: 12 }, (_, i) => new THREE.Vector3(r * Math.cos(i * Math.PI / 6), r * Math.sin(i * Math.PI / 6), 0));
  k.poses.push(put);
  k.reach.push((s) => { put(s); o.updateMatrixWorld(true); return rim.map((p) => p.clone().applyMatrix4(o.matrixWorld)); });
}

/** Вес на блине — сверху и снизу, тонкое кольцо по краю, как на блинах штанги. */
function weightText(kg: number) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!;
  c.width = c.height = 512;
  x.translate(256, 256);
  x.strokeStyle = 'rgba(255,255,255,.5)';
  x.lineWidth = 5;
  x.beginPath(); x.arc(0, 0, 248, 0, 7); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 67px Unbounded, Manrope, sans-serif';
  for (const a of [0, Math.PI]) { x.save(); x.rotate(a); x.fillText(`${kg} КГ`.replace('.', ','), 0, -184); x.restore(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Подушка под голову: top и base — верх и низ, м; at — середина (x, z), size — ширина и длина. */
export interface Pillow { kind: 'pillow'; top: number; base: number; at: [number, number]; size: [number, number] }

export function pillow(k: Kit, g: Pillow) {
  const h = g.top - g.base, o = k.cushion(k.group, g.size[0], h, g.size[1], Math.min(0.045, h * 0.45));
  o.position.set(g.at[0], g.base + h / 2, g.at[1]);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type SitupsGear = HandPlate | Pillow;
export const SITUPS = { handplate, pillow };
