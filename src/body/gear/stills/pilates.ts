import * as THREE from 'three';
import { SIDES, creased, type Kit, type P3 } from '../kit';

// Снаряды только для неподвижных картинок пилатеса: кольцо, фитбол, ролл, реформер.

/** Семь чисел — точка и поворот. */
type Seven = number[];
const put = (o: THREE.Object3D, v: Seven) => { o.position.set(v[0], v[1], v[2]); if (v.length > 6) o.quaternion.set(v[3], v[4], v[5], v[6]).normalize(); };

/** Кольцо для пилатеса: лежит в своей плоскости xy, мягкие накладки — на концах оси x. a — от середины до обода вдоль x (сжатое меньше), b — вдоль y; at — место и поворот. */
export interface Ring { kind: 'pilring'; a: number; b: number; at: Seven }
function pilring(k: Kit, g: Ring) {
  const o = new THREE.Group();
  put(o, g.at);
  k.group.add(o);
  const flat = (shape: THREE.Shape, depth: number, m: THREE.Material, round: number) => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: depth - round * 2, bevelSize: round, bevelThickness: round, bevelSegments: 3, curveSegments: 72 });
    geo.translate(0, 0, -depth / 2 + round);
    k.add(o, geo, m);
  };
  const hoop = new THREE.Shape().absellipse(0, 0, g.a, g.b, 0, Math.PI * 2, false, 0);
  hoop.holes.push(new THREE.Path().absellipse(0, 0, g.a - 0.007, g.b - 0.007, 0, Math.PI * 2, true, 0));
  flat(hoop, 0.022, k.mat('cord'), 0.0015);
  // накладки: снаружи и изнутри обода
  for (const s of SIDES) {
    const e = 0.34, p = new THREE.Shape(), N = 20, at = (t: number, d: number): [number, number] => [s * (g.a + d) * Math.cos(t), (g.b + d) * Math.sin(t)];
    for (let i = 0; i <= N; i++) { const t = -e + (2 * e * i) / N, q = at(t, 0.012 - 0.006 * (Math.abs(t) / e) ** 4); if (i) p.lineTo(...q); else p.moveTo(...q); }
    for (let i = N; i >= 0; i--) { const t = -e + (2 * e * i) / N; p.lineTo(...at(t, -0.017 + 0.006 * (Math.abs(t) / e) ** 4)); }
    p.closePath();
    flat(p, 0.05, k.mat('rubber'), 0.004);
  }
}

/** Фитбол: r — радиус, at — середина, flat — насколько он просел под весом (1 — круглый). */
export interface Ball { kind: 'pilball'; r: number; at: P3; flat?: number }
function pilball(k: Kit, g: Ball) {
  const o = new THREE.Group(), f = g.flat ?? 1, w = 1 + (1 - f) * 0.45;
  o.position.set(g.at[0], g.at[1], g.at[2]);
  o.scale.set(w, f, w);
  k.group.add(o);
  k.add(o, new THREE.SphereGeometry(g.r, 80, 56), k.mat('frame'));
  // тонкие рёбра-кольца, как на настоящем мяче, ось — поперёк тела
  for (const h of [-0.62, -0.38, -0.13, 0.13, 0.38, 0.62]) { const t = k.add(o, new THREE.TorusGeometry(g.r * Math.cos(h) - 0.0006, 0.0022, 8, 96), k.mat('plate'), g.r * Math.sin(h), 0, 0); t.rotation.y = Math.PI / 2; }
}

