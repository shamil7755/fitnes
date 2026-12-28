// Человек в любом положении: стоя, сидя, лёжа, в висе, в упоре. Правая и левая стороны могут двигаться по-своему.
// Мир: y вверх, пол y = 0, лицом к +z; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
// Упражнения лёжа и сидя, сделанные раньше, пользуются более простым Man из kit.mjs.
import * as THREE from 'three';
import { ARM, GRIP, V, across, deg, elbowTo, rad, round, s5 } from './kit.mjs';
import { Figure } from './figure.mjs';
import { minimize, root } from './solve.mjs';
import { CHAINS } from '../../body/lib/rig.mjs';

export const SIDES = ['r', 'l'];
/** Знак x у этой стороны: справа минус. */
export const sign = (s) => (s === 'r' ? -1 : 1);
export const other = (s) => (s === 'r' ? 'l' : 'r');
/** Отражение: справа налево и обратно. */
export const flip = (v) => V(-v.x, v.y, v.z);
export const flipQ = (q) => new THREE.Quaternion(q.x, -q.y, -q.z, q.w);
export const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
export const spin = (axis, a) => new THREE.Quaternion().setFromAxisAngle(axis, rad(a));
export const cm = (v) => (v * 100).toFixed(1);
export const xyz = (v) => v.toArray().map((k) => k.toFixed(3)).join(' ');

/** Ошибки «точка p в q», мм. */
export const at = (p, q, k = 1000) => [(p.x - q.x) * k, (p.y - q.y) * k, (p.z - q.z) * k];
/** Ошибки «направление вдоль axis», примерно в градусах. */
export const along = (d, axis, k = 57) => { const [u, w] = across(axis); return [d.dot(u) * k, d.dot(w) * k, Math.min(0, d.dot(axis)) * k]; };
/** Ошибки «поворот m равен q», примерно в градусах. */
export const facing = (m, q, k = 57) => { const o = new THREE.Quaternion().setFromRotationMatrix(m).invert().premultiply(q), s = (o.w < 0 ? -2 : 2) * k; return [o.x * s, o.y * s, o.z * s]; };
export { elbowTo };

/** Имя сустава со стороной: 'hand' → 'hand_r'. Склеивается один раз — поза считается миллионы раз. */
const NAMES = { r: new Map(), l: new Map() };
const named = (n, s) => { let k = NAMES[s].get(n); if (!k) NAMES[s].set(n, k = `${n}_${s}`); return k; };
const LEG = ['thigh', 'shin', 'foot', 'toes'];

/** Номера суставов — ищутся один раз на скелет. */
const NUMBERS = new WeakMap();
function numbers(rig) {
  let own = NUMBERS.get(rig);
  if (own) return own;
  const id = (n) => rig.index.get(n), side = (s) => ({
    ...Object.fromEntries(['upper_arm', 'forearm', 'radius', 'hand', 'scapula', ...LEG].map((n) => [n, id(`${n}_${s}`)])),
    fingers: new Map(rig.joints.filter((j) => new RegExp(`^(index|middle|ring|little|thumb)_0\\d_${s}$`).test(j.name)).map((j) => [j.name.slice(0, -2), j.i])),
  });
  own = { root: id('root'), pelvis: id('pelvis'), spine: CHAINS.spine.map(id), neck: CHAINS.neck.map(id), r: side('r'), l: side('l') };
  NUMBERS.set(rig, own);
  return own;
}
/** Повороты суставов тела: то же, что rig.solve(b.angles()), но углы идут сразу в скелет — без промежуточного объекта, вдвое быстрее. null — если в пальцах названо что-то ещё. */
function turns(b) {
  const { rig } = b, J = numbers(rig);
  rig.clear();
  rig.load(J.root, { quat: b.turn() });
  rig.load(J.pelvis, b.pelvis);
  rig.loadChain(J.spine, b.spine);
  rig.loadChain(J.neck, b.neck);
  for (const s of SIDES) {
    const a = b.arm[s], l = b.leg[s], K = J[s], fingers = b.fingers[s];
    rig.load(K.upper_arm, { quat: a.quat, flexion: a.flexion, abduction: a.abduction, rotation: a.rotation });
    rig.load(K.forearm, { flexion: a.elbow });
    rig.load(K.radius, { supination: a.supination });
    rig.load(K.hand, a.fixed ? { quat: a.fixed } : { flexion: a.hand, deviation: a.deviation });
    rig.load(K.scapula, { protraction: a.protraction, elevation: a.elevation });
    rig.load(K.thigh, l.thigh); rig.load(K.shin, l.shin); rig.load(K.foot, l.foot); rig.load(K.toes, l.toes);
    for (const n of Object.keys(fingers)) { const i = K.fingers.get(n); if (i === undefined) return null; rig.load(i, fingers[n]); }
  }
  return rig.turns();
}

