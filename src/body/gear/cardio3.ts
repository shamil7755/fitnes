import * as THREE from 'three';
import { road } from './cardio2';
import { PLATES } from './free';
import { creased, place, SIDES, type Kit, type P3 } from './kit';
import { V, drop, levels, loft, plate, readout, ribbon, screen, slot } from './cardio-parts';

// Снаряды: кардиотренажёры, часть вторая.

const DEG = Math.PI / 180, TURN = Math.PI * 2;
/** Каретка с педалями: axle — ось [высота, z], crank — длина шатуна, pedal — [середина педали от середины, от её оси до верха], strap — ремешок поверх стопы (как у велотренажёра в cardio-bike.ts). */
interface Pedals { axle: [number, number]; crank: number; pedal: [number, number]; strap: { z: number; line: [number, number][] } }
/**
 * Горизонтальный велотренажёр: seat — [верх сиденья, z тазобедренных суставов], back — [расстояние до плоскости спинки от начала координат, её наклон назад, °],
 * grip — середина правой боковой рукояти, r — её радиус. Где шатун — tracks.crank: [cos, sin] угла от верхней точки, наклон педалей носком вниз — tracks.tip, радианы.
 */
export interface Recumbent extends Pedals { kind: 'recumbent'; seat: [number, number]; back: [number, number]; grip: [number, number, number]; r: number }
/**
 * Велотренажёр с вентилятором (эйр-байк): saddle — [верх седла, z тазобедренных суставов], fan — середина колеса [высота, z, радиус], link — тяга от шатуна (pin — радиус пальца) к рычагу
 * на оси pivot, её длина rod, плечо рычага arm; grip — рукоять на рычаге: от середины, вверх от оси, вперёд, наклон верха вперёд и внутрь, °. Угол рычагов — tracks.swing [правый, левый], радианы: плюс — верх назад.
 */
export interface AirBike extends Pedals {
  kind: 'airbike'; saddle: [number, number]; fan: [number, number, number]; r: number;
  link: { pin: number; pivot: [number, number]; arm: number; rod: number }; grip: { x: number; up: number; ahead: number; lean: [number, number] };
}

const moving = (k: Kit, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); o.userData.moving = true; k.group.add(o); return o; };
const p3 = (v: THREE.Vector3) => [v.x, v.y, v.z] as const as P3;

/** Шатуны и педали с ремешками; half — половина ширины кожуха, рядом с которым они крутятся. */
function pedals(k: Kit, g: Pedals, half: number) {
  const { box, beam, mat, add } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), [ya, za] = g.axle, [px, top] = g.pedal, xc = px - 0.066, cranks = moving(k, 0, ya, za);
  k.rod(cranks, S, 0.014, xc * 2 + 0.02, 0);
  const list = SIDES.map((s) => {
    const up = -s; // правый шатун смотрит вверх, левый — вниз
    k.rod(cranks, F, 0.066, 0.006, s * (half + 0.006), 0, 0, 48);
    beam(cranks, S, [s * xc, up * -0.012, 0], [s * xc, up * (g.crank + 0.012), 0], 0.013, 0.027, 0.005);
    k.rod(cranks, F, 0.021, 0.018, s * xc, 0, 0, 28);
    k.rod(cranks, S, 0.012, 0.02, s * xc, up * g.crank, 0, 24);
    const o = moving(k);
    k.rod(o, S, 0.006, 0.03, -s * 0.054);
    box(o, F, 0.102, top * 2 - 0.005, 0.1, 0, -0.0015, 0, 0.008);
    box(o, R, 0.096, 0.004, 0.094, 0, top - 0.002, 0, 0.0018);
    for (let i = -2; i <= 2; i++) box(o, R, 0.09, 0.005, 0.007, 0, top - 0.0028, i * 0.019, 0.0015);
    const edge = 0.0525, line: [number, number][] = [[edge, -0.009], ...g.strap.line, [-edge, -0.009]];
    add(o, ribbon(line.map(([x, y]) => [s * x, top + y]), 0.026), R, 0, 0, g.strap.z);
    box(o, S, 0.004, 0.016, 0.031, s * (edge + 0.0025), top + 0.004, g.strap.z, 0.0015);
    return o;
  });
  k.poses.push(({ at: a }) => {
    const [c, s] = a.crank;
    cranks.rotation.x = Math.atan2(s, c);
    list.forEach((o, i) => { const e = i ? -1 : 1; o.position.set(SIDES[i] * px, ya + e * c * g.crank, za + e * s * g.crank); o.rotation.x = a.tip[i]; });
  });
  k.reach.push(() => SIDES.flatMap((s) => Array.from({ length: 12 }, (_, i) => V(s * (px + 0.055), ya + Math.cos((i * Math.PI) / 6) * (g.crank + 0.03), za + Math.sin((i * Math.PI) / 6) * (g.crank + 0.05)))));
}

/** Поперечная опора на полу: заглушки и регулируемые ножки. */
function foot(k: Kit, z: number, w: number, y = 0.064) {
  k.box(k.group, k.mat('frame'), w, 0.056, 0.07, 0, y, z, 0.014);
  for (const s of SIDES) k.box(k.group, k.mat('rubber'), 0.03, 0.06, 0.074, s * (w / 2 - 0.004), y, z, 0.014);
  levels(k, k.group, SIDES.map((s) => [s * (w / 2 - 0.05), z] as const), y - 0.028);
}

