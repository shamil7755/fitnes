// Танцевальные шаги: стопы переступают по счёту, вес переходит с ноги на ногу, таз едет за весом, руки движутся в ритме.
//   dancer(fig, log, { T, feet, share, height, … }) — целый повтор: где и когда стоит каждая стопа, на какой ноге вес, как высоко таз;
//   poses(T, [[время, { углы }], …]) — плавный ход любых углов (руки, таз) через заданные позы.
import { V, lerp, rad } from './kit.mjs';
import { Body, SIDES, cm, other } from './body.mjs';
import { FPS, curve, loop } from './jumps-air.mjs';
import { SOFT } from './gait.mjs';
import { LEG, course, footAt, footing, put, reachOf, sway } from './lunge-kit.mjs';

const mod = (t, T) => ((t % T) + T) % T;
/** Плавная кривая по кругу через [[время, число], …]; время может выходить за круг. */
export const ring = (T, knots) => (knots.length < 2 ? () => knots[0][1] : curve(knots.map(([t, ...v]) => [mod(t, T), ...v]), T));
/** То же для набора углов сразу: [[время, { имя: число, … }], …]. */
export function poses(T, list) {
  const own = Object.keys(list[0][1]).map((k) => [k, ring(T, list.map(([t, p]) => [t, p[k]]))]);
  return (t) => Object.fromEntries(own.map(([k, f]) => [k, f(t)]));
}
/** Вторая половина повтора — то же другой стороной: описание одной стороны на весь круг, для другой оно сдвинуто на полкруга. */
export const swap = (T, f) => (t, s) => f(s === 'r' ? t : t + T / 2);
/** Стоянки стопы для другой ноги: то же на полкруга позже и отражённое. */
export const mirrored = (T, stands) => stands.map((p) => ({ ...p, on: p.on + T / 2, off: p.off + T / 2, x: -p.x, ...(p.via ? { via: p.via.map(([t, v]) => [t + T / 2, { ...v, ...(v.x === undefined ? {} : { x: -v.x }) }]) } : {}) }));

const LATE = 0.06, EARLY = 0.06; // с
/**
 * Ход одной стопы. stands — стоянки по порядку: { on, off, x, z, y, yaw } — с какого по какой момент стоит, голеностоп в мире, высота опоры, носок наружу;
 *   touch — только касается носком: пятка всё время поднята на touch °; land — наклон при касании (плюс — на носок, минус — на пятку), leave — при отрыве;
 *   down и up — за сколько секунд стопа ложится и отрывается; lift — насколько перенос к следующей стоянке выше опоры;
 *   via — точки переноса [[время, { x, y, z, tilt }], …] вместо простой дуги.
 */
export function walkway(T, stands) {
  const k = { x: [], y: [], z: [], yaw: [], tilt: [], bend: [] };
  stands.forEach((p, i) => {
    const n = stands[(i + 1) % stands.length], end = p.off, on = i + 1 < stands.length ? n.on : n.on + T, mid = (end + on) / 2, q = { y: 0, z: 0, yaw: 10, ...p }, r = { y: 0, ...n };
    k.y.push([q.on, q.y], [q.off, q.y]);
    // стопа сначала отрывается, потом едет, и приезжает чуть раньше, чем встаёт: иначе она шаркает по полу
    for (const t of [q.on - EARLY, q.off + LATE]) for (const c of ['x', 'z', 'yaw']) k[c].push([t, q[c]]);
    if (p.touch) k.tilt.push([q.on, p.touch], [q.off, p.touch]);
    else k.tilt.push([q.on, p.land ?? 16], [q.on + (p.down ?? 0.14), 0], [q.off - (p.up ?? 0.26), 0], [q.off, p.leave ?? 26]);
    k.bend.push([q.on, 1], [q.off, 1]);
    if (p.via) for (const [t, v] of p.via) for (const [c, w] of Object.entries(v)) k[c].push([t, w]);
    if (!p.via?.some(([, v]) => v.y !== undefined)) k.y.push([mid, Math.max(q.y, r.y) + (p.lift ?? 0.045)]);
    k.bend.push([mid, 0.45]);
  });
  const f = Object.fromEntries(Object.entries(k).map(([c, v]) => [c, ring(T, v)]));
  const down = (t) => stands.some((p) => { const x = mod(t - p.on, T); return x <= p.off - p.on + 1e-6; });
  return (t) => ({ ...Object.fromEntries(Object.entries(f).map(([c, g]) => [c, g(t)])), down: down(t) });
}

