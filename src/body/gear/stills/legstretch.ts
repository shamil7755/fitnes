import * as THREE from 'three';
import type { Kit } from '../kit';

// Снаряды картинок «растяжка ног»: массажный ролик, поручень у зеркала, разборная гантель, на рукояти которой стоят.

/** Рельефный ролик на полу: x, z — середина, turn — поворот оси от x, °, r и length — размеры, y — верх пола. */
export interface Roller { kind: 'legroller'; x: number; z: number; y: number; r: number; length: number; turn: number }
/** Поручень на двух стойках: y — высота оси, z — место, half — половина длины, r — радиус. */
export interface Barre { kind: 'legbarre'; y: number; z: number; half: number; r: number }
/** Разборная гантель на полу с круглыми блинами: plate — их радиус (он же высота оси), half — половина рукояти между ними, r — радиус рукояти, z — место. */
export interface FloorBell { kind: 'legbell'; plate: number; half: number; r: number; z: number }

function legroller(k: Kit, g: Roller) {
  const o = new THREE.Group(), core = g.r - 0.008, h = g.length / 2;
  o.position.set(g.x, g.y + g.r, g.z);
  o.rotation.y = g.turn * Math.PI / 180;
  k.group.add(o);
  k.rod(o, k.mat('rubber'), core, g.length, 0, 0, 0, 48);
  // блоки рельефа: ряды вокруг валика, через один сдвинуты
  const rows = 12, cells = 5, step = (g.length - 0.02) / cells;
  for (let i = 0; i < rows; i++) for (let j = 0; j < cells; j++) {
    const a = (i / rows) * Math.PI * 2, wide = i % 3 === 0 ? 0.03 : 0.022, m = k.box(o, k.mat('plate'), step - 0.012, 0.016, wide, -h + 0.01 + step * (j + 0.5), Math.cos(a) * (g.r - 0.008), Math.sin(a) * (g.r - 0.008), 0.005);
    m.rotation.x = a;
  }
  for (const s of [-1, 1]) { k.rod(o, k.mat('frame'), core - 0.012, 0.006, s * (h + 0.001), 0, 0, 40); k.rod(o, k.mat('rubber'), core - 0.03, 0.008, s * (h + 0.002), 0, 0, 40); }
}

function legbarre(k: Kit, g: Barre) {
  const { bar, box, group, mat } = k, F = mat('frame');
  bar(group, mat('steel'), [-g.half, g.y, g.z], [g.half, g.y, g.z], g.r, 32);
  for (const s of [-1, 1]) {
    const x = s * (g.half - 0.06);
    bar(group, F, [x, 0.03, g.z], [x, g.y - g.r * 0.4, g.z], 0.022, 28);
    bar(group, F, [x - 0.03, g.y, g.z], [x + 0.03, g.y, g.z], g.r + 0.009, 28);
    bar(group, mat('rubber'), [s * g.half, g.y, g.z], [s * (g.half + 0.012), g.y, g.z], g.r + 0.002, 28);
    box(group, F, 0.06, 0.04, 0.52, x, 0.034, g.z, 0.008);
    k.feet(group, [[x, 0, g.z - 0.24], [x, 0, g.z + 0.24]], 0.07, 0.05);
  }
  bar(group, F, [-g.half + 0.06, 0.1, g.z + 0.1], [g.half - 0.06, 0.1, g.z + 0.1], 0.014, 24);
  for (const s of [-1, 1]) bar(group, F, [s * (g.half - 0.06), 0.1, g.z], [s * (g.half - 0.06), 0.1, g.z + 0.1], 0.014, 24);
}

function legbell(k: Kit, g: FloorBell) {
  const o = new THREE.Group();
  o.position.set(0, g.plate, g.z);
  k.group.add(o);
  k.rod(o, k.mat('knurl'), g.r, g.half * 2, 0);
  for (const s of [-1, 1]) {
    k.rod(o, k.mat('steel'), g.r + 0.01, 0.012, s * (g.half + 0.006));
    const disc = (r: number, w: number, x: number) => {
      const p = [[0.012, -w / 2], [r - 0.004, -w / 2], [r, -w / 2 + 0.004], [r, w / 2 - 0.004], [r - 0.004, w / 2], [r * 0.8, w / 2], [r * 0.76, w / 2 - 0.004], [r * 0.45, w / 2 - 0.004], [r * 0.41, w / 2], [0.012, w / 2]].map(([a, b]) => new THREE.Vector2(a, b));
      const m = k.add(o, new THREE.LatheGeometry(p, 56), k.mat('plate'), s * x);
      m.rotation.z = -s * Math.PI / 2;
    };
    disc(g.plate, 0.03, g.half + 0.028);
    disc(g.plate * 0.86, 0.024, g.half + 0.056);
    k.rod(o, k.mat('steel'), g.r, 0.05, s * (g.half + 0.09));
    k.rod(o, k.mat('steel'), g.r + 0.014, 0.018, s * (g.half + 0.078), 0, 0, 6);
  }
}

export const GEAR = { legroller, legbarre, legbell };
