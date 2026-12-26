import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';
import { loaded } from './free';
import type { Seat } from './machines';

// Тренажёры для ног с блинами: каретка ездит по двум наклонным направляющим.

/** Направляющие: slope — наклон к полу, °, rail — нижний конец [высота, z] и длина, stop — где на них упор каретки (от нижнего конца), end — другой конец рамы на полу (z). */
interface Slide { slope: number; rail: [number, number, number]; stop: number; end: number }
/**
 * Жим ногами: направляющие поднимаются вперёд. head — подушка под голову: [от, до] вдоль спинки и на сколько она выше неё.
 * foot — середина платформы от оси блинов: [вдоль направляющих, поперёк], turn — на сколько ° платформа отклонена от прямого угла к ним.
 * wide — ширина платформы, если не обычная. grip — рукояти у сиденья: [от середины, высота, z, наклон к полу, °], r — их радиус. Каретка — в bar: [высота, z] оси блинов.
 */
export interface LegPress extends Slide { kind: 'legpress'; seat: Seat; head: [number, number, number]; foot: [number, number]; turn: number; grip: [number, number, number, number]; r: number; plates: number[]; wide?: number }

/**
 * Гакк-приседания: направляющие поднимаются назад, спина лежит на каретке, стопы — на платформе, которая стоит на раме. Всё на каретке отмерено от оси блинов: вдоль направляющих вверх и поперёк, к человеку.
 * pad — подушка спины: [от, до, лицевая сторона], width — её ширина, head — подушка под голову: [от, до, на сколько она выше спинки]; roll — валики на плечах: [от середины, вдоль, от, до, ширина, половина толщины].
 * grip — рукояти продолжают валики: [от валика до сгиба, от сгиба до середины хвата, на сколько ° опущены], r — их радиус. foot — середина платформы [высота, z], tilt — насколько носки выше пяток, °, high — её длина.
 */
export interface HackSquat extends Slide { kind: 'hacksquat'; pad: [number, number, number]; width: number; head: [number, number, number]; roll: [number, number, number, number, number, number]; grip: [number, number, number]; r: number; foot: [number, number]; tilt: number; high: number; plates: number[] }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180, POST = 0.07;
/** Направляющие: от середины и радиус; ось блинов на HORN выше них. Те же числа — в scripts/moves/lib/legs-sled.mjs. */
const X = 0.31, RAIL = 0.02, HORN = 0.15;

/** Рама: полозья, поперечины, стойки под верхними концами направляющих и упоры каретки. dir: 1 — направляющие поднимаются вперёд, −1 — назад. */
function slide(k: Kit, { slope, rail: [y0, z0, long], stop, end }: Slide, dir: 1 | -1) {
  const { group, box, bar, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), a = slope * DEG, low = 0.036;
  /** Сдвиг: r — вдоль направляющих вверх, p — поперёк, в сторону человека. */
  const at = (r: number, p: number, x = 0): P3 => [x, r * Math.sin(a) + p * Math.cos(a), dir * (r * Math.cos(a) - p * Math.sin(a))];
  const on = (r: number, p: number, x = 0): P3 => { const q = at(r, p, x); return [x, q[1] + y0, q[2] + z0]; };
  const [, yt, zt] = on(long, 0), post = zt - dir * 0.015, far = post + dir * 0.055, near = end;
  for (const s of SIDES) {
    box(group, F, POST, 0.055, Math.abs(far - near), s * X, low, (far + near) / 2);
    feet(group, [[s * X, 0, near + dir * 0.01], [s * X, 0, far - dir * 0.01]], 0.084, 0.06);
    bar(group, S, on(0, 0, s * X), on(long, 0, s * X), RAIL, 28);
    // башмак под нижним концом, стойка под верхним
    box(group, F, 0.075, 0.075, 0.1, s * X, y0 - 0.012, z0 + dir * 0.005, 0.01);
    box(group, F, POST, yt + 0.03, POST, s * X, (yt + 0.03) / 2, post);
    box(group, R, POST + 0.006, 0.02, POST + 0.006, s * X, yt + 0.036, post, 0.008);
    // упор каретки: хомут с фиксатором и резиновый буфер
    const c = on(stop - 0.05, 0, s * X), d = on(stop - 0.022, 0, s * X);
    bar(group, F, on(stop - 0.078, 0, s * X), d, 0.036, 28);
    bar(group, R, d, on(stop, 0, s * X), 0.033, 28);
    knob(group, [s * (X + 0.034), c[1], c[2]], [s * (X + 0.07), c[1], c[2]], 0.02);
  }
  for (const z of [near + dir * 0.09, z0 + dir * 0.05, post]) box(group, F, X * 2, 0.05, 0.06, 0, low, z);
  box(group, F, X * 2, POST, POST, 0, yt - 0.03, post);
  return { at, on, low };
}

