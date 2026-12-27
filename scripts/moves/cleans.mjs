// Взятия на грудь и толчки со штангой: тяга вдоль ног, подрыв, подсед под гриф, штанга на плечах и над головой.
import { FLOOR, Lifter, V, cm, curve, flow, foot, lerp, planted, step } from './lib/cleans.mjs';
import { elbows, rise } from './lib/barpress-lifts.mjs';

const PULL = { gluteus_maximus: 1, quadriceps: 0.8, hamstring: 0.8, lower_back: 0.6, trapezius: 0.6, front_deltoids: 0.4, calves: 0.4, forearm: 0.35 };
const E = (v) => [v.x, v.y, v.z], O = 0, BAR = { kind: 'barbell', plates: [20] };
/** Плинты: блины 45 см стоят на них, гриф — на высоте bar. */
export const blocks = (bar, z) => ({ kind: 'liftblocks', top: +(bar - FLOOR).toFixed(3), x: 0.72, width: 0.38, z: +z.toFixed(3), depth: 0.62 });

const wane = (a) => { const v = a.lean[0]; return (p) => v * (1 - step(0, 0.35, p)); };
/** Подрыв кончился, гриф летит вдоль живота и груди, локти уходят вверх и в стороны, проходят под грифом и выходят вперёд. a — стык с тягой, r — поза у плеч. */
export const turnover = (L, a, r, how = {}) => L.path('подсед', [
  [0, a.off.y, a.off.z, E(a.E), 0, a.girdle, 0, 0],
  [0.2, -0.43, 0.135, [-0.82, -0.52, -0.1], 0, [2, 16], 0, 0],
  [0.34, -0.31, 0.152, [-0.985, -0.1, 0], 0, [-2, 13], 0, 0.1],
  [0.44, -0.235, 0.162, [-0.9, -0.22, -0.37], -8, [0, 10], 0, 0.3],
  [0.54, -0.155, 0.175, [-0.72, -0.48, -0.5], -25, [4, 9], 0.1, 0.5],
  [0.64, -0.075, 0.178, [-0.5, -0.8, -0.33], -45, [10, 10], 0.3, 0.8],
  [0.76, 0.006, 0.14, [-0.24, -0.95, 0.12], -60, [16, 11], 0.7, 1],
  [0.88, 0.034, 0.1, [-0.05, -0.8, 0.6], -72, [20, 12], 1, 1],
  [1, r.off.y, r.off.z, r.E, -80, r.girdle, 1, 1],
], { start: a.arm, end: r.arm, guard: 0.6, lean: wane(a), ...how });
/** В глубоком подседе локти не опускаются вслед за корпусом: на какую долю наклона они остаются выше. Дельты при этом поднимаются, и гриф на них лежит чуть выше. */
const proudly = (k) => (k ? { proud: (p) => k * step(0.72, 1, p), tune: (p, lean) => [0.00022 * k * Math.max(0, lean) * step(0.72, 1, p), 0] } : {});
/** Штанга возвращается с плеч на бёдра: локти опускаются, гриф скользит вдоль груди и живота, руки выпрямляются. a — стык с опусканием. */
export const lowering = (L, a, r) => L.path('с плеч на бёдра', [
  [0, a.off.y, a.off.z, E(a.E), 0, a.girdle, 0, 0],
  [0.22, -0.42, 0.14, [-0.8, -0.58, -0.12], 0, [2, 2], 0, 0],
  [0.44, -0.235, 0.17, [-0.88, -0.42, -0.2], -10, [0, 4], 0, 0.3],
  [0.62, -0.1, 0.178, [-0.62, -0.78, -0.12], -36, [6, 7], 0.3, 0.7],
  [0.76, 0.004, 0.145, [-0.28, -0.92, 0.28], -58, [14, 10], 0.7, 1],
  [0.88, 0.034, 0.104, [-0.06, -0.78, 0.62], -72, [20, 12], r.open, 1],
  [1, r.off.y, r.off.z, r.E, r.wrist, r.girdle, r.open, 1],
], { start: a.arm, end: r.arm, guard: 0.6, lean: wane(a) });

// ---------- толчок ----------
/** Гриф на плечах для толчка: локти ниже, чем во взятии, пальцы обхватывают гриф плотнее. */
export const JERK = { e: [-0.12, -0.7, 0.7], wrist: -80, girdle: [20, 11], open: 0.75, fore: 0.069 };
/** Локти опускаются из положения взятия в положение для толчка, гриф лежит на плечах. */
export const regrip = (L, r, j) => L.path('перехват', [
  [0, r.off.y, r.off.z, r.E, -80, r.girdle, 1, 1],
  [0.5, (r.off.y + j.off.y) / 2, (r.off.z + j.off.z) / 2, [-0.06, -0.62, 0.78], -74, [20, 11], 0.8, 1],
  [1, j.off.y, j.off.z, j.E, j.wrist, j.girdle, j.open, 1],
], { start: r.arm, end: j.arm, meet: 0.5, N: 30 });
/** С плеч мимо лица на прямые руки. j — поза на плечах, back — гриф наверху позади плеч, м; наклон корпуса заставляет завести руки дальше назад (tilt, м на градус). */
export const overhead = (L, j, { back = 0.005, girdle = [0, 13], tilt = 0, deep = 0 } = {}) => {
  const A = V(0, j.off.y, j.off.z), low = V(...j.E);
  const build = (high, more, how) => L.path('вверх', [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1].map((v) => {
    const q = rise(A, V(0, high, -back), v), e = elbows(v, low), g = step(0.1, 0.8, v);
    return [v, q.y, q.z, E(e), lerp(j.arm.hand, -16, step(0, 0.36, v)), [lerp(j.girdle[0], girdle[0], g), lerp(j.girdle[1], girdle[1], g)], j.open * (1 - step(0, 0.3, v)), 1 - step(0, 0.25, v)];
  }), { level: 57, stiff: (v) => 1 + 7 * (1 - step(0.3, 0.5, v)), tune: (v, lean) => { const w = step(0.5, 1, v); return [more * (lean / 20) * w, -tilt * lean * w]; }, ...how });
  // руки наверху находятся от простого жима с закрытым хватом, а готовый путь сходится к ним с двух сторон
  const press = L.rack({ e: [-0.22, -0.78, 0.6], wrist: -62, girdle: [18, 9], open: 0.45, fore: 0.07 });
  let up = build(0.565, 0, { start: press.arm, stiff: () => 1, N: 24, loud: false });
  const high = L.top(up).y, more = tilt || deep ? L.top(up, 20, 100).y - high : 0; // в глубоком приседе с наклоном прямые руки достают на другую высоту
  L.log(`над головой: гриф выше плеч на ${(high * 100).toFixed(1)} см, при наклоне 20° — ещё ${(more * 100).toFixed(1)}`);
  const top = up.arms.at(-1);
  return build(high, more, { start: j.arm, end: top, meet: 0.2 });
};