const LIM = [[-200, 200], [-200, 200], [-200, 200], [2, 150], [-175, 10], [-60, 45], [-25, 32]];
const SHOULDER = ['flexion', 'abduction', 'rotation'];
const MASS = [[/^(head|neck)/, 0.081], [/^(pelvis|spine|scapula|clavicle)/, 0.497], [/^upper_arm/, 0.056], [/^(forearm|radius)/, 0.032], [/^(hand|index|middle|ring|little|thumb)/, 0.012], [/^thigh/, 0.2], [/^shin/, 0.093], [/^(foot|toes)/, 0.029]];

/** Середина каждого куска тела в осях его сустава и его доля массы: центр тяжести считается сразу по скелету. */
function lumps(fig) {
  if (fig._lumps) return fig._lumps;
  const { joints } = fig.rig, rest = fig.pose({}).world, sum = joints.map(() => ({ n: 0, c: V(0, 0, 0) }));
  for (let v = 0; v < fig.count; v++) {
    let b = 0;
    for (let k = 1; k < 4; k++) if (fig.W[v * 4 + k] > fig.W[v * 4 + b]) b = k;
    const s = sum[fig.J[v * 4 + b]];
    s.n++; s.c.x += fig.rest.P[v * 3]; s.c.y += fig.rest.P[v * 3 + 1]; s.c.z += fig.rest.P[v * 3 + 2];
  }
  const out = [];
  for (const [re, m] of MASS) {
    const own = joints.filter((j) => re.test(j.name) && sum[j.i].n), total = own.reduce((t, j) => t + sum[j.i].n, 0);
    for (const j of own) out.push({ i: j.i, m: m * sum[j.i].n / total, c: sum[j.i].c.divideScalar(sum[j.i].n).applyMatrix4(rest[j.i].clone().invert()) });
  }
  return (fig._lumps = out);
}

/** Правая стопа, стоящая на полу целиком: в покое фигура стоит ровно, носок развёрнут наружу на yaw. */
function soleOf(fig) {
  if (fig._sole) return fig._sole;
  const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r'), part = fig.select(/^(foot|toes)_r/, (p, n) => n[1] < -0.5);
  let low = Infinity, back = Infinity, tip = -Infinity;
  const d = V(t.x - a.x, 0, t.z - a.z).normalize();
  for (const v of part.ids) {
    const p = fig.rest.P.subarray(v * 3, v * 3 + 3), k = (p[0] - a.x) * d.x + (p[2] - a.z) * d.z;
    low = Math.min(low, p[1]); back = Math.min(back, k); tip = Math.max(tip, k);
  }
  return (fig._sole = {
    yaw: deg(Math.atan2(-d.x, d.z)), // насколько носок смотрит наружу в покое
    lift: a.y - low,                 // голеностоп над полом
    ball: V(t.x - a.x, low - a.y, t.z - a.z), // подушечка стопы от голеностопа
    back, tip,                       // пятка и носок вдоль стопы от голеностопа
  });
}

