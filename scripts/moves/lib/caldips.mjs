// Работа на брусьях: упор на прямых и согнутых руках, ноги на опоре и в воздухе, время повтора.
import * as THREE from 'three';
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, Y, along, at, cm, elbowTo, flip, xyz } from './body.mjs';
import { footTurn } from './asana-pose.mjs';
import { gripFor } from './grip.mjs';
import { span } from './hang.mjs';
import { posture, track } from './muscleup.mjs';

/** Брусья: height — верх жердей, width — между осями, posts — стойки от середины, r — радиус жерди, м. */
export const BARS = { height: 1.24, width: 0.56, length: 1.46, posts: 0.6, r: 0.0215 };
export const rails = (B, more = {}) => ({ kind: 'parallelbars', height: B.height, width: B.width, length: B.length, posts: B.posts, r: B.r, ...more });
/** Направление жерди у правой руки — от большого пальца к мизинцу: жердь вдоль z, поперёк взгляда. */
export const ALONG = V(0, 0, -1), ACROSS = V(-1, 0, 0);
/** Локоть смотрит назад и на flare ° в сторону. */
export const behind = (flare) => V(-Math.sin(rad(flare)), 0, -Math.cos(rad(flare)));

export const clamp = (x) => Math.min(1, Math.max(0, x));
/** Плавная доля отрезка [a, b] при ходе k. */
export const part = (k, a, b) => s5(clamp((k - a) / (b - a)));
/** Ровный ход: скорость набирается за долю a пути времени и так же гаснет, между ними постоянна. */
export const even = (x, a = 0.2) => { const g = (t) => a * (t ** 3 - t ** 4 / 2), k = clamp(x); return (k < a ? g(k / a) : k > 1 - a ? 1 - a - g((1 - k) / a) : k - a / 2) / (1 - a); };

/**
 * Время повтора: list — [[отрезок, секунды], …]; from — на какой секунде списка стоит первый кадр (если показ начинается с середины отрезка).
 * at(t) → { id, x — доля отрезка, i — его номер }.
 */
export function timeline(list, from = 0) {
  const total = round(list.reduce((s, [, d]) => s + d, 0)), lap = (t) => (((t + from) % total) + total) % total, spans = [];
  let a = 0;
  for (const [id, d] of list) { spans.push({ id, a, b: a + d }); a += d; }
  const at = (t) => { const p = lap(t + 1e-9), i = Math.max(0, spans.findIndex((s) => p < s.b)), s = spans[i]; return { id: s.id, i, x: clamp((p - s.a) / (s.b - s.a)) }; };
  const cut = spans.flatMap(({ id, a: x, b: y }) => (x < from && y > from + 1e-9 ? [{ id, from: 0, to: y - from }, { id, from: total + x - from, to: total }] : x >= from ? [{ id, from: x - from, to: y - from }] : [{ id, from: total + x - from, to: total + y - from }]));
  return { total, at, lap, spans, rhythm: { total, u: () => 0, phases: cut.sort((p, q) => p.from - q.from).map((p) => ({ id: p.id, from: round(p.from), to: round(p.to) })) } };
}
/** Весь повтор: pose(t) ставит тело и возвращает { at, tracks }. Первый круг — разгон. */
export function play(b, log, { time, pose, levels, gear, fps = 15, extra = {}, warm = true }) {
  if (warm) for (let i = 0; i < Math.round(time.total * fps); i++) pose(i / fps);
  const { frames, tracks } = b.repeat(time.rhythm, (t) => pose(t), { log, fps });
  return { frames, tempo: time.rhythm, extra: { ...(fps === 15 ? {} : { fps }), ...(Object.keys(tracks).length ? { tracks } : {}), levels, gear: typeof gear === 'function' ? gear() : gear, ...extra } };
}

/** Человек над брусьями: руки опущены на жерди. P — где правая ладонь держит жердь. */
export function onBars(fig, log, { bars = BARS, slant = 12, P = V(-bars.width / 2, bars.height - bars.r, 0) } = {}) {
  const b = new Body(fig, { ...gripFor(fig, bars.r, slant, log), slant });
  b.setArms({ flexion: 0, abduction: 10, rotation: 0, elbow: 8, supination: -90, hand: -30 });
  b.shift.y = P.y + 0.57 - b.joint('upper_arm_r').y;
  return { b, P };
}
/**
 * Упор: кисти стоят на жердях, высоту тела задаёт сгиб локтя bend, °; tilt — пределы наклона кисти к большому пальцу и к мизинцу. Вдоль z тело стоит так, чтобы центр тяжести был в z = over, а с заданным z — чтобы там были плечи.
 */
