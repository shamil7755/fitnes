import * as THREE from 'three';
import { hands } from './cable';
import { road } from './cardio2';
import { PLATES, plateGeometry } from './free';
import { SIDES, type Kit } from './kit';

// Снаряды: задняя дельта с резиной и с санями.

/**
 * Резиновая трубка с двумя рукоятями, пропущенная вокруг круглой стойки: post — где она её огибает [высота, z оси, радиус стойки], r — радиус трубки, rest — длина резины в покое, м:
 * чем сильнее растянута, тем тоньше. grip — радиус рукояти. Сама стойка — отдельный снаряд (post).
 */
export interface PostTube { kind: 'posttube'; post: [number, number, number]; r: number; rest: number; grip: number }

/**
 * Низкие сани на двух верёвках: человек стоит лицом к ним и держит рукояти. x — проушина от середины, high — её высота над полосой, r — радиус рукояти, kg — блины на штыре.
 * road — полоса под человеком и санями от from до to: за полный оборот tracks.belt проезжает loop метров и marks меток, как в cardio2.ts. Где передний край саней — tracks.sled: [z].
 */
export interface PullSled { kind: 'pullsled'; x: number; high: number; r: number; kg: number[]; road: { loop: number; marks: number; top: number; from: number; to: number } }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** От середины рукояти до втулки, в которую вставлена трубка или верёвка, м. Её знает и scripts/moves/lib/rearcable-sled.mjs. */
const STRAP = 0.17;

/** Две мягкие рукояти: резиновая накладка, две ветви тканевой стропы, стальная втулка. aim(номер руки, рукоять, её ось, куда тянет) ставит рукоять и возвращает конец втулки. */
function grips(k: Kit, r: number) {
  const list = SIDES.map(() => {
    const o = new THREE.Group(), R = k.mat('rubber');
    o.userData.moving = true;
    k.group.add(o);
    k.handle(o, [-0.058, 0, 0], [0.058, 0, 0], r);
    for (const e of SIDES) k.beam(o, R, [e * 0.068, -0.012, 0], [e * 0.012, STRAP - 0.02, 0], 0.004, 0.022, 0.002);
    k.bar(o, R, [-0.072, 0, 0], [0.072, 0, 0], 0.006, 14);
    k.bar(o, k.mat('steel'), [0, STRAP - 0.03, 0], [0, STRAP + 0.005, 0], 0.011, 20);
    return o;
  });
  const y = V(), z = V(), m = new THREE.Matrix4();
  return (i: number, p: THREE.Vector3, x: THREE.Vector3, to: THREE.Vector3) => {
    y.copy(to).sub(p);
    y.addScaledVector(x, -y.dot(x)).normalize();
    list[i].position.copy(p);
    list[i].quaternion.setFromRotationMatrix(m.makeBasis(x, y, z.crossVectors(x, y)));
    return p.clone().addScaledVector(y, STRAP);
  };
}

