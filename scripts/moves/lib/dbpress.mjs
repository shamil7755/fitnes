// Жимы гантелей: рукоять идёт по заданному пути с остановками, одна рука работает, а другая держит своё место.
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo, flip } from './body.mjs';
import { cycle } from './cycle.mjs';
import { fast } from './swings.mjs';
import { step } from './delts-press.mjs';
import { bezier } from './overhead.mjs';
import { palm, take } from './still-press.mjs';
export { bezier, palm, step, take };

/**
 * Работает только правая рука: левая (уже поставленная) остаётся как есть. Возвращает функцию, которая возвращает её лопатку на место:
 * её вызывают в каждом кадре (overhead двигает обе лопатки).
 */
export function solo(b) {
  const own = { ...b.arm.l, quat: b.arm.l.quat.clone() };
  b.mirror = () => b;
  return () => { b.arm.l = { ...own, quat: own.quat.clone() }; };
}

/**
 * Рука s берёт рукоять: w = { p, axis или turn(рука), pole, wrist, k } — всё как для правой руки.
 * firm — вес места рукояти: больше обычного, если остальные пожелания спорят между собой.
 * free — насколько рукоять уступает предплечью (0 — стоит точно вдоль axis, 1 — всегда поперёк предплечья): гантель в руке чуть наклоняется, а запястье не заламывается вбок.
 */
export function arm(b, s, w, { iters = 40, stiff = 1, lim, calm } = {}) {
  const side = (v) => (s === 'r' ? v : flip(v)), p = side(w.p), axis = w.axis && side(w.axis), pole = side(w.pole), free = w.free ?? 0.65;
  const across = (h) => { const f = h.wrist.clone().sub(h.elbow).normalize(); return axis.clone().addScaledVector(f, -free * axis.dot(f)).normalize(); };
  return b.reach(s, (h) => [at(h.hold, p, w.firm), axis ? along(h.dir, free ? across(h) : axis, w.hard ?? 57) : w.turn(h), elbowTo(h, pole, w.k ?? 160)], { wrist: w.wrist ?? -8, stiff, iters, ...(calm ? { calm } : {}), lim: { hand: [-34, 34], ...lim } });
}

/**
 * Дорога по остановкам: legs — [{ ids: [[отрезок, доля времени], …] или id, dur, to, ease }]; to — место, куда рука идёт за это время (без to — стоит),
 * ease — доля пути по доле времени (обычно s5).
 * Возвращает ритм и at(t) → { a, b, k }: между какими местами рука и какую часть времени прошла.
 */
export function route(legs, from) {
  let t = 0, v = from;
  const list = legs.map((l) => { const a = v, t0 = t; t = round(t + l.dur, 1e6); v = l.to ?? v; return { ...l, a, b: v, from: t0, till: t }; }), total = round(t, 1e6), phases = [];
  for (const l of list) {
    let s = l.from;
    for (const [id, share] of typeof l.ids === 'string' || !l.ids ? [[l.ids ?? l.id, 1]] : l.ids) {
      const e = round(s + l.dur * share), last = phases.at(-1);
      if (last && last.id === id && !l.side) last.to = e; else phases.push({ id, ...(l.side ? { side: l.side } : {}), from: round(s), to: e });
      s = e;
    }
  }
  phases.at(-1).to = round(total);
  return { total, phases, u: () => 0, at(time) { const x = ((time % total) + total) % total, l = list.find((q) => x < q.till) ?? list.at(-1); return { a: l.a, b: l.b, k: (x - l.from) / l.dur, ease: l.ease }; } };
}

/** Ровный ход: разгон и торможение только на r времени с каждого края. Так рука не разгоняется посередине пути, если там он круто поворачивает. */
export const cruise = (r = 0.3) => (k) => { const f = (x) => r * (x ** 3 - x ** 4 / 2); return (k < r ? f(k / r) : k > 1 - r ? 1 - r - f((1 - k) / r) : k - r / 2) / (1 - r); };

/**
 * Рукоять идёт по пути way(v) → { p, axis | turn, pole, wrist } между остановками дороги road; скорость вдоль пути ровная, у остановок — разгон и торможение.
 * range — все места пути; body(v, p) ставит тело, girdle(v) → [вперёд, вверх] — лопатки. from — с какого v начать подбор (там рука просто согнута),
 * begin — место запястья от рукояти и разворот предплечья (или несколько на выбор). one — работает одна правая рука. pace — чем меряется пройденный путь: метры рукояти, градусы локтя
 * и метры локтя на единицу. quick — быстрое движение, 30 кадров в секунду. Возвращает то же, что cycle.
 */
