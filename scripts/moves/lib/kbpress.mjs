// Жимы гирь: рукоять лежит в ладони наискось, запястье прямое, шар — на тыльной стороне предплечья; от плеча вверх до прямой руки.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { SIDES, cm, flip } from './body.mjs';
import { cycle } from './cycle.mjs';
import { arm, glide, route, step } from './dbpress.mjs';
import { fast } from './swings.mjs';

/** Гири: радиус шара и его середина под рукоятью, м (как KETTLEBELLS в src/body/gear/squats2.ts). */
export const KB = { 8: { ball: 0.078, drop: 0.144 }, 12: { ball: 0.088, drop: 0.156 }, 16: { ball: 0.096, drop: 0.166 }, 20: { ball: 0.104, drop: 0.175 }, 24: { ball: 0.111, drop: 0.182 } };

/** Ладонь повёрнута на a ° вокруг отвеса (0 — вперёд, 90 — к середине тела, 180 — к лицу), запястье не завалено вбок. Всё — как для правой руки. */
export const palmTo = (a, k = 0.8) => (h) => { const x = h.s === 'r' ? h.palm.x : -h.palm.x, w = deg(Math.atan2(x, h.palm.z)) - a; return [((((w % 360) + 540) % 360) - 180) * k, h.a.deviation * 0.6]; };
/** Лопатки: [вперёд, вверх]. */
export const girdle = (b, [f, u], sides = SIDES) => { for (const s of sides) Object.assign(b.arm[s], { protraction: f, elevation: u }); };

/** Числа по остановкам v: rows — [[v, число], …], между ними плавно. */
export const along = (rows) => (v) => { let i = 0; while (i < rows.length - 2 && v > rows[i + 1][0]) i++; const [[a, p], [c, q]] = [rows[i], rows[i + 1]]; return lerp(p, q, step(a, c, v)); };
const UPPER = 0.2708, FORE = 0.32; // плечо и предплечье вместе с кистью до рукояти, м

/**
 * Путь жима, в котором предплечье всё время почти отвесно, а гиря стоит над локтем. Локоть идёт вокруг плечевого сустава:
 * up(v) — наклон плеча к горизонту (−90 — висит, 90 — отвесно вверх), out(v) — куда смотрит локоть (0 — вбок, 90 — вперёд), tip(v) → [внутрь, вперёд] — наклон предплечья от отвеса, °.
 * put(v, w) ставит тело и руку: плечевой сустав сам едет за рукой, поэтому путь уточняется в несколько проходов. Возвращает (v) → { p, elbow, pole, from }: from — где при этом плечевой сустав.
 */
export function elbowLed(b, { up, out, tip }, put, { N = 20, passes = 3 } = {}) {
  let S = null;
  const at = (v) => { const x = Math.min(N - 1e-6, Math.max(0, v * N)), i = Math.floor(x), t = x - i, [p, q, r, s] = [S[Math.max(0, i - 1)], S[i], S[i + 1], S[Math.min(N, i + 2)]]; return V(...[0, 1, 2].map((k) => q[k] + 0.5 * t * (r[k] - p[k] + t * (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k] + t * (3 * (q[k] - r[k]) + s[k] - p[k]))))); };
  const way = (v) => {
    const s = at(v), u = rad(up(v)), o = rad(out(v)), [i, f] = tip(v).map((k) => Math.tan(rad(k)));
    const elbow = s.clone().add(V(-Math.cos(u) * Math.cos(o), Math.sin(u), Math.cos(u) * Math.sin(o)).multiplyScalar(UPPER)), p = elbow.clone().add(V(i, 1, f).normalize().multiplyScalar(FORE)), d = p.clone().sub(s).normalize(), w = elbow.clone().sub(s);
    return { p, elbow, from: s, pole: w.addScaledVector(d, -w.dot(d)).normalize() };
  };
  const J = () => b.joint('upper_arm_r').toArray();
  S = Array.from({ length: N + 1 }, (_, i) => { put(i / N, null); return J(); });
  for (let k = 0; k < passes; k++) { const next = []; for (let i = 0; i <= N; i++) { put(i / N, way(i / N)); next.push(J()); } S = next; }
  return way;
}