/** Каретка: втулки на направляющих, боковые брусья от back до ahead (от оси блинов), поперечина и сама ось с блинами. */
function carriage(k: Kit, at: ReturnType<typeof slide>['at'], back: number, ahead: number, plates: number[]) {
  const { beam, bar, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), o = new THREE.Group(), line = -HORN;
  k.group.add(o);
  loaded(k, o, plates, X + 0.05, 0.22);
  for (const s of SIDES) {
    for (const r of [back + 0.055, ahead - 0.055]) {
      bar(o, F, at(r - 0.05, line, s * X), at(r + 0.05, line, s * X), 0.034, 28);
      for (const e of SIDES) bar(o, R, at(r + e * 0.05, line, s * X), at(r + e * 0.056, line, s * X), 0.0305, 28);
    }
    beam(o, F, at(back, line + 0.055, s * X), at(ahead, line + 0.055, s * X), 0.05, 0.05);
    beam(o, F, at(0, line + 0.06, s * X), at(0, 0.04, s * X), 0.05, 0.08);
    bar(o, S, [s * (X - 0.045), 0, 0], [s * (X + 0.05), 0, 0], 0.025, 28);
  }
  bar(o, F, at(0, line + 0.055, -X), at(0, line + 0.055, X), 0.024, 28);
  return { o, line };
}

/** Подушки сиденья и спинки на металлических подложках. Точка на них: along — вдоль от сгиба, deep — вглубь. */
function couch(k: Kit, seat: Seat) {
  const { group, beam, mat } = k, a = seat.tilt * DEG, b = seat.rise * DEG, F = mat('frame');
  const onBack = (along: number, deep: number, x = 0): P3 => [x, seat.top + along * Math.sin(a) - deep * Math.cos(a), seat.z - along * Math.cos(a) - deep * Math.sin(a)];
  const onSeat = (along: number, deep: number, x = 0): P3 => [x, seat.top + along * Math.sin(b) - deep * Math.cos(b), seat.z + along * Math.cos(b) + deep * Math.sin(b)];
  beam(group, mat('pad'), onBack(0.02, seat.thick / 2), onBack(seat.back, seat.thick / 2), seat.width, seat.thick, 0.026);
  beam(group, F, onBack(0.05, seat.thick + 0.006), onBack(seat.back - 0.035, seat.thick + 0.006), seat.width * 0.7, 0.012, 0.004);
  beam(group, mat('pad'), onSeat(0, seat.thick / 2), onSeat(seat.seat, seat.thick / 2), seat.width + 0.04, seat.thick, 0.026);
  beam(group, F, onSeat(0.03, seat.thick + 0.006), onSeat(seat.seat - 0.03, seat.thick + 0.006), seat.width * 0.75, 0.012, 0.004);
  return { onBack, onSeat };
}

/** Платформа для стоп: стальной лист с резиновыми полосами. c — середина, tilt — куда смотрят носки, ° к полу (0 — вперёд, 90 — вверх). В её осях y — к носкам, z — вглубь. */
function platform(k: Kit, to: THREE.Object3D, c: P3, tilt: number, w: number, h: number) {
  const { box, mat } = k, o = new THREE.Group(), n = Math.floor((h - 0.03) / 0.042);
  o.position.set(c[0], c[1], c[2]);
  o.rotation.x = (90 - tilt) * DEG;
  to.add(o);
  box(o, mat('frame'), w, h, 0.012, 0, 0, 0.009, 0.005);
  for (let i = 0; i < n; i++) box(o, mat('rubber'), w - 0.05, 0.024, 0.006, 0, (i - (n - 1) / 2) * 0.042, 0.003, 0.0025);
  return o;
}

