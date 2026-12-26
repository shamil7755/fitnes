import * as THREE from 'three';
import { creased, SIDES, type Kit, type P3 } from './kit';
import { loaded, PLATES } from './free';
import type { Seat } from './machines';
import { tower } from './pull';

// Снаряды: тренажёры для ног, часть вторая.

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180, POST = 0.07, WHEEL = 0.045;

/** Площадка для стоп: стальной лист с резиновыми полосами. c — середина, tilt — куда смотрят носки, ° к полу (0 — вперёд, 90 — вверх). В её осях y — к носкам, z — вглубь. */
function platform(k: Kit, to: THREE.Object3D, c: P3, tilt: number, w: number, h: number) {
  const { box, mat } = k, o = new THREE.Group(), n = Math.floor((h - 0.03) / 0.042);
  o.position.set(c[0], c[1], c[2]);
  o.rotation.x = (90 - tilt) * DEG;
  to.add(o);
  box(o, mat('frame'), w, h, 0.012, 0, 0, 0.009, 0.005);
  for (let i = 0; i < n; i++) box(o, mat('rubber'), w - 0.05, 0.024, 0.006, 0, (i - (n - 1) / 2) * 0.042, 0.003, 0.0025);
  return o;
}

/** Башня с грузом позади человека: передняя стойка — в z, трос спускается перед ней и у пола уходит вперёд на высоте line. Возвращает подъём груза и место троса. */
function towerBehind(k: Kit, z: number, yt: number, line: number, picked: number) {
  const { box, mat } = k, o = new THREE.Group(), F = mat('frame'), rf = 0.04;
  o.rotation.y = Math.PI;
  o.position.z = z;
  k.group.add(o);
  // внутри группы вперёд от человека — это назад: башня стоит за z = 0, трос сходит к человеку
  const own = { ...k, group: o }, drop = -0.115, t = tower(own, { z1: 0, yt, nose: drop - WHEEL - 0.05, count: 15, picked });
  k.pulley(o, [0, t.yw, drop + WHEEL], 'x', WHEEL);
  for (const s of SIDES) box(o, F, 0.005, WHEEL + 0.05, 0.036, s * 0.0165, t.yw - WHEEL / 2 - 0.008, drop + WHEEL, 0.002);
  k.still(o, [0, t.yw + WHEEL, t.zs - WHEEL], [0, t.yw + WHEEL, drop + WHEEL]);
  k.still(o, [0, t.yw, drop], [0, line + rf, drop]);
  k.pulley(o, [0, line + rf, drop - rf], 'x', rf);
  for (const s of SIDES) box(o, F, 0.006, line + rf - 0.02, 0.05, s * 0.0165, (line + rf + 0.05) / 2, drop - rf, 0.002);
  return { lift: t.lift, from: z - drop + rf, rear: z - t.z2 };
}

/**
 * Жим носками сидя: площадка ходит вперёд по двум ровным направляющим, трос от неё идёт под сиденьем к грузу за спинкой.
 * step — площадка: [высота нижнего края, наклон, °, длина]; z её нижнего края — в tracks.ride, low и far — самое близкое и самое далёкое место. hand — рукояти [от середины, высота, z, на сколько ° приподнят передний конец], r — их радиус.
 */
export interface CalfPress { kind: 'calfpress'; seat: Seat; step: [number, number, number]; low: number; far: number; hand: [number, number, number, number]; r: number }

