import * as THREE from 'three';
import { cssColor, lum } from '../sculpt';
import { lay, type Skin } from './bands';
import { SIDES, type Kit, type Sample } from './kit';

// Снаряды: растяжка шеи.

/** Обычный стул: top — верх сиденья, half — половина его ширины, from и to — задний и передний край (z), thick — толщина сиденья, back — верх спинки. */
export interface NeckChair { kind: 'neckchair'; top: number; half: number; from: number; to: number; thick: number; back: number }

/**
 * Полотенце за головой, концы — в кулаках: skin — кожа головы под ним (как у ленты, оси — track towel), width и thick — ширина и толщина,
 * rest — длина между кулаками, м: когда руки ближе, полотенце провисает. tail — сколько свисает из кулака.
 */
export interface NeckTowel { kind: 'necktowel'; skin: Skin; width: number; thick: number; rest: number; tail: number }

export function neckchair(k: Kit, g: NeckChair) {
  const { group, box, tube, bar, mat } = k, F = mat('frame'), mid = (g.from + g.to) / 2, deep = g.to - g.from, x = g.half - 0.03, y = g.top - g.thick - 0.011, r = 0.011;
  box(group, mat('pad'), g.half * 2, g.thick, deep, 0, g.top - g.thick / 2, mid, 0.012);
  for (const s of SIDES) {
    const z0 = g.from + 0.02, z1 = g.to - 0.035;
    // задняя ножка переходит в стойку спинки, передняя — в раму под сиденьем
    tube(group, F, [[s * (x + 0.012), 0.012, z0 - 0.055], [s * x, y, z0], [s * x, g.back - 0.03, z0 - 0.075]], r);
    tube(group, F, [[s * (x + 0.012), 0.012, z1 + 0.035], [s * x, y, z1], [s * x, y, z0]], r, 0.03);
    for (const z of [z0 - 0.057, z1 + 0.037]) bar(group, mat('rubber'), [s * (x + 0.012), 0, z], [s * (x + 0.012), 0.024, z], 0.0145);
  }
  bar(group, F, [-x, y, g.to - 0.05], [x, y, g.to - 0.05], r * 0.9);
  bar(group, F, [-x, y, g.from + 0.03], [x, y, g.from + 0.03], r * 0.9);
  // спинка: мягкая планка между стойками, наклонена вместе с ними
  const h = 0.17, p = box(group, mat('pad'), g.half * 2 - 0.02, h, 0.026, 0, g.back - h / 2, g.from + 0.02 - 0.075 + 0.075 * (h / 2 + 0.01) / (g.back - y) + 0.012, 0.012);
  p.rotation.x = -Math.atan2(0.075, g.back - y);
}

const FIST = 0.047, SQUEEZE = 0.36, GATHER = 0.1; // половина кулака; во сколько раз полотенце в нём собрано; на каком расстоянии от него расправляется

/** Полотенце в этом кадре: рёбра поперёк (по пять точек, сверху вниз) от свободного конца в правой руке до конца в левой. */
function towelRibs(g: NeckTowel, s: Pick<Sample, 'at' | 'grip' | 'gripL'>) {
  const { ribs, length } = lay({ over: [{ fist: 'r' }, { track: 'towel', skin: g.skin }, { fist: 'l' }], width: g.width, thick: g.thick, rest: g.rest }, s);
  const head = ribs.slice(15, 40), slack = Math.max(0, g.rest - length) / 2, up = new THREE.Vector3(0, 1, 0), half = g.width / 2; // 8 рёбер в кулаке, 7 на прямом участке, 25 на голове
  if (head[0][4].y > head[0][0].y) head.forEach((r) => r.reverse());
  /** От головы (ребро from) через кулак до свободного конца. */
  const end = (from: THREE.Vector3[], side: -1 | 1) => {
    const pose = side < 0 ? s.grip! : s.gripL ?? s.grip!, p = pose.p.clone(), q = pose.q.clone();
    if (side > 0) { p.x = -p.x; q.set(q.x, -q.y, -q.z, q.w); }
    const x = new THREE.Vector3(1, 0, 0).applyQuaternion(q), a = from[2].clone(), out: THREE.Vector3[][] = [];
    if (x.dot(p.clone().sub(a)) < 0) x.negate();
    const near = p.clone().addScaledVector(x, -FIST), far = p.clone().addScaledVector(x, FIST), line: [THREE.Vector3, number][] = [], len = a.distanceTo(near), deep = Math.sqrt(0.375 * len * slack), N = 14;
    // к кулаку полотенце подходит плавно, уже вдоль рукояти; когда руки ближе, оно провисает
    const c1 = a.clone().addScaledVector(near.clone().sub(a), 0.6), c2 = near.clone().addScaledVector(x, -len * 0.16);
    for (let i = 1; i <= N; i++) {
      const t = i / N, m = 1 - t, v = a.clone().multiplyScalar(m ** 3).addScaledVector(a.clone().lerp(c1, 0.55), 3 * m * m * t).addScaledVector(c2, 3 * m * t * t).addScaledVector(near, t ** 3);
      v.y -= deep * (4 * t * m) ** 1.5;
      const k = Math.min(1, (len * m) / GATHER);
      line.push([v, SQUEEZE + (1 - SQUEEZE) * k * k * (3 - 2 * k)]);
    }
    for (const t of [0.25, 0.5, 0.75, 1]) line.push([near.clone().lerp(far, t), SQUEEZE]);
    // свободный конец изгибается вниз и немного расправляется
    const c = far.clone();
    for (let i = 1; i <= 10; i++) { const k = Math.min(1, i / 4); c.addScaledVector(x.clone().multiplyScalar(1 - k).addScaledVector(up, -k).normalize(), g.tail / 10); line.push([c.clone(), SQUEEZE * (1 + 0.9 * (i / 10))]); }
    // ребро переносится вдоль пути без перекручивания и на прямом участке понемногу поворачивается к отвесному
    let e = from[4].clone().sub(from[0]).normalize(), was: THREE.Vector3 | null = null;
    line.forEach(([v, w], i) => {
      const next = (line[i + 1] ?? line[i])[0], prev = i ? line[i - 1][0] : a, d = next.clone().sub(prev).normalize();
      if (was) e.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(was, d));
      if (i < N) e.addScaledVector(up, -0.25).normalize();
      e = e.addScaledVector(d, -e.dot(d)).normalize();
      was = d;
      out.push([-1, -0.5, 0, 0.5, 1].map((l) => v.clone().addScaledVector(e, l * half * w)));
    });
    return out;
  };
  return [...end(head[0], -1).reverse(), ...head, ...end(head[24], 1)];
}

