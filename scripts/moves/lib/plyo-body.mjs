// Прыжки с перемещением: на тумбу, через скамью, в длину; шаги, спуск с опоры, повороты на месте, бег с торможением.
// У каждой стопы — список опор (где, когда, как поднята пятка), между ними стопа летит: либо по дуге в мире (шаг), либо по углам бедра и колена (прыжок, бег).
// Корпус держится так, чтобы центр тяжести (или таз) шёл по своей кривой; в полёте это парабола — leap из jumps-air.mjs.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { SIDES, Y, cm, flip, flipQ, spin } from './body.mjs';
import { balance, curve, onBall } from './jumps-air.mjs';
import { clamped } from './walks-drill.mjs';

const SHARE = [0.22, 0.24, 0.22, 0.18, 0.14]; // как наклон делится между позвонками
const E = 1 / 2000;
export const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k ** 3 * (10 - 15 * k + 6 * k * k); };

/** Несколько чисел сразу: у каждого — постоянное значение или узлы для curve. period — по кругу. */
export function tracks(spec, period = 0) {
  const g = Object.entries(spec).map(([k, v]) => [k, Array.isArray(v) ? curve(v, period) : () => v]);
  return (t) => Object.fromEntries(g.map(([k, f]) => [k, f(t)]));
}
/** Свободная кисть: в покое пальцы и так мягко согнуты, к мизинцу — чуть сильнее. */
export const LOOSE = {
  index_01: { flexion: 0, spread: -1 }, index_02: { flexion: 4 }, index_03: { flexion: 3 },
  middle_01: { flexion: 2 }, middle_02: { flexion: 6 }, middle_03: { flexion: 4 },
  ring_01: { flexion: 4, spread: 1 }, ring_02: { flexion: 8 }, ring_03: { flexion: 5 },
  little_01: { flexion: 6, spread: 3 }, little_02: { flexion: 8 }, little_03: { flexion: 5 },
  thumb_01: { flexion: 3, abduction: 2 }, thumb_02: { flexion: 5 }, thumb_03: { flexion: 3 },
};

/**
 * Рука: a — куда смотрит плечо, ° от опущенной руки вперёд-вверх (минус — назад), out — насколько оно отведено в сторону, bend — локоть, inward — куда сгибается
 * предплечье (плюс — к середине), twist — поворот кисти (0 — ладонь к телу), hand — наклон кисти. Углы — от вертикали, а не от корпуса.
 */
export function swingArm(b, s, { a, out = 8, bend = 15, inward = 0.15, twist = 0, hand = 0, protraction, elevation }) {
  const was = { yaw: b.yaw, roll: b.roll, pelvis: b.pelvis, spine: b.spine, keep: b.arm.r };
  b.yaw = 0; b.roll = 0; b.pelvis = { flexion: b.pelvis.flexion ?? 0 }; b.spine = { flexion: b.spine.flexion ?? 0 };
  const A = rad(a), o = rad(out);
  Object.assign(b.arm.r, { protraction: protraction ?? Math.max(-4, Math.min(8, a / 12)), elevation: elevation ?? Math.max(0, (a - 80) / 10) });
  b.aim('r', { u: V(-Math.sin(o), -Math.cos(A) * Math.cos(o), Math.sin(A) * Math.cos(o)), m: V(inward, Math.sin(A), Math.cos(A)), bend, twist });
  Object.assign(b.arm.r, { hand, deviation: 0 });
  b.yaw = was.yaw; b.roll = was.roll; b.pelvis = was.pelvis; b.spine = was.spine;
  if (s === 'l') { b.mirror('r', ['arm']); b.arm.r = was.keep; }
}
/** Корпус: pitch — наклон таза, spine — сгиб всей спины, neck — всей шеи, turn — куда развёрнут человек, twist — плечи относительно таза, roll — наклон вбок. */
export function trunk(b, { pitch = 0, spine = 0, neck = 0, turn = 0, twist = 0, roll = 0, look = 0 }) {
  b.pitch = pitch; b.yaw = turn; b.roll = roll;
  b.spine = { flexion: SHARE.map((k) => k * spine), rotation: twist / 5 };
  b.neck = { flexion: neck / 3, rotation: (look - twist) / 3 };
}

/**
 * plants — { r: [...], l: [...] }: опоры по времени { on, off, x, z, turn, yaw, floor, heel(t), swing }: x — вбок от середины (для своей стороны — наружу), z — вперёд,
 *   at — откуда они считаются [x, z], turn — куда развёрнута стойка, yaw — носок наружу, heel — пятка над полом, °.
 *   pivot(t) — поворот стоящей стопы на подушечке, °;
 *   swing — что после этой опоры: { up, heel, along(k), height(k) } — шаг по дуге (height — высота подошвы в мире, along — доля пути) или
 *   { keys: [[доля, бедро, колено, стопа], …] } — углы к отвесу, стопа носком вниз — минус.
 * com(t) или hips(t) — центр тяжести или таз; posture(t) — корпус и руки; period; half — следующий круг повторяет этот, но развёрнут на 180°.
 */