/**
 * Поворот гири вокруг рукояти, радианы (spin снаряда kettlebell): в каждом кадре шар опускается от пальцев к запястью, пока не ляжет на кисть или предплечье; берётся место, где он нигде не вдавлен глубже press, м.
 * Гиря лежит у самого запястья, поэтому угол почти не меняется: разброс виден в журнале. Не задевает ли шар плечо и голову — см. report.
 */
export function spinOf(b, frames, kg, log, { s = 'r', press = 0.0015, from = 60 } = {}) {
  const { ball, drop } = KB[kg], part = b.patch('под гирей ' + s, new RegExp(`^(forearm|radius|hand).*_${s}$`)), side = s === 'r' ? 1 : -1;
  const own = frames.map((f) => {
    const g = b.grip(s, f.world), p = V(...g.slice(0, 3)), back = new THREE.Quaternion(...g.slice(3)).invert(), P = b.surface(part, f.world), near = [], v = V(0, 0, 0);
    for (let i = 0; i < P.length; i += 3) { v.set(side * P[i], P[i + 1], P[i + 2]).sub(p); if (v.lengthSq() < (drop + ball + 0.01) ** 2) { v.applyQuaternion(back); near.push(v.x, v.y, v.z); } }
    const gap = (a) => { const y = -drop * Math.cos(rad(a)), z = drop * Math.sin(rad(a)); let m = Infinity; for (let i = 0; i < near.length; i += 3) m = Math.min(m, near[i] ** 2 + (near[i + 1] - y) ** 2 + (near[i + 2] - z) ** 2); return Math.sqrt(m) - ball; };
    let a = from;
    while (a > -100 && gap(a) > -press) a -= 2;
    let hi = a + 2;
    for (let i = 0; i < 12; i++) { const m = (a + hi) / 2; if (gap(m) > -press) hi = m; else a = m; }
    return { a, gap };
  });
  const turn = own.map((o) => o.a), a = Math.max(...turn), gaps = own.map((o) => o.gap(a) * 1000);
  log(`гиря ${s}: угол вокруг рукояти ${Math.min(...turn).toFixed(1)}…${a.toFixed(1)}°, до кожи ${Math.min(...gaps).toFixed(1)}…${Math.max(...gaps).toFixed(1)} мм`);
  return round(-rad(a), 1e5);
}
/** Середина шара в готовом кадре. */
export const ballOf = (b, world, kg, spin, s = 'r') => { const g = b.grip(s, world), c = V(0, -Math.cos(spin), -Math.sin(spin)).multiplyScalar(KB[kg].drop).applyQuaternion(new THREE.Quaternion(...g.slice(3))).add(V(...g.slice(0, 3))); return s === 'r' ? c : flip(c); };

/**
 * Жим гири от плеча до прямой руки по пути elbowLed (up, out, tip — функции v: 0 — у плеча, 1 — наверху). palm(v) — поворот ладони (см. palmTo), body(v, p) — поза тела, both — две гири, move — лопатки [внизу, наверху].
 */