export function glide(b, log, { way, body = () => {}, girdle, road, range = [0, 1], from = range[0], begin, levels, gear, grips = 'r', track, stiff = 1, lim, one = false, near, N = 60, pace = [0.3, 60, 0.2], quick = false }) {
  const place = (v, iters) => {
    const w = way(v), [f, u] = girdle(v);
    for (const s of one ? ['r'] : SIDES) Object.assign(b.arm[s], { protraction: f, elevation: u });
    body(v, w.p);
    const r = arm(b, 'r', w, { iters, stiff, lim });
    if (!one) b.mirror('r', ['arm']);
    return { ...r, w };
  };
  const [lo, hi] = range, grid = (i) => lerp(lo, hi, i / N), i0 = Math.round((from - lo) / (hi - lo) * N), w0 = way(grid(i0)), seen = [];
  const put = (a) => { b.arm.r = { ...a, quat: a.quat.clone() }; if (!one) b.mirror('r', ['arm']); };
  let first, least = Infinity;
  for (const twist of [begin.twist].flat()) { // кисть может взяться за рукоять не той стороной: если разворотов несколько, остаётся лучший
    body(grid(i0), w0.p);
    b.aimAt('r', w0.p.clone().add(begin.wrist), w0.pole, twist);
    if (!one) b.mirror('r', ['arm']);
    let e;
    for (let i = 0; i < 4; i++) e = place(grid(i0), 150).error;
    if (e < least) { least = e; first = b.arm.r; }
  }
  for (const go of [1, -1]) {
    put(first);
    for (let i = i0; i >= 0 && i <= N; i += go) { const { error } = place(grid(i), 80), h = b.hand('r'); seen[i] = { v: grid(i), error, h, elbow: b.arm.r.elbow, arm: b.arm.r, text: b.text() }; }
  }
  // сколько пройдено к каждому месту пути — по рукояти, локтю и сгибу локтя
  const table = [[lo, 0]];
  for (let i = 1; i <= N; i++) { const p = seen[i - 1], q = seen[i]; table.push([q.v, table[i - 1][1] + Math.hypot(q.h.hold.distanceTo(p.h.hold) / pace[0], (q.elbow - p.elbow) / pace[1], q.h.elbow.distanceTo(p.h.elbow) / pace[2])]); }
  for (let i = 0; i <= N; i += N / 10) { const { v, h, error, text } = seen[Math.round(i)]; log(`  v ${v.toFixed(2)}: рукоять ${h.hold.toArray().map(cm).join(' ')} (от плеча ${h.hold.clone().sub(h.shoulder).toArray().map(cm).join(' ')}), локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${error.toFixed(1)}, ${text}`); }
  log(`самая большая ошибка подбора ${Math.max(...seen.map((s) => s.error)).toFixed(1)}`);
  const find = (x, i, j) => { const n = Math.min(N, Math.max(1, table.findIndex((e) => e[i] >= x - 1e-9))), a = table[n - 1], c = table[n]; return a[j] + (c[j] - a[j]) * Math.min(1, Math.max(0, (x - a[i]) / (c[i] - a[i] || 1))); };
  const where = (t) => { const { a, b: z, k, ease = s5 } = road.at(t); return a === z ? a : find(lerp(find(a, 0, 1), find(z, 0, 1), ease(k)), 1, 0); };
  put(seen[Math.round((where(0) - lo) / (hi - lo) * N)].arm);
  const res = (quick ? fast : cycle)(b, log, { rhythm: road, levels, gear, grips, pose: (_, t) => { const v = where(t), { w } = place(v, 40); return { at: { r: w.p }, tracks: track?.(v, w.p, t) }; } });
  near?.(res, where);
  return res;
}

/** Насколько гантель (рукоять с половиной длины half и радиусом r вдоль неё) не достаёт до участка тела, м. */
export function clearance(b, res, part, half = 0.138, r = 0.058) {
  let low = Infinity, when = 0;
  res.frames.forEach((f, i) => {
    const g = res.extra.grip[i], h = b.hand('r', f.world), P = b.surface(part, f.world), d = h.dir.clone().normalize(), v = V(0, 0, 0), c = V(g[0], g[1], g[2]);
    for (let k = 0; k < P.length; k += 3) { v.set(P[k], P[k + 1], P[k + 2]).sub(c); const x = v.dot(d); v.addScaledVector(d, -Math.max(-half, Math.min(half, x))); const m = v.length() - r; if (m < low) { low = m; when = f.t; } }
  });
  return `${cm(low)} см (${when.toFixed(2)} с)`;
}
export { rad };
