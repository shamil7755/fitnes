// Рывки со штангой: широкий хват, тяга до сгиба бёдер, подрыв и сразу прямые руки над головой.
import { FLOOR, Lifter, V, cm, copy, curve, flow, foot, lerp, planted, step } from './lib/cleans.mjs';
import { blocks, lowering, pulls, split, squatted, turnover } from './cleans.mjs';
import { X } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { rad } from './lib/kit.mjs';
import { barOnBack } from './lib/squat-body.mjs';

const PULL = { gluteus_maximus: 1, quadriceps: 1, hamstring: 0.8, front_deltoids: 0.6, deltoid_lateral: 0.6, trapezius: 0.6, lower_back: 0.55, calves: 0.45, forearm: 0.3 };
const UPPER = 0.2708, FORE = 0.3107; // плечо и предплечье до грифа, м
const E = (v) => [v.x, v.y, v.z], O = 0, BAR = { kind: 'barbell', plates: [20] }, HALF = 0.45, SLANT = 24;
const lifter = (fig, log, feet, half = HALF) => new Lifter(fig, log, { half, slant: SLANT, closed: gripFor(fig, 0.014, SLANT), share: 0.5, feet });
/** Штанга стоит над головой: для высоты таза и равновесия. */
const aloft = (L) => ({ load: () => L.C().add(V(0, 0.51, -0.02)), girdle: [-2, 14] });

const wane = (a) => { const v = a.lean[0]; return (p) => v * (1 - step(0, 0.35, p)); };
/** Куда смотрит плечо, когда гриф выше плеч на up и впереди на fwd (м), а локоть отведён в сторону out: рука сгибается ровно настолько, чтобы ладонь попала на гриф. */
const reachUp = (L, [f, u], up, fwd, out = V(-1, 0, -0.15)) => {
  L.girdle([f, u]);
  const h = V(-L.half - L.b.joint('upper_arm_r').x, up, fwd), d = Math.min(0.578, h.length()), n = h.clone().normalize(), k = (UPPER ** 2 - FORE ** 2 + d * d) / (2 * d), m = out.clone().addScaledVector(n, -out.dot(n)).normalize();
  return E(n.multiplyScalar(k).addScaledVector(m, Math.sqrt(Math.max(0, UPPER ** 2 - k * k))).normalize());
};
/**
 * От бёдер вдоль живота, груди и лица на прямые руки над головой: сначала локти уходят вверх и в стороны, потом предплечья поворачиваются под гриф. a — стык с тягой.
 * back — гриф наверху позади плеч, м; tilt — насколько дальше назад он уходит, когда корпус наклоняется, м на градус; end — уже найденные руки наверху.
 */
export const aloftPath = (L, name, a, { back = 0.012, tilt = 0.0015, end = null } = {}) => {
  const build = (high, more, how) => L.path(name, [
    [0, a.off.y, a.off.z, E(a.E), 0, a.girdle, 0, 0],
    [0.2, -0.4, 0.145, [-0.89, -0.44, -0.06], 0, [2, 18], 0, 0],
    [0.4, -0.24, 0.148, [-0.99, 0.12, -0.07], 0, [-2, 16], 0, 0],
    [0.55, -0.06, 0.155, [-0.84, 0.29, -0.46], -8, [-6, 12], 0, 0],
    [0.66, 0.1, 0.155, [-0.87, -0.03, -0.49], -20, [-6, 10], 0, 0],
    [0.78, 0.26, 0.11, [-0.99, -0.07, -0.1], -25, [-4, 11], 0, 0],
    [0.9, 0.42, 0.04, reachUp(L, [-2, 13], 0.42, 0.04), -22, [-2, 13], 0, 0],
    [1, high, -back, reachUp(L, [-2, 14], high, -back), -18, [-2, 14], 0, 0],
  ], { start: a.arm, guard: 0.72, lean: wane(a), tune: (p, lean) => { const w = step(0.6, 1, p); return [more * (lean / 20) * w, -tilt * Math.max(0, lean) * w]; }, swivel: (p) => lerp(160, 12, step(0.82, 0.98, p)), rolling: true, ...how });
  // прямые руки наверху: высота грифа зависит от того, куда смотрит плечо, поэтому ищется дважды
  const first = end ? null : [0, 1].reduce((h) => L.top(build(h, 0, { loud: false, N: 24 })).y, 0.485), high = end?.high ?? first, more = end?.more ?? L.top(build(high, 0, { loud: false, N: 24 }), 20, 100).y - high;
  if (!end) L.log(`над головой: гриф выше плеч на ${(high * 100).toFixed(1)} см, при наклоне 20° — ещё ${(more * 100).toFixed(1)}`);
  return Object.assign(build(high, more, end ? { end: end.arm, meet: 0.8 } : {}), { high, more });
};