/** Короткий подсед с отвесным корпусом и толчок ногами до носков. s — начало, d — самый низ, x — ноги выпрямлены; dip — таз внизу. */
const dipDrive = ({ s, d, x }, { top, dip, rise: up = 0.042 }) => ({
  y: [[s, top, O], [d, dip, O], [x, top + up, O]], lean: [[s, 0, O], [d, 0.5, O], [x, -1.5, O]], over: [[s, 0.004, O], [d, 0.006, O], [x, 0.03, O]], heel: [[s, 0, O], [d + (x - d) * 0.25, 0, O], [x, 27, O]],
  neck: [[s, -2, O], [d, -4, O]],
});
/** Голова уходит назад, пока гриф идёт мимо лица, и возвращается, когда руки прямые. */
const headBack = (off, lock, look = -2) => [[off + 0.07, -12, O], [lock, look, O]];
/** Сложить узлы разных частей движения. */
const join = (...parts) => Object.fromEntries(['y', 'lean', 'over', 'heel', 'neck'].map((k) => { const own = parts.map((p) => p[k]).filter(Boolean); return own.some((v) => v.r) ? [k, Object.fromEntries(['r', 'l'].map((s) => [s, own.flatMap((v) => v.r ? v[s] : v)]))] : [k, own.flat()]; }));

/** Подсед под гриф: стопы чуть расходятся, колени сгибаются на knee °, потом спортсмен встаёт и возвращает стопы. x — ноги выпрямлены, plant — стопы на полу, sit — самый низ, up — начал вставать, stand — встал. */
export const under = ({ x, plant, sit, up, stand }, { y, lean = 1, top, wide, high, feet, mid = [] }) => ({
  rows: {
    y: [...mid, [sit, y, O], [up, y, O], [stand, high, O], [stand + 0.5, top, O]], lean: [[sit, lean, O], [up, lean, O], [stand, 0, O]], over: [[plant, 0.008], [sit, 0.004, O], [stand, 0.004, O]], heel: [[plant, 0, O], [stand, 0, O]], neck: lean > 10 ? [[sit, -0.6 * lean, O], [up, -0.6 * lean, O], [stand, -2, O]] : [],
  },
  moves: [{ s: 'rl', at: wide, from: x + 0.03, to: plant, up: 0.03 }, { s: 'r', at: feet, from: stand + 0.04, to: stand + 0.26, up: 0.02 }, { s: 'l', at: feet, from: stand + 0.26, to: stand + 0.48, up: 0.02 }],
});
/** Подсед в ножницы: левая стопа впереди, правая сзади на носке; встают, шагая сначала передней назад, потом задней вперёд. */
export const lunge = ({ x, plant, sit, up, stand }, { y, lean = 1, top, front, rear, heel, feet, com = -0.02 }) => {
  const f0 = up, f1 = up + 0.32, r0 = up + 0.4, r1 = up + 0.74, near = foot(feet.x, 0.1, 8);
  return {
    rows: {
      y: [[plant, y + 0.012, -0.3], [sit, y, O], [up - 0.05, y, O], [f1, y + 0.018], [r0 + 0.04, y + 0.03], [(r0 + r1) / 2, y + 0.075], [stand, top - 0.018], [stand + 0.3, top, O]], lean: [[sit, lean, O], [up, lean, O], [stand, 0, O]],
      over: [[plant, com + 0.005], [sit, com, O], [up - 0.05, com, O], [(f0 + f1) / 2, -0.055, O], [r0, -0.03], [(r0 + r1) / 2, 0.035], [r1, 0.045, O], [stand + 0.25, 0.004, O]],
      heel: { r: [[x + 0.12, 36], [plant - 0.02, heel + 5, O], [sit, heel, O], [up, heel, O], [f1, heel + 6], [r0, heel + 8, O], [r1, 0, O]], l: [[plant - 0.02, 0, O], [f0 - 0.02, 0, O], [f0 + 0.1, 10, O], [f1, 0, O]] },
    },
    moves: [{ s: 'r', at: rear, from: x + 0.03, to: plant - 0.02, up: 0.03 }, { s: 'l', at: front, from: x + 0.04, to: plant, up: 0.045 }, { s: 'l', at: near, from: f0, to: f1, up: 0.045 }, { s: 'r', at: feet, from: r0, to: r1, up: 0.035 }, { s: 'l', at: feet, from: r1 + 0.05, to: r1 + 0.27, up: 0.02 }],
  };
};

/**
 * Толчок от груди: штанга на плечах, подсед с отвесным корпусом, выталкивание, спортсмен уходит под гриф (land), встаёт и опускает штангу на грудь.
 * T: s — начало подседа, d — низ, off — гриф сошёл с плеч, x — ноги выпрямлены, plant, sit, up, stand — см. under и lunge, down — штанга пошла вниз, rack — легла на плечи, end — конец.
 * high — узлы высоты грифа между плечами и прямыми руками [с после off, м, м/с]: в глубоком подседе он взлетает невысоко и опускается вместе со спортсменом.
 */
