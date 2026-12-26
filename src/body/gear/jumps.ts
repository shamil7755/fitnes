import * as THREE from 'three';
import type { Kit, Sample } from './kit';

// Снаряды: скакалка. «Звёздочке» снаряды не нужны, под бёрпи лежит коврик из free.ts.
// Из './kit' берутся только типы: этот же файл читает расчёт (scripts/moves/jumps.mjs), чтобы шнур в нём был тот же самый.

/**
 * Скакалка: length — шнур от рукояти до рукояти, м; r — радиус шнура, grip — радиус рукояти, tip — от середины кулака до вертлюга, из которого выходит шнур.
 * Угол вращения — в tracks.rope: [cos, sin]; 0 — шнур над головой, 90° — впереди, 180° — под ногами. lag — на сколько середина шнура отстаёт от рук, радианы.
 */
export interface SkipRope { kind: 'skiprope'; length: number; r: number; grip: number; tip: number; lag: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/**
 * Шнур, который крутят за концы a и b: такую форму он принимает от центробежной силы — чем дальше от рук, тем круче поворот.
 * angle — поворот петли вокруг прямой ab: 0 — вверх, четверть оборота — вперёд. Длина шнура постоянна, точек n + 1.
 * floor — ниже этого шнур не опускается: он чуть длиннее, чем нужно, и внизу на мгновение ложится на пол.
 */
export function ropeLine(a: THREE.Vector3, b: THREE.Vector3, length: number, angle: number, { lag = 0, floor = -9, n = 72 } = {}) {
  const axis = b.clone().sub(a), wide = axis.length();
  axis.divideScalar(wide);
  const up = V(0, 1, 0).addScaledVector(axis, -axis.y).normalize(), front = axis.clone().cross(up);
  // глубина петли p подбирается так, чтобы длина шнура вышла верной
  const N = 16, width = (p: number, s: number) => 1 / Math.sqrt(1 - ((p * p) / (1 + p * p)) * s);
  const sums = (p: number) => {
    let half = 0, long = 0;
    for (let i = 0; i < N; i++) { const s = Math.sin(((i + 0.5) * Math.PI) / 2 / N) ** 2, w = width(p, s); half += w; long += w * (1 + 2 * p * p * (1 - s)); }
    return { half: (half * Math.PI) / 2 / N, long: (long * Math.PI) / 2 / N };
  };
  let lo = 0, hi = 8;
  for (let i = 0; i < 32; i++) { const p = (lo + hi) / 2, s = sums(p); if (s.long / s.half < length / wide) lo = p; else hi = p; }
  const p = (lo + hi) / 2, k = wide / 2 / sums(p).half, deep = 2 * p * Math.sqrt(1 + p * p) * k, h = Math.PI / n, out: THREE.Vector3[] = [];
  for (let i = 0, x = 0; i <= n; i++) {
    const y = i * h, f = Math.sin(y), turn = angle - lag * f * f;
    if (i) x += ((width(p, Math.sin(y - h) ** 2) + 4 * width(p, Math.sin(y - h / 2) ** 2) + width(p, f * f)) * h * k) / 6;
    const q = a.clone().addScaledVector(axis, x).addScaledVector(up, deep * f * Math.cos(turn)).addScaledVector(front, deep * f * Math.sin(turn));
    out.push(q.setY(Math.max(floor, q.y)));
  }
  return out;
}

/** Концы рукоятей, из которых выходит шнур: справа и слева. */
export function ropeEnds({ grip, gripL }: Pick<Sample, 'grip' | 'gripL'>, tip: number) {
  const end = (g: NonNullable<Sample['grip']>) => V(-tip, 0, 0).applyQuaternion(g.q).add(g.p), a = end(grip!), b = end(gripL ?? grip!);
  return [a, b.setX(-b.x)] as const;
}

/** Гибкий шнур: трубка, точки которой меняются в каждом кадре. */
function flexible(k: Kit, m: THREE.Material, n: number, r: number, seg = 12) {
  const rings = n + 3, geo = new THREE.BufferGeometry(), idx: number[] = []; // крайние кольца стянуты в точку: торцы закрыты
  const pos = new THREE.BufferAttribute(new Float32Array(rings * (seg + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage), nor = pos.clone().setUsage(THREE.DynamicDrawUsage);
  for (let i = 1; i < rings; i++) for (let j = 0; j < seg; j++) { const a = (i - 1) * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setIndex(idx).setAttribute('position', pos).setAttribute('normal', nor);
  const mesh = k.add(k.group, geo, m), dir = V(0, 0, 0), was = V(0, 0, 0), u = V(0, 0, 0), w = V(0, 0, 0), e = V(0, 0, 0), q = new THREE.Quaternion();
  mesh.userData.live = mesh.userData.moving = true;
  mesh.frustumCulled = false;
  return (p: THREE.Vector3[]) => {
    for (let i = 0; i < rings; i++) {
      const at = Math.min(n, Math.max(0, i - 1)), c = p[at], end = i === 0 || i === rings - 1;
      dir.copy(p[Math.min(n, at + 1)]).sub(p[Math.max(0, at - 1)]).normalize();
      if (i) u.applyQuaternion(q.setFromUnitVectors(was, dir)); else u.set(0, 0, 1).cross(dir);
      u.addScaledVector(dir, -u.dot(dir)).normalize();
      w.copy(dir).cross(u);
      was.copy(dir);
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2, o = i * (seg + 1) + j;
        e.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
        pos.setXYZ(o, c.x + e.x * (end ? 0 : r), c.y + e.y * (end ? 0 : r), c.z + e.z * (end ? 0 : r));
        nor.setXYZ(o, e.x, e.y, e.z);
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  };
}

/** Скакалка: мягкие рукояти в кулаках, на концах — вертлюги, между ними шнур. */
export function skiprope(k: Kit, g: SkipRope) {
  const N = 72, R = k.mat('rubber'), S = k.mat('steel'), r = g.grip, line = flexible(k, k.mat('cord'), N, g.r);
  const handles = [-1, 1].map((side) => {
    const h = new THREE.Group(), x = (v: number) => [-side * v, 0, 0] as const; // −x — к большому пальцу, у левой руки наоборот
    h.userData.moving = true;
    k.group.add(h);
    k.bar(h, R, x(-0.056), x(0.06), r, 28);
    k.bar(h, R, x(0.058), x(0.069), r * 1.24, 28, r * 1.1);
    k.bar(h, R, x(-0.061), x(-0.054), r * 1.14, 28);
    k.bar(h, S, x(0.006 - g.tip), x(-0.06), r * 0.42, 24, r * 0.86); // к вертлюгу рукоять сужается
    k.add(h, new THREE.SphereGeometry(g.r * 1.7, 20, 14), S, side * g.tip, 0, 0);
    return { h, side };
  });
  const angle = ({ at }: Sample) => Math.atan2(at.rope[1], at.rope[0]);
  k.poses.push((s) => {
    for (const { h, side } of handles) {
      const o = side < 0 ? s.grip! : s.gripL ?? s.grip!;
      h.position.set(-side * o.p.x, o.p.y, o.p.z);
      h.quaternion.set(o.q.x, -side * o.q.y, -side * o.q.z, o.q.w);
    }
    const [a, b] = ropeEnds(s, g.tip);
    line(ropeLine(a, b, g.length, angle(s), { lag: g.lag, floor: g.r, n: N }));
  });
  // в кадр должен поместиться весь круг, а не только шнур в этом мгновении
  k.reach.push((s) => { const [a, b] = ropeEnds(s, g.tip); return Array.from({ length: 12 }, (_, i) => ropeLine(a, b, g.length, (i * Math.PI) / 6, { floor: 0, n: 8 })).flat(); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type JumpsGear = SkipRope;
export const JUMPS = { skiprope };
