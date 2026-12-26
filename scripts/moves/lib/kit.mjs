// Общее для всех упражнений: ритм повтора, тело на скамье или сиденье, стопы на полу, руки на снаряде.
// Мир: y вверх, пол y = 0, человек смотрит в +z (лёжа — головой к −z); правая рука — x < 0, левая — отражение.
import * as THREE from 'three';
import { minimize, root } from './solve.mjs';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;
export const round = (v, k = 1e4) => Math.round(v * k) / k;
/** Плавный ход: ускорение и торможение без рывков. */
export const s5 = (t) => t * t * t * (t * (6 * t - 15) + 10);
export const lerp = (a, b, k) => a + (b - a) * k;
/** Самая низкая из точек [x, y, z, x, y, z, …]. */
export const lowest = (P) => { let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]); return m; };

/** Хват закрытый: пальцы вокруг грифа 28 мм (углы из human-muscle-rig, поза bar_grip). */
export const GRIP = {
  // spread: пальцы поперёк грифа (он лежит в ладони наискось) и прижаты друг к другу
  index_01: { flexion: 65, spread: -7 }, index_02: { flexion: 75 }, index_03: { flexion: 20 },
  middle_01: { flexion: 75, spread: -12 }, middle_02: { flexion: 95 }, middle_03: { flexion: 15 },
  ring_01: { flexion: 80, spread: -16 }, ring_02: { flexion: 80 }, ring_03: { flexion: 20 },
  little_01: { flexion: 72, spread: -20 }, little_02: { flexion: 65 }, little_03: { flexion: 40 },
  thumb_01: { flexion: -13, abduction: 15, rotation: 11 }, thumb_02: { flexion: 9 }, thumb_03: { flexion: 53 },
};

/**
 * Ритм повтора: phases — [{ id, dur }], порядок любой. id: down — опускание (мышцы растягиваются),
 * touch — задержка внизу, up — усилие, top — задержка наверху. u(t): 1 — наверху, 0 — внизу.
 */
export function tempo(phases) {
  const total = phases.reduce((s, p) => s + p.dur, 0);
  const find = (t) => { let x = t % total; for (const p of phases) { if (x < p.dur) return [p, x]; x -= p.dur; } return [phases.at(-1), phases.at(-1).dur]; };
  let from = 0;
  return {
    total,
    phases: phases.map((p) => ({ id: p.id, from: round(from), to: round(from += p.dur) })),
    u(t) { const [p, x] = find(t); return p.id === 'down' ? 1 - s5(x / p.dur) : p.id === 'touch' ? 0 : p.id === 'up' ? s5(x / p.dur) : 1; },
    rising(t) { const [p] = find(t); return p.id === 'up' || p.id === 'top'; },
  };
}

export const ARM = ['flexion', 'abduction', 'rotation', 'elbow', 'supination', 'hand', 'deviation'];
const SHOULDER = ['flexion', 'abduction', 'rotation'];
const ARM_LIM = [[-45, 130], [-20, 120], [-90, 60], [2, 140], [-175, 0], [-45, 10], [-25, 30]];
const LEG_LIM = [[-30, 60], [0, 50], [-40, 40], [20, 130], [-20, 25], [-30, 30], [-18, 22]];
const legAngles = (x, side = '') => ({
  ['thigh' + side]: { flexion: x[0], abduction: x[1], rotation: x[2] }, ['shin' + side]: { flexion: x[3], rotation: x[4] },
  ['foot' + side]: { dorsiflexion: x[5], inversion: x[6] },
});

