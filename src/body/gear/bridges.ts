import * as THREE from 'three';
import { leave } from './cable';
import { creased, SIDES, type Kit, type P3, type Sample } from './kit';
import { tower } from './pull';

// Снаряды: хип-трасты и мостики.

/** Мягкий мяч между коленями: r — радиус; середина — в tracks.ball [x, y, z], flat — насколько он сплющен вдоль x (1 — круглый). */
export interface KneeBall { kind: 'kneeball'; r: number; flat: number }

export function kneeball(k: Kit, g: KneeBall) {
  const o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  const skin = k.add(o, new THREE.SphereGeometry(g.r, 56, 40), k.mat('frame'));
  skin.scale.x = g.flat;
  // шов по кругу и ниппель
  for (const s of SIDES) { const seam = k.add(o, new THREE.TorusGeometry(g.r * 0.94, 0.0012, 8, 72), k.mat('rubber'), s * g.r * g.flat * 0.34, 0, 0); seam.rotation.y = Math.PI / 2; }
  k.poses.push(({ at }) => { const b = at.ball; if (b) o.position.set(b[0], b[1], b[2]); });
}

/**
 * Тренажёр для ягодичного моста: лопатки лежат на крае подушки, поясной ремень тянет таз вниз через два рычага по бокам. Край подушки — в z = 0, груз стоит за головой.
 * pad — подушка: [верх, глубина, ширина, толщина]; axle — ось рычагов [высота, z]; arm — от оси до конца, к которому пристёгнут ремень; tail — задний конец: [длина, на сколько ° он опущен];
 * side — рычаги от середины; plate — платформа для стоп: [верх, середина по z, длина, ширина]; grip — отвесные рукояти: [от середины, высота, z], r — их радиус.
 * Угол переднего конца к полу — в lever. Ремень: belt — его внутренний контур в осях таза [x, z] справа налево, belly — высота середины в тех же осях, tall — ширина ленты;
 * поворот и место таза — в tracks.pelvis (точка и поворот).
 */