/** Высота грифа, когда тело стоит как в миг t, а гриф прошёл долю p пути. Плечи чуть двигаются вслед за руками, поэтому руки тоже ставятся. */
const placed = (L, path, body) => (t, p) => {
  L.b.arm.r = copy(path.armAt(p)); L.b.mirror('r', ['arm']);
  L.put({ ...body(t), girdle: path.girdle(p), rail: path.rail }, () => L.spot(path, p));
  return L.spot(path, p).y;
};
/** Штангу спокойно опускают вдоль тела: разгон, ровный ход, остановка. bar — из placed(), [с, м] — откуда, [с, м, м/с] — куда; возвращает p(t) от 1 (наверху) до 0 (у бёдер). */
const descent = (bar, [from, y1], [to, y0, v0]) => {
  const T = to - from, D = y0 - y1, fast = (1 - (0.15 * v0 * T) / D) / 0.7, y = curve([[from, y1, O], [from + 0.3 * T, y1 + 0.15 * fast * D, (fast * D) / T], [from + 0.7 * T, y1 + 0.55 * fast * D, (fast * D) / T], [to, y0, v0]]), n = 60, list = [];
  let p = 1;
  for (let i = 0; i <= n; i++) {
    const t = lerp(from, to, i / n);
    let a = Math.max(0, p - 0.12), c = p;
    if (i === 0 || i === n) p = i ? 0 : 1;
    else { for (let k = 0; k < 14; k++) { const m = (a + c) / 2; if (bar(t, m) > y(t)) c = m; else a = m; } p = (a + c) / 2; }
    list.push(p);
  }
  return (t) => { const x = Math.min(1, Math.max(0, (t - from) / T)) * n, i = Math.min(n - 1, Math.floor(x)), at = (k) => list[Math.min(n, Math.max(0, k))], [q0, q1, q2, q3] = [at(i - 1), at(i), at(i + 1), at(i + 2)], u = x - i; return Math.min(1, Math.max(0, q1 + 0.5 * u * (q2 - q0 + u * (2 * q0 - 5 * q1 + 4 * q2 - q3 + u * (3 * (q1 - q2) + q3 - q0))))); };
};

/**
 * Рывок целиком: времена и позы — как у clean() во взятиях. lock — руки прямые над головой, high — узлы высоты грифа между вытягиванием и lock [с после ext, м, м/с].
 */
export function snatch(fig, log, { feet = foot(0.15), hop = foot(0.2, 0, 26), up, down = null, from = null, pull, speed = 2, back = [], T, sink = [118, 25], drop, high = [], heads = [-2, -14], land = squatted, first, gear = () => [BAR], levels = PULL, pm = 0.92, tail = 1.9, marks = [], phases, fit, lift = {} }) {
  const L = lifter(fig, log, feet), H = L.hang('тяга', up, { from }), D = down && L.hang('опускание', down, { to: H });
  const yUp = curve([[T.lift, H.y0, O], ...pull, [T.ext, H.y1, speed]]), yDown = D && curve([[T.thighs, D.y0, -0.3], ...back, [T.floor, D.y1, O]]);
  const a = L.edge(H, yUp, T.ext, -1), z = D ? L.edge(D, yDown, T.thighs, 1) : L.still(H), low = L.height(...sink, hop, aloft(L)), top = L.height(8, 0, hop, aloft(L));
  log(`таз внизу ${(low * 100).toFixed(1)}, стоя ${(top * 100).toFixed(1)}`);
  const fly = aloftPath(L, 'подсед', a, lift), way = aloftPath(L, 'сверху на бёдра', z, { ...lift, end: { arm: fly.arms.at(-1), high: fly.high, more: fly.more } }), { rows, moves: steps } = land({ T, a, low, top, sink, drop, hop, feet });
  rows.lean = rows.lean.filter(([t]) => t <= T.go);
  if (D) for (const k of ['y', 'lean']) rows[k].push([T.thighs - 0.25, z[k][0] - z[k][1] * 0.125, O]); // сначала гриф опускается к бёдрам, и только потом тело наклоняется
  rows.neck = [[T.ext + 0.2, -7], [T.sit, heads[1], O], [T.stand, heads[0], O], [T.go, heads[0], O], [T.go + (T.thighs - T.go) * 0.4, -8, O]];
  const body = flow({ from: [T.ext, a], to: [T.thighs, z], feet: L.feet, rows, moves: steps, mid: L.mid({ r: planted('r', L.feet.r), l: planted('l', L.feet.l) }) });
  const bar = placed(L, fly, body), rate = (bar(T.lock + 0.004, 1) - bar(T.lock - 0.004, 1)) / 0.008;
  const f = L.flight(fly, { from: T.ext, pm, tail, high: curve([[T.ext, H.y1, a.speed], ...high.map(([t, ...v]) => [T.ext + t, ...v]), [T.lock, bar(T.lock, 1), rate]]), body: bar });
  log(`гриф над головой на ${cm(bar(T.lock, 1))} см, руки прямые с ${f.to.toFixed(2)} с (хотели ${T.lock}), низ подседа ${T.sit}`);
  const p = descent(placed(L, way, body), [T.go, bar(T.go, 1)], [T.thighs, z.bar.y, z.speed]);
  return L.perform({
    total: T.end, body, first, levels, fit, gear: gear(H),
    segs: [{ to: T.ext, hang: H, y: yUp }, { to: T.go, path: fly, p: f.p }, { to: T.thighs, path: way, p }, D ? { to: T.end, hang: D, y: yDown } : { to: T.end, hang: H, y: () => H.y0 }],
    phases: phases ?? [['touch', T.lift], ['up', T.stand], ['top', T.go], ['down', T.floor], ['touch', T.end]],
    marks: [0, T.lift + 0.3, T.ext - 0.18, T.ext - 0.05, T.ext, ...[0.08, 0.16, 0.24, 0.32, 0.4, 0.48, 0.56].map((k) => T.ext + k), T.lock, T.sit, (T.sit + T.stand) / 2, T.stand, ...[0.2, 0.4, 0.6, 0.8].map((k) => lerp(T.go, T.thighs, k)), T.thighs, T.floor, ...marks],
  });
}

