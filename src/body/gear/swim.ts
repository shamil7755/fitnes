import * as THREE from 'three';
import { creased, type Kit, type P3 } from './kit';
import { cssColor, lum } from '../sculpt';

// Снаряды для плавания: доска, колобашка, лопатки, бортик и пузыри выдоха. Сама вода — снаряд water (outdoor-water.ts).

const at7 = (o: THREE.Object3D, v: readonly number[]) => { o.position.set(v[0], v[1], v[2]); o.quaternion.set(v[3], v[4], v[5], v[6]).normalize(); };
/** Подвижная деталь: место и поворот по кадрам — в tracks[name]. */
const moved = (k: Kit, name: string) => {
  const o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  k.poses.push(({ at }) => { if (at[name]) at7(o, at[name]); });
  return o;
};
/** Тело из контура в плоскости xy, вытянутое вдоль z от −l/2 до l/2, со скруглёнными краями. */
const slab = (pts: [number, number][], l: number, round: number) => {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return creased(new THREE.ExtrudeGeometry(s, { depth: l - 2 * round, bevelEnabled: true, bevelSize: round, bevelOffset: -round, bevelThickness: round, bevelSegments: 4, steps: 1 }).translate(0, 0, -l / 2 + round));
};

/**
 * Доска для плавания из вспененного материала: w × l × h, передний край — дуга глубиной arc. Место — tracks.swimboard: середина верха, вперёд — z.
 */
export interface SwimBoard { kind: 'swimboard'; w: number; l: number; h: number; arc: number }
export function swimboard(k: Kit, g: SwimBoard) {
  const o = moved(k, 'swimboard'), W = g.w / 2, L = g.l / 2, pts: [number, number][] = [], r = 0.045;
  // половина контура от заднего края к переднему: скруглённый угол, прямой бок, дуга
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); pts.push([W - r + r * Math.sin(a), -L + r - r * Math.cos(a)]); }
  for (let i = 0; i <= 16; i++) { const u = i / 16, x = W * Math.cos(u * (Math.PI / 2)) ** 0.62; pts.push([x, L - g.arc * (x / W) ** 2.4]); }
  const all = [...pts, ...pts.slice(0, -1).reverse().map(([x, z]): [number, number] => [-x, z])];
  // три слоя: светлые снаружи, тёмный внутри
  const layers = [[0, 0.32, 'frame'], [0.32, 0.68, 'plate'], [0.68, 1, 'frame']] as const;
  for (const [a, b, m] of layers) {
    const edge = m === 'plate' ? 0.0015 : 0.005, geo = slab(all, (b - a) * g.h, edge);
    k.add(o, geo.rotateX(Math.PI / 2), k.mat(m), 0, -((a + b) / 2) * g.h, 0);
  }
  k.reach.push(({ at }) => { const v = at.swimboard; if (!v) return []; at7(o, v); o.updateMatrixWorld(true); return [[W, L], [-W, L], [W, -L], [-W, -L]].map(([x, z]) => new THREE.Vector3(x, 0, z).applyMatrix4(o.matrixWorld)); });
}

/**
 * Колобашка — поплавок-восьмёрка между бёдрами: r — радиус половин, d — от середины до оси половины, waist — полуширина перемычки, l — длина.
 * Место — tracks.swimbuoy: середина; z — вдоль ног, y — от одной половины к другой.
 */
export interface SwimBuoy { kind: 'swimbuoy'; r: number; d: number; waist: number; l: number }
export function swimbuoy(k: Kit, g: SwimBuoy) {
  const o = moved(k, 'swimbuoy'), H = g.r + g.d;
  const half = (y: number) => { const a = Math.abs(y); return a >= g.d ? Math.sqrt(Math.max(0, g.r ** 2 - (a - g.d) ** 2)) : g.waist + ((g.r - g.waist) * (1 - Math.cos((Math.PI * a) / g.d))) / 2; };
  const cut = (from: number, to: number) => {
    const right: [number, number][] = [], n = Math.max(4, Math.round((to - from) / 0.004));
    for (let i = 0; i <= n; i++) { const q = from + ((to - from) * i) / n; right.push([half(q), q]); }
    return [...right, ...[...right].reverse().filter(([x]) => x > 1e-6).map(([x, y]): [number, number] => [-x, y])];
  };
  // слои пены: тёмная полоса посередине
  for (const [a, b, m] of [[-H, -g.waist * 0.5, 'frame'], [-g.waist * 0.5, g.waist * 0.5, 'plate'], [g.waist * 0.5, H, 'frame']] as const) k.add(o, slab(cut(a, b), g.l, m === 'plate' ? 0.004 : 0.009), k.mat(m));
}

/**
 * Лопатки: плоские пластины на ладонях, tracks.padR и padL — середина пластины под ладонью (y — к ладони, z — к пальцам). size — [ширина у пальцев, ширина у запястья, длина, толщина].
 * straps — ремешки: точки в осях правой пластины, у левой отражаются.
 */
