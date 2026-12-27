import * as THREE from 'three';
import { loaded } from './free';
import { SIDES, type Kit } from './kit';

// Снаряды: икры: подъёмы на носки, баланс и упражнения раздела.

/** Поручень: гнутая труба на двух стойках, прикрученных к полу. z — где перекладина, height — её ось над полом, half — от середины до стойки, r — радиус трубы; x и turn — сдвиг и поворот, °. */
export interface HandRail { kind: 'handrail'; z: number; height: number; half: number; r: number; x?: number; turn?: number }
/** Разборная гантель с круглыми блинами: катается по полу, на рукояти стоят. plates — блины с одной стороны, кг, inner — половина рукояти, r — её радиус; где она и как повёрнута — в пути bar. */
export interface RollBell { kind: 'rollbell'; plates: number[]; inner: number; r: number }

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

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Calves3Gear = HandRail | RollBell;
export const CALVES3 = { handrail, rollbell };