/** Человек: фигура и текущие углы. common — углы, которые не меняются (хват, лопатки, прогиб). */
export class Man {
  /**
   * free — плечо поворачивается свободно: углы отсчитываются от прошлого положения (arm.quat), а не от опущенной руки.
   * Так движение не срывается, где у трёх углов плеча есть «мёртвая точка» (рука уходит из-под груди вверх).
   */
  constructor(fig, { common = {}, arm, depress = 0, slant = 0, hold, lim = {}, free = false }) {
    if (free) { lim = { ...Object.fromEntries(SHOULDER.map((k) => [k, [-200, 200]])), ...lim }; arm = this.rebase(arm, fig); }
    Object.assign(this, { fig, common, arm, depress, free, lim: ARM.map((k, i) => lim[k] ?? ARM_LIM[i]), leg: {}, pitch: 0, neck: 0, tilt: 0, shift: V(0, 0, 0), part: {} });
    const palm = fig.meta.anchors.palm_r;
    // Рукоять в ладони: середина (зависит от толщины, lib/grip.mjs) и направление — от большого пальца к мизинцу.
    // Гриф лежит чуть наискось: так запястье меньше заломлено.
    this.hold = V(...(hold ?? palm.offset));
    this.along = V(...palm.along).applyAxisAngle(V(...palm.back).normalize(), rad(slant));
    const x = this.along.clone().normalize(), y = V(...palm.back).negate();
    y.addScaledVector(x, -y.dot(x)).normalize();
    this.frame = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
    this.handJoint = fig.rig.index.get('hand_r');
  }

  /** Принять нынешний поворот плеча за начало отсчёта. */
  rebase(a, fig = this.fig) {
    const i = fig.rig.index.get('upper_arm_r');
    return { ...a, quat: fig.rig.compose(i, { quat: a.quat, flexion: a.flexion, abduction: a.abduction, rotation: a.rotation }).normalize(), flexion: 0, abduction: 0, rotation: 0 };
  }