export function calfpress(k: Kit, g: CalfPress) {
  const { group, box, beam, bar, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), { seat } = g, a = seat.tilt * DEG, b = seat.rise * DEG;
  const onBack = (along: number, deep: number, x = 0): P3 => [x, seat.top + along * Math.sin(a) - deep * Math.cos(a), seat.z - along * Math.cos(a) - deep * Math.sin(a)];
  const onSeat = (along: number, deep: number, x = 0): P3 => [x, seat.top + along * Math.sin(b) - deep * Math.cos(b), seat.z + along * Math.cos(b) + deep * Math.sin(b)];
  beam(group, mat('pad'), onBack(0.06, seat.thick / 2), onBack(seat.back, seat.thick / 2), seat.width, seat.thick, 0.026);
  beam(group, F, onBack(0.1, seat.thick + 0.006), onBack(seat.back - 0.035, seat.thick + 0.006), seat.width * 0.7, 0.012, 0.004);
  beam(group, mat('pad'), onSeat(-0.04, seat.thick / 2), onSeat(seat.seat, seat.thick / 2), seat.width + 0.06, seat.thick, 0.026);
  beam(group, F, onSeat(-0.02, seat.thick + 0.006), onSeat(seat.seat - 0.03, seat.thick + 0.006), seat.width * 0.8, 0.012, 0.004);

  const line = 0.2, wide = 0.2, rail = 0.115, yr = 0.2, z1 = onBack(seat.back, seat.thick + 0.08)[2] - 0.17, t = towerBehind(k, z1, 1.5, line, 8);
  // сиденье стоит на двух парах стоек, между ними проходит трос
  const deep = seat.thick + 0.036, zf = onSeat(seat.seat - 0.07, 0)[2], zb = seat.z - 0.03, front = g.far + 0.3, low = 0.036;
  for (const s of SIDES) {
    box(group, F, 0.055, 0.05, front - z1, s * wide, low, (front + z1) / 2);
    beam(group, F, onSeat(-0.03, deep, s * 0.1), onSeat(seat.seat - 0.03, deep, s * 0.1), 0.045, 0.045);
    for (const [z, at] of [[zf, onSeat(seat.seat - 0.07, deep)[1]], [zb, onSeat(-0.03, deep)[1]]] as const) beam(group, F, [s * wide, low, z], [s * 0.1, at, z], 0.045, 0.05);
    // спинка: два бруса от рамы сиденья
    beam(group, F, onBack(-0.05, seat.thick + 0.034, s * 0.07), onBack(seat.back - 0.06, seat.thick + 0.034, s * 0.07), 0.036, 0.045);
    feet(group, [[s * wide, 0, front - 0.03]], 0.068, 0.06);
  }
  bar(group, F, onBack(0.02, seat.thick + 0.034, -0.12), onBack(0.02, seat.thick + 0.034, 0.12), 0.02, 24);
  bar(group, F, onBack(seat.back - 0.12, seat.thick + 0.034, -0.09), onBack(seat.back - 0.12, seat.thick + 0.034, 0.09), 0.018, 24);
  const hold = onBack(seat.back - 0.12, seat.thick + 0.034);
  beam(group, F, [0, hold[1], hold[2]], [0, hold[1], z1 + 0.02], 0.04, 0.04);
  for (const z of [z1, zb]) box(group, F, wide * 2, 0.045, 0.05, 0, low, z);

  // направляющие площадки в двух поперечинах
  const r0 = g.low - 0.17, r1 = front - 0.06;
  for (const z of [r0, r1]) {
    box(group, F, wide * 2 + 0.05, 0.05, 0.05, 0, yr, z);
    for (const s of SIDES) box(group, F, 0.05, yr, 0.05, s * wide, yr / 2 + 0.02, z);
  }
  for (const s of SIDES) { bar(group, S, [s * rail, yr, r0], [s * rail, yr, r1], 0.0155, 24); bar(group, R, [s * rail, yr, r0 + 0.025], [s * rail, yr, r0 + 0.06], 0.026, 24); }

  // каретка: втулки, стойка между стоп, площадка
  const o = new THREE.Group(), [ye, tip, high] = g.step, c = Math.cos(tip * DEG), n = Math.sin(tip * DEG), W = 0.46;
  o.userData.moving = true;
  group.add(o);
  const zc = 0.075, pl = platform(k, o, [0, ye + high / 2 * n, high / 2 * c], tip, W, high);
  bar(pl, R, [-W / 2 - 0.002, -high / 2, 0.0145], [W / 2 + 0.002, -high / 2, 0.0145], 0.012, 24); // скруглённый край под подушечками стоп
  for (const y of [0.05, -0.05]) box(pl, F, W - 0.08, 0.04, 0.03, 0, y, 0.03);
  for (const s of SIDES) { bar(o, F, [s * rail, yr, zc - 0.06], [s * rail, yr, zc + 0.06], 0.03, 28); for (const e of SIDES) bar(o, R, [s * rail, yr, zc + e * 0.06], [s * rail, yr, zc + e * 0.066], 0.027, 28); }
  box(o, F, rail * 2 + 0.03, 0.03, 0.1, 0, yr + 0.034, zc, 0.006);
  beam(o, F, [0, yr + 0.04, zc], [0, ye + high * 0.75, zc - 0.01], 0.055, 0.05);
  beam(o, F, [0, yr + 0.05, zc + 0.0], [0, ye + high * 0.4, zc - 0.02], 0.045, 0.05);
  box(o, F, 0.03, 0.06, 0.05, 0, yr + 0.01, zc - 0.03, 0.005);
  knob(o, [rail + 0.028, yr, zc], [rail + 0.06, yr, zc], 0.018);

  // рукояти: труба из-под сиденья
  const [xh, yh, zh, up] = g.hand, dy = Math.sin(up * DEG), dz = Math.cos(up * DEG), on = (s: number, d: number): P3 => [s * xh, yh + d * dy, zh + d * dz], yb = onSeat(0.13, deep)[1], from = on(1, -0.1);
  tube(group, F, [on(-1, 0.07), on(-1, -0.1), [-xh, yb, from[2] - 0.012], [xh, yb, from[2] - 0.012], on(1, -0.1), on(1, 0.07)], g.r * 0.86, 0.045, 20);
  for (const s of SIDES) { handle(group, on(s, -0.062), on(s, 0.066), g.r); bar(group, R, on(s, 0.066), on(s, 0.078), g.r * 1.2, 24); }

  const rope = k.cable(group), put = (z: number) => { o.position.z = z; rope.set(V(0, line, t.from), V(0, line, z + zc - 0.05)); t.lift(0.014 + Math.max(0, z - g.low)); };
  put(g.low);
  k.poses.push(({ at }) => put(at.ride?.[0] ?? g.low));
  k.reach.push(({ at }) => { const z = at.ride?.[0] ?? g.low; return SIDES.flatMap((s) => [V(s * W / 2, ye, z), V(s * W / 2, ye + high, z + 0.06)]); });
}