export function mover(b, { period: T, plants, com, hips, posture, half = false, load, head: heading = () => 0 }) {
  const head = (t) => { const n = Math.floor(t / T + 1e-9); return heading(t - n * T) + (half ? 180 * n : 0); }; // куда развёрнуто тело, непрерывно по кругам
  const J = (n) => b.rig.joints[b.rig.index.get(n)].offset, l1 = J('shin_r').length(), l2 = J('foot_r').length(), full = l1 + l2;
  const list = Object.fromEntries(SIDES.map((s) => [s, (plants[s] ?? plants).map((p) => {
    const turn = p.turn ?? 0, k = s === 'r' ? -1 : 1, at = p.at ?? [0, 0], c = V(k * p.x, 0, p.z ?? 0).applyQuaternion(spin(Y, turn)).add(V(at[0], 0, at[1]));
    return { ...p, c, floor: p.floor ?? 0, head: turn + k * (p.yaw ?? 8), heel: typeof p.heel === 'function' ? p.heel : () => p.heel ?? 0 };
  })]));
  const turned = (p, n) => (half && n % 2 ? { ...p, c: V(-p.c.x, 0, -p.c.z), head: p.head + 180 * n } : p);
  /** Стопа: подушечка и носок — как у onBall, но в любом месте и в любую сторону. */
  const sole = (s, { c, head: h, floor, heel, up = 0 }) => {
    const o = onBall(b, { x: 0, z: 0, yaw: 0, heel }), R = spin(Y, h), side = (q) => R.clone().multiply(s === 'r' ? q : flipQ(q)), droop = Math.min(heel * 0.5, 0.3 * deg(Math.asin(Math.min(1, up / 0.075))));
    return { p: (s === 'r' ? o.p : flip(o.p)).clone().applyQuaternion(R).add(V(c.x, floor + up, c.z)), q: side(o.q), toes: side(o.tip(droop)), head: h, heel, up };
  };
  /** Стопа поворачивается на подушечке: pivot(t) — на сколько ° влево от того, как встала. */
  const pivoted = (s, p, t) => {
    if (!p.pivot) return p;
    const a = p.pivot(t), o = onBall(b, { x: 0, z: 0, yaw: 0, heel: 0 }), v = V(...b.fig._toe).applyQuaternion(o.q); v.y = 0;
    if (s === 'l') v.x = -v.x;
    const was = v.clone().applyQuaternion(spin(Y, p.head)), now = v.clone().applyQuaternion(spin(Y, p.head + a));
    return { ...p, c: p.c.clone().add(was).sub(now), head: p.head + a };
  };
  const where = (s, t) => {
    const L = list[s];
    for (const n of [0, 1, -1]) { const p = L.find((q) => t + n * T >= q.on - 1e-9 && t + n * T <= q.off + 1e-9); if (p) return { p: turned(p, -n), t: t + n * T, n }; }
    for (const n of [0, 1, -1]) {
      const u = t + n * T, i = L.findIndex((q, k) => u > q.off && u < (L[k + 1]?.on ?? L[0].on + T));
      if (i >= 0) { const a = L[i], z = i + 1 === L.length, d = z ? turned(L[0], 1) : L[i + 1]; return { a: turned(a, -n), z: turned(z ? L[0] : d, z ? 1 - n : -n), i, t: u, on: d.on + (z ? T : 0), from: a, to: d, last: z, n }; }
    }
    throw new Error(`нет стопы ${s} на ${t}`);
  };
  /** Углы ноги, стоящей в момент t, в плоскости, куда развёрнуто тело. */
  const angles = (s, t) => {
    solve(t, [s]);
    const w = b.world(), v = b.joint('foot_' + s, w).sub(b.joint('thigh_' + s, w)).applyQuaternion(spin(Y, -head(t))), L = Math.min(Math.hypot(v.y, v.z), full - 1e-5);
    if (s === 'l') v.x = -v.x;
    const heel = info[s].heel;
    return { x: v.x, thigh: deg(Math.atan2(v.z, -v.y) + Math.acos((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))), knee: deg(Math.acos((L * L - l1 * l1 - l2 * l2) / (2 * l1 * l2))), a: -heel, e: heel, head: info[s].head - head(t) };
  };
  const airs = {};
  const air = (s, i, off, on, swing) => {
    const key = s + i;
    if (airs[key]) return airs[key];
    const A = angles(s, off), A1 = angles(s, off - E), B = angles(s, on), B1 = angles(s, on + E), len = on - off, own = {}, near = (x, y) => x + (((y - x + 540) % 360) + 360) % 360 - 180;
    ['thigh', 'knee', 'a'].forEach((k, j) => { own[k] = clamped([[off, A[k]], ...swing.keys.map((p) => [off + p[0] * len, p[j + 1]]), [on, B[k]]], Math.max({ thigh: -160, knee: -200, a: -500 }[k], (A[k] - A1[k]) / E), (B1[k] - B[k]) / E); }); // после отрыва нога почти сразу перестаёт разгибаться
    own.e = clamped([[off, A.e], [off + 0.4 * len, 8], [off + 0.72 * len, 5], [on, B.e]], (A.e - A1.e) / E, (B1.e - B.e) / E);
    own.x = clamped([[off, A.x], [(off + on) / 2, (A.x + B.x) / 2 - (swing.wide ?? 0)], [on, B.x]], (A.x - A1.x) / E, (B1.x - B.x) / E);
    own.head = (t) => lerp(A.head, near(A.head, B.head), ease((t - off) / len));
    return (airs[key] = own);
  };
  const info = {};
  const put = (s, t) => {
    const w = where(s, t);
    let f;
    if (w.p) f = sole(s, { ...pivoted(s, w.p, w.t), heel: w.p.heel(w.t) });
    else if (w.from.swing?.keys) {
      const g = w.own ?? w.air, u = t, own = g ?? air(s, w.i, w.from.off - w.n * T, w.on - w.n * T, w.from.swing), H = b.joint('thigh_' + s), k = s === 'r' ? 1 : -1, th = own.thigh(u), kn = Math.max(3, own.knee(u)), R = spin(Y, head(u));
      const v = V(k * own.x(u), -l1 * Math.cos(rad(th)) - l2 * Math.cos(rad(th - kn)), l1 * Math.sin(rad(th)) + l2 * Math.sin(rad(th - kn))).applyQuaternion(R), h = own.head(u) + head(u), a = own.a(u);
      const o = onBall(b, { x: 0, z: 0, yaw: 0, heel: 0 }), Q = spin(Y, h), side = (q) => Q.clone().multiply(s === 'r' ? q : flipQ(q));
      f = { p: H.add(v), q: side(o.tip(-a)), toes: side(o.tip(-a - own.e(u))), head: h, heel: -a, up: 1 };
    } else {
      const { from, to, on } = w, off = from.off, A = pivoted(s, w.a, off), g = from.swing ?? {}, k = (w.t - off) / (on - off), m = g.along ? g.along(k) : ease(k), h0 = from.heel(off), h1 = to.heel(on - (w.last ? T : 0));
      const heel = curve([[0, h0, ((h0 - from.heel(off - E)) / E) * (on - off)], [0.5, g.heel ?? 22], [1, h1, ((to.heel(on - (w.last ? T : 0) + E) - h1) / E) * (on - off)]])(k);
      const y = g.height ? g.height(k) : lerp(w.a.floor, w.z.floor, m) + (g.up ?? 0.08) * 16 * (k * (1 - k)) ** 2;
      const turnBy = (((w.z.head - A.head + 540) % 360) + 360) % 360 - 180, side = g.wide ? V(s === 'r' ? -1 : 1, 0, 0).applyQuaternion(spin(Y, A.head)).multiplyScalar(g.wide * Math.sin(Math.PI * m)) : V(0, 0, 0);
      f = sole(s, { c: A.c.clone().lerp(w.z.c, m).add(side), head: A.head + turnBy * m, floor: 0, heel, up: y });
      if (y < 0.2) f.up = y;
    }
    const d = f.p.clone().sub(b.joint('thigh_' + s)), R = spin(Y, f.head), v = d.clone().applyQuaternion(R.clone().invert()), n = Math.hypot(v.y, v.z);
    const r = b.legTo(s, { p: f.p, q: f.q, toes: f.toes, pole: V(0, v.z / n, -v.y / n).applyQuaternion(R) });
    return (info[s] = { ...f, ...r });
  };
  /** Поставить тело на момент t. */
  const solve = (t, only = SIDES) => {
    const n = Math.floor(t / T + 1e-9);
    t -= n * T;
    posture(t);
    if (hips) { b.hipsAt(hips(t)); only.forEach((s) => put(s, t)); } else balance(b, com(t), () => SIDES.forEach((s) => put(s, t)), { load: load?.(t) });
    if (half && n % 2) { const h = b.hips(); b.yaw += 180; b.hipsAt(V(-h.x, h.y, -h.z)); for (const s of hips ? only : SIDES) info[s] = { ...info[s], head: info[s].head + 180 }; }
    return info;
  };
  /** Высота центра тяжести, при которой колени стоящих ног (в среднем) согнуты на knee °, в момент t; z — где он вдоль движения. */
  const level = (t, knee, at) => {
    let lo = at.y - 0.6, hi = at.y + 0.5;
    for (let i = 0; i < 22; i++) { const y = (lo + hi) / 2; posture(t); balance(b, V(at.x, y, at.z), () => SIDES.forEach((s) => put(s, t)), { iters: 5 }); if ((info.r.knee + info.l.knee) / 2 > knee) lo = y; else hi = y; }
    return (lo + hi) / 2;
  };
  const text = (t) => { const c = b.com(load?.(t)); return `${t.toFixed(2)} таз ${cm(b.hips().y)} ${cm(b.hips().z)} ц.т. ${cm(c.y)} ${cm(c.z)} | ${SIDES.map((s) => `${s}: колено ${info[s].knee.toFixed(0)}, пятка ${info[s].heel.toFixed(0)}, лодыжка ${cm(info[s].p.y)} ${cm(info[s].p.z)}${info[s].miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${info[s].miss.toFixed(0)} мм` : ''}`).join(' | ')}`; };
  return { solve, level, text, info };
}

/** Насколько участок тела близко к ящику { x, y, z: [от, до] }, м: минус — внутри. */
export function nearBox(P, { x, y, z }) {
  let m = Infinity, at = null;
  for (let i = 0; i < P.length; i += 3) {
    const d = [Math.max(x[0] - P[i], P[i] - x[1]), Math.max(y[0] - P[i + 1], P[i + 1] - y[1]), Math.max(z[0] - P[i + 2], P[i + 2] - z[1])], out = Math.hypot(...d.map((v) => Math.max(0, v))), k = out > 0 ? out : Math.max(...d);
    if (k < m) { m = k; at = [P[i], P[i + 1], P[i + 2]]; }
  }
  return { m, at };
}
/** Насколько тело уходит под пол, мм. */
export const under = (b, floor = 0) => { const P = b.surface(b.patch('soles', /^(foot|toes)_/)); let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]); return (m - floor) * 1000; };

/** Обе руки через стороны: k = 0 — у бёдер, 1 — над головой (как в «звёздочке»). Ладонь внизу смотрит на бедро, наверху — вперёд и внутрь. */
export function sideArms(b, k, drag = 0) {
  const a = rad(lerp(13, 166, k)), turn = b.turn(), mix = (p, q, r) => p.clone().multiplyScalar((1 - k) ** 2).addScaledVector(q, 2 * k * (1 - k)).addScaledVector(r, k * k);
  const u = V(-Math.sin(a), -Math.cos(a), lerp(0.03, 0.12, k)), m = mix(V(0.25, 0, 1), V(0, 0.5, 0.9), V(1, 0, 0.3));
  Object.assign(b.arm.r, { protraction: lerp(0, 3, k), elevation: lerp(-2, 9, k) });
  b.aim('r', { u: u.applyQuaternion(turn), m: m.applyQuaternion(turn), bend: 12 + 8 * k ** 3, twist: lerp(-6, 42, k * k) });
  Object.assign(b.arm.r, { hand: drag, deviation: 0 });
  b.mirror('r', ['arm']);
}

/** Крайние точки тела за весь повтор: обычно bake.mjs смотрит восемь кадров, а в прыжках руки уходят дальше всего как раз между ними. */
export function hullOf(b, frames) {
  const dirs = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z]))).filter((d) => d.some(Boolean)), best = dirs.map(() => ({ d: -Infinity }));
  for (let i = 0; i < frames.length; i += 2) {
    const { P } = b.fig.surface(frames[i].world);
    for (let v = 0; v < P.length; v += 3) dirs.forEach(([x, y, z], k) => { const d = P[v] * x + P[v + 1] * y + P[v + 2] * z; if (d > best[k].d) best[k] = { d, p: [P[v], P[v + 1], P[v + 2]] }; });
  }
  return [...new Set(best.map((e) => e.p.map((v) => Math.round(v * 1000) / 1000).join()))].map((s) => s.split(',').map(Number));
}

/** Наименьшее расстояние между осями руки и ноги той же стороны, м: меньше 0.1 — предплечье задевает бедро или голень. */
export function armToLeg(b, s = 'r') {
  const w = b.world(), J = (n) => b.joint(`${n}_${s}`, w), arm = [J('upper_arm'), J('forearm'), J('hand')], leg = [J('thigh'), J('shin'), J('foot')], p = V(0, 0, 0), q = V(0, 0, 0);
  let m = Infinity;
  for (const i of [0, 1]) for (const j of [0, 1]) for (let u = 0; u <= 20; u++) for (let v = 0; v <= 20; v++) m = Math.min(m, p.copy(arm[i]).lerp(arm[i + 1], u / 20).distanceTo(q.copy(leg[j]).lerp(leg[j + 1], v / 20)));
  return m;
}
