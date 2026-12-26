import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cssColor, lum } from '../sculpt';
import { PLATES, plateGeometry, SHAFT } from './free';
import { SIDES, type Kit, type Sample } from './kit';

// Снаряды: шея. Что лежит на голове, двигается вместе с ней: track head — сустав головы (точка и поворот).

/** Ткань на голове: сетки nu × nv точек в осях головы, десятые доли мм — наружная сторона и та, что у кожи; только правая половина (от середины к краю). */
export interface Cloth { nu: number; nv: number; top: number[]; skin: number[] }
/**
 * Блин на голове, под ним сложенное полотенце: at — середина блина в осях головы (y, z),
 * tilt — куда смотрит его наружная сторона: 0 — вперёд, 90 — к макушке, 180 — назад, °.
 */
export interface HeadPlate { kind: 'headplate'; kg: number; at: [number, number]; tilt: number; towel: Cloth }

/** Плоская лента на голове: ширина, толщина и точки в осях головы — середина (десятые доли мм) и куда смотрит наружная сторона (тысячные). closed — кольцом. */
export interface Strap { w: number; t: number; closed?: boolean; pts: number[] }
/**
 * Упряжь для шеи: ленты на голове, по бокам кольца, к ним цепь с блином. hook — где висит правое кольцо в осях головы, drop — от него вниз до цепи в отверстии блина.
 * Цепь висит сама по себе: track hang — точка между кольцами и поворот.
 */
export interface Harness { kind: 'harness'; kg: number; straps: Strap[]; hook: [number, number, number]; drop: number }

/** Группа, которая двигается вместе с головой; edge — её крайние точки: они должны поместиться в кадр. */
function withHead(k: Kit, edge: THREE.Vector3[]) {
  const o = new THREE.Group(), put = ({ at }: Sample) => { const b = at.head; o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); };
  o.userData.moving = true;
  k.group.add(o);
  k.poses.push(put);
  k.reach.push((s) => { put(s); o.updateMatrixWorld(true); return edge.map((p) => p.clone().applyMatrix4(o.matrixWorld)); });
  return o;
}

export function headplate(k: Kit, g: HeadPlate) {
  const [r, w] = PLATES[g.kg], a = g.tilt * Math.PI / 180, out = new THREE.Vector3(0, Math.sin(a), Math.cos(a)), up = new THREE.Vector3(0, Math.cos(a), -Math.sin(a)).multiplyScalar(Math.cos(a) < 0 ? -1 : 1), side = out.clone().cross(up);
  const c = new THREE.Vector3(0, g.at[0], g.at[1]), disc = new THREE.Group();
  const head = withHead(k, Array.from({ length: 12 }, (_, i) => c.clone().addScaledVector(up, r * Math.cos(i * Math.PI / 6)).addScaledVector(side, r * Math.sin(i * Math.PI / 6)).addScaledVector(out, w / 2)));
  disc.position.copy(c);
  disc.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(out, up, side));
  head.add(disc);
  k.add(disc, plateGeometry(r, w), k.mat('plate'), -w / 2, 0, 0);
  const face = k.badge(disc, new THREE.RingGeometry(r * 0.36, r * 0.8, 72, 1), () => weightText(g.kg));
  face.position.set(w * 0.3 + 0.0008, 0, 0);
  face.rotation.y = Math.PI / 2;
  fabric(k, head, cloth(g.towel), () => towelText());
}

/** Деталь из ткани: рисунок — под тему. */
function fabric(k: Kit, to: THREE.Object3D, geo: THREE.BufferGeometry, draw: () => THREE.Texture) {
  const o = k.badge(to, geo, draw), m = o.material as THREE.MeshStandardMaterial;
  Object.assign(m, { transparent: false, polygonOffset: false, roughness: 0.95 });
  o.castShadow = true;
  return o;
}