  /** Середина рукояти в правой руке. */
  held(world) { return this.hold.clone().applyMatrix4(world[this.handJoint]); }
  /** Рукоять для приложения: точка и поворот (ось рукояти — x, от большого пальца к мизинцу; y — из ладони наружу). */
  gripTrack(world) {
    const q = new THREE.Quaternion().setFromRotationMatrix(world[this.handJoint]).multiply(this.frame).normalize();
    return [...this.held(world).toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
  }

  /** Углы всей фигуры для этих углов руки. */
  angles(a = this.arm) {
    return {
      ...this.common,
      upper_arm: { flexion: a.flexion, abduction: a.abduction, rotation: a.rotation, ...(a.quat ? { quat: a.quat } : {}) }, forearm: { flexion: a.elbow },
      radius: { supination: a.supination }, hand: a.fixed ? { quat: a.fixed } : { flexion: a.hand, deviation: a.deviation },
      scapula: { protraction: a.protraction, elevation: a.elevation ?? this.depress },
      root: { flexion: -90 + this.tilt + this.pitch }, neck: { flexion: this.neck }, ...this.leg,
    };
  }
  world(a = this.arm, shift = this.shift) { return this.fig.pose(this.angles(a), shift).world; }
  surface(part, a = this.arm, shift = this.shift) { return this.fig.surface(this.world(a, shift), part).P; }

  /**
   * Лечь на подушку: таз, верх спины и затылок касаются её. top — высота подушки (у наклонной — в месте сгиба),
   * tilt — наклон спинки к полу, °; seat — наклон сиденья, ° (без него скамья прямая); sink — насколько мягкие ткани вдавлены, м;
   * head — наклон шеи (° на сустав), если голова держится сама и спинки не касается.
   * Плечевые суставы всегда встают в z = 0; место сгиба скамьи — this.hinge.
   */
  lie({ top, width, sink, tilt = 0, seat = null, head = null }) {
    const { fig } = this;
    this.tilt = tilt;
    this.part.hips ??= fig.select(/^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1.0);
    this.part.back ??= fig.select(/^(spine_0[2345]|scapula|clavicle|upper_arm)/, (p, n) => n[2] < -0.2 && p[1] > 1.08 && Math.abs(p[0]) < width / 2);
    this.part.head ??= fig.select(/^(head|neck)/, (p, n) => n[2] < -0.1);
    const c = Math.cos(rad(tilt)), s = Math.sin(rad(tilt)), zero = V(0, 0, 0);
    // высота над подушкой — вдоль её нормали (0, c, s)
    const at = (name) => { const P = this.surface(this.part[name], this.arm, zero); let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i] * c + P[i + 1] * s); return m; };
    this.pitch = root((p) => { this.pitch = p; return at('hips') + sink.hips - at('back') - sink.back; }, 0, 4);
    const y = top * c - sink.back - at('back');
    this.neck = head ?? root((n) => { this.neck = n; return at('head') + y - (top * c - sink.head); }, 0, 4);
    this.shift.set(0, y * c, y * s);
    if (seat !== null) {
      // съехать вдоль спинки, пока ягодицы не лягут на сиденье; сгиб — в точке (0, top, 0)
      this.part.seat ??= fig.select(/^(pelvis|thigh)/, (p, n) => n[1] < 0.35 && p[1] > 0.6 && p[1] < 0.95 && p[2] < 0.1);
      const ny = Math.cos(rad(seat)), nz = -Math.sin(rad(seat)), P = this.surface(this.part.seat);
      let m = Infinity;
      for (let i = 0; i < P.length; i += 3) m = Math.min(m, (P[i + 1] - top) * ny + P[i + 2] * nz);
      const along = (-sink.seat - m) / (s * ny - c * nz);
      this.shift.y += s * along;
      this.shift.z -= c * along;
    }
    const sh = fig.joint(this.world(), 'upper_arm_r');
    this.shift.z -= sh.z;
    this.hinge = -sh.z;
    return y;
  }

  /** Поставить стопу целиком на пол: x — от середины, z — вдоль, yaw — носок наружу. side: '' — обе, '_r' или '_l' — одна. */
  foot({ x: fx, z: fz, yaw: fyaw, sink = 0.002, side = '', start = [0, 25, 10, 85, 0, 0, 0], lim = LEG_LIM, upright = 60 }) {
    const { fig } = this, s = side || '_r', k = s === '_r' ? 1 : -1;
    const f = (x) => {
      Object.assign(this.leg, legAngles(x, side));
      const world = this.world();
      const heel = fig.anchor(world, 'heel' + s), ball = fig.anchor(world, 'ball' + s), an = fig.joint(world, 'foot' + s);
      const up = fig.dir(world, 'foot' + s, V(0, 1, 0)), d = ball.clone().sub(heel), yaw = Math.atan2(-d.x * k, d.z) * 180 / Math.PI;
      return [(heel.y + sink) * 1000, (ball.y + sink) * 1000, (an.x * k + fx) * 200, (an.z - fz) * 200, (yaw - fyaw) * 0.5, up.x * upright, x[4] * 0.1, x[6] * 0.1, x[2] * 0.01];
    };
    const r = minimize(start, f, lim);
    Object.assign(this.leg, legAngles(r.x, side));
    return { ...r, text: ['tf', 'ta', 'tr', 'sf', 'sr', 'fd', 'fi'].map((n, i) => `${n} ${r.x[i].toFixed(1)}`).join(', ') + ' | ошибка ' + Math.sqrt(r.cost).toFixed(3) };
  }

  pack(a) { return ARM.map((k) => a[k]); }
  unpack(x, a) { return { ...a, ...Object.fromEntries(ARM.map((k, i) => [k, x[i]])) }; }

  /**
   * Ошибки правой руки: ладонь держит рукоять в точке at, рукоять лежит вдоль ладони по направлению axis
   * (по умолчанию — поперёк тела, null — направление задаёт rest), остальное — в rest: своё правило для локтя.
   * wrist — привычный наклон кисти, prev — прошлый кадр, чтобы движение было плавным.
   */
  hand(a, { at, axis, wrist, prev, rest }) {
    const { fig } = this, world = this.world(a);
    const hold = this.held(world), dir = fig.dir(world, 'hand_r', this.along);
    const elbow = fig.joint(world, 'forearm_r'), wr = fig.joint(world, 'hand_r');
    const e = [(hold.x - at.x) * 1000, (hold.y - at.y) * 1000, (hold.z - at.z) * 1000];
    if (axis) { const [u, w] = across(axis); e.push(dir.dot(u) * 57, dir.dot(w) * 57, dir.dot(axis) < 0 ? dir.dot(axis) * 57 : 0); } else if (axis !== null) e.push(dir.y * 57, dir.z * 57);
    e.push(...[rest?.({ elbow, wrist: wr, world, dir, a, shoulder: fig.joint(world, 'upper_arm_r') }) ?? 0].flat(), (a.hand - wrist) * 0.06, a.deviation * 0.03);
    if (prev) ARM.forEach((k, i) => e.push((a[k] - (this.free && i < 3 ? 0 : prev[k])) * 0.01));
    return { e, elbow, wrist: wr, hold, dir, world };
  }

  /**
   * То же, но кисть стоит на месте целиком (упор в пол): p — сустав кисти, q — её поворот.
   * Запястье здесь гнётся во все стороны: ладонь лежит на полу ровно, а угол подбирается ближе к естественному.
   */
  planted(a, { p, q, prev, rest }) {
    const { fig } = this, world = this.world(a), m = world[this.handJoint], wr = V(0, 0, 0).setFromMatrixPosition(m);
    const off = new THREE.Quaternion().setFromRotationMatrix(m).invert().premultiply(q), s = off.w < 0 ? -2 : 2;
    const elbow = fig.joint(world, 'forearm_r');
    const e = [(wr.x - p.x) * 1000, (wr.y - p.y) * 1000, (wr.z - p.z) * 1000, off.x * s * 10, off.y * s * 10, off.z * s * 10, a.deviation * 0.05];
    e.push(...[rest?.({ elbow, wrist: wr, world, a, shoulder: fig.joint(world, 'upper_arm_r') }) ?? 0].flat());
    if (prev) ARM.forEach((k, i) => e.push((a[k] - (this.free && i < 3 ? 0 : prev[k])) * 0.01));
    return { e, elbow, wrist: wr, world, tilt: deg(2 * Math.asin(Math.min(1, Math.hypot(off.x, off.y, off.z)))) };
  }
  /** Поставить кисть точно в поворот q: сколько не хватило углов запястья, добавляется прямо в нём. */
  plant(a, q) {
    const world = this.world({ ...a, fixed: undefined }), radius = this.fig.rig.joints[this.handJoint].parent;
    return { ...a, fixed: new THREE.Quaternion().setFromRotationMatrix(world[radius]).invert().multiply(q) };
  }

  /**
   * Подобрать углы руки: goal(углы, extra) → условия для hand(); extra — ещё неизвестные [[начало, от, до], …],
   * more(рука) — дополнительные ошибки.
   */
  reach(start, goal, { extra = [], lim = this.lim, iters } = {}) {
    if (this.free) start = this.rebase(start);
    start = { ...start, fixed: undefined };
    const r = minimize([...this.pack(start), ...extra.map((v) => v[0])], (x) => {
      const a = this.unpack(x, start), g = goal(a, x.slice(ARM.length)), h = g.q ? this.planted(a, g) : this.hand(a, g);
      return g.more ? [...h.e, ...g.more(h)] : h.e;
    }, [...lim, ...extra.map((v) => [v[1], v[2]])], iters ? { iters } : undefined);
    let arm = this.unpack(r.x, start);
    if (this.free) arm = this.rebase(arm);
    const g = goal(arm, r.x.slice(ARM.length)), tilt = g.q ? this.planted(arm, g).tilt : 0;
    return { arm: g.q ? this.plant(arm, g.q) : arm, extra: r.x.slice(ARM.length), error: Math.sqrt(r.cost), tilt };
  }

  /**
   * Весь повтор по кадрам: step(t, u) → { arm, at, shift?, tilt? }. at — где рукоять: проверяется, что ладонь с неё не съехала.
   * shift и tilt нужны, когда двигается само тело.
   */
  repeat(rhythm, step, log = console.log, fps = 15) {
    const n = Math.round(rhythm.total * fps), frames = [];
    let worst = 0;
    for (let i = 0; i < n; i++) {
      const t = i / fps, f = step(t, rhythm.u(t));
      const world = this.world(f.arm);
      const miss = f.at ? (f.fixed ? this.fig.joint(world, 'hand_r') : this.held(world)).distanceTo(f.at) * 1000 : 0;
      worst = Math.max(worst, miss);
      frames.push({ t, world, miss, arm: f.arm, q: this.fig.pose(this.angles(f.arm), this.shift).q, shift: this.shift.clone() });
    }
    log(`кадров ${n}, самое большое расхождение ладони с рукоятью ${worst.toFixed(2)} мм`);
    return frames;
  }
  /** Как повернуть снаряд вокруг рукояти, чтобы в этом кадре надпись на нём стояла прямо, радианы. */
  upright({ world }) {
    const up = V(0, 1, 0).applyQuaternion(new THREE.Quaternion(...this.gripTrack(world).slice(3)).invert());
    return round(Math.atan2(up.z, up.y));
  }
  /** Рукоять по кадрам: соседние повороты — без скачка знака. */
  grips(frames) {
    let was = null;
    return frames.map((f) => { const g = this.gripTrack(f.world); if (was && g[3] * was[3] + g[4] * was[4] + g[5] * was[5] + g[6] * was[6] < 0) for (let i = 3; i < 7; i++) g[i] = -g[i]; return (was = g); });
  }

  text(a) { return ARM.slice(this.free ? 3 : 0).map((k) => `${k} ${a[k].toFixed(1)}`).join(', '); }
}