export class Body {
  constructor(fig, { grip, offset, slant, lim = {} } = {}) {
    Object.assign(this, { fig, rig: fig.rig, pitch: 0, yaw: 0, roll: 0, shift: V(0, 0, 0), pelvis: {}, spine: {}, neck: {}, part: {}, holds: {}, fingers: {}, lim: ARM.map((k, i) => lim[k] ?? LIM[i]) });
    this.arm = Object.fromEntries(SIDES.map((s) => [s, { quat: new THREE.Quaternion(), flexion: 0, abduction: 0, rotation: 0, elbow: 6, supination: -80, hand: 0, deviation: 0, protraction: 0, elevation: 0 }]));
    this.leg = Object.fromEntries(SIDES.map((s) => [s, { thigh: {}, shin: {}, foot: {}, toes: {} }]));
    this.grasp({ grip, offset, slant });
  }

  /** Как кисть держит рукоять: углы пальцев, место её оси в ладони и насколько наискось она лежит (lib/grip.mjs). */
  grasp({ grip = GRIP, offset, slant = 0 } = {}, sides = SIDES) {
    const palm = this.fig.meta.anchors.palm_r, along = V(...palm.along).applyAxisAngle(V(...palm.back).normalize(), rad(slant));
    const x = along.clone().normalize(), y = V(...palm.back).negate();
    y.addScaledVector(x, -y.dot(x)).normalize();
    const own = { at: V(...(offset ?? palm.offset)), along, palm: y, frame: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))) };
    for (const s of sides) { this.fingers[s] = grip; this.holds[s] = s === 'r' ? own : { at: flip(own.at), along: flip(own.along), palm: flip(own.palm), frame: flipQ(own.frame) }; }
    return this;
  }

  // ---------- поза ----------
  turn() { return spin(Y, this.yaw).multiply(spin(X, this.pitch)).multiply(spin(Z, -this.roll)); }
  angles() {
    const out = { root: { quat: this.turn() }, pelvis: this.pelvis, spine: this.spine, neck: this.neck };
    for (const s of SIDES) {
      const a = this.arm[s], l = this.leg[s];
      out[named('upper_arm', s)] = { quat: a.quat, flexion: a.flexion, abduction: a.abduction, rotation: a.rotation };
      out[named('forearm', s)] = { flexion: a.elbow };
      out[named('radius', s)] = { supination: a.supination };
      out[named('hand', s)] = a.fixed ? { quat: a.fixed } : { flexion: a.hand, deviation: a.deviation };
      out[named('scapula', s)] = { protraction: a.protraction, elevation: a.elevation };
      for (const n of LEG) out[named(n, s)] = l[n];
      for (const n of Object.keys(this.fingers[s])) out[named(n, s)] = this.fingers[s][n];
    }
    return out;
  }
  world() {
    const q = this.angles === Body.prototype.angles && this.fig.pose === Figure.prototype.pose ? turns(this) : null; // у наследников со своими angles() — как раньше
    return q ? this.rig.world(q, this.shift) : this.fig.pose(this.angles(), this.shift).world;
  }
  joint(name, world = this.world()) { return this.fig.joint(world, name); }
  surface(part, world = this.world()) { return this.fig.surface(world, part).P; }
  id(name) { return this.rig.index.get(name); }
  /** Левая сторона — отражение правой (или наоборот). */
  mirror(from = 'r', what = ['arm', 'leg']) {
    const to = other(from), q = (o) => (o.quat ? { ...o, quat: flipQ(o.quat) } : { ...o });
    if (what.includes('arm')) { this.arm[to] = q(this.arm[from]); if (this.arm[from].fixed) this.arm[to].fixed = flipQ(this.arm[from].fixed); }
    if (what.includes('leg')) this.leg[to] = Object.fromEntries(Object.entries(this.leg[from]).map(([k, v]) => [k, q(v)]));
    return this;
  }
  /** Точка между тазобедренными суставами. */
  hips(world = this.world()) { return this.joint('thigh_r', world).add(this.joint('thigh_l', world)).multiplyScalar(0.5); }
  hipsAt(p) { const was = this.hips(); this.shift.add(p).sub(was); return this; }

  /** Центр тяжести тела вместе с грузами: load — [[доля от массы тела, точка], …]. */
  com(load = [], world = this.world()) {
    const c = V(0, 0, 0), p = V(0, 0, 0);
    let total = 1.0;
    for (const { i, m, c: at } of lumps(this.fig)) c.addScaledVector(p.copy(at).applyMatrix4(world[i]), m);
    for (const [m, at] of load) { c.addScaledVector(at, m); total += m; }
    return c.divideScalar(total);
  }

  // ---------- ноги ----------
  /**
   * Нога: голеностоп — в точке p, стопа повёрнута как q, колено смотрит в сторону pole. Считается точно, без подбора.
   * toes — поворот пальцев в мире. Возвращает сгиб колена и сколько не хватило длины ноги, мм.
   */
  legTo(s, { p, q, pole, toes }) {
    const { rig } = this, J = (n) => rig.joints[this.id(n + '_' + s)], thigh = J('thigh'), shin = J('shin'), foot = J('foot');
    const W = this.world()[thigh.parent], Qp = new THREE.Quaternion().setFromRotationMatrix(W), H = thigh.offset.clone().applyMatrix4(W);
    const e = shin.dof.find(([n]) => n === 'flexion')[1], w = p.clone().sub(H), d = w.length(), bent = (f) => foot.offset.clone().applyAxisAngle(e, rad(f)).add(shin.offset);
    let lo = 0, hi = 158;
    const miss = d - bent(0).length();
    if (miss < 0) for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (bent(m).length() > d) lo = m; else hi = m; } else hi = 0;
    const knee = (lo + hi) / 2, v = bent(knee), dir = w.clone().normalize();
    // бедро: конец цепочки — в точке, ось колена — поперёк направления pole
    const Q = new THREE.Quaternion().setFromUnitVectors(v.clone().normalize(), dir), a = e.clone().applyQuaternion(Q), want = pole.clone().cross(dir).normalize();
    a.addScaledVector(dir, -a.dot(dir)).normalize();
    Q.premultiply(new THREE.Quaternion().setFromAxisAngle(dir, Math.atan2(a.clone().cross(want).dot(dir), a.dot(want))));
    const Qs = Q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(e, rad(knee)));
    this.leg[s] = { thigh: { quat: Qp.invert().multiply(Q) }, shin: { flexion: knee }, foot: { quat: Qs.invert().multiply(q) }, toes: toes ? { quat: q.clone().invert().multiply(toes) } : {} };
    return { knee, miss: Math.max(0, miss) * 1000 };
  }
  /**
   * Поставить стопу: x — голеностоп от середины наружу (минус — за середину), z — вдоль, y — высота опоры, yaw — носок наружу; heel — на сколько ° поднята пятка (опора на носок).
   * tip — наклон самой опоры (платформа тренажёра), ° от пола. Колено по умолчанию смотрит туда же, куда носок.
   */
  step(s, { x, z, y = 0, yaw = 8, heel = 0, sink = 0.002, pole, tip = 0 }) {
    // считается для правой стопы, для левой отражается
    const sole = soleOf(this.fig), side = (v) => (s === 'r' ? v : flip(v)), sideQ = (q) => (s === 'r' ? q : flipQ(q));
    const q = spin(Y, sole.yaw - yaw), dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw)));
    let p = V(-x, sole.lift - sink, 0), foot = q.clone();
    const flat = q.clone();
    if (heel) {
      const r = new THREE.Quaternion().setFromAxisAngle(Y.clone().cross(dir).normalize(), rad(heel)), b = sole.ball.clone().applyQuaternion(q).add(p);
      p = p.sub(b).applyQuaternion(r).add(b);
      foot = r.multiply(foot);
    }
    if (tip) { const r = spin(X, -tip); p.applyQuaternion(r); foot.premultiply(r); flat.premultiply(r); dir.applyQuaternion(r); }
    p.y += y; p.z += z;
    return this.legTo(s, { p: side(p), q: sideQ(foot), pole: pole ?? side(dir), toes: heel ? sideQ(flat) : null });
  }
  /**
   * Стопа опирается на пятку, носок поднят: up — наклон стопы к полу, °. x — от середины наружу, z — где пятка касается пола.
   * Возвращает, где при этом голеностоп: нога считается отдельно (legTo).
   */
  heelOn(s, { x, z, y = 0, yaw = 0, up, sink = 0.002 }) {
    const { fig } = this, sole = soleOf(fig), dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw)));
    const q = new THREE.Quaternion().setFromAxisAngle(Y.clone().cross(dir).normalize(), rad(-up)).multiply(spin(Y, sole.yaw - yaw));
    const part = this.patch('foot', /^(foot|toes)_r/), a = fig.joint(fig.pose({}).world, 'foot_r'), v = V(0, 0, 0), low = V(0, Infinity, 0);
    for (const i of part.ids) { v.fromArray(fig.rest.P, i * 3).sub(a).applyQuaternion(q); if (v.y < low.y) low.copy(v); }
    const p = V(-x, y - sink - low.y, z - low.z);
    return s === 'r' ? { p, q } : { p: flip(p), q: flipQ(q) };
  }
  /** Обе стопы: одинаково или { r, l } — каждая по-своему. */
  steps(f) { return SIDES.map((s) => this.step(s, f[s] ?? f)); }
  /** Середина стопы (под сводом) в этом же описании — над ней держится центр тяжести. */
  arch({ z, yaw = 8 }) { const { back, tip } = soleOf(this.fig); return z + Math.cos(rad(yaw)) * (back + (tip - back) * 0.44); }

  // ---------- опора ----------
  /** Участок тела; под одним именем выбирается один раз. */
  patch(name, ...how) { return (this.part[name] ??= this.fig.select(...how)); }
  /** Насколько участок не достаёт до плоскости n·p = d (минус — заходит в неё). */
  gap(part, n, d, world) { const P = this.surface(part, world); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, P[i] * n.x + P[i + 1] * n.y + P[i + 2] * n.z); return m - d; }
  /** Придвинуть тело вдоль n, чтобы участок лёг на плоскость, продавив её на sink. */
  rest(part, n, d, sink = 0) { this.shift.addScaledVector(n, -this.gap(part, n, d) - sink); return this; }

  /**
   * Лечь на подушку: таз, верх спины и затылок касаются её. top — высота подушки (у наклонной — в месте сгиба), tilt — наклон спинки к полу, °;
   * seat — наклон сиденья, ° (null — скамья прямая); sink — насколько мягкие ткани вдавлены, м; head — наклон шеи, если голова держится сама.
   * Плечевые суставы встают в z = 0, место сгиба скамьи — this.hinge.
   */
  lie({ top, width, sink, tilt = 0, seat = null, head = null, yaw = 0 }) {
    const hips = this.patch('hips', /^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1.0);
    const back = this.patch('back' + width, /^(spine_0[2345]|scapula|clavicle|upper_arm)/, (p, n) => n[2] < -0.2 && p[1] > 1.08 && Math.abs(p[0]) < width / 2);
    const nape = this.patch('nape', /^(head|neck)/, (p, n) => n[2] < -0.1);
    const c = Math.cos(rad(tilt)), s = Math.sin(rad(tilt)), n = V(0, c, s), base = this.pitch0 ?? 0;
    this.yaw = yaw;
    const lean = (p) => { this.pitch = -90 + tilt + p; };
    this.shift.set(0, 0, 0);
    this.pitch0 = root((p) => { lean(p); return this.gap(hips, n, 0) + sink.hips - this.gap(back, n, 0) - sink.back; }, base, base + 4);
    lean(this.pitch0);
    const y = top * c - sink.back - this.gap(back, n, 0);
    this.neck.flexion = head ?? root((k) => { this.neck.flexion = k; return this.gap(nape, n, 0) + y - (top * c - sink.head); }, 0, 4);
    this.shift.copy(n).multiplyScalar(y);
    if (seat !== null) {
      // съехать вдоль спинки, пока ягодицы не лягут на сиденье; сгиб — в точке (0, top, 0)
      const part = this.patch('seat', /^(pelvis|thigh)/, (p, k) => k[1] < 0.35 && p[1] > 0.6 && p[1] < 0.95 && p[2] < 0.1);
      const m = V(0, Math.cos(rad(seat)), -Math.sin(rad(seat))), g = this.gap(part, m, top * m.y), t = (-sink.seat - g) / (s * m.y - c * m.z);
      this.shift.y += s * t; this.shift.z -= c * t;
    }
    const z = this.joint('upper_arm_r').z;
    this.shift.z -= z;
    this.hinge = -z;
    return this;
  }

  // ---------- руки ----------
  /** Повернуть руку сразу: плечо вдоль u (от сустава к локтю), предплечье сгибается в сторону m на bend °; twist — см. handle(). Хорошее начало для подбора. */
  aim(s, { u, m, bend = 0, twist = 0 }) {
    const { rig } = this, arm = rig.joints[this.id('upper_arm_' + s)], fore = rig.joints[this.id('forearm_' + s)], e = fore.dof[0][1];
    const basis = (d, a) => { const y = a.clone().addScaledVector(d, -a.dot(d)).normalize(); return new THREE.Matrix4().makeBasis(d, y, d.clone().cross(y)); };
    const d0 = fore.offset.clone().normalize(), dir = u.clone().normalize(), side = dir.clone().cross(m).normalize();
    const Q = new THREE.Quaternion().setFromRotationMatrix(basis(dir, side).multiply(basis(d0, e).invert()));
    const chest = new THREE.Quaternion().setFromRotationMatrix(this.world()[rig.joints[arm.parent].parent]);
    return this.setArm(s, { quat: chest.invert().multiply(Q), elbow: bend, supination: Math.min(8, twist - 90) });
  }
  /** Дотянуться запястьем до точки p, локоть смотрит в сторону pole. */
  aimAt(s, p, pole, twist = 0) {
    const { rig } = this, l1 = rig.joints[this.id('forearm_' + s)].offset.length(), l2 = rig.joints[this.id('radius_' + s)].offset.clone().add(rig.joints[this.id('hand_' + s)].offset).length();
    for (let i = 0; i < 3; i++) { // плечевой сустав сам чуть сдвигается за рукой
      const w = p.clone().sub(this.joint('upper_arm_' + s)), d = Math.min(w.length(), l1 + l2 - 1e-3), dir = w.normalize(), out = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
      const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), u = dir.clone().multiplyScalar(c).addScaledVector(out, Math.sqrt(Math.max(0, 1 - c * c)));
      this.aim(s, { u, m: out.multiplyScalar(-1), bend: 180 - deg(Math.acos((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))), twist });
    }
    return this;
  }
  /** Что сейчас у руки: суставы, рукоять, её направление (от большого пальца к мизинцу), куда смотрит ладонь. */
  hand(s, world = this.world()) {
    const { fig } = this, h = this.holds[s], m = world[this.id('hand_' + s)];
    return { world, m, s, a: this.arm[s], shoulder: fig.joint(world, 'upper_arm_' + s), elbow: fig.joint(world, 'forearm_' + s), wrist: fig.joint(world, 'hand_' + s), hold: h.at.clone().applyMatrix4(m), dir: h.along.clone().transformDirection(m), palm: h.palm.clone().transformDirection(m) };
  }
  /** Принять нынешний поворот плеча за начало отсчёта: так движение не срывается в «мёртвых точках» углов. */
  rebase(s) {
    const a = this.arm[s];
    return (this.arm[s] = { ...a, quat: this.rig.compose(this.id('upper_arm_' + s), { quat: a.quat, flexion: a.flexion, abduction: a.abduction, rotation: a.rotation }).normalize(), flexion: 0, abduction: 0, rotation: 0 });
  }
  /** Задать руку углами (для начала подбора или свободной руки): углы плеча — от опущенной руки. */
  setArm(s, a) { this.arm[s] = { ...this.arm[s], quat: new THREE.Quaternion(), flexion: 0, abduction: 0, rotation: 0, fixed: undefined, ...a }; this.rebase(s); return this; }
  setArms(a) { for (const s of SIDES) this.setArm(s, a); return this; }

  /**
   * Подобрать углы руки: errors(рука, extra) → список ошибок (мм и градусы); extra — ещё неизвестные [[начало, от, до], …].
   * wrist — привычный наклон кисти (stiff — насколько твёрдо она его держит), calm — держаться прошлого кадра, чтобы движение было плавным.
   */
  reach(s, errors, { extra = [], iters = 60, wrist = 0, stiff = 1, calm = 0.01, lim = {} } = {}) {
    const a0 = { ...this.rebase(s), fixed: undefined }, n = ARM.length;
    const set = (x) => { this.arm[s] = { ...a0, ...Object.fromEntries(ARM.map((k, i) => [k, x[i]])) }; };
    const r = minimize([...ARM.map((k) => a0[k]), ...extra.map((e) => e[0])], (x) => {
      set(x);
      const h = this.hand(s), e = errors(h, x.slice(n)).flat(3);
      e.push((h.a.hand - wrist) * 0.06 * stiff, h.a.deviation * 0.03 * stiff);
      if (calm) ARM.forEach((k, i) => e.push((x[i] - (SHOULDER.includes(k) ? 0 : a0[k])) * calm));
      return e;
    }, [...this.lim.map((v, i) => lim[ARM[i]] ?? v), ...extra.map((e) => [e[1], e[2]])], { iters });
    set(r.x);
    this.rebase(s);
    return { error: Math.sqrt(r.cost), extra: r.x.slice(n) };
  }
  /** Поставить кисть точно в поворот q (мир): сколько не хватило углов запястья, добавляется прямо в нём. Возвращает сколько, °. */
  plant(s, q) {
    this.arm[s].fixed = undefined;
    const w = this.world(), i = this.id('hand_' + s), was = new THREE.Quaternion().setFromRotationMatrix(w[i]);
    this.arm[s].fixed = new THREE.Quaternion().setFromRotationMatrix(w[this.rig.joints[i].parent]).invert().multiply(q);
    return deg(was.angleTo(q));
  }
  text(s = 'r') { const a = this.arm[s]; return ARM.slice(3).map((k) => `${k} ${a[k].toFixed(0)}`).join(', '); }

  // ---------- кадры ----------
  /** Рукоять в кисти для приложения: точка и поворот; у левой руки — отражение, как будто она правая. */
  grip(s, world) {
    const h = this.holds[s], m = world[this.id('hand_' + s)], p = h.at.clone().applyMatrix4(m), q = new THREE.Quaternion().setFromRotationMatrix(m).multiply(h.frame).normalize();
    const [a, b] = s === 'r' ? [p, q] : [flip(p), flipQ(q)];
    return [...a.toArray().map((v) => round(v)), ...b.toArray().map((v) => round(v, 1e5))];
  }
  /** Как повернуть снаряд вокруг рукояти, чтобы надпись на нём стояла прямо, радианы. */
  upright(s = 'r', world = this.world()) {
    const up = V(0, 1, 0).applyQuaternion(new THREE.Quaternion(...this.grip(s, world).slice(3)).invert());
    return round(Math.atan2(up.z, up.y));
  }
  /**
   * Весь повтор по кадрам: step(t, i) ставит тело и возвращает { tracks, at }: tracks — числа для снарядов (bar, lever, …),
   * at — где должны быть рукояти { r, l }: проверяется, что ладони с них не съехали. grips: 'r' — рукояти одинаковы слева и справа, 'rl' — свои.
   */
  repeat(rhythm, step, { log = console.log, fps = 15, grips = '' } = {}) {
    const n = Math.round(rhythm.total * fps), frames = [], tracks = {};
    let worst = 0;
    for (let i = 0; i < n; i++) {
      const f = step(i / fps, i) ?? {}, { q, world } = this.fig.pose(this.angles(), this.shift);
      for (const [s, p] of Object.entries(f.at ?? {})) worst = Math.max(worst, this.hand(s, world).hold.distanceTo(p) * 1000);
      for (const [k, v] of Object.entries(f.tracks ?? {})) (tracks[k] ??= []).push(v);
      for (const s of grips) {
        const list = (tracks[s === 'r' ? 'grip' : 'gripL'] ??= []), g = this.grip(s, world), was = list.at(-1);
        if (was && g[3] * was[3] + g[4] * was[4] + g[5] * was[5] + g[6] * was[6] < 0) for (let k = 3; k < 7; k++) g[k] = -g[k];
        list.push(g);
      }
      frames.push({ t: i / fps, world, q, shift: this.shift.clone() });
    }
    // насколько резко тело прыгает между соседними кадрами: ловит срывы подбора
    let jump = 0, where = '';
    for (let i = 0; i < n; i++) for (const j of this.rig.joints) {
      const a = frames[i].world[j.i], b = frames[(i + 1) % n].world[j.i], c = frames[(i + 2) % n].world[j.i], e = [12, 13, 14].reduce((s, k) => s + (a.elements[k] - 2 * b.elements[k] + c.elements[k]) ** 2, 0) ** 0.5 * 1000;
      if (e > jump) { jump = e; where = `${j.name} на ${((i + 1) % n / fps).toFixed(2)} с`; }
    }
    log(`кадров ${n}, ладони от рукоятей до ${worst.toFixed(2)} мм, самый резкий сдвиг ${jump.toFixed(1)} мм (${where})`);
    return { frames, tracks };
  }
}

