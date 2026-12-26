import * as THREE from 'three';
import { SIDES, type Kit, type P3, type Sample, type Side } from './kit';

// Блочная стойка с одним тросом и всё, что на него цепляют: прямая рукоять, канат, манжета.

/**
 * Блочная стойка: z — передняя труба, по которой ездит каретка; pulley — высота ролика; face — куда смотрит ролик: −1 — к −z (человек стоит перед стойкой лицом к ней).
 * hold — что на тросе: bar — прямая рукоять, rope — канат, v — две параллельные ручки (half — от середины до каждой), cuff — манжета на голеностопе; r — радиус рукояти (у манжеты — толщина кольца);
 * rope — самая короткая длина троса (груз стоит на месте).
 */
export interface Column { kind: 'column'; z: number; pulley: number; face?: 1 | -1; hold: 'bar' | 'rope' | 'v' | 'cuff'; r: number; rope: number; width?: number; half?: number; cuff?: Cuff }
/**
 * Манжета на голеностопе: side — нога, ring — где кольцо: 0 — спереди, 90 — снаружи, 180 — сзади, −90 — изнутри, °; high — ширина ленты, м;
 * skin — радиусы ноги под ней: строки снизу вверх, в строке — по кругу от переда к наружной стороне. Где манжета — в tracks.cuff: середина и поворот (y — вверх по голени, z — вперёд).
 * Все эти числа считает scripts/moves/lib/kick-cuff.mjs.
 */
export interface Cuff { side: 'r' | 'l'; ring: number; high: number; skin: number[][] }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const POST = 0.07, WHEEL = 0.045, LINE = 0.062; // LINE — на сколько трос идёт впереди передней трубы

/** Середина рукояти и её направление (от большого пальца к мизинцу) у каждой руки. */
export function hands({ grip, gripL }: Sample) {
  return SIDES.map((s) => {
    const g = s < 0 ? grip! : gripL ?? grip!, p = g.p.clone(), d = V(1, 0, 0).applyQuaternion(g.q);
    if (s > 0) { p.x = -p.x; d.x = -d.x; }
    return { p, d };
  });
}

/** Откуда сходит трос с ролика c (радиус r): он приходит сверху сзади, а уходит к точке to. face — куда смотрит ролик. */
export function leave(c: THREE.Vector3, to: THREE.Vector3, r: number, face: number) {
  const out = c.clone(), d = V(0, 0, 0);
  for (let i = 0; i < 5; i++) { d.copy(to).sub(out).normalize(); out.set(c.x, c.y - d.z * face * r, c.z + d.y * face * r); }
  return out;
}