export function recumbent(k: Kit, g: Recumbent) {
  const { group, box, beam, bar, tube, handle, knob, mat, add } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), P = mat('plate');
  Object.assign(k.veil, { from: 0.92, to: 0.99, min: 0.45 });
  const [ya, za] = g.axle, [ys, zh] = g.seat, [gx, gy, gz] = g.grip, y0 = 0.064, rear = zh - 0.3, front = za + 0.46, half = 0.05;
  box(group, F, 0.075, 0.05, front - rear, 0, y0, (front + rear) / 2, 0.012);
  foot(k, rear, 0.52); foot(k, front, 0.5);

  // ---------- кожух: «капля» вокруг каретки и маховика, в окна видно, как он крутится ----------
  const wheel: P3 = [ya + 0.02, za + 0.235, 0.2], shape = drop(wheel, [ya, za - 0.01, 0.105]), win = 5;
  for (let i = 0; i < win; i++) { const a = (i / win) * TURN + 0.3; shape.holes.push(slot(wheel[0], wheel[1], 0.075, 0.15, a + 0.17, a + TURN / win - 0.17)); }
  plate(k, group, P, shape, half * 2, 0, 0.012, 40);
  for (const s of SIDES) {
    add(group, new THREE.TorusGeometry(0.168, 0.0035, 10, 72), S, s * half, wheel[0], wheel[1]).rotation.y = Math.PI / 2;
    k.rod(group, F, 0.045, 0.008, s * (half + 0.002), wheel[0], wheel[1], 40);
    k.rod(group, S, 0.013, 0.014, s * (half + 0.004), wheel[0], wheel[1], 24);
  }
  for (const z of [za - 0.02, wheel[1] + 0.03]) box(group, F, 0.06, wheel[0] - 0.13, 0.08, 0, (y0 + wheel[0] - 0.12) / 2 + 0.02, z);
  const fly = moving(k, 0, wheel[0], wheel[1]);
  add(fly, new THREE.TorusGeometry(0.143, 0.011, 14, 72), S).rotation.y = Math.PI / 2;
  k.rod(fly, F, 0.052, 0.03, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TURN; bar(fly, S, [0, Math.cos(a) * 0.045, Math.sin(a) * 0.045], [0, Math.cos(a) * 0.14, Math.sin(a) * 0.14], 0.008, 14); }
  k.poses.push(({ at: { crank: [c, s] } }) => { fly.rotation.x = Math.atan2(s, c) * 2; });

  // ---------- стойка с экраном и передними ручками ----------
  const head = V(0, 1.06, za + 0.27), low = V(0, 0.09, wheel[1] + 0.16);
  beam(group, F, p3(low), p3(head), 0.055, 0.075, 0.018);
  screen(k, group, [0, head.y + 0.075, head.z - 0.03], 0.25, 0.17, 24, readout('20:00', 'темп 65'));
  beam(group, F, [0, head.y - 0.02, head.z], [0, head.y + 0.06, head.z - 0.006], 0.05, 0.045, 0.012);
  const y1 = head.y - 0.075, z1 = head.z + 0.004;
  tube(group, S, [[-0.21, y1 + 0.075, z1 - 0.15], [-0.2, y1, z1 - 0.03], [0, y1 - 0.012, z1], [0.2, y1, z1 - 0.03], [0.21, y1 + 0.075, z1 - 0.15]], 0.0125, 0.07, 20);
  for (const s of SIDES) bar(group, R, [s * 0.2015, y1 + 0.012, z1 - 0.049], [s * 0.21, y1 + 0.075, z1 - 0.15], 0.0158, 24);

  // ---------- наклонная направляющая, по которой сиденье сдвигают под свой рост ----------
  const t = g.back[1] * DEG, n = V(0, Math.sin(t), Math.cos(t)), up = V(0, Math.cos(t), -Math.sin(t)), thick = 0.075, under = ys - thick - 0.016;
  const rail = (z: number) => 0.2 + (under - 0.075 - 0.2) * ((za - 0.13 - z) / (za - 0.13 - zh));
  beam(group, F, [0, rail(za - 0.13), za - 0.13], [0, rail(zh - 0.2), zh - 0.2], 0.07, 0.07, 0.014);
  beam(group, S, [0, rail(za - 0.2) + 0.037, za - 0.2], [0, rail(zh - 0.18) + 0.037, zh - 0.18], 0.045, 0.006, 0.002);
  beam(group, F, [0, y0, zh - 0.16], [0, rail(zh - 0.14) - 0.02, zh - 0.14], 0.06, 0.07, 0.014);
  beam(group, F, [0, y0, za - 0.14], [0, rail(za - 0.13), za - 0.13], 0.06, 0.07, 0.014);
  // каретка сиденья
  box(group, F, 0.11, under - rail(zh) + 0.03, 0.2, 0, (under + rail(zh)) / 2 + 0.005, zh, 0.014);
  box(group, F, 0.3, 0.016, 0.3, 0, under + 0.008, zh + 0.01, 0.006);
  for (const s of SIDES) k.rod(group, S, 0.007, 0.008, s * 0.057, under - 0.03, zh + 0.06, 14);
  knob(group, [-0.055, under - 0.045, zh - 0.04], [-0.1, under - 0.045, zh - 0.04], 0.022);
  // сиденье: спереди край скруглён и опущен
  const cut: [number, number, number, number][] = [[-0.185, 0.17, -0.012, thick - 0.024], [-0.17, 0.2, -0.002, thick - 0.004], [-0.1, 0.212, 0, thick], [0.05, 0.212, 0, thick], [0.13, 0.206, -0.004, thick - 0.006], [0.185, 0.19, -0.018, thick - 0.026], [0.205, 0.165, -0.034, thick - 0.048]];
  add(group, loft(cut, 5, 48), mat('pad'), 0, ys, zh);
  // спинка: плоскость n·p = back[0]; точка на ней на высоте y
  const on = (y: number, out = 0) => { const z = (g.back[0] - n.y * y) / n.z; return V(0, y, z).addScaledVector(n, out); }, b0 = on(ys + 0.075), long = 0.56, mid = b0.clone().addScaledVector(up, long / 2).addScaledVector(n, -0.032);
  const pad = k.cushion(group, 0.4, long, 0.064, 0.03);
  pad.position.copy(mid);
  pad.rotation.x = -t;
  const plank = box(group, F, 0.3, long - 0.1, 0.014, 0, 0, 0, 0.005);
  plank.position.copy(mid).addScaledVector(n, -0.038);
  plank.rotation.x = -t;
  for (const s of SIDES) { // дуги от каретки к спинке
    const a = b0.clone().addScaledVector(up, 0.36).addScaledVector(n, -0.085), c = b0.clone().addScaledVector(up, -0.02).addScaledVector(n, -0.085);
    tube(group, F, [[s * 0.1, under, zh - 0.06], [s * 0.1, under - 0.004, c.z], [s * 0.1, a.y, a.z]], 0.0145, 0.07, 18);
  }
  // боковые рукояти: труба идёт из-под сиденья в сторону, вверх и вперёд
  const d = V(0, 0.52, 0.855).normalize();
  for (const s of SIDES) {
    const q = (l: number): P3 => [-s * gx, gy + d.y * l, gz + d.z * l];
    tube(group, mat('steel', s), [[s * 0.12, under - 0.004, zh - 0.04], [-s * gx, under - 0.004, zh - 0.04], q(-0.19), q(0.07)], 0.0135, 0.06, 20);
    handle(group, q(-0.066), q(0.066), g.r, s);
    bar(group, mat('rubber', s), q(0.066), q(0.078), g.r * 1.1, 28, g.r * 0.95);
  }
  pedals(k, g, half);
}

