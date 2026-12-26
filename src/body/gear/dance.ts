import * as THREE from 'three';
import { SIDES, type Kit } from './kit';

// Снаряды: степ-платформа и балетный станок.

/** Степ-платформа для аэробики: top — верх, width — вдоль x, depth — вдоль z, z — середина. Доска с резиновым верхом лежит на двух подставках. */
export interface AeroStep { kind: 'aerostep'; top: number; width: number; depth: number; z: number }
/**
 * Переносной балетный станок: две круглые перекладины на двух стойках. x, z — середина на полу, turn — поворот, ° (0 — перекладина вдоль x, 90 — вдоль z),
 * high и low — высота перекладин, r — радиус, half — половина расстояния между стойками.
 */
export interface Barre { kind: 'barre'; x: number; z: number; turn: number; high: number; low: number; r: number; half: number }

export function aerostep(k: Kit, g: AeroStep) {
  const { box, group, mat } = k, board = 0.062, skin = 0.012, y = g.top - skin, base = g.top - board, w = g.width / 2;
  // доска: бортик по краю и резина с полосами
  box(group, mat('frame'), g.width, board - skin, g.depth, 0, y - (board - skin) / 2, g.z, 0.02);
  box(group, mat('rubber'), g.width - 0.03, skin, g.depth - 0.03, 0, g.top - skin / 2, g.z, 0.005);
  const rows = 9;
  for (let i = 0; i < rows; i++) box(group, mat('plate'), g.width - 0.1, 0.004, 0.012, 0, g.top - 0.0014, g.z - g.depth / 2 + 0.045 + (i * (g.depth - 0.09)) / (rows - 1), 0.0015);
  // подставки: две ступени, нижняя шире
  for (const s of SIDES) {
    const x = s * (w - 0.17), half = base / 2;
    box(group, mat('plate'), 0.28, half + 0.004, g.depth - 0.03, x, base - half / 2, g.z, 0.012);
    box(group, mat('plate'), 0.32, half - 0.004, g.depth + 0.012, x, half / 2 + 0.004, g.z, 0.012);
    for (const f of SIDES) for (const e of SIDES) box(group, mat('rubber'), 0.05, 0.012, 0.05, x + e * 0.12, 0.006, g.z + f * (g.depth / 2 - 0.04), 0.004);
  }
}

export function barre(k: Kit, g: Barre) {
  const { bar, box, feet, mat, rod, group } = k, o = new THREE.Group(), F = mat('frame'), S = mat('steel'), R = mat('rubber'), post = 0.019;
  o.position.set(g.x, 0, g.z);
  o.rotation.y = THREE.MathUtils.degToRad(g.turn);
  group.add(o);
  for (const y of [g.high, g.low]) {
    rod(o, S, g.r, g.half * 2 + 0.3, 0, y, 0, 32);
    for (const s of SIDES) rod(o, R, g.r + 0.0025, 0.02, s * (g.half + 0.15), y, 0, 32);
  }
  for (const s of SIDES) {
    const x = s * g.half;
    bar(o, F, [x, 0.05, 0], [x, g.high - g.r * 0.4, 0], post, 28);
    for (const y of [g.high, g.low]) rod(o, F, g.r + 0.007, 0.05, x, y, 0, 32); // муфты на перекладинах
    box(o, F, 0.05, 0.034, 0.52, x, 0.04, 0, 0.008);
    feet(o, [[x, 0, -0.25], [x, 0, 0.25]], 0.064, 0.05);
    bar(o, F, [x, 0.05, 0], [x, 0.1, 0], post + 0.009, 28);
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type DanceGear = AeroStep | Barre;
export const DANCE = { aerostep, barre };