export interface GluteDrive {
  kind: 'glutedrive'; pad: [number, number, number, number]; axle: [number, number]; arm: number; tail: [number, number]; side: number;
  plate: [number, number, number, number]; grip: [number, number, number]; r: number; belt: [number, number][]; belly: number; tall: number;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const POST = 0.07, WHEEL = 0.045, DEG = Math.PI / 180;

export function glutedrive(k: Kit, g: GluteDrive) {
  const { group, box, bar, beam, tube, handle, feet, knob, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  Object.assign(k.veil, { from: 0.8, to: 0.95, min: 0.18 });
  const [top, deep, wide, thick] = g.pad, [ya, za] = g.axle, xp = wide / 2 + 0.012 + POST / 2, under = top - thick, low = 0.034, [py, pz, long, broad] = g.plate, front = pz + long / 2;

  // подушка на поддоне, под ней поперечина между стойками
  box(group, mat('pad'), wide, thick, deep, 0, top - thick / 2, -deep / 2, 0.024);
  box(group, F, wide * 0.86, 0.012, deep * 0.84, 0, under - 0.006, -deep / 2, 0.004);
  box(group, F, xp * 2, 0.06, 0.06, 0, under - 0.042, za);
  // стойки с осью рычагов, полозья и поперечины
  for (const s of SIDES) {
    const x = s * xp, M = mat('frame', s);
    box(group, M, POST, ya + 0.03, POST, x, (ya + 0.03) / 2, za);
    box(group, F, POST, 0.055, front - za + 0.14, x, low, (front + za - 0.14) / 2);
    feet(group, [[x, 0, za - 0.13], [x, 0, front - 0.01]], 0.084, 0.05);
    beam(group, M, [x, 0.05, za + 0.2], [x, 0.24, za + 0.02], 0.04, 0.045);
    bar(group, mat('steel', s), [x, ya, za], [s * (g.side + 0.032), ya, za], 0.017, 28);
    bar(group, mat('rubber', s), [s * (g.side + 0.024), ya, za], [s * (g.side + 0.036), ya, za], 0.03, 28);
  }
  for (const z of [za, pz - long / 2 + 0.05, front - 0.05]) box(group, F, xp * 2, 0.05, 0.06, 0, low, z);
  // платформа для стоп с резиновыми полосами
  box(group, F, broad, 0.018, long, 0, py - 0.015, pz, 0.005);
  for (let i = 0, n = Math.floor(long / 0.045); i < n; i++) box(group, R, broad - 0.05, 0.008, 0.028, 0, py - 0.004, pz + (i - (n - 1) / 2) * 0.045, 0.002);

  // рукояти: стойки сбоку, верх каждой — рукоять; ось отвесная
  const [gx, gy, gz] = g.grip;
  for (const s of SIDES) {
    tube(group, mat('steel', s), [[s * xp, low, gz], [s * gx, low, gz], [s * gx, gy + 0.07, gz]], g.r * 0.84, 0.05, 18);
    handle(group, [s * gx, gy - 0.066, gz], [s * gx, gy + 0.066, gz], g.r, s);
  }

  // рычаги: два плеча на оси, сзади их связывает труба, к ней идёт трос
  const o = new THREE.Group(), [back, drop] = g.tail, end: P3 = [0, -back * Math.sin(drop * DEG), -back * Math.cos(drop * DEG)];
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  for (const s of SIDES) {
    const x = s * g.side, M = mat('frame', s);
    bar(o, M, [x - s * 0.022, 0, 0], [x + s * 0.022, 0, 0], 0.036, 32);
    beam(o, M, [x, 0, 0], [x, 0, g.arm], 0.036, 0.045);
    beam(o, M, [x, 0, 0], [x, end[1], end[2]], 0.036, 0.045);
    // проушина на конце: в неё пристёгнут ремень
    box(o, mat('rubber', s), 0.04, 0.05, 0.012, x, 0, g.arm + 0.004, 0.004);
    bar(o, mat('steel', s), [x, 0, g.arm - 0.03], [x - s * 0.045, 0, g.arm - 0.03], 0.009, 18);
    knob(o, [x - s * 0.018, 0, g.arm - 0.03], [x - s * 0.046, 0, g.arm - 0.03], 0.016, s);
  }
  bar(o, F, [-g.side, end[1], end[2]], [g.side, end[1], end[2]], 0.02, 24);
  box(o, S, 0.03, 0.05, 0.05, 0, end[1], end[2], 0.006);

  // башня с грузом позади: собрана в повёрнутых осях (z — от человека)
  const turned = new THREE.Group(), zp = 0.7, rise = 0.5, yt = 1.36, z1 = zp + WHEEL + 0.1;
  turned.rotation.y = Math.PI;
  group.add(turned);
  const t = tower({ ...k, group: turned }, { z1, yt, nose: zp + WHEEL + 0.014, count: 14, picked: 6 }), over = zp + 2 * WHEEL;
  k.pulley(turned, [0, t.yw, over], 'x', WHEEL);
  for (const s of SIDES) box(turned, F, 0.005, WHEEL + 0.05, 0.036, s * 0.0165, t.yw - WHEEL / 2 - 0.008, over, 0.002);
  k.still(turned, [0, t.yw + WHEEL, t.zs - WHEEL], [0, t.yw + WHEEL, over]);
  k.still(turned, [0, t.yw, zp + WHEEL], [0, rise, zp + WHEEL]);
  k.pulley(turned, [0, rise, zp], 'x', WHEEL, undefined, false);
  for (const s of SIDES) box(turned, F, 0.006, 0.05, z1 - zp + 0.02, s * 0.0165, rise, (z1 + zp - 0.02) / 2, 0.002);
  bar(turned, S, [-0.026, rise, zp], [0.026, rise, zp], 0.008, 16);
  box(group, F, POST, 0.05, t.z2 + za, 0, low, (za - t.z2) / 2);
  box(turned, F, 0.5, 0.055, POST, 0, low, z1);
  feet(turned, [[-0.245, 0, z1], [0.245, 0, z1]], 0.05, 0.082);

  // ремень: мягкая широкая лента вокруг таза спереди
  const belt = new THREE.Group(), w = 0.016, shape = new THREE.Shape(), rim = new THREE.SplineCurve(g.belt.map(([x, z]) => new THREE.Vector2(x, z))).getPoints(72), n = rim.length;
  const out = rim.map((p, i) => { const d = rim[Math.min(n - 1, i + 1)].clone().sub(rim[Math.max(0, i - 1)]).normalize(); return new THREE.Vector2(p.x - d.y * w, p.y + d.x * w); });
  shape.setFromPoints([...rim, ...out.reverse()]);
  const cloth = new THREE.ExtrudeGeometry(shape, { depth: g.tall - 0.008, bevelSize: 0.003, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 4 });
  cloth.rotateX(Math.PI / 2); // контур [x, z] ложится поперёк тела, лента идёт вниз от верхнего края
  belt.userData.moving = true;
  group.add(belt);
  k.add(belt, creased(cloth), mat('pad'), 0, g.belly + g.tall / 2 - 0.004, 0);
  // стропы от концов ремня к проушинам рычагов
  const straps = SIDES.map((s) => {
    const m = box(group, mat('rubber', s), 0.045, 1, 0.005, 0, 0, 0, 0.002);
    m.userData.live = true;
    m.scale.setScalar(0); // как у троса: пока не натянута, в кадр не вписывается
    const e = s < 0 ? rim[0] : rim[n - 1];
    return { m, s, from: V(e.x, g.belly, e.y) };
  });
  const wheel = V(0, rise, -zp), rope = k.cable(group), a = V(0, 0, 0), b = V(0, 0, 0), y = V(0, 0, 0), x = V(0, 0, 0), z = V(0, 0, 0), m4 = new THREE.Matrix4();
  const tail = (angle: number, p: THREE.Vector3) => p.set(0, ya + end[1] * Math.cos(angle) + end[2] * Math.sin(angle), za + end[2] * Math.cos(angle) - end[1] * Math.sin(angle));
  let least = Infinity;
  for (let i = -50; i <= 30; i++) least = Math.min(least, tail(i * DEG, b).distanceTo(wheel));
  const put = ({ at, lever = 0 }: Sample) => {
    o.rotation.x = -lever;
    tail(lever, b);
    rope.set(leave(wheel, b, WHEEL, 1), b);
    t.lift(0.014 + b.distanceTo(wheel) - least);
    const p = at.pelvis;
    if (!p) return;
    belt.position.set(p[0], p[1], p[2]);
    belt.quaternion.set(p[3], p[4], p[5], p[6]);
    for (const { m, s, from } of straps) {
      a.copy(from).applyQuaternion(belt.quaternion).add(belt.position);
      b.set(s * (g.side - 0.046), ya + (g.arm - 0.03) * Math.sin(lever), za + (g.arm - 0.03) * Math.cos(lever));
      y.copy(b).sub(a);
      m.scale.set(1, y.length() + 0.012, 1);
      y.normalize();
      x.set(0, 1, 0).applyQuaternion(belt.quaternion);
      x.addScaledVector(y, -x.dot(y)).normalize();
      z.copy(x).cross(y);
      m.quaternion.setFromRotationMatrix(m4.makeBasis(x, y, z));
      m.position.copy(a).add(b).multiplyScalar(0.5);
    }
  };
  k.poses.push(put);
  k.reach.push(({ lever = 0 }) => SIDES.map((s) => V(s * (g.side + 0.04), ya + g.arm * Math.sin(lever), za + g.arm * Math.cos(lever))));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type BridgesGear = KneeBall | GluteDrive;
export const BRIDGES = { kneeball, glutedrive };
