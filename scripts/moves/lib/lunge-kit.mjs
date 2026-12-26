// Выпады и шаги: стопа стоит, перекатывается или перешагивает по дуге; руки с гантелями висят отвесно; таз ведёт путь.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { SIDES, Y, Z, cm, flip, flipQ, other, sign, spin } from './body.mjs';
import { elbowOnly, kneeling, square } from './base.mjs';

// ---------- плавный ход ----------
/** Система линейных уравнений (метод Гаусса с выбором строки). */
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) { if (r === c || !M[r][c]) continue; const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
/**
 * Самая плавная кривая через точки [[момент, значение], …]: многочлены пятой степени без изломов скорости и ускорения,
 * в начале и в конце — покой. Так двигается человек: разгон, проход через середину, остановка. Вне отрезка — крайнее значение.
 * ends — [[скорость, ускорение] в начале, то же в конце], если кривая продолжает другое движение.
 */
export function flow(points, ends = [[0, 0], [0, 0]]) {
  const n = points.length - 1, A = [], b = [], N = 6 * n;
  // k-я производная t^p при t = x
  const d = (p, k, x) => { let c = 1; for (let i = 0; i < k; i++) c *= p - i; return p < k ? 0 : c * x ** (p - k); };
  const row = (parts, v) => { const r = new Array(N).fill(0); for (const [seg, k, x, w] of parts) for (let p = 0; p < 6; p++) r[seg * 6 + p] += w * d(p, k, x); A.push(r); b.push(v); };
  const h = points.slice(1).map((p, i) => p[0] - points[i][0]);
  for (let i = 0; i < n; i++) { row([[i, 0, 0, 1]], points[i][1]); row([[i, 0, h[i], 1]], points[i + 1][1]); }
  for (let i = 1; i < n; i++) for (let k = 1; k <= 4; k++) row([[i - 1, k, h[i - 1], 1], [i, k, 0, -1]], 0);
  for (const k of [1, 2]) { row([[0, k, 0, 1]], ends[0][k - 1]); row([[n - 1, k, h[n - 1], 1]], ends[1][k - 1]); }
  const c = solve(A, b);
  return (t) => {
    if (t <= points[0][0]) return points[0][1];
    if (t >= points[n][0]) return points[n][1];
    let i = 0;
    while (t > points[i + 1][0]) i++;
    const x = t - points[i][0];
    let v = 0;
    for (let p = 5; p >= 0; p--) v = v * x + c[i * 6 + p];
    return v;
  };
}
/**
 * Как ходит центр тяжести, если известно, куда человек давит на пол: points — [[время, место], …] за цикл total, между точками — прямая.
 * Тело — перевёрнутый маятник: оно уходит от точки опоры тем быстрее, чем дальше от неё, поэтому центр тяжести — опора, размытая
 * с обеих сторон во времени. rate — 1/с: 3,3 — как в жизни, меньше — тот же шаг в замедленном показе.
 */
export function sway(points, total, rate = 3.3) {
  const N = 1600, h = total / N, a = rate * h, q = Math.exp(-a), p = [...points].sort((x, y) => x[0] - y[0]), ring = [[p.at(-1)[0] - total, p.at(-1)[1]], ...p, [p[0][0] + total, p[0][1]]];
  const src = Array.from({ length: N }, (_, i) => { const t = i * h, j = Math.max(1, ring.findIndex((r) => r[0] >= t)), [t0, v0] = ring[j - 1], [t1, v1] = ring[j]; return t1 - t0 < 1e-9 ? v1 : v0 + (v1 - v0) * (t - t0) / (t1 - t0); });
  // двусторонняя экспонента — два прохода: вперёд и назад по кругу
  const pass = (list) => { let s = list.reduce((m, v) => m + v, 0) / N; const out = []; for (let lap = 0; lap < 3; lap++) for (let i = 0; i < N; i++) { s = s * q + list[i] * (1 - q); out[i] = s; } return out; };
  const f = pass(src), b = pass([...src].reverse()).reverse(), out = f.map((v, i) => (v + b[i]) / 2);
  return (t) => {
    const x = ((((t / h) % N) + N) % N), i = Math.floor(x), k = x - i, [p0, p1, p2, p3] = [-1, 0, 1, 2].map((d) => out[(i + d + N) % N]);
    return p1 + (k / 2) * (p2 - p0 + k * (2 * p0 - 5 * p1 + 4 * p2 - p3 + k * (3 * (p1 - p2) + p3 - p0)));
  };
}

/** Корень делением пополам: f монотонна между a и b. Надёжнее секущих там, где f — расстояние до кожи. */
export function halve(f, a, b, steps = 24) {
  const up = f(a) < f(b);
  for (let i = 0; i < steps; i++) { const m = (a + b) / 2; if ((f(m) > 0) === up) b = m; else a = m; }
  f((a + b) / 2);
  return (a + b) / 2;
}
/** Мост между двумя движениями: до a — f(t), после b — тоже f(t), а между ними плавно через точки via; место, скорость и ускорение на стыках совпадают. */
function bridge(f, a, b, via = []) {
  const h = 5e-3, end = (t, s) => { const [p, q, r] = [0, 1, 2].map((i) => f(t + s * i * h)); return [((-3 * p + 4 * q - r) / (2 * h)) * s, (p - 2 * q + r) / (h * h)]; };
  return flow([[a, f(a)], ...via.map(([x, v]) => [a + x * (b - a), v]), [b, f(b)]], [end(a, -1), end(b, 1)]);
}

/**
 * Отрезки повтора без сглаживания: find(t) → { id, side, x }, x — доля отрезка 0…1; плавность задаёт само движение.
 * down(t) — доля пути вниз: 0 — наверху, 1 — внизу.
 */
export function course(list) {
  let from = 0;
  const phases = list.map(({ id, dur, side }) => ({ id, ...(side ? { side } : {}), from: round(from), to: round(from += dur) })), total = round(from);
  const find = (t) => { const x = ((t % total) + total) % total, p = phases.find((k) => x < k.to - 1e-9) ?? phases.at(-1); return { id: p.id, side: p.side, x: (x - p.from) / (p.to - p.from) }; };
  const down = (t) => { const { id, x } = find(t); return id === 'down' ? x : id === 'touch' ? 1 : id === 'up' ? 1 - x : 0; };
  return { total, phases, find, down, u: (t) => 1 - down(t) };
}
/** Поочерёдное упражнение: phases — повтор одной стороны, first — кто начинает, потом то же делает другая; отрезок с next уже относится к следующей. */
export function turns(phases, first = 'l') {
  return course([first, other(first)].flatMap((s) => phases.map((p) => ({ ...p, side: p.next ? other(s) : s }))));
}
/** Точки [[доля пути, значение], …] на отрезках down и up (там — задом наперёд) → [[время, значение], …] для sway; own(side) — множитель стороны. */
export const along = (rhythm, points, own = () => 1) => rhythm.phases.flatMap(({ id, side, from, to }) => (id === 'down' || id === 'up' ? points.map(([k, v]) => [id === 'down' ? from + k * (to - from) : to - k * (to - from), v * own(side)]) : []));

// ---------- ноги ----------
export const LEG = { up: 0.4223, low: 0.3995, long: 0.8219 };
/** От тазобедренного сустава до голеностопа, если колено согнуто на k °. */
export const reachOf = (k) => Math.sqrt(LEG.up ** 2 + LEG.low ** 2 + 2 * LEG.up * LEG.low * Math.cos(rad(k)));
/**
 * Где на пути path(t), t = 0…1, до точки a ровно d: путь идёт от a дальше или ближе, но без возвратов. Так таз едет по своей линии,
 * а колено гнётся равномерно (если вести равномерно сам таз, прямая нога в начале сгибается рывком).
 */
export function onPath(path, a, d) {
  let lo = 0, hi = 1;
  const far = path(0).distanceTo(a) > path(1).distanceTo(a);
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if ((path(m).distanceTo(a) > d) === far) lo = m; else hi = m; }
  return path((lo + hi) / 2);
}

