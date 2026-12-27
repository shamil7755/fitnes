// Грудь на блоках, когда руки живут по-своему: по очереди, на разных роликах, одна работает, а другая держится за опору.
import { V, deg, lerp, rad, round } from './kit.mjs';
import { Y, along, at, cm, elbowTo, flip, toLine } from './body.mjs';
import { cycle } from './cycle.mjs';

const OFF = 0.009, HOOK = 0.262; // те же размеры, что у рукояти кроссовера (cablefly.ts)
const mirrored = (s, v) => (s === 'r' ? v : flip(v));

/** Точка машины cabduo в мире: x — от середины между башнями, y, z — перед стойками. */
export const onDuo = ({ at: [x, z], turn }, p) => p.clone().applyAxisAngle(Y, rad(turn)).add(V(x, 0, z));

/**
 * Руки на тросах, каждая сама по себе. sides — { r, l } или только одна: { way, wheel, shoulders, wrist, stiff, firm, fore, lim }.
 * way(u, sh) — то же, что в cables (lib/cablefly.mjs), всегда в координатах правой стороны; sh — плечевой сустав. wheel — ролик в мире. u у каждой стороны свой: rhythm.u(t, s).
 * firm — насколько строго рукоять смотрит вдоль axis, fore — насколько строго она стоит поперёк предплечья (поперёк троса — всегда).
 * body(u) — что делает корпус, near — к каким частям тела мерить расстояние от троса. mirror — левая рука повторяет правую. gear(rope, frames) — снаряды: rope — самая короткая длина троса у каждой руки.
 */
export function tugs(b, log, { sides, rhythm, levels, gear, body, mirror = false, near = /^(spine|scapula|clavicle|pelvis|neck|head|upper_arm|forearm|radius|thigh)/, tracks }) {
  const list = Object.keys(sides), R = {}, sh = {}, last = {};
  const girdle = (s, u) => { const [a, c] = sides[s].shoulders; Object.assign(b.arm[s], { protraction: lerp(a.protraction, c.protraction, u), elevation: lerp(a.elevation, c.elevation, u) }); };
  body?.(0.5);
  for (const s of list) { girdle(s, 0.5); sh[s] = mirrored(s, b.joint('upper_arm_' + s)); R[s] = 0.56; }
  const goal = (s, u, r) => { const w = sides[s].way(u, sh[s]); return { elbow: w.elbow, p: mirrored(s, w.p ?? sh[s].clone().addScaledVector(w.dir, r)), pole: mirrored(s, w.pole), axis: mirrored(s, w.axis) }; };
  const place = (s, u, iters = 40, hold) => {
    const { wheel, wrist = -4, stiff = 1, firm = 6, fore = 40, lim } = sides[s];
    girdle(s, u);
    const res = b.reach(s, (h, [r]) => {
      const g = goal(s, u, r), c = wheel.clone().sub(g.p).normalize(), f = g.p.clone().sub(h.elbow).normalize();
      return [at(h.hold, g.p), g.elbow === undefined ? 0 : (h.a.elbow - g.elbow) * 2, elbowTo(h, g.pole, 200), h.dir.dot(c) * 57, h.dir.dot(f) * fore, along(h.dir, g.axis, hold ?? firm)];
    }, { extra: [[R[s], 0.3, 0.72]], wrist, stiff, iters, lim: { hand: [-32, 32], ...lim } });
    R[s] = res.extra[0];
    const { p } = goal(s, u, R[s]);
    last[s] = { p, error: res.error };
    return p;
  };
  // начало: рука согнута на полпути, ладонь пробуется с трёх сторон, потом шаг за шагом к началу повтора
  const u0 = {};
  for (const s of list) {
    let best = Infinity, keep;
    for (const twist of [60, 0, -60]) {
      const g = goal(s, 0.5, 0.5);
      b.aimAt(s, g.p.clone().lerp(b.joint('upper_arm_' + s), 0.16), g.pole, twist); R[s] = 0.56;
      for (const k of [90, 40, 15, undefined]) place(s, 0.5, 200, k);
      if (last[s].error < best) { best = last[s].error; keep = { arm: { ...b.arm[s] }, r: R[s] }; }
    }
    b.arm[s] = keep.arm; R[s] = keep.r;
    u0[s] = rhythm.u(0, s);
    for (let k = 1; k <= 12; k++) { const u = lerp(0.5, u0[s], k / 12); if (list.length < 2) body?.(u); place(s, u, 120); }
  }
  const skin = b.patch('near cable', near), ropes = Object.fromEntries(list.map((s) => [s, Infinity])), gap = Object.fromEntries(list.map((s) => [s, { d: Infinity }]));
  /** Конец троса: рукоять стоит поперёк него, скоба смотрит на ролик. */
  const hook = (s, h) => { const y = sides[s].wheel.clone().sub(h.hold); y.addScaledVector(h.dir, -y.dot(h.dir)).normalize(); return h.hold.clone().addScaledVector(h.dir, OFF).addScaledVector(y, HOOK); };
  const res = cycle(b, log, {
    rhythm, levels, grips: list.length > 1 ? 'rl' : list[0], gear: () => [],
    pose: (_, t) => {
      const ends = {};
      if (body) body(rhythm.u(t, list[0]), t);
      for (const s of list) ends[s] = place(s, rhythm.u(t, s));
      if (mirror) { b.mirror('r', ['arm']); ends.l = flip(ends.r); }
      const world = b.world(), P = b.surface(skin, world);
      for (const s of list) {
        const end = hook(s, b.hand(s, world)), g = toLine(P, end, sides[s].wheel);
        ropes[s] = Math.min(ropes[s], ends[s].distanceTo(sides[s].wheel));
        if (g.gap < gap[s].d) gap[s] = { d: g.gap, t, where: g.where };
      }
      return { at: ends, tracks: tracks?.(t) };
    },
  });
  for (const s of list) {
    log(`рука ${s}: трос ближе всего к телу ${cm(gap[s].d)} см на ${gap[s].t.toFixed(2)} с у точки ${gap[s].where.toArray().map(cm).join(' ')}`);
    for (let i = 0; i <= 10; i++) place(s, lerp(rhythm.u(rhythm.total - 1 / 15, s), 0, i / 10));
    for (const k of [0, 0.5, 1]) {
      for (let i = 0; i < 5; i++) { const u = k ? k - 0.4 + i * 0.1 : 0; if (list.length < 2) body?.(u); place(s, u, 60); }
      const h = b.hand(s), f = h.wrist.clone().sub(h.elbow).normalize(), c = sides[s].wheel.clone().sub(h.hold).normalize();
      log(`u ${k} ${s}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ось ${h.dir.toArray().map((v) => v.toFixed(2)).join(' ')}, к предплечью ${(180 - deg(f.angleTo(c))).toFixed(0)}°, ошибка ${last[s].error.toFixed(1)}, ${b.text(s)}`);
    }
  }
  res.extra.gear = gear(Object.fromEntries(list.map((s) => [s, round(ropes[s])])), res.frames);
  return res;
}

