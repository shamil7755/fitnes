// У балетного станка: человек стоит боком к нему на левой ноге, левая кисть лежит на перекладине, работает правая нога.
// Куда смотрит рабочая нога — точка на карте [наружу, вперёд], °: расстояние от середины — насколько линия «таз — голеностоп» отклонена от отвеса, сторона — куда.
// Общее для махов (barre1) и для плие, релеве, пассе и фондю (barre2): опорная нога с любым сгибом колена и подъёмом пятки, таз, корпус, руки.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo } from './body.mjs';
import { gripFor } from './grip.mjs';
import { curve, foot, legLength, onBall } from './jumps-air.mjs';
import { minimize } from './solve.mjs';

/** Перекладина: радиус и высота — как у готовых упражнений у станка. */
export const R = 0.021, HIGH = 1.0;
/** Первая позиция: пятки рядом (вплотную не дают икры: у прямых ног они и так прижаты друг к другу), носки наружу. x, z — голеностоп от середины и вдоль, yaw — носок наружу, °. */
export const FIRST = { x: 0.05, z: -0.03, yaw: 48 };
/** Как лежит кисть: сбоку от станка — наискось, лицом к нему — почти поперёк перекладины. */
const BESIDE = { slant: -28, tilt: -7, ahead: 0.014, lift: 0.004 }, FACING = { slant: 4, tilt: -3, ahead: 0.012, lift: 0.002 };
const DOWN = V(0, -1, 0), SINK = 0.002, SHARP = 30, THIGH = 0.4223, SHIN = 0.3995;
/** Ровный ход с мягким началом и концом: разгон и торможение — по доле a пути времени. */
export const glide = (x, a = 0.3) => { const v = Math.min(1, Math.max(0, x)), r = (u) => a * (u ** 3 - u ** 4 / 2); return (v < a ? r(v / a) : v > 1 - a ? 1 - a - r((1 - v) / a) : a / 2 + v - a) / (1 - a); };
export const soft = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export const turnOf = (b, name, w = b.world()) => new THREE.Quaternion().setFromRotationMatrix(w[b.id(name)]);

// ---------- направления ноги ----------
/** Точка карты → направление правой ноги. */
export const ray = ([out, fore]) => { const up = rad(Math.hypot(out, fore)), a = Math.atan2(out, fore); return V(-Math.sin(up) * Math.sin(a), -Math.cos(up), Math.sin(up) * Math.cos(a)); };
/** Направление → точка карты. */
export const onMap = (d) => { const up = deg(Math.acos(Math.min(1, Math.max(-1, -d.y)))), l = Math.hypot(d.x, d.z) || 1; return [(-d.x / l) * up, (d.z / l) * up]; };
/** Точка карты: насколько от отвеса и куда (0 — вперёд, 90 — в сторону, 180 — назад), °. */
export const spot = (up, az) => [up * Math.sin(rad(az)), up * Math.cos(rad(az))];
/** Куда смотрит колено, если нога направлена вдоль d и развёрнута наружу на turn °. */
export const kneeOf = (d, turn) => Z.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(DOWN, d)).applyAxisAngle(d, rad(turn));
/** Насколько нога «таз — голеностоп» вдоль d развёрнута наружу, если колено отклонено от этой линии в сторону k, °. */
const turnAt = (d, k) => { const n = kneeOf(d, 0), o = k.clone().addScaledVector(d, -k.dot(d)).normalize(); return deg(Math.atan2(n.clone().cross(o).dot(d), n.dot(o))); };
/** Согнутая нога: бедро — в точке карты thigh и развёрнуто на turn °, колено согнуто на knee ° → { to, knee, turn } для brush. */
export function bent({ thigh, knee, turn }) {
  const u = ray(thigh), k = kneeOf(u, turn), a = u.clone().multiplyScalar(THIGH).addScaledVector(u, SHIN * Math.cos(rad(knee))).addScaledVector(k, -SHIN * Math.sin(rad(knee))).normalize();
  return { to: onMap(a), knee, turn: turnAt(a, u) };
}

