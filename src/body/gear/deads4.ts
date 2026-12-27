import * as THREE from 'three';
import { SHAFT } from './free';
import { SIDES, corners, type Kit, type Sample } from './kit';
import { latpull, type LatPull } from './pull';

// Снаряды: становые и наклоны: варианты.

/**
 * Штанга подвешена на цепях: с каждой стороны петля перекинута через штырь рамы и проходит под грифом. x — от середины, peg — штырь [высота, z, радиус],
 * links — звеньев в каждой половине петли, pitch — шаг цепи: внизу гриф лежит в натянутых петлях, поднялся — цепь провисает под ним.
 */
export interface HungChains { kind: 'hungchains'; x: number; peg: [number, number, number]; links: number; pitch: number }
/**
 * Лента-петля от кулаков к стойке: путь правой полосы — в tracks[track + 0…], по две точки [x, y, z, x, y, z], count — сколько всего точек; левая — отражение.
 * По дороге полоса поворачивается с плоского (поперёк тела) на ребро и обходит стойку post [y, z, радиус]. rest — длина в покое, м.
 */
export interface LongBand { kind: 'longband'; track: string; count: number; width: number; thick: number; rest: number; post: [number, number, number] }
/** Тренажёр для тяги верхнего блока спинкой к человеку: сиденье впереди башни, гриф висит на тросе. */
export interface LatBack { kind: 'latback'; machine: Omit<LatPull, 'kind'>; bar: [number, number] }
/** Скользящие диски под пятками: x — от середины, где они сейчас по z — tracks.glide. */
export interface HeelGliders { kind: 'heelgliders'; x: number; r: number; thick: number }
/** Лёгкая палка вдоль спины: середина и поворот — в tracks.stick (ось — y), long — длина, r — радиус. */
export interface SpineStick { kind: 'spinestick'; r: number; long: number }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

// ---------- цепь ----------
const LINK = { a: 0.0066, l: 0.037, w: 0.0172 }; // радиус прутка, половина длины и ширины звена, м
/** Сетка из count звеньев: put(i, a, b, поворот вокруг хода) ставит звено между двумя узлами цепи. */
function chainMesh(count: number) {
  const { a, l, w } = LINK, arc = 5, seg = 6, way: number[][] = [], pos: number[] = [], nor: number[] = [], one: number[] = [], idx: number[] = [];
  for (const e of [1, -1]) for (let i = 0; i <= arc; i++) { const f = (i / arc) * Math.PI, c = e * Math.cos(f), s = e * Math.sin(f); way.push([w * c, e * (l - w) + w * s, c, s]); }
  const n = way.length, size = n * seg;
  way.forEach(([x, y, nx, ny]) => { for (let j = 0; j < seg; j++) { const f = (j / seg) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f); pos.push(x + a * c * nx, y + a * c * ny, a * s); nor.push(c * nx, c * ny, s); } });
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const p = i * seg + j, q = i * seg + ((j + 1) % seg), r = ((i + 1) % n) * seg + j, t = ((i + 1) % n) * seg + ((j + 1) % seg); one.push(p, q, r, q, t, r); }
  for (let i = 0; i < count; i++) for (const v of one) idx.push(v + i * size);
  const geo = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(size * count * 3), 3), N = new THREE.BufferAttribute(new Float32Array(size * count * 3), 3);
  geo.setAttribute('position', P); geo.setAttribute('normal', N); geo.setIndex(idx);
  const y = V(), z = V(), x = V(), mid = V(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), t = new THREE.Quaternion(), p = V();
  return {
    geo,
    put(i: number, from: THREE.Vector3, to: THREE.Vector3, tilt: number) {
      y.copy(to).sub(from).normalize(); z.set(1, 0, 0).addScaledVector(y, -y.x).normalize(); x.crossVectors(y, z);
      q.setFromRotationMatrix(m.makeBasis(x, y, z)).premultiply(t.setFromAxisAngle(y, tilt));
      mid.copy(from).add(to).multiplyScalar(0.5);
      for (let v = 0; v < size; v++) {
        p.set(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]).applyQuaternion(q).add(mid); P.setXYZ(i * size + v, p.x, p.y, p.z);
        p.set(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]).applyQuaternion(q); N.setXYZ(i * size + v, p.x, p.y, p.z);
      }
    },
    done() { P.needsUpdate = N.needsUpdate = true; },
  };
}

