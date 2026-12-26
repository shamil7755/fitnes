import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';
import { disc, footplate, panel, shell, stance } from './ellipse-parts';

/**
 * Эллипс с кривошипом сзади. crank — его ось и радиус [высота, z, r]; pivot — ось рычагов [высота, z], arm — от неё вниз до шарнира, rod — длина шатуна.
 * Педаль: seat — от шарнира назад до точки под голеностопом, lift — её верх над осью шатуна, plate — на сколько ° носок наклонён вниз от шатуна, foot — от середины.
 * grip — рукоять на рычаге, когда его низ отвесный: x — от середины, up и ahead — от оси, lean — наклон верха вперёд и внутрь, °, r — радиус.
 * Кривошип — tracks.turn [cos, sin] (0 — вверху, дальше вперёд; левый — напротив), рычаги — tracks.swing [правый, левый], радианы.
 */
export interface Elliptical {
  kind: 'elliptical'; crank: [number, number, number]; pivot: [number, number]; arm: number; rod: number; seat: number; lift: number; plate: number; foot: number;
  grip: { x: number; up: number; ahead: number; lean: [number, number]; r: number };
}

const DEG = Math.PI / 180;
/** Поперёк: половина кожуха, наружная сторона диска, середина шатуна, ступица рычага, низ рычага. */
const CASE = 0.062, DISC = 0.074, ROD = 0.12, HUB = 0.215, LOW = 0.165;
/** Маховик: [высота, z, радиус] и во сколько раз он быстрее кривошипа (число целое, поэтому круг замыкается). */
const WHEEL = [0.235, -0.5, 0.122] as const, RATIO = 3;