/** Ролл: пенный валик радиуса r и длины length; ось — вдоль x (across) или вдоль z; at — середина. */
export interface Roller { kind: 'pilroller'; r: number; length: number; at: P3; across?: boolean }
function pilroller(k: Kit, g: Roller) {
  const o = new THREE.Group(), l = g.length / 2, c = 0.007;
  o.position.set(g.at[0], g.at[1], g.at[2]);
  if (g.across) o.rotation.z = Math.PI / 2; else o.rotation.x = Math.PI / 2;
  k.group.add(o);
  const side = [[0.0001, -l], [g.r - c, -l], [g.r - c * 0.3, -l + c * 0.3], [g.r, -l + c], [g.r, l - c], [g.r - c * 0.3, l - c * 0.3], [g.r - c, l], [0.0001, l]].map(([x, y]) => new THREE.Vector2(x, y));
  k.add(o, creased(new THREE.LatheGeometry(side, 72)), k.mat('frame'));
  for (const s of SIDES) { const t = k.add(o, new THREE.TorusGeometry(g.r * 0.45, 0.002, 8, 48), k.mat('plate'), 0, s * l, 0); t.rotation.x = Math.PI / 2; }
}

/**
 * Реформер. Голова — к −z, перекладина для стоп — со стороны +z. top — верх каретки, from и to — её края по z; rest — передний край плечевых упоров (к тазу), их середина от середины каретки — restX;
 * head — подголовник поднят (угол, °) или лежит; foot — перекладина: [высота, z], r — её радиус; ends — концы рамы по z; rope — середины рукоятей в руках (если петли в руках), иначе петли висят на стойках.
 */