/**
 * Скамья для подъёма корпуса с опорой под коленями (GHR): pad — круглая подушка: ось [высота, z] и радиус; rollers — оси валиков над голенями и под ними [высота, z], r — их радиус;
 * plate — площадка для стоп: [высота середины, z лицевой стороны]. Человек головой к +z.
 */
export interface Ghr { kind: 'ghr'; pad: [number, number, number]; rollers: [number, number][]; r: number; plate: [number, number] }

export function ghr(k: Kit, g: Ghr) {
  const { group, box, beam, bar, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), [yp, zp, rp] = g.pad, [yf, zf] = g.plate;
  // две половины подушки: сверху и сзади круглые, снизу-спереди плоские, на стальном листе
  const b = 0.016, wide = 0.2, gap = 0.05, turn = 35 * DEG, shape = new THREE.Shape();
  shape.absarc(0, 0, rp - b, 0, Math.PI, false);
  shape.closePath();
  for (const s of SIDES) {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: wide - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 40 });
    geo.translate(0, 0, -(wide - 2 * b) / 2);
    geo.rotateY(Math.PI / 2); // ось — вдоль x
    const o = new THREE.Group();
    o.position.set(s * (gap + wide) / 2, yp, zp);
    o.rotation.x = -turn;
    group.add(o);
    k.add(o, creased(geo), mat('pad'));
    box(o, F, wide * 0.8, 0.014, rp * 1.7, 0, -b - 0.007, 0, 0.004);
  }
  // точка у плоской стороны подушки: d — вглубь от неё, l — вдоль неё к голове
  const under = (d: number, l = 0): P3 => [0, yp - d * Math.cos(turn) + l * Math.sin(turn), zp + d * Math.sin(turn) + l * Math.cos(turn)];
  const at = under(0.055);
  box(group, F, 0.36, 0.05, 0.07, 0, at[1], at[2]);
  const front = zp + 0.42, back = zf - 0.12, floor = 0.036;
  box(group, F, POST, at[1], POST, 0, at[1] / 2 + 0.01, at[2]);
  beam(group, F, [0, 0.05, front - 0.05], [0, at[1] - 0.16, at[2] + 0.02], 0.055, 0.055);
  box(group, F, POST, 0.05, front - back, 0, floor, (front + back) / 2);
  for (const z of [front, back]) { box(group, F, 0.74, 0.055, 0.07, 0, 0.034, z); feet(group, [[-0.365, 0, z], [0.365, 0, z]], 0.05, 0.082); }
  // ручки перед подушкой: за них держатся, когда встают в тренажёр
  const yh = at[1] - 0.06;
  for (const s of SIDES) {
    tube(group, F, [[s * 0.02, yh, at[2] + 0.02], [s * 0.27, yh, at[2] + 0.02], [s * 0.27, yh + 0.03, at[2] + 0.24]], 0.0155, 0.06, 20);
    handle(group, [s * 0.27, yh + 0.014, at[2] + 0.12], [s * 0.27, yh + 0.031, at[2] + 0.245], 0.0185);
  }

  // задняя стойка проходит между голеней: на ней валики и площадка для стоп
  const [[y1, z1], [y2, z2]] = g.rollers, zs = (z1 + z2) / 2, joint = y2 - 0.2;
  box(group, F, POST, joint, POST, 0, joint / 2 + 0.01, zs);
  box(group, S, 0.042, y1 - joint + 0.1, 0.046, 0, (y1 + joint - 0.06) / 2, zs, 0.006);
  box(group, R, 0.076, 0.018, 0.076, 0, joint + 0.012, zs, 0.006);
  knob(group, [0.036, joint - 0.05, zs], [0.075, joint - 0.05, zs], 0.022);
  beam(group, F, [0, 0.05, zs + 0.24], [0, 0.32, zs + 0.03], 0.045, 0.045);
  for (const [y, z] of g.rollers) {
    bar(group, S, [-0.235, y, z], [0.235, y, z], 0.0125, 22);
    for (const s of SIDES) {
      bar(group, mat('pad'), [s * 0.034, y, z], [s * 0.215, y, z], g.r, 40);
      for (const x of [0.0325, 0.2165]) bar(group, R, [s * (x - 0.003), y, z], [s * (x + 0.003), y, z], g.r + 0.002, 40);
    }
  }
  const pl = platform(k, group, [0, yf, zf], 90, 0.42, 0.3);
  pl.rotation.y = Math.PI; // лицом к человеку
  box(group, F, 0.05, 0.05, zs - zf + 0.04, 0, y2 - 0.12, (zs + zf - 0.04) / 2);
  box(group, F, 0.05, 0.2, 0.03, 0, yf - 0.03, zf - 0.03);
}

