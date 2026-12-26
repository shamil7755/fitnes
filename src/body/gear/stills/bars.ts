import * as THREE from 'three';
import { SIDES, type Kit, type P3 } from '../kit';

// Снаряды неподвижных картинок «турник и брусья»: рама с перекладиной, кольца, петли, полотенца, канат, V-рукоять, параллеты, шест.
// Всё стоит на месте, поэтому места хватов приходят готовыми числами — как их посчитала поза.

type Vec = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), of = (p: P3) => V(p[0], p[1], p[2]);

/** Рама: две стойки и перекладина между ними. height — ось перекладины, half — от середины до стойки, r — радиус, deep — половина опоры на полу. */
interface Rig { height: number; half: number; r: number; deep?: number; z?: number }
export function barrig(k: Kit, g: Rig) {
  const { box, beam, bar, feet, mat } = k, group = new THREE.Group(), h = g.height, d = g.deep ?? 0.5, P = 0.07;
  group.position.z = g.z ?? 0;
  k.group.add(group);
  for (const s of SIDES) {
    const F = mat('frame', s), R = mat('rubber', s), x = s * (g.half + P / 2);
    box(group, F, P, h + 0.06, P, x, (h + 0.06) / 2, 0);
    box(group, R, P + 0.006, 0.02, P + 0.006, x, h + 0.066, 0, 0.008);
    box(group, F, P, 0.055, 2 * d, x, 0.034, 0);
    feet(group, [[x, 0, -d], [x, 0, d]], 0.084, 0.05, s);
    const up = Math.min(0.42, h * 0.45);
    for (const e of SIDES) beam(group, F, [x, 0.05, e * (d - 0.12)], [x, up, e * 0.02], 0.04, 0.045);
    bar(group, F, [x - s * (P / 2 + 0.022), h, 0], [x, h, 0], g.r * 1.9, 28);
  }
  bar(group, mat('steel'), [-g.half, h, 0], [g.half, h, 0], g.r, 28);
}

/** Плоский ремень от a до b; широкой стороной — поперёк face. */
function strap(k: Kit, a: Vec, b: Vec, w: number, face: Vec, t = 0.003, m: 'cord' | 'rubber' = 'cord') {
  const z = b.clone().sub(a), len = z.length(), o = k.box(k.group, k.mat(m), w, t, len, 0, 0, 0, t / 2.1);
  z.normalize();
  const y = face.clone().addScaledVector(z, -face.dot(z)).normalize();
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
  o.position.copy(a).add(b).multiplyScalar(0.5);
}
/** Петля ремня вокруг перекладины: at — на оси перекладины (вдоль x). */
const loop = (k: Kit, at: Vec, r: number, w: number) => k.bar(k.group, k.mat('cord'), V(at.x - w / 2, at.y, at.z), V(at.x + w / 2, at.y, at.z), r + 0.003, 28);

/** Кольца: у каждого at — середина хвата, axis — вдоль рукояти, up — от хвата к верху кольца, top — где ремень перекинут через перекладину радиуса bar. */
interface Rings { r: number; size: number; bar: number; rings: { at: P3; axis: P3; up: P3; top: P3 }[] }
export function rings(k: Kit, g: Rings) {
  for (const o of g.rings) {
    const at = of(o.at), x = of(o.axis).normalize(), y = of(o.up).addScaledVector(x, -of(o.up).dot(x)).normalize(), c = at.clone().addScaledVector(y, g.size);
    const ring = k.add(k.group, new THREE.TorusGeometry(g.size, g.r, 20, 72), k.mat('cord'));
    ring.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
    ring.position.copy(c);
    const up = c.clone().addScaledVector(y, g.size), top = of(o.top), n = x.clone().cross(y);
    // ремень огибает верх кольца и уходит к перекладине двумя лентами с пряжкой
    const d = top.clone().sub(up).normalize();
    k.bar(k.group, k.mat('rubber'), up.clone().addScaledVector(x, -0.016), up.clone().addScaledVector(x, 0.016), g.r + 0.004, 24);
    for (const s of SIDES) strap(k, up.clone().addScaledVector(n, s * (g.r + 0.001)), top.clone().addScaledVector(V(0, 0, 1), s * (g.bar + 0.001)), 0.026, n, 0.003, 'rubber');
    k.bar(k.group, k.mat('rubber'), V(top.x - 0.014, top.y, top.z), V(top.x + 0.014, top.y, top.z), g.bar + 0.004, 28);
    const b = up.clone().addScaledVector(d, 0.2), buckle = k.box(k.group, k.mat('steel'), 0.036, 0.045, 0.018, 0, 0, 0, 0.004);
    buckle.position.copy(b);
    buckle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d.clone().cross(n).normalize().negate(), d, n));
  }
}

