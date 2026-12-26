import * as THREE from 'three';
import type { Kit } from '../kit';

// Снаряды циклических видов спорта для неподвижных картинок: вода, доска, колобашка, лыжные палки, резина с рукоятями, рюкзак, склон, велосипед, канаты.
// Всё стоит на месте, поэтому описания — сразу точки в мире (их считает scripts/moves/still-endurance.mjs).

type P3 = [number, number, number];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SIDES = [-1, 1] as const;
const line = (pts: P3[]) => new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'centripetal');

/** Спокойная вода: level — высота поверхности, x и z — от и до, deep — сколько воды видно под поверхностью. */
export interface Water { kind: 'water'; level: number; x: [number, number]; z: [number, number]; deep: number }
export const water = (k: Kit, g: Water) => {
  const [x0, x1] = g.x, [z0, z1] = g.z, nx = 60, nz = 110;
  const wave = (x: number, z: number) => 0.0055 * Math.sin(9 * z + 2.2 * x) + 0.004 * Math.sin(14 * x - 5 * z + 1) + 0.003 * Math.sin(21 * z + 11 * x + 2);
  const top = new THREE.MeshStandardMaterial({ color: 0x6fb4d8, metalness: 0.1, roughness: 0.22, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide });
  const side = new THREE.MeshStandardMaterial({ color: 0x4f97c4, metalness: 0, roughness: 0.6, transparent: true, opacity: 0.11, depthWrite: false, side: THREE.DoubleSide });
  const face = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, g.level, (z0 + z1) / 2), p = face.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, g.level + wave(p.getX(i), p.getZ(i)));
  face.computeVertexNormals();
  const flat = (o: THREE.Mesh, order: number) => { o.castShadow = o.receiveShadow = false; o.renderOrder = order; };
  flat(k.add(k.group, face, top), 3);
  // боковые стенки: от волнистого края вниз
  const wall = (a: [number, number], b: [number, number]) => {
    const n = 60, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; pos.push(x, g.level + wave(x, z), z, x, g.level - g.deep, z); if (i) { const c = i * 2; idx.push(c - 2, c - 1, c, c - 1, c + 1, c); } }
    const w = new THREE.BufferGeometry().setIndex(idx);
    w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    w.computeVertexNormals();
    flat(k.add(k.group, w, side), 2);
  };
  wall([x0, z0], [x1, z0]); wall([x1, z0], [x1, z1]); wall([x1, z1], [x0, z1]); wall([x0, z1], [x0, z0]);
};

/** Доска для плавания: at — середина верха, tilt — передний край поднят, °; w × l × h. */
export interface Board { kind: 'kickboard'; at: P3; tilt: number; w: number; l: number; h: number }
export const kickboard = (k: Kit, g: Board) => {
  const o = new THREE.Group(), r = 0.012, w = g.w / 2 - r, l = g.l / 2 - r, s = new THREE.Shape();
  // спереди — дуга, сзади — прямой край со скруглёнными углами
  s.moveTo(-w + 0.05, -l); s.lineTo(w - 0.05, -l); s.quadraticCurveTo(w, -l, w, -l + 0.05); s.lineTo(w, l - 0.12);
  s.bezierCurveTo(w, l - 0.03, w * 0.55, l, 0, l); s.bezierCurveTo(-w * 0.55, l, -w, l - 0.03, -w, l - 0.12); s.lineTo(-w, -l + 0.05); s.quadraticCurveTo(-w, -l, -w + 0.05, -l);
  const e = new THREE.ExtrudeGeometry(s, { depth: g.h - 2 * r, bevelSize: r, bevelThickness: r, bevelSegments: 4, curveSegments: 24 }).rotateX(Math.PI / 2).translate(0, -r, 0);
  k.add(o, e, k.mat('frame'));
  o.position.set(...g.at); o.rotation.x = (-g.tilt * Math.PI) / 180;
  k.group.add(o);
};