/** Гибкая трубка через count точек почти в одной горизонтальной плоскости: сетка пересчитывается в каждом кадре. */
function hose(k: Kit, count: number, seg = 14) {
  const geo = new THREE.BufferGeometry(), row = seg + 1, idx: number[] = [];
  const pos = new THREE.BufferAttribute(new Float32Array(count * row * 3), 3).setUsage(THREE.DynamicDrawUsage), nor = pos.clone().setUsage(THREE.DynamicDrawUsage);
  for (let i = 1; i < count; i++) for (let s = 0; s < seg; s++) { const a = (i - 1) * row + s, b = a + row; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setIndex(idx);
  const o = k.add(k.group, geo, k.mat('cord')), d = V(), u = V(), w = V(), e = V();
  o.userData.live = o.userData.moving = true;
  o.frustumCulled = false;
  return (p: THREE.Vector3[], r: number) => {
    for (let i = 0; i < count; i++) {
      d.copy(p[Math.min(count - 1, i + 1)]).sub(p[Math.max(0, i - 1)]).normalize();
      u.set(0, 1, 0).addScaledVector(d, -d.y).normalize();
      w.crossVectors(d, u);
      for (let s = 0; s <= seg; s++) {
        const a = (s / seg) * Math.PI * 2, n = i * row + s;
        e.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
        nor.setXYZ(n, e.x, e.y, e.z);
        pos.setXYZ(n, p[i].x + e.x * r, p[i].y + e.y * r, p[i].z + e.z * r);
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  };
}

/** Трубка вокруг стойки: от правой рукояти по касательной к стойке, вокруг её дальней стороны и к левой рукояти. */
export function posttube(k: Kit, g: PostTube) {
  const [y, z, R] = g.post, ARC = 18, aim = grips(k, g.grip), draw = hose(k, ARC + 3), c = V(0, y, z);
  /** Где трубка сходит со стойки к точке p: угол от дальней стороны, радианы. */
  const off = (p: THREE.Vector3, r: number, s: number) => {
    const dx = p.x - c.x, dz = p.z - c.z, D = Math.hypot(dx, dz), a = Math.atan2(dx, dz), t = Math.acos(Math.min(1, r / D));
    return s < 0 ? -(((-(a + t) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) : (((a - t) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  };
  k.poses.push((sample) => {
    if (!sample.grip) return;
    let r = g.r;
    const at = (a: number) => V(c.x + (R + r) * Math.sin(a), y, c.z + (R + r) * Math.cos(a)), list = hands(sample);
    for (let pass = 0; pass < 2; pass++) { // толщина зависит от длины, длина — чуть-чуть от толщины
      const turn = SIDES.map((s, i) => off(list[i].p, R + r, s)), ends = list.map(({ p, d }, i) => aim(i, p, d, at(turn[i])));
      const arc = Array.from({ length: ARC + 1 }, (_, i) => at(turn[0] + ((turn[1] - turn[0]) * i) / ARC)), path = [ends[0], ...arc, ends[1]];
      const long = path.reduce((sum, p, i) => sum + (i ? p.distanceTo(path[i - 1]) : 0), 0);
      r = g.r / Math.sqrt(Math.max(1, long / g.rest));
      if (pass) draw(path, r);
    }
  });
}

/** Сани: два полоза с загнутыми концами, площадка, штырь с блинами и две проушины, от которых верёвки идут к рукоятям. */
export function pullsled(k: Kit, g: PullSled) {
  const { group, box, beam, bar, tube, add, mat } = k, F = mat('frame'), S = mat('steel'), y0 = g.road.top, xs = 0.27, back = 0.06, far = 0.86, post = 0.47;
  Object.assign(k.veil, { from: 0.92, to: 0.99, min: 0.55 });
  const strip = new THREE.Group();
  strip.position.z = (g.road.from + g.road.to) / 2;
  group.add(strip);
  road({ ...k, group: strip }, { kind: 'road', length: g.road.to - g.road.from, width: 0.96, loop: g.road.loop, marks: g.road.marks, top: y0 });
  const o = new THREE.Group();
  o.userData.moving = true;
  group.add(o);
  for (const s of SIDES) {
    // полоз: снизу стальная полоса, концы загнуты вверх
    box(o, F, 0.07, 0.05, far - back, s * xs, y0 + 0.034, (far + back) / 2, 0.01);
    box(o, S, 0.075, 0.008, far - back, s * xs, y0 + 0.0045, (far + back) / 2, 0.003);
    beam(o, S, [s * xs, y0 + 0.005, back + 0.004], [s * xs, y0 + 0.075, back - 0.07], 0.075, 0.008, 0.003);
    beam(o, S, [s * xs, y0 + 0.005, far - 0.004], [s * xs, y0 + 0.075, far + 0.07], 0.075, 0.008, 0.003);
    // проушина с кольцом: сюда пристёгнута верёвка
    box(o, S, 0.012, g.high - 0.02, 0.05, s * g.x, y0 + g.high / 2 + 0.02, 0.035, 0.004);
    const ring = add(o, new THREE.TorusGeometry(0.018, 0.0048, 12, 32), S, s * g.x, y0 + g.high, 0);
    ring.rotation.y = Math.PI / 2;
  }
  for (const z of [back + 0.03, far - 0.06]) box(o, F, xs * 2 - 0.05, 0.05, 0.065, 0, y0 + 0.045, z, 0.01);
  for (const e of SIDES) box(o, F, xs * 2 - 0.05, 0.04, 0.05, 0, y0 + 0.04, post + e * 0.15, 0.008);
  box(o, F, xs * 2 - 0.06, 0.012, 0.44, 0, y0 + 0.062, post, 0.004);
  // низкая дуга сзади: за неё сани переносят
  tube(o, S, [[-0.17, y0 + 0.05, far - 0.06], [-0.17, y0 + 0.24, far - 0.03], [0.17, y0 + 0.24, far - 0.03], [0.17, y0 + 0.05, far - 0.06]], 0.0145, 0.07, 18);
  // блины лежат на штыре
  let y = y0 + 0.069;
  for (const kg of g.kg) { const [r, w] = PLATES[kg]; add(o, plateGeometry(r, w).rotateZ(Math.PI / 2), mat('plate'), 0, y + w / 2, post); y += w + 0.001; }
  bar(o, S, [0, y0 + 0.06, post], [0, y + 0.15, post], 0.0245, 32);
  bar(o, F, [0, y + 0.004, post], [0, y + 0.03, post], 0.042, 32);

  const aim = grips(k, g.r), ropes = SIDES.map(() => k.cable(group, undefined, 0.0065)), clips = SIDES.map(() => {
    const c = new THREE.Group();
    c.userData.moving = true;
    group.add(c);
    tube(c, S, [[0, -0.004, 0.011], [0, -0.004, -0.011], [0, 0.056, -0.011], [0, 0.056, 0.011], [0, -0.004, 0.011]], 0.0038, 0.011, 10);
    bar(c, S, [0, 0.052, 0], [0, 0.085, 0], 0.0095, 16);
    return c;
  }), up = V(0, 1, 0), d = V();
  k.poses.push((sample) => {
    const z = sample.at.sled?.[0];
    if (z === undefined) return;
    o.position.z = z;
    if (sample.grip) hands(sample).forEach(({ p, d: axis }, i) => {
      const eye = V(SIDES[i] * g.x, y0 + g.high, z - 0.018), end = aim(i, p, axis, eye);
      d.copy(end).sub(eye).normalize();
      clips[i].position.copy(eye);
      clips[i].quaternion.setFromUnitVectors(up, d);
      ropes[i].set(eye.addScaledVector(d, 0.07), end);
    });
  });
  k.reach.push(({ at }) => (at.sled ? [V(-xs, 0, at.sled[0] - 0.02), V(xs, 0, at.sled[0] + far + 0.07), V(0, y + 0.15, at.sled[0] + post)] : []));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type RearcableGear = PostTube | PullSled;
export const REARCABLE = { posttube, pullsled };