/** Петли: рукояти hands (at — середина, axis — вдоль рукояти), ремни от них сходятся в точке join и идут к anchor на перекладине радиуса bar. */
interface Loops { r: number; bar: number; anchor: P3; join: P3; hands: { at: P3; axis: P3 }[] }
export function loops(k: Kit, g: Loops) {
  const join = of(g.join), anchor = of(g.anchor), across = V(1, 0, 0);
  for (const o of g.hands) {
    const at = of(o.at), x = of(o.axis).normalize(), half = 0.066, d = join.clone().sub(at).normalize(), fork = at.clone().addScaledVector(d, 0.2);
    k.bar(k.group, k.mat('rubber'), at.clone().addScaledVector(x, -half), at.clone().addScaledVector(x, half), g.r, 28);
    for (const s of SIDES) {
      const e = at.clone().addScaledVector(x, s * (half + 0.004));
      k.bar(k.group, k.mat('rubber'), at.clone().addScaledVector(x, s * half), at.clone().addScaledVector(x, s * (half + 0.009)), g.r * 1.25, 24);
      strap(k, e, fork, 0.022, x);
    }
    strap(k, fork, join, 0.028, across.clone().cross(d));
    k.bar(k.group, k.mat('steel'), fork.clone().addScaledVector(d, -0.012), fork.clone().addScaledVector(d, 0.02), 0.014, 18);
  }
  const d = anchor.clone().sub(join).normalize();
  strap(k, join, anchor, 0.034, across.clone().cross(d));
  k.bar(k.group, k.mat('steel'), join.clone().addScaledVector(d, -0.018), join.clone().addScaledVector(d, 0.018), 0.018, 20);
  loop(k, anchor, g.bar, 0.036);
}

