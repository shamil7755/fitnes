import * as THREE from 'three';
import { PLATES, plateGeometry } from './free';
import { SIDES, type Kit, type P3, type Sample } from './kit';
import { station, type Seat } from './machines';

// Снаряды: пресс со снарядами и фитбол.

/**
 * Фитбол радиуса r: путь ball — середина [x, y, z] и, если он катится, поворот вокруг оси x, радианы. flat — насколько он сплющен у пола под весом:
 * его середина тогда на высоте r − flat. Чуть вдавленное место под телом закрывает само тело.
 */
export interface Ball { kind: 'ball'; r: number; flat: number }

export function ball(k: Kit, g: Ball) {
  const o = new THREE.Group(), turn = new THREE.Group(), low = -(g.r - g.flat);
  const put = ({ at }: Sample) => { const [x, y, z, a = 0] = at.ball; o.position.set(x, y, z); turn.rotation.x = a; };
  o.userData.moving = turn.userData.moving = true;
  k.group.add(o);
  o.add(turn);
  const skin = new THREE.SphereGeometry(g.r, 96, 64), p = skin.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < low) p.setY(i, low);
  k.add(o, skin, k.mat('frame'));
  // рёбра против скольжения: кольца вокруг оси x катятся вместе с мячом; на боку — ниппель
  for (const s of SIDES) {
    for (const a of [10, 17, 24, 50, 57, 64]) {
      const t = a * Math.PI / 180, ring = k.add(turn, new THREE.TorusGeometry(g.r * Math.cos(t), 0.0024, 8, 96), k.mat('frame'), s * g.r * Math.sin(t), 0, 0);
      ring.rotation.y = Math.PI / 2;
    }
    const seam = k.add(turn, new THREE.TorusGeometry(g.r * Math.cos(0.64), 0.0026, 8, 96), k.mat('rubber'), s * g.r * Math.sin(0.64), 0, 0);
    seam.rotation.y = Math.PI / 2;
  }
  k.rod(turn, k.mat('rubber'), 0.011, 0.006, -g.r * 0.9995, 0, 0);
  k.poses.push(put);
  k.reach.push((s) => { const [x, y, z] = s.at.ball; return [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => [-1, 0, 1].filter((c) => a || b || c).map((c) => { const n = g.r / Math.hypot(a, b, c); return new THREE.Vector3(x + a * n, y + Math.max(low, b * n), z + c * n); }))); });
}

/**
 * Тренажёр для скручиваний сидя: верхний рычаг с подушкой под руки и рукоятями у головы идёт за грудью вокруг оси у талии, нижний с валиком поднимает ноги вокруг оси у таза.
 * axle и hip — эти оси [высота, z]; места на рычагах — от своей оси при угле 0: hand — рукоять [от середины, высота, z], pad — верх подушки под руками [высота, z], roller — валик [высота, z].
 * r — радиус рукояти. Углы: lever — верхний рычаг вперёд, tracks.legs — ноги вверх, радианы.
 */
export interface CrunchMachine { kind: 'crunchmachine'; seat: Seat; axle: [number, number]; hip: [number, number]; hand: [number, number, number]; pad: [number, number]; roller: [number, number]; r: number }
/** Один блин: путь plate — середина и поворот (семь чисел), ось блина — x. */
export interface OnePlate { kind: 'oneplate'; kg: number }

