import * as THREE from 'three';
import { hands } from './cable';
import { SIDES, type Kit, type Sample } from './kit';

// Снаряды: висы и удержания на турнике.

/**
 * Простой турник: две стойки, прикрученные к полу, и перекладина между ними — тело видно со всех сторон, а в леверах ногам ничего не мешает.
 * height — ось перекладины, r — её радиус, half — от середины до стойки, along — перекладина идёт вдоль человека (стойки спереди и сзади).
 */
export interface HighBar { kind: 'highbar'; height: number; r: number; half?: number; along?: boolean }

export function highbar(k: Kit, g: HighBar) {
  const { box, beam, bar, mat } = k, group = new THREE.Group(), h = g.height, half = g.half ?? 0.66, P = 0.07;
  if (g.along) group.rotation.y = -Math.PI / 2;
  k.group.add(group);
  for (const s of SIDES) {
    const own = g.along ? undefined : s, F = mat('frame', own), S = mat('steel', own), x = s * (half + P / 2);
    box(group, F, P, h + 0.055, P, x, (h + 0.055) / 2, 0);
    box(group, mat('rubber', own), P + 0.006, 0.02, P + 0.006, x, h + 0.061, 0, 0.008);
    // плита на полу: четыре болта и косынки
    box(group, F, 0.25, 0.014, 0.34, x, 0.009, 0, 0.005);
    for (const a of SIDES) {
      for (const b of SIDES) bar(group, S, [x + a * 0.095, 0.016, b * 0.14], [x + a * 0.095, 0.028, b * 0.14], 0.013, 16);
      beam(group, F, [x, 0.012, a * 0.15], [x, 0.25, a * 0.03], 0.012, 0.03, 0.004);
    }
    // перекладина зажата в хомуте
    bar(group, F, [s * (half - 0.024), h, 0], [x, h, 0], g.r * 1.9, 28);
  }
  bar(group, mat('steel'), [-half, h, 0], [half, h, 0], g.r, 32);
}

/**
 * Одно полотенце через перекладину: оба конца собраны в левом кулаке, ниже него висит хвост. x — где оно лежит на перекладине, height и bar — её ось и радиус,
 * r — радиус жгута в кулаке, wide — полуширина полотенца на перекладине, tail — длина хвоста. Рукоять левой руки приходит из расчёта (grips: 'rl').
 */
export interface BarTowel { kind: 'bartowel'; x: number; height: number; bar: number; r: number; wide: number; tail: number }

interface Row { c: THREE.Vector3; w: number; t: number }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const EDGE = 40;

/** Ткань из рядов: c — середина ряда, w — полуширина, t — полутолщина; сечение — полоса со скруглёнными краями и складками. */
function cloth(k: Kit, m: THREE.Material, n: number) {
  const geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(n * EDGE * 3), 3).setUsage(THREE.DynamicDrawUsage), idx: number[] = [];
  const quad = (a: number, b: number, c: number, d: number) => idx.push(a, b, c, b, d, c);
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < EDGE; j++) quad(i * EDGE + j, i * EDGE + ((j + 1) % EDGE), (i + 1) * EDGE + j, (i + 1) * EDGE + ((j + 1) % EDGE));
  for (let j = 1; j < EDGE - 1; j++) { const o = (n - 1) * EDGE; idx.push(0, j + 1, j, o, o + j, o + j + 1); }
  geo.setAttribute('position', pos).setIndex(idx);
  const mesh = k.add(k.group, geo, m), side = V(), face = V(), d = V(), p = V();
  mesh.userData.live = mesh.userData.moving = true;
  mesh.frustumCulled = false;
  const bent = (v: number) => Math.sign(v) * Math.abs(v) ** 0.62;
  return (rows: Row[]) => {
    rows.forEach(({ c, w, t }, i) => {
      d.copy(rows[Math.min(n - 1, i + 1)].c).sub(rows[Math.max(0, i - 1)].c).normalize();
      face.crossVectors(d, side.set(1, 0, 0).addScaledVector(d, -d.x).normalize());
      for (let j = 0; j < EDGE; j++) {
        const a = (j / EDGE) * Math.PI * 2, fold = 1 + 0.12 * Math.cos(a * 7) * Math.min(1, w / 0.05);
        p.copy(c).addScaledVector(side, bent(Math.cos(a)) * w).addScaledVector(face, bent(Math.sin(a)) * t * fold);
        pos.setXYZ(i * EDGE + j, p.x, p.y, p.z);
      }
    });
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
}

export function bartowel(k: Kit, g: BarTowel) {
  const M = k.mat('cord'), R = g.bar + 0.007, top = V(g.x, g.height, 0), ease = (u: number) => u * u * (3 - 2 * u);
  M.side = THREE.DoubleSide;
  /** Середина полотенца: от перекладины натянуто к кулаку, сквозь него — вдоль рукояти, хвост висит отвесно. */
  const line = (s: Sample) => {
    const { p, d } = hands(s)[1];
    if (d.y > 0) d.negate();
    const a = p.clone().addScaledVector(d, -0.05), b = p.clone().addScaledVector(d, 0.05), end = b.clone().add(V(-0.02, -g.tail, 0.02));
    return {
      p, a, b, up: new THREE.CubicBezierCurve3(a, a.clone().addScaledVector(d, -0.07), top.clone().lerp(a, 0.55), top),
      down: new THREE.CubicBezierCurve3(b, b.clone().addScaledVector(d, 0.04), end.clone().add(V(0, g.tail * 0.55, 0)), end),
    };
  };
  const ROUND = 9, UP = 22, DOWN = 13, set = cloth(k, M, ROUND + UP + 4 + DOWN);
  k.poses.push((s) => {
    if (!s.gripL) return;
    const { p, a, b, up, down } = line(s), rows: Row[] = [];
    for (let j = 0; j < ROUND; j++) { const v = R * Math.cos((j / (ROUND - 1)) * Math.PI / 2); rows.push({ c: top.clone().add(V(0, v, 0)), w: g.wide, t: Math.max(0.0015, Math.sqrt(R * R - v * v)) }); }
    for (let j = 1; j <= UP; j++) { const e = ease(Math.min(1, (j / UP) * 1.04)); rows.push({ c: up.getPoint(1 - j / UP), w: g.wide + (g.r - g.wide) * e, t: R + (g.r - R) * e }); }
    for (const c of [a.clone().lerp(p, 0.5), p.clone(), p.clone().lerp(b, 0.5), b.clone()]) rows.push({ c, w: g.r, t: g.r });
    for (let j = 1; j <= DOWN; j++) { const e = ease(j / DOWN); rows.push({ c: down.getPoint(j / DOWN), w: g.r + 0.034 * e, t: g.r - (g.r - 0.011) * e }); }
    set(rows);
  });
  k.reach.push((s) => (s.gripL ? [line(s).down.getPoint(1)] : []));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type BarholdsGear = HighBar | BarTowel;
export const BARHOLDS = { highbar, bartowel };