/** Когда вес на какой ноге: он переходит на новую опору, как только она встала, и до того, как оторвётся прежняя. Касание носком веса не берёт. */
function carry(T, feet) {
  const out = [];
  for (const s of SIDES) for (const p of feet[s]) {
    if (p.touch) continue;
    const end = Math.min(...feet[other(s)].filter((q) => !q.touch).map((q) => mod(q.off - p.on, T))), k = s === 'r' ? 1 : 0;
    out.push([mod(p.on, T), 1 - k], [mod(p.on + Math.min(end, 0.3), T), k]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

/** Поставить обе стопы по их ходу; колено смотрит туда же, куда носок. */
export function setFeet(b, ways, t) {
  return Object.fromEntries(SIDES.map((s) => {
    const w = ways[s](t), out = s === 'r' ? -w.x : w.x, a = rad(w.yaw), side = s === 'r' ? -1 : 1;
    return [s, { ...put(b, s, footAt(b.fig, { x: out, z: w.z, y: w.y, yaw: w.yaw }, w.tilt, w.bend), V(side * Math.sin(a), 0, Math.cos(a))), ...w }];
  }));
}
/** Плавная линия не выше заданной (числа по кадрам, по кругу): сначала наименьшее в окне ±w кадров, потом дважды среднее по тому же окну. */
function under(list, w) {
  const n = list.length, over = (a, f) => a.map((_, i) => f(Array.from({ length: 2 * w + 1 }, (_, k) => a[(i + k - w + n) % n]))), mean = (a) => a.reduce((x, v) => x + v, 0) / a.length;
  const half = Math.max(1, Math.round(w / 2)), soft = (a) => a.map((_, i) => mean(Array.from({ length: 2 * half + 1 }, (_, k) => a[(i + k - half + n) % n])));
  return soft(soft(over(list, (v) => Math.min(...v))));
}
/** Меньшее из двух, но без излома. */
const less = (a, b, k = 90) => -Math.log(Math.exp(-k * a) + Math.exp(-k * b)) / k;

/**
 * Весь повтор. phases — отрезки для подписей; first — с какого момента начинать показ; feet — { r, l } стоянки стоп;
 * share — [[время, доля веса на правой ноге], …], если вес переходит не сразу, как встала стопа; центр тяжести идёт за ним плавно (rate — см. sway);
 * height(t) — высота таза; soft — насколько согнуто самое прямое колено, °; body(t) → { pitch, yaw, roll, pelvis, spine, neck }; arms(t, s) → углы руки s;
 */
export function dancer(fig, log, { phases, first = 0, feet, share = null, height, soft = 8, body = () => ({}), arms, levels, gear = () => [], rate = 3.4, floors = [0], hold }) {
  const b = new Body(fig, { grip: SOFT }), rhythm = course(phases), T = rhythm.total, ways = { r: walkway(T, feet.r), l: walkway(T, feet.l) };
  const press = (axis) => sway((share ?? carry(T, feet)).map(([t, k]) => { const [r, l] = SIDES.map((s) => { const w = ways[s](t); return axis === 'x' ? w.x : b.arch({ z: w.z, yaw: w.yaw }); }); return [mod(t, T), lerp(l, r, k)]; }), T, rate);
  const cx = press('x'), cz = press('z'), seen = { miss: 0, low: [Infinity, 0], knee: { r: [], l: [] } };
  const L = reachOf(soft), sole = SIDES.map((s) => b.patch('under_' + s, new RegExp(`^(foot|toes)_${s}`)));
  b.hipsAt(V(cx(first), 0.86, cz(first)));
  const N = Math.round(T * FPS), hips = [];
  let level = null; // высота таза по кадрам: сначала сколько позволяют ноги, потом то же без толчков
  const pose = (_, at) => {
    const n = Math.round(at * FPS) % N, t = at + first, p = { pitch: 2, yaw: 0, roll: 0, pelvis: {}, spine: {}, neck: {}, ...body(t) };
    Object.assign(b, p);
    if (arms) for (const s of SIDES) b.setArm(s, arms(t, s));
    let legs;
    for (let i = 0; i < 6; i++) {
      const w = b.world(), h = b.hips(w);
      let y = level?.[n] ?? height(t);
      if (!level) for (const s of SIDES) {
        const k = ways[s](t), f = footAt(fig, { x: s === 'r' ? -k.x : k.x, z: k.z, y: k.y, yaw: k.yaw }, k.tilt, k.bend).p, j = b.joint('thigh_' + s, w), dx = (s === 'r' ? f.x : -f.x) - j.x, dz = f.z - j.z;
        y = less(y, f.y + Math.sqrt(Math.max(0.01, L * L - dx * dx - dz * dz)) - (j.y - h.y));
      }
      hips[n] = y;
      b.shift.y += y - h.y;
      legs = setFeet(b, ways, t);
      const c = b.com();
      if (i < 5) { b.shift.x += cx(t) - c.x; b.shift.z += cz(t) - c.z; }
    }
    legs = setFeet(b, ways, t);
    for (const s of SIDES) { seen.miss = Math.max(seen.miss, legs[s].miss); seen.knee[s][Math.round(at * FPS)] = legs[s].knee; }
    return hold?.(b, t, at);
  };
  for (let i = 0; i < N; i++) pose(0, i / FPS);
  level = under(hips, 4);
  seen.miss = 0;
  const res = loop(b, log, { rhythm, pose: (at) => pose(0, at), levels, gear });
  // подошвы не ниже опоры: на платформе это проверяет clash
  res.frames.forEach(({ world, t }) => sole.forEach((part) => { const P = b.surface(part, world); for (let i = 1; i < P.length; i += 3) if (P[i] < seen.low[0]) seen.low = [P[i], t]; }));
  log(`ниже всего подошва ${(seen.low[0] * 1000).toFixed(1)} мм (${seen.low[1].toFixed(2)} с)${seen.miss > 0.5 ? `, НОГА НЕ ДОСТАЁТ ${seen.miss.toFixed(0)} мм` : ''}`);
  for (const s of SIDES) log(`колено ${s}: ${seen.knee[s].filter((_, i) => i % 5 === 0).map((v) => v.toFixed(0)).join(' ')}`);
  footing(b, res.frames, 0, log, { floors, fps: FPS });
  return res;
}
export { LEG, cm, other };