// ---------- рывковый баланс ----------
const LEAN = 5, ON_BACK = [-12, 4]; // наклон корпуса и лопатки, когда штанга лежит на спине
/** Гриф лежит на верхе спины, потом идёт вверх позади головы на прямые руки. */
export const offBack = (L, { back = 0.012, tilt = 0.0015 } = {}) => {
  const { b } = L, feet = { r: planted('r', L.feet.r), l: planted('l', L.feet.l) }, load = () => L.C().add(V(0, 0.045, -0.1));
  L.hold(0);
  let bar;
  for (let i = 0; i < 3; i++) { L.put({ lean: LEAN, neck: 5, knee: 8, girdle: ON_BACK, feet }, load); bar = barOnBack(b, { half: L.half, up: 0.05, pole: V(-1.2, -1, -0.4), protraction: ON_BACK[0], elevation: ON_BACK[1], skin: 0.001 }, i > 1 ? L.log : null)(); }
  const own = (v) => v.applyAxisAngle(X, -rad(LEAN)), h = b.hand('r'), off = own(bar.clone().sub(L.C())), arm = copy(b.arm.r), e = E(own(h.elbow.clone().sub(h.shoulder)).normalize()), wrist = arm.hand;
  const build = (high, more, how) => L.path('со спины вверх', [
    [0, off.y, off.z, e, wrist, ON_BACK, 0, 1],
    ...[[0.2, off.y + 0.08, off.z - 0.022, [-0.95, -0.7, -0.25], [-11, 5], 0.7], [0.42, 0.23, off.z - 0.018, [-1, -0.5, -0.2], [-9, 7], 0.2], [0.62, 0.33, -0.075, [-1, -0.25, -0.15], [-6, 10], 0], [0.82, 0.425, -0.04, [-1, 0, -0.15], [-4, 12], 0]].map(([p, u, f, out, g, turn]) => [p, u, f, reachUp(L, g, u, f, V(...out)), -14, g, 0, turn]),
    [1, high, -back, reachUp(L, [-2, 14], high, -back), -18, [-2, 14], 0, 0],
  ], { start: arm, lean: (p) => LEAN * (1 - step(0, 0.3, p)), tune: (p, lean) => { const w = step(0.5, 1, p); return [more * (lean / 20) * w, -tilt * Math.max(0, lean) * w]; }, swivel: (p) => lerp(160, 12, step(0.82, 0.98, p)), ...how });
  const high = [0, 1].reduce((h) => L.top(build(h, 0, { loud: false, N: 24 })).y, 0.48), more = L.top(build(high, 0, { loud: false, N: 24 }), 20, 100).y - high;
  L.log(`на спине гриф от плеч ${cm(off.y)} ${cm(off.z)}; над головой выше плеч на ${cm(high)} см, при наклоне 20° — ещё ${cm(more)}`);
  return Object.assign(build(high, more, {}), { high, more });
};
/**
 * Рывковый баланс. T: s — начало подседа, d — низ, x — ноги выпрямлены, off — гриф сошёл со спины, plant — стопы на полу, lock — руки прямые, sit — полный присед, up — начал вставать, stand, down — штанга пошла вниз, rack — легла на спину, end.
 * dip — сгиб колен в подседе, heel — пятки в конце толчка, wide — стойка в приседе (без неё стопы стоят на месте), mid — узлы таза на пути вниз, high — узлы грифа [с после off, м, м/с].
 */
