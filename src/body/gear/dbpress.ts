import * as THREE from 'three';
import { incline } from './free';
import { corners, creased, SIDES, type Kit, type Sample } from './kit';

// Снаряды: жимы гантелей над головой, турецкий подъём, цирковая гантель.

/** Скамья с поднятой спинкой, за верх которой держатся рукой: at — место верхнего края [x, z], turn — куда смотрит лицо спинки, °, top — его высота. */
export interface LeanBench { kind: 'leanbench'; at: [number, number]; turn: number; top: number }
/** Цирковая гантель: толстая рукоять радиуса r с половиной длины half, на концах большие круглые головы радиуса head и толщины thick. Где она — в tracks.bell (ось рукояти — x). */
export interface CircusBell { kind: 'circusbell'; kg: number; r: number; half: number; head: number; thick: number }

export function leanbench(k: Kit, g: LeanBench) {
  const own = { ...k, group: new THREE.Group() }, tilt = 75, back = 0.6, a = tilt * Math.PI / 180, seat = g.top - back * Math.sin(a);
  incline(own, { kind: 'incline', top: seat, z: back * Math.cos(a), width: 0.29, thick: 0.07, tilt, back, seat: 0.36, rise: 4, adjust: true });
  own.group.position.set(g.at[0], 0, g.at[1]);
  own.group.rotation.y = g.turn * Math.PI / 180;
  k.group.add(own.group);
}

export function circusbell(k: Kit, g: CircusBell) {
  const o = new THREE.Group(), { head: R, thick: h } = g;
  o.userData.moving = true;
  k.group.add(o);
  k.rod(o, k.mat('steel'), g.r * 0.92, g.half * 2 + 0.02, 0);
  k.rod(o, k.mat('knurl'), g.r, g.half * 2 - 0.016, 0);
  // голова: барабан со скруглёнными краями, на торце — углубление с весом; профиль — от рукояти к торцу
  const edge = (x: number, y: number, r: number, from: number) => Array.from({ length: 9 }, (_, i) => { const a = from + (i / 8) * Math.PI / 2; return new THREE.Vector2(y + r * Math.cos(a), x + r * Math.sin(a)); });
  const profile = [new THREE.Vector2(0.0001, 0), ...edge(0.016, R - 0.016, 0.016, -Math.PI / 2), ...edge(h - 0.016, R - 0.016, 0.016, 0), new THREE.Vector2(R * 0.8, h), new THREE.Vector2(R * 0.77, h - 0.007), new THREE.Vector2(0.0001, h - 0.007)];
  for (const s of SIDES) {
    const drum = new THREE.Group();
    drum.position.x = s * g.half;
    drum.rotation.y = s < 0 ? Math.PI : 0;
    o.add(drum);
    k.add(drum, creased(new THREE.LatheGeometry(profile, 72)), k.mat('plate')).rotation.z = -Math.PI / 2;
    k.rod(drum, k.mat('steel'), g.r * 1.5, 0.012, -0.004);
    const face = k.badge(drum, new THREE.CircleGeometry(R * 0.74, 48), () => weight(g.kg));
    face.position.x = h - 0.0064;
    face.rotation.y = Math.PI / 2;
  }
  const put = ({ at }: Sample) => { const b = at.bell; o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); };
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

/** Надпись на торце: вес и «кг». */
function weight(kg: number) {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.4}px Unbounded, Manrope, sans-serif`;
  x.fillText(String(kg), S / 2, S * 0.44);
  x.font = `700 ${S * 0.16}px Unbounded, Manrope, sans-serif`;
  x.fillText('КГ', S / 2, S * 0.75);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type DbpressGear = LeanBench | CircusBell;
export const DBPRESS = { leanbench, circusbell };