/** Центр тяжести: доли массы отделов тела, середина каждого — по его поверхности. */
const MASS = [[/^(head|neck)/, 0.081], [/^(pelvis|spine|scapula|clavicle)/, 0.497], [/^upper_arm/, 0.056], [/^(forearm|radius)/, 0.032], [/^(hand|index|middle|ring|little|thumb)/, 0.012], [/^thigh/, 0.2], [/^shin/, 0.093], [/^(foot|toes)/, 0.029]];
export function balance(fig, world) {
  const parts = (fig._mass ??= MASS.map(([re, m]) => [fig.select(re), m])), c = V(0, 0, 0);
  for (const [part, m] of parts) {
    const { P } = fig.surface(world, part), n = P.length / 3;
    for (let i = 0; i < P.length; i += 3) { c.x += P[i] * m / n; c.y += P[i + 1] * m / n; c.z += P[i + 2] * m / n; }
  }
  return c;
}

/** Куда отставлен локоть от прямой плечо — кисть (вектор, м). */
export function elbowSide({ shoulder, elbow, wrist }) {
  const l = wrist.clone().sub(shoulder).normalize(), o = elbow.clone().sub(shoulder);
  return o.addScaledVector(l, -o.dot(l));
}
/** Ошибка: локоть должен смотреть в сторону pole (если глядеть вдоль прямой плечо — кисть). */
export function elbowTo(r, pole, k = 300) {
  const l = r.wrist.clone().sub(r.shoulder).normalize(), o = elbowSide(r), d = pole.clone().addScaledVector(l, -pole.dot(l)).normalize();
  return [o.dot(l.cross(d)) * k, Math.min(0, o.dot(d)) * 2 * k];
}

/** Два направления поперёк данного. */
export function across(d) {
  const u = Math.abs(d.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
  u.addScaledVector(d, -u.dot(d)).normalize();
  return [u, d.clone().cross(u)];
}