export function balance(fig, log, { feet, wide = null, T, dip, rise, heel, sink = [136, 27], mid, high = [], first, levels = BALANCE, pm = 0.92, tail = 1.9, marks = [], fit }) {
  const L = lifter(fig, log, feet), up = offBack(L), on = { load: () => L.spot(up, 0), girdle: ON_BACK }, hop = wide ?? feet;
  const top = L.height(9, LEAN, feet, on), low = L.height(dip, LEAN - 1, feet, on), deep = L.height(...sink, hop, aloft(L)), tall = L.height(11, 0, feet, aloft(L)), stood = L.height(11, 0, hop, aloft(L)), [, lean] = sink, O5 = [LEAN, O];
  log(`таз: штанга на спине ${cm(top)}, в подседе ${cm(low)}, в приседе ${cm(deep)}, штанга наверху ${cm(tall)}`);
  const rows = {
    y: [[0, top, O], [T.s, top, O], [T.d, low, O], [T.x, top + rise, O], ...mid, [T.sit, deep, O], [T.up, deep, O], [T.stand, stood, O], ...(wide ? [[T.stand + 0.5, tall, O]] : []), [T.down, tall, O], [T.rack - 0.1, top, O], [T.rack + 0.14, top - 0.03, O], [T.rack + 0.48, top, O], [T.end, top, O]],
    lean: [[0, ...O5], [T.s, ...O5], [T.d, LEAN - 1, O], [T.x, 1, O], [T.sit, lean, O], [T.up, lean, O], [(T.up + T.stand) / 2, lean * 0.72], [T.stand, 0, O], [T.down, 0, O], [T.rack, ...O5], [T.end, ...O5]],
    over: [[0, 0.004, O], [T.d, 0.006, O], [T.x, 0.004 + heel * 0.0009, O], [T.plant, 0.006], [T.sit, 0.004, O], [T.end, 0.004, O]],
    heel: [[0, 0, O], [T.d + (T.x - T.d) * 0.25, 0, O], [T.x, heel, O], [T.plant, 0, O], [T.end, 0, O]],
    neck: [[0, 3, O], [T.d, 2, O], [T.x, 8], [T.x + 0.12, 9, O], [T.sit, -0.55 * lean, O], [T.up, -0.55 * lean, O], [T.stand, -2, O], [T.down, -2, O], [T.down + 0.4, 6], [T.rack - 0.2, 9, O], [T.rack + 0.2, 3, O], [T.end, 3, O]],
  };
  const moves = wide ? [{ s: 'rl', at: wide, from: T.x + 0.02, to: T.plant, up: 0.03 }, { s: 'r', at: feet, from: T.stand + 0.04, to: T.stand + 0.26, up: 0.02 }, { s: 'l', at: feet, from: T.stand + 0.26, to: T.stand + 0.48, up: 0.02 }] : [];
  const body = flow({ rows, feet: L.feet, moves, mid: L.mid({ r: planted('r', L.feet.r), l: planted('l', L.feet.l) }) });
  const place = placed(L, up, body), bar = (t, p = 0) => place(t, p), rate = (t, p) => (bar(t + 0.004, p) - bar(t - 0.004, p)) / 0.008;
  const f = L.flight(up, { from: T.off, pm, tail, high: curve([[T.off, bar(T.off), rate(T.off, 0)], ...high.map(([t, ...v]) => [T.off + t, ...v]), [T.lock, bar(T.lock, 1), rate(T.lock, 1)]]), body: bar }), back = curve([[T.down, 1, O], [T.rack, 0, O]]);
  log(`гриф сходит со спины на ${T.off} с со скоростью ${rate(T.off, 0).toFixed(2)} м/с с высоты ${cm(bar(T.off))}, над головой ${cm(bar(T.lock, 1))}, руки прямые с ${f.to.toFixed(2)} с (хотели ${T.lock})`);
  return L.perform({
    total: T.end, body, first, levels, fit, gear: [BAR], segs: [{ to: T.off, path: up, p: () => 0 }, { to: T.down, path: up, p: f.p }, { to: T.end, path: up, p: (t) => (t >= T.rack ? 0 : back(t)) }],
    phases: [['touch', T.s], ['up', T.stand], ['top', T.down], ['down', T.rack], ['touch', T.end]],
    marks: [0, T.d, T.off, T.x, ...[0.08, 0.16, 0.24, 0.32, 0.4].map((k) => T.x + k), T.lock, T.sit, (T.up + T.stand) / 2, T.stand, ...[0.25, 0.5, 0.75].map((k) => lerp(T.down, T.rack, k)), T.rack, ...marks],
  });
}
const BALANCE = { quadriceps: 1, gluteus_maximus: 0.9, front_deltoids: 0.6, deltoid_lateral: 0.6, triceps: 0.55, trapezius: 0.5, hamstring: 0.35, lower_back: 0.3, calves: 0.25 };

