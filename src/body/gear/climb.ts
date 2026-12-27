import * as THREE from 'three';
import { pinchplates } from './grips';
import { creased, SIDES, type Kit, type Sample, type Side } from './kit';

// Снаряды: выходы силой, канат, фингерборд.

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/**
 * Фингерборд на своей раме. Доска висит перед человеком, её лицо — в плоскости z = 0; под доской пусто, ноги проходят между стойками.
 * top — верх доски, м; там слоперы — скруглённый край радиуса round. rows — полки под ним: [верх полки от верха доски, глубина, скругление кромки, м].
 * Все эти числа берёт из одного места расчёт (scripts/moves/lib/climb-board.mjs), чтобы пальцы лежали на дереве.
 */
export interface Fingerboard { kind: 'fingerboard'; top: number; round: number; rows: [number, number, number][] }

/**
 * Гимнастические кольца на высокой раме: bar — ось верхней балки, barR — её радиус, half — крепление строп от середины, R — радиус осевой линии кольца, r — радиус трубы.
 * Кольца двигаются вместе с кистями: tracks.ring — середина трубы в правой ладони и поворот (x — вдоль рукояти, y — от ладони к середине кольца), слева — отражение.
 * Стропы всегда прямые и натянутые: длину держит расчёт (scripts/moves/lib/climb-rings.mjs).
 */
export interface SwingRings { kind: 'swingrings'; bar: number; barR: number; half: number; R: number; r: number }

/** Высокая рама: две стойки по бокам и балка между ними. Впереди и позади человека пусто: ноги могут качаться. */
function portal(k: Kit, height: number, r: number, half = 0.8, deep = 0.6) {
  const { group, box, beam, bar, feet, mat } = k, P = 0.075;
  for (const s of SIDES) {
    const F = mat('frame', s), R = mat('rubber', s), x = s * (half + P / 2);
    box(group, F, P, height + 0.07, P, x, (height + 0.07) / 2, 0);
    box(group, R, P + 0.006, 0.02, P + 0.006, x, height + 0.076, 0, 0.008);
    box(group, F, P, 0.055, 2 * deep, x, 0.034, 0);
    feet(group, [[x, 0, -deep], [x, 0, deep]], 0.09, 0.05, s);
    for (const e of SIDES) beam(group, F, [x, 0.05, e * (deep - 0.12)], [x, 0.66, e * 0.02], 0.04, 0.045);
    bar(group, F, [x - s * (P / 2 + 0.024), height, 0], [x, height, 0], r * 1.7, 28);
  }
  bar(group, mat('steel'), [-half, height, 0], [half, height, 0], r, 32);
}

