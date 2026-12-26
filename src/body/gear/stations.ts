import * as THREE from 'three';
import { SIDES, type Kit, type Sample } from './kit';
import { pecdeck, station, type PecDeck, type Seat } from './machines';

// Снаряды: тренажёры для плеч. Ось z — вперёд от человека, x < 0 — справа от него.

/** «Бабочка», за которой сидят лицом к спинке. Тренажёр тот же самый, но развёрнут к человеку: все размеры — в осях самого тренажёра (z — от башни, угол рычага 180° — прямо к ней). */
export interface ReversePec extends Omit<PecDeck, 'kind'> { kind: 'reversepec' }
/** Жим вверх сидя: axle — ось рычагов [высота, z] на задней стойке башни, arm — от оси до рукояти, half — середина рукояти от середины тела, r — её радиус, from — угол рычага (0 — ровно вперёд, вверх — плюс), при котором груз стоит на упоре. */
export interface ShoulderPress { kind: 'shoulderpress'; seat: Seat; axle: [number, number]; arm: number; half: number; r: number; from: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180, POST = 0.07, WHEEL = 0.045;

export function reversepec(k: Kit, g: ReversePec) {
  const turned = new THREE.Group(), reach: Kit['reach'] = [];
  turned.rotation.y = Math.PI;
  k.group.add(turned);
  pecdeck({ ...k, group: turned, reach }, { ...g, kind: 'pecdeck' });
  k.reach.push((s: Sample) => reach.flatMap((f) => f(s)).map((p) => p.set(-p.x, p.y, -p.z)));
}

/** Кулачок на оси рычага: диск с канавкой под трос, накладки и болты. Ось — x. */
function cam(k: Kit, to: THREE.Object3D, x: number, r: number) {
  const o = k.pulley(to, [x, 0, 0], 'x', r, undefined, false);
  for (const s of SIDES) k.add(o, new THREE.CylinderGeometry(r * 0.76, r * 0.76, 0.004, 36), k.mat('frame'), 0, s * 0.008, 0);
  k.add(o, new THREE.CylinderGeometry(r * 0.24, r * 0.24, 0.036, 24), k.mat('steel'));
  for (let i = 0; i < 3; i++) { const t = i * Math.PI * 2 / 3; k.add(o, new THREE.CylinderGeometry(0.006, 0.006, 0.026, 12), k.mat('steel'), Math.cos(t) * r * 0.52, 0, Math.sin(t) * r * 0.52); }
}

/** Жим вверх: рычаги идут от задней стойки башни по бокам от человека, впереди загнуты внутрь — это рукояти. */
export function shoulderpress(k: Kit, g: ShoulderPress) {
  const { group, box, bar, tube, handle, mat } = k, [ya, za] = g.axle, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  const a = g.seat.tilt * DEG, yb = ya + 0.33, rc = 0.12, x = 0.056, out = g.half + 0.125;
  const nose = g.seat.z - g.seat.back * Math.cos(a) - g.seat.thick * Math.sin(a) - 0.045;
  const base = station(k, g.seat, { beam: yb, nose, count: 14, picked: 5 });
  box(group, R, POST + 0.006, 0.086, 0.014, 0, yb, nose + 0.004, 0.006);
  // ось в подшипниках на задней стойке
  for (const s of SIDES) bar(group, F, [s * 0.034, ya, za], [s * 0.044, ya, za], 0.046, 32);
  box(group, F, POST + 0.012, 0.13, POST + 0.012, 0, ya, za, 0.008);
  // трос: от заднего края кулачка вверх, через два ролика над балкой и вниз к грузу
  const yp = yb + 0.04 + 0.024 + WHEEL + 0.008, front = base.zs - WHEEL, rear = za - rc + WHEEL;
  box(group, F, 0.075, 0.024, front - rear + 0.1, 0, yb + 0.052, (front + rear) / 2, 0.005);
  const drops = SIDES.map((s) => {
    for (const z of [front, rear]) {
      const o = k.pulley(group, [s * x, yp, z], 'x', WHEEL, undefined, false);
      k.add(o, new THREE.CylinderGeometry(0.008, 0.008, 0.044, 16), S);
      box(group, F, 0.005, WHEEL + 0.045, 0.034, s * (x - 0.0155), yp - WHEEL / 2 - 0.012, z, 0.002);
    }
    k.still(group, [s * x, ya, za - rc], [s * x, yp, za - rc]);
    k.still(group, [s * x, yp + WHEEL, rear], [s * x, yp + WHEEL, front]);
    return { c: k.cable(group), x: s * x };
  });
  const lift = (h: number) => { base.pack.lift(h); for (const d of drops) d.c.set(V(d.x, yp, base.zs), V(d.x, base.yoke + h, base.zs)); };

  const o = new THREE.Group();
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  bar(o, S, [-out, 0, 0], [out, 0, 0], 0.0165);
  for (const s of SIDES) {
    const Fs = mat('frame', s), Rs = mat('rubber', s); // сбоку ближний рычаг тает и не закрывает голову, а рукоять остаётся
    cam(k, o, s * x, rc);
    bar(o, Fs, [s * (out - 0.036), 0, 0], [s * (out + 0.034), 0, 0], 0.036, 32);
    bar(o, Rs, [s * (out + 0.034), 0, 0], [s * (out + 0.04), 0, 0], 0.028, 28);
    tube(o, Fs, [[s * out, 0, 0.01], [s * out, 0, g.arm], [s * (g.half + 0.066), 0, g.arm]], 0.0205, 0.075, 22);
    // рукоять поперёк тела и накладка на самом рычаге — для хвата ладонями друг к другу
    bar(o, S, [s * (g.half - 0.078), 0, g.arm], [s * (g.half + 0.07), 0, g.arm], g.r * 0.8, 20);
    handle(o, [s * (g.half - 0.066), 0, g.arm], [s * (g.half + 0.066), 0, g.arm], g.r);
    handle(o, [s * out, 0, g.arm - 0.22], [s * out, 0, g.arm - 0.09], 0.0235, s);
  }
  k.poses.push(({ lever: t = g.from }) => { o.rotation.x = -t; lift(0.012 + rc * (t - g.from)); });
  k.reach.push(({ lever: t = g.from }) => SIDES.flatMap((s) => [V(s * (out + 0.04), ya, za), V(s * (out + 0.02), ya + Math.sin(t) * (g.arm + 0.02), za + Math.cos(t) * (g.arm + 0.02))]));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type StationsGear = ReversePec | ShoulderPress;
export const STATIONS = { reversepec, shoulderpress };
