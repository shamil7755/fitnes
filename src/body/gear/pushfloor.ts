import * as THREE from 'three';
import { SIDES, type Kit } from './kit';

// Снаряды: отжимания от пола.

/** Метки на коврике — контуры, куда ставить ладони: [x, z, разворот пальцев наружу, °] середины правой ладони, слева — отражение; y — верх коврика. */
export interface PalmMarks { kind: 'palmmarks'; y: number; at: [number, number, number][] }
/** Круглый коврик-циферблат: 12 делений, каждое третье длиннее. r — радиус, z — середина. */
export interface ClockMat { kind: 'clockmat'; r: number; thick: number; z: number }

const DEG = Math.PI / 180, LINE = 0.0014; // толщина нарисованной линии

/** Овал с полуосями a и c, повёрнутый на turn. */
const oval = (path: THREE.Path, a: number, c: number) => path.absellipse(0, 0, a, c, 0, Math.PI * 2, false, 0);

export function palmmarks(k: Kit, g: PalmMarks) {
  for (const [x, z, turn] of g.at) for (const s of SIDES) {
    const shape = new THREE.Shape(), hole = new THREE.Path();
    oval(shape, 0.098, 0.132); oval(hole, 0.091, 0.125);
    shape.holes.push(hole);
    const line = k.add(k.group, new THREE.ExtrudeGeometry(shape, { depth: LINE, bevelEnabled: false, curveSegments: 48 }).rotateX(-Math.PI / 2), k.mat('cord'), s * Math.abs(x), g.y, z);
    line.rotation.y = s * turn * DEG;
    line.castShadow = false;
  }
}

export function clockmat(k: Kit, g: ClockMat) {
  const disc = new THREE.Shape(), b = 0.003;
  oval(disc, g.r - b, g.r - b);
  k.add(k.group, new THREE.ExtrudeGeometry(disc, { depth: g.thick - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 96 }).rotateX(-Math.PI / 2), k.mat('pad'), 0, b, g.z);
  for (let i = 0; i < 12; i++) {
    const main = i % 3 === 0, long = main ? 0.13 : 0.07, a = i * 30 * DEG, far = g.r - 0.035 - long / 2;
    const mark = k.box(k.group, k.mat('cord'), main ? 0.022 : 0.012, LINE, long, Math.sin(a) * far, g.thick + LINE / 2, g.z + Math.cos(a) * far, 0.0005);
    mark.rotation.y = a;
    mark.castShadow = false;
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type PushfloorGear = PalmMarks | ClockMat;
export const PUSHFLOOR = { palmmarks, clockmat };