export function airbike(k: Kit, g: AirBike) {
  const { group, box, beam, bar, tube, handle, knob, mat, add } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), P = mat('plate');
  Object.assign(k.veil, { from: 0.92, to: 0.99, min: 0.5 });
  const [ya, za] = g.axle, [ys, zh] = g.saddle, [yf, zf, rf] = g.fan, y0 = 0.064, rear = zh - 0.2, front = zf + 0.2, half = 0.034, cage = 0.082;
  box(group, F, 0.08, 0.05, front - rear, 0, y0, (front + rear) / 2, 0.012);
  foot(k, rear, 0.54); foot(k, front, 0.6);

  // ---------- кожух цепи от каретки к вентилятору, рама ----------
  plate(k, group, P, drop([ya, za, 0.095], [yf - 0.06, zf - rf + 0.02, 0.05]), half * 2, 0, 0.01, 36);
  box(group, F, 0.056, ya - 0.13, 0.09, 0, (ya + y0) / 2 - 0.03, za, 0.012);
  // ---------- вентилятор в решётке ----------
  for (const s of SIDES) {
    for (const [r, w] of [[rf, 0.0075], [rf * 0.8, 0.003], [rf * 0.6, 0.003], [rf * 0.4, 0.003]] as const) add(group, new THREE.TorusGeometry(r, w, 10, 96), r === rf ? F : S, s * cage * (r === rf ? 1 : 1.08), yf, zf).rotation.y = Math.PI / 2;
    for (let i = 0; i < 28; i++) { const a = (i / 28) * TURN, c = Math.cos(a), e = Math.sin(a); bar(group, S, [s * cage * 1.08, yf + c * 0.065, zf + e * 0.065], [s * cage, yf + c * rf, zf + e * rf], 0.0022, 6); }
    k.rod(group, F, 0.075, 0.012, s * cage * 1.08, yf, zf, 48);
    k.rod(group, S, 0.015, 0.02, s * (cage + 0.014), yf, zf, 20);
    // вилка: ось вентилятора держат стойки от передней опоры
    beam(group, F, [s * (cage + 0.032), y0, front - 0.02], [s * (cage + 0.032), yf, zf], 0.016, 0.05, 0.005);
    k.rod(group, F, 0.036, 0.018, s * (cage + 0.032), yf, zf, 32);
  }
  for (let i = 0; i < 40; i++) { const a = (i / 40) * TURN, c = Math.cos(a) * rf, e = Math.sin(a) * rf; bar(group, S, [-cage, yf + c, zf + e], [cage, yf + c, zf + e], 0.0024, 6); }
  const fan = moving(k, 0, yf, zf);
  k.rod(fan, F, 0.055, 0.1, 0, 0, 0, 36);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TURN, c = Math.cos(a), s = Math.sin(a); beam(fan, F, [0, c * 0.05, s * 0.05], [0, c * rf * 0.6, s * rf * 0.6], 0.02, 0.006, 0.002); beam(fan, P, [0, c * rf * 0.5, s * rf * 0.5], [0, c * rf * 0.93, s * rf * 0.93], 0.12, 0.004, 0.001); }

  // ---------- седло ----------
  const post = zh - 0.02, base = post + 0.13, at = (y: number): number => base + ((post - base) * (y - 0.1)) / (ys - 0.1), collar = 0.64;
  beam(group, F, [0, 0.07, at(0.07)], [0, collar, at(collar)], 0.05, 0.08, 0.02);
  beam(group, R, [0, collar - 0.012, at(collar - 0.012)], [0, collar + 0.014, at(collar + 0.014)], 0.056, 0.087, 0.012);
  beam(group, S, [0, collar, at(collar)], [0, ys - 0.055, at(ys - 0.055)], 0.03, 0.05, 0.01);
  knob(group, [0, collar - 0.045, at(collar - 0.045) - 0.034], [0, collar - 0.052, at(collar - 0.045) - 0.073], 0.024);
  box(group, F, 0.05, 0.03, 0.1, 0, ys - 0.068, post - 0.045, 0.01);
  add(group, loft([[-0.15, 0.06, -0.008, 0.03], [-0.142, 0.1, -0.002, 0.044], [-0.12, 0.125, 0.001, 0.054], [-0.09, 0.128, 0.001, 0.056], [-0.062, 0.106, 0, 0.054], [-0.04, 0.066, -0.006, 0.05], [-0.018, 0.034, -0.015, 0.042], [0.015, 0.022, -0.022, 0.034], [0.05, 0.018, -0.027, 0.028], [0.072, 0.014, -0.03, 0.022], [0.082, 0.008, -0.034, 0.013]]), mat('pad'), 0, ys, zh);

  // ---------- рычаги с рукоятями и тяги от шатунов ----------
  const { pin, pivot: [yp, zp], arm, rod } = g.link, { x, up, ahead, lean: [f, i0] } = g.grip, xl = 0.196, xi = 0.05;
  box(group, F, 0.06, 0.05, zf - rf - zp + 0.07, 0, yp + 0.02, (zf - rf + zp) / 2 - 0.02, 0.01); // держатель оси рычагов
  beam(group, F, [0, ya + 0.02, za + 0.03], [0, yp, zp - 0.02], 0.056, 0.05, 0.012);
  const sides = SIDES.map((s) => {
    const o = moving(k, 0, yp, zp), M = mat('frame', s);
    bar(o, S, [s * 0.03, 0, 0], [s * (xl + 0.016), 0, 0], 0.013, 24);
    for (const e of [xi, xl]) k.rod(o, F, 0.028, 0.024, s * e, 0, 0, 32);
    beam(o, F, [s * xi, 0, 0], [s * xi, -arm - 0.012, 0], 0.014, 0.03, 0.005);
    // рукоять: d — вверх вдоль неё (наклон вперёд f и внутрь i0)
    const d = V(-s * Math.sin(i0 * DEG), Math.cos(f * DEG) * Math.cos(i0 * DEG), Math.sin(f * DEG) * Math.cos(i0 * DEG)), h = (l: number): P3 => [s * x + d.x * l, up + d.y * l, ahead + d.z * l];
    tube(o, M, [[s * xl, -0.01, 0], [s * xl, 0.2, 0.0], [s * (x + 0.004), up - 0.2, ahead - 0.045], h(-0.09), h(0.085)], 0.0155, 0.12, 22);
    handle(o, h(-0.075), h(0.078), g.r, s);
    add(o, new THREE.SphereGeometry(g.r * 1.12, 24, 16), mat('rubber', s), ...h(0.084));
    const stick = moving(k);
    beam(stick, S, [s * (xi - 0.0), 0, 0], [s * xi, 0, rod], 0.01, 0.018, 0.003);
    for (const z of [0, rod]) k.rod(stick, F, 0.015, 0.016, s * xi, 0, z, 24);
    return { o, stick, h };
  });
  k.poses.push(({ at: { crank: [c, s], swing } }) => {
    fan.rotation.x = Math.atan2(s, c) * 4;
    sides.forEach(({ o, stick }, i) => {
      const e = i ? -1 : 1, a = swing[i], y1 = ya + e * c * pin, z1 = za + e * s * pin, y2 = yp - arm * Math.cos(a), z2 = zp + arm * Math.sin(a);
      o.rotation.x = -a;
      stick.position.set(0, y1, z1);
      stick.rotation.x = -Math.atan2(y2 - y1, z2 - z1);
    });
  });
  k.reach.push(({ at: { swing } }) => swing.map((a, i) => V(SIDES[i] * x, yp + (up + 0.1) * Math.cos(a) + ahead * Math.sin(a), zp - (up + 0.1) * Math.sin(a) + ahead * Math.cos(a))));

  // ---------- экран над вентилятором ----------
  tube(group, F, [[0, yf + rf - 0.01, zf - 0.02], [0, yf + rf + 0.2, zf - 0.04], [0, yf + rf + 0.29, zf - 0.09]], 0.0145, 0.08, 18);
  box(group, F, 0.05, 0.03, 0.09, 0, yf + rf + 0.002, zf - 0.02, 0.01);
  screen(k, group, [0, yf + rf + 0.32, zf - 0.13], 0.2, 0.15, 32, readout('12:00', 'темп 60'));
  pedals(k, g, half);
}