/**
 * Натянутая резинка от кулака за спину: самый короткий путь от точки p до точки b, который обходит кожу снаружи (со стороны −x).
 * points — всё, что она может задеть (Float32Array xyz); far(v) — на сколько ось резинки должна быть дальше этой точки, null — точку не считать. Возвращает ломаную от p до b.
 */
export function around(p, b, points, far) {
  const u = b.clone().sub(p), L = u.length(), n = u.normalize().clone().cross(V(1, 0, 0)).normalize(), out = n.clone().cross(u).normalize(), v = V(0, 0, 0);
  if (out.x > 0) out.negate();
  const flat = [[0, 0]];
  for (let i = 0; i < points.length; i += 3) {
    v.set(points[i], points[i + 1], points[i + 2]);
    const r = far(v);
    if (r === null) continue;
    v.sub(p);
    if (Math.abs(v.dot(n)) > 0.012) continue;
    const s = v.dot(u), h = v.dot(out) + r;
    if (s > 0 && s < L && h > 0) flat.push([s, h]);
  }
  flat.push([L, 0]);
  flat.sort((a, c) => a[0] - c[0] || a[1] - c[1]);
  const hull = [];
  for (const q of flat) {
    while (hull.length > 1) { const a = hull.at(-2), c = hull.at(-1); if ((c[0] - a[0]) * (q[1] - a[1]) - (c[1] - a[1]) * (q[0] - a[0]) < 0) break; hull.pop(); }
    hull.push(q);
  }
  return hull.map(([s, h]) => p.clone().addScaledVector(u, s).addScaledVector(out, h));
}
/** Ломаная из n точек вместо произвольной: там, где путь гнётся, точки стоят чаще. from — сколько пропустить от начала, м. */
export function spread(path, n, { from = 0, turn = 0.25 } = {}) {
  const pts = [path[0]], w = [0];
  // сначала мелкий шаг, чтобы изгиб в вершине тоже можно было поделить
  for (let i = 1; i < path.length; i++) { const m = Math.max(1, Math.ceil(path[i].distanceTo(path[i - 1]) / 0.01)); for (let k = 1; k <= m; k++) pts.push(path[i - 1].clone().lerp(path[i], k / m)); }
  let run = 0;
  const own = [];
  pts.forEach((p, i) => { if (i) run += p.distanceTo(pts[i - 1]); own.push(run); });
  const first = own.findIndex((s) => s >= from - 1e-6), cut = pts.slice(first);
  if (own[first] - from > 1e-4) cut[0] = pts[first].clone().lerp(pts[first - 1], (own[first] - from) / (own[first] - own[first - 1]));
  for (let i = 1; i < cut.length; i++) {
    const a = cut[i].clone().sub(cut[i - 1]), c = i + 1 < cut.length ? cut[i + 1].clone().sub(cut[i]) : a;
    w.push(w.at(-1) + a.length() + turn * a.angleTo(c));
  }
  return Array.from({ length: n }, (_, k) => {
    const x = (w.at(-1) * k) / (n - 1), j = Math.max(1, w.findIndex((v) => v >= x - 1e-9));
    return cut[j - 1].clone().lerp(cut[j], (x - w[j - 1]) / Math.max(1e-9, w[j] - w[j - 1]));
  });
}
export const lengthOf = (path) => path.reduce((s, p, i) => (i ? s + p.distanceTo(path[i - 1]) : 0), 0);