export interface SwimPads { kind: 'swimpads'; size: [number, number, number, number]; mid: number; straps: P3[][]; r: number }
export function swimpads(k: Kit, g: SwimPads) {
  const [front, rear, l, h] = g.size;
  for (const [name, s] of [['padR', 1], ['padL', -1]] as const) {
    const o = moved(k, name), pts: THREE.Vector2[] = [], F = front / 2, R = rear / 2, L = l / 2, q = 0.035;
    const corner = (x: number, z: number, from: number) => { for (let i = 0; i <= 6; i++) { const a = from + (i / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(x + q * Math.cos(a), z + q * Math.sin(a))); } };
    corner(F - q, L - q, 0); corner(-F + q, L - q, Math.PI / 2); corner(-R + q, -L + q, Math.PI); corner(R - q, -L + q, 1.5 * Math.PI);
    const shape = new THREE.Shape(pts);
    // отверстия, чтобы вода проходила сквозь пластину
    for (const x of [-0.42, 0, 0.42]) for (const z of [-0.3, 0.02, 0.34]) { if (!x && z > 0.3) continue; const c = new THREE.Path(); c.absarc(x * (rear + (front - rear) * (z + 0.5)), z * l, 0.0055, 0, Math.PI * 2, true); shape.holes.push(c); }
    const geo = new THREE.ExtrudeGeometry(shape, { depth: h * 0.5, bevelEnabled: true, bevelSize: 0.0012, bevelOffset: -0.0012, bevelThickness: h * 0.25, bevelSegments: 3, curveSegments: 14 });
    k.add(o, geo.rotateX(Math.PI / 2), k.mat('frame'), 0, -h * 0.25, g.mid);
    for (const line of g.straps) k.tube(o, k.mat('rubber'), line.map(([x, y, z]): P3 => [s * x, y, z]), g.r, 0.004, 10);
  }
}

/** Бортик бассейна поперёк дорожки: z — его край у воды, top — верх, x — от и до, deep — насколько он уходит вперёд. */
export interface SwimWall { kind: 'swimwall'; z: number; top: number; x: [number, number]; deep: number }
export function swimwall(k: Kit, g: SwimWall) {
  const w = g.x[1] - g.x[0], c = (g.x[0] + g.x[1]) / 2, cap = 0.045;
  k.box(k.group, k.mat('frame'), w, cap, g.deep + 0.02, c, g.top - cap / 2, g.z + g.deep / 2 - 0.01, 0.016);
  k.box(k.group, k.mat('plate'), w - 0.012, g.top - cap, g.deep - 0.02, c, (g.top - cap) / 2, g.z + 0.02 + (g.deep - 0.02) / 2, 0.003);
  // швы плитки на стенке
  const face = g.z + 0.0195, n = Math.round(w / 0.13), m = Math.round((g.top - cap) / 0.13);
  for (let i = 1; i < n; i++) k.box(k.group, k.mat('frame'), 0.004, g.top - cap - 0.01, 0.002, g.x[0] + (w * i) / n, (g.top - cap) / 2, face, 0.0008);
  for (let i = 1; i < m; i++) k.box(k.group, k.mat('frame'), w - 0.02, 0.004, 0.002, c, ((g.top - cap) * i) / m, face, 0.0008);
}

/**
 * Пузыри выдоха: каждый появляется у рта, уходит от лица вбок, поднимается к поверхности level, немного держится у неё и исчезает. list — [когда появился, сколько живёт (доли повтора), x, y, z, на сколько уйдёт по x и по z, радиус].
 * Часы повтора — tracks.clock или tracks.belt: [cos, sin], полный оборот за повтор.
 */
export interface SwimAir { kind: 'swimair'; level: number; list: number[][] }
export function swimair(k: Kit, g: SwimAir) {
  // все пузыри — одна сетка с копиями: шарик радиусом R, у каждой копии своё место и размер
  const R = 0.01, tag = k.badge(k.group, new THREE.SphereGeometry(R, 12, 9), () => {
    const cv = document.createElement('canvas'), x = cv.getContext('2d')!;
    cv.width = cv.height = 4;
    x.fillStyle = lum(cssColor('--bg')) > 0.5 ? 'rgba(66,140,190,.62)' : 'rgba(222,244,255,.8)';
    x.fillRect(0, 0, 4, 4);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }), o = new THREE.InstancedMesh(tag.geometry, tag.material, g.list.length), m = new THREE.Matrix4();
  tag.removeFromParent();
  Object.assign(o.userData, tag.userData, { moving: true, live: true });
  o.frustumCulled = false;
  o.renderOrder = 1;
  k.group.add(o);
  k.poses.push(({ at }) => {
    const c = at.clock ?? at.belt;
    if (!c) return;
    const now = Math.atan2(c[1], c[0]) / (2 * Math.PI);
    g.list.forEach(([born, life, x, y, z, dx, dz, r], i) => {
      const a = (((now - born) % 1) + 1) % 1 / life, up = Math.min(1, a / 0.6), size = a < 1 ? (r / R) * Math.min(1, 0.35 + a * 4) * Math.min(1, (1 - a) * 9) : 0;
      m.makeScale(size, size * 0.86, size).setPosition(x + dx * (1 - (1 - Math.min(1, a)) ** 2.2) + 0.005 * Math.sin(9 * a + i), Math.min(g.level - 0.002, y + (g.level - y) * (0.35 * up + 0.65 * up * up)), z + dz * a);
      o.setMatrixAt(i, m);
    });
    o.instanceMatrix.needsUpdate = true;
  });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type SwimGear = SwimBoard | SwimBuoy | SwimPads | SwimWall | SwimAir;
export const SWIM = { swimboard, swimbuoy, swimpads, swimwall, swimair };