export function jerk(fig, log, { half = 0.3, feet = foot(0.13, 0, 12), T, dip = 51, land, catches, path = {}, first, levels, share = 0.6, fit, gear = [BAR], grip = JERK, high = null, pm = 0.8, tail = 1.6, marks = [], phases }) {
  const L = new Lifter(fig, log, { half, share, feet }), j = L.rack(grip), up = overhead(L, j, path), top = L.height(8, 0), low = L.height(dip, 0), aloft = { load: () => L.C().add(V(0, 0.55, 0)) }, tall = L.height(11, 0, feet, aloft);
  const { rows, moves: steps } = land(T, { ...catches, top: tall, feet, high: catches.wide ? L.height(18, 0, catches.wide, aloft) : tall, y: catches.y ?? L.height(catches.knee, catches.lean ?? 1, catches.wide) });
  log(`таз: стоя ${(top * 100).toFixed(1)}, со штангой наверху ${(tall * 100).toFixed(1)}, в подседе ${(low * 100).toFixed(1)}`);
  const soft = { y: [[0, top, O], [T.down, tall, O], [T.rack - 0.1, top, O], [T.rack + 0.14, top - 0.03, O], [T.rack + 0.45, top, O], [T.end, top, O]], lean: [[0, 0, O], [T.down, 0, O], [T.end, 0, O]], over: [[0, 0.004, O], [T.down, 0.004, O], [T.end, 0.004, O]], heel: [[0, 0, O], [T.down, 0, O], [T.end, 0, O]], neck: [[0, -2, O], [T.down, -2, O], [T.rack - 0.32, -11, O], [T.rack + 0.1, -2, O], [T.end, -2, O]] };
  const body = flow({ rows: join(soft, dipDrive(T, { top, dip: low }), { neck: headBack(T.off, T.plant + 0.06) }, rows), feet: L.feet, moves: steps, mid: L.mid({ r: planted('r', feet), l: planted('l', feet) }) });
  const bar = (t, p = 0) => { L.put({ ...body(t), girdle: up.girdle(p) }, () => L.spot(up, p)); return L.spot(up, p).y; }, v0 = (bar(T.off + 0.004) - bar(T.off - 0.004)) / 0.008;
  const f = L.flight(up, { from: T.off, pm, tail, high: curve([[T.off, bar(T.off), v0, ...(high ? [] : [O])], ...(high ?? []).map(([t, ...v]) => [T.off + t, ...v]), [T.lock, bar(T.lock, 1), (bar(T.lock + 0.004, 1) - bar(T.lock - 0.004, 1)) / 0.008]]), body: (t, p) => bar(t, p) });
  log(`гриф сходит с плеч на ${T.off} с со скоростью ${v0.toFixed(2)} м/с, руки прямые с ${f.to.toFixed(2)} с`);
  const back = curve([[T.down, 1, O], [T.rack, 0, O]]);
  return L.perform({
    total: T.end, body, first, levels, fit, gear, segs: [{ to: T.off, path: up, p: () => 0 }, { to: T.down, path: up, p: f.p }, { to: T.end, path: up, p: (t) => (t >= T.rack ? 0 : back(t)) }],
    phases: phases ?? [['touch', T.s], ['up', T.stand], ['top', T.down], ['down', T.rack], ['touch', T.end]],
    marks: [0, T.d, T.off, T.x, T.x + 0.08, T.x + 0.16, T.x + 0.24, T.plant, T.lock, T.sit, (T.up + T.stand) / 2, T.stand, T.down + 0.3, (T.down + T.rack) / 2, T.rack - 0.2, T.rack, ...marks],
  });
}
/** Подсед для толчка: гриф лежит на плечах, корпус отвесный; медленно вниз, сильно вверх. T: s — начало, d — низ, up — пошёл вверх, x — выпрямился, end — конец. */
export function dips(fig, log, { half = 0.3, feet = foot(0.13, 0, 12), T, dip = 52, first, levels, share = 0.6 }) {
  const L = new Lifter(fig, log, { half, share, feet }), j = L.rack(JERK), top = L.height(8, 0), low = L.height(dip, 0.5), row = [j.off.y, j.off.z, j.E, j.wrist, j.girdle, j.open, 1];
  const on = L.path('на плечах', [[0, ...row], [1, ...row]], { start: j.arm, end: j.arm, meet: 0.5, N: 10 });
  const body = flow({ rows: { y: [[0, top, O], [T.s, top, O], [T.d, low, O], [T.up, low, O], [T.x, top, O], [T.end, top, O]], lean: [[0, 0, O], [T.s, 0, O], [T.d, 0.5, O], [T.up, 0.5, O], [T.x, 0, O], [T.end, 0, O]], over: [[0, 0.004, O], [T.end, 0.004, O]], heel: [[0, 0, O], [T.end, 0, O]], neck: [[0, -2, O], [T.d, -4, O], [T.up, -4, O], [T.x, -2, O]] }, feet: L.feet, mid: L.mid({ r: planted('r', feet), l: planted('l', feet) }) });
  return L.perform({ total: T.end, body, first, levels, gear: [BAR], segs: [{ to: T.end, path: on, p: () => 0 }], phases: [['top', T.s], ['down', T.d], ['touch', T.up], ['up', T.x], ['top', T.end]], marks: [0, (T.s + T.d) / 2, T.d, (T.up + T.x) / 2, T.x] });
}
const PRESS = { front_deltoids: 1, quadriceps: 0.9, deltoid_lateral: 0.6, triceps: 0.6, gluteus_maximus: 0.5, trapezius: 0.35, calves: 0.3 };

