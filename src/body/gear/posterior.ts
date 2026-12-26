import * as THREE from 'three';
import { creased, SIDES, type Kit, type P3 } from './kit';
import { SHAFT } from './free';

// Снаряды: ягодицы и задняя поверхность: накладка на гриф, скамья для гиперэкстензии, упор для ног.

/** Мягкая накладка на гриф штанги: r — радиус, length — длина. Двигается вместе с грифом (bar). */
export interface BarPad { kind: 'barpad'; r: number; length: number }

export function barpad(k: Kit, g: BarPad) {
  const { add, mat } = k, o = new THREE.Group(), h = g.length / 2, b = 0.012, hole = SHAFT.r + 0.0012;
  o.userData.moving = true;
  k.group.add(o);
  // поролоновая труба со скруглёнными краями
  const edge = Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * Math.PI / 2; return [g.r - b + b * Math.sin(a), h - b + b * Math.cos(a)] as const; });
  const half = [[hole, h] as const, ...edge], side = [...half.map(([r, x]) => new THREE.Vector2(r, x)), ...[...half].reverse().map(([r, x]) => new THREE.Vector2(r, -x))];
  const sleeve = new THREE.LatheGeometry(side.reverse(), 56);
  sleeve.rotateZ(Math.PI / 2);
  add(o, creased(sleeve), mat('pad'));
  // две застёжки-липучки и продольный разрез, через который её надевают
  for (const s of SIDES) k.rod(o, mat('rubber'), g.r + 0.0012, 0.032, s * h * 0.55, 0, 0, 56);
  const slit = k.box(o, mat('rubber'), g.length - 2 * b, 0.003, 0.003, 0, g.r * Math.cos(2.4), g.r * Math.sin(2.4), 0.001);
  slit.rotation.x = 2.4;
  k.poses.push(({ bar }) => { if (bar) { o.position.set(0, bar[0], bar[1]); o.rotation.x = bar[2] ?? 0; } });
}

/**
 * Скамья для гиперэкстензии: ноги наклонены вперёд на tilt ° от отвеса, их ось проходит через тазобедренный сустав hip [высота, z].
 * Места деталей — вдоль ног вниз от этого сустава и вперёд от их оси, м: pad — [верхний край, нижний край, поверхность] подушек под бёдра,
 * roller — [вдоль, вперёд] валиков за голенями, r — их радиус. plate — подножка: [высота, z] под голеностопом и наклон к полу, °.
 */
export interface Hyper { kind: 'hyper'; hip: [number, number]; tilt: number; pad: [number, number, number]; roller: [number, number]; r: number; plate: [number, number, number] }

