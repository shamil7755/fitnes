import * as THREE from 'three';
import { PLATES } from '../free';
import { SIDES, type Kit, type P3 } from '../kit';

// Снаряды только для неподвижных картинок: ягодицы и раздел для девушек.

type Ring = { r: number[][]; step: number };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Мяч: at — середина, r — радиус; flat — плоскости [nx, ny, nz, d], за которые он не заходит: пол, стена, место, где его придавило. ribs — рёбра вокруг большого мяча. */
interface Ball { at: P3; r: number; flat?: number[][]; ribs?: boolean }
function gluteball(k: Kit, g: Ball) {
  const geo = new THREE.SphereGeometry(g.r, 96, 72), P = geo.attributes.position, c = V(...g.at), p = V(), n = V();
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i);
    const lat = Math.asin(Math.max(-1, Math.min(1, p.y / g.r))), wave = Math.abs(((lat / Math.PI) * 18) % 1 - 0.5) * 2;
    if (g.ribs && Math.abs(lat) < 1.2) p.multiplyScalar(1 - 0.007 * Math.max(0, 1 - Math.abs(wave) * 5));
    p.add(c);
    for (const [x, y, z, d] of g.flat ?? []) { const over = p.dot(n.set(x, y, z)) - d; if (over > 0) p.addScaledVector(n, -over); }
    P.setXYZ(i, p.x, p.y, p.z);
  }
  geo.computeVertexNormals();
  k.add(k.group, geo, k.mat('plate'));
}

/** Станок: поручень на двух ножках; along — вдоль чего он идёт, at — его середина [x, z], y — высота, long — длина, r — радиус. */
interface Barre { along: 'x' | 'z'; at: [number, number]; y: number; long: number; r: number }
function glutebarre(k: Kit, g: Barre) {
  const o = new THREE.Group(), h = g.long / 2, F = k.mat('frame'), R = k.mat('rubber'), S = k.mat('steel'), post = h - 0.12;
  o.position.set(g.at[0], 0, g.at[1]);
  if (g.along === 'z') o.rotation.y = Math.PI / 2;
  k.group.add(o);
  k.bar(o, S, [-h, g.y, 0], [h, g.y, 0], g.r, 28);
  k.bar(o, S, [-post, g.y - 0.27, 0], [post, g.y - 0.27, 0], g.r * 0.85, 24);
  for (const s of SIDES) {
    k.bar(o, R, [s * h, g.y, 0], [s * (h + 0.012), g.y, 0], g.r * 1.2, 28);
    k.bar(o, F, [s * post, 0.03, 0], [s * post, g.y - g.r * 0.5, 0], 0.021, 24);
    k.box(o, F, 0.05, 0.04, 0.46, s * post, 0.035, 0, 0.012);
    for (const e of SIDES) k.box(o, R, 0.058, 0.05, 0.05, s * post, 0.026, e * 0.225, 0.014);
  }
}

