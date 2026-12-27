// Вниз головой: отжимания в стойке у стены и с ногами на ящике, свободная стойка на руках, удержание «щучки».
import { SIDES } from './body.mjs';
import { OnHands, V, bones, clock, curve, ease, film, lerp, overHands, palm, placed, root, round, s5 } from './handstand.mjs';

const OUT = V(-0.75, 0, -0.85); // куда смотрят локти правой руки вниз головой: назад, от пальцев, и немного в стороны
const PRESS = { deltoid_anterior: 1, deltoid_lateral: 0.8, triceps: 0.6, trapezius_upper: 0.35, serratus_anterior: 0.35 };
const show = (b, log, name) => log(`${name}: ${b.say()}`);

/** Отжимания в стойке спиной к стене: ладони стоят, пятки едут по стене, голова идёт к полу чуть впереди ладоней. */
export function wallPress(fig, log) {
  const T = { half: 0.265, wall: 0.335, low: 0.022, z: [0.135, 0.035], bend: 7, foot: -28 };
  const H = palm(fig, log, 6), b = new OnHands(fig, { hand: H, floor: 0 }), spot = placed(H, T.half, 0, 0), how = { straight: OUT, bent: OUT };
  const feet = b.patch('стопы', /^(foot|toes)_r/);
  let lean = 8;
  const neck = (u) => [lerp(-7, -2, u), lerp(-9, -2, u), lerp(-9, -2, u)];
  const put = (at, u) => {
    b.blades(lerp(-2, 3, u), lerp(3, 13, u));
    for (const s of SIDES) b.free(s, { f: 0, k: 1.5, foot: T.foot });
    const touch = (a) => { b.body({ at, pitch: 180 + a, spine: [0, -0.5, -1, -1, 0], neck: neck(u) }); const P = b.surface(feet); let m = -Infinity; for (let i = 2; i < P.length; i += 3) m = Math.max(m, P[i]); return (m - T.wall - 0.002) * 100; };
    lean = root(touch, lean, lean + 0.3, 1e-4); touch(lean);
  };
  const top = overHands(b, spot, 3, T.bend, (at) => { put(at, 1); }), low = V(0, 0.33, T.z[0]);
  low.y = root((y) => { low.y = y; put(low, 0); return (b.head() - T.low) * 100; }, 0.33, 0.34, 1e-4);
  const pose = (u) => { put(low.clone().lerp(top, u), u); b.props(spot, how); };
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { pose(u); show(b, log, `u ${u}, наклон к стене ${lean.toFixed(1)}°`); }
  const c = clock([['touch', 0.3], ['up', 1.7], ['top', 0.5], ['down', 2.5]]);
  return film(b, log, {
    dur: c.total, phases: c.phases, levels: PRESS, extra: { fit: [1.9] }, gear: () => [{ kind: 'wall', z: T.wall, turn: 0, width: 1.4, height: 2.25 }],
    pose: (t) => { const k = c.k(t); pose(k.id === 'touch' ? 0 : k.id === 'top' ? 1 : k.id === 'up' ? s5(k.x) : 1 - s5(k.x)); },
  });
}

/** Отжимания «щучкой», стопы на ящике: таз почти над плечами, корпус вниз головой, подушечки стоп стоят на краю ящика. */
export function boxPress(fig, log) {
  const T = { half: 0.265, box: 0.5, low: 0.022, z: [0.13, 0.015], bend: 7, foot: -0.79, phi: [62, 70], x: 0.075, knee: 5 };
  const H = palm(fig, log, 6), b = new OnHands(fig, { hand: H, floor: 0 }), spot = placed(H, T.half, 0, 0), how = { straight: OUT, bent: OUT };
  const onBox = (phi) => { b.floor = T.box; const f = Object.fromEntries(SIDES.map((s) => [s, b.sole(s, { x: T.x, z: T.foot, yaw: 3 }, phi)])); b.floor = 0; return f; };
  b.tip = 160;
  const put = (at, u) => {
    b.blades(lerp(-2, 4, u), lerp(2, 11, u));
    b.between(at, onBox(lerp(...T.phi, u)), T.knee, { spine: [2, 2, 1, 0, 0], neck: [lerp(-5, 1, u), lerp(-7, 1, u), lerp(-7, 1, u)] });
  };
  const top = overHands(b, spot, 1.5, T.bend, (at) => { put(at, 1); }), low = V(0, 0.33, T.z[0]);
  low.y = root((y) => { low.y = y; put(low, 0); return (b.head() - T.low) * 100; }, 0.33, 0.34, 1e-4);
  const pose = (u) => { put(low.clone().lerp(top, u), u); b.props(spot, how); };
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { pose(u); show(b, log, `u ${u}`); }
  const c = clock([['touch', 0.3], ['up', 1.5], ['top', 0.5], ['down', 2.3]]);
  return film(b, log, {
    dur: c.total, phases: c.phases, levels: PRESS, gear: () => [{ kind: 'stepbox', top: T.box, width: 0.56, depth: 0.44, at: [0, round(T.foot - 0.13)] }],
    pose: (t) => { const k = c.k(t); pose(k.id === 'touch' ? 0 : k.id === 'top' ? 1 : k.id === 'up' ? s5(k.x) : 1 - s5(k.x)); },
  });
}

