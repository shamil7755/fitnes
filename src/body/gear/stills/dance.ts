import * as THREE from 'three';
import { SIDES, creased, type Kit } from '../kit';

// Снаряды неподвижных картинок: барре, степ, тумбы, барьеры, конусы, медбол, покрышка с кувалдой, линия старта. Всё стоит на месте.
type V3 = [number, number, number];

/** Балетный станок: x — где стоит, вдоль z; high и low — высота двух жердей, r — их радиус, half — половина длины. */
function dancebarre(k: Kit, g: { x: number; z: number; high: number; low: number; r: number; half: number }) {
  const F = k.mat('frame'), S = k.mat('steel'), R = k.mat('rubber');
  for (const y of [g.high, g.low]) {
    k.bar(k.group, S, [g.x, y, g.z - g.half], [g.x, y, g.z + g.half], g.r, 28);
    for (const s of SIDES) k.bar(k.group, R, [g.x, y, g.z + s * g.half], [g.x, y, g.z + s * (g.half + 0.02)], g.r * 1.15, 28);
  }
  for (const s of SIDES) {
    const z = g.z + s * (g.half - 0.16), x = g.x + g.r + 0.022;
    k.bar(k.group, F, [x, 0.04, z], [x, g.high + 0.03, z], 0.022, 24);
    k.add(k.group, new THREE.SphereGeometry(0.022, 24, 16), F, x, g.high + 0.03, z);
    for (const y of [g.high, g.low]) k.bar(k.group, F, [x, y, z], [g.x, y, z], g.r * 0.8, 20);
    k.beam(k.group, F, [x - 0.2, 0.035, z], [x + 0.26, 0.035, z], 0.06, 0.03, 0.008);
    for (const e of [-0.19, 0.25]) k.box(k.group, R, 0.05, 0.024, 0.07, x + e, 0.012, z, 0.008);
  }
}
/** Степ-платформа: середина верха at [x, z], top — высота, w — вдоль x, d — вдоль z. */
function dancestep(k: Kit, g: { at: [number, number]; top: number; w: number; d: number }) {
  const [x, z] = g.at, R = k.mat('rubber'), F = k.mat('frame');
  k.box(k.group, R, g.w - 0.03, 0.02, g.d - 0.03, x, g.top - 0.01, z, 0.009);
  k.box(k.group, F, g.w, 0.055, g.d, x, g.top - 0.012 - 0.0275, z, 0.026);
  for (let i = 0; i < 9; i++) k.box(k.group, k.mat('plate'), g.w - 0.14, 0.004, 0.008, x, g.top - 0.001, z - g.d / 2 + 0.05 + (i * (g.d - 0.1)) / 8, 0.0015);
  for (const s of SIDES) { const h = g.top - 0.06; k.box(k.group, k.mat('pad'), 0.2, h, g.d - 0.03, x + s * (g.w / 2 - 0.12), h / 2, z, 0.02); }
}
/** Тумба для прыжков: ящик с прорезями-ручками. */
function dancebox(k: Kit, g: { at: [number, number]; top: number; w: number; d: number }) {
  const [x, z] = g.at, o = new THREE.Group();
  o.position.set(x, 0, z);
  k.group.add(o);
  k.box(o, k.mat('frame'), g.w, g.top - 0.02, g.d, 0, (g.top - 0.02) / 2, 0, 0.01);
  k.box(o, k.mat('rubber'), g.w + 0.004, 0.02, g.d + 0.004, 0, g.top - 0.01, 0, 0.008);
  const y = g.top * 0.68;
  for (const s of SIDES) {
    k.box(o, k.mat('rubber'), 0.12, 0.034, 0.006, 0, y, s * g.d / 2, 0.0028);
    k.box(o, k.mat('rubber'), 0.006, 0.034, 0.12, s * g.w / 2, y, 0, 0.0028);
  }
}
/** Барьеры в ряд: z — где стоят, top — высота планки, half — половина ширины. */
function dancehurdles(k: Kit, g: { z: number[]; top: number; half: number }) {
  for (const z of g.z) {
    k.bar(k.group, k.mat('steel'), [-g.half, g.top - 0.014, z], [g.half, g.top - 0.014, z], 0.014, 24);
    for (const s of SIDES) {
      k.bar(k.group, k.mat('frame'), [s * g.half, 0.02, z], [s * g.half, g.top, z], 0.014, 20);
      k.beam(k.group, k.mat('rubber'), [s * g.half, 0.016, z - 0.16], [s * g.half, 0.016, z + 0.16], 0.04, 0.032, 0.012);
    }
  }
}
/** Конусы в ряд: top — высота. */
function dancecones(k: Kit, g: { z: number[]; top: number }) {
  const h = g.top;
  for (const z of g.z) {
    k.box(k.group, k.mat('rubber'), h * 0.86, 0.018, h * 0.86, 0, 0.009, z, 0.008);
    k.add(k.group, new THREE.CylinderGeometry(h * 0.075, h * 0.32, h - 0.018, 40), k.mat('frame'), 0, 0.018 + (h - 0.018) / 2, z);
    const t = 0.52, r = h * (0.32 - 0.245 * t);
    k.add(k.group, new THREE.CylinderGeometry(r - h * 0.022, r + h * 0.022, h * 0.17, 40), k.mat('steel'), 0, 0.018 + (h - 0.018) * t, z).scale.set(1.03, 1, 1.03);
  }
}
/** Медбол: at — середина, r — радиус. */
function danceball(k: Kit, g: { at: V3; r: number }) {
  const o = new THREE.Group();
  o.position.set(...g.at);
  o.rotation.set(0.5, 0.4, 0.3);
  k.group.add(o);
  k.add(o, new THREE.SphereGeometry(g.r, 56, 40), k.mat('frame'));
  for (const a of [0, 1, 2]) { const m = k.add(o, new THREE.TorusGeometry(g.r * 0.9985, 0.0035, 10, 80), k.mat('rubber')); m.rotation.set(a === 1 ? Math.PI / 2 : 0, a === 2 ? Math.PI / 2 : 0, 0); }
}
/** Покрышка плашмя: r — внешний радиус, h — ширина. */
function dancetire(k: Kit, g: { at: [number, number]; r: number; h: number }) {
  const { r, h } = g, R = k.mat('rubber'), o = new THREE.Group();
  o.position.set(g.at[0], 0, g.at[1]);
  k.group.add(o);
  const p = [[0.56, 0.12], [0.6, 0.03], [0.78, 0], [0.94, 0.02], [0.985, 0.1], [0.985, 0.9], [0.94, 0.98], [0.78, 1], [0.6, 0.97], [0.56, 0.88], [0.62, 0.8], [0.8, 0.74], [0.8, 0.26], [0.62, 0.2], [0.56, 0.12]].map(([a, b]) => new THREE.Vector2(a * r, b * h));
  k.add(o, creased(new THREE.LatheGeometry(p, 72)), R);
  // грунтозацепы
  for (let i = 0; i < 26; i++) for (const s of SIDES) {
    const a = ((i + (s > 0 ? 0.5 : 0)) / 26) * Math.PI * 2, b = k.box(o, k.mat('pad'), 0.05, h * 0.47, 0.03, Math.cos(a) * r * 0.985, h * (0.5 + s * 0.24), Math.sin(a) * r * 0.985, 0.008);
    b.rotation.set(0, -a, 0); b.rotateX(s * 0.45);
  }
}
/** Кувалда: from — конец рукояти, to — середина бойка; face — куда смотрит боёк. */
function dancesledge(k: Kit, g: { from: V3; to: V3; face: V3; r: number }) {
  const a = new THREE.Vector3(...g.from), b = new THREE.Vector3(...g.to), d = b.clone().sub(a).normalize(), f = new THREE.Vector3(...g.face);
  f.addScaledVector(d, -f.dot(d)).normalize();
  k.bar(k.group, k.mat('frame'), a, b, g.r, 24);
  k.bar(k.group, k.mat('rubber'), a, a.clone().addScaledVector(d, 0.02), g.r * 1.25, 24);
  const p = (v: number) => b.clone().addScaledVector(f, v);
  k.bar(k.group, k.mat('steel'), p(-0.06), p(0.06), 0.034, 32);
  for (const s of SIDES) k.bar(k.group, k.mat('steel'), p(s * 0.055), p(s * 0.09), 0.041, 32, 0.036);
  k.bar(k.group, k.mat('steel'), b.clone().addScaledVector(d, 0.03), b.clone().addScaledVector(d, 0.04), 0.02, 20);
}
/** Беговая дорожка с линией старта: line — где линия по z. */
function dancetrack(k: Kit, g: { from: number; to: number; half: number; line: number; top: number }) {
  const L = g.to - g.from;
  k.box(k.group, k.mat('pad'), g.half * 2, g.top, L, 0, g.top / 2, (g.from + g.to) / 2, 0.006);
  const put = (w: number, d: number, x: number, z: number) => k.box(k.group, k.mat('steel'), w, 0.003, d, x, g.top, z, 0.001);
  put(g.half * 2 - 0.04, 0.05, 0, g.line);
  for (const s of SIDES) put(0.04, L - 0.02, s * (g.half - 0.04), (g.from + g.to) / 2);
}
export const GEAR = { dancebarre, dancestep, dancebox, dancehurdles, dancecones, danceball, dancetire, dancesledge, dancetrack };
