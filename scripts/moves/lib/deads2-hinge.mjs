// Наклоны и тяги с гантелями, гирей и штангой, когда груз висит на прямых руках не только на грифе перед собой: по бокам, между ног, в одной руке,
// и когда ноги стоят по-разному (одна нога, опора на носок). Заданы сгиб колена и наклон корпуса; таз ищется по центру тяжести, груз — по длине рук.
import { V, lerp, rad, round } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo, facing, sign } from './body.mjs';
import { cycle } from './cycle.mjs';
import { legSpan } from './hinge-bar.mjs';
import { span } from './hang.mjs';
import { root } from './solve.mjs';
import { above as over3 } from './posterior-arms.mjs';

const mix = (a, k) => (Array.isArray(a) ? a.map((v) => (Array.isArray(v) ? lerp(v[0], v[1], k) : v)) : a);
/** Больше из двух, но с плавным переходом шириной k, м. */
const more = (a, b, k = 0.006) => { const m = Math.max(a, b); return m + k * Math.log(Math.exp((a - m) / k) + Math.exp((b - m) / k)); };
/** Сгладить ряд чисел; края стоят на месте. */
const soft = (y, times) => { let a = y; for (let k = 0; k < times; k++) a = a.map((v, i) => (i === 0 || i === a.length - 1 ? v : (a[i - 1] + 2 * v + a[i + 1]) / 4)); return a; };
/** Кривая через точки (x по возрастанию) без изломов. */
export function smooth(x, y) {
  const n = x.length, m = y.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); return (y[b] - y[a]) / (x[b] - x[a]); });
  return (v) => {
    let i = 0;
    while (i < n - 2 && x[i + 1] < v) i++;
    const h = x[i + 1] - x[i], t = Math.min(1, Math.max(0, (v - x[i]) / h));
    return (2 * t ** 3 - 3 * t ** 2 + 1) * y[i] + (t ** 3 - 2 * t ** 2 + t) * h * m[i] + (3 * t ** 2 - 2 * t ** 3) * y[i + 1] + (t ** 3 - t ** 2) * h * m[i + 1];
  };
}

/** Расстояние до гантели (минус — внутри), м: c — середина, axis — ось рукояти, r — половина «под ключ», len — длина головы. Голова считается круглой по её рёбрам. */
export const dumbbellGap = (r, len) => (P, c, axis) => {
  const R = r * 1.1, L = 0.064 + len, v = V(0, 0, 0);
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) {
    v.set(P[i], P[i + 1], P[i + 2]).sub(c);
    const a = v.dot(axis), q = Math.sqrt(Math.max(0, v.lengthSq() - a * a)) - R, e = Math.abs(a) - L;
    m = Math.min(m, q > 0 && e > 0 ? Math.hypot(q, e) : Math.max(q, e));
  }
  return m;
};
/** Гриф штанги вдоль x. */
export const shaftGap = (half, r = 0.014) => (P, c) => {
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < half) m = Math.min(m, Math.hypot(P[i + 1] - c.y, P[i + 2] - c.z) - r);
  return m;
};

/**
 * path(s) → { knee, lean }: s = 0 — внизу, 1 — стоя. Если floor задан, груз внизу стоит на полу и его начало отсчёта на этой высоте: тогда path — (сгиб колена внизу) → (s) → …
 * feet — стопы, как в Body.steps; у { r, l } опорная — правая. free(s) — свободная левая нога { thigh, shin, foot, toes }: тогда человек стоит на одной правой.
 * hand(s, плечо) → { x, z?, axis, pole, mid }: где груз (x — середина рукояти правой руки, минус — справа; mid — обе руки держат один груз посередине), куда смотрит рукоять. Нет z — груз идёт у самых ног, но не ближе line [внизу, стоя].
 * hook — вместо рукояти кисть стоит у груза, как задано: { from — сустав кисти от начала груза, q — её поворот }. one — груз только в правой руке, other(s) ставит левую.
 * gap(P, c, axis) — от груза до точек P. share — вес груза в долях тела, sag — на сколько его середина ниже рукояти. over — [внизу, стоя]: центр тяжести от голеностопа по z.
 */