export function column(k: Kit, g: Column) {
  const { box, bar, beam, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), face = g.face ?? -1;
  // стойка собирается лицом к +z и разворачивается к человеку
  const o = new THREE.Group();
  o.position.z = g.z;
  if (face < 0) o.rotation.y = Math.PI;
  k.group.add(o);
  const yt = 2.12, back = -0.47, zs = back / 2;
  for (const z of [0, back]) box(o, F, POST, yt, POST, 0, yt / 2, z);
  box(o, F, POST, 0.08, -back + POST + 0.05, 0, yt, back / 2 + 0.025);
  for (const e of SIDES) box(o, R, POST + 0.006, 0.086, 0.014, 0, yt, back / 2 + 0.025 + e * ((-back + POST + 0.05) / 2 + 0.003), 0.006);
  // нижняя рама: балка вдоль, поперечины и косынки
  box(o, F, POST, 0.05, -back, 0, 0.034, back / 2);
  for (const z of [0, back]) {
    box(o, F, 0.76, 0.055, 0.07, 0, 0.034, z);
    feet(o, [[-0.375, 0, z], [0.375, 0, z]], 0.05, 0.082);
    for (const s of SIDES) beam(o, F, [s * 0.2, 0.055, z], [s * 0.022, 0.3, z], 0.032, 0.032);
  }
  const pack = k.stack(o, { x: 0, z: zs, base: 0.13, width: 0.3, depth: 0.12, count: 15, picked: g.hold === 'rope' ? 5 : g.hold === 'cuff' ? 3 : 6, height: yt - 0.04, turn: true });
  // отверстия, по которым переставляют каретку
  for (let y = 0.3; y < yt - 0.12; y += 0.1) if (Math.abs(y - g.pulley) > 0.09) bar(o, R, [0, y, POST / 2 - 0.001], [0, y, POST / 2 + 0.0008], 0.0075, 14);
  // два ролика над балкой: трос поднимается от груза и спускается к каретке
  const yw = yt + 0.04 + WHEEL + 0.012;
  for (const z of [zs + WHEEL, LINE - WHEEL]) {
    k.pulley(o, [0, yw, z], 'x', WHEEL);
    for (const s of SIDES) box(o, F, 0.005, WHEEL + 0.05, 0.036, s * 0.0165, yw - WHEEL / 2 - 0.008, z, 0.002);
  }
  k.still(o, [0, yw + WHEEL, zs + WHEEL], [0, yw + WHEEL, LINE - WHEEL]);
  k.still(o, [0, yw, LINE], [0, g.pulley, LINE]);
  const drop = k.cable(o);
  // каретка с фиксатором и роликом
  box(o, mat('plate'), 0.094, 0.15, 0.094, 0, g.pulley, 0, 0.01);
  const [yk, xk] = g.hold === 'cuff' && g.pulley < 0.3 ? [g.pulley - 0.05, 0.06] : [g.pulley + 0.03, 0.085]; // у самого пола фиксатор ниже и короче: рядом косынка
  knob(o, [0.047, yk, 0], [xk, yk, 0], 0.024);
  for (const s of SIDES) box(o, F, 0.005, 0.06, 0.1, s * 0.0165, g.pulley, 0.047 + 0.045, 0.002);
  k.pulley(o, [0, g.pulley, LINE + WHEEL], 'x', WHEEL, undefined, false);
  bar(o, S, [-0.024, g.pulley, LINE + WHEEL], [0.024, g.pulley, LINE + WHEEL], 0.008, 16);

  const wheel = V(0, g.pulley, g.z + face * (LINE + WHEEL)), line = k.cable(k.group), end = V(0, 0, 0);
  const lift = (len: number) => { const h = 0.014 + Math.max(0, len - g.rope); pack.lift(h); drop.set(V(0, pack.top.y + h, zs), V(0, yw, zs)); };
  const pull = (to: THREE.Vector3) => { const from = leave(wheel, to, WHEEL, face); line.set(from, to); lift(from.distanceTo(to)); };

  if (g.hold === 'bar') {
    // прямая рукоять: вертлюг посередине, насечка под ладонями, резиновые наконечники
    const w = (g.width ?? 0.5) / 2, h = new THREE.Group();
    h.userData.moving = true;
    k.group.add(h);
    bar(h, S, [-w, 0, 0], [w, 0, 0], g.r, 28);
    for (const s of SIDES) {
      bar(h, mat('knurl'), [s * (w - 0.17), 0, 0], [s * (w - 0.02), 0, 0], g.r + 0.0004, 28);
      bar(h, R, [s * (w - 0.004), 0, 0], [s * (w + 0.012), 0, 0], g.r * 1.45, 28);
    }
    bar(h, S, [-0.024, 0, 0], [0.024, 0, 0], g.r * 1.35, 28);
    box(h, S, 0.012, 0.05, 0.026, 0, 0.034, 0, 0.004);
    clip(k, h, 0.052);
    const y = V(0, 0, 0), x = V(1, 0, 0), z = V(0, 0, 0), m = new THREE.Matrix4();
    k.poses.push((s) => {
      const [a, b] = hands(s);
      h.position.copy(a.p).add(b.p).multiplyScalar(0.5);
      y.copy(wheel).sub(h.position).setX(0).normalize();
      h.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z.crossVectors(x, y)));
      pull(end.copy(h.position).addScaledVector(y, 0.115));
    });
    k.reach.push((s) => { const [a] = hands(s); return SIDES.map((e) => V(e * (w + 0.02), a.p.y, a.p.z)); });
  } else if (g.hold === 'v') {
    // две ручки поперёк троса, от них щёки сходятся к карабину
    const h = new THREE.Group(), x = g.half ?? 0.06;
    h.userData.moving = true;
    k.group.add(h);
    for (const s of SIDES) {
      bar(h, R, [s * x, 0, -0.058], [s * x, 0, 0.058], g.r, 28);
      for (const e of SIDES) {
        bar(h, S, [s * x, 0, e * 0.058], [s * x, 0, e * 0.068], g.r * 1.2, 24);
        k.tube(h, S, [[s * x, 0, e * 0.063], [s * x, 0.035, e * 0.063], [0, 0.128, e * 0.006]], 0.0058, 0.03, 12);
      }
    }
    bar(h, S, [0, 0.126, -0.016], [0, 0.126, 0.016], 0.013, 24);
    clip(k, h, 0.136);
    const x1 = V(1, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), m = new THREE.Matrix4();
    k.poses.push((s) => {
      const [a, b] = hands(s);
      h.position.copy(a.p).add(b.p).multiplyScalar(0.5);
      z.copy(a.d).add(b.d).setX(0).normalize();
      y.copy(wheel).sub(h.position).setX(0);
      y.addScaledVector(z, -y.dot(z)).normalize();
      h.quaternion.setFromRotationMatrix(m.makeBasis(x1.set(1, 0, 0).crossVectors(y, z), y, z));
      pull(end.copy(h.position).addScaledVector(y, 0.2));
    });
    k.reach.push((s) => hands(s).map(({ p }) => p.clone()));
  } else if (g.hold === 'cuff') {
    pull(V(0, g.pulley, wheel.z + face * 0.4)); // трос сразу на месте: по нему считается кадр
    cuff(k, g.cuff!, g.r, wheel, pull);
  } else rope(k, g.r, () => wheel, pull);
}

