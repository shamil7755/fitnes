import * as THREE from 'three';
import { PLATES, plateGeometry, SHAFT } from './free';
import { SIDES, type Kit } from './kit';

// Снаряды: жимы над головой.

/** Стойки для жима сидя: стоят позади скамьи, крюки смотрят вперёд. width — между стойками, z — их место, hook — высота, на которой лежит гриф. */
export interface PressRack { kind: 'pressrack'; width: number; z: number; hook: number }
/**
 * Гриф, закреплённый одним концом в шарнире на полу: x, y, z — место шарнира, hold — от него до середины кисти, plates — блины на свободном конце.
 * Место кисти в каждом кадре — tracks.mine: [x, y, z].
 */
export interface Landmine { kind: 'landmine'; x: number; y: number; z: number; hold: number; plates: number[] }
/** Блин, который держат руками за края: tracks.disc — середина и поворот; лицом блин смотрит вдоль своей оси z. */
export interface HeldPlate { kind: 'heldplate'; kg: number }

/** Вес на блине: сверху и снизу, как у остальных блинов (free.ts). */
function mark(kg: number) {
  const S = 512, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.translate(S / 2, S / 2);
  x.strokeStyle = 'rgba(255,255,255,.5)';
  x.lineWidth = 5;
  x.beginPath(); x.arc(0, 0, S * 0.485, 0, 7); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.13}px Unbounded, Manrope, sans-serif`;
  for (const a of [0, Math.PI]) { x.save(); x.rotate(a); x.fillText(`${kg} КГ`.replace('.', ','), 0, -S * 0.36); x.restore(); }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function landmine(k: Kit, g: Landmine) {
  const { group, box, bar, add, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  // плита на полу с болтами и поворотный круг
  box(group, R, 0.4, 0.008, 0.4, g.x, 0.005, g.z, 0.003);
  box(group, F, 0.36, 0.014, 0.36, g.x, 0.015, g.z, 0.005);
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) bar(group, S, [g.x + sx * 0.145, 0.02, g.z + sz * 0.145], [g.x + sx * 0.145, 0.03, g.z + sz * 0.145], 0.014, 16);
  const base = new THREE.Group(), o = new THREE.Group();
  base.position.set(g.x, 0, g.z);
  base.userData.moving = true;
  group.add(base);
  bar(base, S, [0, 0.02, 0], [0, 0.03, 0], 0.075, 36);
  for (const s of SIDES) box(base, F, 0.012, 0.075, 0.07, s * 0.048, 0.0625, 0, 0.004);
  bar(base, S, [-0.062, g.y + 0.012, 0], [0.062, g.y + 0.012, 0], 0.011, 18);
  o.position.y = g.y;
  base.add(o);
  // гриф идёт вдоль своей оси z от шарнира
  bar(o, F, [0, 0, 0.012], [0, 0, 0.26], 0.034, 32);
  bar(o, R, [0, 0, 0.26], [0, 0, 0.275], 0.036, 32);
  const inner = 1.77, end = 2.2;
  bar(o, S, [0, 0, 0.05], [0, 0, inner], SHAFT.r, 28);
  bar(o, S, [0, 0, inner], [0, 0, inner + 0.022], 0.037, 28);
  bar(o, S, [0, 0, inner + 0.022], [0, 0, end], SHAFT.sleeveR, 32);
  let z = inner + 0.022;
  for (const kg of g.plates) {
    const [r, w] = PLATES[kg], m = add(o, plateGeometry(r, w), mat('plate'), 0, 0, z);
    m.rotation.y = -Math.PI / 2; // толщина блина — вдоль грифа, от шарнира
    const face = k.badge(o, new THREE.RingGeometry(r * 0.36, r * 0.8, 72, 1), () => mark(kg));
    face.position.z = z + w * 0.8 + 0.0008;
    z += w + 0.002;
  }
  bar(o, F, [0, 0, z], [0, 0, z + 0.026], 0.034, 32);
  const q = new THREE.Vector3();
  k.poses.push(({ at }) => {
    const m = at.mine;
    q.set(m[0] - g.x, m[1] - g.y, m[2] - g.z);
    base.rotation.y = Math.atan2(q.x, q.z);
    o.rotation.x = -Math.atan2(q.y, Math.hypot(q.x, q.z));
  });
  const rim = Array.from({ length: 12 }, (_, i) => new THREE.Vector3(PLATES[g.plates[0]][0] * Math.cos(i * Math.PI / 6), PLATES[g.plates[0]][0] * Math.sin(i * Math.PI / 6), inner + 0.03));
  k.reach.push(({ at }) => {
    const m = at.mine, d = new THREE.Vector3(m[0] - g.x, m[1] - g.y, m[2] - g.z).normalize(), from = new THREE.Vector3(g.x, g.y, g.z), turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
    return [...rim, new THREE.Vector3(0, 0, end)].map((p) => p.clone().applyQuaternion(turn).add(from));
  });
}

export function heldplate(k: Kit, g: HeldPlate) {
  const [r, w] = PLATES[g.kg], o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  const m = k.add(o, plateGeometry(r, w), k.mat('plate'), 0, 0, -w / 2);
  m.rotation.y = -Math.PI / 2;
  // втулка в отверстии: сквозь него видно фон
  const a = SHAFT.sleeveR, h = w / 2, bush = new THREE.LatheGeometry([[a - 0.001, -h], [a + 0.006, -h - 0.0006], [a + 0.006, h + 0.0006], [a - 0.001, h], [a - 0.001, -h]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
  bush.rotateX(Math.PI / 2);
  k.add(o, bush, k.mat('steel'), 0, 0, 0);
  for (const s of SIDES) {
    const face = k.badge(o, new THREE.RingGeometry(r * 0.36, r * 0.8, 72, 1), () => mark(g.kg));
    face.position.z = s * (w * 0.3 + 0.0008);
    if (s < 0) face.rotation.y = Math.PI;
  }
  const put = (b: number[]) => { o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); };
  k.poses.push(({ at }) => put(at.disc));
  k.reach.push(({ at }) => { put(at.disc); o.updateMatrixWorld(true); return Array.from({ length: 12 }, (_, i) => new THREE.Vector3(r * Math.cos(i * Math.PI / 6), r * Math.sin(i * Math.PI / 6), 0).applyMatrix4(o.matrixWorld)); });
}

export function pressrack(k: Kit, g: PressRack) {
  const { group, box, beam, feet, mat } = k, w = g.width / 2, back = g.z - 0.62, front = g.z + 0.42;
  for (const s of SIDES) {
    const F = mat('frame', s), R = mat('rubber', s), x = s * w;
    box(group, F, 0.07, g.hook + 0.14, 0.07, x, (g.hook + 0.14) / 2 + 0.02, g.z);
    box(group, R, 0.076, 0.022, 0.076, x, g.hook + 0.165, g.z, 0.008);
    // крюк: полка с бортиком
    box(group, R, 0.05, 0.022, 0.085, x, g.hook - SHAFT.r - 0.011, g.z + 0.075, 0.006);
    box(group, F, 0.05, 0.06, 0.016, x, g.hook - 0.002, g.z + 0.115, 0.006);
    // полоз вдоль пола и подкос сзади
    box(group, F, 0.07, 0.055, front - back, x, 0.036, (front + back) / 2);
    feet(group, [[x, 0, back + 0.03], [x, 0, front - 0.03]], 0.084, 0.05, s);
    beam(group, F, [x, 0.05, back + 0.12], [x, g.hook * 0.62, g.z - 0.02], 0.045, 0.045);
    // отверстия под крюки
    for (let i = 0; i < 6; i++) k.rod(group, R, 0.009, 0.072, x, g.hook - 0.12 - i * 0.075, g.z, 14);
  }
  box(group, mat('frame'), g.width, 0.055, 0.07, 0, 0.036, back + 0.12);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type OverheadGear = PressRack | Landmine | HeldPlate;
export const OVERHEAD = { pressrack, landmine, heldplate };
