import * as THREE from 'three';
import { station, type Seat } from '../machines';
import { corners, SIDES, type Kit, type P3 } from '../kit';

// Снаряды только для картинок на трицепс и предплечья: стул, гиря, кольца, тренажёр «брусья сидя».

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Стул: передний край сиденья — в z = front, спинка позади. */
interface Chair { kind: 'armschair'; top: number; front: number; width: number; depth: number }
function chair(k: Kit, g: Chair) {
  const { group, box, beam, mat } = k, F = mat('frame'), w = g.width / 2 - 0.022, z0 = g.front - g.depth, thick = 0.045, y = g.top - thick;
  box(group, mat('pad'), g.width, thick, g.depth, 0, g.top - thick / 2, g.front - g.depth / 2, 0.02);
  for (const s of SIDES) {
    beam(group, F, [s * w, 0.012, g.front - 0.035], [s * w, y, g.front - 0.045], 0.034, 0.034);
    beam(group, F, [s * w, 0.012, z0 - 0.03], [s * w, y, z0 + 0.02], 0.034, 0.034);
    beam(group, F, [s * w, y - 0.02, z0 + 0.02], [s * w, g.top + 0.43, z0 - 0.055], 0.034, 0.03);
    box(group, F, 0.022, 0.045, g.depth - 0.08, s * w, y - 0.024, g.front - g.depth / 2);
    box(group, F, 0.02, 0.022, g.depth - 0.06, s * w, 0.2, g.front - g.depth / 2 - 0.01);
    for (const z of [g.front - 0.035, z0 - 0.03]) box(group, mat('rubber'), 0.04, 0.016, 0.04, s * w, 0.008, z, 0.006);
  }
  for (const z of [g.front - 0.045, z0 + 0.02]) box(group, F, w * 2, 0.045, 0.022, 0, y - 0.024, z);
  beam(group, mat('pad'), [0, g.top + 0.2, z0 + 0.006], [0, g.top + 0.42, z0 - 0.032], w * 2 - 0.03, 0.034, 0.014);
}

/** Гиря: рукоять — ось x, середина дужки — в нуле, шар — вниз по y. Где она — в tracks.kettle (точка и поворот). */
interface Kettle { kind: 'armskettle'; r: number; half: number; drop: number; ball: number }
function kettle(k: Kit, g: Kettle) {
  const o = new THREE.Group(), put = ({ at }: { at: Record<string, number[]> }) => { const b = at.kettle; o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); };
  o.userData.moving = true;
  k.group.add(o);
  const w = g.half, low = g.drop - g.ball * 0.62;
  k.tube(o, k.mat('steel'), [[-w * 0.92, -low, 0], [-w, -low * 0.5, 0], [-w, 0, 0], [w, 0, 0], [w, -low * 0.5, 0], [w * 0.92, -low, 0]], g.r, g.r * 1.7, 24);
  const ball = new THREE.SphereGeometry(g.ball, 56, 40);
  // снизу шар срезан: гиря стоит на полу
  const p = ball.attributes.position, flat = -g.ball * 0.86;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < flat) p.setY(i, flat);
  ball.computeVertexNormals();
  k.add(o, ball, k.mat('plate'), 0, -g.drop, 0);
  const band = new THREE.TorusGeometry(g.ball * 0.995, 0.004, 12, 72).rotateX(Math.PI / 2);
  k.add(o, band, k.mat('steel'), 0, -g.drop, 0);
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