/**
 * Ритм поочерёдного упражнения: phases — повтор одной стороны, потом то же делает другая. first — с какого отрезка первой стороны начинается цикл
 * (он виден на картинке). u(t, s): 1 — наверху, 0 — внизу; пока работает другая сторона, эта стоит внизу.
 */
export function taking(phases, { sides = SIDES, first = 0 } = {}) {
  const all = sides.flatMap((side) => phases.map((p) => ({ ...p, side }))), list = [...all.slice(first), ...all.slice(0, first)];
  let from = 0;
  const spans = list.map((p) => ({ id: p.id, side: p.side, from: round(from), to: round(from += p.dur) })), total = round(from);
  return {
    total, phases: spans,
    u(t, s) {
      const x = ((t % total) + total) % total, p = spans.find((k) => x < k.to) ?? spans.at(-1), k = (x - p.from) / (p.to - p.from);
      return p.side !== s ? 0 : p.id === 'down' ? 1 - s5(k) : p.id === 'touch' ? 0 : p.id === 'up' ? s5(k) : 1;
    },
  };
}

/** Самое близкое к отрезку a–b место участка: сколько от его оси до кожи, м. */
export function toLine(P, a, b) {
  const d = b.clone().sub(a), l2 = d.lengthSq(), v = V(0, 0, 0);
  let best = Infinity, where = null;
  for (let i = 0; i < P.length; i += 3) {
    v.set(P[i], P[i + 1], P[i + 2]).sub(a);
    v.addScaledVector(d, -Math.min(1, Math.max(0, v.dot(d) / l2)));
    const m = v.length();
    if (m < best) { best = m; where = V(P[i], P[i + 1], P[i + 2]); }
  }
  return { gap: best, where };
}