/** Нагрузка на ноги: { quads, glute, medius, hams, inner, calf } — 0…1; s — работает одна нога. Икры — без голени спереди и стопы. */
export function legLevels({ quads, glute, medius, hams, inner, calf }, s = '') {
  const set = (names, v) => (v ? names.map((n) => [s ? `${n}@${s}` : n, v]) : []);
  return Object.fromEntries([
    ...set(['quadriceps'], quads), ...set(['gluteus_maximus'], glute), ...set(['gluteus_medius'], medius), ...set(['hamstring'], hams), ...set(['abductors'], inner),
    ...set(['gastrocnemius_medial', 'gastrocnemius_lateral', 'soleus'], calf),
  ]);
}

// ---------- руки ----------
/**
 * Руки с гантелями висят отвесно: плечо отведено на side и чуть подано назад (fore), предплечье — вперёд, кисть под плечом.
 * bend — угол между плечом и предплечьем: у прямой руки фигуры он уже 13°. Стороны считаются отдельно: корпус может стоять несимметрично.
 * Гантель лежит в кисти ровно, передний конец чуть повёрнут внутрь (inward). first — поставить руки с нуля.
 */
export function hangArms(b, { side = 0.2, fore = -0.13, bend = 18, twist = 4, inward = 0.08 } = {}, first = false) {
  let worst = 0;
  for (const s of SIDES) {
    const u = V(sign(s) * side, -1, fore).normalize(), set = { u, m: square(u, Z), bend, twist, axis: V(sign(s) * inward, 0, -1).normalize() };
    if (first) b.aim(s, set);
    worst = Math.max(worst, elbowOnly(b, s, set).error);
  }
  return worst;
}
/** Гантели — тоже груз: доля массы тела у каждой. */
export const loads = (b, kg, world, body = 72) => SIDES.map((s) => [kg / body, b.hand(s, world).hold]);

