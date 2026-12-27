import * as THREE from 'three';
import { hands } from './cable';
import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: подъёмы ног и обратные скручивания.

/**
 * Скамья с рукоятью за головой. Подушка проходит через точку (0, top, z) с наклоном tilt к полу (голова выше, 0 — ровная); up и low — от этой точки до краёв у головы и у ног, м;
 * grip — рукоять: [за краем подушки, над ней, от середины до кулака, радиус], м.
 */
export interface AbsBench { kind: 'absbench'; top: number; z: number; tilt: number; up: number; low: number; width: number; thick: number; grip: [number, number, number, number] }

export function absbench(k: Kit, g: AbsBench) {
  const { group, box, beam, bar, tube, handle, feet, knob, mat } = k, F = mat('frame'), S = mat('steel'), a = g.tilt * Math.PI / 180, s = Math.sin(a), c = Math.cos(a);
  // точка скамьи: along — к голове, deep — вглубь подушки
  const on = (along: number, deep: number, x = 0): P3 => [x, g.top + along * s - deep * c, g.z - along * c - deep * s], deep = g.thick + 0.045, y = 0.045;
  beam(group, mat('pad'), on(-g.low, g.thick / 2), on(g.up, g.thick / 2), g.width, g.thick, 0.024);
  beam(group, F, on(-g.low + 0.03, g.thick + 0.006), on(g.up - 0.03, g.thick + 0.006), g.width * 0.72, 0.012, 0.004);
  beam(group, F, on(-g.low + 0.02, deep), on(g.up + 0.02, deep), 0.06, 0.06);
  // две стойки на поперечинах, по полу их связывает балка; у наклонной — подкос
  const ends = [on(-g.low + 0.16, deep), on(g.up - 0.2, deep)];
  for (const p of ends) { box(group, F, 0.06, p[1] - 0.03, 0.07, 0, p[1] / 2, p[2]); box(group, F, 0.5, 0.05, 0.06, 0, 0.032, p[2]); feet(group, [[-0.245, 0, p[2]], [0.245, 0, p[2]]], 0.045, 0.07); }
  box(group, F, 0.05, 0.04, Math.abs(ends[0][2] - ends[1][2]), 0, y - 0.01, (ends[0][2] + ends[1][2]) / 2);
  if (g.tilt > 8) { const m = on((g.up - g.low) / 2, deep); beam(group, F, [0, y, m[2] + 0.12], m, 0.05, 0.04); knob(group, [0.03, m[1] - 0.05, m[2]], [0.062, m[1] - 0.05, m[2]], 0.016); }
  // рукоять: труба огибает край подушки и поднимается за головой
  const [over, lift, half, r] = g.grip, w = half + 0.085, far = g.up + over;
  tube(group, S, [on(g.up - 0.12, deep, w), on(far, deep * 0.6, w), on(far, -lift, w), on(far, -lift, 0), on(far, -lift, -w), on(far, deep * 0.6, -w), on(g.up - 0.12, deep, -w)], r * 0.86, 0.045, 20);
  bar(group, F, on(g.up - 0.1, deep, -w - 0.005), on(g.up - 0.1, deep, w + 0.005), 0.022);
  for (const e of SIDES) handle(group, on(far, -lift, e * (half - 0.058)), on(far, -lift, e * (half + 0.058)), r);
}

/**
 * Резиновая трубка с рукоятями: проходит под поперечиной у основания скамьи и идёт через плечи к кулакам. x — на сколько каждая половина от середины, foot — где она выходит из-под поперечины [высота, z],
 * r — радиус в покое, grip — радиус рукояти, rest — длина половины в покое вместе с куском под поперечиной. Путь правой половины — в tracks.tube0, tube1, …: по три точки [высота, z] подряд, от кулака до поперечины; левая — отражение.
 */
