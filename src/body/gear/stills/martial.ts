import * as THREE from 'three';
import type { Kit, Pose, Sample } from '../kit';

// Снаряды единоборств для неподвижных картинок: мешок, перчатки, лапы, скоростная груша, эспандер с рукоятями, борцовский манекен.
// Из '../kit' берутся только типы: форму перчатки читает и расчёт (scripts/moves/lib/still-martial.mjs).

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
type P3 = [number, number, number];

/** Боксёрский мешок: at — где его ось, r — радиус, y — низ и верх, hook — высота крепления к потолку. */
export interface Bag { kind: 'heavybag'; at: [number, number]; r: number; y: [number, number]; hook: number }
export const heavybag = (k: Kit, g: Bag) => {
  const o = new THREE.Group(), [lo, hi] = g.y, R = 0.05, pad = k.mat('pad'), S = k.mat('steel'), n = 10;
  o.position.set(g.at[0], 0, g.at[1]);
  k.group.add(o);
  const round = (top: boolean) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI / 2, c = g.r - R + R * (top ? Math.cos(a) : Math.sin(a)), h = R * (top ? Math.sin(a) : 1 - Math.cos(a)); return new THREE.Vector2(c, top ? hi - R + h : lo + h); });
  k.add(o, new THREE.LatheGeometry([new THREE.Vector2(0, lo), ...round(false), ...round(true), new THREE.Vector2(0, hi)], 56), pad);
  // швы и пояса
  for (const y of [lo + 0.13, hi - 0.13]) k.bar(o, k.mat('rubber'), [0, y - 0.022, 0], [0, y + 0.022, 0], g.r + 0.0025, 56);
  const top = hi + (g.hook - hi) * 0.55;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2, d = V(Math.cos(a), 0, Math.sin(a)), from = d.clone().multiplyScalar(g.r + 0.004).setY(hi - 0.13), eye = d.clone().multiplyScalar(g.r - 0.012).setY(hi + 0.02);
    k.bar(o, k.mat('rubber'), from, eye, 0.011, 10);
    chain(k, o, eye, V(0, top, 0), S);
  }
  k.add(o, new THREE.TorusGeometry(0.024, 0.006, 12, 28), S, 0, top + 0.016, 0);
  k.bar(o, S, [0, top + 0.03, 0], [0, top + 0.09, 0], 0.014, 18);
  chain(k, o, V(0, top + 0.09, 0), V(0, g.hook - 0.035, 0), S);
  k.box(o, k.mat('frame'), 0.24, 0.035, 0.24, 0, g.hook, 0, 0.006);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.bar(o, S, [x * 0.09, g.hook - 0.024, z * 0.09], [x * 0.09, g.hook - 0.016, z * 0.09], 0.011, 6);
};
/** Цепь: звенья через одно повёрнуты на четверть оборота. */
function chain(k: Kit, to: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, m: THREE.Material) {
  const d = b.clone().sub(a), len = d.length(), n = Math.max(2, Math.round(len / 0.03)), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1), d.clone().normalize());
  for (let i = 0; i < n; i++) {
    const t = k.add(to, new THREE.TorusGeometry(0.0115, 0.0032, 7, 16), m);
    t.scale.y = (len / n / 2 + 0.003) / 0.0115;
    t.position.copy(a).addScaledVector(d, (i + 0.5) / n);
    t.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1), (i % 2) * Math.PI / 2));
  }
}

/**
 * Перчатка в осях рукояти правой руки: x — от большого пальца к мизинцу, y — от тыла кисти к ладони, z — к костяшкам.
 * Кулак занимает x ±0,052, y −0,036…0,03, z −0,076…0,03; запястье — в WRIST.
 */