// ---------- стопы ----------
/** Правая стопа в покое: насколько развёрнута наружу, голеностоп над подошвой, основание пальцев от голеностопа. */
function soleOf(fig) {
  if (fig._soleKit) return fig._soleKit;
  const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r'), part = fig.select(/^(foot|toes)_r/, (p, n) => n[1] < -0.5);
  let low = Infinity;
  for (const v of part.ids) low = Math.min(low, fig.rest.P[v * 3 + 1]);
  return (fig._soleKit = { yaw: Math.atan2(a.x - t.x, t.z - a.z) * 180 / Math.PI, lift: a.y - low, ball: V(t.x - a.x, low - a.y, t.z - a.z) });
}
const HEEL = { back: 0.018, r: 0.03 }; // середина круглой пятки: позади голеностопа, радиус

/**
 * Стопа (правая; для левой отражается в put) у места { x, z, y, yaw }: tilt > 0 — пятка поднята, стоит на подушечке; tilt < 0 — поднят носок, стоит на пятке.
 * Возвращает голеностоп p, поворот q и поворот пальцев toes; bend — какую долю подъёма пятки отыгрывают пальцы (1 — лежат на полу).
 */
export function footAt(fig, { x, z, y = 0, yaw = 8, sink = 0.002 }, tilt = 0, bend = 1) {
  const sole = soleOf(fig), flat = spin(Y, sole.yaw - yaw), dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), axis = Y.clone().cross(dir).normalize();
  const p = V(0, sole.lift - sink, 0), r = new THREE.Quaternion().setFromAxisAngle(axis, rad(tilt)), q = r.clone().multiply(flat);
  if (tilt > 0) { const b = sole.ball.clone().applyQuaternion(flat).add(p); p.sub(b).applyQuaternion(r).add(b); }
  if (tilt < 0) { // пятка круглая: перекатывается по полу без скольжения
    const c = V(0, HEEL.r - sink, 0).addScaledVector(dir, -HEEL.back);
    p.sub(c).applyQuaternion(r).add(c).addScaledVector(dir, HEEL.r * rad(tilt));
  }
  const toes = new THREE.Quaternion().setFromAxisAngle(axis, rad(tilt - Math.max(0, tilt) * bend)).multiply(flat);
  return { p: p.add(V(-x, y, z)), q, toes };
}
/** Поставить ногу s по описанию footAt; колено по умолчанию смотрит туда же, куда носок. */
export function put(b, s, { p, q, toes }, pole) {
  const side = (v) => (s === 'r' ? v.clone() : flip(v)), sideQ = (k) => (s === 'r' ? k : flipQ(k));
  return b.legTo(s, { p: side(p), q: sideQ(q), pole: pole ?? V(0, 0, 1), toes: toes ? sideQ(toes) : null });
}

