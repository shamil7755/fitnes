// Скелет фигуры: названные углы суставов → положение каждой кости.
// Правила (плечо ведёт за собой лопатку, ключица идёт за лопаткой, «промежуточные» суставы сгибают мягкие ткани
// ступенями) — из human-muscle-rig (docs/INTEGRATION.md, viewer/src/engine/rig.ts; MIT © Robin Neubauer).
// Оси: x < 0 — правая сторона, y — вверх, z — вперёд. Углы в градусах, поза покоя — руки вдоль тела.
import * as THREE from 'three';

const ONE = new THREE.Quaternion(), ZERO = new THREE.Vector3();
const rad = THREE.MathUtils.degToRad, deg = THREE.MathUtils.radToDeg, clamp = THREE.MathUtils.clamp;
export const CHAINS = { spine: ['spine_01', 'spine_02', 'spine_03', 'spine_04', 'spine_05'], neck: ['neck_01', 'neck_02', 'head'] };
/** Одно и то же число до последнего бита (ноль и минус ноль — разные). */
const same = (a, b) => a === b && (a !== 0 || 1 / a === 1 / b);

/** Поза, в которой собрана сетка фигуры: середина между крайними положениями, чтобы суставы меньше мялись. */
export const BIND = {
  upper_arm: { abduction: 55, flexion: 12, rotation: -20 },
  forearm: { flexion: 35 },
  radius: { supination: -70 },
  index_01: { flexion: 25 }, middle_01: { flexion: 25 }, ring_01: { flexion: 25 }, little_01: { flexion: 25 },
  index_02: { flexion: 30 }, middle_02: { flexion: 30 }, ring_02: { flexion: 30 }, little_02: { flexion: 30 },
  index_03: { flexion: 18 }, middle_03: { flexion: 18 }, ring_03: { flexion: 18 }, little_03: { flexion: 18 },
  thigh: { flexion: 22, abduction: 14 },
  shin: { flexion: 40 },
};

const gauss = (y, c, w) => Math.exp(-(((y - c) / w) ** 2));
/** Те же пропорции, что у сетки (см. «пропорции» в build-body.mjs), — для точек скелета. */
export function movePoint(p, kind) {
  const v = p.clone(), torso = kind === 'arm' || kind === 'leg' ? 0 : 1;
  const sx = 0.12 * gauss(p.y, 1.31, 0.13) - 0.09 * gauss(p.y, 0.99, 0.15);
  const sz = 0.09 * gauss(p.y, 1.28, 0.11) - 0.06 * gauss(p.y, 1.0, 0.13);
  v.x += torso * p.x * sx;
  v.z += torso * (p.z - 0.07) * sz;
  if (p.x) v.x += Math.sign(p.x) * 0.03 * (kind === 'arm' ? 1 : kind === 'girdle' ? 0.5 : 0);
  return v;
}
const kindOf = (name) => /^(upper_arm|forearm|radius|hand|thumb|index|middle|ring|little)/.test(name) ? 'arm'
  : /^(thigh|shin|foot|toes)/.test(name) ? 'leg' : /^(scapula|clavicle)/.test(name) ? 'girdle' : 'torso';

export class Rig {
  /** meta — human-muscle-rig.json; proportions — сдвинуть суставы под пропорции нашей фигуры. */
  constructor(meta, proportions = true) {
    const move = (p, kind) => (proportions ? movePoint(p, kind) : p.clone());
    this.index = new Map(meta.joints.map((j, i) => [j.name, i]));
    const at = meta.joints.map((j) => move(new THREE.Vector3(...j.position), kindOf(j.name)));
    this.joints = meta.joints.map((j, i) => {
      const parent = j.parent ? this.index.get(j.parent) : -1;
      return {
        name: j.name, i, parent, position: at[i], offset: parent < 0 ? at[i].clone() : at[i].clone().sub(at[parent]),
        dof: Object.entries(j.dof).map(([n, a]) => [n, new THREE.Vector3(...a).normalize()]),
        limits: j.limits ?? {}, ease: j.ease && { of: this.index.get(j.ease.of), share: j.ease.share },
      };
    });
    // пальцы в модели только сгибаются; добавлено разведение (spread): + к мизинцу, − к большому пальцу
    for (const j of this.joints) {
      const tip = /^(index|middle|ring|little)_01(_[rl])$/.exec(j.name) && this.index.get(j.name.replace('_01', '_02'));
      if (!tip) continue;
      const side = j.name.endsWith('_r') ? 1 : -1;
      j.dof.push(['spread', j.dof.find(([n]) => n === 'flexion')[1].clone().cross(at[tip].clone().sub(at[j.i])).normalize().multiplyScalar(side)]);
    }
    const r = meta.drivers.shoulder_rhythm;
    this.rhythm = r;
    this.arms = ['_r', '_l'].map((s) => {
      const arm = this.index.get(r.arm + s), child = this.index.get('forearm' + s);
      return { arm, scapula: this.index.get('scapula' + s), bone: at[child].clone().sub(at[arm]).normalize() };
    });
    this.follows = meta.drivers.follow.flatMap((f) => [['_r', 1], ['_l', -1]].map(([s, k]) => ({
      joint: this.index.get(f.joint + s), leader: this.index.get(f.of + s),
      point: move(new THREE.Vector3(f.point[0] * k, f.point[1], f.point[2]), 'girdle'),
    })));
    this.#plan();
  }