/**
 * Лестничный тренажёр: ступени высотой rise и глубиной run едут вниз и назад. step — край ступени [высота, z] в начале круга; rail — поручни, как у степпера (ellipse-step.ts).
 * Сколько проехали ступени — tracks.stairs: [cos, sin], полный оборот — одна ступень.
 */
export interface StairMill { kind: 'stairmill'; rise: number; run: number; step: [number, number]; rail: { x: number; front: [number, number]; back: [number, number]; r: number } }

export function stairmill(k: Kit, g: StairMill) {
  const { group, box, tube, handle, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), P = mat('plate');
  Object.assign(k.veil, { from: 0.9, to: 0.99, min: 0.45 });
  const [y0, z0] = g.step, m = g.rise / g.run, W = 0.27, wall = 0.05, xw = W + 0.006 + wall / 2, zt = 0.7, zb = -0.47, zf = zt + 0.29, high = 1.68, nose = (z: number) => y0 + (z - z0) * m, low = nose(zb) + 0.006, rear = zb - 0.27;
  // ---------- бока: закрывают цепь под ступенями, сами ступени видны ----------
  const inner = (z: number) => nose(z - g.run) - 0.012;
  for (const s of SIDES) {
    const side = new THREE.Shape();
    side.moveTo(rear, 0.035); side.lineTo(rear, low); side.lineTo(zb + 0.24, low); side.lineTo(zt, inner(zt)); side.lineTo(zt + 0.02, inner(zt)); side.lineTo(zt + 0.02, 0.035); side.closePath();
    plate(k, group, P, side, wall, s * xw, 0.01);
    const edge = tube(group, F, [[s * xw, low + 0.004, rear + 0.02], [s * xw, low + 0.004, zb + 0.24], [s * xw, inner(zt) + 0.004, zt]], 0.012, 0.05, 14);
    edge.castShadow = false;
    for (const z of [rear + 0.07, zf - 0.07]) levels(k, group, [[s * xw, z]], 0.04);
  }
  // ---------- вход сзади: неподвижная ступень, под неё уходят подвижные ----------
  box(group, F, W * 2, low - 0.035, zb - rear, 0, (low + 0.035) / 2, (zb + rear) / 2, 0.012);
  box(group, R, W * 2 - 0.03, 0.008, zb - rear - 0.03, 0, low + 0.001, (zb + rear) / 2, 0.003);
  box(group, F, W * 1.7, low * 0.5 - 0.02, 0.22, 0, low * 0.25 + 0.012, rear - 0.1, 0.012);
  box(group, R, W * 1.7 - 0.03, 0.008, 0.19, 0, low * 0.5 + 0.001, rear - 0.1, 0.003);
  // ---------- передний корпус: из-под него выходят ступени; сверху экран ----------
  box(group, F, (xw + wall / 2) * 2, high - 0.035, zf - zt, 0, (high + 0.035) / 2, (zf + zt) / 2, 0.03);
  box(group, R, W * 2 - 0.04, high - nose(zt) - 0.16, 0.012, 0, (high + nose(zt) + 0.06) / 2, zt - 0.001, 0.005);
  for (let i = 0; i < 5; i++) box(group, F, W * 1.3, 0.01, 0.006, 0, nose(zt) + 0.17 + i * 0.03, zt - 0.007, 0.002);
  tube(group, F, [[-0.1, high - 0.02, zt + 0.14], [-0.1, high + 0.12, zt + 0.1], [0.1, high + 0.12, zt + 0.1], [0.1, high - 0.02, zt + 0.14]], 0.018, 0.05, 16);
  screen(k, group, [0, high + 0.13, zt + 0.05], 0.34, 0.22, 30, readout('15:00', 'этажей 24'));

  // ---------- поручни ----------
  const { x, front: [yf, zr], back: [yb, zk], r } = g.rail, slope = (yf - yb) / (zr - zk), on = (z: number) => yb + (z - zk) * slope;
  for (const s of SIDES) {
    const M = mat('steel', s);
    tube(group, M, [[s * (xw - 0.02), yf - 0.02, zt + 0.02], [s * x, yf + 0.002, zr], [s * x, on(zk), zk], [s * x, on(zk) - 0.1, zk - 0.08], [s * xw, low - 0.01, zb - 0.04]], r * 0.94, 0.1, 22);
    tube(group, M, [[s * x, on(0.1), 0.1], [s * xw, inner(0.16) + 0.01, 0.16]], 0.013, 0.02, 16);
    handle(group, [s * x, on(-0.1), -0.1], [s * x, on(0.5), 0.5], r, s);
  }

  // ---------- ступени: проступь с рифлёной резиной, под ней клин; у пола клин складывается ----------
  const tri = new THREE.Shape();
  tri.moveTo(0, 0); tri.lineTo(g.run + 0.002, 0); tri.lineTo(0, -g.rise); tri.closePath();
  const steps = Array.from({ length: 8 }, (_, i) => {
    const o = moving(k), body = moving(k);
    o.add(body);
    plate(k, body, P, tri, W * 2, 0, 0.003, 4);
    box(o, F, W * 2, 0.02, g.run - 0.002, 0, -0.01, g.run / 2, 0.004);
    for (let j = 0; j < 8; j++) box(o, R, W * 2 - 0.05, 0.004, 0.014, 0, 0, 0.045 + j * 0.026, 0.0015);
    box(o, S, W * 2 - 0.02, 0.022, 0.012, 0, -0.0098, 0.0045, 0.003); // светлый край: видно, куда ступать
    return { o, body, n: i - 5 };
  });
  k.poses.push(({ at: { stairs: [c, s] } }) => {
    const p = ((Math.atan2(s, c) / TURN) + 1) % 1;
    for (const { o, body, n } of steps) {
      const y = y0 + (n - p) * g.rise, z = z0 + (n - p) * g.run;
      o.visible = y > 0.045 && z < zf - g.run;
      o.position.set(0, y, z);
      body.scale.y = Math.min(1, Math.max(0.05, (y - 0.02) / g.rise));
    }
  });
}