// ---------- взятия ----------
// Тяга по позам: с пола до колен наклон спины один и тот же, потом таз входит под гриф, потом тело вытягивается до носков
const KNEE = [{ s: 0.14, knee: 88, lean: 54, neck: -14, over: -0.01 }, { s: 0.3, knee: 66, lean: 54, neck: -14, over: -0.02 }, { s: 0.45, knee: 45, lean: 52, neck: -13, over: -0.006 }];
const TOP = [
  { s: 0.68, knee: 42, lean: 30, neck: -8, over: 0.012 },
  { s: 0.83, knee: 34, lean: 9, neck: -4, over: 0.02, heel: 3, shrug: -4 },
  { s: 0.93, knee: 15, lean: -3, neck: -2, over: 0.05, heel: 16, shrug: 3 },
  { s: 1, knee: 7, lean: -6, neck: -1, over: 0.055, heel: 29, shrug: 12 },
];
export const FROM_FLOOR = [{ s: 0, knee: 103, lean: 54, neck: -14, shrug: -6, fwd: 8, over: 0.006, line: 0.05 }, ...KNEE, ...TOP];
export const TO_FLOOR = [{ s: 0, knee: 30, lean: 13, neck: -4, over: 0.005, line: 0.05 }, { s: 0.5, knee: 42, lean: 50, neck: -12, over: -0.006 }, { s: 0.7, knee: 64, lean: 54, neck: -14, over: -0.018 }, { s: 0.86, knee: 85, lean: 54, neck: -14, over: -0.01 }];

/** Подсед на двух ногах: стопы чуть расходятся прыжком, а когда спортсмен встал, возвращаются по одной. */
export const squatted = ({ T, a, low, top, sink: [, lean], drop, hop, feet, back }) => {
  const on = T.ext + 0.06, home = T.stand + 0.02;
  return {
    rows: {
      y: [[T.ext + 0.03, a.y[0] + 0.0055, O], ...drop.map(([t, ...v]) => [T.ext + t, ...v]), [T.sit, low, O], [T.stand, top, O], [T.go, top, O]],
      lean: [[T.ext + 0.04, -7.5, O], [T.ext + 0.26, 2], [T.sit, lean, O], ...(lean > 14 ? [[(T.sit + T.stand) / 2, lean * 0.72]] : []), [T.stand, 0, O], [T.go, 0, O], ...(back ? [[T.thighs - 0.3, 3]] : [])],
      over: [[T.ext + 0.05, 0.056, O], [T.ext + 0.29, 0.01, O], [T.sit, 0.004, O], [T.stand, 0.004, O]],
      heel: [[T.ext + 0.05, 35, O], [T.ext + 0.26, 0, O], [T.stand, 0, O]],
    },
    moves: [{ s: 'rl', at: hop, from: on, to: on + 0.22, up: 0.03 }, { s: 'r', at: feet, from: home, to: home + 0.2, up: 0.02 }, { s: 'l', at: feet, from: home + 0.2, to: home + 0.4, up: 0.02 }],
  };
};
/** Подсед в ножницы: левая стопа впереди, правая сзади на носке. Потом передняя шагает назад, задняя подходит к ней. way — таз на пути вниз: [с после ext, м, м/с]. */
export const split = ({ y, lean = 2, front, rear, heel, step1, step2, way = [0.3, 0.7, -1.2] }) => ({ T, a, top, feet }) => {
  const on = T.ext + 0.06, near = foot(feet.x, 0.1, 8), [f0, f1] = step1, [r0, r1] = step2;
  return {
    rows: {
      y: [[T.ext + 0.03, a.y[0] + 0.0055, O], [T.ext + way[0], ...way.slice(1)], [T.sit, y, O], [f0 - 0.1, y, O], [f1, y + 0.07], [r0 + 0.04, y + 0.1], [(r0 + r1) / 2, y + 0.155], [T.stand, 0.858], [T.stand + 0.3, top, O], [T.go, top, O]],
      lean: [[T.ext + 0.04, -7.5, O], [T.sit, lean, O], [T.stand, 0, O], [T.go, 0, O], [T.thighs - 0.3, 3]],
      over: [[T.ext + 0.05, 0.056, O], [T.ext + 0.32, 0.02], [T.sit, 0.01, O], [f0 - 0.1, 0.01, O], [(f0 + f1) / 2, -0.055, O], [r0, -0.03], [(r0 + r1) / 2, 0.035], [r1, 0.045, O], [T.stand + 0.25, 0.004, O]],
      heel: { r: [[T.ext + 0.05, 35, O], [T.ext + 0.27, heel + 4, O], [T.sit, heel, O], [f0 - 0.1, heel, O], [f1, heel + 5], [r0, heel + 7, O], [r1, 0, O]], l: [[T.ext + 0.05, 35, O], [T.ext + 0.24, 0, O], [f0 - 0.02, 0, O], [f0 + 0.1, 10, O], [f1, 0, O]] },
    },
    moves: [{ s: 'r', at: rear, from: on, to: on + 0.27, up: 0.035 }, { s: 'l', at: front, from: on + 0.01, to: on + 0.3, up: 0.05 }, { s: 'l', at: near, from: f0, to: f1, up: 0.045 }, { s: 'r', at: feet, from: r0, to: r1, up: 0.035 }, { s: 'l', at: feet, from: r1 + 0.05, to: r1 + 0.25, up: 0.02 }],
  };
};

/**
 * Взятие на грудь целиком. up, down — позы тяги и опускания (без down штанга возвращается с плеч сразу в исходный вис), from — высота грифа в начале; pull, back — узлы высоты грифа по времени [с, м, м/с].
 * T: lift — отрыв, ext — полное вытягивание, sit — самый низ подседа, stand — встал, go — штанга пошла вниз, thighs — она у бёдер, floor — на месте, end — конец.
 * sink — [сгиб колен, наклон] в самом низу, high — как гриф летит от вытягивания [с после ext, м, м/с], drop — таз на пути вниз [с после ext, м, м/с]; hop — стойка в подседе; land — как встают ноги.
 */