type Pt = [number, number]; // [z, y]
const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** Точка на ломаной через s метров от начала. */
function onWay(way: Pt[], s: number): Pt {
  for (let i = 1; i < way.length; i++) { const d = dist(way[i - 1], way[i]); if (s <= d || i === way.length - 1) { const k = d ? s / d : 0; return [way[i - 1][0] + (way[i][0] - way[i - 1][0]) * k, way[i - 1][1] + (way[i][1] - way[i - 1][1]) * k]; } s -= d; }
  return way[0];
}
/** Свободно висящая цепь длины long от a до b: точка через s метров от a. */
function sagging(a: Pt, b: Pt, long: number) {
  const h = Math.max(0.004, Math.abs(b[0] - a[0])), v = b[1] - a[1], e = b[0] < a[0] ? -1 : 1, L = Math.max(long, Math.hypot(h, v) * 1.0005), K = Math.sqrt(L * L - v * v) / h;
  let lo = 1e-4, hi = 14;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (Math.sinh(m) / m < K) lo = m; else hi = m; }
  const c = h / (lo + hi), u1 = Math.atanh(v / L) - (lo + hi) / 2;
  return (s: number): Pt => { const u = Math.asinh(Math.sinh(u1) + s / c); return [a[0] + e * (u - u1) * c, a[1] + c * (Math.cosh(u) - Math.cosh(u1))]; };
}

export function hungchains(k: Kit, g: HungChains) {
  const count = 2 * g.links + 2, P = g.pitch, [yp, zp, r] = g.peg, half = P / 2, top = yp + r + LINK.a, under = SHAFT.r + LINK.a, long = (count - 1) * P;
  const from: Pt = [zp - half, top], to: Pt = [zp + half, top], parts = SIDES.map((s) => {
    const mesh = chainMesh(count), o = k.add(k.group, mesh.geo, k.mat('steel', s));
    o.userData.live = o.userData.moving = true;
    o.frustumCulled = false;
    return { x: s * g.x, mesh };
  });
  const nodes = Array.from({ length: count }, () => V());
  k.poses.push(({ bar }) => {
    if (!bar) return;
    const [y, z] = bar;
    // натянутая петля: вниз, под грифом, вверх
    const tight: Pt[] = [from, [z - half, y - under], [z + half, y - under], to], full = dist(tight[0], tight[1]) + P + dist(tight[2], tight[3]), loose = smooth((long - full) / 0.07);
    // провисшая: задняя половина лежит на грифе, остальное свободно висит от него до штыря
    const dz = z - from[0], dy = y - from[1], d = Math.hypot(dz, dy), touch: Pt = [z + (dy / d) * half, y - (dz / d) * half], straight = dist(from, touch), rest = sagging(touch, to, long - straight);
    nodes.forEach((n, i) => {
      const s = i * P, a = onWay(tight, (s / long) * full), b = s < straight ? onWay([from, touch], s) : rest(s - straight);
      n.set(0, a[1] + (b[1] - a[1]) * loose, a[0] + (b[0] - a[0]) * loose);
    });
    for (const { x, mesh } of parts) {
      for (const n of nodes) n.x = x;
      for (let i = 0; i < count; i++) mesh.put(i, nodes[i], nodes[(i + 1) % count], (i % 2 ? 1 : -1) * Math.PI / 4);
      mesh.done();
    }
  });
}

