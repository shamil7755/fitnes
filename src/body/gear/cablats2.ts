import * as THREE from 'three';
import { curlseat, type CurlSeat } from './freecurls';
import type { Kit } from './kit';

// Снаряды: пуловеры и тяги на блоке.

/** Платформа (степ), которую положили на сиденье тренажёра, чтобы сидеть выше: base — на чём лежит, high — её высота, z — середина. */
export interface CabRiser { kind: 'cabriser'; base: number; high: number; width: number; length: number; z: number }
/** Сиденье с подушкой-упором для груди: стоит перед блочной стойкой. seat — верх сиденья, pad — подушка: [середина по высоте, z стороны, к которой прижата грудь, высота]. */
export interface CabChest { kind: 'cabchest'; seat: number; pad: [number, number, number] }
/** Скамья с почти отвесной спинкой, развёрнутая к человеку: на сиденье садятся верхом и прижимаются к спинке грудью. Размеры — в её осях: z места сгиба берётся с обратным знаком. */
export interface CabUpright extends Omit<CurlSeat, 'kind'> { kind: 'cabupright' }

const POST = 0.07;

export function cabriser(k: Kit, g: CabRiser) {
  const { group, box, mat } = k, top = g.base + g.high, w = g.width, l = g.length;
  // корпус с опорными рёбрами по краям, сверху — резиновая накладка с поперечными рубчиками
  box(group, mat('plate'), w, g.high - 0.03, l, 0, g.base + 0.012 + (g.high - 0.03) / 2, g.z, 0.018);
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(group, mat('rubber'), 0.06, 0.016, 0.06, x * (w / 2 - 0.045), g.base + 0.008, g.z + z * (l / 2 - 0.045), 0.005);
  box(group, mat('rubber'), w - 0.012, 0.018, l - 0.012, 0, top - 0.012, g.z, 0.008);
  for (let i = -5; i <= 5; i++) box(group, mat('rubber'), w - 0.05, 0.006, 0.01, 0, top - 0.003, g.z + (i * (l - 0.05)) / 11, 0.0025);
}

export function cabchest(k: Kit, g: CabChest) {
  const { group, box, beam, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), [yp, zp, high] = g.pad, th = 0.075, rear = -0.24;
  // сиденье: труба в трубе
  box(group, mat('pad'), 0.36, th, 0.36, 0, g.seat - th / 2, -0.04, 0.028);
  box(group, F, 0.27, 0.012, 0.27, 0, g.seat - th - 0.006, -0.04, 0.004);
  box(group, S, 0.055, g.seat - th - 0.06, 0.055, 0, (g.seat - th) / 2 + 0.02, -0.04, 0.006);
  box(group, F, 0.075, 0.2, 0.075, 0, 0.15, -0.04);
  box(group, R, 0.081, 0.018, 0.081, 0, 0.246, -0.04, 0.006);
  knob(group, [-0.036, 0.2, -0.04], [-0.075, 0.2, -0.04], 0.024);
  // подушка на стойке между ног, её можно придвинуть
  const zc = zp + 0.065 + 0.13, front = zc + 0.26;
  beam(group, mat('pad'), [0, yp - high / 2, zp + 0.0325], [0, yp + high / 2, zp + 0.0325], 0.24, 0.065, 0.026);
  box(group, F, 0.17, high - 0.06, 0.012, 0, yp, zp + 0.071, 0.004);
  box(group, F, POST, yp + 0.05, POST, 0, (yp + 0.05) / 2, zc);
  box(group, R, POST + 0.006, 0.014, POST + 0.006, 0, yp + 0.056, zc, 0.006);
  box(group, F, 0.09, 0.09, 0.1, 0, yp, zc, 0.01);
  box(group, S, 0.05, 0.05, zc - zp - 0.07, 0, yp, (zp + 0.07 + zc) / 2, 0.006);
  knob(group, [0.045, yp, zc], [0.085, yp, zc], 0.022);
  beam(group, F, [0, 0.05, front - 0.02], [0, 0.34, zc + 0.02], 0.045, 0.045);
  // рама на полу
  box(group, F, POST, 0.05, front - rear, 0, 0.034, (front + rear) / 2);
  for (const z of [rear, front]) { box(group, F, 0.56, 0.055, POST, 0, 0.034, z); feet(group, [[-0.275, 0, z], [0.275, 0, z]], 0.05, 0.082); }
}

export function cabupright(k: Kit, g: CabUpright) {
  const group = new THREE.Group();
  group.rotation.y = Math.PI;
  k.group.add(group);
  curlseat({ ...k, group }, { ...g, kind: 'curlseat' });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Cablats2Gear = CabRiser | CabChest | CabUpright;
export const CABLATS2 = { cabriser, cabchest, cabupright };