/**
 * Лыжный тренажёр: стойка с вентилятором, сверху два ролика, к ним на шнурах идут рукояти. pulley — [от середины, высота, z] роликов, z — передняя плоскость стойки,
 * floor — верх платформы, r — радиус рукояти. Рукояти — в grip, поворот вентилятора — tracks.fan: [cos, sin].
 */
export interface SkiErg { kind: 'skierg'; pulley: P3; z: number; floor: number; r: number }

export function skierg(k: Kit, g: SkiErg) {
  const { group, box, beam, bar, tube, handle, pulley, mat, add } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), P = mat('plate'), [px, py, pz] = g.pulley, z = g.z, fan: P3 = [0, 1.56, z + 0.02], rf = 0.2;
  // ---------- платформа и стойка из двух профилей ----------
  box(group, F, 0.56, g.floor - 0.008, 1.34, 0, g.floor / 2 - 0.002, z - 0.52, 0.01);
  box(group, R, 0.5, 0.006, 0.86, 0, g.floor - 0.003, z - 0.68, 0.002);
  for (let i = -8; i <= 8; i++) box(group, R, 0.012, 0.003, 0.82, i * 0.028, g.floor, z - 0.68, 0.001);
  for (const s of SIDES) {
    box(group, F, 0.05, py - 0.03, 0.07, s * 0.125, (py - 0.03) / 2 + 0.02, z + 0.06, 0.012);
    beam(group, F, [s * 0.125, 0.045, z + 0.13], [s * 0.125, 0.5, z + 0.07], 0.04, 0.05, 0.01);
  }
  for (const y of [0.3, 0.8, 1.2]) box(group, F, 0.24, 0.05, 0.045, 0, y, z + 0.06, 0.01);
  // ---------- голова: перекладина с роликами ----------
  box(group, P, px * 2 + 0.1, 0.09, 0.13, 0, py - 0.005, z + 0.045, 0.03);
  for (const s of SIDES) {
    beam(group, F, [s * px, py + 0.012, z + 0.03], [s * px, py + 0.03, pz + 0.01], 0.034, 0.04, 0.01);
    pulley(group, [s * px, py, pz + 0.035], 'x', 0.036);
  }
  // ---------- вентилятор лицом к человеку: решётка и лопасти ----------
  const ring = (r: number, w: number, zz: number, m: THREE.Material) => add(group, new THREE.TorusGeometry(r, w, 10, 80), m, 0, fan[1], zz);
  const drum = add(group, new THREE.CylinderGeometry(rf, rf, 0.1, 72, 1, true), P, 0, fan[1], z + 0.06);
  drum.rotation.x = Math.PI / 2;
  (drum.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  const backing = add(group, new THREE.CylinderGeometry(rf, rf, 0.006, 72), P, 0, fan[1], z + 0.108);
  backing.rotation.x = Math.PI / 2;
  ring(rf, 0.009, z + 0.008, F); ring(rf, 0.007, z + 0.11, F);
  for (const q of [0.78, 0.56]) ring(rf * q, 0.0028, z + 0.004, S);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TURN; bar(group, S, [Math.cos(a) * 0.05, fan[1] + Math.sin(a) * 0.05, z], [Math.cos(a) * rf, fan[1] + Math.sin(a) * rf, z + 0.006], 0.0022, 6); }
  const cap = add(group, new THREE.CylinderGeometry(0.058, 0.062, 0.016, 40), F, 0, fan[1], z);
  cap.rotation.x = Math.PI / 2;
  const wheel = moving(k, 0, fan[1], z + 0.055);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TURN; bar(wheel, F, [Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0], [Math.cos(a) * rf * 0.55, Math.sin(a) * rf * 0.55, 0], 0.006, 8); const b = beam(wheel, F, [Math.cos(a) * rf * 0.45, Math.sin(a) * rf * 0.45, 0], [Math.cos(a) * rf * 0.93, Math.sin(a) * rf * 0.93, 0], 0.05, 0.004, 0.001); b.rotateZ(Math.PI / 5); }
  k.poses.push(({ at: { fan: [c, s] } }) => { wheel.rotation.z = -Math.atan2(s, c); });
  // ---------- экран ----------
  tube(group, F, [[0, 1.2, z + 0.05], [0, 1.2, z - 0.03], [0, 1.23, z - 0.05]], 0.0145, 0.03, 16);
  screen(k, group, [0, 1.25, z - 0.075], 0.19, 0.15, 20, readout('2:05', '27 тяг'));

  // ---------- рукояти: у большого пальца — отвод вперёд, к нему привязан шнур ----------
  const hands = SIDES.map((s) => {
    const o = moving(k), t = s; // большой палец — в сторону t вдоль x рукояти
    handle(o, [-t * 0.062, 0, 0], [t * 0.06, 0, 0], g.r);
    tube(o, F, [[t * 0.058, 0, 0], [t * 0.088, 0, 0.004], [t * 0.1, 0, 0.034]], 0.0085, 0.022, 14);
    add(o, new THREE.SphereGeometry(0.0125, 20, 14), R, t * 0.1, 0, 0.038);
    return { o, s, end: V(t * 0.1, 0, 0.04), cord: k.cable(group, undefined, 0.0035) };
  });
  const e = V(0, 0, 0), top = V(0, 0, 0);
  k.poses.push((q) => { for (const { o, s, end, cord } of hands) { place(o, s, q); cord.set(top.set(s * px, py - 0.008, pz), e.copy(end).applyQuaternion(o.quaternion).add(o.position)); } });
  k.reach.push(({ grip }) => (grip ? SIDES.map((s) => V(-s * grip.p.x, grip.p.y, grip.p.z)) : []));
}