export function press(b, log, { kg = 16, both = false, up, out, tip, palm, wrist = -3, move = [[4, -4], [4, 9]], body = () => {}, levels, road, gear = () => [], extra, near, stiff = 3, ...more }) {
  const sides = both ? SIDES : ['r'], pose = (v) => [lerp(move[0][0], move[1][0], v), lerp(move[0][1], move[1][1], v)], goal = (v, w) => ({ p: w.p, turn: palmTo(palm(v)), pole: w.pole, wrist });
  let started = false;
  const put = (v, w) => {
    girdle(b, pose(v), sides);
    body(v, w?.p ?? b.joint('upper_arm_r').clone().add(V(0, 0.1, 0.15)));
    if (w && !started) { started = true; begin(b, goal(v, w), stiff); }
    if (w) arm(b, 'r', goal(v, w), { iters: 80, stiff });
    if (w && both) b.mirror('r', ['arm']);
  };
  const way = elbowLed(b, { up, out, tip }, (v, w) => { if (w && v === 0) started = false; put(v, w); });
  const res = glide(b, log, {
    way: (v) => goal(v, way(v)), girdle: pose, body, one: !both, begin: { wrist: V(0, -0.07, 0), twist: [0, -60, 60] }, levels, road, stiff,
    grips: 'r', gear: (frames) => [{ kind: 'kettlebell', kg, hold: both ? 'rl' : 'r', spin: spinOf(b, frames, kg, log) }, ...gear()], ...more,
  });
  Object.assign(res.extra, extra);
  report(b, res, kg, log);
  near?.(res);
  return res;
}
/** Рука впервые берёт гирю: из нескольких разворотов предплечья остаётся лучший. */
export function begin(b, w, stiff = 3, s = 'r') {
  const side = (v) => (s === 'r' ? v : flip(v));
  let best = null;
  for (const twist of [0, -60, 60]) {
    b.aimAt(s, side(w.p.clone().add(V(0, -0.07, 0))), side(w.pole), twist);
    let e;
    for (let i = 0; i < 4; i++) e = arm(b, s, w, { iters: 150, stiff }).error;
    if (!best || e < best.e - 1e-3) best = { e, arm: { ...b.arm[s] } };
  }
  b.arm[s] = best.arm;
  return best.e;
}

/** Доля пройденного пути → v, при которой рукоять, локоть и его сгиб идут с ровной скоростью. put(v) ставит руку. */
export function evenly(b, put, N = 40) {
  const table = [[0, 0]];
  for (let i = 0, was = null; i <= N; i++) {
    put(i / N);
    const h = b.hand('r');
    if (was) table.push([i / N, table.at(-1)[1] + Math.hypot(h.hold.distanceTo(was.hold) / 0.3, (h.a.elbow - was.bend) / 60, h.elbow.distanceTo(was.elbow) / 0.2)]);
    was = { hold: h.hold.clone(), elbow: h.elbow.clone(), bend: h.a.elbow };
  }
  return (k) => { const want = k * table[N][1], i = Math.max(1, table.findIndex((e) => e[1] >= want - 1e-9)), [v0, c0] = table[i - 1], [v1, c1] = table[i]; return lerp(v0, v1, Math.min(1, Math.max(0, (want - c0) / (c1 - c0)))); };
}

/**
 * Жим, в котором руки идут каждая по своему времени, а тело подседает или наклоняется. path — как в press (up, out, tip, palm, move, wrist), still(load) — ровная стойка, в которой путь считается;
 * hands(t) → { r, l } — доля пройденного пути каждой руки (0 — у плеча, 1 — наверху), body(t, load) ставит тело; load — гири для центра тяжести. Путь отсчитывается от плечевых суставов и едет вместе с ними.
 */
