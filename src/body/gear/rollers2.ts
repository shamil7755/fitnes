import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { corners, creased, type Kit, type Sample } from './kit';
import { roller } from './rollers';

// Снаряды: раскатка на ролике, растяжка с резиной.

/**
 * Валик, ось которого повёрнута вокруг отвеса: turn, ° (0 — поперёк, вдоль x, как у roller; 90 — вдоль z). r — наружный радиус, length — длина.
 * smooth — гладкий плотный валик с неглубокими желобками, как у коротких роликов для самомассажа; без него — рельефный, как roller.
 * Путь roll — [x, y, z] середины и поворот вокруг своей оси, радианы.
 */
export interface FoamRoll { kind: 'foamroll'; r: number; length: number; turn?: number; smooth?: boolean }

/** Гладкий валик вдоль оси x: по желобкам видно, как он катится, край отверстия светлее. */
function plain(k: Kit, g: FoamRoll) {
  const o = new THREE.Group(), R = g.r, n = 12, steps = 14, bevel = 0.005, bore = R * 0.4, out: THREE.Vector2[] = [], parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n * steps; i++) {
    const a = (i / (n * steps)) * Math.PI * 2, near = Math.abs((i % steps) / steps - 0.5) * 2, q = R - 0.0032 * Math.max(0, 1 - (1 - near) / 0.2) ** 1.5;
    out.push(new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q));
  }
  const shape = new THREE.Shape(out);
  shape.holes.push(new THREE.Path().absarc(0, 0, bore, 0, Math.PI * 2, true));
  const body = new THREE.ExtrudeGeometry(shape, { depth: g.length - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 40 });
  body.translate(0, 0, -g.length / 2 + bevel);
  body.rotateY(Math.PI / 2);
  k.add(o, creased(body), k.mat('rubber'));
  for (const s of [-1, 1]) { const t = new THREE.TorusGeometry(bore + 0.002, 0.004, 14, 48); t.rotateY(Math.PI / 2); t.translate(s * (g.length / 2 - 0.0015), 0, 0); parts.push(t); }
  k.add(o, mergeGeometries(parts)!, k.mat('frame'));
  return o;
}

export function foamroll(k: Kit, g: FoamRoll) {
  const o = new THREE.Group(), spare = new THREE.Group();
  if (g.smooth) spare.add(plain(k, g)); else roller({ ...k, group: spare, poses: [], reach: [] }, { kind: 'roller', r: g.r, length: g.length });
  const drum = spare.children[0];
  drum.userData.moving = o.userData.moving = true;
  o.rotation.y = ((g.turn ?? 0) * Math.PI) / 180;
  o.add(drum);
  k.group.add(o);
  const put = ({ at }: Sample) => { const [x, y, z, a] = at.roll; o.position.set(x, y, z); drum.rotation.x = a; };
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

/**
 * Резина на верхней стороне стопы: кольцом охватывает её у пальцев, две ветви идут по подошве к пятке, проходят у её нижнего края и уходят назад в кулаки.
 * Тяга на себя проходит ниже голеностопа и поэтому уводит носок от себя. skin — сечения стопы под кольцом (как у band), from — под каким углом сечения начинаются правая и левая ветви;
 * width, thick — ширина и толщина в покое, rest — длина ветви от кольца до кулака в покое, tail — свободный конец за кулаком, м.
 * Пути: toe — место и поворот кольца (семь чисел), heelR и heelL — где ветвь огибает край пятки, кулаки — grip и gripL.
 */
export interface ToePull { kind: 'toepull'; skin: { r: number[][]; step: number }; from: [number, number]; width: number; thick: number; rest: number; tail: number }

type Vec = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), LANES = [-1, -0.5, 0, 0.5, 1], TAU = Math.PI * 2;