const WRIST = V(0.027, -0.018, -0.071), CUFF = V(0.056, -0.008, -0.2);
const GLOVE = { c: [0.002, 0.004, 0.012] as P3, r: [0.066, 0.06, 0.074] as P3 };
/** Точка перчатки: направление u (единичное) → место на её поверхности. */
export const glovePoint = (u: THREE.Vector3) => {
  const p = 2.7, m = (Math.abs(u.x) ** p + Math.abs(u.y) ** p + Math.abs(u.z) ** p) ** (-1 / p), [cx, cy, cz] = GLOVE.c, [a, b, c] = GLOVE.r;
  return V(cx + u.x * m * a, cy + u.y * m * b, cz + u.z * m * c);
};
const shell = (at: (u: THREE.Vector3) => THREE.Vector3) => {
  const g = new THREE.SphereGeometry(1, 48, 32), p = g.attributes.position, u = V();
  for (let i = 0; i < p.count; i++) { at(u.fromBufferAttribute(p, i).normalize()).toArray(p.array, i * 3); }
  g.computeVertexNormals();
  return g;
};
const put = (o: THREE.Object3D, s: Sample, side: -1 | 1) => {
  const g = (side < 0 ? s.grip : s.gripL ?? s.grip) as Pose;
  o.position.set(side < 0 ? g.p.x : -g.p.x, g.p.y, g.p.z);
  o.quaternion.set(g.q.x, side < 0 ? g.q.y : -g.q.y, side < 0 ? g.q.z : -g.q.z, g.q.w);
};
/** Снаряд, который держит рука: рисуется для правой, для левой отражается. */
function held(k: Kit, only: string | undefined, draw: (o: THREE.Group) => void) {
  for (const side of [-1, 1] as const) {
    if (only && only !== (side < 0 ? 'r' : 'l')) continue;
    const o = new THREE.Group(), own = new THREE.Group();
    o.userData.moving = true;
    if (side > 0) own.scale.x = -1;
    draw(own);
    o.add(own);
    k.group.add(o);
    k.poses.push((s) => put(o, s, side));
    k.reach.push((s) => [((side < 0 ? s.grip : s.gripL ?? s.grip) as Pose).p.clone().setX((side < 0 ? 1 : -1) * ((side < 0 ? s.grip : s.gripL ?? s.grip) as Pose).p.x)]);
  }
}
export interface Gloves { kind: 'boxgloves'; only?: 'r' | 'l' }
export const boxgloves = (k: Kit, g: Gloves) => held(k, g.only, (o) => {
  const M = k.mat('frame'), R = k.mat('rubber');
  k.add(o, shell(glovePoint), M);
  // большой палец лежит сбоку, вдоль кулака
  const thumb = k.add(o, new THREE.CapsuleGeometry(0.0225, 0.05, 12, 24), M, -0.056, 0.036, 0.006);
  thumb.quaternion.setFromUnitVectors(V(0, 1), V(0.18, 0.1, 1).normalize());
  // манжета
  const mid = WRIST.clone().lerp(CUFF, 0.12), from = V(0.012, -0.004, -0.03);
  k.bar(o, M, from, mid, 0.05, 36, 0.046);
  k.bar(o, M, mid, CUFF, 0.046, 36, 0.05);
  k.bar(o, R, mid.clone().lerp(CUFF, 0.22), mid.clone().lerp(CUFF, 0.62), 0.0492, 36, 0.0502);
});

/** Лапа тренера: at — середина ударной стороны, face — куда она смотрит, up — где у неё верх (пальцы). */
export interface Mitts { kind: 'mitts'; list: { at: P3; face: P3; up: P3 }[] }
export const mitts = (k: Kit, g: Mitts) => {
  for (const m of g.list) {
    const o = new THREE.Group(), z = V(...m.face).normalize(), y = V(...m.up).addScaledVector(z, -V(...m.up).dot(z)).normalize();
    o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
    o.position.set(...m.at);
    k.group.add(o);
    const pad = (r: number, a: number, b: number, mat: THREE.Material, bulge = 0.012) => {
      const pts = [new THREE.Vector2(0, a), new THREE.Vector2(r - bulge, a), ...Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * Math.PI - Math.PI / 2; return new THREE.Vector2(r - bulge + bulge * Math.cos(t), (a + b) / 2 + (Math.sin(t) * (b - a)) / 2); }), new THREE.Vector2(0, b)];
      const e = k.add(o, new THREE.LatheGeometry(pts, 48), mat);
      e.rotation.x = Math.PI / 2;
      e.scale.x = 0.86;
      return e;
    };
    pad(0.125, -0.052, 0, k.mat('pad'), 0.024);
    pad(0.05, -0.003, 0.0025, k.mat('plate'), 0.002);
    // карман для кисти сзади и манжета
    const back = k.add(o, new THREE.SphereGeometry(1, 36, 24), k.mat('rubber'), 0, -0.004, -0.05);
    back.scale.set(0.072, 0.088, 0.036);
    k.bar(o, k.mat('rubber'), [0, -0.05, -0.054], [0, -0.17, -0.064], 0.036, 30, 0.042);
    k.bar(o, k.mat('pad'), [0, -0.1, -0.058], [0, -0.14, -0.0615], 0.0405, 30, 0.0425);
  }
};

