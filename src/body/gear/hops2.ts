// Снаряды: прыжки, равновесие, броски.
import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from './kit';
import { bell } from './deads2';
import { wall } from './stretch';

const TURN = Math.PI * 2, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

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

/**
 * Боевые канаты с большим махом: руки ходят от бедра до уровня плеча, высокие волны бегут по каждому канату и гаснут, дальше канат лежит на полу до крепления.
 * r — радиус; hand — середина хода правой кисти [от середины, высота, z], swing — на сколько она ходит вверх и вниз; anchor — крепление у пола [канат от середины, z]; waves — сколько волн по длине;
 * calm — с какой доли длины канат уже лежит. Концы — tracks.ropeR и ropeL: [точка в кулаке, направление, куда канат из него выходит]; фаза правой руки — tracks.wave: [cos, sin], левая — на пол-оборота позже.
 */
export interface BigRopes { kind: 'bigropes'; r: number; hand: P3; swing: number; anchor: [number, number]; waves: number; calm: number }

/** Витой канат по точкам, который перестраивается в каждом кадре. Пряди считаются от закреплённого конца, поэтому у крепления они не ползут. */
function snake(m: THREE.Material, rings: number, r: number, twist: number) {
  const seg = 14, n = rings * (seg + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx: number[] = [], geo = new THREE.BufferGeometry(), mesh = new THREE.Mesh(geo, m);
  for (let i = 1; i < rings; i++) for (let j = 0; j < seg; j++) { const a = (i - 1) * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setIndex(idx);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.userData.live = true;
  const t = V(0, 0, 0), u = V(0, 0, 0), w = V(0, 0, 0), e = V(0, 0, 0), f = V(0, 0, 0);
  return {
    mesh,
    set(p: THREE.Vector3[]) {
      let way = 0;
      for (let i = 1; i < rings; i++) way += p[i].distanceTo(p[i - 1]);
      for (let i = 0; i < rings; i++) {
        t.copy(p[Math.min(rings - 1, i + 1)]).sub(p[Math.max(0, i - 1)]).normalize();
        u.set(1, 0, 0).addScaledVector(t, -t.x).normalize();
        w.copy(t).cross(u);
        if (i) way -= p[i].distanceTo(p[i - 1]);
        for (let j = 0; j <= seg; j++) {
          const a = (j / seg) * TURN, c = 3 * a + way * twist, o = (i * (seg + 1) + j) * 3, bump = twist ? 0.055 : 0; // три пряди
          e.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
          f.copy(u).multiplyScalar(-Math.sin(a)).addScaledVector(w, Math.cos(a));
          const R = r * (1 - bump + bump * Math.cos(c));
          pos[o] = p[i].x + e.x * R; pos[o + 1] = p[i].y + e.y * R; pos[o + 2] = p[i].z + e.z * R;
          e.addScaledVector(f, 5 * bump * Math.sin(c)).addScaledVector(t, -5 * bump * Math.sin(c) * 0.5).normalize();
          nor[o] = e.x; nor[o + 1] = e.y; nor[o + 2] = e.z;
        }
      }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
    },
  };
}

export function bigropes(k: Kit, g: BigRopes) {
  const { group, box, bar, tube, mat, add } = k, C = mat('cord'), R = mat('rubber'), F = mat('frame'), S = mat('steel'), { r } = g, [hx, hy, hz] = g.hand, [ax, az] = g.anchor, long = az - hz;
  // крепление: плита на болтах и столбик со шляпкой, середина каната обходит его сзади
  box(group, F, 0.36, 0.014, 0.36, 0, 0.007, az + 0.09, 0.004);
  for (const s of SIDES) for (const e of SIDES) bar(group, S, [s * 0.142, 0.014, az + 0.09 + e * 0.142], [s * 0.142, 0.026, az + 0.09 + e * 0.142], 0.012, 6);
  bar(group, F, [0, 0.012, az + 0.09], [0, 0.17, az + 0.09], ax - r - 0.001, 32);
  bar(group, S, [0, 0.17, az + 0.09], [0, 0.186, az + 0.09], ax + 0.02, 40);
  const lift = 0.014 + r;
  tube(group, C, Array.from({ length: 13 }, (_, i): P3 => { const a = (i / 12) * Math.PI; return [ax * Math.cos(a), lift, az + 0.09 + ax * Math.sin(a)]; }), r * 0.97, 0.01, 14);
  for (const s of SIDES) bar(group, C, [s * ax, lift, az - 0.002], [s * ax, lift, az + 0.092], r * 0.97, 14);

  const ease = (v: number) => { const q = Math.min(1, Math.max(0, v)); return q * q * (3 - 2 * q); }, fall = (q: number, end: number, p: number) => Math.max(0, 1 - q / end) ** p;
  /** Канат за рукой: d — сколько по полу от середины хода кисти, f — фаза кисти. Гребни высокие и ниже к концу, ложбины скоро ложатся на пол. */
  const wave = (s: number, d: number, f: number, to: THREE.Vector3) => {
    const q = d / long, top = (hy + g.swing - r) * fall(q, g.calm, 1.25), low = (hy - g.swing - r) * fall(q, 0.42, 1.5), up = (1 + Math.sin(f - g.waves * TURN * q)) / 2;
    return to.set(s * (hx + (ax - hx) * q), r + low + (top - low) * up ** (1 + 1.1 * ease(q / 0.5)) + (lift - r) * ease((q - 0.9) / 0.09), hz + d);
  };
  const GRIP = 16, FREE = 200, from = 0.5;
  const list = SIDES.map((s) => {
    const sleeve = snake(R, GRIP, r, 0), body = snake(C, FREE, r * 0.97, 52), cap = add(group, new THREE.SphereGeometry(r * 1.02, 24, 16), R);
    cap.userData.live = true;
    group.add(sleeve.mesh, body.mesh);
    return { s, sleeve, body, cap };
  });
  const P = V(0, 0, 0), D = V(0, 0, 0), J = V(0, 0, 0), T = V(0, 0, 0), a = V(0, 0, 0);
  k.poses.push(({ at }) => {
    const f0 = Math.atan2(at.wave[1], at.wave[0]);
    for (const { s, sleeve, body, cap } of list) {
      const v = s < 0 ? at.ropeR : at.ropeL, f = s < 0 ? f0 : f0 + Math.PI;
      P.set(v[0], v[1], v[2]); D.set(v[3], v[4], v[5]).normalize();
      // от кулака канат плавно переходит в волну
      wave(s, from, f, J); wave(s, from + 0.01, f, T); T.sub(J).normalize();
      const H = P.clone().addScaledVector(D, 0.05), gap = H.distanceTo(J), soft = (q: number, to: THREE.Vector3) => {
        const q2 = q * q, q3 = q2 * q;
        return to.copy(H).multiplyScalar(2 * q3 - 3 * q2 + 1).addScaledVector(D, (q3 - 2 * q2 + q) * gap * 1.1).addScaledVector(J, 3 * q2 - 2 * q3).addScaledVector(T, (q3 - q2) * gap * 1.1);
      };
      const near = 46, cut = 0.2;
      sleeve.set(Array.from({ length: GRIP }, (_, i) => (i < 6 ? P.clone().addScaledVector(D, -0.075 + (0.125 * i) / 5) : soft((cut * (i - 5)) / (GRIP - 6), V(0, 0, 0)))));
      body.set(Array.from({ length: FREE }, (_, i) => (i < near ? soft(cut - 0.02 + ((1.02 - cut) * i) / near, V(0, 0, 0)) : wave(s, from + ((long - from) * (i - near)) / (FREE - 1 - near), f, V(0, 0, 0)))));
      cap.position.copy(a.copy(P).addScaledVector(D, -0.075));
    }
  });
  k.reach.push(({ at }) => [at.ropeR, at.ropeL].flatMap((v) => (v ? [V(v[0], v[1] + 0.03, v[2])] : [])));
}

/** Стена с круглой меткой, в которую бросают мяч: z — лицевая сторона, mark — высота середины метки и её радиус. */
export interface AimWall { kind: 'aimwall'; z: number; width: number; height: number; mark: [number, number] }

export function aimwall(k: Kit, { z, width, height, mark: [y, r] }: AimWall) {
  wall(k, { kind: 'wall', z, width, height });
  // метка нарисована только на лицевой стороне: сзади, где стена почти прозрачна, её не видно
  for (const [from, to] of [[0.8, 1], [0, 0.22]]) {
    const o = k.add(k.group, from ? new THREE.RingGeometry(r * from, r * to, 96) : new THREE.CircleGeometry(r * to, 64), k.mat('rubber'), 0, y, z - 0.002);
    o.rotation.y = Math.PI;
    o.castShadow = false;
  }
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Hops2Gear = Bosu | PassBell | BigRopes | AimWall;
export const HOPS2 = { bosu, passbell, bigropes, aimwall };