/**
 * Сгибание одной ноги стоя: перед человеком башня, на ней подушки для бёдер и груди; рычаг с валиком проходит между коленей и уносит правую голень назад.
 * axle — ось рычага на линии колена [высота, z], arm — от неё до валика, roller — его радиус, from — угол рычага, при котором груз стоит на упоре (0 — отвесно вниз, назад — минус). step — высота ступеньки под левой стопой.
 * thigh — подушка перед бёдрами: [высота, z] середины лицевой стороны и наклон верхом вперёд, °; chest — так же под грудью. hand — рукояти [от середины, высота, z, на сколько ° приподнят передний конец], r — их радиус.
 */
export interface StandCurl { kind: 'standcurl'; axle: [number, number]; arm: number; roller: number; from: number; step: number; thigh: [number, number, number]; chest: [number, number, number]; hand: [number, number, number, number]; r: number }

export function standcurl(k: Kit, g: StandCurl) {
  const { group, box, beam, bar, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), [y, z] = g.axle;
  const z1 = 0.92, yt = 1.56, drop = z1 - 0.115, cam = 0.075, rf = 0.04, t = tower(k, { z1, yt, nose: drop - 0.05, count: 15, picked: 4 });
  // трос: от груза через два ролика вниз перед стойкой, у колена поворачивает к кулачку
  k.pulley(group, [0, t.yw, drop + WHEEL], 'x', WHEEL);
  for (const s of SIDES) box(group, F, 0.005, WHEEL + 0.05, 0.036, s * 0.0165, t.yw - WHEEL / 2 - 0.008, drop + WHEEL, 0.002);
  k.still(group, [0, t.yw + WHEEL, t.zs - WHEEL], [0, t.yw + WHEEL, drop + WHEEL]);
  const line = y - cam;
  k.still(group, [0, t.yw, drop], [0, line + rf, drop]);
  k.pulley(group, [0, line + rf, drop - rf], 'x', rf);
  for (const s of SIDES) box(group, F, 0.006, 0.05, z1 - drop + rf + 0.01, s * 0.0165, line + rf, (z1 + drop - rf - 0.01) / 2, 0.002);
  k.still(group, [0, line, drop - rf], [0, line, z]);

  // рама на полу
  const back = z - 0.3, floor = 0.036;
  box(group, F, POST, 0.05, z1 - back, 0, floor, (z1 + back) / 2);
  for (const zc of [back, z1]) { box(group, F, 0.64, 0.055, 0.07, 0, 0.034, zc); feet(group, [[-0.315, 0, zc], [0.315, 0, zc]], 0.05, 0.082); }
  beam(group, F, [0, 0.05, z1 - 0.3], [0, 0.34, z1 - 0.02], 0.05, 0.05);
  // ступенька под опорной ногой
  const xs = 0.19, ds = 0.36, zs = z + 0.0;
  box(group, F, 0.26, 0.012, ds, xs, g.step - 0.012, zs, 0.004);
  for (let i = 0; i < 8; i++) box(group, R, 0.23, 0.006, 0.024, xs, g.step - 0.003, zs + (i - 3.5) * 0.042, 0.0025);
  for (const e of SIDES) box(group, F, 0.24, g.step - 0.024, 0.04, xs, (g.step - 0.018) / 2, zs + e * 0.14, 0.005);

  // подушка на кронштейне от стойки: [высота, z] лицевой стороны и наклон верхом вперёд
  const rest = ([yp, zp, tip]: [number, number, number], wide: number, long: number, thick: number) => {
    const a = tip * DEG, at = (l: number, deep: number): P3 => [0, yp + l * Math.cos(a) - deep * Math.sin(a), zp + l * Math.sin(a) + deep * Math.cos(a)];
    beam(group, mat('pad'), at(-long / 2, thick / 2), at(long / 2, thick / 2), wide, thick, 0.028);
    beam(group, F, at(-long / 2 + 0.03, thick + 0.006), at(long / 2 - 0.03, thick + 0.006), wide * 0.75, 0.012, 0.004);
    return at;
  };
  const lap = rest(g.thigh, 0.4, 0.17, 0.065), a0 = lap(0, 0.075);
  beam(group, F, a0, [0, a0[1], z1 - 0.02], 0.055, 0.055);
  const chest = rest(g.chest, 0.27, 0.3, 0.07), c0 = chest(0, 0.08), c1 = chest(-0.09, 0.1), c2 = chest(0.11, 0.1);
  beam(group, F, c1, c2, 0.05, 0.05);
  beam(group, F, c0, [0, c0[1] - 0.04, z1 - 0.02], 0.055, 0.055);
  beam(group, F, chest(-0.07, 0.1), [0, c0[1] - 0.26, z1 - 0.02], 0.04, 0.04);

  // рукояти на поперечине от стойки
  const [xh, yh, zh, up] = g.hand, dy = Math.sin(up * DEG), dz = Math.cos(up * DEG), on = (s: number, d: number): P3 => [s * xh, yh + d * dy, zh + d * dz], tail = on(1, 0.11);
  tube(group, F, [on(-1, -0.07), on(-1, 0.09), [-xh, tail[1], z1 - 0.055], [xh, tail[1], z1 - 0.055], on(1, 0.09), on(1, -0.07)], g.r * 0.9, 0.045, 20);
  for (const s of SIDES) { handle(group, on(s, -0.066), on(s, 0.062), g.r); bar(group, R, on(s, -0.078), on(s, -0.066), g.r * 1.2, 24); }

  // ось рычага держит щека на брусе от стойки
  const xb = 0.043;
  beam(group, F, [xb, y + 0.005, z - 0.03], [xb, y + 0.005, z1 - 0.02], 0.012, 0.05, 0.004);
  box(group, F, xb + 0.007, 0.05, 0.05, xb / 2, y + 0.005, z1 - 0.055, 0.005);
  bar(group, S, [-0.014, y, z], [xb + 0.009, y, z], 0.0125, 24);
  bar(group, F, [xb - 0.007, y, z], [xb + 0.007, y, z], 0.034, 32);

  // ---------- рычаг: кулачок, труба и валик на консоли ----------
  const o = new THREE.Group(), xl = 0.026, x0 = -0.028, x1 = -0.188;
  o.position.set(0, y, z);
  o.userData.moving = true;
  group.add(o);
  k.pulley(o, [0, 0, 0], 'x', cam, undefined, false);
  bar(o, S, [-0.013, 0, 0], [0.013, 0, 0], cam * 0.6, 36);
  beam(o, F, [xl, 0.03, 0], [xl, -g.arm * 0.6, 0], 0.02, 0.044, 0.005);
  beam(o, S, [xl, -g.arm * 0.5, 0], [xl, -g.arm - 0.024, 0], 0.013, 0.032, 0.004);
  knob(o, [xl, -g.arm * 0.55, 0.02], [xl, -g.arm * 0.55, 0.05], 0.018);
  bar(o, S, [xl + 0.012, -g.arm, 0], [x1 - 0.012, -g.arm, 0], 0.0095, 20);
  bar(o, mat('pad'), [x0, -g.arm, 0], [x1, -g.arm, 0], g.roller, 44);
  for (const x of [x0 + 0.003, x1 - 0.003]) bar(o, R, [x - 0.003, -g.arm, 0], [x + 0.003, -g.arm, 0], g.roller * 1.05, 44);
  k.poses.push(({ lever: a = g.from }) => { o.rotation.x = -a; t.lift(0.012 + cam * Math.abs(a - g.from)); });
  k.reach.push(({ lever: a = g.from }) => SIDES.map((e) => V(x1, y - Math.cos(a) * g.arm + e * g.roller, z + Math.sin(a) * g.arm - g.roller)));
}