/** Лента, точки которой меняются в каждом кадре: p — середина, x — вдоль ширины, n — лицевая сторона. Замкнута в петлю. */
function webbing(k: Kit, n: number, w: number, t: number) {
  const geo = new THREE.BufferGeometry(), idx: number[] = [], pos = new THREE.BufferAttribute(new Float32Array(n * 8 * 3), 3).setUsage(THREE.DynamicDrawUsage), nor = pos.clone().setUsage(THREE.DynamicDrawUsage);
  // четыре грани, у каждой свои вершины: рёбра остаются чёткими
  for (let i = 0; i < n; i++) for (let f = 0; f < 4; f++) { const a = i * 8 + f * 2, b = ((i + 1) % n) * 8 + f * 2; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setIndex(idx).setAttribute('position', pos).setAttribute('normal', nor);
  const mesh = k.add(k.group, geo, k.mat('cord')), c = V(), u = V(), W = V();
  mesh.userData.live = mesh.userData.moving = true;
  mesh.frustumCulled = false;
  return (pts: { p: THREE.Vector3; x: THREE.Vector3; n: THREE.Vector3 }[]) => {
    pts.forEach(({ p, x, n: o }, i) => {
      const q = [[-1, 0], [1, 0], [1, 1], [-1, 1]], face = [u.copy(o).negate().toArray(), W.copy(x).toArray(), o.toArray(), W.copy(x).negate().toArray()];
      for (let f = 0; f < 4; f++) [q[f], q[(f + 1) % 4]].forEach(([e, d], j) => {
        c.copy(p).addScaledVector(x, (e * w) / 2).addScaledVector(o, d * t);
        pos.setXYZ(i * 8 + f * 2 + j, c.x, c.y, c.z);
        nor.setXYZ(i * 8 + f * 2 + j, face[f][0], face[f][1], face[f][2]);
      });
    });
    pos.needsUpdate = nor.needsUpdate = true;
  };
}

export function swingrings(k: Kit, g: SwingRings) {
  portal(k, g.bar, g.barR);
  const N = 12, M = 22, smooth = (u: number) => u * u * (3 - 2 * u), Y = V(0, 1, 0), m = new THREE.Matrix4();
  const parts = SIDES.map((side) => {
    const ring = k.add(k.group, new THREE.TorusGeometry(g.R, g.r, 22, 72), k.mat('frame')), buckle = new THREE.Group();
    ring.userData.moving = buckle.userData.moving = true;
    k.group.add(buckle);
    k.box(buckle, k.mat('steel'), 0.045, 0.032, 0.018, 0, 0, 0, 0.004);
    k.box(buckle, k.mat('rubber'), 0.024, 0.015, 0.022, 0, 0.002, 0, 0.003);
    return { side, ring, buckle, band: webbing(k, 2 * (N + 1) + 2 * (M - 1), 0.032, 0.0024) };
  });
  const spot = (side: Side, { at }: Sample) => {
    const v = at.ring, q = side < 0 ? new THREE.Quaternion(v[3], v[4], v[5], v[6]) : new THREE.Quaternion(v[3], -v[4], -v[5], v[6]), up = Y.clone().applyQuaternion(q);
    return { q, up, p: V(-side * v[0], v[1], v[2]), d: V(-side, 0, 0).applyQuaternion(q) };
  };
  k.poses.push((s) => {
    for (const { side, ring, buckle, band } of parts) {
      const { q, up, p, d } = spot(side, s), T = p.clone().addScaledVector(up, 2 * g.R), B = V(side * g.half, g.bar, 0), line = B.clone().sub(T).normalize();
      ring.quaternion.copy(q);
      ring.position.copy(p).addScaledVector(up, g.R);
      // лента у кольца идёт вдоль его трубы, у балки — вдоль балки, между ними плавно поворачивается
      const a0 = Math.atan2(d.z, d.x), a1 = side > 0 ? 0 : Math.PI, turn = Math.atan2(Math.sin(a0 - a1), Math.cos(a0 - a1)), ra = g.r + 0.0004, rb = g.barR + 0.0004;
      const pts: { p: THREE.Vector3; x: THREE.Vector3; n: THREE.Vector3 }[] = [];
      const put = (f: number, dy: number, out: number, tilt: number) => {
        const a = a1 + turn * (1 - smooth(f)), x = V(Math.cos(a), 0, Math.sin(a)).addScaledVector(line, -Math.cos(a) * line.x - Math.sin(a) * line.z).normalize(), n = x.clone().cross(line).normalize();
        pts.push({ p: T.clone().lerp(B, f).addScaledVector(line, dy).addScaledVector(n, out), x, n: n.multiplyScalar(Math.cos(tilt)).addScaledVector(line, Math.sin(tilt)) });
      };
      const gap = (f: number) => (f < 0.3 ? THREE.MathUtils.lerp(ra, 0.003, smooth(f / 0.3)) : f > 0.62 ? THREE.MathUtils.lerp(0.003, rb, smooth((f - 0.62) / 0.38)) : 0.003);
      for (let i = 0; i <= N; i++) { const e = Math.PI + (i / N) * Math.PI; put(0, Math.sin(e) * ra, Math.cos(e) * ra, e); }
      for (let i = 1; i < M; i++) put(i / M, 0, gap(i / M), 0);
      for (let i = 0; i <= N; i++) { const e = (i / N) * Math.PI; put(1, Math.sin(e) * rb, Math.cos(e) * rb, e); }
      for (let i = M - 1; i > 0; i--) put(i / M, 0, -gap(i / M), Math.PI);
      band(pts);
      const f = 0.45, a = a1 + turn * (1 - smooth(f)), x = V(Math.cos(a), 0, Math.sin(a)).addScaledVector(line, -Math.cos(a) * line.x - Math.sin(a) * line.z).normalize();
      buckle.position.copy(T).lerp(B, f);
      buckle.quaternion.setFromRotationMatrix(m.makeBasis(x, line, x.clone().cross(line)));
    }
  });
  k.reach.push((s) => SIDES.flatMap((side) => { const { up, p, d } = spot(side, s), c = p.clone().addScaledVector(up, g.R); return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => c.clone().addScaledVector(d, a * (g.R + g.r)).addScaledVector(up, b * (g.R + g.r))); }));
}

