import * as THREE from 'three';
import { hands } from './cable';
import { GRIP_LEN, loaded } from './free';
import { SIDES, corners, place, type Kit, type Sample, type Side } from './kit';
import { kettlebell } from './squats2';
import { stretchchair } from './stretch3';

// Снаряды: тяги гантелей и гирь.

/** Гири в руках: каждая висит под своей рукоятью отвесно, как бы ни повернулась кисть, а на полу стоит. kg — как у kettlebell; only — гиря только в одной руке. */
export interface HungBells { kind: 'dbrbells'; kg: number; only?: 'r' | 'l' }
/** Рюкзак, который держат за верхнюю ручку: висит отвесно, лямками наружу. w, h, d — ширина, высота и толщина, r — радиус ручки. */
export interface HeldPack { kind: 'dbrpack'; w: number; h: number; d: number; r: number }
/** Разборная гантель: plates — блины с одной стороны, кг, r — радиус рукояти, spin — поворот вокруг неё. Держит правая рука. */
export interface LoadedBell { kind: 'dbrheavy'; plates: number[]; r: number; spin?: number }
/** Сложенное полотенце на верхнем крае спинки: at — край [высота, z], tilt — наклон спинки к полу, ° (она спускается вперёд), width — ширина, thick — толщина, front и back — сколько лежит на подушке и свисает сзади. */
export interface EdgeTowel { kind: 'dbrtowel'; at: [number, number]; tilt: number; width: number; thick: number; front: number; back: number }
/** Стул с мягким подголовником: человек стоит за ним. z — верх спинки, height — ось подголовника, half — половина ширины спинки, r — радиус подголовника. */
export interface HeadChair { kind: 'dbrchair'; z: number; height: number; half: number; r: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Лента вдоль точек: side — куда её ширина, w — ширина, t — толщина. Рёбра скруглены, концы закрыты. */
function ribbon(points: THREE.Vector3[], side: THREE.Vector3, w: number, t: number, smooth = 60) {
  const path = new THREE.CatmullRomCurve3(points, false, 'centripetal').getSpacedPoints(smooth), pos: number[] = [], index: number[] = [], ring: [number, number][] = [], r = t / 2, x = side.clone().normalize();
  for (const [s, from] of [[1, -90], [-1, 90]] as const) for (let i = 0; i <= 6; i++) { const a = ((from + i * 30) * Math.PI) / 180; ring.push([s * (w / 2 - r) + r * Math.cos(a), r * Math.sin(a)]); }
  path.forEach((p, i) => {
    const d = path[Math.min(path.length - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]), u = x.clone().addScaledVector(d.normalize(), -x.dot(d)).normalize(), n = d.cross(u).normalize();
    for (const [a, b] of ring) { const v = p.clone().addScaledVector(u, a).addScaledVector(n, b); pos.push(v.x, v.y, v.z); }
  });
  const m = ring.length;
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); index.push(a, b, a + m, b, b + m, a + m); }
  for (const [e, flip] of [[0, true], [path.length - 1, false]] as const) { const c = pos.length / 3; pos.push(path[e].x, path[e].y, path[e].z); for (let j = 0; j < m; j++) { const a = e * m + j, b = e * m + ((j + 1) % m); index.push(...(flip ? [c, b, a] : [c, a, b])); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Поставить снаряд под рукой отвесно: его x — вдоль рукояти, y — вверх. */
function hang(o: THREE.Object3D, s: Sample, side: Side) {
  const h = hands(s)[side < 0 ? 0 : 1], x = h.d.setY(0).normalize();
  if (side > 0) x.negate();
  o.position.copy(h.p);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V(0, 1, 0), x.clone().cross(V(0, 1, 0))));
}

export function dbrbells(k: Kit, g: HungBells) {
  Object.assign(k.veil, { from: 0.88, to: 0.99, min: 0.42 }); // как у гантелей: сбоку ближняя гиря остаётся видна
  for (const side of SIDES) {
    if (g.only && (g.only === 'r') !== (side < 0)) continue;
    const o = new THREE.Group();
    o.userData.moving = true;
    k.group.add(o);
    // та же гиря, что у приседаний, но своя у каждой стороны
    kettlebell({ ...k, group: o, poses: [], reach: [], mat: (name) => k.mat(name, side), badge: (to, geo, draw) => k.badge(to, geo, draw, side) } as Kit, { kind: 'kettlebell', kg: g.kg, hold: 'bell' });
    k.poses.push((s) => hang(o, s, side));
    k.reach.push((s) => { hang(o, s, side); return corners(o); });
  }
}

export function dbrheavy(k: Kit, g: LoadedBell) {
  const hand = new THREE.Group(), o = new THREE.Group(), { rod, mat } = k;
  Object.assign(k.veil, { from: 0.88, to: 0.99, min: 0.5 });
  hand.userData.moving = true;
  k.group.add(hand);
  hand.add(o);
  o.rotation.x = g.spin ?? 0;
  rod(o, mat('knurl', -1), g.r, GRIP_LEN + 0.01, 0);
  loaded({ ...k, poses: [], reach: [], mat: (name) => k.mat(name, -1), badge: (to, geo, draw) => k.badge(to, geo, draw, -1) } as Kit, o, g.plates, GRIP_LEN / 2, g.plates.length * 0.026 + 0.05);
  k.poses.push((s) => place(hand, -1, s));
  k.reach.push((s) => { place(hand, -1, s); return corners(hand); });
}