// ---------- машина Смита ----------
/**
 * Взятие на грудь в машине Смита: гриф ходит отвесно в rail, поэтому к нему подстраивается тело. Стопы стоят на месте.
 * T — как у clean(): lift, ext, lock (гриф лёг на плечи), sit, stand, go, thighs, floor (гриф снова у коленей), end; from — гриф в начале, high — узлы его высоты между ext и lock.
 */
export function railClean(fig, log, { feet = foot(0.16, 0, 16), rail, from, up, down, pull, speed, back = [], sink, drop, high = [], T, first, pm = 0.8, tail = 1.5, levels = PULL, marks = [] }) {
  const L = new Lifter(fig, log, { half: 0.31, share: 0.6, feet }), H = L.hang('тяга', up, { from, rail }), D = L.hang('опускание', down, { to: H, rail });
  const yUp = curve([[T.lift, H.y0, O], ...pull, [T.ext, H.y1, speed]]), yDown = curve([[T.thighs, D.y0, -0.3], ...back, [T.floor, D.y1, O]]), a = L.edge(H, yUp, T.ext, -1), z = L.edge(D, yDown, T.thighs, 1), r = L.rack(), low = L.height(...sink), top = L.height(8, 0);
  const fly = Object.assign(turnover(L, a, r), { rail }), way = Object.assign(lowering(L, z, r), { rail }), [, lean] = sink;
  const rows = {
    y: [[T.ext + 0.03, a.y[0] + 0.003, O], ...drop.map(([t, ...v]) => [T.ext + t, ...v]), [T.sit, low, O], [T.stand, top, O], [T.go, top, O], [T.go + 0.35, L.height(15, 0), O]], lean: [[T.ext + 0.07, a.lean[0] - 1.5, O], [T.sit, lean, O], [T.stand, 0, O], [T.go, 0, O], [T.thighs - 0.3, 3]],
    over: [[T.sit, 0, O]], heel: [[T.ext + 0.05, a.heel[0] + 1, O], [T.ext + 0.24, 0, O], [T.stand, 0, O], [T.go, 0, O]], neck: [[T.sit, -4, O], [T.stand, -1, O], [T.go, -1, O]],
  };
  const body = flow({ from: [T.ext, a], to: [T.thighs, z], feet: L.feet, rows, mid: L.mid({ r: planted('r', L.feet.r), l: planted('l', L.feet.l) }) });
  const rise = placed(L, fly, body), rate = (rise(T.lock + 0.004, 1) - rise(T.lock - 0.004, 1)) / 0.008;
  const f = L.flight(fly, { from: T.ext, pm, tail, high: curve([[T.ext, H.y1, a.speed], ...high.map(([t, ...v]) => [T.ext + t, ...v]), [T.lock, rise(T.lock, 1), rate]]), body: rise }), bar = placed(L, way, body), p = descent(bar, [T.go, bar(T.go, 1)], [T.thighs, z.bar.y, z.speed]);
  log(`гриф на плечах с ${f.to.toFixed(2)} с, низ подседа ${T.sit}; таз внизу ${cm(low)}, стоя ${cm(top)}`);
  return L.perform({
    total: T.end, body, first, levels, gear: [{ kind: 'smith', z: rail, half: 0.6, height: 2.1, plates: [15], stop: +(from - 0.095).toFixed(3) }],
    segs: [{ to: T.ext, hang: H, y: yUp }, { to: T.go, path: fly, p: f.p }, { to: T.thighs, path: way, p }, { to: T.end, hang: D, y: yDown }],
    phases: [['touch', T.lift], ['up', T.stand], ['top', T.go], ['down', T.floor], ['touch', T.end]],
    marks: [0, T.lift + 0.3, T.ext - 0.1, T.ext, ...[0.08, 0.16, 0.24, 0.32, 0.4].map((k) => T.ext + k), T.sit, (T.sit + T.stand) / 2, T.stand, T.go + 0.3, (T.go + T.thighs) / 2, T.thighs, T.floor, ...marks],
  });
}