export interface Reformer { kind: 'reformer'; top: number; from: number; to: number; rest: number; restX: number; foot: [number, number]; r: number; ends: [number, number]; hold?: boolean }
function reformer(k: Kit, g: Reformer) {
  const { group, box, bar, tube, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), W = 0.62, x = W / 2, [a, z] = g.ends, rail = g.top - 0.125, long = z - a, mid = (a + z) / 2;
  Object.assign(k.veil, { from: 2, to: 3 });
  // рама на шести ножках
  for (const s of SIDES) {
    box(group, F, 0.045, 0.1, long, s * x, rail - 0.03, mid, 0.01);
    box(group, S, 0.018, 0.012, long - 0.12, s * (x - 0.034), rail - 0.004, mid, 0.003);
    for (const e of [a + 0.05, mid, z - 0.05]) { bar(group, F, [s * x, rail - 0.07, e], [s * x, 0.02, e], 0.022, 20, 0.027); bar(group, R, [s * x, 0, e], [s * x, 0.024, e], 0.028, 20); }
  }
  for (const e of [a + 0.0225, z - 0.0225]) box(group, F, W + 0.045, 0.1, 0.045, 0, rail - 0.03, e, 0.01);
  // пружины между кареткой и концом рамы под перекладиной
  const bay = z - 0.3;
  box(group, F, W - 0.05, 0.03, 0.05, 0, rail - 0.03, bay, 0.006);
  for (const i of [-2, -1, 0, 1, 2]) {
    const p: THREE.Vector3[] = [], l = bay - 0.03 - (g.to - 0.1), n = Math.max(6, Math.round(l / 0.012));
    for (let j = 0; j <= n * 10; j++) { const t = (j / 10) * Math.PI * 2; p.push(new THREE.Vector3(i * 0.09 + 0.013 * Math.cos(t), rail - 0.03 + 0.013 * Math.sin(t), g.to - 0.1 + (l * j) / (n * 10))); }
    k.add(group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n * 10, 0.0022, 6), S);
  }
  // каретка: подушка на доске с колёсами
  const deep = g.to - g.from, c = (g.to + g.from) / 2;
  box(group, mat('pad'), W - 0.06, 0.055, deep, 0, g.top - 0.0275, c, 0.022);
  box(group, F, W - 0.07, 0.022, deep - 0.01, 0, g.top - 0.066, c, 0.005);
  for (const s of SIDES) for (const e of [g.from + 0.1, g.to - 0.1]) { bar(group, R, [s * (x - 0.044), rail + 0.022, e], [s * (x - 0.024), rail + 0.022, e], 0.02, 24); box(group, F, 0.012, 0.04, 0.05, s * (x - 0.05), rail + 0.032, e, 0.003); }
  // плечевые упоры на стойках и подголовник
  for (const s of SIDES) {
    const u = s * g.restX;
    bar(group, S, [u, g.top - 0.03, g.rest - 0.05], [u, g.top + 0.05, g.rest - 0.05], 0.011, 18);
    box(group, mat('pad'), 0.13, 0.135, 0.05, u, g.top + 0.0705, g.rest - 0.025, 0.02);
    box(group, F, 0.1, 0.11, 0.012, u, g.top + 0.066, g.rest - 0.054, 0.004);
  }
  // перекладина для стоп
  const [fy, fz] = g.foot, half = 0.25;
  tube(group, S, [[-x + 0.03, rail + 0.03, fz + 0.1], [-x + 0.03, fy, fz], [x - 0.03, fy, fz], [x - 0.03, rail + 0.03, fz + 0.1]], g.r * 0.8, 0.07, 20);
  bar(group, R, [-half + 0.055, fy, fz], [half - 0.055, fy, fz], g.r, 32);
  for (const s of SIDES) bar(group, F, [s * (x - 0.052), rail + 0.03, fz + 0.1], [s * (x + 0.01), rail + 0.03, fz + 0.1], 0.024, 24);
  // стойки с роликами у головы
  const ph = g.top + 0.2, pz = a + 0.05;
  for (const s of SIDES) {
    bar(group, F, [s * (x - 0.005), rail, pz], [s * (x - 0.005), ph + 0.03, pz], 0.014, 20);
    k.pulley(group, [s * (x - 0.005), ph, pz + 0.045], 'x', 0.03);
    k.still(group, [s * (x - 0.03), ph - 0.03, pz + 0.045], [s * (x - 0.09), g.top - 0.045, g.from]);
    if (g.hold) continue;
    // петли висят на плечевых упорах
    k.still(group, [s * (x - 0.005), ph + 0.03, pz + 0.045], [s * (g.restX + 0.02), g.top + 0.145, g.rest - 0.03]);
    const t = k.add(group, new THREE.TorusGeometry(0.06, 0.007, 10, 40), mat('cord'), s * (g.restX + 0.075), g.top + 0.085, g.rest - 0.028);
    t.scale.set(0.7, 1.1, 1.6);
  }
  if (!g.hold) return;
  // рукояти в кулаках: перекладина, две стропы к кольцу и канат к ролику
  for (const s of SIDES) {
    const o = new THREE.Group(), rope = k.cable(group), straps = [k.cable(group), k.cable(group)];
    o.userData.moving = true;
    group.add(o);
    k.rod(o, R, 0.0145, 0.132, 0);
    for (const e of SIDES) k.rod(o, S, 0.0165, 0.008, e * 0.069);
    k.poses.push(({ grip }) => {
      if (!grip) return;
      const p = grip.p.clone(), q = grip.q.clone();
      if (s > 0) { p.x = -p.x; q.set(q.x, -q.y, -q.z, q.w); }
      o.position.copy(p); o.quaternion.copy(q);
      const wheel = new THREE.Vector3(s * (x - 0.005), ph + 0.03, pz + 0.045), d = wheel.clone().sub(p).normalize(), knot = p.clone().addScaledVector(d, 0.2);
      for (const [i, e] of SIDES.entries()) straps[i].set(new THREE.Vector3(e * 0.069, 0, 0).applyQuaternion(q).add(p), knot);
      rope.set(knot, wheel);
    });
  }
}

/** Подушка под голову: at — середина низа, size — размеры. */
export interface Pillow { kind: 'pilpillow'; at: P3; size: P3 }
function pilpillow(k: Kit, g: Pillow) { k.box(k.group, k.mat('frame'), g.size[0], g.size[1], g.size[2], g.at[0], g.at[1] + g.size[1] / 2, g.at[2], 0.036); }

/** Коврик, который лежит где угодно: ширина — вдоль x, длина — вдоль z, at — середина [x, z]. */
export interface Rug { kind: 'pilmat'; width: number; length: number; at: [number, number] }
function pilmat(k: Kit, g: Rug) { k.box(k.group, k.mat('pad'), g.width, 0.012, g.length, g.at[0], 0.006, g.at[1], 0.004); }

export const GEAR = { pilpillow, pilmat, pilring, pilball, pilroller, reformer };