/**
 * Сани с весом на полосе, которая едет назад: x и z — отвесные стойки, за которые толкают, hold — где на них руки, r — радиус; road — полоса, как в cardio2.ts:
 * за полный оборот tracks.belt проезжает loop метров и marks меток.
 */
export interface Sled { kind: 'sled'; x: number; z: number; hold: number; r: number; road: { loop: number; marks: number; top: number } }

export function sled(k: Kit, g: Sled) {
  const { group, box, beam, bar, tube, handle, mat, add } = k, F = mat('frame'), S = mat('steel'), P = mat('plate'), { x, z, r } = g, y0 = g.road.top;
  Object.assign(k.veil, { from: 0.92, to: 0.99, min: 0.55 });
  const strip = new THREE.Group();
  strip.position.z = z - 0.42;
  group.add(strip);
  road({ ...k, group: strip }, { kind: 'road', length: 2.7, width: 0.96, ...g.road });
  const back = z - 0.08, front = z + 0.78, xs = 0.29, post = z + 0.4;
  for (const s of SIDES) {
    // полоз: снизу стальная полоса, концы загнуты вверх
    box(group, F, 0.075, 0.05, front - back, s * xs, y0 + 0.034, (front + back) / 2, 0.01);
    box(group, S, 0.08, 0.008, front - back, s * xs, y0 + 0.0045, (front + back) / 2, 0.003);
    beam(group, S, [s * xs, y0 + 0.005, front - 0.004], [s * xs, y0 + 0.075, front + 0.075], 0.08, 0.008, 0.003);
    beam(group, S, [s * xs, y0 + 0.005, back + 0.004], [s * xs, y0 + 0.055, back - 0.05], 0.08, 0.008, 0.003);
    // высокая стойка с рифлёным местом для рук и подкос
    const M = mat('steel', s), X = s * x;
    beam(group, F, [s * xs, y0 + 0.055, z], [X, y0 + 0.07, z], 0.08, 0.05, 0.01);
    bar(group, M, [X, y0 + 0.06, z], [X, g.hold + 0.17, z], r * 0.96, 28);
    handle(group, [X, g.hold - 0.12, z], [X, g.hold + 0.13, z], r, s);
    bar(group, mat('rubber', s), [X, g.hold + 0.165, z], [X, g.hold + 0.182, z], r * 1.12, 28);
    tube(group, mat('frame', s), [[X, 0.62, z + 0.012], [X, 0.5, z + 0.1], [s * xs, y0 + 0.05, z + 0.42]], 0.0165, 0.08, 18);
  }
  // поперечины, площадка под вес, низкая рукоять спереди
  for (const q of [z, front - 0.09]) box(group, F, xs * 2 - 0.06, 0.05, 0.07, 0, y0 + 0.045, q, 0.01);
  bar(group, mat('steel'), [-x, 0.52, z], [x, 0.52, z], 0.0165, 22);
  box(group, F, xs * 2 - 0.06, 0.012, 0.44, 0, y0 + 0.062, post, 0.004);
  for (const q of [-0.16, 0.16]) box(group, F, xs * 2 - 0.05, 0.04, 0.05, 0, y0 + 0.04, post + q, 0.008);
  tube(group, S, [[-0.2, y0 + 0.05, front - 0.09], [-0.2, 0.4, front - 0.05], [0.2, 0.4, front - 0.05], [0.2, y0 + 0.05, front - 0.09]], 0.0165, 0.08, 20);
  // блины лежат на штыре
  let y = y0 + 0.069;
  for (const kg of [20, 20, 20, 10]) {
    const [R0, w] = PLATES[kg], half = w / 2, pts = [[0.026, -half * 0.8], [0.06, -half], [0.075, -half * 0.55], [R0 * 0.78, -half * 0.55], [R0 * 0.84, -half], [R0 - 0.006, -half], [R0, -half + 0.006], [R0, half - 0.006], [R0 - 0.006, half], [R0 * 0.84, half], [R0 * 0.78, half * 0.55], [0.075, half * 0.55], [0.06, half], [0.026, half * 0.8]].map(([a, b]) => new THREE.Vector2(a, b));
    add(group, creased(new THREE.LatheGeometry(pts, 64)), P, 0, y + half, post);
    y += w + 0.001;
  }
  bar(group, S, [0, y0 + 0.06, post], [0, y + 0.13, post], 0.0245, 32);
  bar(group, F, [0, y + 0.004, post], [0, y + 0.03, post], 0.042, 32);
}

