import * as THREE from 'three';
import { corners, creased, SIDES, type Kit, type Sample } from './kit';

// Снаряды: махи гирей, взятие, рывковые.

/**
 * Гиря с широкой дужкой, на которой помещаются обе ладони. Где она — в tracks.bell: середина рукояти и поворот (ось рукояти — x, шар — вниз по −y).
 * Одной рукой её держат так же: в tracks.bell тогда пишется рукоять этой руки (b.grip).
 */
export interface SwingBell { kind: 'swingbell'; kg: number }

/** Вес → радиус шара, его середина под рукоятью, дно под рукоятью, радиус рукояти и половина ширины дужки, м. Размеры нужны и расчёту движения. */
export const SWINGBELLS: Record<number, { ball: number; drop: number; low: number; r: number; half: number }> = {
  12: { ball: 0.09, drop: 0.162, low: 0.243, r: 0.0165, half: 0.09 },
  16: { ball: 0.099, drop: 0.172, low: 0.261, r: 0.0165, half: 0.09 },
  24: { ball: 0.112, drop: 0.186, low: 0.287, r: 0.017, half: 0.092 },
};

export function swingbell(k: Kit, g: SwingBell) {
  const { ball, drop, low, r, half } = SWINGBELLS[g.kg], flat = low - drop, a = Math.acos(flat / ball), N = 40, o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  // шар со срезанным дном: профиль от середины дна до верхушки
  const profile = [new THREE.Vector2(0.0001, -flat), new THREE.Vector2(ball * Math.sin(a) - 0.004, -flat)];
  for (let i = 0; i <= N; i++) { const t = a + 0.05 + ((Math.PI - a - 0.05) * i) / N; profile.push(new THREE.Vector2(Math.max(0.0001, ball * Math.sin(t)), -ball * Math.cos(t))); }
  k.add(o, creased(new THREE.LatheGeometry(profile, 64)), k.mat('plate'), 0, -drop, 0);
  // дужка сужается к шару, концы уходят в него; у шара — плавные воротники
  const foot = ball * 0.66, y = -drop + Math.sqrt(ball * ball - foot * foot) - 0.014, d = new THREE.Vector3(half - foot, -y, 0).normalize();
  k.tube(o, k.mat('knurl'), [[-foot, y, 0], [-half, 0, 0], [half, 0, 0], [foot, y, 0]], r, 0.03, 22);
  for (const s of SIDES) k.bar(o, k.mat('knurl'), [s * (foot + d.x * 0.004), y + d.y * 0.004, 0], [s * (foot + d.x * 0.03), y + d.y * 0.03, 0], r + 0.009, 28, r + 0.0008);
  for (const s of SIDES) { // вес — спереди и сзади на шаре
    const face = k.badge(o, new THREE.SphereGeometry(ball + 0.0006, 24, 16, Math.PI / 2 - 0.62, 1.24, Math.PI / 2 - 0.62, 1.24), () => weight(g.kg));
    face.position.set(0, -drop, 0);
    face.rotation.y = s > 0 ? 0 : Math.PI;
  }
  const put = ({ at }: Sample) => { const b = at.bell; o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); };
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

/** Надпись на гире: вес и «кг». */
function weight(kg: number) {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.42}px Unbounded, Manrope, sans-serif`;
  x.fillText(String(kg), S / 2, S * 0.43);
  x.font = `700 ${S * 0.17}px Unbounded, Manrope, sans-serif`;
  x.fillText('КГ', S / 2, S * 0.75);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type SwingsGear = SwingBell;
export const SWINGS = { swingbell };
