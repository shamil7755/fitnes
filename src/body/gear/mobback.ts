import * as THREE from 'three';
import type { Kit } from './kit';

// Снаряды: растяжка и подвижность спины.

/** Полотенце, сложенное в несколько раз: at — [x, z] середины, floor — на чём лежит, width — поперёк тела, length — вдоль, thick — толщина стопки, press — на сколько голова примяла верх. */
export interface FoldedTowel { kind: 'mbkfold'; at: [number, number]; floor: number; width: number; length: number; thick: number; press?: number }

export function mbkfold(k: Kit, g: FoldedTowel) {
  // полотно уложено гармошкой: на боках видны слои, спереди и сзади — сгибы
  const layers = 4, t = g.thick / layers, half = t * 0.43, L = g.length / 2 - t / 2, line: THREE.Vector2[] = [], N = 14;
  // верхние слои примяты посередине, нижние — почти нет
  const sag = (z: number, y: number) => y - (g.press ?? 0) * Math.exp(-((z / (g.length * 0.3)) ** 2)) * Math.min(1, y / g.thick);
  for (let i = 0; i < layers; i++) {
    const s = i % 2 ? -1 : 1, y = t * (i + 0.5);
    for (let j = 0; j <= N; j++) line.push(new THREE.Vector2(s * L * (2 * (j / N) - 1), y));
    if (i < layers - 1) for (let j = 1; j < 8; j++) { const a = (j / 8) * Math.PI; line.push(new THREE.Vector2(s * (L + (t / 2) * Math.sin(a)), y + (t / 2) * (1 - Math.cos(a)))); }
  }
  line.forEach((p) => { p.y = sag(p.x, p.y); });
  const roll = (h: number, x: number, width: number, name: 'cord' | 'rubber') => {
    const out: THREE.Vector2[] = [], back: THREE.Vector2[] = [], n = line.length - 1;
    line.forEach((p, i) => {
      const d = line[Math.min(n, i + 1)].clone().sub(line[Math.max(0, i - 1)]).normalize(), e = h * Math.sqrt(Math.min(1, i / 3 + 0.3, (n - i) / 3 + 0.3));
      out.push(new THREE.Vector2(p.x - d.y * e, p.y + d.x * e));
      back.unshift(new THREE.Vector2(p.x + d.y * e, p.y - d.x * e));
    });
    const bevel = Math.min(0.004, width / 6), geo = new THREE.ExtrudeGeometry(new THREE.Shape([...out, ...back]), { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: 0.001, bevelOffset: -0.001, bevelSegments: 3, curveSegments: 1 });
    geo.translate(0, 0, bevel - width / 2);
    geo.rotateY(-Math.PI / 2); // длина стопки — вдоль z, ширина — вдоль x
    k.add(k.group, geo, k.mat(name), g.at[0] + x, g.floor, g.at[1]);
  };
  roll(half, 0, g.width, 'cord');
  for (const e of [-1, 1]) roll(half + 0.0007, e * (g.width / 2 - 0.03), 0.011, 'rubber');
}

/**
 * Полотенце, растянутое в руках: идёт прямо от правого кулака к левому, концы свисают снаружи. half — от середины до середины кулака, r — радиус ткани, собранной в кулаке,
 * flat — [ширина, толщина] посередине, tail — длина концов. Двигается вместе с кулаками (grip).
 */
export interface TautTowel { kind: 'mbktaut'; half: number; r: number; flat: [number, number]; tail: number }

const FIST = 0.047;
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
export function mbktaut(k: Kit, g: TautTowel) {
  const o = new THREE.Group(), end = g.half + FIST;
  o.userData.moving = true;
  k.group.add(o);
  /** Сечение на расстоянии x от середины: [где середина жгута по y, ширина вдоль z, толщина, насколько собрано складками]. */
  const at = (x: number): [number, number, number, number, number] => {
    const a = Math.abs(x), s = Math.sign(x);
    if (a <= g.half - FIST) { const open = smooth((g.half - FIST - a) / 0.13); return [x, 0, g.r + (g.flat[0] / 2 - g.r) * open, g.r + (g.flat[1] / 2 - g.r) * open, open]; }
    if (a <= end) return [x, 0, g.r, g.r, 0];
    // свободный конец: выходит из кулака и сгибается вниз, немного расправляясь
    const u = a - end, bend = g.tail * 0.55, q = Math.min(1, u / bend), open = smooth(u / g.tail);
    const out = u <= bend ? bend * Math.sin(q * 1.15) / 1.15 : bend * Math.sin(1.15) / 1.15 + (u - bend) * Math.cos(1.15), down = u <= bend ? bend * (1 - Math.cos(q * 1.15)) / 1.15 : bend * (1 - Math.cos(1.15)) / 1.15 + (u - bend) * Math.sin(1.15);
    return [s * (end + out), -down, g.r + 0.014 * open, g.r * (1 - 0.35 * open), open * 0.8];
  };
  const skin = (from: number, to: number, n: number, name: 'cord' | 'rubber', fat = 0) => {
    const M = 36, pos: number[] = [], idx: number[] = [], pts = Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n)), t = new THREE.Vector2();
    pts.forEach(([x, y, w, h, open], i) => {
      const p = pts[Math.min(n, i + 1)], q = pts[Math.max(0, i - 1)], cap = Math.sqrt(Math.min(1, i / 2 + 0.05, (n - i) / 2 + 0.05));
      t.set(p[0] - q[0], p[1] - q[1]).normalize();
      for (let j = 0; j < M; j++) {
        const a = (j / M) * Math.PI * 2, wave = 1 + 0.1 * Math.cos(a * 6 + 0.7) * (0.35 + 0.65 * open), c = Math.cos(a) * (w + fat) * cap, s = Math.sin(a) * (h * wave + fat) * cap + 0.0022 * open * Math.sin(c * 210);
        pos.push(x - t.y * s, y + t.x * s, c);
      }
    });
    for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + ((j + 1) % M); idx.push(a, b, a + M, b, b + M, a + M); }
    for (const [i, s] of [[0, 1], [n, -1]]) { const c = pos.length / 3; pos.push(pts[i][0], pts[i][1], 0); for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + ((j + 1) % M); if (s > 0) idx.push(c, b, a); else idx.push(c, a, b); } }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    k.add(o, geo, k.mat(name));
  };
  const all = end + g.tail;
  skin(-all, all, 170, 'cord');
  for (const s of [-1, 1]) for (const d of [0.016, 0.03]) skin(s * (all - d) - 0.004, s * (all - d) + 0.004, 6, 'rubber', 0.0012);
  k.poses.push(({ grip }) => { if (grip) o.position.set(0, grip.p.y, grip.p.z); });
  k.reach.push(({ grip }) => (grip ? [-1, 1].map((s) => new THREE.Vector3(s * (end + g.tail * 0.6), grip.p.y, grip.p.z)) : []));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type MobbackGear = FoldedTowel | TautTowel;
export const MOBBACK = { mbkfold, mbktaut };