/** Углы ноги, если от тазобедренного сустава до голеностопа w: [колено, вперёд, вбок], °. И обратно. */
const toLeg = (w) => { const r = w.length(); return [deg(Math.acos(Math.min(1, Math.max(-1, (r * r - LEG.up ** 2 - LEG.low ** 2) / (2 * LEG.up * LEG.low))))), deg(Math.atan2(w.z, -w.y)), deg(Math.asin(w.x / r))]; };
const fromLeg = ([knee, fore, side]) => V(Math.sin(rad(side)), -Math.cos(rad(side)) * Math.cos(rad(fore)), Math.cos(rad(side)) * Math.sin(rad(fore))).multiplyScalar(reachOf(knee));

/**
 * Шаг: стопа стоит в from, поднимает пятку, отрывается носком, переносится и встаёт в to; всё — функции доли пути k = 0…1.
 * tilt(k) — наклон стопы (плюс — пятка выше), air — [отрыв, касание]: до отрыва стопа перекатывается на подушечке, после касания — на пятке
 * (или на подушечке, если tilt в этот момент положительный). Стыки гладкие: стопа не дёргается и не скользит.
 * Перенос — двумя способами. С hip(k) — где тазобедренный сустав (для правой ноги): нога качается от бедра, колено проходит через knee: [[доля полёта, °], …].
 * Без hip стопа летит по дуге: lift — насколько дуга выше прямого пути, м, peak — в какой доле полёта она выше всего;
 * via — { x, y, z }: через какие точки [[доля полёта, м], …] провести голеностоп (для правой ноги).
 */
export function stride(fig, { from, to, tilt, air: [off, on], lift = 0.05, peak = 0.5, via = {}, hip = null, knee = [[0.4, 65], [0.86, 15]] }) {
  const stay = (k) => footAt(fig, k < (off + on) / 2 ? from : to, tilt(k)).p, by = hip ? (k) => toLeg(stay(k).sub(hip(k))) : (k) => stay(k).toArray();
  const way = [0, 1, 2].map((i) => bridge((k) => by(k)[i], off, on, hip ? (i ? [] : knee) : via['xyz'[i]])), n = 2 * (1 - peak) / peak;
  return (k) => {
    if (k <= off || k >= on) return { ...footAt(fig, k <= off ? from : to, tilt(k)), ground: true };
    const x = (k - off) / (on - off), yaw = lerp(from.yaw ?? 8, to.yaw ?? 8, x * x * (3 - 2 * x)), at = way.map((v) => v(k));
    // пальцы, согнутые об пол, в воздухе выпрямляются
    const near = tilt(on) > 0 ? Math.min(1, Math.max(0, 1 - (1 - x) * 2.5)) : 0, w = Math.max(Math.max(0, 1 - x * 2.5), near), f = footAt(fig, { x: 0, z: 0, yaw }, tilt(k), w * w * (3 - 2 * w));
    const p = hip ? fromLeg(at).add(hip(k)) : V(...at).add(V(0, lift * (x / peak) ** 2 * ((1 - x) / (1 - peak)) ** n, 0));
    return { ...f, p, ground: false };
  };
}

/**
 * Стопа лежит подъёмом на мягкой опоре высотой top позади человека: пальцы смотрят назад и остаются на месте (x, z — основание пальцев),
 * drop — на сколько ° пальцы ниже пятки, curl — наклон самих пальцев; колено (pole) смотрит вниз-вперёд. Нога считается точно; высота подбирается, пока подъём не вдавится на sink.
 */
