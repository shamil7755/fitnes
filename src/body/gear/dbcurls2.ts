import * as THREE from 'three';
import { PLATES, SHAFT } from './free';
import { creased, type Kit, type Sample } from './kit';

// Снаряды: сгибания с гантелями и гирей, часть вторая.

/**
 * Блин, который держат пальцами за край: у обода широкая ровная полоса, сзади он гладкий целиком.
 * tracks.disc — середина и поворот; лицом (с весом) блин смотрит вдоль своей оси z, верх — вдоль y.
 */
export interface CurlPlate { kind: 'curlplate'; kg: number }

/** Ширина ровной полосы у обода, м. */
const BAND = 0.056;

export function curlplate(k: Kit, g: CurlPlate) {
  const [r, w] = PLATES[g.kg], b = 0.005, d = 0.0045, inner = r - BAND, h = w / 2, o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  // профиль — от отверстия по лицу к ободу и обратно по гладкой стороне: [радиус, высота]
  const profile: [number, number][] = [
    [SHAFT.sleeveR, h], [r * 0.29, h], [r * 0.32, h - d], [inner - 0.004, h - d], [inner, h], [r - b, h], [r - b * 0.3, h - b * 0.3], [r, h - b],
    [r, b - h], [r - b * 0.3, b * 0.3 - h], [r - b, -h], [SHAFT.sleeveR, -h], [SHAFT.sleeveR, h],
  ];
  const geo = new THREE.LatheGeometry(profile.reverse().map(([x, y]) => new THREE.Vector2(x, y)), 72);
  geo.rotateX(Math.PI / 2); // ось y → z
  k.add(o, creased(geo), k.mat('plate'));
  const bush = new THREE.LatheGeometry([[SHAFT.sleeveR - 0.001, -h], [SHAFT.sleeveR + 0.006, -h - 0.0006], [SHAFT.sleeveR + 0.006, h + 0.0006], [SHAFT.sleeveR - 0.001, h], [SHAFT.sleeveR - 0.001, -h]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
  bush.rotateX(Math.PI / 2);
  k.add(o, bush, k.mat('steel'));
  k.badge(o, new THREE.RingGeometry(r * 0.33, inner - 0.005, 72, 1), () => weight(g.kg)).position.z = h - d + 0.0006;
  const put = ({ at }: Sample) => { const p = at.disc; o.position.set(p[0], p[1], p[2]); o.quaternion.set(p[3], p[4], p[5], p[6]); };
  k.poses.push(put);
  k.reach.push((s) => { put(s); o.updateMatrixWorld(true); return Array.from({ length: 12 }, (_, i) => new THREE.Vector3(r * Math.cos(i * Math.PI / 6), r * Math.sin(i * Math.PI / 6), 0).applyMatrix4(o.matrixWorld)); });
}

/** Вес — под отверстием: верх закрыт пальцами. */
function weight(kg: number) {
  const S = 512, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.translate(S / 2, S / 2);
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.125}px Unbounded, Manrope, sans-serif`;
  x.fillText(`${kg} КГ`, 0, S * 0.385);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Dbcurls2Gear = CurlPlate;
export const DBCURLS2 = { curlplate };