export interface BenchTube { kind: 'benchtube'; x: number; foot: [number, number]; r: number; grip: number; rest: number }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Гибкая трубка через n + 1 точек: set(точки, радиус). */
function flexible(k: Kit, m: THREE.Material, n: number, seg = 14) {
  const geo = new THREE.BufferGeometry(), idx: number[] = [], size = (n + 1) * (seg + 1) * 3;
  const pos = new THREE.BufferAttribute(new Float32Array(size), 3).setUsage(THREE.DynamicDrawUsage), nor = new THREE.BufferAttribute(new Float32Array(size), 3).setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setIndex(idx).setAttribute('position', pos).setAttribute('normal', nor);
  const mesh = k.add(k.group, geo, m), d = V(), u = V(), w = V(), e = V();
  mesh.userData.live = mesh.userData.moving = true;
  mesh.frustumCulled = false;
  return (p: THREE.Vector3[], r: number) => {
    for (let i = 0; i <= n; i++) {
      d.copy(p[Math.min(n, i + 1)]).sub(p[Math.max(0, i - 1)]).normalize();
      u.set(1, 0, 0).addScaledVector(d, -d.x).normalize(); // трубка лежит в вертикальной плоскости, поэтому ось x всегда поперёк неё
      w.copy(d).cross(u);
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2, o = i * (seg + 1) + j;
        e.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
        pos.setXYZ(o, p[i].x + e.x * r, p[i].y + e.y * r, p[i].z + e.z * r);
        nor.setXYZ(o, e.x, e.y, e.z);
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  };
}

export function benchtube(k: Kit, g: BenchTube) {
  const N = 48, STRAP = 0.1, [fy, fz] = g.foot, y = g.r * 0.9 + 0.001, thin = g.r * 0.9;
  // под поперечиной трубка идёт от одной стороны к другой
  k.tube(k.group, k.mat('cord'), [[-g.x, fy, fz], [-g.x, y, fz + 0.012], [-g.x, y, fz + 0.034], [-g.x + 0.02, y, fz + 0.05], [g.x - 0.02, y, fz + 0.05], [g.x, y, fz + 0.034], [g.x, y, fz + 0.012], [g.x, fy, fz]], thin, 0.012, 14);
  const parts = SIDES.map((s) => {
    const o = new THREE.Group(), R = k.mat('rubber', s);
    o.userData.moving = true;
    k.group.add(o);
    // рукоять, тканевая стропа и втулка, в которую вставлена трубка
    k.handle(o, [-0.058, 0, 0], [0.058, 0, 0], g.grip, s);
    for (const e of SIDES) k.beam(o, R, [e * 0.068, -0.012, 0], [e * 0.012, STRAP - 0.012, 0], 0.004, 0.022, 0.002);
    k.bar(o, R, [-0.072, 0, 0], [0.072, 0, 0], 0.006, 14);
    k.bar(o, k.mat('steel', s), [0, STRAP - 0.02, 0], [0, STRAP + 0.012, 0], 0.0105, 20);
    return { s, o, line: flexible(k, k.mat('cord', s), N) };
  });
  const way = Array.from({ length: N + 1 }, () => V()), dir = V(), x = V(), m = new THREE.Matrix4();
  k.poses.push((sample) => {
    const raw: THREE.Vector3[] = [], from = [0];
    for (let i = 0, t; (t = sample.at['tube' + i]); i++) for (let j = 0; j < t.length; j += 2) raw.push(V(0, t[j], t[j + 1]));
    if (!raw.length || !sample.grip) return;
    for (let i = 1; i < raw.length; i++) from.push(from[i - 1] + raw[i].distanceTo(raw[i - 1]));
    const long = from[from.length - 1], on = (d: number, to: THREE.Vector3) => { let i = 1; while (i < raw.length - 1 && from[i] < d) i++; return to.lerpVectors(raw[i - 1], raw[i], Math.min(1, Math.max(0, (d - from[i - 1]) / (from[i] - from[i - 1] || 1)))); };
    const r = g.r / Math.sqrt(Math.max(1, (long + g.x) / g.rest)); // чем сильнее натянута, тем тоньше
    hands(sample).forEach(({ p, d: axis }, i) => {
      const { s, o, line } = parts[i];
      // втулка — на пути трубки, стропа поворачивается к ней вокруг рукояти
      on(STRAP, dir).setX(s * g.x).sub(p);
      x.copy(axis).normalize(); dir.addScaledVector(x, -dir.dot(x)).normalize();
      o.position.copy(p); o.quaternion.setFromRotationMatrix(m.makeBasis(x, dir, x.clone().cross(dir)));
      // втулка чуть в стороне от плоскости, в которой посчитан путь: трубка плавно возвращается в неё
      const off = p.clone().addScaledVector(dir, STRAP).sub(on(STRAP, V()).setX(s * g.x));
      way.forEach((q, j) => { const f = Math.max(0, 1 - j / (N * 0.4)); on(STRAP + ((long - STRAP) * j) / N, q).setX(s * g.x).addScaledVector(off, f * f * (3 - 2 * f)); });
      for (let e = 0; e < 3; e++) for (let j = 1; j < N; j++) way[j].multiplyScalar(2).add(way[j - 1]).add(way[j + 1]).multiplyScalar(0.25); // углы скруглены
      line(way, r);
    });
  });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type LegraisesGear = AbsBench | BenchTube;
export const LEGRAISES = { absbench, benchtube };
