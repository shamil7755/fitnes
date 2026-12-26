import * as THREE from 'three';
import { loaded } from './free';
import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: тяги со штангой — низкий помост под ноги, страховочные стойки с упорами, шестигранный гриф.

/** Низкий помост под стопы: top — верх, width — вдоль x, from и to — ближний и дальний край вдоль z. Сверху резина, чтобы стопы не скользили. */
export interface Deck { kind: 'deck'; top: number; width: number; from: number; to: number }
/** Две низкие стойки с упорами по бокам от человека: top — верх упора (на нём лежит гриф), half — упор от середины, z — середина, depth — длина упора вдоль z. */
export interface Stands { kind: 'stands'; top: number; half: number; z: number; depth: number }
/**
 * Шестигранный гриф (трэп-гриф): человек стоит внутри. Где рама — в bar: [высота, z]. half — рукоять от середины, rise — насколько рукояти выше рамы,
 * r — радиус рукояти, plates — блины с одной стороны, кг.
 */
export interface TrapBar { kind: 'trapbar'; half: number; rise: number; r: number; plates: number[] }
/**
 * Кусок резиновой ленты, который лежит на теле и едет вместе с ним: где он — в tracks[track] (точка и поворот).
 * ribs — поперечины вдоль ленты в этих осях, мм: середина на коже, половина ширины вектором, наружу от кожи вектором длиной 1000. thick — толщина, м.
 */
export interface Strip { kind: 'strip'; track: string; ribs: number[][]; thick: number }

export function deck(k: Kit, g: Deck) {
  const { group, box, mat } = k, d = g.to - g.from, z = (g.from + g.to) / 2, skin = 0.012, h = g.top - skin;
  box(group, mat('plate'), g.width, h - 0.006, d, 0, (h - 0.006) / 2 + 0.006, z, 0.006);
  box(group, mat('rubber'), g.width - 0.006, skin, d - 0.006, 0, g.top - skin / 2, z, 0.005);
  // окантовка по торцам и опорные планки снизу
  for (const s of SIDES) {
    box(group, mat('frame'), 0.012, h - 0.008, d + 0.004, s * (g.width / 2 - 0.004), h / 2 + 0.003, z, 0.004);
    box(group, mat('rubber'), 0.06, 0.012, d - 0.04, s * (g.width / 2 - 0.06), 0.006, z, 0.004);
  }
}

export function stands(k: Kit, g: Stands) {
  const { box, beam, feet, knob, bar, group, mat } = k, W = 0.055, tall = g.top + 0.13;
  for (const s of SIDES) {
    const F = mat('frame', s), R = mat('rubber', s), S = mat('steel', s), x = s * g.half;
    box(group, F, W, 0.05, g.depth + 0.26, x, 0.034, g.z);
    feet(group, [[x, 0, g.z - g.depth / 2 - 0.11], [x, 0, g.z + g.depth / 2 + 0.11]], 0.07, 0.05, s);
    // поперечины не дают стойке упасть набок
    for (const e of SIDES) {
      const z = g.z + e * g.depth / 2;
      box(group, F, 0.24, 0.045, W, x + s * 0.05, 0.032, z);
      box(group, R, 0.03, 0.05, W + 0.01, x + s * 0.17, 0.03, z, 0.01);
      box(group, F, W, tall - 0.04, W, x, tall / 2 + 0.02, z);
      box(group, R, W + 0.005, 0.022, W + 0.005, x, tall, z, 0.009);
      // отверстия для перестановки упора: через каждые 7 см
      for (let y = 0.2; y < tall - 0.05; y += 0.07) if (Math.abs(y - g.top + 0.03) > 0.04) bar(group, R, [x + s * (W / 2 - 0.002), y, z], [x + s * (W / 2 + 0.0015), y, z], 0.009, 16);
      // муфта упора на стойке и фиксатор
      box(group, F, W + 0.016, 0.075, W + 0.016, x, g.top - 0.036, z, 0.008);
      knob(group, [x + s * 0.034, g.top - 0.036, z], [x + s * 0.056, g.top - 0.036, z], 0.016, s);
    }
    // сам упор: стальная балка с резиновой накладкой сверху
    box(group, S, 0.036, 0.046, g.depth - W, x, g.top - 0.031, g.z, 0.006);
    box(group, R, 0.044, 0.01, g.depth - W - 0.02, x, g.top - 0.005, g.z, 0.004);
    beam(group, F, [x, 0.3, g.z + g.depth / 2], [x, 0.055, g.z + g.depth / 2 - 0.24], 0.03, 0.03);
  }
}