export function hyper(k: Kit, g: Hyper) {
  const { group, box, beam, bar, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const a = g.tilt * Math.PI / 180, sin = Math.sin(a), cos = Math.cos(a), [yh, zh] = g.hip;
  /** Точка: s — вдоль ног вниз от тазобедренного сустава, d — вперёд от их оси. */
  const on = (s: number, d: number, x = 0): P3 => [x, yh - s * cos - d * sin, zh - s * sin + d * cos];
  const [s0, s1, face] = g.pad, thick = 0.075, wide = 0.155, gap = 0.05, deep = face + thick;

  // две подушки на стальных пластинах, между ними — щель
  for (const e of SIDES) {
    const x = e * (gap + wide) / 2;
    beam(group, mat('pad'), on(s0, face + thick / 2, x), on(s1, face + thick / 2, x), wide, thick, 0.03);
    beam(group, F, on(s0 + 0.03, deep + 0.006, x), on(s1 - 0.03, deep + 0.006, x), wide * 0.72, 0.012, 0.004);
  }
  // под подушками — поперечина, от неё в сторону отходят ручки
  const mid = (s0 + s1) / 2, main = deep + 0.012 + 0.045 + 0.035; // main — ось наклонной балки
  beam(group, F, on(mid - 0.045, deep + 0.034), on(mid + 0.045, deep + 0.034), gap + wide * 1.7, 0.045);
  for (const e of SIDES) {
    const x = e * 0.315;
    tube(group, F, [on(mid, deep + 0.034, e * 0.1), on(mid, deep + 0.034, x), on(s0 - 0.03, deep + 0.05, x)], 0.0145, 0.07, 20);
    handle(group, on(s0 + 0.085, deep + 0.045, x), on(s0 - 0.035, deep + 0.05, x), 0.0175);
  }

  // наклонная балка идёт вдоль ног: снизу толстая, в неё вставлена выдвижная труба с подушками
  const floor = 0.05, low = (yh - main * sin - floor) / cos, joint = s1 + 0.09; // low — где балка встречает нижнюю раму
  beam(group, F, on(joint, main), on(low - 0.01, main), 0.07, 0.07);
  beam(group, S, on(s0 + 0.05, main), on(joint + 0.1, main), 0.052, 0.052, 0.006);
  beam(group, F, on(s0 + 0.03, main), on(mid + 0.09, main), 0.066, 0.06, 0.01);
  beam(group, R, on(joint - 0.004, main), on(joint + 0.014, main), 0.076, 0.076, 0.006);
  knob(group, on(joint + 0.045, main, 0.036), on(joint + 0.045, main, 0.075), 0.024);
  for (let i = 0; i < 3; i++) bar(group, R, on(joint - 0.024 - i * 0.024, main, 0.0262), on(joint - 0.024 - i * 0.024, main, 0.0268), 0.0055, 14);

  // нижняя рама: балка вдоль, поперечины спереди и сзади, стойка под подушками
  const back = on(low, main)[2] - 0.34, front = zh + 0.3, up = on(joint + 0.03, main + 0.03);
  box(group, F, 0.07, 0.05, front - back, 0, 0.036, (front + back) / 2);
  for (const [z, w] of [[back, 0.62], [front, 0.62]] as const) { box(group, F, w, 0.055, 0.07, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  beam(group, F, [0, 0.05, up[2] + 0.16], [0, up[1], up[2]], 0.06, 0.06);

  // подножка: рифлёная площадка под каждой стопой, держится за балку
  const [yp, zp, slope] = g.plate, t = slope * Math.PI / 180, P = (along: number, under: number, x = 0): P3 => [x, yp - along * Math.sin(t) - under * Math.cos(t), zp + along * Math.cos(t) - under * Math.sin(t)];
  for (const e of SIDES) {
    const x = e * 0.125;
    beam(group, F, P(-0.075, 0.009, x), P(0.21, 0.009, x), 0.15, 0.014, 0.005);
    for (let i = 0; i < 7; i++) beam(group, R, P(-0.052 + i * 0.04, 0.002, x - 0.066), P(-0.052 + i * 0.04, 0.002, x + 0.066), 0.02, 0.004, 0.0015);
  }
  beam(group, F, P(0.05, 0.034), P(0.19, 0.034), 0.3, 0.036, 0.006);

  // валики за голенями: стойка проходит между ног
  const [sr, dr] = g.roller;
  beam(group, F, on(sr + 0.0, main - 0.02), on(sr, dr - 0.02), 0.034, 0.045);
  bar(group, S, on(sr, dr, -0.255), on(sr, dr, 0.255), 0.0125, 22);
  for (const e of SIDES) {
    bar(group, mat('pad'), on(sr, dr, e * 0.045), on(sr, dr, e * 0.235), g.r, 40);
    for (const x of [0.0435, 0.2365]) bar(group, R, on(sr, dr, e * (x - 0.003)), on(sr, dr, e * (x + 0.003)), g.r + 0.002, 40);
  }
}

/**
 * Упор для голеностопов: мягкий валик на стойках. От рамы под коврик, до коленей, идёт стальная пластина, — упор держит вес самого человека.
 * roller — ось валика [высота, z], r — его радиус, half — половина длины. Человек смотрит в +z.
 */
export interface Anchor { kind: 'anchor'; roller: [number, number]; r: number; half: number }

export function anchor(k: Kit, g: Anchor) {
  const { group, box, beam, bar, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), [y, z] = g.roller;
  const x = g.half + 0.085, back = z - 0.33, front = z + 0.62, tall = 0.3;
  box(group, S, 2 * g.half + 0.08, 0.005, front - back - 0.03, 0, 0.0025, (front + back + 0.03) / 2, 0.001); // уже коврика: её не видно
  // рама буквой П вокруг стоп
  box(group, F, 2 * x + 0.045, 0.045, 0.05, 0, 0.0275, back + 0.025);
  for (const e of SIDES) {
    box(group, F, 0.045, 0.045, z + 0.2 - back, e * x, 0.0275, (z + 0.2 + back) / 2);
    box(group, F, 0.045, tall, 0.045, e * x, 0.05 + tall / 2, z);
    box(group, R, 0.049, 0.012, 0.049, e * x, 0.05 + tall + 0.004, z);
    // косынки держат стойку
    beam(group, F, [e * x, 0.05, z + 0.13], [e * x, 0.17, z + 0.02], 0.03, 0.02);
    beam(group, F, [e * x, 0.05, z - 0.13], [e * x, 0.17, z - 0.02], 0.03, 0.02);
    // отверстия для высоты валика и фиксатор
    for (let i = 0; i < 4; i++) { const h = 0.2 + i * 0.04; if (Math.abs(h - y) > 0.03) for (const o of SIDES) bar(group, R, [e * x + o * 0.0222, h, z], [e * x + o * 0.0229, h, z], 0.006, 14); }
    knob(group, [e * (x + 0.022), y, z], [e * (x + 0.06), y, z], 0.022);
  }
  feet(group, [[-x, 0, back + 0.025], [x, 0, back + 0.025], [-x, 0, z + 0.18], [x, 0, z + 0.18]], 0.052, 0.056);
  // валик: труба между стойками и мягкая накладка
  bar(group, S, [-x, y, z], [x, y, z], 0.0125, 22);
  bar(group, mat('pad'), [-g.half, y, z], [g.half, y, z], g.r, 44);
  for (const e of SIDES) bar(group, R, [e * (g.half - 0.003), y, z], [e * (g.half + 0.003), y, z], g.r + 0.002, 44);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type PosteriorGear = BarPad | Hyper | Anchor;
export const POSTERIOR = { barpad, hyper, anchor };