// ---------- тяга рывковым хватом ----------
// Как во взятиях, только гриф стоит ближе к плечам: таз ниже, корпус наклонён сильнее, а в конце гриф приходит в сгиб бёдер
const KNEE = [{ s: 0.14, knee: 97, lean: 58, neck: -15, over: -0.01 }, { s: 0.3, knee: 76, lean: 58, neck: -15, over: -0.02 }, { s: 0.45, knee: 54, lean: 56, neck: -14, over: -0.006 }];
const TOP = [
  { s: 0.68, knee: 43, lean: 34, neck: -9, over: 0.012 }, { s: 0.83, knee: 34, lean: 11, neck: -4, over: 0.02, heel: 3, shrug: -4 },
  { s: 0.93, knee: 15, lean: -3, neck: -2, over: 0.05, heel: 16, shrug: 3 }, { s: 1, knee: 6, lean: -7, neck: -1, over: 0.055, heel: 31, shrug: 14 },
];
export const FROM_FLOOR = [{ s: 0, knee: 112, lean: 58, neck: -15, shrug: -6, fwd: 8, over: 0.006, line: 0.05 }, ...KNEE, ...TOP];
export const TO_FLOOR = [{ s: 0, knee: 30, lean: 14, neck: -4, over: 0.005, line: 0.05 }, { s: 0.5, knee: 46, lean: 53, neck: -13, over: -0.006 }, { s: 0.7, knee: 70, lean: 58, neck: -15, over: -0.018 }, { s: 0.86, knee: 93, lean: 58, neck: -15, over: -0.01 }];
/** С плинтов: гриф у колен, спина под тем же углом, что в тяге с пола. */
const FROM_BLOCKS = [{ s: 0, knee: 64, lean: 52, neck: -13, shrug: -6, fwd: 8, over: 0.006, line: 0.05 }, { s: 0.26, knee: 48, lean: 50, neck: -12, over: 0.008 }, { s: 0.51, knee: 43, lean: 32, neck: -9, over: 0.012 }, { s: 0.75, knee: 34, lean: 11, neck: -4, over: 0.02, heel: 3, shrug: -4 }, { s: 0.9, knee: 15, lean: -3, neck: -2, over: 0.05, heel: 16, shrug: 3 }, TOP[3]];
const TO_BLOCKS = [{ s: 0, knee: 30, lean: 14, neck: -4, over: 0.005, line: 0.05 }, { s: 0.6, knee: 46, lean: 45, neck: -11 }];
/** Из виса у середины бёдер. */
const FROM_THIGHS = [{ s: 0, knee: 37, lean: 30, neck: -8, shrug: -5, fwd: 8, over: 0.008, line: 0.05 }, { s: 0.52, knee: 34, lean: 11, neck: -4, over: 0.02, heel: 3, shrug: -4 }, { s: 0.8, knee: 15, lean: -3, neck: -2, over: 0.05, heel: 16, shrug: 3 }, TOP[3]];
/** Гриф уже у бёдер, и тело спокойно наклоняется в исходный вис. */
const TO_THIGHS = [{ s: 0, knee: 22, lean: 8, neck: -3, over: 0.005, line: 0.05 }, { s: 0.5, knee: 29, lean: 18, neck: -6 }];

/** Подседа нет: пятки опускаются, ноги остаются прямыми, а гриф доводят вверх руки. */
const tall = ({ T, a, top }) => ({
  rows: { y: [[T.ext + 0.03, a.y[0] + 0.004, O], [T.ext + 0.42, top, O], [T.go, top, O]], lean: [[T.ext + 0.05, -7.5, O], [T.ext + 0.45, 0, O], [T.go, 0, O]], over: [[T.ext + 0.05, 0.056, O], [T.ext + 0.45, 0.004, O], [T.go, 0.004, O]], heel: [[T.ext + 0.05, 34, O], [T.ext + 0.42, 0, O], [T.go, 0, O]] },
  moves: [],
});

const DEEP = { sink: [137, 28], heads: [-2, -15], drop: [[0.24, 0.79, -1.5], [0.5, 0.42, -1.1]] };
const HALF_SQUAT = { hop: foot(0.19, 0, 22), heads: [-2, -8], drop: [[0.27, 0.835, -0.75]] };