export function dbrpack(k: Kit, g: HeldPack) {
  const held = new THREE.Group(), o = new THREE.Group(), { box, tube, bar, add, mat } = k, { w, h, d, r } = g, F = mat('frame'), P = mat('pad'), R = mat('rubber'), S = mat('steel'), top = -0.062, y = top - h / 2;
  held.userData.moving = true;
  k.group.add(held);
  held.add(o);
  o.rotation.y = Math.PI; // ось x — вдоль ручки, z — от человека наружу: там спинка с лямками
  bar(o, R, [-0.05, 0, 0], [0.05, 0, 0], r, 26); // мягкая ручка
  tube(o, P, [[-0.075, top - 0.012, 0.0], [-0.066, -0.018, 0], [-0.045, 0, 0], [0.045, 0, 0], [0.066, -0.018, 0], [0.075, top - 0.012, 0]], r * 0.62, 0.02, 16);
  // мешок набит: стенки выпуклые, верх уже низа
  box(o, F, w, h * 0.94, d, 0, y - h * 0.02, 0, 0.055);
  box(o, F, w * 0.86, h * 0.98, d * 0.86, 0, y, 0, 0.055);
  box(o, F, w * 1.04, h * 0.5, d * 1.06, 0, y - h * 0.19, 0, 0.06);
  // молния по верху и боковой карман
  tube(o, R, [[-w * 0.505, y - h * 0.06, -d * 0.16], [-w * 0.46, top - 0.03, -d * 0.16], [w * 0.46, top - 0.03, -d * 0.16], [w * 0.505, y - h * 0.06, -d * 0.16]], 0.0042, 0.06, 10);
  box(o, P, w * 0.8, h * 0.44, 0.05, 0, y - h * 0.2, -d * 0.53, 0.022);
  box(o, R, w * 0.66, 0.007, 0.052, 0, y - h * 0.02, -d * 0.532, 0.003);
  for (const s of SIDES) box(o, P, 0.03, h * 0.34, d * 0.6, s * w * 0.52, y - h * 0.27, 0, 0.014);
  // спинка и две лямки снаружи: от верха, выгибаются и уходят к нижним углам
  box(o, P, w * 0.8, h * 0.86, 0.022, 0, y, d * 0.5, 0.01);
  for (const s of SIDES) {
    const x = (t: number) => s * w * (0.17 + 0.17 * t), line = [[0, -0.03, 0.47], [0.02, 0.0, 0.62], [0.2, 0.0, 0.86], [0.45, 0.04, 0.93], [0.68, 0.18, 0.78], [0.86, 0.6, 0.62], [0.95, 0.9, 0.53]] as const;
    add(o, ribbon(line.map(([a, b, c]) => V(x(b), top - 0.01 - h * a, d * c)), V(1, 0, 0), 0.052, 0.012), P);
    box(o, S, 0.03, 0.022, 0.012, x(0.18), top - 0.01 - h * 0.68, d * 0.8, 0.003);
  }
  k.poses.push((s) => hang(held, s, -1));
  k.reach.push((s) => { hang(held, s, -1); return corners(held); });
}

export function dbrtowel(k: Kit, g: EdgeTowel) {
  const a = (g.tilt * Math.PI) / 180, [y0, z0] = g.at, t = g.thick, d = V(0, -Math.sin(a), Math.cos(a)), n = V(0, Math.cos(a), Math.sin(a)), c = V(0, y0, z0);
  const on = (along: number, up: number) => c.clone().addScaledVector(d, along).addScaledVector(n, up);
  // лежит на подушке, огибает её край и свисает сзади
  const line = [on(g.front, t / 2), on(g.front * 0.6, t / 2), on(g.front * 0.25, t / 2), on(0.012, t / 2 + 0.001), on(-t * 0.55, -0.004), on(-t * 0.75, -0.03)], last = line[line.length - 1];
  for (const e of [0.03, 0.06, 0.09, 0.12].filter((v) => v <= g.back + 0.001)) line.push(V(0, last.y - e, last.z - 0.004));
  k.add(k.group, ribbon(line, V(1, 0, 0), g.width, t, 80), k.mat('cord'));
  for (const s of SIDES) k.add(k.group, ribbon(line.map((p) => p.clone().setX(s * (g.width / 2 - 0.03))), V(1, 0, 0), 0.012, t + 0.0016, 80), k.mat('rubber')); // кайма
}

export function dbrchair(k: Kit, g: HeadChair) {
  stretchchair(k, { kind: 'stretchchair', x: 0, z: g.z, height: g.height, half: g.half, r: 0.0125 });
  const w = g.half - 0.035, e = 0.02;
  // валик на верхней трубе, края скруглены
  const profile = [[0.001, -w], [g.r - e, -w], [g.r - e * 0.3, -w + e * 0.3], [g.r, -w + e], [g.r, w - e], [g.r - e * 0.3, w - e * 0.3], [g.r - e, w], [0.001, w]].map(([x, y]) => new THREE.Vector2(x, y));
  const o = k.add(k.group, new THREE.LatheGeometry(profile, 40), k.mat('pad'), 0, g.height, g.z);
  o.rotation.z = Math.PI / 2;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type DbrowsGear = HungBells | HeldPack | LoadedBell | EdgeTowel | HeadChair;
export const DBROWS = { dbrbells, dbrpack, dbrheavy, dbrtowel, dbrchair };