export function clean(fig, log, { feet = foot(0.15), hop = foot(0.18, 0, 20), up, down = null, from = null, pull, speed = 1.6, back = [], T, sink = [70, 10], drop, high, heads = [-1, -4], land = squatted, first, gear = () => [BAR], levels = PULL, pm = 0.62, tail = 1.8, proud = 0, marks = [], phases, fit }) {
  const L = new Lifter(fig, log, { half: 0.31, share: 0.6, feet });
  const H = L.hang('тяга', up, { from }), D = down && L.hang('опускание', down, { to: H });
  const yUp = curve([[T.lift, H.y0, O], ...pull, [T.ext, H.y1, speed]]), yDown = D && curve([[T.thighs, D.y0, -0.3], ...back, [T.floor, D.y1, O]]);
  const a = L.edge(H, yUp, T.ext, -1), z = D ? L.edge(D, yDown, T.thighs, 1) : L.still(H), r = L.rack(), low = L.height(...sink, hop), top = L.height(8, 0, hop);
  log(`таз внизу ${(low * 100).toFixed(1)}, стоя ${(top * 100).toFixed(1)}`);
  const fly = turnover(L, a, r, proudly(proud)), way = lowering(L, z, r), { rows, moves: steps } = land({ T, a, low, top, sink, drop, hop, feet, back: !!D });
  rows.neck = [[T.sit, heads[1], O], [T.stand, heads[0], O], [T.go, heads[0], O]];
  const body = flow({ from: [T.ext, a], to: [T.thighs, z], feet: L.feet, rows, moves: steps, mid: L.mid({ r: planted('r', L.feet.r), l: planted('l', L.feet.l) }) });
  const f = L.flight(fly, { from: T.ext, pm, tail, high: curve([[T.ext, H.y1, a.speed], ...high.map(([t, ...v]) => [T.ext + t, ...v])]), body: (t, p) => L.put({ ...body(t), girdle: fly.girdle(p) }, () => L.spot(fly, p)) });
  log(`гриф на плечах с ${f.to.toFixed(2)} с, низ подседа ${T.sit}`);
  const p = curve([[T.go, 1, O], [T.thighs, 0, O]]);
  return L.perform({
    total: T.end, body, first, levels, fit, gear: gear(H),
    segs: [{ to: T.ext, hang: H, y: yUp }, { to: T.go, path: fly, p: f.p }, { to: T.thighs, path: way, p }, D ? { to: T.end, hang: D, y: yDown } : { to: T.end, hang: H, y: () => H.y0 }],
    phases: phases ?? [['touch', T.lift], ['up', T.stand], ['top', T.go], ['down', T.floor], ['touch', T.end]],
    marks: [0, T.lift + 0.3, T.ext - 0.18, T.ext - 0.05, T.ext, T.ext + 0.1, T.ext + 0.2, T.ext + 0.3, T.ext + 0.4, T.ext + 0.5, T.sit, (T.sit + T.stand) / 2, T.stand, T.go + 0.3, (T.go + T.thighs) / 2, T.thighs, T.floor, ...marks],
  });
}

/** Тяга по одному пути вверх и вниз: T: lift — отрыв, top — встал, go — пошёл вниз, floor — штанга на полу, end. */
export function lifts(fig, log, { feet = foot(0.15, 0, 18, 27), keys, from = FLOOR, T, first, levels, half = 0.31, share = 0.8 }) {
  const L = new Lifter(fig, log, { half, share, feet }), H = L.hang('тяга', keys, { from }), y = curve([[0, H.y0, O], [T.lift, H.y0, O], [T.top, H.y1, O], [T.go, H.y1, O], [T.floor, H.y0, O], [T.end, H.y0, O]]);
  return L.perform({ total: T.end, body: null, first, levels, gear: [BAR], segs: [{ to: T.end, hang: H, y }], phases: [['touch', T.lift], ['up', T.top], ['top', T.go], ['down', T.floor], ['touch', T.end]], marks: [0, 0.25, 0.4, 0.55, 0.7, 0.85, 1].map((k) => lerp(T.lift, T.top, k)) });
}
/** Тяга с подрывом до носков: руки прямые, гриф сам теряет скорость, потом его спокойно опускают. grip — другой хват: { slant, closed } у Lifter, brake — где гриф начинает терять скорость: [за сколько до ext, на сколько ниже, м/с]. */
export function pulls(fig, log, { feet = foot(0.15), up, down, from = FLOOR, pull, T, first, levels, half = 0.31, share = 0.6, grip = {}, brake = [0.095, 0.06, 1.3] }) {
  const L = new Lifter(fig, log, { half, share, feet, ...grip }), H = L.hang('тяга', up, { from }), D = L.hang('опускание', down, { after: H, to: H });
  log(`гриф вверху на ${cm(H.y1)} см`);
  const yUp = curve([[T.lift, H.y0, O], ...pull, [T.ext - brake[0], H.y1 - brake[1], brake[2]], [T.ext, H.y1, O]]), yDown = curve([[T.go, D.y0, O], [T.floor, D.y1, O]]);
  return L.perform({
    total: T.end, body: null, first, levels, gear: [BAR], segs: [{ to: T.lift, hang: H, y: () => H.y0 }, { to: T.ext, hang: H, y: yUp }, { to: T.go, hang: H, y: () => H.y1 }, { to: T.floor, hang: D, y: yDown }, { to: T.end, hang: H, y: () => H.y0 }],
    phases: [['touch', T.lift], ['up', T.ext], ['top', T.go], ['down', T.floor], ['touch', T.end]], marks: [0, T.lift + 0.4, T.ext - 0.3, T.ext - 0.2, T.ext - 0.1, T.ext, T.go, T.go + 0.3, T.go + 0.6, T.go + 1.1, T.floor],
  });
}

// Полный фронтальный присед: таз ниже колен, пятки на полу, корпус почти отвесный, локти высоко
const DEEP = { sink: [136, 16], hop: foot(0.2, 0, 25), heads: [-1, -8], proud: 1, tail: 1.7, drop: [[0.24, 0.79, -1.5], [0.5, 0.44, -1]], high: [[0.17, 1.085, 0.58], [0.29, 1.12, O], [0.43, 1.065, -0.75]] };
/** С плинтов: гриф у колен, спина под тем же углом, что в тяге с пола. */
const FROM_BLOCKS = [{ s: 0, knee: 66, lean: 48, neck: -12, shrug: -6, fwd: 8, over: 0.006, line: 0.05 }, { s: 0.26, knee: 47, lean: 46, neck: -11, over: 0.008 }, { s: 0.52, knee: 42, lean: 29, neck: -8, over: 0.012 }, { s: 0.76, knee: 34, lean: 9, neck: -4, over: 0.02, heel: 3, shrug: -4 }, { s: 0.9, knee: 15, lean: -3, neck: -2, over: 0.05, heel: 16, shrug: 3 }, TOP[3]];
const TO_BLOCKS = [{ s: 0, knee: 30, lean: 13, neck: -4, over: 0.005, line: 0.05 }, { s: 0.6, knee: 44, lean: 42, neck: -10 }];

