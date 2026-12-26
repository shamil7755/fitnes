import * as THREE from 'three';
import { corners, creased, SIDES, type Kit, type Sample } from './kit';

// Снаряды: тяги с гантелями и гирями.

/**
 * Литая гиря: kg — вес, точка отсчёта — середина рукояти, её ось — x. Где она, записано в tracks[track] (точка и поворот).
 * Размеры — как BELLS в scripts/moves/lib/deads2-gear.mjs.
 */
export interface Bell { kind: 'bell'; kg: 16 | 24; track: string }

/** r — радиус шара, y — ось рукояти над полом, half — рукоять от середины до дужки (по оси), grip — радиус рукояти. */
const BELLS = { 16: { r: 0.092, y: 0.246, half: 0.088, grip: 0.0165 }, 24: { r: 0.104, y: 0.27, half: 0.1, grip: 0.0165 } };
const BASE = 0.01; // снизу у шара срезана плоская подошва

export function bell(k: Kit, g: Bell) {
  const { r, y, half, grip } = BELLS[g.kg], o = new THREE.Group(), down = r - BASE - y; // середина шара
  o.userData.moving = true;
  k.group.add(o);
  // шар с плоской подошвой и маленькой фаской
  const low = Math.asin((r - BASE) / r), profile = [new THREE.Vector2(0, -y), new THREE.Vector2(r * Math.cos(low) - 0.004, -y)];
  for (let i = 0; i <= 40; i++) { const a = -low + 0.05 + (Math.PI / 2 + low - 0.05) * (i / 40); profile.push(new THREE.Vector2(Math.max(0, r * Math.cos(a)), down + r * Math.sin(a))); }
  k.add(o, creased(new THREE.LatheGeometry(profile, 64)), k.mat('plate'));
  // дужка: из плеч шара чуть расходится вверх и переходит в ровную рукоять
  const foot = r * 0.66;
  k.tube(o, k.mat('steel'), [[-foot, down + r * 0.62, 0], [-half, -0.034, 0], [-half + 0.006, 0, 0], [half - 0.006, 0, 0], [half, -0.034, 0], [foot, down + r * 0.62, 0]], grip, 0.03, 24);
  // вес спереди и сзади: надпись лежит на шаре
  for (const s of SIDES) {
    const w = 0.62, face = k.badge(o, new THREE.SphereGeometry(r + 0.0008, 24, 24, Math.PI / 2 - w, 2 * w, Math.PI / 2 - w, 2 * w), () => weight(g.kg));
    face.position.y = down;
    if (s < 0) face.rotation.y = Math.PI;
  }
  const put = ({ at }: Sample) => { const p = at[g.track]; o.position.set(p[0], p[1], p[2]); o.quaternion.set(p[3], p[4], p[5], p[6]); };
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

function weight(kg: number) {
  const S = 384, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.42}px Unbounded, Manrope, sans-serif`;
  x.fillText(String(kg), S / 2, S * 0.43);
  x.font = `700 ${S * 0.16}px Unbounded, Manrope, sans-serif`;
  x.fillText('КГ', S / 2, S * 0.75);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Deads2Gear = Bell;
export const DEADS2 = { bell };