// ---------- кисти ----------
const f = (flexion, spread) => (spread === undefined ? { flexion } : { flexion, spread });
/** Свободная кисть в танце: пальцы почти прямые, средний и безымянный чуть согнуты, большой рядом с ними. */
export const DANCE_HAND = {
  index_01: f(4, -2), index_02: f(9), index_03: f(5), middle_01: f(13, 0), middle_02: f(15), middle_03: f(8), ring_01: f(12, 0), ring_02: f(15), ring_03: f(8),
  little_01: f(6, 2), little_02: f(12), little_03: f(7), thumb_01: { flexion: 8, abduction: 3 }, thumb_02: f(9), thumb_03: f(7),
};
/**
 * Кисть, которая лежит на перекладине, а не сжимает её: перекладина — под основаниями пальцев (на ahead м дальше, чем при хвате), пальцы мягко свисают по дальней стороне,
 * большой палец вытянут вдоль неё рядом с указательным. tilt — у указательного пальца ладонь приподнята над перекладиной, °. Возвращает { grip, offset } для Body.grasp и ось перекладины line.
 */
export function lightHand(fig, r, { slant = 0, ahead = 0.02, lift = 0.002, tilt = 0 } = BESIDE, log) {
  const { grip: tight } = gripFor(fig, r, slant), palm = fig.meta.anchors.palm_r, out = V(...palm.back).negate().normalize(), far = V(...palm.back).cross(V(...palm.along)).normalize();
  const line = V(...palm.along).applyAxisAngle(V(...palm.back).normalize(), rad(slant)).applyAxisAngle(far, rad(tilt)).normalize(), offset = V(...palm.offset).addScaledVector(out, r - 0.014 + lift).addScaledVector(far, ahead), parts = fig._phalanges, id = fig.rig.index.get('hand_r'), hand = structuredClone(tight);
  const gaps = (names) => {
    const { world } = fig.pose(hand), c = offset.clone().applyMatrix4(world[id]), d = line.clone().transformDirection(world[id]), v = V(0, 0, 0);
    return names.map((n) => { const { P } = fig.surface(world, parts[n]); let m = Infinity; for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(c); v.addScaledVector(d, -v.dot(d)); m = Math.min(m, v.length()); } return (m - r) * 1000; });
  };
  ['index', 'middle', 'ring', 'little'].forEach((n, k) => {
    const names = [1, 2, 3].map((i) => `${n}_0${i}`), calm = [4, 26, 14];
    const set = (x) => names.forEach((j, i) => { hand[j] = i ? f(x[i]) : f(x[i], [-3, -4, -6, -8][k]); });
    // сквозь перекладину палец не проходит, а не достать до неё чуть-чуть — не страшно; из нескольких начал берётся лучшее
    const miss = (x) => { set(x); return [...gaps(names).map((g, i) => (g < 0 ? 2 * g : (g - 0.3) * [0.5, 0.6, 0.35][i])), ...x.map((v, i) => (v - calm[i]) * 0.05)]; };
    const best = [[-12, 10, 6], [4, 26, 14], [26, 40, 20]].map((x) => minimize(x, miss, [[-24, 70], [3, 75], [2, 45]], { h: 0.2 }).x).map((x) => ({ x, e: miss(x).reduce((q, v) => q + v * v, 0) })).sort((a, b) => a.e - b.e)[0];
    set(best.x);
  });
  const names = ['thumb_01', 'thumb_02', 'thumb_03'], x0 = [2, 16, 8, 10], set = (x) => { hand.thumb_01 = { flexion: x[0], abduction: x[1], rotation: 6 }; hand.thumb_02 = f(x[2]); hand.thumb_03 = f(x[3]); };
  const s = minimize(x0, (x) => { set(x); const [, b, c] = gaps(names); return [Math.min(0, b - 1), c - 0.5, ...x.map((v, i) => (v - x0[i]) * 0.05)]; }, [[-25, 40], [-5, 50], [-5, 45], [-5, 45]], { h: 0.2 });
  set(s.x);
  log?.(`кисть на перекладине, мм до неё: ${['palm', ...['index', 'middle', 'ring', 'little'].flatMap((n) => [1, 2, 3].map((i) => `${n}_0${i}`)), ...names].map((n) => `${n} ${gaps([n])[0].toFixed(1)}`).join(', ')}`);
  return { grip: hand, offset: offset.toArray(), line };
}