/**
 * Взятие и сразу толчок или жим стоя — одним повтором. T — взятие и путь вниз: lift, ext, sit, stand — как в clean(), grip — [с, до], локти опускаются из взятия в положение для толчка,
 * go — штанга сходит с плеч вниз, thighs, floor, end. K — толчок (времена jerk()) или жим: s — начало, lock — руки прямые, down — пошла вниз, rack — снова на плечах. land — подсед под гриф в толчке, без него — жим стоя.
 */
export function combo(fig, log, { feet = foot(0.15), hop, pull, speed = 1.6, back = [], sink, drop, high, heads = [-1, -4], T, K, land = null, catches = {}, dip = 51, pm = 0.62, tail = 1.8, proud = 0, first, levels, marks = [], fit }) {
  const L = new Lifter(fig, log, { half: 0.31, share: 0.6, feet }), H = L.hang('тяга', FROM_FLOOR, { from: FLOOR }), D = L.hang('опускание', TO_FLOOR, { to: H });
  const yUp = curve([[T.lift, H.y0, O], ...pull, [T.ext, H.y1, speed]]), yDown = curve([[T.thighs, D.y0, -0.3], ...back, [T.floor, D.y1, O]]), a = L.edge(H, yUp, T.ext, -1), z = L.edge(D, yDown, T.thighs, 1);
  const r = L.rack(), j = L.rack(JERK), aloft = { load: () => L.C().add(V(0, 0.55, 0)) }, low = L.height(...sink, hop), wide = L.height(8, 0, hop), top = L.height(8, 0), tall = L.height(11, 0, feet, aloft);
  const fly = turnover(L, a, r, proudly(proud)), grip = regrip(L, r, j), up = overhead(L, j), way = lowering(L, z, j);
  const first1 = squatted({ T, a, low, top: wide, sink, drop, hop, feet, back: true });
  first1.rows.y.splice(-1, 1, [T.stand + 0.44, top, O], [K.s, top, O]);
  const rest = {
    y: [[K.down, tall, O], [K.rack - 0.1, top, O], [K.rack + 0.12, top - 0.028, O], [T.go + 0.12, top - 0.012]], lean: [[K.s, 0, O], ...(land ? [] : [[(K.s + K.lock) / 2, -4, O], [K.lock, 0, O]]), [K.down, 0, O]], over: [[K.s, 0.004, O], ...(land ? [] : [[K.lock, 0.004, O]]), [K.down, 0.004, O], [T.go, 0.004, O]], heel: [[K.s, 0, O], [K.down, 0, O]],
    neck: [[T.sit, heads[1], O], [T.stand, heads[0], O], [K.s, -2, O], ...(land ? headBack(K.off, K.plant + 0.06) : [[K.s + 0.32, -12, O], [lerp(K.s, K.lock, 0.55), -9], [K.lock, -2, O]]), [K.down, -2, O], [K.rack - 0.32, -11, O], [K.rack + 0.1, -2, O], [T.go, -2, O]],
  };
  if (!land) rest.y.unshift([K.lock, tall, O]);
  const jump = land ? land(K, { ...catches, top: tall, feet, high: tall }) : { rows: {}, moves: [] };
  const body = flow({ from: [T.ext, a], to: [T.thighs, z], feet: L.feet, moves: [...first1.moves, ...jump.moves], mid: L.mid({ r: planted('r', feet), l: planted('l', feet) }), rows: join(first1.rows, rest, land ? dipDrive(K, { top, dip: L.height(dip, 0) }) : {}, jump.rows) });
  const f = L.flight(fly, { from: T.ext, pm, tail, high: curve([[T.ext, H.y1, a.speed], ...high.map(([t, ...v]) => [T.ext + t, ...v])]), body: (t, p) => L.put({ ...body(t), girdle: fly.girdle(p) }, () => L.spot(fly, p)) });
  const bar = (t, p = 0) => { L.put({ ...body(t), girdle: up.girdle(p) }, () => L.spot(up, p)); return L.spot(up, p).y; }, rate = (t, p) => (bar(t + 0.004, p) - bar(t - 0.004, p)) / 0.008;
  const go = land ? L.flight(up, { from: K.off, pm: 0.8, tail: 1.6, high: curve([[K.off, bar(K.off), rate(K.off, 0), O], [K.lock, bar(K.lock, 1), rate(K.lock, 1)]]), body: (t, p) => bar(t, p) }).p : curve([[K.s, 0, O], [K.lock, 1, O]]);
  log(`гриф на плечах с ${f.to.toFixed(2)} с, низ подседа ${T.sit}`);
  const turn = curve([[T.grip[0], 0, O], [T.grip[1], 1, O]]), home = curve([[K.down, 1, O], [K.rack, 0, O]]), slide = curve([[T.go, 1, O], [T.thighs, 0, O]]), start = land ? K.off : K.s;
  return L.perform({
    total: T.end, body, first, levels, fit, gear: [BAR],
    segs: [{ to: T.ext, hang: H, y: yUp }, { to: T.grip[0], path: fly, p: f.p }, { to: T.grip[1], path: grip, p: turn }, { to: start, path: up, p: () => 0 }, { to: land ? K.down : K.lock, path: up, p: go }, { to: K.down, path: up, p: () => 1 }, { to: K.rack, path: up, p: home }, { to: T.go, path: up, p: () => 0 }, { to: T.thighs, path: way, p: slide }, { to: T.end, hang: D, y: yDown }],
    phases: [['touch', T.lift], ['up', T.stand], ['top', K.s], ['up', land ? K.stand : K.lock], ['top', K.down], ['down', T.floor], ['touch', T.end]],
    marks: [0, T.ext, T.ext + 0.2, T.sit, T.stand, T.grip[1], K.s, ...(land ? [K.d, K.off, K.x, K.x + 0.15, K.plant, K.sit, K.up + 0.3, K.up + 0.6, K.stand] : [0.2, 0.4, 0.6, 0.8].map((k) => lerp(K.s, K.lock, k))), K.lock, K.down, (K.down + K.rack) / 2, K.rack, T.go, (T.go + T.thighs) / 2, T.thighs, T.floor, ...marks],
  });
}
const WHOLE = { quadriceps: 0.9, gluteus_maximus: 0.9, front_deltoids: 1, deltoid_lateral: 0.8, triceps: 0.6, hamstring: 0.6, trapezius: 0.6, lower_back: 0.5, calves: 0.35, forearm: 0.3 };