export function prop(b, P, { bend, over = 0, z, pole = behind(20), wrist = -32, axis = ALONG, lim = [-75, 30], tilt }, { times = 3, iters = 30 } = {}) {
  let r;
  const q = P.clone(), arm = () => {
    r = b.reach('r', (h, [d]) => [at(h.hold, q.setY(P.y + d), 2000), along(h.dir, axis), elbowTo(h, pole, 160), (h.a.elbow - bend) * 3], { extra: [[0, -0.4, 0.4]], wrist, iters, lim: { hand: lim, ...(tilt ? { deviation: tilt } : {}) } });
    b.mirror('r', ['arm']);
    b.shift.y -= r.extra[0];
  };
  for (let i = 0; i < times; i++) { arm(); b.shift.z += z === undefined ? over - b.com().z : z - b.joint('upper_arm_r').z; }
  arm();
  return r;
}
/** Сгиб локтя при доле пути u между сгибами низа и верха: ровно идёт высота, а не угол. */
export const bendAt = (u, low, high) => { const d = lerp(span(low), span(high), u), c = (d * d - 0.2708 ** 2 - 0.2476 ** 2) / (2 * 0.2708 * 0.2476); return (Math.acos(Math.min(1, Math.max(-1, c))) * 180) / Math.PI; };

/**
 * Отжимание: keys — позы [внизу, вверху] для posture() и ещё bend, flare, over (или z). Возвращает place(u, opts): u = 0 — внизу, 1 — на прямых руках;
 * after(b, u) ставит ноги, если они заняты сами, — до того, как считается центр тяжести.
 */
export function dipper(b, P, [low, high], { after } = {}) {
  const mid = track([{ k: 0, ...low }, { k: 1, ...high }]);
  const place = (u, o) => {
    const p = mid(u);
    posture(b, p);
    after?.(b, u);
    const r = prop(b, P, { ...p, bend: bendAt(u, low.bend, high.bend), pole: behind(p.flare), over: p.over ?? 0, z: p.z }, o);
    after?.(b, u);
    return r;
  };
  place(1, { times: 8, iters: 120 });
  return place;
}
export const tell = (b, P) => { const h = b.hand('r'); return `плечи над жердью ${cm(h.shoulder.y - P.y)}, над локтем ${cm(h.shoulder.y - h.elbow.y)}, z ${cm(h.shoulder.z)}; локоть ${h.elbow.toArray().map(cm).join(' ')}; таз ${cm(b.hips().y)} ${cm(b.hips().z)}; стопа ${b.joint('foot_r').toArray().map(cm).join(' ')}; тяжесть z ${cm(b.com().z)}; ${b.text()}`; };

/**
 * Ноги на опоре высотой y и в воздухе. x, z — где стоят голеностопы, yaw — носки наружу, heel — на сколько ° подняты пятки, когда носки уходят последними.
 * В воздухе: swing — бедро вперёд, knee — сгиб колена, °; point — носок вытянут; wide — колено от тазобедренного сустава наружу; rise — на сколько стопа проносится выше прямого пути, м.
 * stand(h) — стопы стоят, пятки подняты на h °; air(k, from) — от последнего касания (k = 0) до согнутых колен (k = 1): from — где в миг отрыва голеностоп был от тазобедренного сустава;
 * reach() — на какой высоте тазобедренный сустав, когда нога на носке уже прямая.
 */
