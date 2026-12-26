import * as THREE from 'three';
import { hands } from './cable';
import { PLATES, plateGeometry } from './free';
import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: сведения на блоках и тренажёры для груди.

/**
 * Две башни с роликами на любой высоте: pulley — ролик [от середины, высота, z], r — радиус рукояти, rope — самая короткая длина троса до неё.
 * cross — тросы скрещены: правая рука держит трос левой башни, левая — правой. picked — сколько плиток выбрано штырём.
 */
export interface Pulleys { kind: 'pulleys'; pulley: [number, number, number]; r: number; rope: number; cross?: boolean; picked?: number }
/** Блины, сжатые ладонями: kg — вес каждого, лежат вплотную, ось — поперёк тела. Где они — в tracks.disc: [высота, z, наклон]. */
export interface PalmPlates { kind: 'palmplates'; kg: number[] }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const POST = 0.07, WHEEL = 0.045, TOP = 2.22;
/** Середина рукояти на столько ближе к мизинцу, чем точка хвата: так кулак стоит на ней ровно, м. */
const OFF = 0.009;

/** Кроссовер, у которого каретки стоят там, где нужно упражнению: у пола, на уровне груди или над головой. Высота башен всегда одна. */
export function pulleys(k: Kit, g: Pulleys) {
  const { group, box, bar, beam, tube, handle, knob, feet, mat } = k, [px, py, z0] = g.pulley;
  Object.assign(k.veil, { from: 0.8, to: 0.96, min: 0.2 });
  const xi = px + 0.075, xo = xi + 0.34, xs = (xi + xo) / 2, brace = Math.min(0.3, py - 0.115);
  const towers = SIDES.map((s) => {
    const F = mat('frame', s), S = mat('steel', s), R = mat('rubber', s), P = mat('plate', s);
    for (const x of [xi, xo]) {
      box(group, F, POST, TOP, POST, s * x, TOP / 2, z0);
      box(group, F, 0.06, 0.05, 0.84, s * x, 0.032, z0 + 0.04);
      feet(group, [[s * x, 0, z0 - 0.375], [s * x, 0, z0 + 0.455]], 0.072, 0.045, s);
      // подкосы держат стойку спереди и сзади; под низкой кареткой они ниже
      for (const e of SIDES) beam(group, F, [s * x, 0.05, z0 + e * 0.27], [s * x, brace, z0 + e * 0.02], 0.035, 0.035);
    }
    box(group, F, xo - xi, 0.05, 0.06, s * xs, 0.034, z0);
    box(group, F, xo - xi + POST + 0.16, 0.12, 0.1, s * (xs - 0.08), TOP + 0.03, z0); // кожух: трос идёт внутри него
    const pack = k.stack(group, { x: s * xs, z: z0, base: 0.13, width: 0.25, depth: 0.11, count: 15, picked: g.picked ?? 5, height: TOP - 0.02, side: s });
    // отверстия, по которым переставляют каретку
    for (let y = 0.45; y < TOP - 0.12; y += 0.1) if (Math.abs(y - py) > 0.09) bar(group, R, [s * xi, y, z0 + POST / 2 - 0.001], [s * xi, y, z0 + POST / 2 + 0.0008], 0.0075, 14);
    // каретка с фиксатором и поворотный ролик
    box(group, P, 0.094, 0.15, 0.094, s * xi, py, z0, 0.01);
    knob(group, [s * xi, py + 0.035, z0 + 0.047], [s * xi, py + 0.035, z0 + 0.085], 0.024, s);
    for (const e of SIDES) box(group, F, 0.06, 0.012, 0.045, s * (px + 0.015), py + e * 0.062, z0, 0.004);
    const swivel = new THREE.Group();
    swivel.position.set(s * px, py, z0);
    swivel.userData.moving = true;
    group.add(swivel);
    for (const e of SIDES) { box(swivel, F, 0.005, 0.12, 0.034, e * 0.0165, 0, 0.012, 0.002); box(swivel, F, 0.005, 0.05, 0.05, e * 0.0165, 0, 0.032, 0.002); }
    k.pulley(swivel, [0, 0, WHEEL], 'x', WHEEL, s, false);
    bar(swivel, S, [-0.022, 0, WHEEL], [0.022, 0, WHEEL], 0.008, 16);
    k.still(group, [s * px, py, z0], [s * px, TOP - 0.02, z0], s);
    // груз висит на подвижном ролике: два троса вверх, поднимается вдвое медленнее рукояти
    const rf = 0.032, top = pack.top.y + 0.02;
    k.pulley(pack.up, [0, top, 0], 'z', rf, s);
    const drops = [k.cable(group, s), k.cable(group, s)];
    // рукоять: стальная скоба, резиновая накладка, карабин и шарик-упор на тросе
    const hand = new THREE.Group(), grip = new THREE.Group();
    hand.userData.moving = true;
    group.add(hand);
    hand.add(grip);
    grip.position.x = OFF;
    handle(grip, [-0.056, 0, 0], [0.056, 0, 0], g.r, s);
    tube(grip, S, [[-0.07, -0.006, 0], [-0.07, 0.085, 0], [0, 0.205, 0], [0.07, 0.085, 0], [0.07, -0.006, 0]], 0.0052, 0.03, 12); // скоба длинная: рядом с ней свободно проходит запястье
    bar(grip, S, [-0.074, 0, 0], [0.074, 0, 0], 0.0062, 14);
    tube(grip, S, [[0, 0.189, 0.012], [0, 0.189, -0.012], [0, 0.237, -0.012], [0, 0.237, 0.012], [0, 0.189, 0.012]], 0.0036, 0.011, 10);
    k.add(grip, new THREE.SphereGeometry(0.0155, 20, 14), R, 0, 0.255, 0);
    return { s, swivel, pack, top, rf, drops, hand, rope: k.cable(group, s) };
  });
  // верхняя балка и перекладина с резиновыми хватами
  box(group, mat('frame'), xi * 2, 0.07, 0.07, 0, TOP + 0.03, z0);
  const pull: P3[] = [[-0.62, TOP + 0.02, z0 + 0.03], [-0.56, TOP - 0.02, z0 + 0.17], [0.56, TOP - 0.02, z0 + 0.17], [0.62, TOP + 0.02, z0 + 0.03]];
  tube(group, mat('steel'), pull, 0.0155, 0.07);
  for (const s of SIDES) { bar(group, mat('rubber'), [s * 0.3, TOP - 0.02, z0 + 0.17], [s * 0.48, TOP - 0.02, z0 + 0.17], 0.0185, 28); beam(group, mat('frame'), [s * 0.14, TOP + 0.02, z0 + 0.03], [s * 0.14, TOP - 0.012, z0 + 0.165], 0.03, 0.012, 0.004); }

  const y = V(0, 0, 0), z = V(0, 0, 0), end = V(0, 0, 0), from = V(0, 0, 0), h = V(0, 0, 0), d = V(0, 0, 0), m = new THREE.Matrix4();
  k.poses.push((sample) => {
    if (!sample.grip) return;
    const held = hands(sample);
    towers.forEach((o, i) => {
      // рукоять стоит поперёк троса, скоба смотрит на ролик
      const { p, d: x } = held[g.cross ? 1 - i : i];
      from.set(o.s * px, py, z0);
      y.copy(from).sub(p);
      y.addScaledVector(x, -y.dot(x)).normalize();
      o.hand.position.copy(p);
      o.hand.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z.crossVectors(x, y)));
      end.copy(p).addScaledVector(x, OFF).addScaledVector(y, 0.262);
      // ролик поворачивается к рукояти, трос сходит с него по касательной
      h.copy(end).sub(from).setY(0).normalize();
      o.swivel.rotation.y = Math.atan2(h.x, h.z);
      const c = from.clone().addScaledVector(h, WHEEL), out = c.clone();
      for (let n = 0; n < 4; n++) { d.copy(end).sub(out).normalize(); const flat = d.dot(h); out.copy(c).addScaledVector(h, d.y * WHEEL).setY(c.y - flat * WHEEL); }
      o.rope.set(out, end);
      const up = 0.014 + Math.max(0, p.distanceTo(from) - g.rope) / 2;
      o.pack.lift(up);
      o.drops.forEach((t, n) => t.set(V(o.s * xs + (n ? o.rf : -o.rf), o.top + up, z0), V(o.s * xs + (n ? o.rf : -o.rf), TOP - 0.02, z0)));
    });
  });
}