export function crunchmachine(k: Kit, g: CrunchMachine) {
  const { group, box, beam, bar, tube, rod, handle, feet, mat } = k, F = mat('frame'), S = mat('steel'), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const [ya, za] = g.axle, [yh, zh] = g.hip, t = g.seat.tilt * Math.PI / 180, post = g.seat.z - g.seat.back * Math.cos(t) - g.seat.thick * Math.sin(t) - 0.085, yb = 1.52;
  const base = station(k, g.seat, { beam: yb, nose: post + 0.035, count: 14, picked: 4 }), { zs, z1 } = base;
  const xl = 0.335, xp = 0.392, xc = 0.442, rc = 0.075, rw = 0.04;
  // боковые стойки держат обе оси
  box(group, F, xp * 2 + 0.07, 0.055, 0.07, 0, 0.034, zh);
  feet(group, SIDES.map((s): P3 => [s * (xp + 0.035), 0, zh]), 0.05, 0.082);
  for (const s of SIDES) {
    const M = mat('frame', s);
    beam(group, M, [s * xp, 0.04, zh], [s * xp, yh + 0.045, zh], 0.045, 0.07);
    beam(group, M, [s * xp, yh, zh], [s * xp, ya + 0.03, za], 0.045, 0.06);
    for (const [y, z] of [g.axle, g.hip]) { rod(group, mat('steel', s), 0.0135, 0.15, s * (xp - 0.02), y, z); rod(group, M, 0.034, 0.05, s * xp, y, z, 32); rod(group, mat('rubber', s), 0.022, 0.006, s * (xp + 0.028), y, z); }
  }
  // трос: с верхнего края кулачка назад, вверх на балку и через два ролика к грузу
  const y0 = ya + rc, zp = zs + rw, yt = yb + 0.04 + 0.02 + rw;
  k.pulley(group, [xc, y0 + rw, zp], 'x', rw);
  box(group, F, xc - 0.02, 0.05, 0.05, (xc - 0.02) / 2 + 0.01, y0 + rw, z1);
  for (const e of SIDES) box(group, F, 0.005, 0.034, z1 - zp + 0.03, xc + e * 0.0165, y0 + rw, (z1 + zp) / 2, 0.002);
  box(group, F, 0.045, 0.05, 0.05, xc, y0 + rw, z1);
  box(group, F, xc + 0.08, 0.05, 0.05, xc / 2 - 0.02, yb + 0.02, zs);
  for (const x of [xc - rw, rw]) { k.pulley(group, [x, yt, zs], 'z', rw); for (const e of SIDES) box(group, F, 0.034, rw + 0.03, 0.005, x, yt - rw / 2 - 0.01, zs + e * 0.0165, 0.002); }
  k.still(group, [xc, y0, za], [xc, y0, zp]);
  k.still(group, [xc, y0 + rw, zs], [xc, yt, zs]);
  k.still(group, [xc - rw, yt + rw, zs], [rw, yt + rw, zs]);
  const drop = k.cable(group);

  const lever = (y: number, z: number) => { const o = new THREE.Group(); o.position.set(0, y, z); o.userData.moving = true; group.add(o); return o; };
  // верхний рычаг: две трубы вдоль боков, между ними подушка под руками, над ней рукояти
  const up = lever(ya, za), [hx, hy, hz] = g.hand, [py, pz] = g.pad, thick = 0.055, yp = py - thick - 0.012;
  for (const s of SIDES) {
    rod(up, F, 0.03, 0.045, s * xl, 0, 0, 32);
    tube(up, F, [[s * xl, 0, 0], [s * xl, yp - 0.02, Math.min(pz, 0.12)], [s * xl, hy, hz + 0.02], [s * xl, hy, hz + 0.1], [s * hx, hy, hz + 0.1], [s * hx, hy, hz + 0.05]], 0.0165, 0.06, 20);
    bar(up, S, [s * hx, hy, hz - 0.066], [s * hx, hy, hz + 0.07], g.r * 0.8, 20);
    handle(up, [s * hx, hy, hz - 0.06], [s * hx, hy, hz + 0.06], g.r);
  }
  box(up, mat('pad'), 0.56, thick, 0.13, 0, py - thick / 2, pz, 0.024);
  box(up, F, 0.5, 0.012, 0.09, 0, py - thick - 0.006, pz, 0.004);
  const zu = Math.min(pz, 0.12) + (hz + 0.02 - Math.min(pz, 0.12)) * ((yp - (yp - 0.02)) / (hy - yp + 0.02));
  // перекладина под подушкой отнесена вперёд, чтобы не задевать грудь
  tube(up, F, [[-xl, yp - 0.014, zu], [-xl + 0.055, yp - 0.014, pz], [xl - 0.055, yp - 0.014, pz], [xl, yp - 0.014, zu]], 0.0165, 0.03, 16);
  const cam = k.pulley(up, [xc, 0, 0], 'x', rc, undefined, false);
  for (const e of SIDES) bar(cam, F, [0, e * 0.006, 0], [0, e * 0.0105, 0], rc * 0.74, 36);
  rod(up, S, 0.022, 0.05, xc - 0.008, 0, 0);
  // нижний рычаг: валик лежит на подъёме стоп
  const legs = lever(yh, zh), [ry, rz] = g.roller, rr = 0.045;
  for (const s of SIDES) {
    rod(legs, F, 0.03, 0.045, s * xl, 0, 0, 32);
    tube(legs, F, [[s * xl, 0, 0], [s * xl, 0.0, rz * 0.62], [s * xl, ry, rz], [s * 0.2, ry, rz]], 0.0165, 0.09, 20);
    bar(legs, mat('pad'), [s * 0.02, ry, rz], [s * 0.255, ry, rz], rr, 36);
    for (const [a, b] of [[0.012, 0.02], [0.255, 0.263]]) bar(legs, mat('pad'), [s * a, ry, rz], [s * b, ry, rz], rr * 0.92, 36);
  }
  rod(legs, S, 0.012, xl * 2, 0, ry, rz);
  // тяга соединяет рычаги: ноги поднимаются вместе с наклоном корпуса
  const link = k.cable(group, undefined, 0.0085), crank = 0.07, p = V(0, 0, 0), q = V(0, 0, 0);
  rod(up, F, 0.012, 0.05, -xl + 0.03, 0, -crank); beam(up, F, [-xl, 0, 0], [-xl, 0, -crank], 0.02, 0.03);
  rod(legs, F, 0.012, 0.05, -xl + 0.03, 0, -crank); beam(legs, F, [-xl, 0, 0], [-xl, 0, -crank], 0.02, 0.03);
  k.poses.push(({ lever: a = 0, at }) => {
    const b = at.legs?.[0] ?? 0, h = 0.014 + rc * a;
    up.rotation.x = a; legs.rotation.x = -b;
    base.pack.lift(h);
    drop.set(V(0, base.yoke + h, zs), V(0, yt, zs));
    p.set(-xl + 0.045, ya + Math.sin(a) * crank, za - Math.cos(a) * crank); q.set(-xl + 0.045, yh - Math.sin(b) * crank, zh - Math.cos(b) * crank);
    link.set(q, p);
  });
  k.reach.push(({ lever: a = 0, at }) => {
    const b = -(at.legs?.[0] ?? 0), spin = (y: number, z: number, w: number, y1: number, z1: number) => [y1 + y * Math.cos(w) - z * Math.sin(w), z1 + y * Math.sin(w) + z * Math.cos(w)] as const;
    return SIDES.flatMap((s) => [spin(hy + 0.02, hz + 0.11, a, ya, za), spin(ry, rz + rr, b, yh, zh)].map(([y, z]) => V(s * xl, y, z)));
  });
}

export function oneplate(k: Kit, g: OnePlate) {
  const o = new THREE.Group(), [r, w] = PLATES[g.kg], put = ({ at }: Sample) => { const p = at.plate; o.position.set(p[0], p[1], p[2]); o.quaternion.set(p[3], p[4], p[5], p[6]); };
  o.userData.moving = true;
  k.group.add(o);
  k.add(o, plateGeometry(r, w), k.mat('plate'), -w / 2, 0, 0);
  k.add(o, new THREE.TorusGeometry(0.0255, 0.0022, 10, 40).rotateY(Math.PI / 2), k.mat('steel'));
  k.add(o, new THREE.CylinderGeometry(r + 0.0005, r + 0.0005, w * 0.28, 72, 1, true).rotateZ(Math.PI / 2), k.mat('steel'));
  k.poses.push(put);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type AbsgearGear = Ball | CrunchMachine | OnePlate;
export const ABSGEAR = { ball, crunchmachine, oneplate };