/** Жим ногами под 45°: сиденье у нижнего конца направляющих, платформа на каретке. */
export function legpress(k: Kit, g: LegPress) {
  const { group, box, beam, bar, tube, handle, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), W = g.wide ?? 0.56, H = 0.5;
  Object.assign(k.veil, { from: 0.9, to: 0.985, min: 0.2 });
  const { at, low } = slide(k, g, 1), { onBack, onSeat } = couch(k, g.seat), z0 = g.rail[1], rear = g.end + 0.09;

  // подушка под голову
  const [h0, h1, up] = g.head;
  beam(group, mat('pad'), onBack(h0, 0.02 - up / 2), onBack(h1, 0.02 - up / 2), g.seat.width - 0.05, up + 0.04, 0.024);
  // спинка: продольный брус и подпорка с отверстиями, которой меняют наклон
  const deep = g.seat.thick + 0.04, hold = onBack(g.seat.back * 0.66, deep + 0.02), foot: P3 = [0, low + 0.03, rear], step = (t: number, x: number): P3 => [x, foot[1] + (hold[1] - foot[1]) * t, foot[2] + (hold[2] - foot[2]) * t];
  beam(group, F, onBack(0.03, deep), onBack(g.seat.back - 0.06, deep), 0.06, 0.055);
  beam(group, F, foot, hold, 0.05, 0.035);
  for (let i = 1; i <= 4; i++) bar(group, R, step(0.2 + i * 0.15, -0.026), step(0.2 + i * 0.15, 0.026), 0.008, 14);
  bar(group, S, [-0.045, hold[1], hold[2]], [0.045, hold[1], hold[2]], 0.012, 20);
  // сиденье стоит на раме, рама связана балкой вдоль
  const under = onSeat(g.seat.seat * 0.55, g.seat.thick + 0.012), bend = onSeat(0.02, deep);
  beam(group, F, onSeat(-0.01, deep), onSeat(g.seat.seat - 0.03, deep), 0.06, 0.055);
  beam(group, F, [0, low, bend[2] - 0.03], [0, bend[1], bend[2]], 0.06, 0.07);
  beam(group, F, [0, low, z0 + 0.05], [0, under[1] - 0.02, under[2]], 0.05, 0.06);
  box(group, F, 0.06, 0.05, z0 + 0.05 - rear, 0, low, (z0 + 0.05 + rear) / 2);

  // рукояти по бокам сиденья
  const [gx, gy, gz, lean] = g.grip, c = Math.cos(lean * DEG), n = Math.sin(lean * DEG), grip = (d: number, x: number): P3 => [x, gy + d * n, gz + d * c], root = onSeat(0.05, deep);
  for (const s of SIDES) {
    tube(group, S, [root, [s * (gx - 0.02), root[1], root[2]], grip(-0.09, s * gx), grip(0.075, s * gx)], g.r * 0.82, 0.045, 18);
    handle(group, grip(-0.06, s * gx), grip(0.066, s * gx), g.r);
  }

  // каретка: платформа стоит на двух стойках по краям, посередине под ней пусто — пяткам есть куда опуститься
  const back = -0.36, ahead = 0.1, { o, line } = carriage(k, at, back, ahead, g.plates), [fr, fp] = g.foot, t = g.turn * DEG;
  const pl = platform(k, o, at(fr, fp), 90 + g.slope - g.turn, W, H), x = X - 0.02, bottom = -(fp - line - 0.05) / Math.cos(t), rib = H / 2 - 0.03;
  for (const s of SIDES) {
    box(pl, F, 0.045, rib - bottom, 0.045, s * x, (rib + bottom) / 2, 0.036);
    beam(o, F, at(ahead - 0.04, line + 0.055, s * x), at(fr + (rib - 0.05) * Math.sin(t) + 0.04, fp + (rib - 0.05) * Math.cos(t), s * x), 0.04, 0.045);
  }
  for (const y of [rib - 0.06, -0.02]) box(pl, F, x * 2, 0.045, 0.035, 0, y, 0.032);
  const edge = SIDES.flatMap((s) => SIDES.map((e) => { const q = at(fr + e * H / 2 * Math.sin(t), fp + e * H / 2 * Math.cos(t)); return V(s * W / 2, q[1], q[2]); }));
  k.reach.push(({ bar: b }) => (b ? edge.map((q) => V(q.x, q.y + b[0], q.z + b[1])) : []));
}