export function elliptical(k: Kit, g: Elliptical) {
  const { group, box, bar, beam, tube, handle, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const [yc, zc, r] = g.crank, [yp, zp] = g.pivot, zf = 0.68, zb = zc - 0.1;
  // рама на полу: балка вдоль, поперечные опоры, колёсики для перевозки
  box(group, F, 0.086, 0.052, zf - zb, 0, 0.052, (zf + zb) / 2, 0.012);
  stance(k, group, zf, 0.29);
  stance(k, group, zb, 0.29);
  for (const s of SIDES) { bar(group, R, [s * 0.18, 0.036, zf + 0.056], [s * 0.205, 0.036, zf + 0.056], 0.034, 28); bar(group, S, [s * 0.172, 0.036, zf + 0.056], [s * 0.213, 0.036, zf + 0.056], 0.009, 14); box(group, F, 0.006, 0.03, 0.06, s * 0.21, 0.045, zf + 0.04, 0.002); }

  // кожух привода; в его передней части — окно, в котором крутится маховик
  const [yw, zw, rw] = WHEEL;
  shell(k, group, R, [[zw + 0.17, 0.06], [zw + 0.19, 0.24], [zw + 0.1, 0.42], [zc + 0.14, 0.6], [zc - 0.05, 0.655], [zc - 0.25, 0.56], [zc - 0.31, 0.3], [zc - 0.27, 0.06]], { w: CASE * 2, corner: 0.12, bevel: 0.016, holes: [[zw, yw, rw + 0.012]] });
  bar(group, S, [-CASE + 0.012, yw, zw], [CASE - 0.012, yw, zw], 0.011, 18);
  for (const s of SIDES) beam(group, R, [s * (CASE - 0.02), yw, zw + 0.012], [s * (CASE - 0.02), yw + 0.02, zw - rw - 0.02], 0.012, 0.034, 0.004);
  const wheel = new THREE.Group(), axle = new THREE.Group();
  wheel.position.set(0, yw, zw);
  axle.position.set(0, yc, zc);
  for (const o of [wheel, axle]) { o.userData.moving = true; group.add(o); }
  disc(k, wheel, S, { r: rw, w: 0.03, n: 6, hole: 0.021, ring: 0.076 });
  k.rod(wheel, S, 0.026, 0.05, 0);
  // кривошипы: диск с окнами, накладка от оси к пальцу; левый — напротив правого
  k.rod(axle, S, 0.018, DISC * 2 + 0.03, 0);
  for (const s of SIDES) {
    const turn = s > 0 ? Math.PI : 0, y = Math.cos(turn), at = (x: number, l: number): P3 => [s * x, y * l, 0];
    disc(k, axle, F, { r: r + 0.034, w: 0.012, x: s * (DISC - 0.006), n: 5, hole: 0.056, ring: 0.158, turn: turn + Math.PI / 5 });
    beam(axle, F, at(DISC + 0.005, -0.045), at(DISC + 0.005, r + 0.026), 0.012, 0.05, 0.005);
    k.rod(axle, S, 0.03, 0.018, s * (DISC + 0.012), 0, 0, 30);
    k.rod(axle, S, 0.014, 0.05, s * (DISC + 0.03), y * r, 0);
  }

  // стойка: снизу широкая, наверху консоль; к ней на кронштейне приварена ось рычагов
  shell(k, group, F, [[zf - 0.15, 0.06], [zf + 0.03, 0.06], [zf - 0.01, 0.3], [zf - 0.09, 0.7], [zf - 0.11, 1.05], [zf - 0.06, 1.43], [zf - 0.12, 1.43], [zf - 0.19, 1.06], [zf - 0.17, 0.7], [zf - 0.12, 0.3]], { w: 0.078, corner: 0.09, bevel: 0.014 });
  beam(group, F, [0, yp, zf - 0.12], [0, yp, zp], 0.07, 0.062, 0.012);
  bar(group, F, [-0.12, yp, zp], [0.12, yp, zp], 0.034, 32);
  bar(group, S, [-HUB, yp, zp], [HUB, yp, zp], 0.017, 24);
  panel(k, group, [0, 1.49, zf - 0.095], { w: 0.28, h: 0.2, tilt: 42 });
  // неподвижный поручень под консолью
  const ends: P3[] = [[-0.15, 1.225, 0.36], [-0.15, 1.195, 0.5], [0, 1.18, 0.545], [0.15, 1.195, 0.5], [0.15, 1.225, 0.36]];
  tube(group, S, ends, 0.0135, 0.07, 20);
  for (const s of SIDES) handle(group, [s * 0.15, 1.2055, 0.451], [s * 0.15, 1.2255, 0.358], 0.0165);

  const { x, up, ahead, lean: [l, i] } = g.grip, arms = SIDES.map((s) => {
    // рычаг: ступица на оси, вниз — к шатуну, вверх — рукоять
    const o = new THREE.Group(), e = new THREE.Vector3(-s * Math.sin(i * DEG), Math.cos(l * DEG) * Math.cos(i * DEG), Math.sin(l * DEG) * Math.cos(i * DEG)), c = new THREE.Vector3(s * x, up, ahead);
    const on = (d: number): P3 => { const p = c.clone().addScaledVector(e, d); return [p.x, p.y, p.z]; };
    o.position.set(0, yp, zp);
    o.userData.moving = true;
    group.add(o);
    bar(o, F, [s * (HUB - 0.03), 0, 0], [s * (HUB + 0.03), 0, 0], 0.036, 32);
    bar(o, R, [s * (HUB + 0.03), 0, 0], [s * (HUB + 0.037), 0, 0], 0.029, 28);
    tube(o, F, [[s * LOW, -g.arm - 0.004, 0], [s * LOW, -g.arm + 0.1, 0], [s * HUB, -0.14, 0], [s * HUB, 0.05, 0.012], on(-0.19), on(-0.1)], 0.0185, 0.09, 22);
    tube(o, S, [on(-0.13), on(0.118)], g.grip.r * 0.86, 0.03, 20);
    handle(o, on(-0.115), on(0.115), g.grip.r);
    bar(o, R, on(0.112), on(0.124), g.grip.r * 1.12, 28);
    // шарнир внизу
    bar(o, F, [s * (LOW - 0.024), -g.arm, 0], [s * (LOW + 0.024), -g.arm, 0], 0.031, 32);
    bar(o, R, [s * (LOW + 0.024), -g.arm, 0], [s * (LOW + 0.031), -g.arm, 0], 0.025, 28);
    bar(o, S, [s * (ROD - 0.02), -g.arm, 0], [s * LOW, -g.arm, 0], 0.013, 18);
    return o;
  });
  const rods = SIDES.map((s) => {
    // шатун: от шарнира (начало) назад до пальца кривошипа, на нём педаль
    const o = new THREE.Group(), pedal = new THREE.Group();
    o.userData.moving = true;
    group.add(o);
    beam(o, F, [s * ROD, 0, 0.005], [s * ROD, 0, -g.rod], 0.036, 0.048, 0.01);
    for (const [z, q] of [[0, 0.03], [-g.rod, 0.034]] as const) bar(o, F, [s * (ROD - 0.02), 0, z], [s * (ROD + 0.02), 0, z], q, 32);
    bar(o, R, [s * (ROD + 0.02), 0, -g.rod], [s * (ROD + 0.027), 0, -g.rod], 0.027, 28);
    pedal.position.set(0, g.lift, -g.seat);
    pedal.rotation.x = g.plate * DEG;
    o.add(pedal);
    footplate(k, pedal, { x: s * (g.foot + 0.002), half: 0.071, back: 0.085, front: 0.222, wall: 0.024 });
    for (const z of [-0.03, 0.15]) box(o, F, 0.07, 0.016, 0.05, s * ROD, 0.0245, z - g.seat, 0.004);
    return o;
  });

  const place = (at: Record<string, number[]>) => {
    const f = Math.atan2(at.turn[1], at.turn[0]);
    axle.rotation.x = f;
    wheel.rotation.x = f * RATIO;
    SIDES.forEach((s, n) => {
      const a = at.swing[n], q = s > 0 ? f + Math.PI : f, y = yp - g.arm * Math.cos(a), z = zp + g.arm * Math.sin(a);
      arms[n].rotation.x = -a;
      rods[n].position.set(0, y, z);
      rods[n].rotation.x = -Math.atan2(y - yc - r * Math.cos(q), z - zc - r * Math.sin(q));
    });
  };
  k.poses.push(({ at }) => { if (at.turn) place(at); });
  k.reach.push(({ at }) => (at.swing ?? []).flatMap((a, n) => {
    const s = SIDES[n], c = Math.cos(a), d = Math.sin(a);
    return [[up + 0.13, ahead + 0.03], [-g.arm - 0.03, 0.04]].map(([y, z]) => new THREE.Vector3(s * x, yp + y * c + z * d, zp - y * d + z * c));
  }).concat(SIDES.flatMap((s) => [r, -r].flatMap((e) => [new THREE.Vector3(s * ROD, yc + e, zc), new THREE.Vector3(s * ROD, yc, zc + e * 1.15)]))));
}