export function harness(k: Kit, g: Harness) {
  const head = withHead(k, []), steel = k.mat('steel'), x = Math.abs(g.hook[0]), ring = 0.015;
  for (const p of g.straps) fabric(k, head, strap(p), webText);
  // петля на конце язычка, в ней кольцо
  for (const s of SIDES) k.bar(head, steel, [s * x, g.hook[1], g.hook[2] - 0.013], [s * x, g.hook[1], g.hook[2] + 0.013], 0.0032, 14);

  const o = new THREE.Group(), put = ({ at }: Sample) => { const b = at.hang; o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); };
  o.userData.moving = true;
  k.group.add(o);
  const [r, w] = PLATES[g.kg], hole = SHAFT.sleeveR, wire = 0.0024, mid = -g.drop - hole + wire * 2.4, parts: THREE.BufferGeometry[] = [];
  for (const s of SIDES) {
    const loop = new THREE.TorusGeometry(ring, 0.0026, 10, 28);
    loop.rotateY(Math.PI / 2);
    parts.push(loop.translate(s * x, -ring, 0));
    // звенья от кольца до отверстия блина, через одно повёрнуты на четверть оборота
    const a = new THREE.Vector3(s * x, -2 * ring + wire, 0), b = new THREE.Vector3(s * (w / 2 + 0.005), -g.drop, 0);
    links(parts, a, b, wire);
  }
  links(parts, new THREE.Vector3(-w / 2 - 0.005, -g.drop, 0), new THREE.Vector3(w / 2 + 0.005, -g.drop, 0), wire);
  const chain = mergeGeometries(parts.map((p) => p.toNonIndexed()))!;
  parts.forEach((p) => p.dispose());
  k.add(o, chain, steel);
  k.add(o, plateGeometry(r, w), k.mat('plate'), -w / 2, mid, 0);
  for (const s of SIDES) {
    const face = k.badge(o, new THREE.RingGeometry(r * 0.36, r * 0.8, 72, 1), () => weightText(g.kg));
    face.position.set(s * (w * 0.3 + 0.0008), mid, 0);
    face.rotation.y = s * Math.PI / 2;
  }
  k.poses.push(put);
  k.reach.push((s) => { put(s); o.updateMatrixWorld(true); return Array.from({ length: 12 }, (_, i) => new THREE.Vector3(0, mid + r * Math.cos(i * Math.PI / 6), r * Math.sin(i * Math.PI / 6)).applyMatrix4(o.matrixWorld)); });
}

/** Звенья цепи от a до b: овал из проволоки, шаг подогнан под длину. */
function links(to: THREE.BufferGeometry[], a: THREE.Vector3, b: THREE.Vector3, wire: number) {
  const d = b.clone().sub(a), len = d.length(), n = Math.max(1, Math.round(len / 0.0215)), step = len / n, turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  for (let i = 0; i < n; i++) {
    const g = new THREE.TorusGeometry(0.0078, wire, 8, 20), p = g.attributes.position, half = (step + 2 * wire) / 2 - 0.0078;
    for (let v = 0; v < p.count; v++) p.setY(v, p.getY(v) + Math.sign(Math.round(p.getY(v) * 1e6)) * Math.max(0, half));
    if (i % 2) g.rotateY(Math.PI / 2);
    g.applyQuaternion(turn);
    to.push(g.translate(...a.clone().addScaledVector(d, (i + 0.5) * step).toArray()));
  }
}