/** «Щучка» на полу: кисти и стопы стоят на месте, колени выпрямляются, таз уходит вверх. */
export function pikeHold(fig, log) {
  const T = { half: 0.2, floor: 0.012, foot: -0.72, x: 0.085, bend: 4 };
  const H = palm(fig, log, 6), b = new OnHands(fig, { hand: H, floor: T.floor }), spot = placed(H, T.half, 0, T.floor), how = { straight: V(-0.8, 0.2, -0.7), bent: V(-0.8, 0.2, -0.7) };
  const HIGH = { a: -1, knee: 3, phi: 40, spine: [2, 2, 1, 0, -1], neck: [2, 3, 3], blade: [5, 13] }, LOW = { a: 2, knee: 88, phi: 62, spine: [3, 3, 2, 0, -1], neck: [-6, -8, -8], blade: [8, 2] };
  const mix = (u) => Object.fromEntries(Object.keys(HIGH).map((k) => [k, Array.isArray(HIGH[k]) ? HIGH[k].map((v, i) => lerp(LOW[k][i], v, u)) : lerp(LOW[k], HIGH[k], u)]));
  b.tip = 110;
  const put = (c, k = 0) => {
    b.blades(c.blade[0], c.blade[1] + k);
    const feet = Object.fromEntries(SIDES.map((s) => [s, b.sole(s, { x: T.x, z: T.foot, yaw: 4 }, c.phi)]));
    const trunk = (at) => b.between(at, feet, c.knee + k * 0.6, { spine: c.spine, neck: c.neck });
    trunk(overHands(b, spot, c.a, T.bend, trunk));
    b.props(spot, how);
  };
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { put(mix(u)); show(b, log, `u ${u}`); }
  const c = clock([['hold', 3.6], ['down', 1.8], ['touch', 0.5], ['up', 1.7]]);
  return film(b, log, {
    dur: c.total, phases: c.phases, levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, triceps: 0.6, serratus_anterior: 0.35, trapezius_upper: 0.35 },
    gear: () => [{ kind: 'mat', width: 0.72, length: 1.5, thick: T.floor, z: -0.35 }],
    pose: (t) => { const k = c.k(t), breath = k.id === 'hold' ? Math.sin((Math.PI * 2 * k.x * 3.6) / 1.8) * ease(k.x, 0, 0.12) * (1 - ease(k.x, 0.88, 1)) : 0; put(mix(k.id === 'hold' ? 1 : k.id === 'touch' ? 0 : k.id === 'up' ? s5(k.x) : 1 - s5(k.x)), breath); },
  });
}

/**
 * Стойка на руках без опоры. Ладони всё время на полу: удержание, потом ноги расходятся ножницами, левая встаёт на пол, за ней правая; короткая пауза — и мах назад в стойку.
 * Нога в воздухе задаётся сгибом в тазу и длиной; к касанию она приходит ровно туда, где стопа встанет.
 */