/** Колобашка между бёдрами: at — середина, along — вдоль ног, out — от одной половины к другой; r — радиус половин, l — длина, gap — от середины до оси половины. */
export interface Buoy { kind: 'pullbuoy'; at: P3; along: P3; out: P3; r: number; l: number; gap: number }
export const pullbuoy = (k: Kit, g: Buoy) => {
  const o = new THREE.Group(), y = V(...g.along).normalize(), x = V(...g.out).addScaledVector(y, -V(...g.out).dot(y)).normalize();
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  o.position.set(...g.at);
  k.group.add(o);
  for (const s of SIDES) k.add(o, new THREE.CapsuleGeometry(g.r, g.l - 2 * g.r, 12, 32), k.mat('frame'), 0, 0, s * g.gap);
  k.box(o, k.mat('rubber'), g.r * 0.9, g.l * 0.6, g.gap * 2, 0, 0, 0, 0.008);
};

/** Лыжные палки: top — середина рукояти, tip — наконечник; r — радиус рукояти. */
export interface SkiPoles { kind: 'skipoles'; list: { top: P3; tip: P3 }[]; r: number }
export const skipoles = (k: Kit, g: SkiPoles) => {
  for (const p of g.list) {
    const o = new THREE.Group(), a = V(...p.top), d = a.clone().sub(V(...p.tip)), L = d.length(), R = k.mat('rubber');
    o.position.copy(a); o.quaternion.setFromUnitVectors(V(0, 1), d.normalize());
    k.group.add(o);
    k.bar(o, R, [0, -0.085, 0], [0, 0.062, 0], g.r * 0.92, 24, g.r * 1.06);
    k.add(o, new THREE.SphereGeometry(g.r * 1.3, 24, 16), R, 0, 0.064, 0).scale.y = 0.75;
    k.bar(o, k.mat('frame'), [0, -L + 0.05, 0], [0, -0.085, 0], 0.0062, 20, 0.0085);
    k.bar(o, k.mat('steel'), [0, -L, 0], [0, -L + 0.05, 0], 0.0018, 14, 0.0055);
    // кольцо у наконечника
    k.bar(o, R, [0, -L + 0.05, 0], [0, -L + 0.078, 0], 0.03, 28, 0.009);
  }
};

/** Резина с рукоятями: grips — концы палочки в кулаке и точка, где сходятся лямки; lines — путь шнура; hook — петля на стойке: место и радиус. */
export interface Pulls { kind: 'pulls'; grips: { a: P3; b: P3; tail: P3 }[]; lines: P3[][]; r: number; hook?: { at: P3; r: number } }
export const pulls = (k: Kit, g: Pulls) => {
  const C = k.mat('cord'), S = k.mat('steel');
  for (const h of g.grips) {
    k.bar(k.group, k.mat('rubber'), h.a, h.b, 0.0135, 26);
    for (const e of [h.a, h.b]) k.bar(k.group, k.mat('frame'), e, h.tail, 0.0045, 12);
    for (const e of [h.a, h.b]) k.add(k.group, new THREE.SphereGeometry(0.0145, 20, 14), S, ...e);
    k.add(k.group, new THREE.SphereGeometry(0.011, 18, 12), S, ...h.tail);
  }
  for (const l of g.lines) k.add(k.group, new THREE.TubeGeometry(line(l), 90, g.r, 14), C);
  if (g.hook) {
    const [x, y, z] = g.hook.at;
    k.bar(k.group, k.mat('rubber'), [x, y - 0.02, z], [x, y + 0.02, z], g.hook.r + 0.006, 40);
    k.add(k.group, new THREE.TorusGeometry(0.018, 0.004, 12, 28), S, x, y, z - g.hook.r - 0.02).rotation.y = Math.PI / 2;
  }
};

