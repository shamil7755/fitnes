import * as THREE from 'three';
import type { Kit, P3 } from '../kit';

// Снаряды неподвижных картинок: растяжка, вторая часть — массажный ролик, фитбол, стул, ремень.

const V = (p: P3) => new THREE.Vector3(...p);

/** Массажный ролик: at — середина, dir — куда смотрит его ось, r — радиус, length — длина. */
interface Roller { kind: 'sbroller'; at: P3; dir: P3; r: number; length: number }
function sbroller(k: Kit, g: Roller) {
  const c = V(g.at), d = V(g.dir).normalize(), h = g.length / 2, m = k.mat('plate'), at = (t: number) => c.clone().addScaledVector(d, t);
  k.bar(k.group, m, at(-h), at(h), g.r - 0.004, 72);
  // пояса с канавками между ними: так видно, что это ролик, а не труба
  const n = Math.round(g.length / 0.062), step = g.length / n;
  for (let i = 0; i < n; i++) k.bar(k.group, m, at(-h + i * step + 0.004), at(-h + (i + 1) * step - 0.004), g.r, 72);
  for (const s of [-1, 1]) k.bar(k.group, k.mat('rubber'), at(s * h), at(s * (h + 0.0015)), g.r * 0.62, 48);
}

/** Фитбол: at — середина, r — радиус; flat — на сколько он осел под весом, м. */
interface GymBall { kind: 'sbball'; at: P3; r: number; flat?: number }
function sbball(k: Kit, g: GymBall) {
  const o = new THREE.Group(), q = 1 - (g.flat ?? 0) / g.r;
  o.position.set(...g.at);
  o.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q));
  k.group.add(o);
  k.add(o, new THREE.SphereGeometry(g.r, 72, 48), k.mat('plate'));
  // тонкие рёбра вокруг мяча
  for (let i = -4; i <= 4; i++) { const a = (i * 13 * Math.PI) / 180, t = k.add(o, new THREE.TorusGeometry(g.r * Math.cos(a), 0.0022, 8, 96), k.mat('frame'), 0, g.r * Math.sin(a), 0); t.rotation.x = Math.PI / 2; }
}

/** Стул со спинкой: at — середина сиденья [x, z], turn — куда смотрит сидящий, ° (0 — вперёд), top — высота сиденья, back — высота спинки. */
interface Chair { kind: 'sbchair'; at: [number, number]; turn?: number; top: number; back: number; width?: number; depth?: number }
function sbchair(k: Kit, g: Chair) {
  const o = new THREE.Group(), w = g.width ?? 0.42, d = g.depth ?? 0.4, f = k.mat('frame'), x = w / 2 - 0.022, z = d / 2 - 0.022;
  o.position.set(g.at[0], 0, g.at[1]);
  o.rotation.y = ((g.turn ?? 0) * Math.PI) / 180;
  k.group.add(o);
  k.box(o, k.mat('pad'), w, 0.035, d, 0, g.top - 0.0175, 0, 0.014);
  k.box(o, f, w - 0.03, 0.04, d - 0.03, 0, g.top - 0.055, 0, 0.006);
  for (const s of [-1, 1]) {
    k.beam(o, f, [s * x, 0, z], [s * x, g.top - 0.03, z], 0.034, 0.034);
    k.beam(o, f, [s * x, 0, -z - 0.03], [s * x, g.top - 0.02, -z], 0.034, 0.034);
    k.beam(o, f, [s * x, g.top - 0.03, -z], [s * x, g.back, -z - 0.05], 0.034, 0.03);
    k.beam(o, f, [s * x, 0.17, z], [s * x, 0.17, -z - 0.02], 0.02, 0.026);
  }
  for (const [y, h] of [[g.back - 0.05, 0.1], [g.top + (g.back - g.top) * 0.45, 0.05]]) { const t = (y - g.top) / (g.back - g.top); k.box(o, f, w - 0.02, h, 0.022, 0, y, -z - 0.05 * t, 0.008); }
}

export const GEAR = { sbroller, sbball, sbchair };