/** Лента по рёбрам: в каждом месте пять точек поперёк, лицевая сторона — вдоль × поперёк; closed — кольцо. Сетка пересчитывается в каждом кадре, число рёбер постоянно. */
function tape(k: Kit, count: number, closed = false) {
  const geo = new THREE.BufferGeometry(), o = k.add(k.group, geo, k.mat('cord')), ROW = 14, idx: number[] = [], quad = (a: number, b: number, c: number, d: number) => idx.push(a, b, c, b, d, c);
  o.userData.live = o.userData.moving = true;
  o.frustumCulled = false;
  for (let r = 0; r < (closed ? count : count - 1); r++) {
    const a = r * ROW, b = ((r + 1) % count) * ROW;
    for (let l = 0; l < 4; l++) { quad(a + l, b + l, a + l + 1, b + l + 1); quad(a + 5 + l, a + 6 + l, b + 5 + l, b + 6 + l); }
    quad(a + 10, b + 10, a + 11, b + 11);
    quad(a + 12, a + 13, b + 12, b + 13);
  }
  const pos = new THREE.BufferAttribute(new Float32Array(count * ROW * 3), 3).setUsage(THREE.DynamicDrawUsage), nor = new THREE.BufferAttribute(new Float32Array(count * ROW * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setIndex(idx);
  const t = V(), e = V(), m = V(), put = (i: number, p: Vec, d: Vec) => { pos.setXYZ(i, p.x, p.y, p.z); nor.setXYZ(i, d.x, d.y, d.z); };
  return (ribs: Vec[][], thick: number) => {
    ribs.forEach((rib, r) => {
      const a = ribs[closed ? (r + count - 1) % count : Math.max(0, r - 1)], b = ribs[closed ? (r + 1) % count : Math.min(count - 1, r + 1)];
      rib.forEach((p, l) => {
        t.copy(b[l]).sub(a[l]).normalize();
        e.copy(rib[Math.min(4, l + 1)]).sub(rib[Math.max(0, l - 1)]).normalize();
        m.copy(t).cross(e).normalize();
        const i = r * ROW, out = p.clone().addScaledVector(m, thick), side = l === 0 ? -1 : l === 4 ? 1 : 0;
        put(i + l, out, m); put(i + 5 + l, p, m.clone().negate());
        if (side) { const c = i + (side > 0 ? 10 : 12); e.multiplyScalar(side); put(c, out, e); put(c + 1, p, e); }
      });
    });
    pos.needsUpdate = nor.needsUpdate = true;
  };
}

/** Где в этом кадре лежит резина: кольцо и две ветви (рёбра по пять точек), длина ветвей без хвостов, м. */
export function toeBand(g: Omit<ToePull, 'kind'>, { at, grip, gripL }: Pick<Sample, 'at' | 'grip' | 'gripL'>) {
  const [px, py, pz, ...f] = at.toe, P = V(px, py, pz), Q = new THREE.Quaternion(f[0], f[1], f[2], f[3]).normalize(), local = (x: number, y: number, z: number) => V(x, y, z).applyQuaternion(Q).add(P);
  const rows = g.skin.r, m = rows[0].length;
  const radius = (angle: number, h: number) => {
    const x = ((((angle / TAU) % 1) + 1) % 1) * m, i = Math.floor(x), w = x - i, y = Math.min(rows.length - 1.001, Math.max(0, h / g.skin.step + (rows.length - 1) / 2)), k = Math.floor(y);
    const on = (row: number[]) => { const [a, b, c, d] = [row[(i + m - 1) % m], row[i % m], row[(i + 1) % m], row[(i + 2) % m]]; return b + 0.5 * w * (c - a + w * (2 * a - 5 * b + 4 * c - d + w * (3 * (b - c) + d - a))); };
    return (on(rows[k]) + (on(rows[k + 1]) - on(rows[k])) * (y - k)) / 1000;
  };
  const skin = (angle: number, h: number, off = 0) => { const r = radius(angle, h) + off; return local(Math.sin(angle) * r, h, Math.cos(angle) * r); };
  const hands = [grip!, gripL ? { p: V(-gripL.p.x, gripL.p.y, gripL.p.z), q: new THREE.Quaternion(gripL.q.x, -gripL.q.y, -gripL.q.z, gripL.q.w) } : grip!];
  // ветвь: от кольца по подошве к пятке, вокруг её края, прямо в кулак, сквозь него и свободный конец
  const paths = [0, 1].map((s) => {
    const side = s ? 1 : -1, S = skin(g.from[s], 0, g.thick), C = V(...(s ? at.heelL : at.heelR) as [number, number, number]), h = hands[s], x = V(1).applyQuaternion(h.q), A = h.p.clone().addScaledVector(x, 0.047), B = h.p.clone().addScaledVector(x, -0.047);
    const curve = (a: Vec, c: Vec, b: Vec, n: number, skip = 0) => Array.from({ length: n + 1 - skip }, (_, i) => { const t = (i + skip) / n; return a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(b, t * t); });
    const near = (from: Vec, to: Vec, d: number) => from.clone().addScaledVector(to.clone().sub(from).normalize(), d), T1 = B.clone().addScaledVector(x, -0.05).add(V(side * 0.015, 0, 0)), T2 = T1.clone().add(V(side * 0.03, -g.tail * 0.75, 0));
    const pts = [
      ...curve(S, S.clone().lerp(C, 0.4), near(C, S, 0.02), 6), ...curve(near(C, S, 0.02), C, near(C, A, 0.02), 6, 1), ...curve(near(C, A, 0.02), C.clone().lerp(A, 0.5), near(A, C, 0.022), 12, 1),
      ...curve(near(A, C, 0.022), A, near(A, B, 0.02), 6, 1), ...curve(near(A, B, 0.02), h.p, B, 4, 1), ...curve(B, T1, T2, 8, 1),
    ];
    return { pts, A, C, S };
  });
  const length = paths.map(({ S, C, A }) => S.distanceTo(C) + C.distanceTo(A)), stretch = Math.max(1, (length[0] + length[1]) / 2 / g.rest), w = g.width / Math.sqrt(stretch) / 2, thick = Math.max(0.0018, g.thick / Math.sqrt(stretch));
  const ring = Array.from({ length: 48 }, (_, i) => LANES.map((l) => skin((i / 48) * TAU, l * w * 1.1)));
  const flat = skin(g.from[1], 0).sub(skin(g.from[0], 0)).normalize(); // на подошве ветвь лежит плашмя, поперёк стопы
  const arms = paths.map(({ pts }) => {
    const n = pts.length, out: Vec[][] = [], e = flat.clone();
    for (let i = 0; i < n; i++) {
      const t = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
      e.addScaledVector(t, -e.dot(t)).normalize();
      // у кулака лента собрана, в свободном конце снова расправляется
      const k = i <= 12 ? 1 : i <= 24 ? 1 - 0.5 * Math.max(0, (i - 18) / 6) : i <= 34 ? 0.5 : 0.5 + 0.4 * Math.min(1, (i - 34) / 6);
      out.push(LANES.map((l) => pts[i].clone().addScaledVector(e, l * w * k)));
    }
    return out;
  });
  return { ring, arms, stretch, thick, length };
}

export function toepull(k: Kit, g: ToePull) {
  const hoop = tape(k, 48, true); let arms: ReturnType<typeof tape>[] = [];
  k.poses.push((s) => {
    const b = toeBand(g, s);
    if (!arms.length) arms = b.arms.map((a) => tape(k, a.length));
    hoop(b.ring, b.thick);
    b.arms.forEach((a, i) => arms[i](a, b.thick));
  });
  k.reach.push((s) => toeBand(g, s).arms.flatMap((a) => a.filter((_, i) => i % 5 === 0).map((r) => r[2])));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Rollers2Gear = FoamRoll | ToePull;
export const ROLLERS2 = { foamroll, toepull };
