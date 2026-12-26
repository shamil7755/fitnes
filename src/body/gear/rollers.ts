import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { corners, creased, type Kit, type Sample } from './kit';

// Снаряды: валик для массажа.

/** Мягкий валик (ролл), лежит поперёк (ось — вдоль x): r — наружный радиус, length — длина. Путь roll — [x, y, z] его середины и поворот вокруг оси, радианы. */
export interface Roller { kind: 'roller'; r: number; length: number }

/** Валик: полая труба из плотной пены, снаружи — ряды выпуклых подушечек, по ним видно, как он катится. */
export function roller(k: Kit, g: Roller) {
  const o = new THREE.Group(), L = g.length / 2, R = g.r, groove = 0.004, bore = R * 0.62;
  o.userData.moving = true;
  k.group.add(o);
  // труба: профиль замкнут — снаружи, торец, отверстие, другой торец
  const profile = [[bore, -L + 0.004], [bore + 0.004, -L], [R - 0.014, -L], [R - groove, -L + 0.01], [R - groove, L - 0.01], [R - 0.014, L], [bore + 0.004, L], [bore, L - 0.004], [bore, -L + 0.004]].map(([x, y]) => new THREE.Vector2(x, y));
  const tube = creased(new THREE.LatheGeometry(profile, 72));
  tube.rotateZ(Math.PI / 2);
  k.add(o, tube, k.mat('rubber'));
  // подушечки: дуги между продольными и кольцевыми канавками, соседние ряды сдвинуты
  const rows = 12, wide = (Math.PI * 2) / rows, gap = 0.007 / R, cols = Math.max(3, Math.round(g.length / 0.1)), cell = (g.length - 0.024) / cols, bevel = 0.0025, pads: THREE.BufferGeometry[] = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const from = i * wide + gap / 2, to = from + wide - gap, out = R - bevel, inside = R - groove - 0.004, turn = bevel / R, shape = new THREE.Shape();
    shape.absarc(0, 0, out, from + turn, to - turn, false);
    shape.absarc(0, 0, inside, to - turn, from + turn, true);
    shape.closePath();
    const pad = new THREE.ExtrudeGeometry(shape, { depth: cell - 0.007 - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8 });
    pad.translate(0, 0, -g.length / 2 + 0.012 + j * cell + 0.0035 + bevel);
    pad.rotateY(Math.PI / 2);
    pads.push(pad);
  }
  k.add(o, creased(mergeGeometries(pads)!), k.mat('pad'));
  const put = ({ at }: Sample) => { const [x, y, z, turn] = at.roll; o.position.set(x, y, z); o.rotation.x = turn; };
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type RollersGear = Roller;
export const ROLLERS = { roller };