// ---------- человек у станка ----------
export class AtBarre {
  /**
   * hold — где левая кисть лежит на перекладине; both — человек стоит лицом к станку и держится двумя руками, правая — отражение левой относительно x = mid; left и right — места стоп; hips — [x, z] таза в покое: вес ближе к опорной ноге;
   * point — насколько вытянут носок, °; curl — насколько пальцы продолжают эту линию.
   */
  constructor(fig, log, { hold = V(0.5, HIGH, 0.16), both = false, mid = 0, left = FIRST, right = FIRST, hips = [0.04, -0.005], point = 56, curl = 12, straight = 4 } = {}) {
    const b = new Body(fig, { grip: DANCE_HAND }), rest = fig.pose({}).world, toes = fig.joint(rest, 'toes_r');
    const way = both ? FACING : BESIDE, { grip, offset, line } = ((fig._lightHand ??= {})[way.slant] ??= lightHand(fig, R, way, log)), held = both ? SIDES : ['l'];
    b.grasp({ grip, offset, slant: way.slant }, held);
    for (const s of held) b.holds[s].along = s === 'r' ? line.clone() : V(-line.x, line.y, line.z);
    Object.assign(this, { b, fig, log, hold, both, mid, left, right, hips, point, curl, sole: b.patch('рабочая стопа', /^(foot|toes)_r/), home: onBall(b, { ...right, heel: 0 }), ball: toes.clone().sub(fig.joint(rest, 'foot_r')) });
    // кончики пальцев: самое дальнее место стопы
    const dir = this.ball.clone().setY(0).normalize(), part = b.patch('пальцы стопы', /^toes_r/), far = part.ids.reduce((m, i) => (fig.rest.P[i * 3] * dir.x + fig.rest.P[i * 3 + 2] * dir.z > fig.rest.P[m * 3] * dir.x + fig.rest.P[m * 3 + 2] * dir.z ? i : m), part.ids[0]);
    this.tip = V(...fig.rest.P.subarray(far * 3, far * 3 + 3)).sub(toes);
    // таз чуть сдвинут к опорной ноге, поэтому правая сторона поднята на градус-полтора: в позиции обе ноги прямые
    this.level = 0;
    let lo = 0, hi = 5;
    for (let i = 0; i < 12; i++) { this.level = (lo + hi) / 2; this.body(); const { w } = this.stand({ work: () => this.brush({ to: [0, 0], s: 0 }) }); if (w.knee > straight) lo = this.level; else hi = this.level; this.long = i > 10 ? w.l0 : undefined; }
  }
  /** Где кисть лежит на перекладине. */
  at(s = 'l') { const { hold, both, mid } = this; return s === 'l' || !both ? hold.clone() : V(2 * mid - hold.x, hold.y, hold.z); }
  /** Станок для приложения. */
  gear(more = {}) { return { kind: 'barre', ...(this.both ? { x: 0, z: this.hold.z, turn: 0 } : { x: this.hold.x, z: 0.1, turn: 90 }), high: HIGH, low: 0.76, r: R, half: 0.72, ...more }; }

  /** Корпус: { pitch, roll, yaw, pelvis, spine, neck }; число или список у таза, спины и шеи — сгиб. roll поднимает правую сторону таза, спина сама выравнивается. */
  body({ pitch = 0, roll = 0, yaw = 0, pelvis, spine, neck, upright = 1 } = {}) {
    const o = (v) => (typeof v === 'number' || Array.isArray(v) ? { flexion: v } : v ?? {}), r = roll + this.level, s = o(spine), side = [0.3, 0.27, 0.21, 0.13, 0.09].map((k, i) => -k * r * upright + (Array.isArray(s.side_bend) ? s.side_bend[i] : s.side_bend ?? 0));
    Object.assign(this.b, { pitch, roll: r, yaw, pelvis: o(pelvis), spine: { ...s, side_bend: side }, neck: o(neck) });
  }

