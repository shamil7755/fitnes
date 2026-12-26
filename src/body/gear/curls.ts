import { SIDES, type Kit, type P3 } from './kit';
import type { Seat } from './machines';
import { legbench, type LegBench } from './curls-bench';
import { drive, POST, SIDE } from './curls-drive';

// Снаряды: разгибание и сгибание ног в тренажёрах.

/**
 * Тренажёр для ног сидя: разгибание, а с curl — сгибание. seat — сиденье и спинка; axle — ось рычага на линии коленей [высота, z], arm — от неё до валика, roller — его радиус,
 * from — угол рычага, при котором груз стоит на упоре (0 — отвесно вниз, вперёд — плюс). hand — рукояти [от середины, высота, z, на сколько ° приподнят передний конец], grip — их радиус.
 * hold — подушка, которая прижимает бёдра [высота низа, z, наклон, °]: только у сгибания.
 */
export interface LegSeat { kind: 'legseat'; curl?: boolean; seat: Seat; axle: [number, number]; arm: number; roller: number; from: number; hand: [number, number, number, number]; grip: number; hold?: [number, number, number] }

const DEG = Math.PI / 180;

export function legseat(k: Kit, g: LegSeat) {
  const { group, box, beam, bar, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), { seat, axle: [, zk] } = g;
  const a = seat.tilt * DEG, b = seat.rise * DEG;
  const onBack = (along: number, deep: number): P3 => [0, seat.top + along * Math.sin(a) - deep * Math.cos(a), seat.z - along * Math.cos(a) - deep * Math.sin(a)];
  const onSeat = (along: number, deep: number): P3 => [0, seat.top + along * Math.sin(b) - deep * Math.cos(b), seat.z + along * Math.cos(b) + deep * Math.sin(b)];

  // подушки на металлических подложках
  beam(group, mat('pad'), onBack(0.075, seat.thick / 2), onBack(seat.back, seat.thick / 2), seat.width, seat.thick, 0.026);
  beam(group, F, onBack(0.11, seat.thick + 0.006), onBack(seat.back - 0.035, seat.thick + 0.006), seat.width * 0.7, 0.012, 0.004);
  beam(group, mat('pad'), onSeat(-0.05, seat.thick / 2), onSeat(seat.seat, seat.thick / 2), seat.width + 0.06, seat.thick, 0.026);
  beam(group, F, onSeat(-0.02, seat.thick + 0.006), onSeat(seat.seat - 0.035, seat.thick + 0.006), seat.width * 0.8, 0.012, 0.004);

  // башня стоит за спинкой
  const deep = seat.thick + 0.012, spine = deep + 0.026, z1 = onBack(seat.back - 0.1, spine + 0.03)[2] - 0.03 - POST / 2;
  const t = drive(k, { axle: g.axle, arm: g.arm, roller: g.roller, from: g.from, way: g.curl ? -1 : 1, to: -1, tower: [z1, 1.5], picked: g.curl ? 5 : 7 });

  // под сиденьем — балка на стойке, сзади из неё выдвигается спинка: её ставят так, чтобы колени были на оси
  const under = deep + 0.028, rear = onSeat(-0.02, under), post = onSeat(seat.seat * 0.4, under);
  beam(group, F, rear, onSeat(seat.seat * 0.74, under), 0.06, 0.056);
  box(group, F, POST, post[1], POST, 0, post[1] / 2 + 0.01, post[2]);
  const foot = onBack(-0.03, spine), back: P3 = [0, rear[1], foot[2]];
  beam(group, S, [0, rear[1], rear[2] + 0.03], back, 0.046, 0.042, 0.005);
  beam(group, F, [0, back[1] - 0.026, back[2]], onBack(seat.back - 0.1, spine), 0.056, 0.05);
  box(group, R, 0.066, 0.062, 0.018, 0, rear[1], rear[2] - 0.004, 0.006);
  knob(group, [-0.03, rear[1], rear[2] + 0.045], [-0.066, rear[1], rear[2] + 0.045], 0.022);
  for (let i = 0; i < 3; i++) bar(group, R, [-0.0236, rear[1], rear[2] - 0.03 - i * 0.024], [-0.0226, rear[1], rear[2] - 0.03 - i * 0.024], 0.0055, 14);

  // рама на полу: средняя балка от башни, боковая — под осью рычага, впереди их связывает поперечина
  const front = post[2] + 0.09, side = mat('frame', 1);
  box(group, F, POST, 0.05, front - t.z2, 0, 0.034, (front + t.z2) / 2);
  box(group, side, POST, 0.05, zk + 0.05 - t.z2, SIDE, 0.034, (zk + 0.05 + t.z2) / 2);
  box(group, F, SIDE + 0.27, 0.055, 0.07, (SIDE - 0.27) / 2, 0.034, front);
  feet(group, [[-0.265, 0, front]], 0.05, 0.082);
  feet(group, [[SIDE, 0, zk + 0.05]], 0.082, 0.05, 1);
  beam(group, side, [SIDE, 0.05, zk - 0.2], [SIDE, 0.27, zk - 0.02], 0.04, 0.045);

  // рукояти по бокам сиденья: труба выходит из-под него и загибается вперёд
  const [xh, yh, zh, up] = g.hand, dy = Math.sin(up * DEG), dz = Math.cos(up * DEG), on = (s: number, d: number): P3 => [s * xh, yh + d * dy, zh + d * dz], yb = onSeat(0.16, under)[1], from = on(1, -0.1);
  tube(group, F, [[-xh, on(1, 0.07)[1], on(1, 0.07)[2]], [-xh, from[1], from[2]], [-xh, yb, from[2] - 0.012], [xh, yb, from[2] - 0.012], [xh, from[1], from[2]], [xh, on(1, 0.07)[1], on(1, 0.07)[2]]], g.grip * 0.86, 0.045, 20);
  for (const s of SIDES) { handle(group, on(s, -0.062), on(s, 0.066), g.grip); bar(group, R, on(s, 0.066), on(s, 0.078), g.grip * 1.2, 24); }

  if (g.hold) lap(k, g.hold, g.axle);
}