/** Два лёгких блина между ладонями: в отверстии видна стальная втулка. */
export function palmplates(k: Kit, g: PalmPlates) {
  const o = new THREE.Group(), all = g.kg.reduce((s, kg) => s + PLATES[kg][1], 0), big = Math.max(...g.kg.map((kg) => PLATES[kg][0]));
  o.userData.moving = true;
  k.group.add(o);
  let x = -all / 2;
  for (const kg of g.kg) {
    const [r, w] = PLATES[kg];
    k.add(o, plateGeometry(r, w - 0.0006), k.mat('plate'), x + 0.0003, 0, 0);
    // стальное кольцо в отверстии и светлая полоска по ободу: блины видно по отдельности
    k.add(o, new THREE.TorusGeometry(0.0255, 0.0022, 10, 40).rotateY(Math.PI / 2), k.mat('steel'), x + w / 2, 0, 0);
    k.add(o, new THREE.CylinderGeometry(r + 0.0005, r + 0.0005, w * 0.28, 72, 1, true).rotateZ(Math.PI / 2), k.mat('steel'), x + w / 2, 0, 0);
    x += w;
  }
  k.poses.push(({ at }) => { const p = at.disc; if (p) { o.position.set(0, p[0], p[1]); o.rotation.x = p[2] ?? 0; } });
  k.reach.push(({ at }) => (at.disc ? [V(0, at.disc[0] + big, at.disc[1]), V(0, at.disc[0] - big, at.disc[1]), V(0, at.disc[0], at.disc[1] + big)] : []));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CableflyGear = Pulleys | PalmPlates;
export const CABLEFLY = { pulleys, palmplates };
