// Тяга «ренегат»: планка на двух снарядах, руки тянут по очереди; между тягами может быть отжимание.
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo, flip, flipQ } from './body.mjs';
import { cycle } from './cycle.mjs';
import { DOWN, lowest, tiptoe } from './prone.mjs';
import { onToes } from './pushups.mjs';
import { axisOf, curve } from './row.mjs';
import { root } from './solve.mjs';
import { held } from './cablats1.mjs';

/**
 * seq — отрезки цикла по порядку: [{ id, dur, side? }]. Тяга: pull, hold, lower (side — рука), отжимание: down, touch, up, остальное — паузы в планке; id отрезков — как в подписях.
 * y — ось рукояти над полом, r — её радиус, hand и foot — кисть и стопа от середины; near — рукоять у корпуса [от середины, место от плеч до таза, вверх, вперёд].
 * sway — на сколько тело уходит над опорную руку, м, roll — на сколько ° поворачивается грудь; dip — сколько от груди до пола внизу отжимания, tuck — локоть к корпусу, °; mass — вес снаряда в долях веса тела.
 */
export function renegade(fig, log, { seq, y, r, hand = 0.16, foot = 0.36, near: [x, k, up, fwd] = [-0.25, 0.56, 0.02, 0.02], mid = [0.55, -0.02], sway = 0.065, roll = 4, dip = 0.15, tuck = 48, arm: long = 0.565, mass = 0.16, levels, gear }) {
  const b = new Body(fig, held(fig, log, r, 6)), legs = onToes(b, { floor: 0, x: foot, sole: [62, 62] }), toe = tiptoe(fig, { x: foot }), own = (s, v) => (s === 'r' ? v.clone() : flip(v));
  const LEG = 0.8208, slack = 0.8218 - Math.sqrt(0.8218 ** 2 - (foot - 0.087) ** 2); // почти прямая нога; ноги шире таза, поэтому тело ближе к стопам
  /** Нога прямая, подушечка стопы на месте: стопа перекатывается на носке, пока голеностоп не окажется на нужном расстоянии. */
  const leg = (s) => {
    const hip = own(s, b.joint('thigh_' + s)), far = (a) => toe.on(a).p.distanceTo(hip) - LEG;
    let lo = 40, hi = 86;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (far(m) > 0) lo = m; else hi = m; }
    const t = toe.on(hi);
    return { lift: hi, ...b.legTo(s, s === 'r' ? { ...t, pole: DOWN } : { p: flip(t.p), q: flipQ(t.q), toes: flipQ(t.toes), pole: DOWN }) };
  };
  b.spine = { flexion: [-1, -2, -1, 0, 1] }; b.neck = { flexion: -5 };
  const chest = b.patch('chest', /^(spine|scapula|clavicle|pelvis)/, (_, n) => n[2] > 0);
  /** Лопатки: v — рука тянет, d — отжимание внизу. */
  const blades = (s, v, d) => Object.assign(b.arm[s], { protraction: lerp(lerp(8, -12, d), -14, v), elevation: -4 });
  let high = 71, low = 82, miss = 0;
  /** d — глубина отжимания, w — тело над левой (1) или правой (−1) рукой. */
  const body = (d, w) => {
    legs.put(1, lerp(high, low, d));
    b.shift.addScaledVector(b.joint('foot_r').sub(b.joint('thigh_r')).setX(0).normalize(), slack);
    b.shift.x = sway * w;
    b.spine.rotation = (roll * w) / -5; b.neck.rotation = (roll * w) / 4;
    const a = leg('r'), c = leg('l');
    miss = Math.max(miss, a.miss, c.miss);
    return [a, c];
  };
  for (const s of SIDES) blades(s, 0, 0);
  high = root((v) => { high = v; body(0, 0); return (b.joint('upper_arm_r').y - y - long) * 100; }, 72, 70, 1e-4);
  body(0, 0);
  const s0 = b.joint('upper_arm_r'), H = V(-hand, y, s0.z);
  if (seq.some((p) => p.id === 'down')) {
    for (const s of SIDES) blades(s, 0, 1);
    low = root((v) => { low = v; body(1, 0); return (lowest(b, chest) - dip) * 100; }, high + 11, high + 12, 1e-4);
    log(`внизу отжимания: наклон ${low.toFixed(1)}°, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
  }
  // место рукояти у корпуса: тело уже над левой рукой
  for (const s of SIDES) blades(s, 0, 0);
  body(0, 1);
  const T = axisOf(b), c = T.point(k), N = V(x + sway, c.y + up, c.z + fwd);
  const way = (v) => ({ p: curve(H, V(lerp(H.x, N.x, 0.7), lerp(y, N.y, mid[0]), H.z + mid[1]), N, v), axis: V(0, 0, -1).lerp(V(0.05, 0, -1), v).normalize() });
  const poles = [V(-0.35, 0, -1), V(-0.2, 1, -0.3), V(-Math.sin(rad(tuck)), 0.6, -Math.cos(rad(tuck)))];
  const arm = (s, v, d, iters) => {
    const { p, axis } = way(v), P = own(s, p), D = own(s, axis), q = own(s, poles[0].clone().lerp(poles[2], d).lerp(poles[1], v));
    return { ...b.reach(s, (h) => [at(h.hold, P), along(h.dir, D), elbowTo(h, q, 160)], { iters, lim: { hand: [-40, 40] } }), P };
  };
  let worst = 0;
  const place = (d, w, v, iters = 40) => {
    for (const s of SIDES) blades(s, v[s], d);
    const l = body(d, w), e = SIDES.map((s) => arm(s, v[s], d, iters));
    worst = Math.max(worst, ...e.map((o) => o.error));
    return { l, at: { r: e[0].P, l: e[1].P } };
  };
  body(0, 0);
  for (const s of SIDES) b.aimAt(s, own(s, H).add(V(0, 0.09, 0)), own(s, poles[0]), 0);
  for (let i = 0; i < 4; i++) place(0, 0, { r: 0, l: 0 }, 150);
  const say = (name, l) => { const h = b.hand('r'); log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, колени ${l.map((e) => e.knee.toFixed(0)).join('/')}°, подошвы ${l.map((e) => e.lift.toFixed(0)).join('/')}°, ${b.text()} | левая ${b.text('l')}`); };
  say('планка', place(0, 0, { r: 0, l: 0 }).l);
  // путь тяги проходится ровно (как в row)
  const n = 32, table = [[0, 0]];
  for (let i = 1, was = [H, b.arm.r.elbow]; i <= n; i++) { const p = place(0, Math.min(1, i / 8), { r: i / n, l: 0 }, 60), now = [p.at.r, b.arm.r.elbow]; table.push([i / n, table.at(-1)[1] + Math.hypot(now[0].distanceTo(was[0]) / 0.3, (now[1] - was[1]) / 60)]); was = now; }
  const share = (w) => { const want = w * table[n][1], i = Math.max(1, table.findIndex(([, e]) => e >= want - 1e-9)), [v0, c0] = table[i - 1], [v1, c1] = table[i]; return v0 + (v1 - v0) * Math.min(1, Math.max(0, (want - c0) / (c1 - c0))); };
  { const m = b.com([[mass, b.hand('r').hold.add(V(0, -0.1, 0))]]), f = (m.z - toe.ball.z) / (H.z - toe.ball.z); say('правая у корпуса', place(0, 1, { r: 1, l: 0 }, 100).l); log(`центр тяжести со снарядом x ${cm(m.x)}, край опоры справа ${cm(lerp(-foot, hand, f))}, слева ${cm(lerp(foot, hand, f))} см`); }
  for (let i = n; i >= 0; i -= 2) place(0, Math.min(1, i / 8), { r: i / n, l: 0 }, 60);
  // ---------- время ----------
  let from = 0;
  const spans = seq.map((p) => ({ ...p, from, to: (from += p.dur) })), total = round(from), now = (t) => spans.find((p) => t < p.to) ?? spans.at(-1);
  const blocks = SIDES.flatMap((s) => { const a = spans.findIndex((p) => p.id === 'pull' && p.side === s); if (a < 0) return []; let z = spans[(a + 2) % spans.length].to; const A = spans[a].from; if (z <= A) z += total; return [{ s, A, z }]; });
  const state = (t0) => {
    const t = ((t0 % total) + total) % total, p = now(t), q = s5((t - p.from) / (p.to - p.from)), v = { r: 0, l: 0 };
    if (p.side) v[p.side] = share(p.id === 'pull' ? q : p.id === 'hold' ? 1 : p.id === 'lower' ? 1 - q : 0);
    const d = p.id === 'down' ? q : p.id === 'touch' ? 1 : p.id === 'up' ? 1 - q : 0, ease = (e) => s5(Math.min(1, Math.max(0, e)));
    // тело начинает уходить над опорную руку чуть раньше, чем снаряд отрывается от пола, и возвращается, когда он уже почти стоит
    const w = blocks.reduce((sum, { s, A, z }) => sum + (s === 'r' ? 1 : -1) * Math.max(...[-total, 0, total].map((o) => ease((t + o - A + 0.4) / 0.75) * (1 - ease((t + o - z + 0.35) / 0.75)))), 0);
    return { d, w, v };
  };
  const rhythm = { total, phases: spans.map(({ id, side, from: a, to }) => ({ id, ...(side ? { side } : {}), from: round(a), to: round(to) })), u: (t, s) => state(t).v[s] };
  worst = 0; miss = 0;
  const res = cycle(b, log, { rhythm, levels, grips: 'rl', pose: (_, t) => { const { d, w, v } = state(t); return { at: place(d, w, v).at }; }, gear: (frames) => gear(b, frames, frames.reduce((p, f) => (Math.abs(state(f.t).w) < Math.abs(state(p.t).w) ? f : p))) });
  log(`планка: наклон ${high.toFixed(1)}°, ошибка до ${worst.toFixed(1)}, нога не достаёт до ${miss.toFixed(1)} мм`);
  return res;
}