  // Поза считается миллионы раз, пока подбираются углы, поэтому всё, что от неё не зависит, посчитано заранее,
  // а сустав, у которого углы не изменились (пальцы, пока двигается нога), берётся с прошлого раза.
  #first; #names; #axes; #v; #was; #quat; #local; #to = new Map(); #eases; #led; #eased; #arms; #follows; #t = new THREE.Vector3(); #q = new THREE.Quaternion();
  #plan() {
    const { joints } = this, n = joints.length;
    let slots = 0;
    this.#first = joints.map((j) => { const k = slots; slots += j.dof.length; return k; }); // место углов сустава в общем списке
    this.#first.push(slots);
    this.#names = joints.map((j) => j.dof.map(([d]) => d));
    this.#axes = Float64Array.from(joints.flatMap((j) => j.dof.flatMap(([, a]) => a.toArray())));
    this.#v = new Float64Array(slots); this.#was = new Float64Array(slots).fill(NaN);
    this.#quat = new Array(n).fill(null); this.#local = new Float64Array(n * 4);
    this.#eases = joints.filter((j) => j.ease).map((j) => ({ i: j.i, of: j.ease.of, share: j.ease.share }));
    this.#led = new Float64Array(this.#eases.length * 4).fill(NaN); this.#eased = new Float64Array(this.#eases.length * 4);
    this.#arms = this.arms.map(({ arm, scapula, bone }) => ({ arm, scapula, bone, up: this.#first[scapula] + this.#names[scapula].indexOf('upward') }));
    this.#follows = this.follows.map(({ joint, leader, point }) => {
      const pivot = joints[leader].position, o = joints[joint].position;
      return { joint, leader, pivot, o, arm: point.clone().sub(pivot), from: point.clone().sub(o).normalize() };
    });
  }

  /** Поворот сустава из названных углов: оси перемножаются, внешняя первой. quat — готовый поворот, углы добавляются к нему. */
  compose(i, angles) {
    const q = new THREE.Quaternion(), s = new THREE.Quaternion();
    if (angles?.quat) q.copy(angles.quat);
    for (const [n, axis] of this.joints[i].dof) if (angles?.[n]) q.multiply(s.setFromAxisAngle(axis, rad(angles[n])));
    return q;
  }

  /** На какие суставы действует имя: сам сустав, пара (upper_arm → правый и левый) или цепочка (spine, neck). */
  #target(n) {
    const one = (k) => { if (!this.index.has(k)) throw new Error('нет сустава ' + k); return this.index.get(k); };
    const to = CHAINS[n] ? { chain: true, list: CHAINS[n].map(one) } : { chain: false, list: this.index.has(n) ? [one(n)] : [one(n + '_r'), one(n + '_l')] };
    this.#to.set(n, to);
    return to;
  }

  /** Углы одного сустава прибавляются к тем, что уже названы; k — номер сустава в цепочке, flip — левый из пары. */
  #put(i, a, k, flip) {
    const names = this.#names[i], first = this.#first[i], v = this.#v;
    for (const d in a) {
      let x = a[d];
      if (k >= 0 && Array.isArray(x)) x = x[k] ?? 0;
      if (d === 'quat') { this.#quat[i] = flip && x ? new THREE.Quaternion(x.x, -x.y, -x.z, x.w) : x; continue; }
      for (let s = 0; s < names.length; s++) if (names[s] === d) { v[first + s] += x; break; }
    }
  }

  /** Углы пары можно задать одним именем (upper_arm), цепочки — spine и neck (число или список снизу вверх). */
  #read(angles) {
    this.#v.fill(0); this.#quat.fill(null);
    for (const n in angles) {
      const { chain, list } = this.#to.get(n) ?? this.#target(n), a = angles[n];
      if (a === undefined || a === null) throw new TypeError('нет углов: ' + n);
      if (chain) for (let k = 0; k < list.length; k++) this.#put(list[k], a, k, false);
      else { this.#put(list[0], a, -1, false); if (list.length > 1) this.#put(list[1], a, -1, true); }
    }
  }

  // Поза по частям, без промежуточного объекта: clear(), потом углы суставов по номерам, потом turns(). Так считает lib/body.mjs.
  clear() { this.#v.fill(0); this.#quat.fill(null); }
  /** Углы сустава i; что было названо раньше, забывается. */
  load(i, a) {
    const names = this.#names[i], first = this.#first[i];
    this.#quat[i] = a.quat ?? null;
    for (let s = 0; s < names.length; s++) { const x = a[names[s]]; this.#v[first + s] = x === undefined ? 0 : 0 + x; }
  }
  /** Углы цепочки снизу вверх: у каждого — число или список. */
  loadChain(list, a) {
    for (let k = 0; k < list.length; k++) {
      const i = list[k], names = this.#names[i], first = this.#first[i], of = (x) => (Array.isArray(x) ? x[k] ?? 0 : x), q = of(a.quat);
      this.#quat[i] = q ?? null;
      for (let s = 0; s < names.length; s++) { const x = of(a[names[s]]); this.#v[first + s] = x === undefined ? 0 : 0 + x; }
    }
  }

  /** Местный поворот сустава из прочитанных углов — то же, что compose. */
  #turn(i) {
    const first = this.#first[i], last = this.#first[i + 1], v = this.#v, was = this.#was, own = this.#local, given = this.#quat[i];
    if (!given) {
      let k = first;
      while (k < last && v[k] === was[k]) k++;
      if (k === last) return last > first ? new THREE.Quaternion(own[i * 4], own[i * 4 + 1], own[i * 4 + 2], own[i * 4 + 3]) : new THREE.Quaternion();
    }
    const axes = this.#axes;
    let x = 0, y = 0, z = 0, w = 1;
    if (given) { x = given.x; y = given.y; z = given.z; w = given.w; }
    for (let k = first; k < last; k++) {
      const a = v[k];
      was[k] = given ? NaN : a;
      if (!a) continue;
      const half = rad(a) / 2, s = Math.sin(half), bw = Math.cos(half), bx = axes[k * 3] * s, by = axes[k * 3 + 1] * s, bz = axes[k * 3 + 2] * s;
      const nx = x * bw + w * bx + y * bz - z * by, ny = y * bw + w * by + z * bx - x * bz, nz = z * bw + w * bz + x * by - y * bx;
      w = w * bw - x * bx - y * by - z * bz; x = nx; y = ny; z = nz;
    }
    own[i * 4] = x; own[i * 4 + 1] = y; own[i * 4 + 2] = z; own[i * 4 + 3] = w;
    return new THREE.Quaternion(x, y, z, w);
  }

  /** Местные повороты всех суставов для позы из названных углов. */
  solve(angles) { this.#read(angles); return this.turns(); }
  turns() {
    const n = this.joints.length, q = new Array(n), t = this.#t;
    for (let i = 0; i < n; i++) q[i] = this.#turn(i);
    const { from, share, limit } = this.rhythm, rhythm = (d) => clamp((d - from) * share, 0, limit);
    for (const { arm, scapula, bone, up } of this.#arms) {
      const dir = t.copy(bone).applyQuaternion(q[arm]);
      this.#v[up] += rhythm(deg(Math.acos(clamp(bone.dot(dir), -1, 1)))) - 2 * rhythm(deg(Math.asin(clamp(-dir.z, 0, 1))));
      q[scapula] = this.#turn(scapula);
      q[arm].premultiply(this.#q.copy(q[scapula]).invert());
    }
    for (const { joint, leader, pivot, o, arm, from: rest } of this.#follows) q[joint].setFromUnitVectors(rest, t.copy(arm).applyQuaternion(q[leader]).add(pivot).sub(o).normalize());
    this.#ease(q);
    return q;
  }

  /** «Промежуточные» суставы проходят свою долю поворота главного. */
  #ease(q) {
    const led = this.#led, eased = this.#eased;
    for (let e = 0; e < this.#eases.length; e++) {
      const { i, of, share } = this.#eases[e], a = q[of], o = q[i], k = e * 4;
      if (same(a._x, led[k]) && same(a._y, led[k + 1]) && same(a._z, led[k + 2]) && same(a._w, led[k + 3])) { o._x = eased[k]; o._y = eased[k + 1]; o._z = eased[k + 2]; o._w = eased[k + 3]; continue; }
      o.slerpQuaternions(ONE, a, share);
      led[k] = a._x; led[k + 1] = a._y; led[k + 2] = a._z; led[k + 3] = a._w;
      eased[k] = o._x; eased[k + 1] = o._y; eased[k + 2] = o._z; eased[k + 3] = o._w;
    }
  }

  /** Матрица каждого сустава в мире. root — сдвиг всей фигуры. */
  world(q, root = ZERO) {
    const { joints } = this, n = joints.length, out = new Array(n);
    for (let i = 0; i < n; i++) {
      const { parent, offset } = joints[i], { _x: x, _y: y, _z: z, _w: w } = q[i], m = new THREE.Matrix4(), e = m.elements;
      const x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
      const a = 1 - (yy + zz), b = xy + wz, c = xz - wy, d = xy - wz, f = 1 - (xx + zz), g = yz + wx, h = xz + wy, k = yz - wx, l = 1 - (xx + yy);
      if (parent < 0) {
        e[0] = a; e[1] = b; e[2] = c; e[4] = d; e[5] = f; e[6] = g; e[8] = h; e[9] = k; e[10] = l;
        e[12] = offset.x + root.x; e[13] = offset.y + root.y; e[14] = offset.z + root.z;
      } else {
        // мировая матрица родителя × местная: нижняя строка у обеих 0 0 0 1
        const p = out[parent].elements, { x: ox, y: oy, z: oz } = offset;
        for (let r = 0; r < 3; r++) {
          const p0 = p[r], p1 = p[r + 4], p2 = p[r + 8], p3 = p[r + 12];
          e[r] = p0 * a + p1 * b + p2 * c + p3 * 0;
          e[r + 4] = p0 * d + p1 * f + p2 * g + p3 * 0;
          e[r + 8] = p0 * h + p1 * k + p2 * l + p3 * 0;
          e[r + 12] = p0 * ox + p1 * oy + p2 * oz + p3;
        }
      }
      out[i] = m;
    }
    return out;
  }

  /** Матрицы «из позы сборки (или покоя) — в позу»: ими двигаются вершины. */
  skin(world, bind) {
    return world.map((m, i) => m.clone().multiply(bind ? bind[i].clone().invert() : new THREE.Matrix4().makeTranslation(this.joints[i].position.clone().negate())));
  }
}

/** Math.hypot из трёх чисел: тот же алгоритм и тот же ответ до последнего бита, но вдвое быстрее. */
function hypot(x, y, z) {
  const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z), m = a > b ? (a > c ? a : c) : (b > c ? b : c);
  if (!(m > 0) || m === Infinity) return Math.hypot(x, y, z);
  let n = a / m, sum = n * n, lost = 0, s = 0, t = 0;
  n = b / m; s = n * n; t = sum + s; lost = (t - sum) - s; sum = t;
  n = c / m; s = n * n - lost; t = sum + s; sum = t;
  return Math.sqrt(sum) * m;
}

let M = new Float64Array(0); // матрицы подряд, по три строки: место одно на все вызовы
/** Двигает точки (или нормали, w = 0) по весам суставов: J и W — по четыре на вершину. Матрицы нужны только у суставов, которые есть в J. */
export function deform(points, J, W, mats, normals = false) {
  const out = new Float32Array(points.length), n = points.length / 3, t = normals ? 0 : 1;
  if (M.length < mats.length * 12) M = new Float64Array(mats.length * 12);
  for (let j = 0, o = 0; j < mats.length; j++, o += 12) {
    const e = mats[j]?.elements;
    if (!e) continue;
    for (let r = 0; r < 3; r++) { M[o + r * 4] = e[r]; M[o + r * 4 + 1] = e[r + 4]; M[o + r * 4 + 2] = e[r + 8]; M[o + r * 4 + 3] = e[r + 12] * t; }
  }
  for (let v = 0, p = 0; v < n * 4; v += 4, p += 3) {
    const x = points[p], y = points[p + 1], z = points[p + 2];
    let ox = 0, oy = 0, oz = 0;
    for (let k = v; k < v + 4; k++) {
      const w = W[k];
      if (!w) continue;
      const o = J[k] * 12;
      ox += w * (M[o] * x + M[o + 1] * y + M[o + 2] * z + M[o + 3]);
      oy += w * (M[o + 4] * x + M[o + 5] * y + M[o + 6] * z + M[o + 7]);
      oz += w * (M[o + 8] * x + M[o + 9] * y + M[o + 10] * z + M[o + 11]);
    }
    if (normals) { const l = hypot(ox, oy, oz) || 1; ox /= l; oy /= l; oz /= l; }
    out[p] = ox; out[p + 1] = oy; out[p + 2] = oz;
  }
  return out;
}