/** Карабин на конце троса: от точки y вверх. */
export function clip(k: Kit, to: THREE.Object3D, y: number) {
  const S = k.mat('steel');
  k.tube(to, S, [[0, y, 0.012], [0, y, -0.012], [0, y + 0.048, -0.012], [0, y + 0.048, 0.012], [0, y, 0.012]], 0.0036, 0.011, 10);
  k.add(to, new THREE.SphereGeometry(0.0155, 20, 14), k.mat('rubber'), 0, y + 0.062, 0);
}

/**
 * Канат: две пряди от карабина к рукам, на концах резиновые упоры. Прядь выходит из кулака со стороны большого пальца.
 * from — куда тянет трос; pull(точка) — подвести к карабину трос.
 */
export function rope(k: Kit, r: number, from: () => THREE.Vector3, pull: (to: THREE.Vector3) => void, long = 0.26) {
  const C = k.mat('cord'), R = k.mat('rubber'), S = k.mat('steel');
  const ends = SIDES.map(() => {
    const h = new THREE.Group(), strand = k.cable(k.group, undefined, r);
    h.userData.moving = true;
    k.group.add(h);
    k.bar(h, C, [-0.05, 0, 0], [0.056, 0, 0], r, 20);
    k.add(h, new THREE.SphereGeometry(r * 1.02, 18, 12), C, -0.05, 0, 0);
    k.bar(h, R, [0.052, 0, 0], [0.088, 0, 0], r * 1.75, 28, r * 1.95);
    k.bar(h, R, [0.05, 0, 0], [0.054, 0, 0], r * 1.5, 28);
    return { h, strand };
  });
  const knot = new THREE.Group();
  knot.userData.moving = true;
  k.group.add(knot);
  k.bar(knot, S, [0, -0.012, 0], [0, 0.03, 0], r * 1.5, 24);
  k.add(knot, new THREE.SphereGeometry(r * 1.5, 20, 14), S, 0, -0.012, 0);
  clip(k, knot, 0.026);
  const mid = V(0, 0, 0), up = V(0, 1, 0), d = V(0, 0, 0), ax = V(1, 0, 0);
  k.poses.push((s) => {
    const list = hands(s), outs = list.map(({ p, d: a }) => p.clone().addScaledVector(a, -0.05));
    list.forEach(({ p, d: a }, i) => { ends[i].h.position.copy(p); ends[i].h.quaternion.setFromUnitVectors(ax, a); });
    mid.copy(outs[0]).add(outs[1]).multiplyScalar(0.5);
    d.copy(from()).sub(mid).normalize();
    // карабин стоит на линии троса так, чтобы обе пряди были одной длины
    const half = outs[0].distanceTo(outs[1]) / 2, at = mid.clone().addScaledVector(d, Math.sqrt(Math.max(0.0009, long * long - half * half)));
    knot.position.copy(at);
    knot.quaternion.setFromUnitVectors(up, d);
    ends.forEach((e, i) => e.strand.set(outs[i], at));
    pull(at.clone().addScaledVector(d, 0.09));
  });
  k.reach.push((s) => hands(s).flatMap(({ p, d: a }) => [p.clone().addScaledVector(a, 0.1), p.clone().addScaledVector(a, -0.1)]));
}