// ---------- лента ----------
const EDGES = [[1, 1, 0, 1], [-1, 1, 0, 1], [-1, 1, -1, 0], [-1, -1, -1, 0], [-1, -1, 0, -1], [1, -1, 0, -1], [1, -1, 1, 0], [1, 1, 1, 0]]; // [поперёк, вверх, нормаль поперёк, нормаль вверх]
export function longband(k: Kit, g: LongBand) {
  const [yp, zp, r] = g.post, ROWS = 110, ROW = 8, TURN = 14, R = r + g.thick / 2 + 0.0005;
  const X = V(1, 0, 0), Y = V(0, 1, 0), pts = Array.from({ length: g.count }, () => V());
  const parts = SIDES.map((s) => {
    const geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array((ROWS + 1) * ROW * 3), 3), nor = new THREE.BufferAttribute(new Float32Array((ROWS + 1) * ROW * 3), 3), idx: number[] = [];
    for (let i = 0; i < ROWS; i++) for (let f = 0; f < 4; f++) { const a = i * ROW + f * 2, b = a + ROW, [c, d] = s < 0 ? [a + 1, b] : [b, a + 1]; idx.push(a, c, d, b, s < 0 ? a + 1 : b + 1, s < 0 ? b + 1 : a + 1); }
    geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setIndex(idx);
    const o = k.add(k.group, geo, k.mat('cord'));
    o.userData.live = o.userData.moving = true;
    o.frustumCulled = false;
    return { pos, nor };
  });
  const e = V(), n = V(), t = V(), p = V(), c = V(), free = ROWS - TURN;
  k.poses.push(({ at }) => {
    if (!at[g.track + '0']) return;
    for (let i = 0; i < g.count; i++) { const l = at[g.track + Math.floor(i / 2)], j = (i % 2) * 3; pts[i].set(l[j], l[j + 1], l[j + 2]); }
    const way = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), last = pts[g.count - 1], a0 = Math.atan2(last.x, -(last.z - zp)); // угол на стойке: 0 — сзади
    let long = Math.abs(a0) * R;
    for (let i = 1; i < g.count; i++) long += pts[i].distanceTo(pts[i - 1]);
    const width = g.width / Math.sqrt(Math.max(1, long / g.rest)), twist = g.count - 2;
    for (let i = 0; i <= ROWS; i++) {
      // последний участок полоса поворачивается на ребро, у стойки она уже стоит
      if (i <= free) {
        const f = i / free, x = f * (g.count - 1); way.getPoint(f, p); way.getTangent(f, t);
        e.copy(X).lerp(Y, smooth((x - twist) / 0.85));
      } else {
        const a = a0 * (1 - (i - free) / TURN); p.set(R * Math.sin(a), yp, zp - R * Math.cos(a)); t.set(Math.cos(a), 0, Math.sin(a)); if (a0 > 0) t.negate();
        e.copy(Y);
      }
      e.addScaledVector(t, -e.dot(t)).normalize();
      n.crossVectors(t, e).normalize();
      // верх, кромка, низ, другая кромка — у каждой грани свои точки; левая полоса — отражение правой
      EDGES.forEach(([w, h, ce, cn], j) => {
        c.copy(p).addScaledVector(e, (w * width) / 2).addScaledVector(n, (h * g.thick) / 2);
        parts.forEach(({ pos }, s) => pos.setXYZ(i * ROW + j, s ? -c.x : c.x, c.y, c.z));
        c.copy(e).multiplyScalar(ce).addScaledVector(n, cn);
        parts.forEach(({ nor }, s) => nor.setXYZ(i * ROW + j, s ? -c.x : c.x, c.y, c.z));
      });
    }
    for (const { pos, nor } of parts) pos.needsUpdate = nor.needsUpdate = true;
  });
}

// ---------- тренажёр и диски ----------
export function latback(k: Kit, g: LatBack) {
  const turned = new THREE.Group(), own: Kit['poses'] = [];
  turned.rotation.y = Math.PI;
  k.group.add(turned);
  latpull({ ...k, group: turned, poses: own, reach: [] }, { kind: 'latpull', ...g.machine });
  k.poses.push((s) => { for (const f of own) f({ ...s, bar: g.bar }); });
}

export function heelgliders(k: Kit, g: HeelGliders) {
  const o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  for (const s of SIDES) {
    k.bar(o, k.mat('plate'), [s * g.x, 0, 0], [s * g.x, g.thick, 0], g.r, 56, g.r - 0.006);
    k.bar(o, k.mat('rubber'), [s * g.x, g.thick - 0.002, 0], [s * g.x, g.thick + 0.0006, 0], g.r * 0.8, 56);
  }
  const put = ({ at }: Sample) => { if (at.glide) o.position.z = at.glide[0]; };
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

export function spinestick(k: Kit, g: SpineStick) {
  const o = new THREE.Group(), h = g.long / 2, put = ({ at }: Sample) => { const q = at.stick; if (q) { o.position.set(q[0], q[1], q[2]); o.quaternion.set(q[3], q[4], q[5], q[6]); } };
  o.userData.moving = true;
  k.group.add(o);
  k.bar(o, k.mat('steel'), [0, -h, 0], [0, h, 0], g.r, 32);
  for (const s of SIDES) k.bar(o, k.mat('rubber'), [0, s * (h - 0.03), 0], [0, s * (h + 0.004), 0], g.r + 0.0015, 32);
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Deads4Gear = HungChains | LongBand | LatBack | HeelGliders | SpineStick;
export const DEADS4 = { hungchains, longband, latback, heelgliders, spinestick };
