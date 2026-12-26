import * as THREE from 'three';
import { neckchair } from '../neck3';
import { creased, type Kit } from '../kit';

// Снаряды для картинок «Мобильность»: поручень, стул, ролл, массажный мяч, стол, палка.

type P3 = [number, number, number];
const turned = (k: Kit, at: P3, turn = 0): Kit => { const o = new THREE.Group(); o.position.set(...at); o.rotation.y = turn * Math.PI / 180; k.group.add(o); return { ...k, group: o }; };

/** Поручень на двух стойках: y — высота, r — радиус, half — половина длины; at — середина на полу, turn — поворот, ° (0 — вдоль x). */
function mobrail(k0: Kit, g: { at: P3; turn?: number; y: number; r: number; half: number }) {
  const k = turned(k0, g.at, g.turn), { group, mat } = k, F = mat('frame'), R = mat('rubber');
  k.bar(group, mat('steel'), [-g.half, g.y, 0], [g.half, g.y, 0], g.r, 32);
  for (const s of [-1, 1]) {
    const x = s * (g.half - 0.1);
    k.bar(group, R, [s * g.half, g.y, 0], [s * (g.half + 0.012), g.y, 0], g.r * 1.12, 28);
    k.bar(group, F, [x, 0.03, 0], [x, g.y - g.r * 0.6, 0], 0.017, 24);
    k.bar(group, F, [x - 0.026, g.y, 0], [x + 0.026, g.y, 0], g.r + 0.006, 28);
    k.beam(group, F, [x, 0.028, -0.21], [x, 0.028, 0.21], 0.045, 0.032);
    for (const z of [-0.19, 0.19]) k.box(group, R, 0.052, 0.012, 0.05, x, 0.006, z, 0.004);
  }
}

/** Обычный стул; at — где середина сиденья на полу, turn — поворот, °. */
const mobchair = (k: Kit, g: { at: P3; turn?: number; top: number; half: number; from: number; to: number; thick: number; back: number }) => neckchair(turned(k, g.at, g.turn), { ...g, kind: 'neckchair' });

/** Ролл: at — середина оси, dir — куда смотрит ось. Пена с неглубокими канавками, внутри труба. */
function mobroller(k: Kit, g: { at: P3; dir: P3; r: number; length: number }) {
  const o = new THREE.Group(), h = g.length / 2, d = 0.0025, pts: [number, number][] = [[g.r * 0.62, -h + 0.001], [g.r - 0.006, -h], [g.r, -h + 0.006]], n = Math.round(g.length / 0.075);
  for (let i = 1; i < n; i++) { const y = -h + (g.length * i) / n; pts.push([g.r, y - 0.006], [g.r - d, y - 0.003], [g.r - d, y + 0.003], [g.r, y + 0.006]); }
  pts.push([g.r, h - 0.006], [g.r - 0.006, h], [g.r * 0.62, h - 0.001], [g.r * 0.6, h - 0.03], [g.r * 0.6, -h + 0.03], [g.r * 0.62, -h + 0.001]);
  k.add(o, creased(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 72)), k.mat('pad'));
  o.position.set(...g.at);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...g.dir).normalize());
  k.group.add(o);
}

/** Массажный мяч: at — середина. */
function mobball(k: Kit, g: { at: P3; r: number }) {
  const o = new THREE.Group();
  o.position.set(...g.at);
  o.rotation.set(0.5, 0.2, 0.7);
  k.group.add(o);
  k.add(o, new THREE.SphereGeometry(g.r, 48, 32), k.mat('plate'));
  for (const s of [-1, 1]) { const seam = k.add(o, new THREE.TorusGeometry(g.r * Math.cos(0.42), 0.0016, 8, 56), k.mat('steel'), 0, g.r * Math.sin(0.42) * s, 0); seam.rotation.x = Math.PI / 2; }
}

/** Стол: at — середина на полу, size — ширина (x), высота, глубина (z). */
function mobtable(k0: Kit, g: { at: P3; size: P3 }) {
  const k = turned(k0, g.at), { group, mat } = k, [w, h, d] = g.size, F = mat('frame');
  k.box(group, mat('pad'), w, 0.03, d, 0, h - 0.015, 0, 0.008);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    k.bar(group, F, [x * (w / 2 - 0.05), 0.012, z * (d / 2 - 0.05)], [x * (w / 2 - 0.05), h - 0.03, z * (d / 2 - 0.05)], 0.016, 24);
    k.bar(group, mat('rubber'), [x * (w / 2 - 0.05), 0, z * (d / 2 - 0.05)], [x * (w / 2 - 0.05), 0.02, z * (d / 2 - 0.05)], 0.019, 24);
  }
  for (const z of [-1, 1]) k.box(group, F, w - 0.1, 0.045, 0.018, 0, h - 0.055, z * (d / 2 - 0.05), 0.004);
  for (const x of [-1, 1]) k.box(group, F, 0.018, 0.045, d - 0.1, x * (w / 2 - 0.05), h - 0.055, 0, 0.004);
}

/** Гладкая палка от a до b. */
function mobstick(k: Kit, g: { a: P3; b: P3; r: number }) {
  k.bar(k.group, k.mat('frame'), g.a, g.b, g.r, 32);
  const a = new THREE.Vector3(...g.a), b = new THREE.Vector3(...g.b), d = b.clone().sub(a).normalize();
  k.bar(k.group, k.mat('rubber'), a.clone().addScaledVector(d, -0.004), a.clone().addScaledVector(d, 0.03), g.r + 0.0015, 32);
  k.bar(k.group, k.mat('rubber'), b.clone().addScaledVector(d, 0.004), b.clone().addScaledVector(d, -0.03), g.r + 0.0015, 32);
}

export const GEAR = { mobrail, mobchair, mobroller, mobball, mobtable, mobstick };