export function hinge(b, log, { feet, free = null, path, floor = null, spine, neck, girdle, hand, hook = null, one = false, other = null, gap, line = [0, 0], clear = 0.004, share, sag = 0, over, overX = -0.006, straight = 6, wrist = 0, start = -90, rhythm, levels, track, gear, grips = '' }) {
  const N = 28, S = Array.from({ length: N + 1 }, (_, i) => i / N), pair = (p, s) => lerp(p[0], p[1], s), lead = feet.r ?? feet;
  const front = b.patch('legs', /^(pelvis|spine_0[12]|thigh|shin|foot|toes)/, (p, n) => n[2] > -0.5), all = b.patch('allLegs', /^(pelvis|thigh|shin|foot)/), arm = b.patch('arm', /^(forearm|radius|hand).*_r$/);
  let long = 0.598, legs, low = path;
  const posture = (s) => {
    const p = path(s);
    b.pitch = p.lean; b.spine = { ...b.spine, flexion: mix(spine, s) }; b.neck = { flexion: mix(neck, s) };
    for (const k of SIDES) Object.assign(b.arm[k], { protraction: lerp(girdle[0][0], girdle[1][0], s), elevation: lerp(girdle[0][1], girdle[1][1], s) });
    if (free) b.leg.l = free(s);
    return p;
  };
  b.hipsAt(V(0, 0.7, 0)); b.step('r', lead);
  const ankle = b.joint('foot_r');
  const stand = (knee, x, z) => {
    b.hipsAt(V(x, 0.7, z));
    const t = b.joint('thigh_r');
    b.shift.y += ankle.y + Math.sqrt(legSpan(b, knee) ** 2 - (t.x - ankle.x) ** 2 - (t.z - ankle.z) ** 2) - t.y;
    return (legs = free ? [b.step('r', feet)] : b.steps(feet));
  };
  const off = (c) => (hook ? hook.from : V(c.x, 0, 0));
  const origin = (c, y, z) => V(hook || c.mid ? 0 : c.x, y, z);
  /** Рука держит груз на z; высота такая, чтобы локоть был согнут ровно на straight. */
  const hang = (c, y, z, iters) => {
    const o = off(c), p = V(o.x, y + o.y, z + o.z), q = p.clone();
    const r = b.reach('r', (h, [d]) => [at(hook ? h.wrist : h.hold, q.copy(p).setY(p.y + d)), hook ? facing(h.m, hook.q, 30) : along(h.dir, c.axis), elbowTo(h, c.pole, 160), (h.a.elbow - straight) * 3], { extra: [[0, -0.3, 0.3]], wrist, stiff: hook ? 0.2 : 1, iters, lim: { hand: [-40, 40], ...(hook ? { deviation: [-30, 36] } : {}) } });
    if (hook) b.plant('r', hook.q);
    if (!one) b.mirror('r', ['arm']);
    const h = b.hand('r');
    long = (hook ? h.wrist : h.hold).distanceTo(h.shoulder);
    return { y: y + r.extra[0], error: r.error };
  };
  const grab = () => ({ ...b.arm.r, quat: b.arm.r.quat.clone() }), give = (a) => { b.arm.r = { ...a, quat: a.quat.clone() }; if (!one) b.mirror('r', ['arm']); };
  const heightAt = (c, z) => { const h = b.joint('upper_arm_r'), o = off(c); return h.y - Math.sqrt(Math.max(0.01, long ** 2 - (h.z - z - o.z) ** 2 - (h.x - o.x) ** 2)) - o.y; };
  /** Груз подводится к ногам спереди и останавливается у кожи (или на floor0). */
  const contact = (c, y, floor0) => {
    const P = b.surface(front), p = origin(c, y, floor0 + 0.35);
    for (let k = 0; k < 90 && p.z > floor0 - 0.06; k++) { const g = gap(P, p, c.axis) - clear; if (g < 2e-5) break; p.z -= g; }
    return p.z;
  };
  const settle = (s, hip, z = null, rounds = 3) => {
    const { knee } = posture(s);
    let [hx, hz] = hip, c, bz = z ?? hip[1] + 0.2, touch = null, h;
    for (let r = 0; r < rounds; r++) {
      for (let i = 0; i < 5; i++) {
        stand(knee, hx, hz);
        c = hand(s, b.joint('upper_arm_r'));
        if (z === null) { if (c.z != null) bz = c.z; else { const l = pair(line, s); if (!r && !i) bz = l; touch = contact(c, heightAt(c, bz), l); bz = more(touch, l); } }
        other?.(s);
        const m = b.com([[share, origin(c, heightAt(c, bz) - sag, bz)]]);
        hz += (pair(over, s) - m.z) * 0.85;
        if (free) hx += (ankle.x + overX - m.x) * 0.85;
      }
      stand(knee, hx, hz);
      h = hang(c, heightAt(c, bz), bz, 40);
    }
    if (z !== null && c.z == null) touch = contact(c, h.y, pair(line, s));
    return { hx, hz, c, bz, by: h.y, touch: touch ?? bz, error: h.error, arm: grab() };
  };
  // руки начинают согнутыми: от прямых подбор уводит в запястье
  if (floor !== null) path = low(80);
  posture(0); stand(path(0).knee, 0, -0.25);
  b.setArm('r', { flexion: path(0).lean, abduction: 6, elbow: 20, supination: start });
  const c0 = hand(0, b.joint('upper_arm_r'));
  b.aimAt('r', b.joint('upper_arm_r').add(V(0.02, -span(20), 0)), c0.pole, start + 90);
  if (!one) b.mirror('r', ['arm']);
  hang(c0, heightAt(c0, c0.z ?? line[0]), c0.z ?? line[0], 200);

  let hips = S.map((s) => [free ? ankle.x : 0, lerp(-0.25, 0, s)]), bars = S.map(() => null), rows, bent;
  const lay = (from, z) => { let hip = hips[0]; const k = root((x) => { path = low(x); const r = settle(0, hip, z); hip = [r.hx, r.hz]; return r.by - floor; }, from, from + 2, 2e-5, 9); hips[0] = hip; return k; };
  for (let pass = 0; pass < 4; pass++) {
    if (pass) give(rows[0].arm);
    if (floor !== null) bent = lay(bent ?? 80, bars[0]);
    rows = S.map((s, i) => settle(s, i && !pass ? hips[i] : hips[i], bars[i]));
    const w = pass === 3 ? 0 : 2, hx = soft(rows.map((r) => r.hx), w), hz = soft(rows.map((r) => r.hz), w);
    hips = hx.map((x, i) => [x, hz[i]]);
    if (pass === 3) break;
    const legsAt = rows.map((r) => r.touch);
    let z = rows[0].c.z != null ? rows.map((r) => r.bz) : legsAt.map((v, i) => more(v, pair(line, S[i])));
    if (rows[0].c.z == null) for (let k = 0; k < 12; k++) z = soft(z, 3).map((v, i) => Math.max(v, legsAt[i]));
    bars = soft(z, 2);
  }
  if (floor !== null) log(`внизу груз стоит на полу (${cm(rows[0].by)} см): колени согнуты на ${bent.toFixed(1)}°`);
  const X = smooth(S, hips.map((h) => h[0])), Z = smooth(S, hips.map((h) => h[1])), B = smooth(S, bars), C = smooth(S, rows.map((r) => r.c.x)), way = [0];
  for (let i = 1; i <= N; i++) { const [p, q] = [path(S[i - 1]), path(S[i])]; way.push(way[i - 1] + Math.hypot((rows[i].by - rows[i - 1].by) / 0.3, (q.lean - p.lean) / 50, (q.knee - p.knee) / 50)); }
  const share01 = smooth(way.map((v) => v / way[N]), S);
  const place = (u, iters) => {
    const s = Math.min(1, Math.max(0, share01(u))), { knee } = posture(s), z = B(s);
    stand(knee, X(s), Z(s));
    const c = { ...hand(s, b.joint('upper_arm_r')), x: C(s) }, h = hang(c, heightAt(c, z), z, iters);
    other?.(s);
    return { s, c, y: h.y, z, error: h.error };
  };
  give(rows[0].arm);
  for (const s of [0, 0.25, 0.5, 0.75, 1]) {
    let f;
    for (let i = 0; i < 4; i++) f = place(s, 60);
    const p = origin(f.c, f.y, f.z), sh = b.joint('upper_arm_r'), hip = b.hips(), k = b.joint('shin_r'), m = b.com([[share, p.clone().setY(f.y - sag)]]), P = b.surface(all), w = b.world();
    const Q = b.surface(arm), thin = []; for (let i = 0; i < Q.length; i += 12) thin.push(Q[i], Q[i + 1], Q[i + 2]);
    log(`${s}: колено ${legs.map((l) => l.knee.toFixed(0)).join('/')}°, наклон ${b.pitch.toFixed(0)}°, груз ${p.toArray().map(cm).join(' ')}, до ног ${cm(gap(P, p, f.c.axis))}, рука до ног ${cm(Math.min(...over3(thin, b.fig.surface(w, all))))}, плечо ${sh.toArray().map(cm).join(' ')}, таз ${hip.toArray().map(cm).join(' ')}, колено z ${cm(k.z)}, тяжесть ${cm(m.x)} ${cm(m.z)}, ${b.text()}, ошибка ${f.error.toFixed(1)}${legs.some((l) => l.miss > 0.5) ? ', НОГА НЕ ДОСТАЁТ' : ''}`);
  }
  give(rows[0].arm);
  let worst = 0;
  const move = cycle(b, log, { rhythm, levels, grips, gear: (f, t) => gear(b, f, t), pose: (u) => {
    const f = place(u, 30), p = origin(f.c, f.y, f.z);
    worst = Math.max(worst, f.error);
    return { at: hook ? {} : { r: V(f.c.x, f.y, f.z) }, tracks: track?.(p, f.c.axis) ?? {} };
  } });
  log(`руки: ошибка не больше ${worst.toFixed(1)}`);
  return move;
}

/** Точка и поворот вокруг вертикали для приложения: x снаряда смотрит вдоль axis. */
export const turned = (p, axis) => { const a = Math.atan2(-axis.z, axis.x) / 2; return [round(p.x), round(p.y), round(p.z), 0, round(Math.sin(a), 1e5), 0, round(Math.cos(a), 1e5)]; };
export { rad, sign };
