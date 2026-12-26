import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from '../kit';

// Снаряды неподвижных картинок: лёгкая атлетика — барьер, планка для прыжков в высоту с матом, доска и яма, колодки, санки, ядро, трибуна.

/** Низкий барьер вдоль z: at — середина [x, z], height — верх планки, long — длина. */
interface Hurdle { kind: 'athhurdle'; at: [number, number]; height: number; long: number }
function athhurdle(k: Kit, g: Hurdle) {
  const [x, z] = g.at, r = 0.013;
  for (const s of SIDES) {
    const e = z + s * g.long / 2;
    k.tube(k.group, k.mat('frame'), [[x - 0.17, r, e], [x, r, e], [x + 0.17, r, e]], r, 0.02);
    k.bar(k.group, k.mat('frame'), [x, r, e], [x, g.height - 0.03, e], r);
    for (const q of SIDES) k.bar(k.group, k.mat('rubber'), [x + q * 0.15, r, e], [x + q * 0.18, r, e], r * 1.25);
  }
  k.box(k.group, k.mat('cord'), 0.022, 0.06, g.long + 0.05, x, g.height - 0.03, z, 0.006);
  for (const s of SIDES) k.box(k.group, k.mat('rubber'), 0.024, 0.062, 0.09, x, g.height - 0.03, z + s * g.long * 0.27, 0.006);
}

/** Прыжки в высоту: планка вдоль x на высоте height в точке z, half — до стоек; мат: от планки назад (−z), его высота, ширина и длина. */
interface HighJump { kind: 'athhighjump'; height: number; z: number; half: number; mat: [number, number, number]; gap: number }
function athhighjump(k: Kit, g: HighJump) {
  const { group, mat, box, bar } = k, top = g.height + 0.22;
  for (const s of SIDES) {
    const x = s * g.half;
    box(group, mat('frame'), 0.05, 0.05, 0.5, x, 0.028, g.z, 0.01);
    bar(group, mat('frame'), [x, 0.03, g.z], [x, top, g.z], 0.02);
    bar(group, mat('rubber'), [x, top, g.z], [x, top + 0.012, g.z], 0.022);
    box(group, mat('rubber'), 0.05, 0.05, 0.055, x, g.height - 0.04, g.z, 0.008);
    box(group, mat('steel'), 0.06, 0.006, 0.04, x - s * 0.05, g.height - 0.017, g.z, 0.002);
  }
  k.rod(group, mat('cord'), 0.0145, g.half * 2 - 0.06, 0, g.height, g.z);
  for (const x of [-0.62, 0, 0.62]) k.rod(group, mat('rubber'), 0.015, 0.2, x * g.half, g.height, g.z);
  const [w, h, d] = g.mat, m = g.z - g.gap - d / 2;
  box(group, mat('pad'), w, h * 0.82, d, 0, h * 0.41, m, 0.05);
  box(group, mat('plate'), w + 0.01, h * 0.2, d + 0.01, 0, h * 0.9, m, 0.04);
}

/** Разбег, доска для отталкивания и яма с песком: board — середина доски по z, top — высота дорожки. */
interface LongJump { kind: 'athlongjump'; board: number; top: number; width: number; from: number; pit: number }
function athlongjump(k: Kit, g: LongJump) {
  const { group, mat, box } = k, w = g.width, edge = g.board + 0.42, sand = new THREE.MeshStandardMaterial({ color: 0xc9ad7c, roughness: 1 });
  box(group, mat('rubber'), w, g.top, edge - g.from, 0, g.top / 2, (edge + g.from) / 2, 0.004);
  box(group, mat('cord'), w - 0.06, 0.004, 0.2, 0, g.top, g.board, 0.0015);
  box(group, mat('plate'), w - 0.06, 0.005, 0.06, 0, g.top, g.board + 0.13, 0.0015);
  // песок: ровная площадка с мелкими буграми
  const n = 60, geo = new THREE.PlaneGeometry(w + 0.1, g.pit, n, n).rotateX(-Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.006 * Math.sin(x * 23 + z * 9) * Math.sin(z * 17 - x * 7) + 0.004 * Math.sin(x * 41 - z * 37)); }
  geo.computeVertexNormals();
  k.add(group, geo, sand, 0, 0.03, edge + g.pit / 2 + 0.03);
  for (const s of SIDES) box(group, mat('frame'), 0.05, 0.05, g.pit + 0.11, s * (w / 2 + 0.06), 0.025, edge + g.pit / 2 + 0.03, 0.01);
  box(group, mat('frame'), w + 0.17, 0.05, 0.05, 0, 0.025, edge + g.pit + 0.06, 0.01);
}