/** Земля: полоса с наклоном slope ° (вперёд — вверх) через точку (0, 0, 0): width, z — от и до; stones — камни [x, z, размер]. */
export interface Ground { kind: 'trail'; slope: number; width: number; z: [number, number]; stones?: P3[]; thick?: number }
export const trail = (k: Kit, g: Ground) => {
  const o = new THREE.Group(), [z0, z1] = g.z, t = Math.tan((g.slope * Math.PI) / 180), low = t * z0 - (g.thick ?? 0.03), s = new THREE.Shape();
  s.moveTo(z0, low); s.lineTo(z1, low); s.lineTo(z1, t * z1); s.lineTo(z0, t * z0); s.closePath();
  k.group.add(o);
  const e = new THREE.ExtrudeGeometry(s, { depth: g.width, bevelEnabled: false }).translate(0, 0, -g.width / 2).rotateY(-Math.PI / 2);
  k.add(o, e, k.mat('plate'));
  for (const [x, z, r] of g.stones ?? []) {
    const m = k.add(o, new THREE.IcosahedronGeometry(r, 1), k.mat('frame'), x, t * z + r * 0.25, z);
    m.scale.set(1.25, 0.7, 1); m.rotation.set(x * 7, z * 5, 0);
  }
};

/** Полоса ткани: пары точек краёв и наружная нормаль. */
export interface Strip { a: P3; b: P3; n: P3 }
const strip = (pts: Strip[], thick: number) => {
  const P: number[] = [], ring = (s: Strip) => { const a = V(...s.a), b = V(...s.b), n = V(...s.n).multiplyScalar(thick); return [a, b, b.clone().add(n), a.clone().add(n)]; }, r = pts.map(ring);
  const quad = (p: THREE.Vector3, q: THREE.Vector3, u: THREE.Vector3, w: THREE.Vector3) => { for (const v of [p, q, u, p, u, w]) P.push(v.x, v.y, v.z); };
  for (let i = 1; i < r.length; i++) for (let e = 0; e < 4; e++) quad(r[i - 1][e], r[i - 1][(e + 1) % 4], r[i][(e + 1) % 4], r[i][e]);
  const last = r[r.length - 1];
  quad(r[0][3], r[0][2], r[0][1], r[0][0]); quad(last[0], last[1], last[2], last[3]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.computeVertexNormals();
  return geo;
};
/** Рюкзак: at — середина спинки, up — вверх вдоль спины, back — от спины; w × h × d. straps — лямки и пояс. */
export interface Backpack { kind: 'backpack'; at: P3; up: P3; back: P3; w: number; h: number; d: number; straps: Strip[][] }
export const backpack = (k: Kit, g: Backpack) => {
  const o = new THREE.Group(), y = V(...g.up).normalize(), z = V(...g.back).addScaledVector(y, -V(...g.back).dot(y)).normalize(), { w, h, d } = g;
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
  o.position.set(...g.at);
  k.group.add(o);
  const F = k.mat('frame'), P = k.mat('pad'), R = k.mat('rubber'), S = k.mat('steel');
  k.box(o, P, w * 0.86, h * 0.94, 0.03, 0, 0, 0.012, 0.014); // мягкая спинка
  k.box(o, F, w, h, d, 0, 0, d / 2 + 0.018, 0.06);
  k.box(o, F, w * 1.02, 0.1, d * 1.04, 0, h / 2 + 0.012, d / 2 + 0.02, 0.04); // клапан
  k.box(o, P, w * 0.72, h * 0.42, 0.07, 0, -h * 0.16, d + 0.022, 0.03); // карман
  k.box(o, R, w * 0.6, 0.008, 0.074, 0, -h * 0.0, d + 0.0225, 0.003); // молния
  for (const s of SIDES) {
    k.box(o, P, 0.05, h * 0.36, d * 0.62, s * (w / 2 + 0.008), -h * 0.26, d / 2 + 0.02, 0.022);
    k.box(o, R, 0.022, 0.16, 0.008, s * w * 0.27, h / 2 - 0.09, d + 0.026, 0.003); // стяжки клапана
    k.box(o, S, 0.032, 0.022, 0.012, s * w * 0.27, h / 2 - 0.13, d + 0.029, 0.003);
  }
  const roll = k.add(o, new THREE.CapsuleGeometry(0.055, w * 0.86, 12, 32), P, 0, -h / 2 - 0.045, d / 2 + 0.03); // коврик снизу
  roll.rotation.z = Math.PI / 2;
  for (const s of SIDES) { const t = k.add(o, new THREE.TorusGeometry(0.0565, 0.004, 10, 40), R, s * w * 0.27, -h / 2 - 0.045, d / 2 + 0.03); t.rotation.y = Math.PI / 2; }
  for (const l of g.straps) k.add(k.group, strip(l, 0.009), P);
};

/** Канаты: lines — путь каждого от кулака до крепления, tails — короткий конец из кулака; r — радиус; anchor — стойка крепления [z, высота]. */
export interface Ropes { kind: 'battleropes'; lines: P3[][]; r: number; anchor: [number, number] }
export const battleropes = (k: Kit, g: Ropes) => {
  const R = k.mat('rubber'), C = k.mat('cord'), [z, y] = g.anchor;
  for (const l of g.lines) {
    const c = line(l), n = 420, pts = c.getSpacedPoints(n), len = c.getLength(), f = c.computeFrenetFrames(n, false);
    // витой канат: три пряди вокруг общей оси
    for (let s = 0; s < 3; s++) {
      const own = pts.map((p, i) => { const a = (s / 3) * Math.PI * 2 + (i / n) * (len / 0.14) * Math.PI * 2; return p.clone().addScaledVector(f.normals[i], Math.cos(a) * g.r * 0.46).addScaledVector(f.binormals[i], Math.sin(a) * g.r * 0.46); });
      k.add(k.group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(own), n * 2, g.r * 0.56, 10), C);
    }
    const a = V(...l[0]), b = pts[8]; // манжета на конце
    k.bar(k.group, R, a, a.clone().lerp(b, 1), g.r * 1.06, 28);
  }
  k.reach.push(() => [V(-0.36, 1.35, -0.12), V(0.36, 1.35, -0.12)]); // локти не упираются в край кадра
  // якорь: низкая скоба на плите
  k.box(k.group, k.mat('frame'), 0.34, 0.02, 0.24, 0, 0.01, z + 0.03, 0.006);
  k.tube(k.group, k.mat('steel'), [[-0.09, 0.02, z], [-0.09, y + 0.05, z], [0.09, y + 0.05, z], [0.09, 0.02, z]], 0.012, 0.04, 18);
  for (const x of SIDES) for (const e of SIDES) k.bar(k.group, k.mat('steel'), [x * 0.14, 0.02, z + 0.03 + e * 0.09], [x * 0.14, 0.03, z + 0.03 + e * 0.09], 0.012, 6);
};