  /**
   * Встать на левую ногу: knee — сгиб её колена, heel — насколько поднята пятка; work() ставит рабочую ногу.
   * over и share — таз отходит от своего места, чтобы центр тяжести приблизился к over [x, z] на долю share (0 — таз неподвижен, 1 — полное равновесие без станка).
   */
  stand({ knee = 3, heel = 0, hips = this.hips, over = null, share = 0, work = () => null }) {
    const { b, left } = this, L = legLength(b, knee), a = onBall(b, { ...left, heel }).p, off = [0, 0];
    let l, w;
    for (let i = 0; i < 12; i++) {
      for (let k = 0; k < 2; k++) {
        const h = b.hips(); b.shift.x += hips[0] + off[0] - h.x; b.shift.z += hips[1] + off[1] - h.z;
        const j = b.joint('thigh_l'); b.shift.y += a.y + Math.sqrt(Math.max(0, L * L - (j.x + a.x) ** 2 - (j.z - a.z) ** 2)) - j.y;
      }
      l = foot(b, 'l', { ...left, heel });
      w = work();
      if (!share) break;
      const c = b.com(), x = share * (over[0] - c.x + off[0]), z = share * (over[1] - c.z + off[1]), d = Math.hypot(x - off[0], z - off[1]);
      if (d < 1e-5) break;
      off[0] = x; off[1] = z;
    }
    return { l, w, off };
  }