export const moves = {
  // Силовое взятие и жим стоя: стопы во время жима на месте
  'n168': (fig, log) => combo(fig, log, {
    hop: foot(0.19, 0, 21), sink: [70, 10], tail: 2.2, first: 3.86, levels: WHOLE, pull: [[0.95, 0.5, 0.8], [1.17, 0.7, 1.2]], back: [[7.4, 0.5, -0.68]], drop: [[0.26, 0.852, -0.75]], high: [[0.22, 1.18, 0.8], [0.48, 1.3, O]],
    T: { lift: 0.3, ext: 1.32, sit: 1.95, stand: 2.65, grip: [2.7, 3.1], go: 6, thighs: 6.9, floor: 7.9, end: 8 }, K: { s: 3.2, lock: 4.4, down: 4.8, rack: 5.8 },
  }),
  // Взятие в полный присед и толчок в ножницы
  'n1300': (fig, log) => combo(fig, log, {
    ...DEEP, first: 6.5, levels: WHOLE, pull: [[0.95, 0.5, 0.8], [1.17, 0.7, 1.2]], back: [[9.2, 0.5, -0.68]],
    T: { lift: 0.3, ext: 1.32, sit: 2.185, stand: 3.35, grip: [3.4, 3.8], go: 7.8, thighs: 8.7, floor: 9.7, end: 9.8 }, K: { s: 3.95, d: 4.37, off: 4.49, x: 4.55, plant: 4.86, lock: 4.92, sit: 5, up: 5.35, stand: 6.35, down: 6.7, rack: 7.65 },
    land: lunge, catches: { y: 0.735, lean: 1, front: foot(0.1, 0.33, 6, 8), rear: foot(0.12, -0.56, 5, 4), heel: 46 },
  }),
  // Силовое взятие: с пола, гриф принимается в четверти приседа
  'n552': (fig, log) => clean(fig, log, {
    up: FROM_FLOOR, down: TO_FLOOR, from: FLOOR, first: 1.95, hop: foot(0.19, 0, 21), sink: [70, 10], tail: 2.2,
    T: { lift: 0.3, ext: 1.32, sit: 1.95, stand: 2.75, go: 3.15, thighs: 4.05, floor: 5.05, end: 5.15 },
    pull: [[0.95, 0.5, 0.8], [1.17, 0.7, 1.2]], back: [[4.55, 0.5, -0.68]], drop: [[0.26, 0.852, -0.75]], high: [[0.22, 1.18, 0.8], [0.48, 1.3, O]],
  }),
  // С виса у середины бедра: короткий разгон, подсед глубже
  'n315': (fig, log) => clean(fig, log, {
    up: [{ s: 0, knee: 35, lean: 28, neck: -8, shrug: -5, fwd: 8, over: 0.008, line: 0.05 }, { s: 0.52, knee: 34, lean: 10, neck: -4, over: 0.02, heel: 3, shrug: -4 }, { s: 0.8, knee: 15, lean: -3, neck: -2, over: 0.05, heel: 16, shrug: 3 }, TOP[3]],
    first: 0, hop: foot(0.19, 0, 22), sink: [98, 15], heads: [-1, -7], speed: 1.5, T: { lift: 0.5, ext: 0.87, sit: 1.6, stand: 2.6, go: 3, thighs: 3.95, floor: 3.95, end: 4.2 },
    pull: [], drop: [[0.24, 0.835, -1.05], [0.46, 0.63, -0.75]], high: [[0.21, 1.12, 0.7], [0.41, 1.185, O], [0.55, 1.15, -0.4]],
  }),
  // С виса ниже колен: длиннее разгон, гриф принимается в полном фронтальном приседе
  'n316': (fig, log) => clean(fig, log, {
    ...DEEP, from: 0.43, up: [{ s: 0, knee: 58, lean: 57, neck: -14, shrug: -6, fwd: 8, over: -0.014, line: 0.05 }, { s: 0.22, knee: 45, lean: 53, neck: -13, over: -0.006 }, { s: 0.5, knee: 42, lean: 30, neck: -8, over: 0.012 }, { s: 0.75, knee: 34, lean: 9, neck: -4, over: 0.02, heel: 3, shrug: -4 }, { s: 0.89, knee: 15, lean: -3, neck: -2, over: 0.05, heel: 16, shrug: 3 }, TOP[3]],
    down: [{ s: 0, knee: 30, lean: 13, neck: -4, over: 0.005, line: 0.05 }, { s: 0.6, knee: 42, lean: 47, neck: -11 }],
    first: 0, T: { lift: 0.45, ext: 1.0833, sit: 1.955, stand: 3.1, go: 3.45, thighs: 4.35, floor: 5, end: 5.2 }, pull: [[0.87, 0.61, 1.05]],
  }),
  // С плинтов в полный присед, штанга возвращается на плинты
  'n169': (fig, log) => clean(fig, log, {
    ...DEEP, from: 0.5, up: FROM_BLOCKS, down: TO_BLOCKS, first: 1.8633, gear: (H) => [BAR, blocks(0.5, H.rows[0].z)],
    T: { lift: 0.4, ext: 0.98, sit: 1.845, stand: 3, go: 3.35, thighs: 4.25, floor: 4.85, end: 5.1 }, pull: [[0.82, 0.69, 1.1]],
  }),
  // С плинтов, гриф принимается в четверти приседа
  'n553': (fig, log) => clean(fig, log, {
    from: 0.5, up: FROM_BLOCKS, down: TO_BLOCKS, first: 1.6, hop: foot(0.19, 0, 21), sink: [66, 9], tail: 2.2, gear: (H) => [BAR, blocks(0.5, H.rows[0].z)],
    T: { lift: 0.4, ext: 0.98, sit: 1.62, stand: 2.4, go: 2.75, thighs: 3.65, floor: 4.25, end: 4.45 }, pull: [[0.82, 0.69, 1.1]], drop: [[0.26, 0.855, -0.7]], high: [[0.22, 1.185, 0.8], [0.48, 1.31, O]],
  }),
  // Толчок в четверть приседа
  'n554': (fig, log) => jerk(fig, log, {
    land: under, catches: { knee: 54, lean: 2, wide: foot(0.18, 0, 18) }, first: 1.55, levels: PRESS,
    T: { s: 0.45, d: 0.87, off: 0.99, x: 1.05, plant: 1.3, lock: 1.45, sit: 1.53, up: 1.8, stand: 2.4, down: 3, rack: 4, end: 4.5 },
  }),
  // Толчок в ножницы
  'n736': (fig, log) => jerk(fig, log, {
    land: lunge, catches: { y: 0.735, lean: 1, front: foot(0.1, 0.33, 6, 8), rear: foot(0.12, -0.56, 5, 4), heel: 46 }, first: 1.62, levels: { ...PRESS, hamstring: 0.3 },
    T: { s: 0.45, d: 0.87, off: 0.99, x: 1.05, plant: 1.36, lock: 1.42, sit: 1.5, up: 1.9, stand: 2.9, down: 3.45, rack: 4.45, end: 4.95 },
  }),
  // Толчок в полный присед: гриф над серединой стоп, руки прямые
  'n741': (fig, log) => jerk(fig, log, {
    half: 0.32, land: under, catches: { knee: 131, lean: 25, wide: foot(0.2, 0, 26), mid: [[1.25, 0.8, -1.25], [1.5, 0.5, -1]] }, path: { tilt: 0.0015, deep: 1 }, high: [[0.23, 1.57, O]], pm: 0.9, tail: 1.9, first: 2, levels: { ...PRESS, gluteus_maximus: 0.8 },
    T: { s: 0.45, d: 0.87, off: 0.99, x: 1.05, plant: 1.3, lock: 1.62, sit: 1.93, up: 2.15, stand: 3.45, down: 3.9, rack: 4.85, end: 5.3 },
  }),
  // Подсед для толчка: штанга с плеч не сходит
  'n370': (fig, log) => dips(fig, log, { T: { s: 0.5, d: 1.15, up: 1.4, x: 1.78, end: 2.5 }, first: 1.25, levels: { quadriceps: 1, gluteus_maximus: 0.5, calves: 0.3 } }),
  // Тяга для взятия: медленно от пола до прямого корпуса, гриф на одном пути вверх и вниз
  'n164': (fig, log) => lifts(fig, log, {
    keys: [{ s: 0, knee: 106, lean: 50, neck: -13, shrug: -6, fwd: 6, over: 0.006, line: 0.05 }, { s: 0.14, knee: 90, lean: 50, neck: -13, over: -0.01 }, { s: 0.3, knee: 68, lean: 50, neck: -13, over: -0.02 }, { s: 0.46, knee: 46, lean: 47, neck: -12, over: -0.008 }, { s: 0.76, knee: 28, lean: 24, neck: -6, shrug: -5, fwd: 4 }, { s: 1, knee: 5, lean: -1, neck: -1, shrug: -5, fwd: 0, over: 0.006 }],
    T: { lift: 0.4, top: 2.2, go: 2.8, floor: 4.7, end: 5 }, first: 0.95, levels: { hamstring: 1, gluteus_maximus: 1, lower_back: 0.9, quadriceps: 0.6, trapezius: 0.5, forearm: 0.35 },
  }),
  // Толчковая тяга: разгон до носков, руки прямые
  'n165': (fig, log) => pulls(fig, log, {
    up: [...FROM_FLOOR.slice(0, -2), { s: 0.9, knee: 17, lean: -3, neck: -2, over: 0.045, heel: 14, shrug: 2 }, { s: 1, knee: 4, lean: -7, neck: -1, over: 0.055, heel: 33, shrug: 18 }], down: [{ s: 0.1, knee: 8, lean: -1, heel: 8, shrug: 2, over: 0.02 }, { s: 0.2, knee: 14, lean: 3, neck: -3, heel: 0, shrug: -4, over: 0.006 }, { s: 0.42, knee: 34, lean: 27, neck: -8 }, ...TO_FLOOR.slice(1)],
    pull: [[0.95, 0.5, 0.8], [1.17, 0.7, 1.2]], T: { lift: 0.3, ext: 1.39, go: 1.6, floor: 3.35, end: 3.6 }, first: 1.45, levels: { quadriceps: 1, hamstring: 0.9, gluteus_maximus: 1, calves: 0.6, trapezius: 0.6, lower_back: 0.55, forearm: 0.35 },
  }),
  // С пола в ножницы
  'n735': (fig, log) => clean(fig, log, {
    up: FROM_FLOOR, down: TO_FLOOR, from: FLOOR, first: 2.1, hop: foot(0.12, 0, 6), tail: 2, high: [[0.21, 1.14, 0.7], [0.42, 1.22, O], [0.58, 1.195, -0.2]],
    T: { lift: 0.3, ext: 1.32, sit: 1.98, stand: 3.15, go: 3.6, thighs: 4.5, floor: 5.5, end: 5.6 }, pull: [[0.95, 0.5, 0.8], [1.17, 0.7, 1.2]], back: [[5, 0.5, -0.68]],
    land: split({ y: 0.62, front: foot(0.11, 0.41, 6, 8), rear: foot(0.12, -0.65, 4, 3), heel: 50, step1: [2.38, 2.7], step2: [2.78, 3.1] }), fit: [3.2],
  }),
};