/** Трубка переменного сечения: rows — [середина, полуширина вдоль side, полутолщина]. */
function loft(k: Kit, rows: { c: Vec; w: number; t: number }[], side: Vec, m: THREE.Material, seg = 40) {
  const pos: number[] = [], idx: number[] = [], n = rows.length;
  rows.forEach(({ c, w, t }, i) => {
    const d = rows[Math.min(n - 1, i + 1)].c.clone().sub(rows[Math.max(0, i - 1)].c).normalize(), x = side.clone().addScaledVector(d, -side.dot(d)).normalize(), z = d.clone().cross(x);
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), e = 0.62; // сечение — скруглённая полоса со складками
      const fold = 1 + 0.12 * Math.cos(a * 7) * Math.min(1, w / 0.05);
      const p = c.clone().addScaledVector(x, Math.sign(cs) * Math.abs(cs) ** e * w).addScaledVector(z, Math.sign(sn) * Math.abs(sn) ** e * t * fold);
      pos.push(p.x, p.y, p.z);
    }
  });
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg), c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
  for (const [i, f] of [[0, 1], [n - 1, 0]] as const) for (let j = 1; j < seg - 1; j++) { const o = i * seg; if (f) idx.push(o, o + j + 1, o + j); else idx.push(o, o + j, o + j + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const o = k.add(k.group, geo, m);
  (o.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
}

/** Полотенца, перекинутые через перекладину: x — место на ней, hand — середина кулака, r — полотенце в кулаке, tail — сколько свисает ниже. */
interface Towels { height: number; bar: number; r: number; tail: number; items: { x: number; hand: P3 }[] }
export function towels(k: Kit, g: Towels) {
  const m = k.mat('cord');
  for (const o of g.items) {
    const a = V(o.x, g.height, 0), h = of(o.hand), d = h.clone().sub(a), long = d.length(), rows: { c: Vec; w: number; t: number }[] = [], R = g.bar + 0.007;
    d.normalize();
    for (let i = 0; i <= 8; i++) { const v = R * Math.cos((i / 8) * Math.PI / 2); rows.push({ c: a.clone().add(V(0, v, 0)), w: 0.085, t: Math.max(0.0015, Math.sqrt(R * R - v * v)) }); }
    const from = Math.min(0.02, long * 0.1);
    for (let i = 1; i <= 16; i++) { const u = i / 16, e = u * u * (3 - 2 * u); rows.push({ c: a.clone().addScaledVector(d, from + (long - 0.045 - from) * u), w: 0.085 + (g.r - 0.085) * e, t: R + (g.r - R) * e }); }
    rows.push({ c: h.clone(), w: g.r, t: g.r }, { c: h.clone().addScaledVector(d, 0.05), w: g.r, t: g.r });
    const low = h.clone().addScaledVector(d, 0.05);
    for (let i = 1; i <= 8; i++) { const u = i / 8, e = u * u * (3 - 2 * u); rows.push({ c: low.clone().add(V(0, -g.tail * u, 0)), w: g.r + 0.045 * e, t: g.r - (g.r - 0.011) * e }); }
    loft(k, rows, V(1, 0, 0), m);
  }
}

/** Канат: три пряди вокруг оси x, z от top до low; петля над перекладиной радиуса bar. */
interface Climb { x: number; z: number; r: number; top: number; low: number; bar: number }
export function climbrope(k: Kit, g: Climb) {
  const R = g.r * 0.54, r = g.r * 0.5, pitch = 0.13, len = g.top - g.low, n = Math.ceil((len / pitch) * 14);
  class Helix extends THREE.Curve<THREE.Vector3> {
    constructor(private a: number) { super(); }
    getPoint(t: number, to = new THREE.Vector3()) { const y = g.low + len * t, w = this.a + (y / pitch) * Math.PI * 2; return to.set(g.x + R * Math.cos(w), y, g.z + R * Math.sin(w)); }
  }
  for (let i = 0; i < 3; i++) k.add(k.group, new THREE.TubeGeometry(new Helix((i * Math.PI * 2) / 3), n, r, 10), k.mat('cord'));
  for (const [a, b] of [[g.low - 0.004, g.low + 0.07], [g.top - 0.09, g.top]]) k.bar(k.group, k.mat('rubber'), [g.x, a, g.z], [g.x, b, g.z], g.r * 1.13, 28);
  k.box(k.group, k.mat('steel'), 0.05, 0.05 + g.bar * 2, 0.05 + g.bar * 2, g.x, g.top + g.bar + 0.01, g.z, 0.012);
}

/** Две параллельные рукояти, повешенные на перекладину скобой: half — от середины, drop — на сколько ниже её оси, long — длина рукояти. */
interface Neutral { height: number; bar: number; half: number; drop: number; r: number; long: number }
export function vgrip(k: Kit, g: Neutral) {
  const { group, bar, tube, mat } = k, S = mat('steel'), y = g.height - g.drop, l = g.long / 2;
  bar(group, S, [-0.03, g.height, 0], [0.03, g.height, 0], g.bar + 0.007, 28);
  for (const s of SIDES) {
    // от скобы к каждому концу рукояти идёт стальной пруток: сбоку и спереди видна буква V
    for (const e of SIDES) tube(group, S, [[s * 0.018, g.height + 0.004, e * (g.bar + 0.004)], [s * g.half, y + 0.028, e * (l + 0.012)], [s * g.half, y, e * (l + 0.012)], [s * g.half, y, e * (l - 0.03)]], 0.0075, 0.02, 16);
    k.handle(group, [s * g.half, y, -l], [s * g.half, y, l], g.r);
  }
}

/** Параллеты: две низкие опоры. at — от середины до рукояти, height — ось рукояти, long — длина, z — середина. */
interface Parallettes { at: number; height: number; long: number; r: number; z: number }
export function parallettes(k: Kit, g: Parallettes) {
  const { group, bar, tube, mat } = k;
  for (const s of SIDES) {
    const x = s * g.at, F = mat('frame', s), l = g.long / 2;
    bar(group, mat('rubber', s), [x, g.height, g.z - l + 0.05], [x, g.height, g.z + l - 0.05], g.r, 28);
    for (const e of SIDES) {
      const z = g.z + e * l;
      tube(group, F, [[x, g.height, z - e * 0.055], [x, g.height, z], [x, 0.02, z]], g.r * 0.95, 0.035, 20);
      bar(group, F, [x - 0.13, 0.018, z], [x + 0.13, 0.018, z], 0.016, 20);
      for (const f of SIDES) bar(group, mat('rubber', s), [x + f * 0.112, 0.0185, z], [x + f * 0.138, 0.0185, z], 0.0185, 20);
    }
  }
}

/** Шест от пола вверх с растяжками на широкой опоре: к нему крепится горизонтальное тело. */
interface Pole { x: number; z: number; r: number; height: number }
export function flagpole(k: Kit, g: Pole) {
  const { group, bar, beam, feet, mat } = k, F = mat('frame');
  bar(group, mat('steel'), [g.x, 0.03, g.z], [g.x, g.height, g.z], g.r, 32);
  bar(group, mat('rubber'), [g.x, g.height, g.z], [g.x, g.height + 0.018, g.z], g.r + 0.003, 28);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const l = 0.52, e: P3 = [g.x + dx * l, 0.034, g.z + dz * l];
    beam(group, F, [g.x, 0.034, g.z], e, 0.07, 0.055);
    beam(group, F, [g.x + dx * 0.36, 0.05, g.z + dz * 0.36], [g.x + dx * 0.02, 0.4, g.z + dz * 0.02], 0.036, 0.036);
    feet(group, [e], 0.082, 0.082);
  }
  bar(group, F, [g.x, 0.02, g.z], [g.x, 0.46, g.z], g.r + 0.012, 28);
}

export const GEAR = { barrig, rings, loops, towels, climbrope, vgrip, parallettes, flagpole };
