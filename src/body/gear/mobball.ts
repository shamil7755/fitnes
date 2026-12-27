import * as THREE from 'three';
import { cssColor, lum } from '../sculpt';
import { SIDES, type Kit, type P3, type Sample } from './kit';

// Снаряды: раскатка мячом: мяч, который катится в любую сторону, два мяча в носке, стол.

/**
 * Массажный мяч радиуса r с тёмными рёбрами и шипами: по ним видно, как он катится. Сам мяч светлее коврика и темнее светлой стены.
 * Путь ball: [x, y, z] середины и поворот (четыре числа).
 */
export interface MfrBall { kind: 'mfrball'; r: number }
/**
 * Два мяча радиуса r в одном носке, их середины — в 2 × half друг от друга; носок туго облегает оба и завязан узлом со стороны +x.
 * Путь sock: [x, y, z] середины и поворот; ось x — от правого мяча к левому.
 */
export interface MfrPair { kind: 'mfrpair'; r: number; half: number }
/** Простой стол: at — середина на полу, size — ширина (x), высота, глубина (z). */
export interface MfrTable { kind: 'mfrtable'; at: P3; size: P3 }

/** Подвижная группа, которую ставит путь track из семи чисел. */
function rolling(k: Kit, track: string) {
  const o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  const put = ({ at }: Sample) => { const v = at[track]; o.position.set(v[0], v[1], v[2]); o.quaternion.set(v[3], v[4], v[5], v[6]).normalize(); };
  k.poses.push(put);
  return { o, put };
}

/** Ровный светло-серый цвет: на светлой теме чуть темнее, чтобы мяч был виден и на светлой стене, и на тёмном коврике. */
const pale = () => {
  const cv = document.createElement('canvas'), x = cv.getContext('2d')!;
  cv.width = cv.height = 4;
  x.fillStyle = lum(cssColor('--bg')) > 0.5 ? 'rgb(172,178,188)' : 'rgb(186,192,202)';
  x.fillRect(0, 0, 4, 4);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
/** Деталь этого цвета. */
function light(k: Kit, to: THREE.Object3D, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0) {
  const o = k.badge(to, geo, pale);
  Object.assign(o.material, { transparent: false, polygonOffset: false });
  o.castShadow = true;
  o.position.set(x, y, z);
  return o;
}

export function mfrball(k: Kit, g: MfrBall) {
  const { o, put } = rolling(k, 'ball'), R = g.r, S = k.mat('rubber');
  light(k, o, new THREE.SphereGeometry(R, 48, 32));
  // три больших круга и восемь шипов между ними
  const t = R * 0.075;
  for (const [x, y] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) { const c = new THREE.TorusGeometry(R - t * 0.55, t, 10, 64); c.rotateX(x); c.rotateY(y); k.add(o, c, S); }
  const c = (R - R * 0.075) / Math.sqrt(3);
  for (const x of SIDES) for (const y of SIDES) for (const z of SIDES) k.add(o, new THREE.SphereGeometry(R * 0.17, 16, 12), S, x * c, y * c, z * c);
  k.reach.push((s) => { put(s); return SIDES.flatMap((e) => [[e, 0, 0], [0, e, 0], [0, 0, e]].map(([x, y, z]) => new THREE.Vector3(o.position.x + x * R, o.position.y + y * R, o.position.z + z * R))); });
}

/** Носок: радиус на расстоянии x от середины. Между мячами он натянут и чуть уже. */
const sockR = (x: number, r: number, half: number) => {
  const a = Math.abs(x);
  if (a >= half) return Math.sqrt(Math.max(0, r * r - (a - half) ** 2));
  const waist = r * 0.7, c = Math.cos((a / half) * Math.PI);
  return waist + (r - waist) * (0.5 - 0.5 * c);
};

export function mfrpair(k: Kit, { r, half }: MfrPair) {
  const { o, put } = rolling(k, 'sock'), S = k.mat('rubber'), T = 0.0011, N = 56, end = half + r;
  // ткань: вдоль — мелкая вязаная резинка, поэтому поверхность строится сама, а не точением
  const seg = 96, ribs = 24, pos: number[] = [], idx: number[] = [], x = Array.from({ length: N + 1 }, (_, i) => -end * Math.cos((i / N) * Math.PI));
  for (let i = 0; i <= N; i++) for (let j = 0; j <= seg; j++) {
    const a = (j / seg) * Math.PI * 2, q = Math.max(1e-5, sockR(x[i], r, half) - T * (0.5 - 0.5 * Math.cos(a * ribs)));
    pos.push(x[i], Math.cos(a) * q, Math.sin(a) * q);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  cloth.setIndex(idx);
  cloth.computeVertexNormals();
  light(k, o, cloth);
  // шесть тёмных полосок вдоль: по ним видно, что носок с мячами катится
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2, line = Array.from({ length: 33 }, (_, i) => { const u = -(half + r * 0.93) + (i / 32) * 2 * (half + r * 0.93), q = sockR(u, r, half) - 0.0006; return new THREE.Vector3(u, Math.cos(a) * q, Math.sin(a) * q); });
    k.add(o, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 72, 0.0019, 8), S);
  }
  // узел и короткий хвост
  k.add(o, new THREE.SphereGeometry(0.0115, 24, 16), S, end + 0.006, 0, 0).scale.set(0.85, 1, 1);
  const tail = new THREE.CylinderGeometry(0.0155, 0.0065, 0.04, 28, 6, false), p = tail.attributes.position;
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 0.04 + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), m = 1 + 0.16 * h * Math.cos(a * 5), flat = 1 - 0.45 * h; p.setX(i, p.getX(i) * m); p.setZ(i, p.getZ(i) * m * flat); }
  tail.computeVertexNormals();
  tail.rotateZ(-Math.PI / 2);
  light(k, o, tail, end + 0.03);
  k.reach.push((s) => { put(s); o.updateMatrixWorld(true); return [[-end, 0, 0], [end + 0.05, 0, 0], [0, r, 0], [0, -r, 0]].map(([a, b, c]) => new THREE.Vector3(a, b, c).applyMatrix4(o.matrixWorld)); });
}

export function mfrtable(k: Kit, { at, size: [w, h, d] }: MfrTable) {
  const o = new THREE.Group(), F = k.mat('frame'), R = k.mat('rubber'), top = 0.03, x = w / 2 - 0.045, z = d / 2 - 0.045;
  o.position.set(at[0], at[1], at[2]);
  k.group.add(o);
  k.box(o, k.mat('pad'), w, top, d, 0, h - top / 2, 0, 0.008);
  for (const a of SIDES) for (const b of SIDES) { k.bar(o, F, [a * x, 0.012, b * z], [a * x, h - top, b * z], 0.0165, 24); k.bar(o, R, [a * x, 0, b * z], [a * x, 0.022, b * z], 0.0195, 24); }
  for (const b of SIDES) k.box(o, F, 2 * x, 0.045, 0.018, 0, h - top - 0.0225, b * z, 0.004);
  for (const a of SIDES) k.box(o, F, 0.018, 0.045, 2 * z, a * x, h - top - 0.0225, 0, 0.004);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type MobballGear = MfrBall | MfrPair | MfrTable;
export const MOBBALL = { mfrball, mfrpair, mfrtable };