/** Стартовые колодки: рейка вдоль z и две подушки; pads — [x, y, z] там, где носок касается подушки, наклон °. */
interface Blocks { kind: 'athblocks'; rail: [number, number]; pads: { at: P3; tilt: number }[]; line: number; top: number }
function athblocks(k: Kit, g: Blocks) {
  const { group, mat, box, bar } = k;
  box(group, mat('steel'), 0.05, 0.02, g.rail[1] - g.rail[0], 0, g.top + 0.011, (g.rail[0] + g.rail[1]) / 2, 0.004);
  for (let z = g.rail[0] + 0.05; z < g.rail[1] - 0.03; z += 0.04) box(group, mat('rubber'), 0.014, 0.002, 0.014, 0, g.top + 0.0215, z, 0.0005);
  for (const z of g.rail) box(group, mat('steel'), 0.16, 0.012, 0.05, 0, g.top + 0.007, z, 0.003);
  for (const { at, tilt } of g.pads) {
    const o = new THREE.Group(), a = tilt * Math.PI / 180, h = 0.17;
    o.position.set(at[0], at[1], at[2]);
    o.rotation.x = -(Math.PI / 2 - a); // плоскость подушки поднимается назад
    group.add(o);
    box(o, mat('rubber'), 0.115, h, 0.018, 0, h / 2 - 0.02, -0.009, 0.006);
    box(o, mat('frame'), 0.12, h, 0.012, 0, h / 2 - 0.02, -0.024, 0.004);
    const up: P3 = [at[0], at[1] + 0.11 * Math.sin(a), at[2] - 0.11 * Math.cos(a) - 0.03], s = Math.sign(at[0]);
    bar(group, mat('steel'), up, [at[0] - s * 0.02, g.top + 0.03, up[2] - 0.08], 0.009);
    box(group, mat('frame'), Math.abs(at[0]) + 0.05, 0.02, 0.05, at[0] / 2, g.top + 0.032, up[2] - 0.08, 0.004);
  }
  box(group, mat('cord'), 0.98, 0.003, 0.05, 0, g.top + 0.0005, g.line, 0.001);
}