/**
 * Канат из трёх прядей на балке высокой рамы: bar — ось балки, barR — её радиус, z — где стоит рама, r — радиус каната, long — длина каната, half и deep — ширина и вылет рамы.
 * tracks.rope0, rope1, … — точки осевой линии сверху вниз, по две в каждой (x, y, z подряд), первая — под балкой. Пряди идут по длине от крепления, поэтому висящий канат не скользит;
 * если точек не хватило на всю длину, конец продолжается прямо.
 */
export interface ClimbLine { kind: 'climbline'; bar: number; barR: number; z: number; r: number; long: number; half?: number; deep?: number }

export function climbline(k: Kit, g: ClimbLine) {
  const still = new THREE.Group(), S = k.mat('steel'), Y = V(0, 1, 0);
  still.position.z = g.z;
  k.group.add(still);
  portal({ ...k, group: still }, g.bar, g.barR, g.half, g.deep);
  // хомут на балке и кольцо под ним: на нём висит канат
  k.bar(still, S, [-0.035, g.bar, 0], [0.035, g.bar, 0], g.barR + 0.009, 32);
  k.box(still, S, 0.03, 0.03, 0.02, 0, g.bar - g.barR - 0.018, 0, 0.005);
  k.add(still, new THREE.TorusGeometry(0.02, 0.0055, 12, 32), S, 0, g.bar - g.barR - 0.042, 0);
  // сечение — три круглые пряди; у каждой свои вершины, поэтому ложбинки между ними чёткие
  const A = 7, M = Math.round(g.long / 0.01), R = g.r * 0.54, q = g.r * 0.5, lead = g.r * 7, W = 3 * A, ring: number[][] = [];
  for (let s = 0; s < 3; s++) for (let j = 0; j < A; j++) { const a = ((j / (A - 1)) * 2 - 1) * (Math.PI / 3), d = R * Math.cos(a) + Math.sqrt(q * q - (R * Math.sin(a)) ** 2), t = (s * 2 * Math.PI) / 3; ring.push([d, a + t, Math.atan2(d * Math.sin(a), d * Math.cos(a) - R) + t]); }
  const geo = new THREE.BufferGeometry(), idx: number[] = [], pos = new THREE.BufferAttribute(new Float32Array((M + 1) * W * 3), 3).setUsage(THREE.DynamicDrawUsage), nor = pos.clone().setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < M; i++) for (let s = 0; s < 3; s++) for (let j = 0; j < A - 1; j++) { const a = i * W + s * A + j, b = a + W; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setIndex(idx).setAttribute('position', pos).setAttribute('normal', nor);
  const mesh = k.add(k.group, geo, k.mat('cord'));
  mesh.userData.live = mesh.userData.moving = true;
  mesh.frustumCulled = false;
  const ends = [0, 1].map(() => { const o = new THREE.Group(); o.userData.moving = true; k.group.add(o); k.bar(o, k.mat('rubber'), [0, -0.038, 0], [0, 0.038, 0], g.r * 1.14, 28); return o; });
  const P: THREE.Vector3[] = [], line = Array.from({ length: M + 1 }, () => V()), t = V(), was = V(), u = V(), w = V(), turn = new THREE.Quaternion();
  const read = ({ at }: Sample) => { const v: number[] = []; for (let i = 0; at[`rope${i}`]; i++) v.push(...at[`rope${i}`]); const n = v.length / 3; while (P.length < n) P.push(V()); P.length = n; P.forEach((p, i) => p.set(v[i * 3], v[i * 3 + 1], v[i * 3 + 2])); return P; };
  k.poses.push((s) => {
    const fine = new THREE.CatmullRomCurve3(read(s), false, 'centripetal').getPoints((P.length - 1) * 9);
    // точки через сантиметр каната
    let i = 0, from = 0, len = fine[1].distanceTo(fine[0]);
    line.forEach((p, m) => {
      const d = (m * g.long) / M;
      while (i < fine.length - 2 && from + len < d) { from += len; i++; len = fine[i + 1].distanceTo(fine[i]); }
      p.copy(fine[i]).lerp(fine[i + 1], (d - from) / len);
    });
    line.forEach((p, m) => {
      t.copy(line[Math.min(M, m + 1)]).sub(line[Math.max(0, m - 1)]).normalize();
      if (m) u.applyQuaternion(turn.setFromUnitVectors(was, t)); else u.set(0, 0, 1);
      u.addScaledVector(t, -u.dot(t)).normalize();
      w.copy(t).cross(u);
      was.copy(t);
      const f = (((m * g.long) / M) * 2 * Math.PI) / lead;
      ring.forEach(([d, a, n], j) => {
        const c = Math.cos(a + f) * d, e = Math.sin(a + f) * d, x = Math.cos(n + f), y = Math.sin(n + f), o = m * W + j;
        pos.setXYZ(o, p.x + u.x * c + w.x * e, p.y + u.y * c + w.y * e, p.z + u.z * c + w.z * e);
        nor.setXYZ(o, u.x * x + w.x * y, u.y * x + w.y * y, u.z * x + w.z * y);
      });
    });
    pos.needsUpdate = nor.needsUpdate = true;
    ends.forEach((o, e) => { const m = e ? M - 3 : 3; o.position.copy(line[m]); o.quaternion.setFromUnitVectors(Y, t.copy(line[m - 3]).sub(line[m + 3]).normalize()); });
  });
  k.reach.push((s) => { const p = read(s); return [p[0].clone(), p[p.length - 1].clone()]; });
}