export function footing(b, { x = 0.095, z = -0.05, y = 0, yaw = 6, heel = 44, swing = 2, knee = 86, point = 28, wide = 0.006, rise = 0 }) {
  const long = (n) => b.rig.joints[b.id(n)].offset.length(), T = long('shin_r'), S = long('foot_r'), dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw)));
  const stand = (h = 0) => { const r = b.step('r', { x, z, y, yaw, heel: h }); b.mirror('r', ['leg']); return r; };
  /** Место голеностопа на опоре: тело на это время ставится туда, откуда нога достаёт. */
  const spot = (h) => { const was = b.shift.clone(); b.hipsAt(V(0, y + 0.78, z)); b.step('r', { x, z, y, yaw, heel: h }); const p = b.joint('foot_r'), toes = b.leg.r.toes.quat?.clone(); b.shift.copy(was); return { p, toes }; };
  const { p: last, toes: flat } = spot(heel), hip = () => b.joint('thigh_r'), loose = b.rig.compose(b.id('toes_r'), { extension: -8 }).clone().normalize();
  const air = (k, from = last.clone().sub(hip())) => {
    const a = rad(swing), c = rad(swing - knee), end = V(-wide, 0, 0).addScaledVector(V(0, -Math.cos(a), Math.sin(a)), T).addScaledVector(V(0, -Math.cos(c), Math.sin(c)), S);
    const g = lerp(heel, knee - swing + point, k), d = dir.clone().lerp(V(-0.03, 0, 1), k).normalize(), p = hip().add(from.clone().lerp(end, k)).addScaledVector(Y, rise * Math.sin(Math.PI * k) ** 2);
    const toe = d.clone().multiplyScalar(Math.cos(rad(g))).addScaledVector(Y, -Math.sin(rad(g))), up = d.clone().multiplyScalar(Math.sin(rad(g))).addScaledVector(Y, Math.cos(rad(g)));
    const r = b.legTo('r', { p, q: footTurn(b, 'r', up, toe), pole: V(-0.12 * (1 - k) - 0.03, 0.25 * k, 1) });
    b.leg.r.toes = { quat: (flat ?? loose).clone().slerp(loose, k) };
    b.mirror('r', ['leg']);
    return r;
  };
  /** Высота тазобедренного сустава, на которой нога, стоящая на носке, согнута лишь на 7 °. */
  const reach = () => { const h = hip(), d = Math.sqrt(T * T + S * S + 2 * T * S * Math.cos(rad(7))); return last.y + Math.sqrt(d * d - (h.x - last.x) ** 2 - (h.z - last.z) ** 2); };
  return { stand, air, last, reach, hip };
}
/**
 * Ноги лежат на жерди под коленями: R — её ось (вдоль x), r — радиус. Возвращает over(y, knee): таз на высоте y, колени согнуты на knee °; таз — на длину бедра от колена, а оно — над жердью.
 */
export function kneeRest(b, R, r, { x = 0.1, point = 38, sink = 0.004 } = {}) {
  const long = (n) => b.rig.joints[b.id(n)].offset.length(), T = long('shin_r'), S = long('foot_r'), skin = b.patch('pit', /^(thigh|shin)_r/, (p) => p[1] > 0.2 && p[1] < 0.6);
  let d = 0.1;
  return (y, knee) => {
    let out;
    for (let i = 0; i < 7; i++) {
      const h = b.joint('thigh_r'), rise = Math.atan2(R.y + 0.09 - h.y, R.z + 0.05 - h.z), K0 = b.kneeAt ?? V(0, R.y + 0.09, R.z + 0.05), a = i || b.kneeAt ? Math.atan2(K0.y - h.y, K0.z - h.z) : rise;
      const f = a - rad(knee), down = V(0, Math.sin(f), Math.cos(f)), back = V(0, -Math.sin(a), -Math.cos(a)), n = back.add(down).normalize(), K = R.clone().addScaledVector(n, -d).setX(-x), dx = h.x + x;
      b.kneeAt = K;
      b.hipsAt(V(0, y, K.z - Math.sqrt(T * T - (y - K.y) ** 2 - dx * dx)));
      const g = V(0, Math.cos(f), -Math.sin(f)).multiplyScalar(Math.cos(rad(point))).addScaledVector(down, Math.sin(rad(point))), up = V(0, g.z, -g.y);
      out = b.legTo('r', { p: K.clone().addScaledVector(down, S), q: footTurn(b, 'r', up, g.clone().add(V(-0.05, 0, 0))), pole: V(0, 0.6, 1) });
      b.leg.r.toes = { extension: -6 };
      b.mirror('r', ['leg']);
      // жердь лежит в подколенной ямке: дальше от сустава, чем кожа, на свой радиус
      const Q = b.surface(skin), w = V(0, n.z, -n.y);
      let far = 0;
      for (let j = 0; j < Q.length; j += 3) { const py = Q[j + 1] - K.y, pz = Q[j + 2] - K.z, l = py * w.y + pz * w.z; if (Math.abs(l) < r) far = Math.max(far, py * n.y + pz * n.z + Math.sqrt(r * r - l * l)); }
      d += (far - sink - d) * 0.8;
    }
    return { ...out, d };
  };
}
/** Углы пальцев между двумя кистями: k = 0 — первая, 1 — вторая. */
export const mixed = (a, b, k) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n] ?? {}), ...Object.keys(b[n] ?? {})])].map((d) => [d, lerp(a[n]?.[d] ?? 0, b[n]?.[d] ?? 0, k)]))]));
export { Body, SIDES, THREE, V, Y, along, at, cm, elbowTo, flip, lerp, posture, rad, round, s5, track, xyz };