export function instep(b, s, { x, z, top, drop, curl = 8, sink = 0.015, pole = V(0, -1, 0.35) }) {
  const side = (v) => (s === 'r' ? v : flip(v)), sideQ = (q) => (s === 'r' ? q : flipQ(q)), { rig, fig } = b;
  const q = kneeling(fig, drop), toes = kneeling(fig, curl), ball = rig.joints[b.id('toes_r')].offset.clone().applyQuaternion(q), part = b.patch('instep_' + s, new RegExp(`^(foot|toes)_${s}`), undefined, 0.8);
  let y = top + 0.03, r;
  for (let i = 0; i < 4; i++) {
    r = b.legTo(s, { p: side(V(-x, y, z).sub(ball)), q: sideQ(q), pole, toes: sideQ(toes) });
    y -= b.gap(part, Y, top - sink);
  }
  return r;
}

// ---------- проверка ----------
/** Насколько точка (x, z) снаружи выпуклой оболочки точек, м (внутри — 0). */
function outside(pts, x, z) {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  const h = [...half(s), ...half([...s].reverse())];
  let inside = true, best = Infinity;
  h.forEach((a, i) => {
    const b = h[(i + 1) % h.length], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / l));
    if (dx * (z - a[1]) - dz * (x - a[0]) < 0) inside = false;
    best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  });
  return inside ? 0 : best;
}
/**
 * Равновесие и следы стоп за весь повтор: floor(i) — высоты опор у стоп в кадре i. Печатает, насколько центр тяжести выходит за опору
 * (в шаге это нормально: тело падает на переднюю ногу), выходит ли с учётом разгона и торможения и не скользят ли стоящие стопы.
 */
export function footing(b, frames, kg, log, { floors = [0], fps = 15, load } = {}) {
  const { fig } = b, n = frames.length, soles = SIDES.map((s) => b.patch('sole_' + s, new RegExp(`^(foot|toes)_${s}`), (p, k) => k[1] < -0.3));
  const rows = frames.map(({ world, t }) => {
    const touch = soles.map((part) => { const { P } = fig.surface(world, part), on = new Map(); for (let v = 0; v < P.length; v += 3) if (floors.some((y) => Math.abs(P[v + 1] - y) < 0.004)) on.set(v, [P[v], P[v + 2]]); return on; });
    return { t, touch, c: b.com(load ? load(world) : loads(b, kg, world), world) };
  });
  const bad = { rest: [0, 0], go: [0, 0], slide: [0, 0] }, lost = [];
  rows.forEach((r, i) => {
    const p = rows[(i + n - 1) % n], q = rows[(i + 1) % n], acc = p.c.clone().addScaledVector(r.c, -2).add(q.c).multiplyScalar(fps * fps), k = r.c.y / (9.81 + acc.y), pts = r.touch.flatMap((m) => [...m.values()]);
    if (pts.length > 2) for (const [key, x, z] of [['rest', r.c.x, r.c.z], ['go', r.c.x - k * acc.x, r.c.z - k * acc.z]]) { const d = outside(pts, x, z); if (d > bad[key][0]) bad[key] = [d, r.t]; } else lost.push(r.t.toFixed(2));
    r.touch.forEach((m, s) => { for (const [v, a] of m) { const c = q.touch[s].get(v); if (c) { const d = Math.hypot(a[0] - c[0], a[1] - c[1]); if (d > bad.slide[0]) bad.slide = [d, r.t]; } } });
  });
  if (lost.length) log(`ни одна стопа не стоит: ${lost.length} кадров, с ${lost[0]} с`);
  log(`равновесие: центр тяжести за опорой до ${cm(bad.rest[0])} см (в ${bad.rest[1].toFixed(2)} с), с учётом разгона до ${cm(bad.go[0])} см (в ${bad.go[1].toFixed(2)} с); стоящая стопа скользит до ${(bad.slide[0] * 1000).toFixed(1)} мм за кадр (в ${bad.slide[1].toFixed(2)} с)`);
}