export function trapbar(k: Kit, g: TrapBar) {
  const o = new THREE.Group(), { tube, bar, rod, mat } = k, S = mat('steel'), side = 0.55, flat = 0.24, deep = 0.32, r = 0.016;
  k.group.add(o);
  // рама: шестиугольник вокруг человека
  const at = (x: number) => deep * (side - x) / (side - flat); // где наклонная грань на этом x
  const ring: P3[] = [[0, 0, deep], [flat, 0, deep], [side, 0, 0], [flat, 0, -deep], [-flat, 0, -deep], [-side, 0, 0], [-flat, 0, deep], [0, 0, deep]];
  tube(o, S, ring, r, 0.05, 22);
  for (const s of SIDES) {
    const x = s * g.half, z = at(g.half), foot = 0.115;
    // продольная труба внутри рамы, от неё вверх — скоба с рукоятью
    bar(o, S, [x, 0, -z], [x, 0, z], r * 0.94, 22);
    tube(o, S, [[x, 0, -foot], [x, g.rise, -foot], [x, g.rise, foot], [x, 0, foot]], g.r * 0.96, 0.02, 22);
    bar(o, mat('knurl'), [x, g.rise, -0.085], [x, g.rise, 0.085], g.r, 28);
    rod(o, S, 0.022, 0.05, s * (side + 0.012));
  }
  loaded(k, o, g.plates, side + 0.03, 0.22);
}

export function strip(k: Kit, g: Strip) {
  const o = new THREE.Group(), geo = new THREE.BufferGeometry(), pos: number[] = [], nor: number[] = [], idx: number[] = [], n = g.ribs.length, ROW = 8;
  const p = new THREE.Vector3(), e = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), d = new THREE.Vector3();
  // на каждой поперечине: верх, кромка, низ, другая кромка — у каждой грани свои точки
  for (const r of g.ribs) {
    p.set(r[0], r[1], r[2]).divideScalar(1000); e.set(r[3], r[4], r[5]).divideScalar(1000); u.set(r[6], r[7], r[8]).normalize();
    for (const [a, b, h, c, w] of [[1, 1, 1, 0, 1], [-1, -1, 1, 0, 1], [-1, -1, 1, -1, 0], [-1, -1, 0, -1, 0], [-1, -1, 0, 0, -1], [1, 1, 0, 0, -1], [1, 1, 0, 1, 0], [1, 1, 1, 1, 0]]) {
      v.copy(p).addScaledVector(e, (a + b) / 2).addScaledVector(u, h * g.thick);
      d.copy(e).normalize().multiplyScalar(c).addScaledVector(u, w);
      pos.push(v.x, v.y, v.z); nor.push(d.x, d.y, d.z);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let f = 0; f < 4; f++) { const a = i * ROW + f * 2, b = a + ROW; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
  k.group.add(o);
  k.add(o, geo, k.mat('cord'));
  o.userData.moving = true;
  k.poses.push(({ at }) => { const t = at[g.track]; o.position.set(t[0], t[1], t[2]); o.quaternion.set(t[3], t[4], t[5], t[6]); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Deads3Gear = Deck | Stands | TrapBar | Strip;
export const DEADS3 = { deck, stands, trapbar, strip };