export function necktowel(k: Kit, g: NeckTowel) {
  const geo = new THREE.BufferGeometry(), o = k.badge(k.group, geo, () => towelText()), m = o.material as THREE.MeshStandardMaterial, L = 5, ROW = L * 2;
  Object.assign(m, { transparent: false, polygonOffset: false, roughness: 0.95 });
  o.castShadow = o.receiveShadow = true;
  o.userData.live = o.userData.moving = true;
  o.frustumCulled = false;
  let pos: THREE.BufferAttribute | null = null;
  const t = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3(), v = new THREE.Vector3();
  k.poses.push((s) => {
    const ribs = towelRibs(g, s), n = ribs.length;
    if (!pos) {
      const uv: number[] = [], idx: number[] = [];
      let way = 0;
      ribs.forEach((r, i) => { if (i) way += r[2].distanceTo(ribs[i - 1][2]); for (let l = 0; l < ROW; l++) uv.push(way, (l < L ? l : ROW - 1 - l) / (L - 1)); });
      for (let i = 0; i < uv.length; i += 2) uv[i] /= way;
      for (let r = 0; r + 1 < n; r++) for (let l = 0; l < ROW; l++) { const a = r * ROW + l, b = r * ROW + ((l + 1) % ROW); idx.push(a, a + ROW, b, b, a + ROW, b + ROW); }
      for (let l = 0; l + 1 < L; l++) { const z = (n - 1) * ROW, [a, b, c, d] = [l, l + 1, ROW - 1 - l, ROW - 2 - l]; idx.push(a, b, c, b, d, c, z + a, z + c, z + b, z + b, z + c, z + d); }
      pos = new THREE.BufferAttribute(new Float32Array(n * ROW * 3), 3).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', pos);
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
    }
    ribs.forEach((rib, r) => {
      t.copy(ribs[Math.min(n - 1, r + 1)][2]).sub(ribs[Math.max(0, r - 1)][2]).normalize();
      e.copy(rib[4]).sub(rib[0]).normalize();
      f.copy(t).cross(e).normalize();
      const thick = g.thick * (rib[0].distanceTo(rib[4]) < g.width * 0.6 ? 1.6 : 1); // собранное в кулаке полотенце толще
      for (let l = 0; l < L; l++) {
        const h = l === 0 || l === L - 1 ? 0.35 : 1; // края скруглены
        v.copy(rib[l]).addScaledVector(f, 0.0008 + thick * (0.5 + 0.5 * h)); pos!.setXYZ(r * ROW + l, v.x, v.y, v.z);
        v.copy(rib[l]).addScaledVector(f, 0.0008 + thick * (0.5 - 0.5 * h)); pos!.setXYZ(r * ROW + ROW - 1 - l, v.x, v.y, v.z);
      }
    });
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });
  k.reach.push((s) => towelRibs(g, s).filter((_, i) => i % 5 === 0).flatMap((r) => [r[0], r[4]]));
}

/** Махровое полотенце: мелкий ворс и по две полосы у концов. */
const towelText = () => {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 128;
  const x = cv.getContext('2d')!;
  x.fillStyle = lum(cssColor('--bg')) > 0.5 ? 'rgb(228,231,236)' : 'rgb(184,190,199)';
  x.fillRect(0, 0, 1024, 128);
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26000; i++) { const c = next() < 0.5 ? 0 : 255; x.fillStyle = `rgba(${c},${c},${c},${0.02 + next() * 0.045})`; x.fillRect(next() * 1024, next() * 128, 1.4, 1.4); }
  x.fillStyle = 'rgba(20,26,36,.2)';
  for (const u of [24, 40, 978, 994]) x.fillRect(u, 0, 6, 128);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Neck3Gear = NeckChair | NeckTowel;
export const NECK3 = { neckchair, necktowel };
