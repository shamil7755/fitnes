import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';
import type { Seat } from './machines';

// Снаряды: сведение и разведение ног в тренажёре.

/**
 * Сведение (way: in — подушки изнутри коленей) или разведение (out — снаружи) ног сидя. Два рычага поворачиваются вокруг отвесных осей под сиденьем:
 * pivot — ось [от середины, z], она стоит под тазобедренным суставом; угол рычага — lever, 0 — прямо вперёд; from — угол в начале усилия, когда груз висит у самого упора.
 * Подушка у колена и площадка под стопой едут вместе с рычагом, их места — в его осях: pad.at — середина стороны, которая прижата к ноге [от оси ноги, высота, вдоль],
 * turn — её разворот, °, size — [толщина, высота, длина]; foot — [верх площадки, где пятка, где носок]. hand — рукоять у сиденья [от середины, высота, z, наклон, °], r — её радиус.
 */
export interface Hips {
  kind: 'hips'; way: 'in' | 'out'; seat: Seat; pivot: [number, number];
  pad: { at: [number, number, number]; turn: number; size: [number, number, number] };
  foot: [number, number, number]; hand: [number, number, number, number]; r: number; from: number;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180, POST = 0.07, WHEEL = 0.04, CAM = 0.13;

export function hips(k: Kit, g: Hips) {
  const { group, box, bar, beam, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), L = mat('pad');
  const { seat } = g, [px, pz] = g.pivot, out = g.way === 'out' ? 1 : -1, a = seat.tilt * DEG, b = seat.rise * DEG;
  const onBack = (along: number, deep: number): P3 => [0, seat.top + along * Math.sin(a) - deep * Math.cos(a), seat.z - along * Math.cos(a) - deep * Math.sin(a)];
  const onSeat = (along: number, deep: number): P3 => [0, seat.top + along * Math.sin(b) - deep * Math.cos(b), seat.z + along * Math.cos(b) + deep * Math.sin(b)];

  // спинка и сиденье на металлических подложках
  beam(group, L, onBack(0.115, seat.thick / 2), onBack(seat.back, seat.thick / 2), seat.width, seat.thick, 0.028);
  beam(group, F, onBack(0.15, seat.thick + 0.006), onBack(seat.back - 0.035, seat.thick + 0.006), seat.width * 0.7, 0.012, 0.004);
  beam(group, L, onSeat(-0.08, seat.thick / 2), onSeat(seat.seat, seat.thick / 2), seat.width + 0.05, seat.thick, 0.028);
  beam(group, F, onSeat(-0.055, seat.thick + 0.006), onSeat(seat.seat - 0.035, seat.thick + 0.006), seat.width * 0.8, 0.012, 0.004);

  // башня за спинкой: между стойками — плитки широкой стороной вбок
  const wide = 0.3, yb = seat.top + 0.8, z1 = onBack(seat.back, seat.thick)[2] - 0.05 - POST / 2, zs = z1 - POST / 2 - 0.022 - wide / 2, z2 = zs - wide / 2 - 0.022 - POST / 2;
  for (const z of [z1, z2]) box(group, F, POST, yb, POST, 0, yb / 2, z);
  box(group, F, POST, 0.08, z1 - z2 + POST + 0.02, 0, yb, (z1 + z2) / 2);
  for (const e of SIDES) box(group, R, POST + 0.006, 0.086, 0.014, 0, yb, (z1 + z2) / 2 + e * ((z1 - z2 + POST) / 2 + 0.013), 0.006);
  for (const along of [0.24, seat.back - 0.13]) { const p = onBack(along, seat.thick + 0.01); beam(group, F, p, [0, p[1], z1 + 0.02], 0.05, 0.05); }
  // рама на полу
  const front = pz + 0.3, zc = pz + 0.19;
  box(group, F, POST, 0.05, front - z2, 0, 0.034, (front + z2) / 2);
  for (const [z, w] of [[front, 0.56], [z2, 0.66]] as const) { box(group, F, w, 0.055, 0.07, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  // сиденье лежит на балке: сзади она держится за башню, спереди — на стойке между рычагами
  const under = seat.thick + 0.042, from = onSeat(z1 - seat.z, under), top = onSeat(zc - seat.z, under)[1];
  beam(group, F, from, onSeat(zc - seat.z + 0.03, under), 0.06, 0.06);
  box(group, F, 0.055, top - 0.03, 0.055, 0, (top - 0.03) / 2 + 0.03, zc);
  beam(group, F, [0, 0.055, front - 0.03], [0, 0.17, zc + 0.02], 0.035, 0.035);

  // поперечина с двумя подшипниками; под ней диск с отверстиями: штырём выбирают, насколько широко расходятся ноги
  const yx = seat.top - 0.125, ya = yx - 0.095;
  box(group, F, px * 2 + 0.11, 0.05, 0.1, 0, yx, pz);
  // стопка грузов, сверху — перекладина, за которую её тянут два троса
  const pack = k.stack(group, { x: 0, z: zs, base: 0.13, width: wide, depth: 0.12, count: 13, picked: 6, height: yb - 0.04, turn: true }), yoke = pack.top.y;
  box(pack.up, S, 0.035, 0.02, 0.13, 0, yoke - 0.004, 0, 0.006); // плитки повёрнуты, поэтому «поперёк» здесь — вдоль z

  const [oPad, yPad, lPad] = g.pad.at, [thick, high, long] = g.pad.size, turn = g.pad.turn * DEG, [yf, heel, toe] = g.foot;
  const sides = SIDES.map((s) => {
    bar(group, F, [s * px, yx - 0.022, pz], [s * px, yx - 0.052, pz], 0.036, 32);
    bar(group, S, [s * px, yx - 0.06, pz], [s * px, yx - 0.052, pz], 0.072, 48);
    for (let i = 0; i < 8; i++) { const t = (-10 + i * 18) * DEG, x = s * (px + Math.sin(t) * 0.058), z = pz + Math.cos(t) * 0.058; bar(group, R, [x, yx - 0.0606, z], [x, yx - 0.0514, z], 0.006, 12); }
    // рычаг: вперёд под бедром, потом вниз за голенью — под площадку для стопы
    const o = new THREE.Group(), yc = ya - (s < 0 ? 0.052 : 0.084), w = s * out;
    o.position.set(s * px, 0, pz);
    o.userData.moving = true;
    group.add(o);
    bar(group, S, [s * px, yc - 0.022, pz], [s * px, yx + 0.03, pz], 0.013);
    bar(o, F, [0, ya - 0.028, 0], [0, ya + 0.028, 0], 0.034, 32);
    tube(o, F, [[0, ya, 0.01], [0, ya, 0.3], [s * 0.01, yf - 0.044, heel + 0.005], [s * 0.01, yf - 0.044, toe - 0.09]], 0.0205, 0.075, 22);
    knob(o, [0, ya + 0.028, 0.058], [0, ya - 0.045, 0.058], 0.017);
    // площадка: рифлёная резина на пластине, сзади бортик под пятку
    const lf = (heel + toe) / 2, len = toe - heel;
    box(o, F, 0.112, 0.012, len, s * 0.01, yf - 0.018, lf, 0.005);
    box(o, R, 0.106, 0.012, len - 0.008, s * 0.01, yf - 0.0065, lf, 0.004);
    box(o, F, 0.112, 0.045, 0.01, s * 0.01, yf + 0.002, heel - 0.004, 0.004);
    // подушка у колена: сзади пластина с языком вниз, под подушкой в гнездо языка входит стойка, которая поднимается от рычага
    const p = new THREE.Group(), u = thick - 0.0145, v = -0.01, low = -high / 2, stem = w * (oPad + u * Math.cos(turn) - v * Math.sin(turn)), ls = lPad + u * Math.sin(turn) + v * Math.cos(turn);
    p.position.set(w * oPad, yPad, lPad);
    p.rotation.y = -w * turn;
    o.add(p);
    box(p, L, thick, high, long, w * thick / 2, 0, 0, 0.02);
    box(p, F, 0.006, high * 0.56, long * 0.6, w * (thick + 0.0005), 0, 0, 0.002);
    box(p, F, 0.006, 0.09, 0.05, w * (thick + 0.0005), low - 0.005, v, 0.002);
    box(p, F, 0.03, 0.044, 0.04, w * u, low - 0.026, v, 0.006);
    tube(o, F, [[0, ya, 0.28], [stem, ya, 0.28], [stem, yPad + low - 0.024, ls]], 0.0125, 0.045, 20);
    // кулачок с канавкой: трос сходит с края, который при усилии уходит вперёд
    const c = k.pulley(o, [0, yc, 0], 'y', CAM, undefined, false);
    for (const e of SIDES) k.add(c, new THREE.CylinderGeometry(CAM * 0.76, CAM * 0.76, 0.004, 48), F, 0, e * 0.0075, 0);
    k.add(c, new THREE.CylinderGeometry(0.03, 0.03, 0.036, 28), S);
    for (let i = 0; i < 5; i++) { const t = i * Math.PI * 0.4; k.add(c, new THREE.CylinderGeometry(0.017, 0.017, 0.0215, 24), R, Math.cos(t) * CAM * 0.52, 0, Math.sin(t) * CAM * 0.52); }
    k.add(c, new THREE.TorusGeometry(CAM, 0.005, 10, 72).rotateX(Math.PI / 2), mat('cord'));

    // трос: назад к ролику у башни, вверх вдоль стойки, через два ролика по бокам верхней балки к грузу
    const x = -w * 0.0535, axis = V(s * px, yc, pz), zb = z1 + POST / 2 + 0.014, d = Math.hypot(x - axis.x, zb + WHEEL - pz), to = Math.atan2(x - axis.x, zb + WHEEL - pz), t = to + Math.acos(CAM / d) * w;
    const lead = V(axis.x + CAM * Math.sin(t), yc, pz + CAM * Math.cos(t)), dir = lead.clone().sub(V(x, yc, zb + WHEEL)).normalize(), at = V(x, yc + WHEEL, zb + dir.z * WHEEL);
    const turned = k.pulley(group, at.toArray() as unknown as P3, 'x', WHEEL);
    turned.rotation.set(0, Math.atan2(dir.x, dir.z), Math.PI / 2, 'YXZ');
    beam(group, F, [x * 0.6, at.y, z1 + 0.03], [x * 0.6, at.y, at.z + 0.012], 0.008, 0.04, 0.002);
    k.still(group, lead.toArray() as unknown as P3, [x, yc, at.z]);
    const up = at.clone().addScaledVector(dir, -WHEEL);
    k.still(group, [up.x, at.y, zb], [x, yb, zb]);
    for (const z of [zb - WHEEL, zs + WHEEL]) k.pulley(group, [x, yb, z], 'x', WHEEL);
    k.still(group, [x, yb + WHEEL, zb - WHEEL], [x, yb + WHEEL, zs + WHEEL]);

    // рукоять у сиденья: труба из гнезда на балке — в сторону и вверх
    const [hx, hy, hz, tip] = g.hand, on = (e: number): P3 => [s * hx, hy + e * Math.sin(tip * DEG), hz + e * Math.cos(tip * DEG)], zr = on(-0.1)[2], yr = onSeat(zr - seat.z, under)[1];
    box(group, F, 0.01, 0.054, 0.066, s * 0.033, yr, zr, 0.003);
    bar(group, F, [s * 0.034, yr, zr], [s * 0.066, yr, zr], 0.0185, 24);
    tube(group, S, [[s * 0.03, yr, zr], [s * hx, yr, zr], on(-0.1), on(0.072)], 0.0135, 0.05, 20);
    handle(group, on(-0.05), on(0.066), g.r);
    return { o, rope: k.cable(group), x };
  });
  const pose = (lever: number) => {
    const h = 0.012 + CAM * Math.max(0, (lever - g.from) * out);
    pack.lift(h);
    sides.forEach(({ o, rope, x }, i) => { o.rotation.y = SIDES[i] * lever; rope.set(V(x, yb, zs), V(x, yoke + h, zs)); });
  };
  pose(g.from); // тросы сразу на своих местах: по ним тоже считается, что должно поместиться в кадр
  k.poses.push(({ lever = g.from }) => pose(lever));
  k.reach.push(({ lever = g.from }) => SIDES.flatMap((s) => [[-0.055, toe], [0.065, toe], [out * (oPad + thick), lPad + long / 2]].map(([o, l]) => V(s * (px + Math.sin(lever) * l + Math.cos(lever) * o), yf, pz + Math.cos(lever) * l - Math.sin(lever) * o))));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type ThighsGear = Hips;
export const THIGHS = { hips };
