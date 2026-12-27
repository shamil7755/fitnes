import * as THREE from 'three';
import { hands } from './cable';
import { SIDES, type Kit, type P3, type Sample } from './kit';
import { pullup } from './pull';

// Снаряды: подтягивания: варианты.

/**
 * V-рукоять, надетая сверху на перекладину; перекладина идёт вдоль человека, стойка — слева от него. height и bar — ось и радиус перекладины,
 * half — рукояти от середины, drop — на сколько они ниже перекладины, r и long — радиус и длина рукояти.
 */
export interface VHandle { kind: 'puvhandle'; height: number; bar: number; half: number; drop: number; r: number; long: number }
/**
 * Полотенца, перекинутые через перекладину и сжатые в кулаках: x — где лежит каждое (от середины), height и bar — ось и радиус перекладины, r — свёрнутое полотенце в кулаке,
 * wide — половина ширины на перекладине, tail — сколько свисает ниже кулака. Как повёрнут кулак — из пути рукояти: у кулака полотенце плавно изгибается.
 */
export interface FistTowels { kind: 'putowels'; x: number; height: number; bar: number; r: number; wide: number; tail: number }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function puvhandle(k: Kit, g: VHandle) {
  const { group, tube, box, handle, mat } = k, S = mat('steel'), turned = new THREE.Group(), y = g.height - g.drop, l = g.long / 2, rod = 0.0075, w = g.bar + rod + 0.003, top = g.height + g.bar + rod + 0.002;
  // та же стойка, но повёрнута боком к человеку: вся рама — с его левой стороны
  turned.rotation.y = -Math.PI / 2;
  group.add(turned);
  pullup({ ...k, group: turned, mat: (name) => (name === 'frame' ? k.mat(name, 1) : k.mat(name)) } as Kit, { kind: 'pullup', height: g.height, r: g.bar });
  // два прутка обходят перекладину сверху и спускаются к концам рукоятей: спереди видна перевёрнутая буква V
  for (const e of SIDES) {
    const a = e * (l + 0.012), b = e * 0.03, arm = (s: number): P3[] => [[s * w, g.height - 0.004, b], [s * (g.half - 0.006), y + 0.045, a], [s * g.half, y, a], [s * g.half, y, e * (l - 0.03)]];
    tube(group, S, [...arm(-1).reverse(), [-w * 0.8, top, b], [w * 0.8, top, b], ...arm(1)], rod, 0.016, 16);
  }
  box(group, S, 0.034, 0.012, 0.086, 0, top + 0.004, 0, 0.004);
  for (const s of SIDES) handle(group, [s * g.half, y, -l], [s * g.half, y, l], g.r);
}

/** Мягкая лента переменного сечения: set(ряды) — середина ряда, полуширина, полутолщина и поворот ширины. Сечение — скруглённая полоса со складками. */
function cloth(k: Kit, m: THREE.Material, n: number, seg = 40) {
  const geo = new THREE.BufferGeometry(), idx: number[] = [], pos = new THREE.BufferAttribute(new Float32Array(n * seg * 3), 3).setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg); idx.push(a, b, a + seg, b, b + seg, a + seg); }
  for (const [i, f] of [[0, 1], [n - 1, 0]] as const) for (let j = 1; j < seg - 1; j++) { const o = i * seg; idx.push(...(f ? [o, o + j + 1, o + j] : [o, o + j, o + j + 1])); }
  geo.setAttribute('position', pos); geo.setIndex(idx);
  const mesh = k.add(k.group, geo, m), x = V(), z = V(), d = V(), p = V();
  mesh.userData.live = mesh.userData.moving = true;
  mesh.frustumCulled = false;
  return (rows: { c: THREE.Vector3; w: number; t: number }[]) => {
    rows.forEach(({ c, w, t }, i) => {
      d.copy(rows[Math.min(n - 1, i + 1)].c).sub(rows[Math.max(0, i - 1)].c).normalize();
      x.set(1, 0, 0).addScaledVector(d, -d.x).normalize();
      z.crossVectors(d, x);
      for (let j = 0; j < seg; j++) {
        const a = (j / seg) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), fold = 1 + 0.12 * Math.cos(a * 7) * Math.min(1, w / 0.05);
        p.copy(c).addScaledVector(x, Math.sign(cs) * Math.abs(cs) ** 0.62 * w).addScaledVector(z, Math.sign(sn) * Math.abs(sn) ** 0.62 * t * fold);
        pos.setXYZ(i * seg + j, p.x, p.y, p.z);
      }
    });
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
}

export function putowels(k: Kit, g: FistTowels) {
  const N = 48, M = k.mat('cord'), R = g.bar + 0.007, soft = (u: number) => u * u * (3 - 2 * u);
  M.side = THREE.DoubleSide;
  const at = (s: Sample, i: 0 | 1) => { const h = hands(s)[i], d = h.d.clone(); if (d.y > 0) d.negate(); return { p: h.p, d }; };
  /** Середина полотенца от перекладины до конца хвоста: прямо вниз, сквозь кулак вдоль его рукояти и снова отвесно. */
  const line = (s: Sample, i: 0 | 1) => {
    const { p, d } = at(s, i), top = V((i ? 1 : -1) * g.x, g.height, 0), a = p.clone().addScaledVector(d, -0.05), b = p.clone().addScaledVector(d, 0.05), end = b.clone().add(V(0, -g.tail, 0));
    end.x += d.x * 0.03 - (i ? 1 : -1) * 0.024; end.z += d.z * 0.03 + 0.02; // хвост ложится рядом с предплечьем, со стороны ладони, и перед грудью
    const up = new THREE.CubicBezierCurve3(a, a.clone().addScaledVector(d, -0.07), top.clone().lerp(a, 0.55), top), down = new THREE.CubicBezierCurve3(b, b.clone().addScaledVector(d, 0.04), end.clone().add(V(0, g.tail * 0.55, 0)), end);
    return { p, a, b, up, down };
  };
  const sides = ([0, 1] as const).map((i) => {
    const set = cloth(k, M, N);
    return (s: Sample) => {
      const { p, a, b, up, down } = line(s, i), rows: { c: THREE.Vector3; w: number; t: number }[] = [], top = V((i ? 1 : -1) * g.x, g.height, 0);
      for (let j = 0; j <= 8; j++) { const v = R * Math.cos((j / 8) * Math.PI / 2); rows.push({ c: top.clone().add(V(0, v, 0)), w: g.wide, t: Math.max(0.0015, Math.sqrt(R * R - v * v)) }); }
      for (let j = 1; j <= 22; j++) { const u = j / 22, e = soft(Math.min(1, u * 1.04)); rows.push({ c: up.getPoint(1 - u), w: g.wide + (g.r - g.wide) * e, t: R + (g.r - R) * e }); }
      for (const q of [a.clone().lerp(p, 0.5), p.clone(), p.clone().lerp(b, 0.5), b.clone()]) rows.push({ c: q, w: g.r, t: g.r });
      for (let j = 1; j <= 13; j++) { const u = j / 13, e = soft(u); rows.push({ c: down.getPoint(u), w: g.r + 0.034 * e, t: g.r - (g.r - 0.011) * e }); }
      set(rows);
    };
  });
  k.poses.push((s) => { if (s.grip) for (const f of sides) f(s); });
  k.reach.push((s) => (s.grip ? ([0, 1] as const).map((i) => line(s, i).down.getPoint(1)) : []));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Pullups2Gear = VHandle | FistTowels;
export const PULLUPS2 = { puvhandle, putowels };