/** Скоростная груша: at — вертлюг под площадкой [x, y, z], swing — на сколько груша отклонена от человека, °; back — где стойка по z. */
export interface SpeedBag { kind: 'speedbag'; at: P3; swing: number; back: number }
export const SPEED = { stem: 0.05, length: 0.27, r: 0.095 };
export const speedbag = (k: Kit, g: SpeedBag) => {
  const [x, y, z] = g.at, o = new THREE.Group(), F = k.mat('frame'), S = k.mat('steel');
  // площадка: толстый деревянный круг
  k.bar(k.group, k.mat('plate'), [x, y + 0.03, z], [x, y + 0.075, z], 0.31, 72);
  k.bar(k.group, k.mat('rubber'), [x, y + 0.036, z], [x, y + 0.069, z], 0.3125, 72);
  k.bar(k.group, S, [x, y + 0.004, z], [x, y + 0.031, z], 0.034, 28);
  k.add(k.group, new THREE.SphereGeometry(0.014, 20, 14), S, x, y, z);
  o.position.set(x, y, z);
  o.rotation.x = -(g.swing * Math.PI) / 180;
  k.group.add(o);
  k.bar(o, S, [0, 0, 0], [0, -SPEED.stem, 0], 0.006, 12);
  const n = 40, pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, w = t < 0.62 ? 0.17 + 0.83 * Math.sin((t / 0.62) * Math.PI / 2) ** 1.5 : Math.sqrt(Math.max(0, 1 - ((t - 0.62) / 0.38) ** 2));
    return new THREE.Vector2(i === n ? 0 : SPEED.r * w, -SPEED.stem - t * SPEED.length);
  });
  k.add(o, new THREE.LatheGeometry([new THREE.Vector2(0, -SPEED.stem), ...pts].reverse(), 48), k.mat('pad'));
  k.bar(o, k.mat('rubber'), [0, -SPEED.stem + 0.006, 0], [0, -SPEED.stem - 0.012, 0], 0.017, 24);
  // стойка: колонна позади груши, плечо к площадке и основание
  const c = g.back;
  k.beam(k.group, F, [x, 0.06, c], [x, y + 0.2, c], 0.07, 0.07);
  k.beam(k.group, F, [x, y + 0.11, c], [x, y + 0.11, z - 0.12], 0.06, 0.06);
  k.beam(k.group, F, [x, y - 0.25, c], [x, y + 0.09, c + (z - c) * 0.42], 0.045, 0.045);
  k.beam(k.group, F, [x - 0.38, 0.05, c], [x + 0.38, 0.05, c], 0.07, 0.05);
  k.beam(k.group, F, [x, 0.05, c + 0.3], [x, 0.05, c - 0.42], 0.07, 0.05);
  k.feet(k.group, [[x - 0.38, 0, c], [x + 0.38, 0, c], [x, 0, c + 0.3]], 0.09, 0.09);
};

/** Трубчатый эспандер: шнур по точкам от крепления до кулака и рукоять с петлёй в кулаке. */
export interface Tube { kind: 'tubes'; lines: P3[][]; r: number; only?: 'r' | 'l' }
export const tubes = (k: Kit, g: Tube) => {
  for (const l of g.lines) k.add(k.group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.map((p) => V(...p)), false, 'centripetal'), 90, g.r, 14), k.mat('cord'));
};
/** Рукоять эспандера в кулаке: палочка и лямки, которые сходятся за кулаком у запястья. */
export interface TubeGrip { kind: 'tubegrip'; r: number; tail: P3 }
export const tubegrip = (k: Kit, g: TubeGrip) => held(k, undefined, (o) => {
  k.bar(o, k.mat('rubber'), [-0.062, 0, 0], [0.062, 0, 0], g.r, 26);
  for (const x of [-1, 1]) { k.bar(o, k.mat('steel'), [x * 0.062, 0, 0], [x * 0.068, 0, 0], g.r * 1.15, 24); k.tube(o, k.mat('cord'), [[x * 0.065, 0, 0], [x * 0.062, g.tail[1] * 0.7, g.tail[2] * 0.45], g.tail], 0.0055, 0.03, 10); }
  k.add(o, new THREE.SphereGeometry(0.011, 18, 12), k.mat('steel'), ...g.tail);
});

/** Борцовский манекен: суставы по точкам; каждая часть — валик [от, до, радиус у начала, радиус у конца]. */
export interface Dummy { kind: 'dummy'; parts: [P3, P3, number, number][]; head: [number, number, number, number]; belt?: [P3, P3, number][]; /** Напольный тренажёр-торс: ось подставки по x и z и высота, на которой она входит в торс. */ base?: P3 }
export const dummy = (k: Kit, g: Dummy) => {
  const M = k.mat('pad');
  for (const [a, b, r, q] of g.parts) {
    k.bar(k.group, M, a, b, r, 40, q);
    k.add(k.group, new THREE.SphereGeometry(r, 36, 24), M, ...a);
    k.add(k.group, new THREE.SphereGeometry(q, 36, 24), M, ...b);
  }
  const [x, y, z, r] = g.head;
  k.add(k.group, new THREE.SphereGeometry(r, 40, 28), M, x, y, z);
  for (const [a, b, r2] of g.belt ?? []) k.bar(k.group, k.mat('frame'), a, b, r2, 44);
  if (g.base) {
    const [bx, by, bz] = g.base, tub = [[0, 0], [0.25, 0], [0.275, 0.03], [0.275, 0.3], [0.25, 0.36], [0.09, 0.4], [0, 0.4]].map(([a, h]) => new THREE.Vector2(a, h));
    const e = k.add(k.group, new THREE.LatheGeometry(tub, 56), k.mat('rubber'), bx, 0, bz);
    e.geometry.computeVertexNormals();
    k.bar(k.group, k.mat('steel'), [bx, 0.38, bz], [bx, by, bz], 0.034, 30);
    k.bar(k.group, k.mat('frame'), [bx, 0.4, bz], [bx, 0.47, bz], 0.05, 30);
  }
};

export const GEAR = { heavybag, boxgloves, mitts, speedbag, tubes, tubegrip, dummy };