/** Горный велосипед: slope — наклон дороги, ° (передом вверх, вокруг начала координат); crank — угол правого шатуна от верхней точки, рад; tip — наклон педалей в мире, рад [правая, левая]. */
export const CYCLE = { bb: [0.3, 0] as [number, number], crank: 0.17, pedal: 0.15, top: 0.011, rear: -0.43, front: 0.66, r: 0.345, saddle: [0.9, -0.225] as [number, number], grip: [0.29, 1.03, 0.43] as P3, sweep: 8 };
export interface Cycle { kind: 'cycle'; slope: number; crank: number; tip: [number, number] }
export const cycle = (k: Kit, g: Cycle) => {
  const o = new THREE.Group(), F = k.mat('frame'), S = k.mat('steel'), R = k.mat('rubber'), P = k.mat('pad'), C = CYCLE, a = (g.slope * Math.PI) / 180, [by, bz] = C.bb;
  o.rotation.x = -a;
  k.group.add(o);
  for (const z of [C.rear, C.front]) {
    const w = new THREE.Group();
    w.position.set(0, C.r, z); w.rotation.y = Math.PI / 2;
    o.add(w);
    k.add(w, new THREE.TorusGeometry(C.r - 0.026, 0.026, 18, 96), R);
    for (let i = 0; i < 72; i++) { const t = (i / 72) * Math.PI * 2, b = k.box(w, R, 0.012, 0.012, 0.05, Math.cos(t) * (C.r - 0.004), Math.sin(t) * (C.r - 0.004), 0, 0.002); b.rotation.z = t; }
    k.add(w, new THREE.TorusGeometry(C.r - 0.056, 0.011, 12, 96), S);
    for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2, u = t + (i % 2 ? 0.28 : -0.28), e = (i % 4 < 2 ? 1 : -1) * 0.026; k.bar(w, S, [Math.cos(u) * 0.022, Math.sin(u) * 0.022, e], [Math.cos(t) * (C.r - 0.06), Math.sin(t) * (C.r - 0.06), 0], 0.0013, 6); }
    k.bar(w, F, [0, 0, -0.045], [0, 0, 0.045], 0.02, 28);
    k.bar(w, S, [0, 0, -0.066], [0, 0, 0.066], 0.007, 16);
    k.bar(w, S, [0, 0, -0.0325], [0, 0, -0.0305], 0.078, 48); // тормозной диск
  }
  // рама
  const seat: P3 = [0, 0.7, -0.155], head: P3 = [0, 0.86, 0.36], under: P3 = [0, 0.745, 0.4], bb: P3 = [0, by, bz], axle = C.rear;
  k.bar(o, F, bb, [0, seat[1] + 0.03, seat[2] - 0.011], 0.0175, 28);
  k.bar(o, F, seat, [0, head[1] - 0.03, head[2] + 0.01], 0.018, 28);
  k.bar(o, F, bb, [0, under[1] + 0.015, under[2] - 0.005], 0.0225, 28);
  k.bar(o, F, [0, head[1] + 0.015, head[2] - 0.005], [0, under[1] - 0.015, under[2] + 0.005], 0.025, 30);
  k.bar(o, F, [-0.045, by, bz], [0.045, by, bz], 0.024, 28);
  for (const s of SIDES) {
    k.tube(o, F, [[s * 0.03, by, bz - 0.01], [s * 0.042, by + 0.005, bz - 0.09], [s * 0.058, C.r, axle]], 0.0095, 0.05, 16);
    k.tube(o, F, [[s * 0.012, seat[1], seat[2]], [s * 0.044, seat[1] - 0.06, seat[2] - 0.05], [s * 0.058, C.r, axle]], 0.0085, 0.05, 16);
    // вилка
    k.bar(o, S, [s * 0.056, 0.7, under[2] + 0.02], [s * 0.056, 0.52, 0.52], 0.014, 24);
    k.bar(o, F, [s * 0.056, 0.57, 0.495], [s * 0.056, C.r - 0.01, C.front - 0.02], 0.0205, 26);
    k.bar(o, F, [s * 0.056, C.r - 0.006, C.front - 0.022], [s * 0.06, C.r, C.front], 0.016, 20);
  }
  k.beam(o, F, [-0.072, 0.705, under[2] + 0.02], [0.072, 0.705, under[2] + 0.02], 0.04, 0.045, 0.014);
  // седло
  const [sy, sz] = C.saddle;
  k.bar(o, S, [0, 0.72, -0.162], [0, sy - 0.05, sz + 0.012], 0.0145, 24);
  k.bar(o, R, [0, 0.715, -0.16], [0, 0.735, -0.167], 0.022, 26);
  const cuts: [number, number, number, number][] = [[-0.13, 0.05, -0.006, 0.02], [-0.12, 0.066, 0, 0.034], [-0.09, 0.072, 0.002, 0.042], [-0.05, 0.058, -0.002, 0.042], [-0.01, 0.035, -0.006, 0.036], [0.05, 0.022, -0.008, 0.028], [0.11, 0.018, -0.01, 0.022], [0.135, 0.01, -0.014, 0.012]];
  const pos: number[] = [], idx: number[] = [], n = 28;
  for (const [z, w, t, h] of cuts) for (let i = 0; i < n; i++) { const e = (i / n) * Math.PI * 2; pos.push(w * Math.cos(e), sy + t - h / 2 + (h / 2) * Math.sin(e), sz + z); }
  for (let r = 0; r + 1 < cuts.length; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = r * n; idx.push(c + i, c + j, c + n + i, c + j, c + n + j, c + n + i); }
  const sg = new THREE.BufferGeometry().setIndex(idx.concat(Array.from({ length: n - 2 }, (_, i) => [0, i + 2, i + 1]).flat(), Array.from({ length: n - 2 }, (_, i) => { const c = (cuts.length - 1) * n; return [c, c + i + 1, c + i + 2]; }).flat()));
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.computeVertexNormals();
  k.add(o, sg, P);
  // руль с выносом, рукояти и тормозные ручки
  const [gx, gy, gz] = C.grip, sw = (C.sweep * Math.PI) / 180, on = (s: number, l: number): P3 => [s * (gx + l * Math.cos(sw)), gy, gz - l * Math.sin(sw)], mid: P3 = [0, gy - 0.015, gz + 0.035];
  k.bar(o, R, [0, head[1] + 0.012, head[2] - 0.004], [0, gy - 0.05, head[2] - 0.035], 0.02, 26);
  k.beam(o, F, [0, gy - 0.05, head[2] - 0.035], mid, 0.034, 0.036, 0.012);
  k.tube(o, S, [on(-1, 0.07), on(-1, -0.075), [-0.12, gy - 0.012, gz + 0.034], mid, [0.12, gy - 0.012, gz + 0.034], on(1, -0.075), on(1, 0.07)], 0.011, 0.05, 20);
  for (const s of SIDES) {
    k.handle(o, on(s, -0.068), on(s, 0.068), 0.0155);
    const c = on(s, -0.095);
    k.bar(o, F, on(s, -0.105), on(s, -0.085), 0.018, 24);
    k.tube(o, S, [[c[0], c[1] - 0.004, c[2] + 0.015], [c[0] + s * 0.02, c[1] - 0.014, c[2] + 0.05], [c[0] + s * 0.1, c[1] - 0.03, c[2] + 0.05]], 0.0045, 0.02, 12);
  }
  // передача: звезда, кассета, цепь — справа
  const x = -0.052, R1 = 0.068, R2 = 0.045;
  for (const [y, z, r] of [[by, bz, R1], [C.r, axle, R2]] as const) {
    const t = k.add(o, new THREE.TorusGeometry(r, 0.004, 8, 48), S, x, y, z); t.rotation.y = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const e = (i / 5) * Math.PI * 2; k.bar(o, F, [x, y, z], [x, y + Math.cos(e) * r, z + Math.sin(e) * r], 0.005, 10); }
  }
  k.bar(o, S, [x, by + R1, bz], [x, C.r + R2, axle], 0.0035, 8); k.bar(o, S, [x, by - R1, bz], [x, C.r - R2, axle], 0.0035, 8);
  // шатуны и педали
  SIDES.forEach((s, i) => {
    const t = g.crank + (i ? Math.PI : 0), end: P3 = [s * 0.088, by + Math.cos(t) * C.crank, bz + Math.sin(t) * C.crank], q = new THREE.Group();
    k.bar(o, S, [s * 0.03, by, bz], [s * 0.095, by, bz], 0.014, 22);
    k.beam(o, F, [s * 0.08, by, bz], end, 0.016, 0.028, 0.006);
    q.position.set(s * C.pedal, end[1], end[2]); q.rotation.x = g.tip[i] + a;
    o.add(q);
    k.bar(q, S, [-s * 0.066, 0, 0], [s * 0.05, 0, 0], 0.006, 14);
    k.box(q, R, 0.1, C.top * 2, 0.1, 0, 0, 0, 0.006);
  });
};

export const GEAR = { water, kickboard, pullbuoy, skipoles, pulls, trail, backpack, battleropes, cycle };
