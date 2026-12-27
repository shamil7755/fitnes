// Тяга каната к лицу, к шее и к верху груди: локти высоко, рукояти каната едут по ровному пути.
import { V, deg, elbowSide, lerp } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo } from './body.mjs';
import { shortest, wheelOf } from './cable.mjs';
import { arc } from './cablefly.mjs';
import { cycle } from './cycle.mjs';
import { span } from './hang.mjs';

const LONG = 0.26; // прядь каната: столько же, сколько в cable.ts

/** Где карабин каната: exit = 1 — прядь выходит из кулака со стороны мизинца (стойка lowcable), −1 — со стороны большого пальца (column). */
export function knotOf(wheel, { hold, dir }, exit) {
  const out = hold.clone().addScaledVector(dir, 0.05 * exit), mid = V(0, out.y, out.z), pull = wheel.clone().sub(mid).normalize();
  return { out, pull, at: mid.addScaledVector(pull, Math.sqrt(Math.max(0.0009, LONG ** 2 - out.x ** 2))) };
}

/**
 * C — стойка с канатом (column или lowcable). far — [от середины, выше плеча, м]: рукояти на вытянутых руках; near(b) — рукоять в конце.
 * axis — как лежит рукоять, от большого пальца к мизинцу [вытянуты, в конце]; pole — куда смотрит локоть [вытянуты, в конце]; level — на сколько локоть выше плечевого сустава в конце, м.
 * girdle — лопатки [вытянуты, в конце]: { protraction, elevation, upward }. bow — на сколько путь выгнут, м. body(u) — если корпус двигается.
 */
export function ropePull(b, log, { C, far: [x0, rise], near, axis, pole, level = 0.01, straight = 9, twist = -30, wrist = [-4, -4], girdle, bow = [0, 0, 0], firm = 12, plane = 4, rhythm, levels, gear = [], body, lim }) {
  const exit = C.kind === 'lowcable' ? 1 : -1, wheel = wheelOf(C), set = (u) => { body?.(u); for (const s of SIDES) for (const k of ['protraction', 'elevation', 'upward', 'pull']) if (girdle[0][k] !== undefined) b.arm[s][k] = lerp(girdle[0][k], girdle[1][k], u); };
  set(1);
  const end = near(b);
  set(0);
  const s0 = b.joint('upper_arm_r'), far = V(-x0, s0.y + rise, s0.z + 0.5), turn = [pole[0].clone(), pole[1].clone()], limits = { hand: [-32, 32], ...lim };
  // плоскость, в которой согнут локоть, поворачивается ровно; в конце она такая, чтобы локоть встал на высоту плеча
  const held = (h, p, u) => [at(h.hold, p, 3000), elbowTo(h, arc(turn[0], turn[1], u), 160)];
  const flat = (h) => { const { out, at: k } = knotOf(wheel, h, exit); return k.sub(out).normalize().dot(h.palm) * plane; };
  const like = (a, w, k) => ['supination', 'deviation', 'hand'].map((n) => (a[n] - w[n]) * k), wrists = [];
  const settle = (u) => { const a = b.arm.r; wrists[u] = { supination: a.supination, deviation: a.deviation, hand: a.hand }; };
  b.aimAt('r', s0.clone().addScaledVector(far.clone().sub(s0).normalize(), span(24)), turn[0], twist);
  let e;
  for (let i = 0; i < 4; i++) { const q = far.clone(); e = b.reach('r', (h, [d]) => [held(h, q.copy(far).setZ(far.z + d), 0), along(h.dir, axis[0], firm), flat(h), (h.a.elbow - straight) * 3], { extra: [[0, -0.3, 0.3]], iters: 150, wrist: wrist[0], lim: limits }); far.z += e.extra[0]; }
  settle(0);
  log(`руки вытянуты: рукоять ${far.toArray().map(cm).join(' ')}, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
  const bend = V(...bow), path = (v) => far.clone().lerp(end, v).addScaledVector(bend, 4 * v * (1 - v));
  for (let k = 1; k <= 20; k++) { const v = k / 20; set(v); e = b.reach('r', (h) => [held(h, path(v), v), along(h.dir, arc(axis[0], axis[1], v), firm)], { wrist: lerp(...wrist, v), lim: limits }); }
  for (let i = 0; i < 4; i++) e = b.reach('r', (h) => [at(h.hold, end, 3000), elbowTo(h, turn[1], 15), (h.elbow.y - h.shoulder.y - level) * 400, along(h.dir, axis[1], firm), flat(h)], { iters: 150, wrist: wrist[1], lim: limits });
  settle(1);
  turn[1] = elbowSide(b.hand('r')).normalize();
  log(`в конце: ошибка ${e.error.toFixed(1)}, ${b.text()}`);
  const place = (v, iters = 40) => { set(v); const w = Object.fromEntries(Object.keys(wrists[0]).map((n) => [n, lerp(wrists[0][n], wrists[1][n], v)])); e = b.reach('r', (h) => [held(h, path(v), v), like(h.a, w, 3)], { iters, lim: limits }); b.mirror('r', ['arm']); return { at: { r: path(v) }, e }; };
  // рукоять и локоть должны идти ровно: доля пути — по тому, сколько прошла рукоять и насколько согнулся локоть
  const N = 32, table = [[1, 0]], long = far.distanceTo(end);
  place(1, 100);
  for (let i = N - 1, was = b.arm.r.elbow; i >= 0; i--) { place(i / N); table.unshift([i / N, table[0][1] - long / N / 0.3 - Math.abs(b.arm.r.elbow - was) / 60]); was = b.arm.r.elbow; }
  const share = (w) => { const c = lerp(table[0][1], 0, w), i = Math.max(1, table.findIndex(([, x]) => x >= c - 1e-9)), [v0, c0] = table[i - 1], [v1, c1] = table[i]; return lerp(v0, v1, Math.min(1, Math.max(0, (c - c0) / (c1 - c0)))); };
  for (let k = 0; k <= N; k++) place(k / N);
  const res = cycle(b, log, {
    rhythm, pose: (u) => place(share(u)), grips: 'r', levels,
    gear: (frames) => [{ ...C, rope: shortest(C, frames.map((f) => { const p = knotOf(wheel, b.hand('r', f.world), exit); return p.at.addScaledVector(p.pull, 0.09); })) }, ...gear],
  });
  // насколько пряди и карабин не достают до лица и груди
  const skin = b.patch('лицо и грудь', /^(head|neck|spine|scapula|clavicle)/, (p) => p[1] > 1.1);
  for (const [u, name] of [[1, 'в конце'], [0.75, 'три четверти'], [0.5, 'на полпути'], [0.25, 'четверть'], [0, 'вытянуты']]) {
    for (let i = 0; i < 3; i++) place(share(u));
    const h = b.hand('r'), k = knotOf(wheel, h, exit), s = k.at.clone().sub(k.out), P = b.surface(skin);
    let gap = Infinity;
    for (let i = 0; i < P.length; i += 3) { const p = V(P[i], P[i + 1], P[i + 2]); for (let t = 0; t <= 1; t += 0.25) gap = Math.min(gap, p.distanceTo(k.out.clone().addScaledVector(s, t))); }
    log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, карабин ${k.at.toArray().map(cm).join(' ')}, канат до тела ${cm(gap)} см, перегиб ${deg(s.angleTo(h.dir.clone().multiplyScalar(exit))).toFixed(0)}°, ось ${h.dir.toArray().map((v) => v.toFixed(2)).join(' ')}, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
  }
  return res;
}