/** Лента с прямоугольным сечением вдоль точек; у каждой грани свои нормали, рисунок идёт вдоль. */
function strap({ w, t, closed, pts }: Strap) {
  const n = pts.length / 6, at = (i: number, o = 0) => new THREE.Vector3().fromArray(pts, ((i + n) % n) * 6 + o), pos: number[] = [], uv: number[] = [], idx: number[] = [], rows = closed ? n + 1 : n;
  let way = 0;
  const rings = Array.from({ length: rows }, (_, i) => {
    const p = at(i).divideScalar(1e4), up = at(i, 3).normalize(), next = closed || i < n - 1 ? at(i + 1) : at(i), prev = closed || i ? at(i - 1) : at(i);
    const side = next.clone().sub(prev).normalize().cross(up).normalize().multiplyScalar(w / 2);
    if (i) way += at(i).divideScalar(1e4).distanceTo(at(i - 1).divideScalar(1e4));
    const low = [p.clone().sub(side), p.clone().add(side)], top = low.map((q) => q.clone().addScaledVector(up, t));
    return { c: [low[0], low[1], top[1], top[0]], way };
  });
  for (let e = 0; e < 4; e++) {
    const from = pos.length / 3;
    for (const { c, way: v } of rings) { pos.push(...c[e].toArray(), ...c[(e + 1) % 4].toArray()); uv.push(e === 2 ? 1 : 0, v / 0.03, e === 2 ? 0 : e ? 0.02 : 1, v / 0.03); }
    for (let i = 0; i + 1 < rows; i++) { const a = from + i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }
  if (!closed) for (const [i, s] of [[0, 1], [rows - 1, -1]] as const) { const a = pos.length / 3; for (const q of rings[i].c) { pos.push(...q.toArray()); uv.push(0, 0); } idx.push(...(s > 0 ? [a, a + 2, a + 1, a, a + 3, a + 2] : [a, a + 1, a + 2, a, a + 2, a + 3])); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // грани — наружу
  const v = (i: number) => new THREE.Vector3().fromArray(pos, i * 3), f = rows * 4;
  if (v(f + 1).sub(v(f)).cross(v(f + 3).sub(v(f))).dot(at(0, 3)) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Полотенце: наружная сторона и сторона у кожи, по краю они сходятся; левая половина — отражение правой. */
function cloth({ nu, nv, top, skin }: Cloth) {
  const cols = nu * 2 - 1, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const side of [top, skin]) for (let j = 0; j < nv; j++) for (let i = 0; i < cols; i++) {
    const c = i - nu + 1, o = (j * nu + Math.abs(c)) * 3; // c < 0 — левая половина
    pos.push((c < 0 ? -1 : 1) * side[o] / 1e4, side[o + 1] / 1e4, side[o + 2] / 1e4);
    uv.push(i / (cols - 1), j / (nv - 1));
  }
  const n = cols * nv, face = (a: number, b: number, c: number, d: number) => idx.push(a, b, c, a, c, d);
  for (let j = 0; j + 1 < nv; j++) for (let i = 0; i + 1 < cols; i++) { const a = j * cols + i; face(a, a + 1, a + cols + 1, a + cols); face(n + a, n + a + cols, n + a + cols + 1, n + a + 1); }
  // край
  for (let i = 0; i + 1 < cols; i++) { const b = (nv - 1) * cols + i; face(i + 1, i, n + i, n + i + 1); face(b, b + 1, n + b + 1, n + b); }
  for (let j = 0; j + 1 < nv; j++) { const a = j * cols, b = a + cols - 1; face(a, a + cols, n + a + cols, n + a); face(b + cols, b, n + b, n + b + cols); }
  const g = new THREE.BufferGeometry().setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // наружу: у сетки на лбу и на затылке обход разный
  const p = (i: number) => new THREE.Vector3().fromArray(pos, i * 3), mid = Math.floor(nv / 2) * cols + nu - 1, out = p(mid).sub(p(n + mid));
  if (p(mid + 1).sub(p(mid)).cross(p(mid + cols).sub(p(mid))).dot(out) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const canvas = (w: number, h: number, paint: (x: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  paint(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const isLight = () => lum(cssColor('--bg')) > 0.5;

/** Махровое полотенце: мелкий ворс и две полосы у краёв. */
const towelText = () => canvas(512, 256, (x) => {
  x.fillStyle = isLight() ? 'rgb(228,231,236)' : 'rgb(184,190,199)';
  x.fillRect(0, 0, 512, 256);
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26000; i++) { const k = next() < 0.5 ? 0 : 255; x.fillStyle = `rgba(${k},${k},${k},${0.02 + next() * 0.045})`; x.fillRect(next() * 512, next() * 256, 1.4, 1.4); }
  x.fillStyle = 'rgba(20,26,36,.2)';
  for (const u of [40, 54, 452, 466]) x.fillRect(u, 0, 6, 256);
});

/** Стропа: плотная ткань в рубчик, по краям строчка. */
const webText = () => {
  const t = canvas(128, 128, (x) => {
    x.fillStyle = isLight() ? 'rgb(58,63,72)' : 'rgb(150,156,166)';
    x.fillRect(0, 0, 128, 128);
    x.fillStyle = 'rgba(0,0,0,.13)';
    for (let y = 0; y < 128; y += 16) x.fillRect(0, y, 128, 7);
    x.fillStyle = 'rgba(255,255,255,.5)';
    for (const u of [13, 111]) for (let y = 4; y < 128; y += 32) x.fillRect(u, y, 4, 20);
  });
  t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** Вес на блине — сверху и снизу, тонкое кольцо по краю, как на блинах штанги. */
const weightText = (kg: number) => canvas(512, 512, (x) => {
  x.translate(256, 256);
  x.strokeStyle = 'rgba(255,255,255,.5)';
  x.lineWidth = 5;
  x.beginPath(); x.arc(0, 0, 248, 0, 7); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 67px Unbounded, Manrope, sans-serif';
  for (const a of [0, Math.PI]) { x.save(); x.rotate(a); x.fillText(`${kg} КГ`.replace('.', ','), 0, -184); x.restore(); }
});

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type NeckGear = HeadPlate | Harness;
export const NECK = { headplate, harness };
