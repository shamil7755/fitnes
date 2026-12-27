// Тяги верхнего блока, где рукоять не жёсткая или их две: канат стоя на коленях и скрещённые тросы между двумя башнями.
import { V, deg, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo, flip, toLine } from './body.mjs';
import { sit } from './base.mjs';
import { shortest, wheelOf } from './cable.mjs';
import { arc } from './cablefly.mjs';
import { cycle } from './cycle.mjs';
import { span } from './hang.mjs';
import { onKnees } from './prone.mjs';
import { curve } from './row.mjs';
import { LATS, MAT, R, across, fromTop, held, toWheel } from './cablats1.mjs';

const LONG = 0.26; // прядь каната (gear/cable.ts)
/** Прядь каната от правого кулака: где выходит со стороны большого пальца, карабин, конец троса, направление. */
export function strand(C, { hold, dir }) {
  const from = hold.clone().addScaledVector(dir, -0.05), mid = V(0, from.y, from.z), d = toWheel(wheelOf(C), mid), knot = mid.addScaledVector(d, Math.sqrt(Math.max(0.0009, LONG * LONG - from.x * from.x)));
  return { from, knot, end: knot.clone().addScaledVector(d, 0.09), d: knot.clone().sub(from).normalize() };
}
/** Излом каната у большого пальца, °. */
export const kink = (C, h) => deg(Math.acos(Math.max(-1, Math.min(1, -strand(C, h).d.dot(h.dir)))));

/** Доля пути, при которой и рукоять, и локоть идут ровно: step(v) ставит тело и возвращает место рукояти. Начинать подбор — от v = 1. */
export function evenly(b, step, N = 32) {
  const list = [];
  for (let i = N; i >= 0; i--) { const p = step(i / N).clone(); list.unshift([i / N, p, b.arm.r.elbow]); }
  const table = [[0, 0]];
  for (let i = 1; i <= N; i++) table.push([list[i][0], table[i - 1][1] + Math.hypot(list[i][1].distanceTo(list[i - 1][1]) / 0.3, (list[i][2] - list[i - 1][2]) / 60)]);
  return (w) => { const c = w * table[N][1], i = Math.max(1, table.findIndex(([, x]) => x >= c - 1e-9)), [v0, c0] = table[i - 1], [v1, c1] = table[i]; return lerp(v0, v1, Math.min(1, Math.max(0, (c - c0) / (c1 - c0)))); };
}

/**
 * Канат верхнего блока, человек стоит на обоих коленях лицом к стойке: кулаки идут от вытянутых рук к верху груди и расходятся, локти — в стороны.
 * far — кулаки вверху от середины и сколько не хватает до ролика, near — внизу от плечевого сустава [от середины, вверх, вперёд].
 */