export function timed(b, log, { kg = 16, both = true, path: { palm, wrist = -3, move = [[4, -4], [4, 9]], ...path }, still, hands, body, rhythm, levels, gear = () => [], quick = false, stiff = 3, extra, near }) {
  const sides = both ? SIDES : ['r'], pose = (v) => [lerp(move[0][0], move[1][0], v), lerp(move[0][1], move[1][1], v)], own = (s, v) => (s === 'r' ? v : flip(v)), share = kg / 72;
  const held = Object.fromEntries(sides.map((s) => [s, own(s, V(-0.33, 1.4, 0.1))])), load = () => sides.map((s) => [share, held[s]]);
  let started = false;
  const put = (v, w) => {
    girdle(b, pose(v), sides);
    if (w) for (const s of sides) held[s] = own(s, w.p.clone().add(V(-0.06, -0.1, -0.06)));
    still(load());
    if (!w) return;
    const g = { p: w.p, turn: palmTo(palm(v)), pole: w.pole, wrist };
    if (!started) { started = true; begin(b, g, stiff); }
    arm(b, 'r', g, { iters: 80, stiff });
    if (both) b.mirror('r', ['arm']);
  };
  const way = elbowLed(b, path, (v, w) => { if (w && v === 0) started = false; put(v, w); }), rack = way(0);
  put(0, rack); started = false; put(0, rack);
  const even = evenly(b, (v) => put(v, way(v)));
  for (let i = 10; i >= 0; i--) put(i / 10, way(i / 10));
  let worst = 0, legs = 0;
  const place = (t, iters = 40) => {
    const x = hands(t), at = {};
    for (let round = 0; round < 2; round++) {
      for (const s of sides) girdle(b, pose(even(x[s])), [s]);
      legs = Math.max(legs, ...(body(t, load()) ?? []).map((l) => l.miss ?? 0));
      for (const s of sides) for (let i = 0; i < 2; i++) {
        const v = even(x[s]), w = way(v), p = own(s, b.joint('upper_arm_' + s)).clone().add(w.p).sub(w.from), r = arm(b, s, { p, turn: palmTo(palm(v)), pole: w.pole, wrist }, { iters, stiff });
        at[s] = own(s, p); held[s] = own(s, p.clone().add(V(-0.06, -0.1, -0.06)));
        if (i) worst = Math.max(worst, r.error);
      }
    }
    return { at };
  };
  // руки по шагам приходят туда, откуда начинается цикл
  const x0 = hands(0);
  for (let i = 0; i <= 20; i++) { for (const s of sides) { const v = even(x0[s]) * i / 20, w = way(v); girdle(b, pose(v), [s]); body(0, load()); arm(b, s, { p: own(s, b.joint('upper_arm_' + s)).clone().add(w.p).sub(w.from), turn: palmTo(palm(v)), pole: w.pole, wrist }, { iters: 60, stiff }); } }
  place(0, 80); worst = legs = 0;
  const res = (quick ? fast : cycle)(b, log, { rhythm, levels, grips: both ? 'rl' : 'r', pose: (_, t) => place(t), gear: (frames) => [{ kind: 'kettlebell', kg, hold: both ? 'rl' : 'r', spin: spinOf(b, frames, kg, log) }, ...gear()] });
  log(`ошибка подбора до ${worst.toFixed(1)}${legs > 0.5 ? `, НОГА НЕ ДОСТАЁТ ${legs.toFixed(0)} мм` : ''}`);
  Object.assign(res.extra, extra);
  report(b, res, kg, log, sides);
  near?.(res);
  return res;
}
/** Тот же ритм с момента t0: отрезки могут идти одновременно, разрезанный началом цикла делится на два. */
export function from({ total: T, phases }, t0) {
  const cut = phases.flatMap((p) => { const a = round((((p.from - t0) % T) + T) % T), z = round(a + p.to - p.from); return z > T + 1e-6 ? [{ ...p, from: a, to: round(T) }, { ...p, from: 0, to: round(z - T) }] : [{ ...p, from: a, to: z }]; });
  return { total: T, u: () => 0, phases: cut.filter((p) => p.to - p.from > 1e-6).sort((p, q) => p.from - q.from) };
}

/** Насколько шар не достаёт до головы, корпуса и своего плеча: самое тесное место за повтор. */
export function report(b, res, kg, log, sides = ['r']) {
  const { spin, spinL } = res.extra.gear.find((g) => g.kind === 'kettlebell');
  for (const s of sides) {
    const out = [];
    for (const [name, part] of [['головы', b.patch('вся голова', /^(head|neck)/)], ['корпуса', b.patch('весь корпус', /^(spine|clavicle|scapula|pelvis)/)], ['плеча', b.patch('плечо ' + s, new RegExp(`^upper_arm.*_${s}$`))]]) {
      let low = Infinity, when = 0;
      for (const f of res.frames) { const c = ballOf(b, f.world, kg, s === 'l' ? spinL ?? spin : spin, s), P = b.surface(part, f.world); for (let j = 0; j < P.length; j += 3) { const d = Math.hypot(P[j] - c.x, P[j + 1] - c.y, P[j + 2] - c.z) - KB[kg].ball; if (d < low) { low = d; when = f.t; } } }
      out.push(`${name} ${cm(low)} (${when.toFixed(1)} с)`);
    }
    log(`шар ${s} до ${out.join(', ')} см`);
  }
}
export { flip, lerp, rad, route, step };