/** Лента вокруг ноги: skin(доля высоты, угол) — радиус кожи, lay — [над кожей, толщина], span — [от, до] по высоте; arc — кусок круга [от, до], радианы, без него лента замкнута. side — куда растёт угол: 1 — к +x. */
function band(skin: (v: number, a: number) => number, high: number, side: number, [gap, t]: [number, number], span: [number, number], arc?: [number, number]) {
  const y0 = (span[0] - 0.5) * high, y1 = (span[1] - 0.5) * high, c = Math.min(t * 0.48, 0.0042), edge: [number, number][] = [];
  // сечение: скруглённый прямоугольник [от кожи, высота]
  for (const [o, y, from] of [[t - c, y1 - c, 0], [c, y1 - c, 1], [c, y0 + c, 2], [t - c, y0 + c, 3]]) for (let i = 0; i <= 4; i++) { const f = (from + i / 4) * Math.PI / 2; edge.push([o + c * Math.cos(f), y + c * Math.sin(f)]); }
  const n = edge.length, m = arc ? 28 : 72, pos: number[] = [], idx: number[] = [], put = (a: number, k: number) => {
    for (const [o, y] of edge) { const oo = t / 2 + (o - t / 2) * k, yy = (y0 + y1) / 2 + (y - (y0 + y1) / 2) * k, r = skin(yy / high + 0.5, a) + gap + oo; pos.push(side * r * Math.sin(a), yy, r * Math.cos(a)); }
  };
  if (arc) { put(arc[0], 0); for (let i = 0; i <= m; i++) put(arc[0] + ((arc[1] - arc[0]) * i) / m, 1); put(arc[1], 0); } else for (let i = 0; i < m; i++) put((i / m) * Math.PI * 2, 1);
  const rings = pos.length / 3 / n;
  for (let i = 0; i < (arc ? rings - 1 : rings); i++) for (let e = 0; e < n; e++) {
    const a = i * n + e, a1 = i * n + ((e + 1) % n), b = ((i + 1) % rings) * n + e, b1 = ((i + 1) % rings) * n + ((e + 1) % n);
    idx.push(...(side > 0 ? [a, b1, a1, a, b, b1] : [a, a1, b1, a, b1, b]));
  }
  const g = new THREE.BufferGeometry().setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Манжета: мягкая лента, ремень поверх неё, кольцо в петле. Кольцо откидывается туда, куда тянет трос; from — ролик, pull(точка) — подвести трос к карабину. */
export function cuff(k: Kit, g: Cuff, wire: number, from: THREE.Vector3, pull: (to: THREE.Vector3) => void) {
  const PAD = 0.009, LOOP = 0.007, RING = 0.034, HOOK = 0.056, S = k.mat('steel'), R = k.mat('rubber'), out = g.side === 'r' ? -1 : 1, turn = g.ring * Math.PI / 180;
  const ringAt = (row: number[], a: number) => { // плавно между измеренными углами
    const n = row.length, x = (((a / (2 * Math.PI)) % 1) + 1) % 1 * n, i = Math.floor(x), f = x - i, [p, q, r, s] = [-1, 0, 1, 2].map((e) => row[(i + e + n) % n]);
    return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)));
  };
  const skin = (v: number, a: number) => { const x = Math.min(1, Math.max(0, v)) * (g.skin.length - 1), i = Math.min(Math.floor(x), g.skin.length - 2), f = x - i; return ringAt(g.skin[i], a) * (1 - f) + ringAt(g.skin[i + 1], a) * f; };
  const o = new THREE.Group(), ring = new THREE.Group(), hook = new THREE.Group();
  for (const p of [o, ring, hook]) p.userData.moving = true;
  k.group.add(o, hook);
  o.add(ring);
  k.add(o, band(skin, g.high, out, [-0.001, PAD], [0, 1]), k.mat('pad'));
  k.add(o, band(skin, g.high, out, [PAD - 0.002, 0.0032], [0.24, 0.76]), R);
  k.add(o, band(skin, g.high, out, [PAD + 0.0008, 0.0026], [0.27, 0.73], [turn + 1.2, turn + 2.5]), R); // хвост ремня на липучке
  const nu = V(out * Math.sin(turn), 0, Math.cos(turn)), tau = V(out * Math.cos(turn), 0, -Math.sin(turn)), rho = skin(0.5, turn) + PAD + LOOP, w = 0.019;
  const loop = k.box(o, R, 0.026, 0.021, LOOP + 0.004, 0, 0, 0, 0.003);
  loop.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(nu.clone().cross(V(0, -1, 0)), V(0, 1, 0), nu));
  loop.position.copy(nu).multiplyScalar(rho - 0.0015);
  ring.position.copy(nu).multiplyScalar(rho);
  k.tube(ring, S, [[0, 0, 0], [w, 0, 0], [w, RING * 0.5, 0], [w * 0.5, RING, 0], [-w * 0.5, RING, 0], [-w, RING * 0.5, 0], [-w, 0, 0], [0, 0, 0]], wire, 0.009, 12);
  clip(k, hook, -0.0075);
  const h = V(0, 0, 0), d = V(0, 0, 0), x = V(0, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), end = V(0, 0, 0), q = new THREE.Quaternion(), m = new THREE.Matrix4();
  k.poses.push(({ at }) => {
    const c = at.cuff;
    if (!c) return;
    o.position.set(c[0], c[1], c[2]);
    o.quaternion.set(c[3], c[4], c[5], c[6]);
    h.copy(ring.position).applyQuaternion(o.quaternion).add(o.position);
    d.copy(from).sub(h).applyQuaternion(q.copy(o.quaternion).invert());
    const b = Math.atan2(d.y, Math.max(1e-6, d.dot(nu)));
    y.copy(nu).multiplyScalar(Math.cos(b)).setY(Math.sin(b));
    ring.quaternion.setFromRotationMatrix(m.makeBasis(tau, y, z.crossVectors(tau, y)));
    hook.position.copy(y).multiplyScalar(RING).applyQuaternion(o.quaternion).add(h);
    y.copy(from).sub(hook.position).normalize();
    x.copy(tau).applyQuaternion(o.quaternion);
    x.addScaledVector(y, -x.dot(y)).normalize();
    hook.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z.crossVectors(x, y)));
    pull(end.copy(hook.position).addScaledVector(y, HOOK));
  });
  k.reach.push(({ at }) => (at.cuff ? [V(at.cuff[0], at.cuff[1], at.cuff[2])] : []));
}
export type { P3, Side };