export function ropeDown(fig, log, { slant = -14, lean = -7, C = { kind: 'column', z: 0.98, pulley: 1.98, hold: 'rope', r: R }, far: x0 = 0.05, near: n = [0.18, -0.03, 0.2], pole = [V(-1, -0.7, 0.1), V(-1, -0.9, -0.3)], rhythm = fromTop({ up: 1.4, top: 0.5 }), levels = { ...LATS, deltoid_posterior: 0.6, rhomboids: 0.6, trapezius_middle: 0.6 } } = {}) {
  const b = new Body(fig, held(fig, log, R, slant)), K = onKnees(b, { floor: MAT.thick }), bow = [[1, 0], [1, -1], [1, -3], [0, -3], [0, -1]], wheel = wheelOf(C);
  const stance = (u) => {
    b.spine.flexion = bow.map(([a, z]) => lerp(a, z, u)); b.neck.flexion = lerp(1, 2, u);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(8, -16, u), elevation: lerp(10, -8, u) });
  };
  b.pitch = lean; stance(0); K.set(0);
  const s0 = b.joint('upper_arm_r'), way = toWheel(wheel, V(0, s0.y, s0.z)), far = V(-x0, s0.y, s0.z).addScaledVector(way, 0.55);
  stance(1);
  const s1 = b.joint('upper_arm_r'), near = V(-n[0], s1.y + n[1], s1.z + n[2]);
  // запястье: вверху кулак чуть наклонён к мизинцу, потому что канат идёт почти вдоль руки, внизу — ровный
  const like = [{ supination: -105, deviation: 18, hand: -2 }, { supination: -95, deviation: 8, hand: 0 }];
  const errors = (h, p, u) => [at(h.hold, p, 4000), kink(C, h) * 0.3, elbowTo(h, pole[0].clone().lerp(pole[1], u), 160), ['supination', 'deviation', 'hand'].map((k) => (h.a[k] - lerp(like[0][k], like[1][k], u)) * 0.25)];
  const path = (v) => curve(far, far.clone().lerp(near, 0.5).add(V(0, 0, 0.02)), near, v), lim = { hand: [-32, 32] };
  let e;
  const place = (v, iters = 40) => { stance(v); const p = path(v); e = b.reach('r', (h) => errors(h, p, v), { iters, stiff: 2, lim }); b.mirror('r', ['arm']); return b.hand('r').hold; }; // канат мягкий: он сам идёт за кулаком
  b.aimAt('r', near.clone().add(V(-0.05, -0.05, -0.04)), pole[1], 0);
  for (let i = 0; i < 4; i++) place(1, 150);
  for (let i = 20; i >= 0; i--) place(i / 20, 80);
  // вверху рука почти прямая: кулаки отодвигаются к ролику, пока локоть не разогнётся до 9°
  for (const n of [10, 4]) {
    for (let i = 0; i < n; i++) { const p = place(0, 120); far.addScaledVector(way, span(10) - span(b.arm.r.elbow) - p.distanceTo(far)); }
    for (let i = 0; i <= 20; i++) place(i / 20, 80);
    for (let i = 20; i >= 0; i--) place(i / 20, 80);
  }
  for (let i = 0; i <= 20; i++) place(i / 20, 80);
  const share = evenly(b, (v) => place(v));
  for (let i = 0; i <= 20; i++) place(i / 20);
  const res = cycle(b, log, { rhythm, levels, grips: 'r', pose: (w) => ({ at: { r: place(share(w)) } }), gear: (frames) => [{ ...C, rope: shortest(C, frames.map((f) => strand(C, b.hand('r', f.world)).end)) }, { ...MAT, width: 0.6, length: 0.84, z: -0.2 }] });
  const head = b.patch('skull', /^(head|neck)/);
  for (const v of [1, 0.75, 0.5, 0.25, 0]) {
    for (let i = 0; i < 4; i++) place(share(v));
    const h = b.hand('r'), l = strand(C, h);
    log(`${v}: кулак ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, излом каната ${kink(C, h).toFixed(0)}°, от каната до головы ${cm(toLine(b.surface(head), l.from, l.knot).gap - R)} см, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
  }
  return res;
}

/**
 * Скрещённые тросы: человек сидит на высокой скамье между башнями, правая рука держит рукоять левой башни, левая — правой. Вверху предплечья скрещены, ладони вперёд,
 * внизу рукояти у плеч, ладони друг к другу. apart — на сколько правая кисть ближе к башням, чем левая, вверху (в каждую сторону), м; far и near — рукояти от плечевого сустава [к середине, вверх, вперёд].
 */
export function crossDown(fig, log, { top = 0.5, pulley = { x: 0.52, y: 2.12, z: 0.75 }, apart = 0.07, far: a = [0.25, 0.47, 0.29], near: n = [-0.05, 0.02, 0.145], bow = [-0.12, 0.1, 0.05], rhythm = fromTop({ up: 1.6, top: 0.5, down: 2.2 }), levels = LATS } = {}) {
  const b = new Body(fig, held(fig, log, 0.0165, 10)), side = (s, v) => (s === 'r' ? v : flip(v));
  sit(b, { top, z: 0, lean: -9, spine: [0, -1, -2, -2, -1], neck: [2, 2, 2], feet: { x: 0.19, z: 0.38, yaw: 14 }, seat: [-0.2, 0.12] }, log);
  const girdle = (u) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(8, -14, u), elevation: lerp(10, -8, u) }); };
  girdle(1); const s1 = b.joint('upper_arm_r');
  girdle(0); const s0 = b.joint('upper_arm_r'), W = V(pulley.x, pulley.y, b.joint('upper_arm_r').z + pulley.z), k = { r: 1, l: -1 };
  const ends = Object.fromEntries(SIDES.map((s) => [s, { dir: V(a[0], a[1] + k[s] * apart * 0.4, a[2] + k[s] * apart).normalize(), r: 0.57, near: s1.clone().add(V(n[0], n[1] + k[s] * 0.008, n[2] + k[s] * 0.012)) }]));
  const open = (u) => { const x = Math.min(1, Math.max(0, (u - 0.2) / 0.75)); return x * x * (3 - 2 * x); }; // кисти разворачиваются, когда уже разошлись
  const spot = (u, s, r = ends[s].r) => { const e = ends[s], p0 = s0.clone().addScaledVector(e.dir, r); return curve(p0, p0.clone().lerp(e.near, 0.5).add(V(bow[0], bow[1] + k[s] * apart * 0.2, bow[2] + k[s] * apart * 0.5)), e.near, u); };
  const goal = (u, s, r) => { const p = spot(u, s, r), t = rad(lerp(6, 92, open(u))), c = toWheel(W, p); return { p: side(s, p), axis: side(s, across(V(-Math.cos(t), 0, Math.sin(t)), c, 0.12 * u)), pole: side(s, arc(V(-0.75, -0.3, 0.6), V(-1, -1, 0.05), u)) }; };
  let e = {};
  const lim = { hand: [-34, 34] };
  const place = (u, iters = 40) => { girdle(u); const out = {}; for (const s of SIDES) { const g = goal(u, s); e[s] = b.reach(s, (h) => [at(h.hold, g.p), along(h.dir, g.axis, 45), elbowTo(h, g.pole, 160)], { iters, lim }).error; out[s] = g.p; } return out; };
  // начало — с согнутой руки внизу, потом по шагам вверх
  girdle(1);
  for (const s of SIDES) { const g = goal(1, s); b.aimAt(s, g.p.clone().lerp(b.joint('upper_arm_' + s), 0.2), g.pole, 0); }
  for (let i = 0; i < 3; i++) place(1, 150);
  for (let i = 24; i >= 0; i--) place(i / 24, 80);
  for (let i = 0; i < 4; i++) for (const s of SIDES) { const r = b.reach(s, (h, [r]) => { const g = goal(0, s, r); return [at(h.hold, g.p), along(h.dir, g.axis, 45), elbowTo(h, g.pole, 160), (h.a.elbow - 14) * 3]; }, { extra: [[ends[s].r, 0.45, 0.62]], iters: 150, lim }); ends[s].r = r.extra[0]; }
  for (let i = 0; i <= 24; i++) place(i / 24, 80);
  const share = evenly(b, (v) => place(v).r);
  for (let i = 0; i <= 24; i++) place(i / 24);
  let rope = Infinity;
  const res = cycle(b, log, {
    rhythm, levels, grips: 'rl', pose: (w) => { const p = place(share(w)); for (const s of SIDES) rope = Math.min(rope, p[s].distanceTo(side(s, W))); return { at: p }; },
    gear: () => [{ kind: 'pulleys', pulley: [pulley.x, pulley.y, round(W.z)], r: 0.0165, rope: round(rope), cross: true, picked: 4 }, { kind: 'bench', top, width: 0.3, length: 0.95, thick: 0.075, from: -0.82, alone: true }],
  });
  for (const v of [1, 0.75, 0.5, 0.25, 0]) {
    for (let i = 0; i < 4; i++) place(share(v));
    for (const s of SIDES) { const h = b.hand(s), f = h.wrist.clone().sub(h.elbow).normalize(); log(`${v} ${s}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ось ${h.dir.toArray().map((x) => x.toFixed(2)).join(' ')}, трос к предплечью ${deg(f.angleTo(toWheel(side(s, W), h.hold))).toFixed(0)}°, ошибка ${e[s].toFixed(1)}, ${b.text(s)}`); }
  }
  // предплечья и кисти не касаются друг друга, трос проходит перед лицом
  const part = (s) => b.patch('fore_' + s, new RegExp(`^(forearm|radius|hand|(index|middle|ring|little|thumb)_0\\d)(_ease\\d)?_${s}`)), one = part('r'), two = part('l'), skull = b.patch('skull', /^(head|neck)/);
  let arms = Infinity, when = 0, face = Infinity, hands = Infinity;
  for (const f of res.frames) {
    const P = b.surface(one, f.world), Q = b.surface(two, f.world), H = b.surface(skull, f.world);
    for (const s of SIDES) { const h = b.hand(s, f.world); face = Math.min(face, toLine(H, h.hold.clone().lerp(side(s, W), 0.15), side(s, W)).gap); hands = Math.min(hands, toLine(H, h.wrist, h.elbow).gap); }
    for (let i = 0; i < P.length; i += 9) for (let j = 0; j < Q.length; j += 9) { const d = (P[i] - Q[j]) ** 2 + (P[i + 1] - Q[j + 1]) ** 2 + (P[i + 2] - Q[j + 2]) ** 2; if (d < arms) { arms = d; when = f.t; } }
  }
  log(`между руками не меньше ${cm(Math.sqrt(arms))} см (${when.toFixed(2)} с), до головы: трос ${cm(face)} см, середина предплечья ${cm(hands)} см`);
  return res;
}