/**
 * Маятниковый присед: спинка с валиками для плеч закреплена на двух длинных рычагах, их ось [высота, z] — axle — позади человека. Угол рычагов lever — насколько спинка отклонена назад от отвеса, from — внизу.
 * hub — начало отсчёта каретки от оси: [вдоль спинки вверх, вперёд]; pad, width, head, roll, grip, r — как у гакк-машины (HackSquat). foot — середина платформы [высота, z], tilt — насколько носки выше пяток, °, high — её длина, end — передний край рамы (z).
 */
export interface Pendulum { kind: 'pendulum'; axle: [number, number]; hub: [number, number]; from: number; pad: [number, number, number]; width: number; head: [number, number, number]; roll: [number, number, number, number, number, number]; grip: [number, number, number]; r: number; foot: [number, number]; tilt: number; high: number; end: number; plates: number[] }

export function pendulum(k: Kit, g: Pendulum) {
  const { group, box, beam, bar, tube, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), P = mat('pad'), [ya, za] = g.axle, X = 0.4, XA = 0.285, floor = 0.036;
  Object.assign(k.veil, { from: 0.94, to: 0.99, min: 0.25 });
  // ---------- маятник: в его осях y — вдоль спинки вверх, z — вперёд ----------
  const o = new THREE.Group(), [h0, h1] = g.hub, at = (r: number, p: number, x = 0): P3 => [x, h0 + r, h1 + p];
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  const [p0, p1, face] = g.pad, [rx, rr, r0, r1, wide, half] = g.roll, th = 0.07, mid = face - th - 0.04, W = 0.62;
  beam(o, P, at(p0, face - th / 2), at(p1, face - th / 2), g.width, th, 0.026);
  beam(o, F, at(p0 + 0.03, face - th - 0.006), at(p1 - 0.03, face - th - 0.006), g.width * 0.75, 0.012, 0.004);
  const [n0, n1, up] = g.head;
  beam(o, P, at(n0, face - 0.02 + up / 2), at(n1, face - 0.02 + up / 2), g.width - 0.06, up + 0.04, 0.02);
  const low = p0 + 0.1;
  for (const r of [low, rr]) box(o, F, XA * 2, 0.05, 0.05, 0, h0 + r, h1 + mid);
  bar(o, S, [-X - 0.045, 0, 0], [X + 0.045, 0, 0], 0.02, 28);
  for (const s of SIDES) {
    // рычаг: две трубы треугольником от оси к спинке
    beam(o, F, at(low - 0.03, mid, s * XA), at(rr + 0.03, mid, s * XA), 0.05, 0.06);
    beam(o, F, [s * XA, 0, 0], at(low, mid, s * XA), 0.05, 0.07);
    beam(o, F, [s * XA, 0, 0], at(rr - 0.02, mid, s * XA), 0.045, 0.055);
    bar(o, F, [s * (XA - 0.035), 0, 0], [s * (XA + 0.035), 0, 0], 0.055, 36);
  }
  // валики для плеч, концы труб — рукояти
  const [out, long, droop] = g.grip, a = droop * DEG, bend = r1 + out, end = (d: number, x: number): P3 => at(rr - d * Math.sin(a), bend + d * Math.cos(a), x);
  for (const s of SIDES) {
    tube(o, S, [at(rr, mid, s * rx), at(rr, bend, s * rx), end(long + 0.075, s * rx)], g.r * 0.9, 0.03, 20);
    beam(o, P, at(rr, r0, s * rx), at(rr, r1, s * rx), wide, half * 2, 0.034);
    handle(o, end(long - 0.062, s * rx), end(long + 0.066, s * rx), g.r);
  }
  // блины — на втулках посередине рычагов
  const w = new THREE.Group(), zw = (h1 + mid) * 0.5, yw = (h0 + (low + rr) / 2) * 0.5;
  w.position.set(0, yw, zw);
  o.add(w);
  loaded(k, w, g.plates, XA + 0.05, 0.16);
  bar(w, F, [-XA, 0, 0], [XA, 0, 0], 0.024, 28);
  for (const s of SIDES) { bar(w, S, [s * XA, 0, 0], [s * (XA + 0.055), 0, 0], 0.025, 28); beam(o, F, [s * XA, h0 * 0.5 + low * 0.5 + 0.02, zw], [s * XA, (h0 + rr) * 0.5 - 0.02, zw], 0.05, 0.07); }

  // ---------- рама ----------
  const back = za - 0.3, turned = (y: number, z: number): [number, number] => { const c = Math.cos(g.from), n = Math.sin(g.from); return [ya + y * c + z * n, za - y * n + z * c]; };
  for (const s of SIDES) {
    box(group, F, POST, 0.055, g.end - back, s * X, floor, (g.end + back) / 2);
    feet(group, [[s * X, 0, back + 0.01], [s * X, 0, g.end - 0.01]], 0.084, 0.06);
    // стойка с подшипником и два подкоса
    box(group, F, POST, ya, POST, s * X, ya / 2 + 0.02, za);
    bar(group, F, [s * (X - 0.04), ya, za], [s * (X + 0.04), ya, za], 0.056, 36);
    beam(group, F, [s * X, 0.05, za + 0.42], [s * X, ya - 0.12, za + 0.02], 0.05, 0.05);
    beam(group, F, [s * X, 0.05, back + 0.04], [s * X, ya - 0.12, za - 0.02], 0.05, 0.05);
    // упор: ниже него рычаг не опустится
    const stop = turned((h0 + low) * 0.78, (h1 + mid) * 0.78), top = stop[0] - 0.075;
    box(group, F, 0.06, top - 0.03, 0.06, s * XA, (top - 0.03) / 2, stop[1]);
    bar(group, R, [s * XA, top - 0.035, stop[1]], [s * XA, top + 0.012, stop[1]], 0.028, 28);
    knob(group, [s * (XA + 0.03), top - 0.08, stop[1]], [s * (XA + 0.06), top - 0.08, stop[1]], 0.018);
    if (s > 0) box(group, F, X * 2, 0.05, 0.06, 0, floor, stop[1]);
  }
  for (const z of [back + 0.06, za]) box(group, F, X * 2, 0.05, 0.06, 0, floor, z);

  // платформа для стоп на косых опорах
  const [fy, fz] = g.foot, t = g.tilt * DEG, pl = platform(k, group, [0, fy, fz], g.tilt, W, g.high), under = (d: number, deep: number): [number, number] => [fy + d * Math.sin(t) - deep * Math.cos(t), fz + d * Math.cos(t) + deep * Math.sin(t)];
  const [ty, tz] = under(g.high / 2 - 0.05, 0.05), [, bz] = under(-g.high / 2 + 0.03, 0.05);
  for (const s of SIDES) { box(pl, F, 0.045, g.high - 0.04, 0.045, s * 0.26, 0, 0.036); beam(group, F, [s * 0.26, floor, tz], [s * 0.26, ty, tz], 0.045, 0.05); }
  for (const z of [tz, bz]) box(group, F, X * 2, 0.05, 0.055, 0, floor, z);

  const put = (v: number) => { o.rotation.x = -v; }, edge = PLATES[g.plates[0]][0];
  put(g.from);
  k.poses.push(({ lever = g.from }) => put(lever));
  k.reach.push(({ lever: v = g.from }) => {
    const c = Math.cos(v), n = Math.sin(v), world = ([x, y, z]: P3) => V(x, ya + y * c + z * n, za - y * n + z * c);
    return SIDES.flatMap((s) => [at(p1, face, s * g.width / 2), end(long + 0.075, s * rx), ...[0, 1, 2, 3].map((i): P3 => [s * (XA + 0.2), yw + edge * Math.sin(i * Math.PI / 2), zw + edge * Math.cos(i * Math.PI / 2)])].map(world));
  });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Legs2Gear = CalfPress | Ghr | StandCurl | Pendulum;
export const LEGS2 = { calfpress, ghr, standcurl, pendulum };
