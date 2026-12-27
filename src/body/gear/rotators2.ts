import * as THREE from 'three';
import { cssColor, lum } from '../sculpt';
import { corners, creased, place, SIDES, type Kit } from './kit';

// Снаряды: ротация плеча — лёгкая гантель и свёрнутое полотенце, которое зажимают локтем.

/** Лёгкая гантель в одной руке (hand; без него — в правой): kg — от 1 до 5, r — радиус рукояти, spin — поворот вокруг неё, чтобы надпись стояла прямо, радианы. */
export interface LightBell { kind: 'lightbell'; kg: number; r: number; spin?: number; hand?: 'r' | 'l' }
/** Полотенце, свёрнутое валиком: at — середина, q — поворот (вдоль валика — x), r — радиус, long — длина, flat — во сколько раз его сжали поперёк (вдоль своей оси y). */
export interface ElbowRoll { kind: 'elbowroll'; at: [number, number, number]; q: [number, number, number, number]; r: number; long: number; flat?: number }

/** Лёгкие гантели: вес → [половина размера «под ключ», длина головы]; рукоять между головами — LIGHT_GRIP. Их знает и scripts/moves/lib/rotators2.mjs. */
export const LIGHT: Record<number, [number, number]> = { 1: [0.027, 0.032], 2: [0.032, 0.039], 3: [0.036, 0.044], 4: [0.04, 0.049], 5: [0.043, 0.053] };
export const LIGHT_GRIP = 0.118;

export function lightbell(k: Kit, g: LightBell) {
  k.veil.min = 1; // маленькая: сбоку никого не закрывает и прозрачной не становится
  const side = g.hand === 'l' ? 1 : -1, [r, len] = LIGHT[g.kg], half = LIGHT_GRIP / 2, hand = new THREE.Group(), o = new THREE.Group();
  hand.userData.moving = true;
  k.group.add(hand);
  hand.add(o);
  o.rotation.x = g.spin ?? 0;
  k.rod(o, k.mat('steel', side), g.r * 0.9, LIGHT_GRIP + 0.01, 0);
  k.rod(o, k.mat('knurl', side), g.r, LIGHT_GRIP - 0.018, 0);
  for (const s of SIDES) {
    k.rod(o, k.mat('steel', side), g.r * 1.28, 0.006, s * (half - 0.002));
    const head = k.add(o, hex(r, len), k.mat('plate', side), s * half, 0, 0);
    if (s < 0) head.rotation.y = Math.PI;
    const face = k.badge(o, new THREE.CircleGeometry(r * 0.76, 36), () => weight(g.kg), side);
    face.position.set(s * (half + len + 0.0006), 0, 0);
    face.rotation.y = s * Math.PI / 2;
  }
  k.poses.push((s) => place(hand, side, s));
  k.reach.push((s) => { place(hand, side, s); return corners(hand); });
}

export function elbowroll(k: Kit, g: ElbowRoll) {
  const o = new THREE.Group(), turns = 4.5, t = g.r / turns, N = 150, out: THREE.Vector2[] = [], back: THREE.Vector2[] = [];
  // виток за витком: между слоями остаётся тонкая щель, с торца видно, что полотенце свёрнуто
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * turns * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), far = (a / (Math.PI * 2)) * t + t * 0.45, near = Math.max(0.0006, far - t * 0.86);
    out.push(new THREE.Vector2(c * far, s * far));
    back.push(new THREE.Vector2(c * near, s * near));
  }
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape([...out, ...back.reverse()]), { depth: g.long, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -g.long / 2);
  geo.rotateY(Math.PI / 2);
  o.position.set(...g.at);
  o.quaternion.set(...g.q);
  o.scale.y = g.flat ?? 1;
  k.group.add(o);
  cloth(k, o, creased(geo));
  // две тканые полосы у краёв
  for (const s of SIDES) for (const x of [0.026, 0.036]) k.rod(o, k.mat('frame'), g.r * 1.012, 0.004, s * (g.long / 2 - x), 0, 0, 40);
}

/** Махровая ткань: рисунок — под тему, повторяется. */
function cloth(k: Kit, to: THREE.Object3D, geo: THREE.BufferGeometry) {
  const o = k.badge(to, geo, terry);
  Object.assign(o.material as THREE.MeshStandardMaterial, { transparent: false, polygonOffset: false, roughness: 0.95 });
  o.castShadow = true;
}

/** Голова гантели: шестигранник с фасками, ось — x, внутренняя сторона в нуле; r — до середины грани, грань снизу. */
function hex(r: number, len: number) {
  const s = new THREE.Shape(), bevel = Math.min(0.009, r * 0.2), R = (r - bevel) / Math.cos(Math.PI / 6);
  for (let i = 0; i < 6; i++) { const a = Math.PI / 3 + i * Math.PI / 3; if (i) s.lineTo(R * Math.cos(a), R * Math.sin(a)); else s.moveTo(R * Math.cos(a), R * Math.sin(a)); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
  g.translate(0, 0, bevel);
  g.rotateY(Math.PI / 2);
  return creased(g);
}

const canvas = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

/** Ворс полотенца: мелкие точки, кусок 3 × 3 см повторяется. */
const terry = () => {
  const t = canvas(128, 128, (x) => {
    x.fillStyle = lum(cssColor('--bg')) > 0.5 ? 'rgb(222,226,232)' : 'rgb(178,184,194)';
    x.fillRect(0, 0, 128, 128);
    let seed = 11;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { const k = next() < 0.55 ? 0 : 255; x.fillStyle = `rgba(${k},${k},${k},${0.03 + next() * 0.07})`; x.fillRect(next() * 126, next() * 126, 2, 2); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(33, 33);
  return t;
};

/** Вес на торце гантели. */
const weight = (kg: number) => canvas(256, 256, (x) => {
  x.translate(128, 128);
  x.strokeStyle = 'rgba(255,255,255,.5)';
  x.lineWidth = 5;
  x.beginPath(); x.arc(0, 0, 116, 0, 7); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 96px Unbounded, Manrope, sans-serif';
  x.fillText(String(kg), 0, -20);
  x.font = '700 40px Unbounded, Manrope, sans-serif';
  x.fillText('КГ', 0, 52);
});

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Rotators2Gear = LightBell | ElbowRoll;
export const ROTATORS2 = { lightbell, elbowroll };