/** Гимнастические кольца на раме: hand — где их держат [от середины, высота, z], tilt — кольцо отклонено наружу, °; r — толщина прутка (радиус), top — балка. */
interface Rings { kind: 'armsrings'; hand: [number, number, number]; tilt: number; r: number; top: number; post: number }
function rings(k: Kit, g: Rings) {
  const { group, box, beam, feet, bar, mat } = k, F = mat('frame'), R = 0.105, [x, y, z] = g.hand, a = g.tilt * Math.PI / 180;
  for (const s of SIDES) {
    const up = V(s * Math.sin(a), Math.cos(a), 0), c = V(s * x, y, z).addScaledVector(up, R), o = new THREE.Group();
    o.position.copy(c);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), up);
    group.add(o);
    k.add(o, new THREE.TorusGeometry(R, g.r, 20, 80).rotateY(Math.PI / 2), mat('knurl'));
    // лента: петля вокруг кольца, пряжка и два слоя до балки
    const at = c.clone().addScaledVector(up, R), end = V(s * (Math.abs(at.x) + (g.top - at.y) * Math.tan(a) * 0.35), g.top - 0.03, z), d = end.clone().sub(at).normalize();
    const strap = beam(group, mat('rubber'), at.clone().addScaledVector(d, -g.r * 0.6).toArray() as unknown as P3, end.toArray() as unknown as P3, 0.0075, 0.03, 0.002);
    strap.castShadow = true;
    const b = at.clone().addScaledVector(d, 0.3);
    beam(group, mat('steel'), b.toArray() as unknown as P3, b.clone().addScaledVector(d, 0.05).toArray() as unknown as P3, 0.016, 0.042, 0.004);
    box(group, mat('rubber'), 0.04, 0.086, 0.086, end.x, g.top, z, 0.01);
    // стойки рамы
    box(group, F, 0.07, g.top, 0.07, s * g.post, g.top / 2, z);
    box(group, F, 0.06, 0.05, 1.0, s * g.post, 0.034, z);
    for (const e of SIDES) beam(group, F, [s * g.post, 0.05, z + e * 0.3], [s * g.post, 0.34, z + e * 0.03], 0.035, 0.035);
    feet(group, [[s * g.post, 0, z - 0.47], [s * g.post, 0, z + 0.47]], 0.075, 0.06);
  }
  bar(group, F, [-g.post - 0.03, g.top, z], [g.post + 0.03, g.top, z], 0.035, 32);
}

/** Тренажёр «брусья сидя»: axle — ось рычагов [высота, z], hand — середина рукояти [высота, z], half — она от середины тела, tilt — на сколько передний конец рукояти выше заднего, радианы. */
interface DipSeat { kind: 'armsdipseat'; seat: Seat; axle: [number, number]; hand: [number, number]; half: number; r: number; tilt: number }
function dipseat(k: Kit, g: DipSeat) {
  const { group, bar, box, tube, handle, pulley, mat } = k, F = mat('frame'), S = mat('steel'), [ya, za] = g.axle, yb = g.seat.top + 1.05, WHEEL = 0.045;
  const base = station(k, g.seat, { beam: yb, nose: za + 0.2, count: 14, picked: 6 });
  // ось в подшипнике перед стойкой
  box(group, F, 0.1, 0.1, za - base.z1 + 0.02, 0, ya, (za + base.z1) / 2);
  bar(group, F, [-0.075, ya, za], [0.075, ya, za], 0.04, 32);
  bar(group, S, [-g.half, ya, za], [g.half, ya, za], 0.0165, 24);
  const turn = Math.atan2(g.hand[0] - ya, g.hand[1] - za), on = (l: number): [number, number] => [ya + Math.sin(turn) * l, za + Math.cos(turn) * l];
  for (const s of SIDES) {
    const x = s * g.half, at = (l: number): P3 => [x, g.hand[0] + Math.sin(g.tilt) * l, g.hand[1] + Math.cos(g.tilt) * l];
    bar(group, F, [x - 0.034, ya, za], [x + 0.034, ya, za], 0.034, 32);
    tube(group, F, [[x, ya, za], at(-0.105), at(-0.066)], 0.0205, 0.035, 22);
    bar(group, S, at(-0.09), at(0.085), g.r * 0.8, 20);
    handle(group, at(-0.066), at(0.075), g.r);
    // короткий рычаг: за него трос тянет вверх
    const t = on(0.09);
    if (s > 0) bar(group, F, [-0.03, t[0], t[1]], [0.03, t[0], t[1]], 0.014, 20);
  }
  const t = on(0.09), arm = on(0);
  k.beam(group, F, [0, arm[0], arm[1]], [0, t[0], t[1]], 0.03, 0.04);
  // трос: от рычага вверх на ролик под балкой, назад и вниз к грузу
  const yw = yb - 0.04 - WHEEL - 0.03, h = 0.09;
  pulley(group, [0, yw, t[1] - WHEEL], 'x', WHEEL);
  pulley(group, [0, yb + 0.04 + WHEEL + 0.02, base.zs + WHEEL], 'x', WHEEL);
  for (const [y, z] of [[yb - 0.05, t[1] - WHEEL], [yb + 0.05, base.zs + WHEEL]]) for (const s of SIDES) box(group, F, 0.006, 0.09, 0.036, s * 0.0165, y, z, 0.002);
  k.still(group, [0, t[0], t[1]], [0, yw, t[1]]);
  base.pack.lift(h);
  k.still(group, [0, base.yoke + h, base.zs], [0, yb + 0.04 + WHEEL + 0.02, base.zs]);
}

export const GEAR = { armschair: chair, armskettle: kettle, armsrings: rings, armsdipseat: dipseat };
