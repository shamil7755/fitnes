import * as THREE from 'three';
import { creased, place, SIDES, type Kit, type Sample, type Side } from './kit';

// Снаряды: петли TRX и кольца: тяги, сгибания, пресс.

/** Мачта с выносом: z мачты, опора на полу от base[0] до base[1] вдоль z, полозья в ±half. Размеры те же, что у straps. */
interface Mast { mast: number; base: [number, number]; half: number }

/**
 * Петли TRX с рукоятями — тот же вид, что у straps, но с добавками. anchor — крепление [высота, z], main — общая стропа до кольца, где петли расходятся.
 * mast — своя рама; без неё петли накинуты на перекладину другого снаряда: bar — [высота её оси, z, радиус].
 * Рукоять может повернуться вдоль стропы («молоток»): дальняя лямка тогда огибает кулак, а не проходит сквозь пальцы.
 * loose — работает одна правая рука: вся петля вытянута к ней, вторая рукоять свободно висит под кольцом на такой длине, м.
 */
export interface StrapSet { kind: 'strapset'; anchor: [number, number]; main: number; mast?: Mast; bar?: [number, number, number]; loose?: number }

/**
 * Петли TRX, в которые вдеты стопы: две стропы от общего кольца, на конце каждой — рукоять, под ней люлька из ленты.
 * path — лента люльки поперёк стопы: точки [x, y] от её дна (x — поперёк стопы, y — к креплению), от одного конца рукояти до другого; rise — от дна до рукояти.
 * Где дно каждой люльки — в tracks.loopR и tracks.loopL: [x, y, z, поворот вокруг стропы, °].
 */
export interface FootLoops { kind: 'footloops'; anchor: [number, number]; main: number; mast: Mast; path: [number, number][]; rise: number }

/**
 * Гимнастические кольца в руках: каждое на своей стропе, накинутой на перекладину (сама она — другой снаряд). bar — [высота оси, z, радиус], half — стропы от середины.
 * R — радиус осевой линии кольца, r — радиус трубы. Кольцо поворачивается вместе с кистью: рукоять берётся из grip и gripL, плоскость кольца всегда проходит через стропу.
 */
export interface RingPull { kind: 'ringpull'; bar: [number, number, number]; half: number; R: number; r: number }

const POST = 0.07, WEB = 0.03, HALF = 0.066, TUBE = 0.016, YOKE = 0.2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0);
type P2 = [number, number];

/** Плоская лента между точками; flat — куда смотрит её ширина. */
function ribbon(k: Kit, w: number, t: number) {
  const o = k.add(k.group, new THREE.BoxGeometry(w, 1, t), k.mat('cord')), x = V(), y = V(), z = V(), m = new THREE.Matrix4();
  o.userData.live = true;
  o.scale.setScalar(0); // пока не натянута, в кадр не вписывается
  return (a: THREE.Vector3, b: THREE.Vector3, flat: THREE.Vector3) => {
    y.copy(b).sub(a);
    if (y.length() < 1e-4) { o.scale.setScalar(0); return; }
    o.scale.set(1, y.length(), 1);
    y.normalize();
    x.copy(flat).addScaledVector(y, -flat.dot(y)).normalize();
    z.copy(x).cross(y);
    o.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
    o.position.copy(a).add(b).multiplyScalar(0.5);
  };
}