/** Утяжелитель на голени: tracks[track] — место и поворот, skin — кожа под ним (из bands-ring.mjs), half — половина высоты. */
interface Bag { track: string; skin: Ring; half: number }
function anklebag(k: Kit, { track, skin, half }: Bag) {
  const o = new THREE.Group(), rows = skin.r.length, cols = skin.r[0].length, N = 144, M = 14, pos: number[] = [], idx: number[] = [];
  o.userData.moving = true;
  k.group.add(o);
  const at = (h: number, a: number) => {
    const y = Math.min(rows - 1.001, Math.max(0, h / skin.step + (rows - 1) / 2)), i = Math.floor(y), x = ((a / (2 * Math.PI)) * cols + cols) % cols, j = Math.floor(x) % cols, n = (j + 1) % cols, f = x - Math.floor(x), row = (q: number) => skin.r[q][j] * (1 - f) + skin.r[q][n] * f;
    return (row(i) * (1 - y + i) + row(i + 1) * (y - i)) / 1000;
  };
  for (let m = 0; m <= M; m++) for (let c = 0; c <= N; c++) {
    const t = (m / M) * 2 - 1, h = t * half, a = (c / N) * Math.PI * 2, seam = Math.abs(((c / N) * 9) % 1 - 0.5) * 2; // девять мешочков с песком по кругу
    const q = at(h, a) + 0.0015 + 0.021 * Math.sqrt(Math.max(0, 1 - t ** 6)) * (1 - 0.35 * Math.max(0, seam * 6 - 5));
    pos.push(q * Math.sin(a), h, q * Math.cos(a));
    if (m < M && c < N) { const s = m * (N + 1) + c; idx.push(s, s + 1, s + N + 1, s + 1, s + N + 2, s + N + 1); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  k.add(o, geo, k.mat('rubber'));
  k.poses.push((s) => { const v = s.at[track]; o.position.set(v[0], v[1], v[2]); o.quaternion.set(v[3], v[4], v[5], v[6]); });
}

/** Плинты под блинами штанги: x — середина тумбы от середины грифа, top — высота, z — вдоль, width и depth — размеры. */
interface Plinths { x: number; top: number; z: number; width: number; depth: number }
function gluteplinths(k: Kit, g: Plinths) {
  for (const s of SIDES) {
    const body = g.top - 0.03;
    k.box(k.group, k.mat('frame', s), g.width, body, g.depth, s * g.x, body / 2, g.z, 0.01);
    k.box(k.group, k.mat('rubber', s), g.width + 0.01, 0.03, g.depth + 0.01, s * g.x, g.top - 0.015, g.z, 0.008);
    k.box(k.group, k.mat('rubber', s), 0.004, 0.035, 0.12, s * (g.x + g.width / 2), body * 0.6, g.z, 0.002);
  }
}

/** Низкая степ-платформа на двух опорах: top — высота, long — вдоль x, depth — вдоль z, z — середина. */
interface Step { top: number; long: number; depth: number; z: number }
function aerostep(k: Kit, g: Step) {
  const F = k.mat('frame'), R = k.mat('rubber'), deck = 0.055;
  k.box(k.group, F, g.long, deck, g.depth, 0, g.top - 0.006 - deck / 2, g.z, 0.022);
  k.box(k.group, R, g.long - 0.08, 0.012, g.depth - 0.07, 0, g.top - 0.006, g.z, 0.006);
  for (let i = -3; i <= 3; i++) k.box(k.group, F, g.long - 0.13, 0.003, 0.008, 0, g.top, g.z + (i * (g.depth - 0.12)) / 6, 0.001);
  const h = g.top - deck - 0.004;
  for (const s of SIDES) for (const [w, y] of [[0.2, h * 0.75], [0.24, h * 0.25]]) k.box(k.group, k.mat('plate'), w, h * 0.5 - 0.004, g.depth - 0.03 + (w - 0.2) * 0.8, s * (g.long / 2 - 0.15), y, g.z, 0.014);
}

/**
 * Пояс с цепью и блинами и две тумбы под стопами. belt — точки по поясу [x, y, z, nx, nz, половина ширины] от правого конца к левому, pin — верх штыря с блинами,
 * plates — блины, кг; deck — [высота, от середины до внутреннего края, ширина, глубина, z].
 */
interface BeltRig { belt: number[][]; pin: P3; plates: number[]; deck: [number, number, number, number, number] }
function gluterig(k: Kit, g: BeltRig) {
  const S = k.mat('steel'), F = k.mat('frame'), R = k.mat('rubber'), [top, inner, width, depth, z] = g.deck;
  for (const s of SIDES) {
    const x = s * (inner + width / 2);
    k.box(k.group, R, width, 0.03, depth, x, top - 0.015, z, 0.008);
    k.box(k.group, F, width - 0.02, 0.05, depth - 0.02, x, top - 0.055, z, 0.006);
    for (const a of SIDES) for (const e of SIDES) { const px = x + a * (width / 2 - 0.035), pz = z + e * (depth / 2 - 0.035); k.box(k.group, F, 0.045, top - 0.07, 0.045, px, (top - 0.07) / 2 + 0.01, pz, 0.006); k.box(k.group, R, 0.055, 0.03, 0.055, px, 0.015, pz, 0.008); }
  }
  // пояс — полоса с толщиной
  const pos: number[] = [], idx: number[] = [], n = g.belt.length, thick = 0.009;
  for (const [x, y, zb, nx, nz, h] of g.belt) for (const [o, u] of [[0.001, -1], [0.001, 1], [thick, 1], [thick, -1]]) pos.push(x + nx * o, y + u * h, zb + nz * o);
  for (let i = 0; i < n - 1; i++) for (let e = 0; e < 4; e++) { const a = i * 4 + e, b = i * 4 + ((e + 1) % 4); idx.push(a, b, a + 4, b, b + 4, a + 4); }
  for (const e of [0, (n - 1) * 4]) idx.push(e, e + 1, e + 2, e, e + 2, e + 3);
  let geo: THREE.BufferGeometry = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setIndex(idx);
  geo = geo.toNonIndexed(); geo.computeVertexNormals();
  const m = (R as THREE.MeshStandardMaterial).clone(); // лента видна с обеих сторон
  m.side = THREE.DoubleSide;
  const mesh = k.add(k.group, geo, m);
  mesh.onBeforeRender = () => { m.color.copy((R as THREE.MeshStandardMaterial).color); };
  // цепь: звенья по очереди повёрнуты на четверть оборота
  const pin = V(...g.pin);
  for (const [x, y, zb, nx, nz] of [g.belt[0], g.belt[n - 1]]) {
    const a = V(x + nx * 0.006, y, zb + nz * 0.006), d = pin.clone().sub(a), count = Math.round(d.length() / 0.021), turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    for (let i = 0; i <= count; i++) {
      const t = k.add(k.group, new THREE.TorusGeometry(0.0095, 0.0031, 10, 20), S);
      t.position.copy(a).addScaledVector(d, i / count); t.scale.set(0.8, 1.45, 1);
      t.quaternion.copy(turn).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), (i % 2) * Math.PI / 2));
    }
  }
  // штырь с блинами: они лежат на нижней тарелке
  const low = 0.1;
  k.bar(k.group, S, [pin.x, low - 0.02, pin.z], [pin.x, pin.y - 0.03, pin.z], 0.0125, 20);
  const eye = k.add(k.group, new THREE.TorusGeometry(0.02, 0.005, 12, 28), S); eye.position.copy(pin).y -= 0.012;
  let y = low - 0.02;
  k.bar(k.group, S, [pin.x, y - 0.012, pin.z], [pin.x, y, pin.z], 0.06, 32);
  for (const kg of g.plates) {
    const [r, w] = PLATES[kg], e = 0.006;
    const p = new THREE.LatheGeometry([[0.02, 0], [r - e, 0], [r, e], [r, w - e], [r - e, w], [r * 0.82, w], [r * 0.78, w - 0.005], [r * 0.38, w - 0.005], [r * 0.34, w], [0.02, w]].map(([a, b]) => new THREE.Vector2(a, b)), 72);
    k.add(k.group, p, k.mat('plate'), pin.x, y, pin.z);
    y += w + 0.001;
  }
}

export const GEAR = { gluteball, glutebarre, anklebag, gluteplinths, aerostep, gluterig };