  // ---------- рабочая нога ----------
  /**
   * Рабочая нога: s = 0 — стопа стоит в позиции, 1 — нога в точке карты to; пока носок достаёт до пола, он по нему скользит.
   * knee — сгиб колена, turn — выворотность ноги в конце пути, °; quick — быстрый мах: носок отрывается от пола чуть раньше и дотягивается в воздухе, пока нога не отклонится на quick °.
   */
  brush({ to, s = 1, knee = 3, turn = 52, quick = 0 }) {
    const { b, home, right } = this, h = b.joint('thigh_r'), w = home.p.clone().sub(h), l0 = w.length(), r0 = onMap(w.divideScalar(l0)), k = soft(s);
    const map = to.map((v, i) => lerp(r0[i], v, s)), d = ray(map), leg = b.legTo('r', { p: h.clone().addScaledVector(d, lerp(Math.min(l0, this.long ?? l0), legLength(b, knee), k)), q: home.q, pole: kneeOf(d, lerp(right.yaw, turn, k)) });
    return { ...leg, ...this.touch(quick ? soft((Math.hypot(...map) - 6) / (quick - 6)) : 1), map, l0 };
  }
  /** Форма рабочей стопы: k = 0 — подошва ровно над полом, 1 — носок вытянут; сначала поднимается пятка, а пальцы ещё лежат, потом вытягиваются и они. */
  shape(k) {
    const { b, right } = this, { rig } = b, shin = turnOf(b, 'shin_r'), more = Math.max(1, k), x = Math.min(1, k);
    const full = shin.clone().multiply(rig.compose(b.id('foot_r'), { dorsiflexion: -this.point * more })), tip = this.ball.clone().setY(0).normalize().applyQuaternion(full), steep = deg(Math.asin(-tip.y)); // наклон вытянутой стопы к полу
    const o = onBall(b, { x: 0, z: 0, yaw: lerp(right.yaw, deg(Math.atan2(-tip.x, tip.z)), x * x), heel: steep * x * (1.6 - 0.6 * x) }), q = o.q.clone().slerp(full, x * x);
    const toes = o.tip(0).slerp(full.clone().multiply(rig.compose(b.id('toes_r'), { extension: -this.curl })), Math.max(0, (x - 0.2) / 0.8) ** 1.25);
    b.leg.r.foot = { quat: shin.clone().invert().multiply(q) };
    b.leg.r.toes = { quat: q.clone().invert().multiply(toes) };
  }
  /** Стопа тянется ровно настолько, чтобы носок касался пола, но не больше чем на most: если не достаёт и вытянутая — она в воздухе. */
  touch(most = 1) {
    const { b, sole } = this, low = (k) => { this.shape(k); return b.gap(sole, Y, 0) + SINK; };
    if (most >= 1) { let lo = 0, hi = 1; if (low(1) > 0) lo = 1; else for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (low(m) > 0) lo = m; else hi = m; } return { k: lo, gap: low(lo) - SINK }; }
    let hi = 1.35, lo = 0;
    if (low(hi) > 0) lo = hi; else for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (low(m) > 0) lo = m; else hi = m; }
    const k = Math.max(0, -Math.log(Math.exp(-SHARP * lo) + Math.exp(-SHARP * most)) / SHARP); // меньшее из двух, но без излома
    return { k, gap: low(k) - SINK };
  }
  /**
   * Скольжение носком по полу: у самого конца носок вытягивается быстро, а нога почти стоит. stretch(s) ставит позу и возвращает, насколько вытянут носок (k от brush);
   * получается функция: доля движения → доля пути ноги s, при которой и нога, и носок идут ровно, без щелчка в конце.
   */
  evenly(stretch, n = 72) {
    const T = Array.from({ length: n + 1 }, (_, i) => { const s = 1 - (1 - i / n) ** 2; return [0.5 * s + 0.5 * stretch(s), s]; }), a = T[0][0], z = T[n][0];
    return (p) => { const v = lerp(a, z, Math.min(1, Math.max(0, p))); let i = 1; while (i < n && T[i][0] < v) i++; return lerp(T[i - 1][1], T[i][1], (v - T[i - 1][0]) / (T[i][0] - T[i - 1][0] || 1)); };
  }
  /** Наклон прямой ноги в сторону az, при котором низ вытянутого носка — на высоте high над полом. Вызывать, когда таз уже стоит. */
  reachDown(az, { high = -SINK, knee = 3, turn = 52 } = {}) {
    const { b, sole } = this;
    let lo = 8, hi = 88;
    for (let i = 0; i < 22; i++) {
      const m = (lo + hi) / 2, d = ray(spot(m, az));
      b.legTo('r', { p: b.joint('thigh_r').addScaledVector(d, legLength(b, knee)), q: this.home.q, pole: kneeOf(d, turn) });
      this.shape(1);
      if (b.gap(sole, Y, 0) > high) hi = m; else lo = m;
    }
    return (lo + hi) / 2;
  }
  /** Где сейчас кончики пальцев рабочей стопы. */
  tipNow(w = this.b.world()) { return this.tip.clone().applyMatrix4(w[this.b.id('toes_r')]); }
  /** Кончики пальцев — в точке p, колено смотрит в сторону pole, k — насколько вытянут носок (см. shape). Стопа не уходит под пол. */
  toeTo(p, { pole, k = 1 }) {
    const { b, home, sole } = this, goal = p.clone();
    let a = b.joint('foot_r'), r, off = 0;
    for (let i = 0; i < 30; i++) {
      r = b.legTo('r', { p: a, q: home.q, pole });
      this.shape(k);
      const under = b.gap(sole, Y, 0) + SINK;
      if (under < 0) goal.y -= under;
      const now = this.tipNow(); off = now.distanceTo(goal);
      if (off < 5e-5) break;
      a = a.clone().add(goal).sub(now);
    }
    return { ...r, k, gap: b.gap(sole, Y, 0), off: off * 1000, ...this.read() };
  }
  /** Нынешнее положение рабочей ноги в том же виде, что у brush: { to, knee, turn }. */
  read(w = this.b.world()) {
    const { b } = this, h = b.joint('thigh_r', w), k = b.joint('shin_r', w).sub(h), a = b.joint('foot_r', w).sub(h).normalize(), to = onMap(a);
    return { to, map: to, turn: turnAt(a, k) };
  }
  /** То же через бедро, как у bent: { thigh: [наклон, сторона], °, knee, turn }. */
  readBent(w = this.b.world()) {
    const { b } = this, h = b.joint('thigh_r', w), k = b.joint('shin_r', w), u = k.clone().sub(h).normalize(), s = b.joint('foot_r', w).sub(k).normalize(), [out, fore] = onMap(u);
    return { up: Math.hypot(out, fore), az: deg(Math.atan2(out, fore)), knee: deg(u.angleTo(s)), turn: turnAt(u, u.clone().multiplyScalar(u.dot(s)).sub(s)) };
  }
  /** Место на опорной ноге на высоте y, куда ложится носок рабочей: спереди-изнутри, в gap м от кожи. */
  beside(y, gap = 0.008, az = -44) {
    const { b } = this, n = V(Math.sin(rad(az)), 0, Math.cos(rad(az))), P = b.surface(b.patch('опорная нога', /^(thigh|shin|foot)(_ease\d)?_l$/)), a = b.joint('foot_l'), k = b.joint('shin_l'), c = a.clone().lerp(k, (y - a.y) / (k.y - a.y)), side = Y.clone().cross(n);
    let far = 0;
    for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - y) < 0.012) { const dx = P[i] - c.x, dz = P[i + 2] - c.z; if (Math.abs(dx * side.x + dz * side.z) < 0.02) far = Math.max(far, dx * n.x + dz * n.z); }
    return c.addScaledVector(n, far + gap).setY(y);
  }

  // ---------- руки ----------
  /** Кисть сверху на перекладине, локоть мягкий и смотрит вниз. */
  rest(iters = 40, pole = this.both ? V(0.45, -1, 0) : V(0.2, -1, -0.7)) {
    const { b, hold } = this;
    if (this.both) {
      const first = !this.laid, out = SIDES.map((s) => {
        const m = (v) => (s === 'r' ? V(-v.x, v.y, v.z) : v.clone()), p = this.at(s);
        if (first) b.aimAt(s, p.clone().add(V(0, 0.05, -0.06)), m(V(0.4, -1, 0)), 0);
        return b.reach(s, (h) => [at(h.hold, p), along(h.dir, m(X), 40), elbowTo(h, m(pole), 60)], { wrist: -8, iters: first ? 200 : iters });
      });
      this.laid = true;
      return { ...out[1], error: Math.max(...out.map((o) => o.error)) };
    }
    if (!this.laid) { b.aimAt('l', hold.clone().add(V(-0.06, 0.05, 0)), V(0.4, -1, -0.5), 0); this.laid = true; iters = 200; }
    return b.reach('l', (h) => [at(h.hold, hold), along(h.dir, V(0, 0, -1), 40), elbowTo(h, pole, 60)], { wrist: -8, iters });
  }
  /** Правая рука: u — плечо, m — куда сгибается предплечье, bend — сгиб локтя, twist, hand, deviation — предплечье и кисть, protraction и elevation — лопатка. */
  arm({ u, m, bend = 20, twist = 88, hand = 0, deviation = 0, protraction = 2, elevation = -3 }) {
    const { b } = this;
    Object.assign(b.arm.r, { protraction, elevation, fixed: undefined });
    b.aim('r', { u: u.clone(), m: m.clone(), bend, twist });
    Object.assign(b.arm.r, { hand, deviation });
  }
  say(name, r) {
    const { b, log } = this, p = (n) => b.joint(n).toArray().map(cm).join(' '), c = b.com();
    log(`${name}: таз ${b.hips().toArray().map(cm).join(' ')}, опорное колено ${r.l.knee.toFixed(0)}°${r.l.miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${r.l.miss.toFixed(0)}` : ''}; рабочее ${r.w?.knee?.toFixed(0)}°${r.w?.miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${r.w.miss.toFixed(0)}` : ''}${r.w?.off > 0.5 ? ` НОСОК МИМО ${r.w.off.toFixed(1)}` : ''}, карта ${r.w?.map?.map((v) => v.toFixed(0)).join(' ')}, стопа ${r.w?.k?.toFixed(2)} (${((r.w?.gap ?? 0) * 1000).toFixed(0)} мм над полом), колено ${p('shin_r')}, голеностоп ${p('foot_r')}, носок ${this.tipNow().toArray().map(cm).join(' ')}; центр тяжести ${cm(c.x)} ${cm(c.z)}`);
  }
}
/** Направление руки: up — ° от отвеса вниз, out — куда: 0 — вперёд, 90 — в сторону. */
export const dir = (up, out = 0) => ray(spot(up, out));
/** Руки в балете: вторая позиция — в сторону, первая — перед собой, третья — над головой, вперёд — для арабеска. */
export const SECOND = { u: dir(75, 87), m: V(0.25, 0.26, 1), bend: 21, twist: 86, hand: 0, protraction: 2, elevation: -3 };
/** Между двумя положениями руки: направления поворачиваются по дуге. */
export function between(a, b, k) {
  const turn = (p, q) => { const x = p.clone().normalize(), y = q.clone().normalize(), w = x.angleTo(y); return w < 1e-4 ? x : x.multiplyScalar(Math.sin((1 - k) * w)).addScaledVector(y, Math.sin(k * w)).divideScalar(Math.sin(w)); };
  return Object.fromEntries(Object.keys({ ...a, ...b }).map((n) => [n, typeof (a[n] ?? b[n]) === 'number' ? lerp(a[n] ?? 0, b[n] ?? 0, k) : turn(a[n], b[n])]));
}
export { cm, curve };