/** Мягкая полоса вдоль плоского пути (x, y): width — вдоль z, внутренняя сторона лежит на самих точках, толщина — наружу (вправо по ходу). */
function strip(path: P2[], width: number, thick: number, closed = false) {
  const n = path.length, get = (i: number) => (closed ? path[(i + n) % n] : path[Math.min(n - 1, Math.max(0, i))]);
  const out = path.map((_, i) => { const a = get(i - 1), b = get(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const pos: number[] = [], quad = (a: number[], b: number[], c: number[], d: number[]) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  const at = (i: number, o: number, e: number) => { const j = i % n; return [path[j][0] + out[j][0] * thick * o, path[j][1] + out[j][1] * thick * o, (e * width) / 2]; };
  for (let i = 0; i + (closed ? 0 : 1) < n; i++) {
    quad(at(i, 1, 1), at(i, 1, -1), at(i + 1, 1, -1), at(i + 1, 1, 1));
    quad(at(i, 0, -1), at(i, 0, 1), at(i + 1, 0, 1), at(i + 1, 0, -1));
    quad(at(i, 0, 1), at(i, 1, 1), at(i + 1, 1, 1), at(i + 1, 0, 1));
    quad(at(i, 1, -1), at(i, 0, -1), at(i + 1, 0, -1), at(i + 1, 1, -1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return creased(g);
}

/** Карабин и проушина под точкой y: на нём висят петли. */
function clip(k: Kit, ay: number, az: number, to: number) {
  const S = k.mat('steel'), loop = (r: number, t: number, cy: number, turn: number) => { const o = k.add(k.group, new THREE.TorusGeometry(r, t, 12, 32), S, 0, cy, az); o.rotation.y = turn; };
  loop(0.016, 0.005, ay + 0.036, Math.PI / 2);
  loop(0.02, 0.0045, ay + 0.012, 0);
  if (to > ay + 0.055) k.bar(k.group, S, [0, ay + 0.05, az], [0, to, az], 0.012, 16);
}

function frame(k: Kit, [ay, az]: P2, g: Mast) {
  const { group, box, beam, feet, mat } = k, F = mat('frame'), R = mat('rubber');
  const d = Math.sign(az - g.mast) || -1, y = ay + 0.085, tip = az + d * 0.09, tail = g.mast - d * 0.05, w = g.half;
  // мачта, вынос с заглушками и косынка под ним
  box(group, F, POST, y, POST, 0, y / 2 + 0.03, g.mast);
  box(group, F, 0.06, POST, Math.abs(tip - tail), 0, y, (tip + tail) / 2);
  for (const z of [tip, tail]) box(group, R, 0.066, POST + 0.006, 0.014, 0, y, z, 0.006);
  const out = Math.min(0.34, Math.abs(az - g.mast) * 0.7);
  beam(group, F, [0, y - out - 0.05, g.mast + d * 0.02], [0, y - 0.03, g.mast + d * out], 0.045, 0.05);
  // опора: поперечина под мачтой, два полоза и подкосы к мачте
  box(group, F, w * 2, 0.055, POST, 0, 0.034, g.mast);
  for (const s of SIDES) {
    box(group, F, POST, 0.055, g.base[1] - g.base[0], s * w, 0.034, (g.base[0] + g.base[1]) / 2);
    feet(group, [[s * w, 0, g.base[0]], [s * w, 0, g.base[1]]], 0.084, 0.05);
    beam(group, F, [s * (w - 0.05), 0.06, g.mast], [s * 0.02, Math.min(0.62, w * 1.1), g.mast], 0.04, 0.045);
  }
  box(group, mat('steel'), 0.034, 0.008, 0.07, 0, y - POST / 2 - 0.003, az, 0.003);
  clip(k, ay, az, ay + 0.056);
}

/** Лента, накинутая на перекладину: петля вокруг трубы сходится к карабину под ней. */
function hitch(k: Kit, [ay, az]: P2, [by, bz, r]: [number, number, number]) {
  const R = r + 0.0012, low = ay + 0.05 - by, path: P2[] = [[0.004, low]];
  for (let i = 0; i <= 24; i++) { const a = -0.45 + (i / 24) * (Math.PI + 0.9); path.push([Math.cos(a) * R, Math.sin(a) * R]); }
  path.push([-0.004, low]);
  const o = k.add(k.group, strip(path, 0.036, 0.003), k.mat('cord'), 0, by, bz);
  o.rotation.y = Math.PI / 2;
  k.box(k.group, k.mat('rubber'), 0.04, 0.026, 0.02, 0, by + low + 0.012, bz, 0.005);
  clip(k, ay, az, 0);
}

/** Поставить деталь в точку p: её ось y — вдоль d, ширина — вдоль flat. */
const basis = new THREE.Matrix4();
const stand = (o: THREE.Object3D, p: THREE.Vector3, d: THREE.Vector3, flat: THREE.Vector3) => {
  const x = flat.clone().addScaledVector(d, -flat.dot(d)).normalize();
  o.position.copy(p);
  o.quaternion.setFromRotationMatrix(basis.makeBasis(x, d, x.clone().cross(d)));
};
const moving = (k: Kit) => { const o = new THREE.Group(); o.userData.moving = true; k.group.add(o); return o; };

/** Узел, где стропа делится на две: пластина и кольцо; main — общая стропа над ним. */
function fork(k: Kit, A: THREE.Vector3, long: number) {
  const main = ribbon(k, 0.036, 0.007), ring = moving(k);
  k.box(ring, k.mat('rubber'), 0.046, 0.05, 0.02, 0, 0.012, 0, 0.008);
  k.add(ring, new THREE.TorusGeometry(0.018, 0.0045, 12, 28), k.mat('steel'), 0, -0.016, 0);
  return (toward: THREE.Vector3) => {
    const up = A.clone().sub(toward).normalize(), R = A.clone().addScaledVector(up, -long);
    main(R, A, X);
    stand(ring, R, up, X);
    return R;
  };
}
/** Своя стропа одной рукояти: лента, пряжка, которой меняют длину, и прошивка над лямками. */
function lead(k: Kit, s: Side) {
  const line = ribbon(k, WEB, 0.006), buckle = moving(k), knot = moving(k), M = k.mat('rubber');
  k.box(buckle, k.mat('steel'), 0.04, 0.034, 0.016, 0, 0, 0, 0.005);
  k.box(buckle, M, 0.026, 0.05, 0.011, 0, -0.036, 0.006, 0.004);
  k.box(knot, M, 0.036, 0.034, 0.014, 0, 0, 0, 0.005);
  return (top: THREE.Vector3, R: THREE.Vector3) => {
    const d = R.clone().sub(top).normalize(), flat = X.clone().add(d.clone().cross(X).multiplyScalar(-s * 0.8)); // лента чуть развёрнута: её видно и спереди, и сбоку
    line(top, R.clone().addScaledVector(d, -0.02), flat);
    stand(buckle, top.clone().lerp(R, 0.42), d, flat);
    stand(knot, top, d, flat);
  };
}
/** Рукоять: мягкая трубка, по краям буртики, из них выходят лямки. y — на сколько она выше начала своих осей. */
function grab(k: Kit, o: THREE.Object3D, y = 0) {
  const M = k.mat('rubber');
  k.rod(o, M, TUBE, HALF * 2 - 0.01, 0, y);
  for (const e of SIDES) { k.rod(o, M, TUBE * 1.32, 0.007, e * (HALF - 0.006), y); k.rod(o, k.mat('steel'), TUBE * 0.8, 0.012, e * (HALF + 0.003), y); }
}

/** Кулак в осях рукояти: половина ширины и сколько он выступает за рукоять со стороны пальцев. */
const FIST = [0.05, 0.047];

export function strapset(k: Kit, g: StrapSet) {
  if (g.mast) frame(k, g.anchor, g.mast);
  else if (g.bar) hitch(k, g.anchor, g.bar);
  const A = V(0, g.anchor[0], g.anchor[1]), knot = fork(k, A, g.main);
  const hands = SIDES.map((s) => {
    const o = moving(k);
    grab(k, o);
    return { s, o, line: lead(k, s), webs: SIDES.map((e) => ({ e, parts: [0, 1, 2].map(() => ribbon(k, WEB * 0.86, 0.004)) })) };
  });
  const lone = g.loose !== undefined, p = V(), q = new THREE.Quaternion(), l = V();
  const put = (sample: Sample) => {
    for (const h of hands) if (!lone || h.s < 0) place(h.o, h.s, sample);
    const R = lone ? A.clone().lerp(hands[0].o.position, g.main / A.distanceTo(hands[0].o.position)) : null;
    if (R) { hands[1].o.position.set(0.012, R.y - g.loose!, R.z + 0.03); hands[1].o.quaternion.identity(); }
  };
  k.poses.push((sample) => {
    put(sample);
    const R = knot(lone ? hands[0].o.position : hands[0].o.position.clone().add(hands[1].o.position).multiplyScalar(0.5));
    for (const h of hands) {
      p.copy(h.o.position); q.copy(h.o.quaternion);
      const d = R.clone().sub(p).normalize(), top = p.clone().addScaledVector(d, YOKE), axis = X.clone().applyQuaternion(q), across = axis.clone().cross(d).normalize();
      h.line(top, R);
      // лямки сходятся от концов рукояти к прошивке. l — куда уходит стропа в осях рукояти: x — вдоль неё, z — от запястья к пальцам
      l.copy(d).applyQuaternion(q.clone().invert());
      const side = Math.hypot(l.y, l.z), dirZ = V(0, l.y, l.z).divideScalar(side || 1), free = lone && h.s > 0;
      for (const w of h.webs) {
        const pts: P2[] = [[w.e * (HALF + 0.005), 0]], end: P2 = [l.x * YOKE + w.e * 0.006 * side, side * YOKE], [fx, fz] = FIST;
        // угол кулака, который прямая лямка задела бы, она огибает
        const hit = (a: P2, b: P2, x: number) => { const u = (x - a[0]) / (b[0] - a[0]); return u > 0 && u < 1 && a[1] + (b[1] - a[1]) * u < fz; };
        if (!free) for (const x of [w.e * fx, -w.e * fx]) if (hit(pts[pts.length - 1], end, x)) pts.push([x, fz]);
        pts.push(end);
        const at = pts.map(([x, z]) => V(x, 0, 0).addScaledVector(dirZ, z).applyQuaternion(q).add(p));
        w.parts.forEach((set, i) => { if (i + 1 < at.length) set(at[i], at[i + 1], across); else set(p, p, across); });
      }
    }
  });
  k.reach.push((sample) => { put(sample); return hands.map((h) => h.o.position.clone()); });
}

export function footloops(k: Kit, g: FootLoops) {
  frame(k, g.anchor, g.mast);
  const { mat, beam, box, add } = k, A = V(0, g.anchor[0], g.anchor[1]), knot = fork(k, A, g.main), top = g.rise + YOKE * 0.9;
  const loops = SIDES.map((s) => {
    const o = moving(k), C = mat('cord');
    add(o, strip(g.path, 0.046, 0.0035), C);
    grab(k, o, g.rise);
    for (const e of SIDES) beam(o, C, [e * (HALF + 0.003), g.rise, 0], [e * 0.006, top, 0], 0.026, 0.004, 0.0015);
    box(o, mat('rubber'), 0.036, 0.036, 0.016, 0, top, 0, 0.005);
    return { s, o, line: lead(k, s) };
  });
  const own = (s: Side, { at }: Sample) => at[s < 0 ? 'loopR' : 'loopL'];
  k.poses.push((sample) => {
    const [r, l] = SIDES.map((s) => V().fromArray(own(s, sample))), R = knot(r.clone().add(l).multiplyScalar(0.5));
    for (const h of loops) {
      const v = own(h.s, sample), p = V().fromArray(v), y = R.clone().sub(p).normalize(), a = ((v[3] ?? 0) * Math.PI) / 180;
      stand(h.o, p, y, V(Math.cos(a), 0, -Math.sin(a)));
      h.line(p.clone().addScaledVector(y, top), R);
    }
  });
  k.reach.push((sample) => SIDES.map((s) => V().fromArray(own(s, sample))));
}

/** Двойная лента, которая по пути поворачивается: у концов её ширина смотрит вдоль xa и xb. */
function twisted(k: Kit, w: number, t: number, n = 20) {
  const geo = new THREE.BufferGeometry(), o = k.add(k.group, geo, k.mat('cord')), size = (n + 1) * 8, idx: number[] = [];
  const pos = new THREE.BufferAttribute(new Float32Array(size * 3), 3).setUsage(THREE.DynamicDrawUsage), nor = new THREE.BufferAttribute(new Float32Array(size * 3), 3).setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < n; i++) for (let f = 0; f < 4; f++) { const a = i * 8 + f * 2, b = a + 8; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setIndex(idx);
  o.userData.live = o.userData.moving = true;
  o.frustumCulled = false;
  const y = V(), x = V(), z = V(), c = V(), v = V(), m = V();
  return (a: THREE.Vector3, xa: THREE.Vector3, b: THREE.Vector3, xb: THREE.Vector3) => {
    y.copy(b).sub(a).normalize();
    const side = (u: THREE.Vector3) => u.clone().addScaledVector(y, -u.dot(y)).normalize(), p = side(xa), q = side(xb), turn = Math.atan2(p.clone().cross(q).dot(y), p.dot(q));
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      c.copy(a).lerp(b, f);
      x.copy(p).applyAxisAngle(y, turn * f * f * (3 - 2 * f)); z.copy(x).cross(y);
      // четыре грани: лицо, правая кромка, изнанка, левая кромка — по две точки на каждую
      const corner = (e: number, h: number) => v.copy(c).addScaledVector(x, (e * w) / 2).addScaledVector(z, (h * t) / 2);
      [[-1, 1, 1, 1, z, 1], [1, 1, 1, -1, x, 1], [1, -1, -1, -1, z, -1], [-1, -1, -1, 1, x, -1]].forEach((e, j) => {
        const [e1, h1, e2, h2, d, sign] = e as [number, number, number, number, THREE.Vector3, number], at = i * 8 + j * 2;
        m.copy(d).multiplyScalar(sign);
        corner(e1, h1); pos.setXYZ(at, v.x, v.y, v.z); nor.setXYZ(at, m.x, m.y, m.z);
        corner(e2, h2); pos.setXYZ(at + 1, v.x, v.y, v.z); nor.setXYZ(at + 1, m.x, m.y, m.z);
      });
    }
    pos.needsUpdate = nor.needsUpdate = true;
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    return (f: number) => ({ p: a.clone().lerp(b, f), x: p.clone().applyAxisAngle(y, turn * f * f * (3 - 2 * f)), y: y.clone() });
  };
}

export function ringpull(k: Kit, g: RingPull) {
  const { mat, box, add } = k, [by, bz, br] = g.bar;
  const rings = SIDES.map((s) => {
    const o = moving(k), buckle = moving(k), hold = moving(k), B = V(s * g.half, by, bz);
    add(o, new THREE.TorusGeometry(g.R, g.r, 22, 72), mat('frame'));
    // лента обнимает трубу кольца наверху и перекладину
    const arc = 0.034 / g.R, cuff = add(o, new THREE.TorusGeometry(g.R, g.r + 0.0026, 18, 10, arc), mat('cord'));
    cuff.rotation.z = Math.PI / 2 - arc / 2;
    k.rod(k.group, mat('cord'), br + 0.0026, 0.034, B.x, by, bz, 28);
    box(buckle, mat('steel'), 0.046, 0.03, 0.016, 0, 0, 0, 0.004);
    box(buckle, mat('rubber'), 0.024, 0.014, 0.02, 0, 0.002, 0, 0.003);
    box(hold, mat('rubber'), 0.036, 0.022, 0.011, 0, 0, 0, 0.003); // прошивка у самого кольца
    return { s, o, buckle, hold, B, line: twisted(k, 0.032, 0.005) };
  });
  const m = new THREE.Matrix4(), axis = V(), grip = new THREE.Object3D();
  const put = (h: (typeof rings)[number], sample: Sample) => {
    place(grip, h.s, sample);
    const d = h.B.clone().sub(grip.position).normalize();
    axis.copy(X).applyQuaternion(grip.quaternion).multiplyScalar(h.s < 0 ? 1 : -1);
    const x = axis.clone().addScaledVector(d, -axis.dot(d)).normalize();
    h.o.position.copy(grip.position).addScaledVector(d, g.R);
    h.o.quaternion.setFromRotationMatrix(m.makeBasis(x, d, x.clone().cross(d)));
    return { x, d };
  };
  k.poses.push((sample) => {
    for (const h of rings) {
      const { x, d } = put(h, sample), a = h.o.position.clone().addScaledVector(d, g.R + g.r * 0.6), across = X.clone().multiplyScalar(x.x < 0 ? -1 : 1), at = h.line(a, x, h.B.clone().addScaledVector(d, -br * 0.6), across);
      const b = at(0.55), c = at(0.035);
      h.buckle.position.copy(b.p); h.buckle.quaternion.setFromRotationMatrix(m.makeBasis(b.x, b.y, b.x.clone().cross(b.y)));
      h.hold.position.copy(c.p); h.hold.quaternion.setFromRotationMatrix(m.makeBasis(c.x, c.y, c.x.clone().cross(c.y)));
    }
  });
  k.reach.push((sample) => rings.map((h) => { put(h, sample); return h.o.position.clone(); }));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Straps2Gear = StrapSet | FootLoops | RingPull;
export const STRAPS2 = { strapset, footloops, ringpull };
