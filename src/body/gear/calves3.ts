import * as THREE from 'three';
import { loaded } from './free';
import { SIDES, type Kit, type Sample } from './kit';

// Снаряды: икры: подъёмы на носки, баланс и упражнения раздела.

/** Поручень: гнутая труба на двух стойках, прикрученных к полу. z — где перекладина, height — её ось над полом, half — от середины до стойки, r — радиус трубы; x и turn — сдвиг и поворот, °. */
export interface HandRail { kind: 'handrail'; z: number; height: number; half: number; r: number; x?: number; turn?: number }
/** Разборная гантель с круглыми блинами: катается по полу, на рукояти стоят. plates — блины с одной стороны, кг, inner — половина рукояти, r — её радиус; где она и как повёрнута — в пути bar. */
export interface RollBell { kind: 'rollbell'; plates: number[]; inner: number; r: number }

/** Балансировочная доска на валике. long и wide — размеры доски, thick — её толщина, r и roll — радиус и длина валика. Путь board: [x, y] низа доски посередине, её наклон, радианы, x валика и его поворот. */
export interface RollerBoard { kind: 'rollerboard'; long: number; wide: number; thick: number; r: number; roll: number }
/** Маска для сна: nu × nv точек её наружной стороны в осях головы (десятые доли мм), от середины лица вправо к затылку; левая половина — отражение. Где голова — в пути head. */
export interface EyeMask { kind: 'eyemask'; nu: number; nv: number; pts: number[] }

export function handrail(k: Kit, g: HandRail) {
  const { bar, box, group, mat, rod, tube } = k, S = mat('steel'), F = mat('frame'), o = new THREE.Group(), low = 0.3;
  o.position.set(g.x ?? 0, 0, g.z);
  o.rotation.y = ((g.turn ?? 0) * Math.PI) / 180;
  group.add(o);
  tube(o, S, [[-g.half, 0.012, 0], [-g.half, g.height, 0], [g.half, g.height, 0], [g.half, 0.012, 0]], g.r, 0.13, 28);
  rod(o, S, g.r * 0.72, g.half * 2, 0, low, 0, 24); // нижняя связь
  for (const s of SIDES) {
    const x = s * g.half;
    bar(o, F, [x, low - 0.032, 0], [x, low + 0.032, 0], g.r + 0.006, 32);
    // плита на полу: воротник вокруг трубы и четыре болта
    box(o, F, 0.15, 0.012, 0.15, x, 0.006, 0, 0.005);
    bar(o, F, [x, 0.01, 0], [x, 0.042, 0], g.r + 0.013, 32, g.r + 0.006);
    for (const e of SIDES) for (const f of SIDES) bar(o, S, [x + e * 0.055, 0.01, f * 0.055], [x + e * 0.055, 0.019, f * 0.055], 0.0085, 6);
  }
}

export function rollbell(k: Kit, g: RollBell) {
  const o = new THREE.Group();
  k.group.add(o);
  k.rod(o, k.mat('knurl'), g.r, g.inner * 2, 0, 0, 0, 32);
  loaded(k, o, g.plates, g.inner, 0.03 + 0.028 * g.plates.length);
}

export function rollerboard(k: Kit, g: RollerBoard) {
  const { bar, box, mat } = k, F = mat('frame'), R = mat('rubber'), P = mat('plate'), deck = new THREE.Group(), roll = new THREE.Group(), w = g.long / 2, d = g.wide / 2, bend = 0.11;
  for (const o of [deck, roll]) { o.userData.moving = true; k.group.add(o); }
  // доска с закруглёнными концами, сверху — шершавая накладка с двумя полосами под стопы
  const plank = (a: number, b: number, r: number, h: number) => {
    const s = new THREE.Shape();
    s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
    return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2, curveSegments: 14 }).rotateX(-Math.PI / 2);
  };
  k.add(deck, plank(w, d, bend, g.thick - 0.007), F, 0, 0.002, 0);
  k.add(deck, plank(w - 0.02, d - 0.02, bend - 0.02, 0.0025), R, 0, g.thick - 0.0045, 0);
  // упоры под концами доски: валик не выкатится
  for (const s of SIDES) box(deck, P, 0.024, 0.016, g.wide * 0.72, s * (w - 0.075), -0.007, 0, 0.006);
  // валик: обрезиненная труба, торцы с заглушками — по ним видно, как он катится
  bar(roll, R, [0, 0, -g.roll / 2], [0, 0, g.roll / 2], g.r, 48);
  for (const s of SIDES) {
    const z = (s * g.roll) / 2;
    bar(roll, F, [0, 0, z - s * 0.004], [0, 0, z + s * 0.0035], g.r - 0.007, 40);
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; bar(roll, P, [Math.sin(a) * g.r * 0.5, Math.cos(a) * g.r * 0.5, z], [Math.sin(a) * g.r * 0.5, Math.cos(a) * g.r * 0.5, z + s * 0.0045], g.r * 0.2, 20); }
    for (const f of [0.55, 0.8]) bar(roll, P, [0, 0, z * f - 0.006], [0, 0, z * f + 0.006], g.r + 0.0008, 48);
  }
  const put = ({ at }: Sample) => { const [x, y, a, rx, ra] = at.board; deck.position.set(x, y, 0); deck.rotation.z = a; roll.position.set(rx, g.r, 0); roll.rotation.z = ra; };
  k.poses.push(put);
  k.reach.push((s) => { put(s); deck.updateMatrixWorld(true); return SIDES.flatMap((e) => SIDES.flatMap((f) => [new THREE.Vector3(e * w, 0, f * d).applyMatrix4(deck.matrixWorld), new THREE.Vector3(roll.position.x + e * g.r, 0, (f * g.roll) / 2)])); });
}

export function eyemask(k: Kit, g: EyeMask) {
  const { nu, nv, pts } = g, cols = nu * 2 - 1, pos: number[] = [], idx: number[] = [], geo = new THREE.BufferGeometry();
  // слева — отражение; на затылке обе половины сходятся
  for (let j = 0; j < nv; j++) for (let i = 0; i < cols; i++) { const c = i - nu + 1, o = (Math.abs(c) * nv + j) * 3; pos.push(((c < 0 ? -1 : 1) * pts[o]) / 1e4, pts[o + 1] / 1e4, pts[o + 2] / 1e4); }
  for (let j = 0; j + 1 < nv; j++) for (let i = 0; i + 1 < cols; i++) { const a = j * cols + i, b = a + cols; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  // изнанка — от края до края у самой кожи: маска замкнута и нигде не просвечивает
  const rim = pos.length / 3;
  for (const j of [0, nv - 1]) for (let i = 0; i < cols; i++) pos.push(...pos.slice((j * cols + i) * 3, (j * cols + i) * 3 + 3));
  for (let i = 0; i + 1 < cols; i++) { const a = rim + i, b = a + cols; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setIndex(idx);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const o = k.add(k.group, geo, k.mat('pad'));
  o.userData.moving = true;
  k.poses.push(({ at }) => { const b = at.head; o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Calves3Gear = HandRail | RollBell | RollerBoard | EyeMask;
export const CALVES3 = { handrail, rollbell, rollerboard, eyemask };
