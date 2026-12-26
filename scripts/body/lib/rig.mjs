// Скелет фигуры: названные углы суставов → положение каждой кости.
// Правила (плечо ведёт за собой лопатку, ключица идёт за лопаткой, «промежуточные» суставы сгибают мягкие ткани
// ступенями) — из human-muscle-rig (docs/INTEGRATION.md, viewer/src/engine/rig.ts; MIT © Robin Neubauer).
// Оси: x < 0 — правая сторона, y — вверх, z — вперёд. Углы в градусах, поза покоя — руки вдоль тела.
import * as THREE from 'three';

const ONE = new THREE.Quaternion();
const rad = THREE.MathUtils.degToRad, deg = THREE.MathUtils.radToDeg, clamp = THREE.MathUtils.clamp;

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
  }

  /** Поворот сустава из названных углов: оси перемножаются, внешняя первой. quat — готовый поворот, углы добавляются к нему. */
  compose(i, angles) {
    const q = new THREE.Quaternion(), s = new THREE.Quaternion();
    if (angles?.quat) q.copy(angles.quat);
    for (const [n, axis] of this.joints[i].dof) if (angles?.[n]) q.multiply(s.setFromAxisAngle(axis, rad(angles[n])));
    return q;
  }

  /** Углы пары можно задать одним именем (upper_arm), цепочки — spine и neck (число или список снизу вверх). */
  expand(angles) {
    const out = {};
    const add = (n, a) => { if (!this.index.has(n)) throw new Error('нет сустава ' + n); out[n] = { ...(out[n] ?? {}) }; for (const [k, v] of Object.entries(a)) out[n][k] = k === 'quat' ? v : (out[n][k] ?? 0) + v; };
    const CHAINS = { spine: ['spine_01', 'spine_02', 'spine_03', 'spine_04', 'spine_05'], neck: ['neck_01', 'neck_02', 'head'] };
    for (const [n, a] of Object.entries(angles)) {
      if (CHAINS[n]) CHAINS[n].forEach((j, k) => add(j, Object.fromEntries(Object.entries(a).map(([d, v]) => [d, Array.isArray(v) ? v[k] ?? 0 : v]))));
      else if (this.index.has(n)) add(n, a);
      else { add(n + '_r', a); add(n + '_l', a.quat ? { ...a, quat: new THREE.Quaternion(a.quat.x, -a.quat.y, -a.quat.z, a.quat.w) } : a); }
    }
    return out;
  }

  /** Местные повороты всех суставов для позы из названных углов. */
  solve(angles) {
    const all = this.expand(angles);
    const q = this.joints.map((j) => this.compose(j.i, all[j.name]));
    const { from, share, limit } = this.rhythm, rhythm = (d) => clamp((d - from) * share, 0, limit);
    for (const { arm, scapula, bone } of this.arms) {
      const dir = bone.clone().applyQuaternion(q[arm]);
      const turn = rhythm(deg(Math.acos(clamp(bone.dot(dir), -1, 1)))) - 2 * rhythm(deg(Math.asin(clamp(-dir.z, 0, 1))));
      const own = all[this.joints[scapula].name] ?? {};
      q[scapula] = this.compose(scapula, { ...own, upward: (own.upward ?? 0) + turn });
      q[arm].premultiply(q[scapula].clone().invert());
    }
    for (const { joint, leader, point } of this.follows) {
      const pivot = this.joints[leader].position, o = this.joints[joint].position;
      const moved = point.clone().sub(pivot).applyQuaternion(q[leader]).add(pivot);
      q[joint].setFromUnitVectors(point.clone().sub(o).normalize(), moved.sub(o).normalize());
    }
    for (const j of this.joints) if (j.ease) q[j.i].slerpQuaternions(ONE, q[j.ease.of], j.ease.share);
    return q;
  }

  /** Матрица каждого сустава в мире. root — сдвиг всей фигуры. */
  world(q, root = new THREE.Vector3()) {
    const m = [], one = new THREE.Vector3(1, 1, 1);
    for (const j of this.joints) {
      const local = new THREE.Matrix4().compose(j.parent < 0 ? j.offset.clone().add(root) : j.offset, q[j.i], one);
      m.push(j.parent < 0 ? local : local.premultiply(m[j.parent]));
    }
    return m;
  }

  /** Матрицы «из позы сборки (или покоя) — в позу»: ими двигаются вершины. */
  skin(world, bind) {
    return world.map((m, i) => m.clone().multiply(bind ? bind[i].clone().invert() : new THREE.Matrix4().makeTranslation(this.joints[i].position.clone().negate())));
  }
}

/** Двигает точки (или нормали, w = 0) по весам суставов: J и W — по четыре на вершину. */
export function deform(points, J, W, mats, normals = false) {
  const out = new Float32Array(points.length), n = points.length / 3;
  for (let v = 0; v < n; v++) {
    const x = points[v * 3], y = points[v * 3 + 1], z = points[v * 3 + 2];
    let ox = 0, oy = 0, oz = 0;
    for (let k = 0; k < 4; k++) {
      const w = W[v * 4 + k];
      if (!w) continue;
      const e = mats[J[v * 4 + k]].elements, t = normals ? 0 : 1;
      ox += w * (e[0] * x + e[4] * y + e[8] * z + e[12] * t);
      oy += w * (e[1] * x + e[5] * y + e[9] * z + e[13] * t);
      oz += w * (e[2] * x + e[6] * y + e[10] * z + e[14] * t);
    }
    if (normals) { const l = Math.hypot(ox, oy, oz) || 1; ox /= l; oy /= l; oz /= l; }
    out[v * 3] = ox; out[v * 3 + 1] = oy; out[v * 3 + 2] = oz;
  }
  return out;
}