/** По два сложенных гладких блина в каждой руке: те же, что в щипке одной рукой. tracks.pinch — верх блинов под правой ладонью, слева — отражение. */
export interface PinchPair { kind: 'pinchpair'; kg: number; r: number; wide: number }

export function pinchpair(k: Kit, g: PinchPair) {
  for (const side of SIDES) {
    const own: Kit = { ...k, poses: [], reach: [] }, mine = (s: Sample): Sample => ({ ...s, at: { ...s.at, pinch: [-side * s.at.pinch[0], s.at.pinch[1], s.at.pinch[2]] } });
    pinchplates(own, { ...g, kind: 'pinchplates' });
    k.poses.push((s) => own.poses.forEach((f) => f(mine(s))));
    k.reach.push((s) => own.reach.flatMap((f) => f(mine(s))));
  }
}

/** Надпись на торце полки: глубина зацепки. */
function ink(text: string) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 64;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 46px Manrope, sans-serif';
  x.fillText(text, 128, 35);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function fingerboard(k: Kit, g: Fingerboard) {
  const { group, box, beam, feet, mat, add } = k, W = mat('plate'), F = mat('frame'), half = 0.31, deep = 0.075, roof = 0.04, last = g.rows.length - 1;
  /** Брус вдоль x из разреза: точки [z, y], arcs уже внутри. */
  const slab = (pts: [number, number][], x0: number, x1: number, m = W) => {
    const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
    add(group, creased(new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }).rotateY(-Math.PI / 2)), m, x1, 0, 0);
  };
  /** Скруглённый верхний край: от (r, y) по дуге к (0, y − r). */
  const lip = (y: number, r: number, n: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (Math.PI / 2); return [r - r * Math.sin(a), y - r + r * Math.cos(a)]; });
  const first = g.top + g.rows[0][0] + roof;
  // слоперы слева и справа, между ними — площадка с обычной кромкой
  for (const [x0, x1, r] of [[-half, -0.095, g.round], [-0.093, 0.093, 0.014], [0.095, half, g.round]]) slab([[deep, first], [deep, g.top], ...lip(g.top, r, r > 0.03 ? 28 : 10), [0, first]], x0, x1);
  // полки во всю ширину и перегородки между зацепками
  g.rows.forEach(([dy, depth, r], i) => {
    const y = g.top + dy, low = i < last ? g.top + g.rows[i + 1][0] + roof : y - 0.026;
    slab([[deep, low], [deep, y], ...lip(y, r, 8), [0, low]], -half, half);
    for (const [a, b] of [[-half, -0.287], [-0.128, -0.048], [0.048, 0.128], [0.287, half]]) box(group, W, b - a, roof + 0.004, depth + 0.01, (a + b) / 2, y + roof / 2, (depth + 0.01) / 2 + 0.0004, 0.002);
    box(group, W, 2 * half - 0.001, roof + 0.004, deep - depth, 0, y + roof / 2, (deep + depth) / 2, 0.001);
    const face = k.badge(group, new THREE.PlaneGeometry(0.052, 0.013), () => ink(`${Math.round(depth * 1000)} мм`));
    face.position.set(0, (y - r + low) / 2, -0.0008);
    face.rotation.y = Math.PI;
  });
  // щит за доской, стойки и опора на полу: всё позади доски
  const y0 = g.top + g.rows[last][0] - 0.026, x = 0.42, z = deep + 0.018 + 0.035, up = g.top + 0.07;
  box(group, F, 2 * x + 0.09, up - y0 + 0.02, 0.018, 0, (up + y0 - 0.02) / 2, deep + 0.0095, 0.004);
  for (const s of SIDES) {
    const M = mat('frame', s), R = mat('rubber', s);
    box(group, M, 0.07, up + 0.03, 0.07, s * x, (up + 0.03) / 2, z);
    box(group, R, 0.076, 0.02, 0.076, s * x, up + 0.036, z, 0.008);
    box(group, M, 0.07, 0.055, 1.2, s * x, 0.034, z + 0.05);
    feet(group, [[s * x, 0, z - 0.53], [s * x, 0, z + 0.63]], 0.084, 0.05, s);
    beam(group, M, [s * x, 0.05, z + 0.52], [s * x, 0.62, z + 0.02], 0.04, 0.045);
    for (const h of [up - 0.05, y0 + 0.03]) for (const e of [-1, 1]) k.bar(group, mat('steel'), [s * x + e * 0.018, h, deep - 0.002], [s * x + e * 0.018, h, deep + 0.004], 0.006, 12);
  }
  box(group, F, 2 * x, 0.055, 0.06, 0, 0.034, z + 0.55);
  box(group, F, 2 * x, 0.06, 0.05, 0, up - 0.03, z);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type ClimbGear = Fingerboard | SwingRings | PinchPair | ClimbLine;
export const CLIMB = { fingerboard, swingrings, pinchpair, climbline };