export const moves = {
  // Рывок с пола в полный присед
  'n722': (fig, log) => snatch(fig, log, {
    ...DEEP, up: FROM_FLOOR, down: TO_FLOOR, from: FLOOR, first: 2.19, pull: [[0.95, 0.48, 0.8], [1.173, 0.72, 1.35]], back: [[5.55, 0.5, -0.7]],
    T: { lift: 0.3, ext: 1.325, lock: 1.93, sit: 2.19, stand: 3.45, go: 3.75, thighs: 5, floor: 5.95, end: 6.1 },
  }),
  // С подставок в полный присед, штанга возвращается на подставки
  'n727': (fig, log) => snatch(fig, log, {
    ...DEEP, up: FROM_BLOCKS, down: TO_BLOCKS, from: 0.5, first: 1.885, gear: (H) => [BAR, blocks(0.5, H.rows[0].z)], pull: [[0.85, 0.7, 1.25]],
    T: { lift: 0.4, ext: 1.02, lock: 1.625, sit: 1.885, stand: 3.15, go: 3.45, thighs: 4.7, floor: 5.25, end: 5.5 },
  }),
  // С подставок, гриф принимается выше полного приседа
  'n557': (fig, log) => snatch(fig, log, {
    ...HALF_SQUAT, sink: [62, 9], up: FROM_BLOCKS, down: TO_BLOCKS, from: 0.5, first: 1.74, speed: 2.15, gear: (H) => [BAR, blocks(0.5, H.rows[0].z)], pull: [[0.85, 0.7, 1.25]],
    T: { lift: 0.4, ext: 1.01, lock: 1.75, sit: 1.7, stand: 2.55, go: 2.85, thighs: 4.1, floor: 4.65, end: 4.8 },
  }),
  // С пола, гриф принимается в полуприседе, руки довыпрямляются
  'n556': (fig, log) => snatch(fig, log, {
    ...HALF_SQUAT, sink: [78, 13], up: FROM_FLOOR, down: TO_FLOOR, from: FLOOR, first: 2.07, pull: [[0.95, 0.48, 0.8], [1.173, 0.72, 1.35]], back: [[4.9, 0.5, -0.7]],
    T: { lift: 0.3, ext: 1.325, lock: 2.075, sit: 1.93, stand: 2.9, go: 3.15, thighs: 4.4, floor: 5.35, end: 5.5 },
  }),
  // С виса у бёдер в полный присед
  'n317': (fig, log) => snatch(fig, log, {
    ...DEEP, up: FROM_THIGHS, down: TO_THIGHS, first: 0, speed: 1.9, pull: [], T: { lift: 0.5, ext: 0.86, lock: 1.47, sit: 1.725, stand: 3, go: 3.3, thighs: 4.45, floor: 4.95, end: 5.1 },
  }),
  // С виса ниже колен в полный присед
  'n318': (fig, log) => snatch(fig, log, {
    ...DEEP, from: 0.43, up: [{ s: 0, knee: 62, lean: 60, neck: -15, shrug: -6, fwd: 8, over: -0.014, line: 0.05 }, { s: 0.22, knee: 50, lean: 56, neck: -14, over: -0.006 }, { s: 0.5, knee: 43, lean: 33, neck: -9, over: 0.012 }, { s: 0.75, knee: 34, lean: 11, neck: -4, over: 0.02, heel: 3, shrug: -4 }, { s: 0.89, knee: 15, lean: -3, neck: -2, over: 0.05, heel: 16, shrug: 3 }, TOP[3]],
    down: [{ s: 0, knee: 30, lean: 14, neck: -4, over: 0.005, line: 0.05 }, { s: 0.6, knee: 46, lean: 50, neck: -12 }], first: 0, pull: [[0.91, 0.66, 1.2]],
    T: { lift: 0.45, ext: 1.11, lock: 1.715, sit: 1.975, stand: 3.24, go: 3.54, thighs: 4.75, floor: 5.4, end: 5.6 },
  }),
  // С пола в ножницы
  'n738': (fig, log) => snatch(fig, log, {
    up: FROM_FLOOR, down: TO_FLOOR, from: FLOOR, first: 2, hop: foot(0.16), heads: [-2, -3], pull: [[0.95, 0.48, 0.8], [1.173, 0.72, 1.35]], back: [[5.65, 0.5, -0.7]],
    T: { lift: 0.3, ext: 1.325, lock: 1.99, sit: 1.95, stand: 3.2, go: 3.85, thighs: 5.1, floor: 6.05, end: 6.2 },
    land: split({ y: 0.6, front: foot(0.11, 0.42, 6, 8), rear: foot(0.12, -0.64, 4, 3), heel: 51, step1: [2.4, 2.72], step2: [2.8, 3.14], way: [0.3, 0.685, -1.1] }), fit: [3.3],
  }),
  // Без подседа: от вытягивания до фиксации ноги прямые
  'n475': (fig, log) => snatch(fig, log, {
    up: FROM_THIGHS, down: TO_THIGHS, first: 1.3, speed: 1.9, pull: [], sink: [6, 0], hop: foot(0.15), land: tall, heads: [-2, -2], levels: { front_deltoids: 1, deltoid_lateral: 1, trapezius: 0.9, triceps: 0.6, gluteus_maximus: 0.6, hamstring: 0.5, quadriceps: 0.55, calves: 0.35, lower_back: 0.35, forearm: 0.3 },
    T: { lift: 0.5, ext: 0.86, lock: 1.86, sit: 1.86, stand: 1.95, go: 2.35, thighs: 3.5, floor: 4, end: 4.2 },
  }),
  // Рывковый баланс: стопы под тазом, резкий короткий подсед, прыжком в стойку для приседа и сразу вниз
  'n723': (fig, log) => balance(fig, log, {
    feet: foot(0.12, 0, 12), wide: foot(0.2, 0, 26), dip: 38, rise: 0.03, heel: 18, first: 1.2, mid: [[1.1, 0.76, -1.7], [1.34, 0.42, -1.05]], high: [[0.13, 1.475, O]],
    T: { s: 0.45, d: 0.72, off: 0.84, x: 0.9, plant: 1.12, lock: 1.44, sit: 1.6, up: 1.85, stand: 3.1, down: 3.6, rack: 4.6, end: 5.1 },
  }),
  // С подбросом: стойка сразу как в приседе, стопы на месте, ноги подбрасывают гриф до носков
  'n322': (fig, log) => balance(fig, log, {
    feet: foot(0.2, 0, 24), dip: 50, rise: 0.038, heel: 28, first: 0.85, mid: [[1.25, 0.848, -1.05], [1.42, 0.635, -1.45], [1.66, 0.375, -0.75]], high: [[0.26, 1.515, O]],
    T: { s: 0.4, d: 0.85, off: 1.02, x: 1.1, plant: 1.34, lock: 1.7, sit: 1.9, up: 2.15, stand: 3.4, down: 3.8, rack: 4.8, end: 5.3 },
  }),
  // Машина Смита: гриф у коленей, снят с крюков, стопы на месте
  'n710': (fig, log) => railClean(fig, log, {
    rail: 0.115, from: 0.47, first: 1.8, sink: [68, 9], speed: 1.45, pull: [], drop: [[0.3, 0.8, -0.75]],
    up: [{ s: 0, knee: 44, lean: 60, neck: -15, shrug: -7, fwd: 4, over: 0.006 }, { s: 0.36, knee: 40, lean: 44, neck: -11, over: 0.008 }, { s: 0.68, knee: 36, lean: 19, neck: -6, over: 0.012 }, { s: 0.86, knee: 21, lean: 2, neck: -3, over: 0.008, heel: 3, shrug: 0 }, { s: 1, knee: 6, lean: -3.5, neck: -1, over: 0, heel: 10, shrug: 9 }],
    down: [{ s: 0, knee: 28, lean: 11, neck: -4, over: 0.006, shrug: -4, fwd: 6 }, { s: 0.55, knee: 40, lean: 40, neck: -10, over: 0.006 }],
    T: { lift: 0.45, ext: 1.12, lock: 1.66, sit: 1.68, stand: 2.45, go: 2.8, thighs: 3.8, floor: 4.6, end: 4.8 },
  }),
  // Рывковая тяга: разгон до носков, руки прямые
  'n725': (fig, log) => pulls(fig, log, {
    half: HALF, share: 0.5, grip: { slant: SLANT, closed: gripFor(fig, 0.014, SLANT) }, up: [...FROM_FLOOR.slice(0, -2), { s: 0.9, knee: 17, lean: -3, neck: -2, over: 0.045, heel: 14, shrug: 2 }, { s: 1, knee: 4, lean: -8, neck: -1, over: 0.055, heel: 34, shrug: 18 }],
    down: [{ s: 0.1, knee: 8, lean: -1, heel: 8, shrug: 2, over: 0.02 }, { s: 0.2, knee: 14, lean: 4, neck: -3, heel: 0, shrug: -4, over: 0.006 }, { s: 0.42, knee: 36, lean: 31, neck: -9 }, ...TO_FLOOR.slice(1)],
    pull: [[0.95, 0.48, 0.8], [1.18, 0.72, 1.35]], brake: [0.125, 0.09, 1.55], T: { lift: 0.3, ext: 1.425, go: 1.65, floor: 3.45, end: 3.7 }, first: 1.49, levels: { quadriceps: 1, hamstring: 0.9, gluteus_maximus: 1, calves: 0.6, trapezius: 0.6, lower_back: 0.6, forearm: 0.35 },
  }),
};