/**
 * Боевые канаты. r — радиус, hand — середина хода правой кисти [от середины, высота, z], swing — на сколько она ходит вверх и вниз, anchor — крепление у пола [от середины, z], waves — сколько волн укладывается по длине.
 * Где концы — tracks.ropeR и ropeL: [точка в кулаке, направление, куда канат из него выходит]; фаза правой руки — tracks.wave: [cos, sin], левая — на пол-оборота позже.
 */
export interface Ropes { kind: 'ropes'; r: number; hand: P3; swing: number; anchor: [number, number]; waves: number }

/** Витой канат: труба по точкам, которую можно перестраивать в каждом кадре. */
function snake(m: THREE.Material, rings: number, r: number, twist: number) {
  const seg = 14, n = rings * (seg + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx: number[] = [], geo = new THREE.BufferGeometry(), mesh = new THREE.Mesh(geo, m);
  for (let i = 1; i < rings; i++) for (let j = 0; j < seg; j++) { const a = (i - 1) * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setIndex(idx);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.userData.live = true;
  const t = V(0, 0, 0), u = V(0, 0, 0), w = V(0, 0, 0), e = V(0, 0, 0), f = V(0, 0, 0);
  return {
    mesh,
    set(p: THREE.Vector3[]) {
      let way = 0;
      for (let i = 0; i < rings; i++) {
        t.copy(p[Math.min(rings - 1, i + 1)]).sub(p[Math.max(0, i - 1)]).normalize();
        u.set(1, 0, 0).addScaledVector(t, -t.x).normalize();
        w.copy(t).cross(u);
        if (i) way += p[i].distanceTo(p[i - 1]);
        for (let j = 0; j <= seg; j++) {
          const a = (j / seg) * TURN, c = 3 * a - way * twist, o = (i * (seg + 1) + j) * 3, bump = twist ? 0.055 : 0; // три пряди
          e.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
          f.copy(u).multiplyScalar(-Math.sin(a)).addScaledVector(w, Math.cos(a));
          const R = r * (1 - bump + bump * Math.cos(c));
          pos[o] = p[i].x + e.x * R; pos[o + 1] = p[i].y + e.y * R; pos[o + 2] = p[i].z + e.z * R;
          e.addScaledVector(f, 5 * bump * Math.sin(c)).addScaledVector(t, -5 * bump * Math.sin(c) * 0.5).normalize();
          nor[o] = e.x; nor[o + 1] = e.y; nor[o + 2] = e.z;
        }
      }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
    },
  };
}

export function ropes(k: Kit, g: Ropes) {
  const { group, box, bar, tube, mat, add } = k, C = mat('cord'), R = mat('rubber'), F = mat('frame'), S = mat('steel'), { r } = g, [hx, hy, hz] = g.hand, [ax, az] = g.anchor, long = az - hz;
  // крепление: плита на болтах и столбик, канат обходит его сзади
  box(group, F, 0.34, 0.012, 0.34, 0, 0.006, az + 0.09, 0.004);
  for (const s of SIDES) for (const e of SIDES) { bar(group, S, [s * 0.135, 0.012, az + 0.09 + e * 0.135], [s * 0.135, 0.022, az + 0.09 + e * 0.135], 0.011, 6); }
  bar(group, F, [0, 0.01, az + 0.09], [0, 0.2, az + 0.09], ax - r - 0.001, 32);
  bar(group, S, [0, 0.2, az + 0.09], [0, 0.212, az + 0.09], 0.052, 32);
  const lift = 0.012 + r;
  const bend = tube(group, C, Array.from({ length: 13 }, (_, i): P3 => { const a = (i / 12) * Math.PI; return [ax * Math.cos(a), lift, az + 0.09 + ax * Math.sin(a)]; }), r * 0.97, 0.01, 14);
  bend.castShadow = true;
  for (const s of SIDES) bar(group, C, [s * ax, lift, az - 0.002], [s * ax, lift, az + 0.092], r * 0.97, 14);

  const ease = (v: number) => { const q = Math.min(1, Math.max(0, v)); return q * q * (3 - 2 * q); }, rho0 = g.swing / (hy - r);
  /** Канат за рукой: d — сколько по полу от кисти, f — фаза кисти. Размах тает к креплению, а ложбины волн касаются пола. */
  const wave = (s: number, d: number, f: number, to: THREE.Vector3) => {
    const q = d / long, e = (hy - r) * (1 - q) ** 1.55, rho = rho0 + (0.97 - rho0) * ease(q / 0.85);
    return to.set(s * (hx + (ax - hx) * q), r + e * (1 + rho * Math.sin(f - g.waves * TURN * q)) + (lift - r) * ease((q - 0.85) / 0.15), hz + d);
  };
  const GRIP = 14, FREE = 170, from = 0.5;
  const list = SIDES.map((s) => {
    const sleeve = snake(R, GRIP, r, 0), body = snake(C, FREE, r * 0.97, 52), cap = add(group, new THREE.SphereGeometry(r * 1.02, 24, 16), R);
    cap.userData.live = true;
    group.add(sleeve.mesh, body.mesh);
    return { s, sleeve, body, cap };
  });
  const P = V(0, 0, 0), D = V(0, 0, 0), J = V(0, 0, 0), T = V(0, 0, 0), a = V(0, 0, 0);
  k.poses.push(({ at }) => {
    const f0 = Math.atan2(at.wave[1], at.wave[0]);
    for (const { s, sleeve, body, cap } of list) {
      const v = s < 0 ? at.ropeR : at.ropeL, f = s < 0 ? f0 : f0 + Math.PI;
      P.set(v[0], v[1], v[2]); D.set(v[3], v[4], v[5]).normalize();
      // от кулака канат плавно переходит в волну
      wave(s, from, f, J); wave(s, from + 0.01, f, T); T.sub(J).normalize();
      const H = P.clone().addScaledVector(D, 0.05), gap = H.distanceTo(J), soft = (q: number, to: THREE.Vector3) => {
        const q2 = q * q, q3 = q2 * q;
        return to.copy(H).multiplyScalar(2 * q3 - 3 * q2 + 1).addScaledVector(D, (q3 - 2 * q2 + q) * gap * 1.45).addScaledVector(J, 3 * q2 - 2 * q3).addScaledVector(T, (q3 - q2) * gap * 1.45);
      };
      const near = 40, cut = 0.24;
      sleeve.set(Array.from({ length: GRIP }, (_, i) => (i < 6 ? P.clone().addScaledVector(D, -0.075 + (0.125 * i) / 5) : soft((cut * (i - 5)) / (GRIP - 6), V(0, 0, 0)))));
      body.set(Array.from({ length: FREE }, (_, i) => (i < near ? soft(cut - 0.02 + ((1.02 - cut) * i) / near, V(0, 0, 0)) : wave(s, from + ((long - from) * (i - near)) / (FREE - 1 - near), f, V(0, 0, 0)))));
      cap.position.copy(a.copy(P).addScaledVector(D, -0.075));
    }
  });
  k.reach.push(({ at }) => [at.ropeR, at.ropeL].flatMap((v) => (v ? [V(v[0], v[1] + 0.03, v[2])] : [])));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Cardio3Gear = Recumbent | AirBike | StairMill | SkiErg | Sled | Ropes;
export const CARDIO3 = { recumbent, airbike, stairmill, skierg, sled, ropes };