/** Гакк-машина: каретка со спинкой и валиками для плеч, наклонная платформа впереди. */
export function hacksquat(k: Kit, g: HackSquat) {
  const { group, box, beam, bar, tube, handle, mat } = k, F = mat('frame'), S = mat('steel'), P = mat('pad'), W = 0.6, [p0, p1, face] = g.pad, [rx, rr, r0, r1, wide, half] = g.roll;
  Object.assign(k.veil, { from: 0.94, to: 0.99, min: 0.2 });
  const { at, low } = slide(k, g, -1), { o, line } = carriage(k, at, p0 - 0.02, rr + 0.07, g.plates), mid = line + 0.055, th = 0.07;

  // спинка на поперечинах каретки, подушка под голову
  beam(o, P, at(p0, face - th / 2), at(p1, face - th / 2), g.width, th, 0.026);
  beam(o, F, at(p0 + 0.03, face - th - 0.006), at(p1 - 0.03, face - th - 0.006), g.width * 0.75, 0.012, 0.004);
  for (const r of [p0 + 0.09, rr]) bar(o, F, at(r, mid, -X), at(r, mid, X), 0.024, 28);
  const [h0, h1, up] = g.head;
  beam(o, P, at(h0, face - 0.02 + up / 2), at(h1, face - 0.02 + up / 2), g.width - 0.06, up + 0.04, 0.02);

  // валики для плеч на трубах, концы труб — рукояти
  const [out, reach, droop] = g.grip, a = droop * DEG, bend = r1 + out, end = (d: number, x: number): P3 => at(rr - d * Math.sin(a), bend + d * Math.cos(a), x);
  for (const s of SIDES) {
    tube(o, S, [at(rr, mid, s * rx), at(rr, bend, s * rx), end(reach + 0.075, s * rx)], g.r * 0.9, 0.03, 20);
    beam(o, P, at(rr, r0, s * rx), at(rr, r1, s * rx), wide, half * 2, 0.034);
    handle(o, end(reach - 0.062, s * rx), end(reach + 0.066, s * rx), g.r);
  }

  // платформа на косых опорах: верхний край держат стойки, нижний лежит на раме
  const [fy, fz] = g.foot, t = g.tilt * DEG, pl = platform(k, group, [0, fy, fz], g.tilt, W, g.high), edge = (d: number, deep: number): [number, number] => [fy + d * Math.sin(t) - deep * Math.cos(t), fz + d * Math.cos(t) + deep * Math.sin(t)];
  const [ty, tz] = edge(g.high / 2 - 0.05, 0.05), [, bz] = edge(-g.high / 2 + 0.03, 0.05);
  for (const s of SIDES) {
    box(pl, F, 0.045, g.high - 0.04, 0.045, s * 0.25, 0, 0.036);
    beam(group, F, [s * 0.25, low, tz], [s * 0.25, ty, tz], 0.045, 0.05);
  }
  box(group, F, X * 2, 0.05, 0.06, 0, low, tz);
  box(group, F, X * 2, 0.05, 0.05, 0, low, bz);

  const tops = SIDES.flatMap((s) => [at(p1, face, s * g.width / 2), end(reach + 0.075, s * rx)]);
  k.reach.push(({ bar: b }) => (b ? tops.map((q) => V(q[0], q[1] + b[0], q[2] + b[1])) : []));
}