export function freeStand(fig, log) {
  const T = { half: 0.205, hold: 3.6, bend: 4, foot: -34, phi: 60, left: { x: 0.085, z: -0.56, yaw: 4 }, right: { x: 0.09, z: -0.72, yaw: 4 } }, t0 = T.hold;
  const D = { split: t0 + 0.95, left: t0 + 1.7, both: t0 + 2.5, go: t0 + 3.0, push: t0 + 3.7, again: t0 + 4.45, end: t0 + 5.2 };
  const H = palm(fig, log, 6), b = new OnHands(fig, { hand: H, floor: 0 }), spot = placed(H, T.half, 0, 0), how = { straight: V(-0.7, 0, -0.7), bent: V(-0.7, 0, -0.7) };
  const way = (list) => curve(list, D.end), full = bones(fig, 'leg', 'r').span(2);
  const K = {
    a: way([[0, 3.6, 0], [t0, 3.6, 0], [D.split, 9], [D.left, 5], [D.both, 0, 0], [D.go, 0, 0], [D.push, 5], [D.again, 9]]),
    pitch: way([[0, 183.6, 0], [t0, 183.6, 0], [D.split, 175], [D.left, 124], [D.both, 111, 0], [D.go, 111, 0], [D.push, 124], [D.again, 175]]),
  };
  const down = (t) => ease(t, t0 + 0.5, D.both) * (1 - ease(t, D.go, D.again));
  const trunk = (t) => {
    const sway = t < t0 ? ease(t, 0, 0.4) * (1 - ease(t, t0 - 0.4, t0)) : 0, w1 = Math.sin(t * 2.6) * sway, w2 = Math.sin(t * 4.1 + 1) * sway, d = down(t);
    b.blades(3, 13 - 5 * d);
    const put = (at) => b.body({ at, pitch: K.pitch(t) + w1 * 0.35, spine: [0.5 + d * 2, 0.5 + d * 2 + w2 * 0.3, d, 0, 0], neck: [lerp(-4, -3, d), lerp(-5, -3, d), lerp(-6, -4, d)] });
    put(overHands(b, spot, K.a(t) + w1 * 0.25, T.bend, put));
    return w2;
  };
  const soles = { l: b.sole('l', T.left, T.phi), r: b.sole('r', T.right, T.phi) };
  // где нога, когда стопа стоит, в осях корпуса
  const stood = (s, t) => { trunk(t); return b.polar(s, soles[s].p); }, L1 = stood('l', D.left), L2 = stood('l', D.push), R1 = stood('r', D.both), R2 = stood('r', D.go), IN = { f: 0, len: full, side: -0.03 };
  const keys = { l: [[0, IN], [t0, IN], [D.split, { f: 72, len: full - 0.004, side: -0.02 }], [D.left, L1], [D.push, L2], [D.again, { f: 58, len: full - 0.01, side: -0.02 }]], r: [[0, IN], [t0, IN], [D.split, { f: -20, len: full, side: -0.02 }], [D.left, { f: 2, len: full - 0.02, side: -0.02 }], [D.both, R1], [D.go, R2], [D.push, { f: 0, len: full - 0.02, side: -0.02 }], [D.again, { f: -20, len: full, side: -0.02 }]] };
  const flat = new Set([0, t0]), path = Object.fromEntries(SIDES.map((s) => [s, Object.fromEntries(['f', 'len', 'side'].map((k) => [k, way(keys[s].map(([t, v]) => (flat.has(t) ? [t, v[k], 0] : [t, v[k]])))]))]));
  const stand = { l: [D.left, D.push], r: [D.both, D.go] }, soft = 0.4;
  const pose = (t) => {
    const w2 = trunk(t);
    for (const s of SIDES) {
      const [on, off] = stand[s], w = ease(t, on - soft, on) * (1 - ease(t, off, off + soft));
      const p = b.fromPolar(s, { f: path[s].f(t) + w2 * 0.3, len: Math.min(full, path[s].len(t)), side: path[s].side(t) });
      b.ankleTo(s, { p: p.lerp(soles[s].p, w), q: soles[s].q, toes: soles[s].toes }, { w, foot: T.foot });
    }
    b.props(spot, how);
  };
  for (const t of [0, 1, D.split, (D.split + D.left) / 2, D.left, D.both, D.go, D.push, D.again, D.end - 0.05]) { pose(t); show(b, log, `t ${t.toFixed(2)}`); }
  return film(b, log, {
    dur: D.end, fps: 30, phases: [{ id: 'hold', dur: t0 }, { id: 'down', dur: D.both - t0 }, { id: 'touch', dur: D.go - D.both }, { id: 'up', dur: D.end - D.go }], pose, extra: { fit: [0, D.left, D.both] },
    levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, triceps: 0.9, trapezius_upper: 0.5, abs: 0.5, forearm: 0.35, gluteus_maximus: 0.35 }, gear: () => [],
  });
}