/** Пояс (два кольца точек) и лямки от него к санкам: hook — где лямки входят в пояс, sled — середина санок по z. */
interface Sled { kind: 'athsled'; belt: number[][][]; hooks: P3[]; z: number; plates: number }
function athsled(k: Kit, g: Sled) {
  const { group, mat, box, bar } = k, n = g.belt[0].length, L = 0.78, W = 0.5, z = g.z;
  // пояс: наружная и внутренняя сторона
  const c = new THREE.Vector3(), ring = g.belt.map((r) => r.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  ring.flat().forEach((p) => c.add(p));
  c.multiplyScalar(1 / (2 * n));
  const up = new THREE.Vector3();
  ring[1].forEach((p, i) => up.add(p).sub(ring[0][i]));
  up.normalize();
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i < n; i++) for (const [e, t] of [[0, 0], [1, 0], [1, 0.007], [0, 0.007]]) {
    const p = ring[e][i], o = p.clone().sub(c);
    o.addScaledVector(up, -o.dot(up)).normalize();
    pos.push(...p.clone().addScaledVector(o, t).toArray());
  }
  for (let i = 0; i < n; i++) for (let e = 0; e < 4; e++) { const a = i * 4 + e, b = i * 4 + (e + 1) % 4, d = ((i + 1) % n) * 4 + e, f = ((i + 1) % n) * 4 + (e + 1) % 4; idx.push(a, b, d, b, f, d); }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setIndex(idx).toNonIndexed();
  geo.computeVertexNormals();
  const m = mat('rubber');
  m.side = THREE.DoubleSide;
  k.add(group, geo, m);
  // санки: два полоза с загнутыми носами, поперечины, стойка с дисками
  for (const s of SIDES) k.tube(group, mat('frame'), [[s * W / 2, 0.14, z + L / 2 + 0.06], [s * W / 2, 0.022, z + L / 2 - 0.06], [s * W / 2, 0.022, z - L / 2]], 0.022, 0.09);
  for (const e of [-0.3, 0.12]) box(group, mat('frame'), W, 0.04, 0.07, 0, 0.055, z + e, 0.006);
  k.rod(group, mat('frame'), 0.018, W, 0, 0.14, z + L / 2 + 0.06);
  box(group, mat('frame'), 0.3, 0.012, 0.44, 0, 0.08, z - 0.08, 0.004);
  bar(group, mat('steel'), [0, 0.08, z - 0.08], [0, 0.42, z - 0.08], 0.024);
  for (let i = 0; i < g.plates; i++) { const y = 0.088 + i * 0.047; bar(group, mat('plate'), [0, y, z - 0.08], [0, y + 0.043, z - 0.08], 0.21, 56); bar(group, mat('steel'), [0, y + 0.043, z - 0.08], [0, y + 0.0445, z - 0.08], 0.055, 36); }
  // лямки
  const eye: P3 = [0, 0.14, z + L / 2 + 0.08], knot = new THREE.Vector3(...eye).lerp(new THREE.Vector3(0, g.hooks[0][1], g.hooks[0][2]), 0.5);
  for (const h of g.hooks) { k.still(group, h, knot.toArray() as unknown as P3); k.add(group, new THREE.TorusGeometry(0.013, 0.004, 10, 24), mat('steel'), h[0], h[1], h[2]).rotation.y = Math.PI / 2; }
  k.still(group, knot.toArray() as unknown as P3, eye);
  k.add(group, new THREE.TorusGeometry(0.016, 0.005, 10, 24), mat('steel'), knot.x, knot.y, knot.z).rotation.y = Math.PI / 2;
}

/** Ядро или мяч: середина и радиус; soft — мяч из резины. */
interface Shot { kind: 'athshot'; at: P3; r: number; soft?: boolean }
function athshot(k: Kit, g: Shot) {
  k.add(k.group, new THREE.SphereGeometry(g.r, 48, 32), k.mat(g.soft ? 'cord' : 'steel'), g.at[0], g.at[1], g.at[2]);
}

/** Ступени трибуны вдоль z: from — z первого ребра, rise и run — высота и глубина ступени, count — сколько; rail — поручень справа или слева (x). */
interface Stairs { kind: 'athstairs'; from: number; rise: number; run: number; count: number; width: number; rail: number }
function athstairs(k: Kit, g: Stairs) {
  const { group, mat, box } = k;
  for (let i = 0; i < g.count; i++) {
    const y = (i + 1) * g.rise, z = g.from + i * g.run, d = (g.count - i) * g.run;
    box(group, mat('frame'), g.width, g.rise, d, 0, y - g.rise / 2, z + d / 2, 0.004);
    box(group, mat('cord'), g.width - 0.02, 0.004, 0.035, 0, y + 0.0005, z + 0.025, 0.001);
  }
  const slope = g.rise / g.run, y = (z: number) => (z - g.from) * slope + g.rise + 0.88, a = g.from + 0.15, b = g.from + g.run * (g.count - 0.5);
  k.tube(group, mat('steel'), [[g.rail, g.rise, a], [g.rail, y(a), a], [g.rail, y(b), b], [g.rail, g.count * g.rise, b]], 0.02, 0.09);
}

export const GEAR = { athhurdle, athhighjump, athlongjump, athblocks, athsled, athshot, athstairs };
