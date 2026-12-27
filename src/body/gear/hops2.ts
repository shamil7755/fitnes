// Снаряды: прыжки, равновесие, броски.
import * as THREE from 'three';
import type { Kit } from './kit';
import { bell } from './deads2';

const TURN = Math.PI * 2;

/**
 * Полусфера BOSU куполом вверх: at — середина на полу [x, z], r — радиус купола у основания, base — высота платформы, dome — высота купола над ней.
 * foot — подошва, которая его проминает: два круга [x, z, радиус] от середины полусферы — под пяткой и под подушечками; резина обтягивает стопу и рядом с ней плавно поднимается.
 * Где подошва — tracks.bosu: [высота над полом в середине, уклон по x, уклон по z].
 */
export interface Bosu { kind: 'bosu'; at: [number, number]; r: number; base: number; dome: number; foot: [[number, number, number], [number, number, number]] }

export function bosu(k: Kit, g: Bosu) {
  const o = new THREE.Group(), { r, base, dome, foot: [A, B] } = g, R = (r * r + dome * dome) / (2 * dome);
  o.position.set(g.at[0], 0, g.at[1]);
  k.group.add(o);
  // платформа: плоский низ, скруглённый обод, на нём кольцо, которое держит купол
  const lathe = (list: [number, number][]) => new THREE.LatheGeometry(list.map(([x, y]) => new THREE.Vector2(x, y)), 96), rim = r + 0.02, e = 0.011;
  const side: [number, number][] = Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (i / 8) * Math.PI; return [rim - e + e * Math.cos(a), base / 2 + 0.002 + Math.sin(a) * (base / 2 - 0.004)]; });
  k.add(o, lathe([[0.001, 0.004], [rim - e - 0.03, 0.004], ...side, [r - 0.006, base - 0.002]]), k.mat('rubber'));
  const ring = k.add(o, new THREE.TorusGeometry(r + 0.002, 0.0055, 14, 96), k.mat('plate'), 0, base - 0.001, 0);
  ring.rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) k.add(o, new THREE.CylinderGeometry(0.02, 0.022, 0.006, 20), k.mat('rubber'), (rim - 0.055) * Math.cos((i / 6) * TURN), 0.003, (rim - 0.055) * Math.sin((i / 6) * TURN));
  // купол: сетка по кругам; на выпуклых кольцах против скольжения круги стоят чаще
  const marks = [0.07, 0.115, 0.16, 0.205, 0.25], seg = 96;
  const rows = [...Array.from({ length: 33 }, (_, i) => (r * i) / 32).filter((q) => marks.every((m) => Math.abs(q - m) > 0.0052)), ...marks.flatMap((m) => [-0.0042, -0.0021, 0, 0.0021, 0.0042].map((d) => m + d))].sort((p, q) => p - q);
  const n = rows.length, count = n * (seg + 1), pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), idx: number[] = [], geo = new THREE.BufferGeometry();
  for (let i = 1; i < n; i++) for (let j = 0; j < seg; j++) { const a = (i - 1) * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setIndex(idx);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const skin = k.add(o, geo, k.mat('frame'));
  skin.userData.live = true;
  skin.frustumCulled = false;
  const ax = B[0] - A[0], az = B[1] - A[1], along = ax * ax + az * az, soft = 0.012;
  const set = (y: number, sx: number, sz: number) => {
    for (let i = 0; i < n; i++) {
      const q = rows[i], cap = base + Math.sqrt(Math.max(0, R * R - q * q)) - (R - dome), bump = marks.reduce((s, m) => s + Math.exp(-(((q - m) / 0.0021) ** 2)), 0) * 0.0015;
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * TURN, x = q * Math.cos(a), z = q * Math.sin(a), u = Math.min(1, Math.max(0, ((x - A[0]) * ax + (z - A[1]) * az) / along));
        const d = Math.max(0, Math.hypot(x - A[0] - ax * u, z - A[1] - az * u) - (A[2] + (B[2] - A[2]) * u)), sole = y + sx * x + sz * z + 15 * d * d;
        const h = Math.min(1, Math.max(0, 0.5 + (sole - cap) / (2 * soft))), o3 = (i * (seg + 1) + j) * 3;
        pos[o3] = x; pos[o3 + 1] = sole + (cap - sole) * h - soft * h * (1 - h) + bump * Math.min(1, d / 0.03); pos[o3 + 2] = z;
      }
    }
    const at = (i: number, j: number) => (i * (seg + 1) + ((j + seg) % seg)) * 3;
    for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) {
      const o3 = (i * (seg + 1) + j) * 3;
      if (!i) { nor[o3] = -sx; nor[o3 + 1] = 1; nor[o3 + 2] = -sz; continue; }
      const p = at(Math.min(n - 1, i + 1), j), m = at(i - 1, j), l = at(i, j + 1), w = at(i, j - 1);
      const rx = pos[p] - pos[m], ry = pos[p + 1] - pos[m + 1], rz = pos[p + 2] - pos[m + 2], tx = pos[l] - pos[w], ty = pos[l + 1] - pos[w + 1], tz = pos[l + 2] - pos[w + 2];
      const nx = tz * ry - ty * rz, ny = tx * rz - tz * rx, nz = ty * rx - tx * ry, len = Math.hypot(nx, ny, nz) * (tx * rz - tz * rx < 0 ? -1 : 1) || 1;
      nor[o3] = nx / len; nor[o3 + 1] = ny / len; nor[o3 + 2] = nz / len;
    }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  };
  set(base + dome, 0, 0);
  k.poses.push(({ at }) => { const [y, sx, sz] = at.bosu; set(y, sx, sz); });
}

/**
 * Соревновательная гиря: по размеру как 16 кг (BELLS в scripts/moves/lib/deads2-gear.mjs), а весит kg. За широкую дужку держатся двумя кистями, поэтому её удобно передавать из руки в руку.
 * Где она — tracks[track]: середина рукояти и поворот, рукоять идёт вдоль x.
 */
export interface PassBell { kind: 'passbell'; kg: number; track: string }

export function passbell(k: Kit, g: PassBell) {
  bell({ ...k, badge: (to, geo, _draw, side) => k.badge(to, geo, () => weight(g.kg), side) } as Kit, { kind: 'bell', kg: 16, track: g.track });
}

/** Надпись на гире: вес и «кг». */
function weight(kg: number) {
  const S = 384, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.42}px Unbounded, Manrope, sans-serif`;
  x.fillText(String(kg), S / 2, S * 0.43);
  x.font = `700 ${S * 0.16}px Unbounded, Manrope, sans-serif`;
  x.fillText('КГ', S / 2, S * 0.75);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Hops2Gear = Bosu | PassBell;
export const HOPS2 = { bosu, passbell };