/** Подушка над бёдрами [высота низа, z, наклон, °]: висит на перекладине, а та — на стойке, которая выдвигается из муфты. */
function lap(k: Kit, [y, z, slope]: [number, number, number], [yk, zk]: [number, number]) {
  const { group, box, beam, knob, mat } = k, F = mat('frame'), side = mat('frame', 1), c = slope * DEG, thick = 0.055;
  const on = (along: number, h: number): P3 => [0, y + along * Math.sin(c) + h * Math.cos(c), z + along * Math.cos(c) - h * Math.sin(c)];
  beam(group, mat('pad'), on(-0.065, thick / 2), on(0.065, thick / 2), 0.35, thick, 0.026);
  beam(group, F, on(-0.04, thick + 0.005), on(0.04, thick + 0.005), 0.24, 0.01, 0.004);
  const zt = zk - 0.082, yt = on(0, thick + 0.032)[1];
  box(group, F, SIDE + 0.13, 0.044, 0.044, (SIDE - 0.08) / 2, yt, zt, 0.006);
  box(group, mat('steel', 1), 0.036, yt - yk + 0.17, 0.034, SIDE, (yt + yk - 0.17) / 2, zt, 0.005);
  box(group, side, 0.06, 0.09, 0.054, SIDE, yk - 0.13, zt, 0.006);
  box(group, side, 0.05, 0.06, 0.03, SIDE, yk - 0.13, zk - 0.046, 0.004);
  knob(group, [SIDE, yk - 0.13, zt - 0.027], [SIDE, yk - 0.13, zt - 0.062], 0.02, 1);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CurlsGear = LegSeat | LegBench;
export const CURLS = { legseat, legbench };
