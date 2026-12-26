// Беговые упражнения на месте и в движении: шаг на месте, бег с высоким подниманием бедра, захлёст, подскоки.
// В отличие от gait.mjs нога за цикл может вставать на опору несколько раз (подскок — это два касания подряд), а мах задаётся ключевыми позами.
// Правая нога считается для времени t, левая — то же самое, но отражённое и на полцикла позже. На опоре стопа стоит неподвижно (или едет вместе с землёй),
// колено получается из высоты таза; в воздухе углы идут по гладкой кривой, которая продолжает движение опоры без рывков.
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { Body, SIDES, Y, cm, flip, flipQ, spin } from './body.mjs';
import { onBall } from './jumps-air.mjs';
import { FIST } from './gait.mjs';

const TAU = Math.PI * 2;
export const wave = (f, at = 0) => Math.cos(TAU * (f - at));
const mod = (t, T) => ((t % T) + T) % T;

/** Кубический сплайн через [[t, значение], …] с заданными скоростями на концах. */
export function clamped(k, v0, v1) {
  const n = k.length, h = k.slice(1).map((p, i) => p[0] - k[i][0]), d = k.slice(1).map((p, i) => (p[1] - k[i][1]) / h[i]);
  const A = k.map(() => new Array(n + 1).fill(0));
  A[0][0] = 2 * h[0]; A[0][1] = h[0]; A[0][n] = 6 * (d[0] - v0);
  A[n - 1][n - 1] = 2 * h[n - 2]; A[n - 1][n - 2] = h[n - 2]; A[n - 1][n] = 6 * (v1 - d[n - 2]);
  for (let i = 1; i < n - 1; i++) { A[i][i - 1] = h[i - 1]; A[i][i] = 2 * (h[i - 1] + h[i]); A[i][i + 1] = h[i]; A[i][n] = 6 * (d[i] - d[i - 1]); }
  for (let c = 0; c < n; c++) for (let r = c + 1; r < n; r++) { const m = A[r][c] / A[c][c]; if (m) for (let e = c; e <= n; e++) A[r][e] -= m * A[c][e]; }
  const m = new Array(n);
  for (let r = n - 1; r >= 0; r--) { let s = A[r][n]; for (let c = r + 1; c < n; c++) s -= A[r][c] * m[c]; m[r] = s / A[r][r]; }
  return (t) => {
    let i = 0;
    while (i < n - 2 && t > k[i + 1][0]) i++;
    const b = (t - k[i][0]) / h[i], a = 1 - b;
    return a * k[i][1] + b * k[i + 1][1] + ((a ** 3 - a) * m[i] + (b ** 3 - b) * m[i + 1]) * h[i] * h[i] / 6;
  };
}

/**
 * spec:
 *   period — секунд на цикл (два шага), speed — скорость земли назад, м/с; ground — высота опоры; x, yaw — след: от середины до стопы и носок наружу;
 *   steps — касания правой ноги по порядку: { on, off, z, heel } — моменты касания и отрыва, где стопа посередине касания, heel(t) — на сколько ° поднята пятка;
 *   swings — мах после каждого касания: [[доля маха, бедро, колено, стопа (носок вниз — минус)], …], углы бедра и стопы — к отвесу и к полу; wide — насколько стопа обходит другую, м;
 *   height(t) — высота таза, повторяется каждые полцикла; pelvis(t) — углы таза, sway(t) — сдвиг таза вбок, forward — таз впереди середины;
 *   trunk — { spine, turn(t), look }; arms(t, s) — руки (у левой своё время); from — с какого момента начинается показ, cycles — сколько циклов в повторе.
 */
export function drill(fig, log, spec) {
  const { period: T, speed = 0, ground = 0, x: X0 = 0.075, yaw = 5, steps, swings, wide = 0, height, pelvis, sway = () => 0, forward = 0, trunk, arms, hands = FIST, from = 0, cycles = 3, fps = 60, levels, gear = () => [], tracks } = spec;
  const b = new Body(fig), J = (n) => fig.rig.joints[fig.rig.index.get(n)].offset, l1 = J('shin_r').length(), l2 = J('foot_r').length(), full = l1 + l2, half = Math.abs(J('thigh_r').x);
  for (const s of SIDES) b.fingers[s] = hands;
  const hipsOf = (t) => V(sway(t), height(mod(t, T / 2)) + ground, forward);
  const hip = (t) => { const q = fig.rig.compose(fig.rig.index.get('pelvis'), pelvis(t)); return V(-half, 0, 0).applyQuaternion(q).add(hipsOf(t)); };
  let short = 0;
  const onGround = (c, t) => {
    const heel = c.heel(t), { p } = onBall(b, { x: X0, z: c.z - speed * (t - (c.on + c.off) / 2), floor: ground, yaw, heel }), h = hip(t), dz = p.z - h.z, dy = h.y - p.y, L = Math.hypot(dz, dy), m = Math.min(L, full - 1e-5);
    short = Math.max(short, Math.hypot(L, p.x - h.x) - full);
    const thigh = deg(Math.atan2(dz, dy) + Math.acos((l1 * l1 + m * m - l2 * l2) / (2 * l1 * m))), knee = deg(Math.acos((m * m - l1 * l1 - l2 * l2) / (2 * l1 * l2)));
    return { ankle: p, a: -heel, e: heel, thigh, knee };
  };
  const air = steps.map((c, i) => {
    const next = steps[(i + 1) % steps.length], on = next.on + (i + 1 === steps.length ? T : 0), d = 1e-4, len = on - c.off, own = {};
    const A = onGround(c, c.off), A1 = onGround(c, c.off - d), B = onGround(next, next.on), B1 = onGround(next, next.on + d);
    ['thigh', 'knee', 'a'].forEach((k, j) => { own[k] = clamped([[c.off, A[k]], ...swings[i].map((p) => [c.off + p[0] * len, p[j + 1]]), [on, B[k]]], (A[k] - A1[k]) / d, (B1[k] - B[k]) / d); });
    own.x = clamped([[c.off, A.ankle.x], [(c.off + on) / 2, (A.ankle.x + B.ankle.x) / 2 - wide], [on, B.ankle.x]], 0, 0);
    own.e = clamped([[c.off, A.e], [c.off + 0.42 * len, 5], [c.off + 0.7 * len, 4], [on, B.e]], (A.e - A1.e) / d, (B1.e - B.e) / d);
    return { off: c.off, on, own };
  });
  const leg = (t0) => {
    const t = mod(t0, T);
    for (const u of [t, t + T]) {
      const c = steps.find((k) => u >= k.on - 1e-9 && u <= k.off + 1e-9);
      if (c) return { ...onGround(c, u), up: false };
      const w = air.find((k) => u > k.off && u < k.on);
      if (!w) continue;
      const thigh = w.own.thigh(u), knee = w.own.knee(u), h = hip(u);
      return { ankle: V(w.own.x(u), h.y - l1 * Math.cos(rad(thigh)) - l2 * Math.cos(rad(thigh - knee)), h.z + l1 * Math.sin(rad(thigh)) + l2 * Math.sin(rad(thigh - knee))), a: w.own.a(u), e: w.own.e(u), thigh, knee, up: true };
    }
    throw new Error(`нет ноги для ${t}`);
  };
  const base = onBall(b, { x: X0, z: 0, yaw }).q, dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), axis = Y.clone().cross(dir).normalize(), up = (a) => new THREE.Quaternion().setFromAxisAngle(axis, rad(-a)).multiply(base);
  const miss = { mm: 0, t: 0 };
  const pose = (t) => {
    const o = pelvis(t), turn = trunk.turn(t) - (o.rotation ?? 0), bend = -(o.side_bend ?? 0) * 0.9, spine = trunk.spine ?? [0, 0, 0, 0, 0], lean = (o.flexion ?? 0) + spine.reduce((p, v) => p + v, 0);
    b.pelvis = o;
    b.spine = { flexion: spine, rotation: turn / 5, side_bend: bend / 5 };
    b.neck = { flexion: ((trunk.look ?? 2) - lean) / 3, rotation: -((o.rotation ?? 0) + turn) / 3, side_bend: -((o.side_bend ?? 0) + bend) / 3 };
    for (const s of SIDES) b.setArm(s, arms(mod(t + (s === 'r' ? 0 : T / 2), T), s));
    b.hipsAt(hipsOf(t));
    for (const s of SIDES) {
      const g = leg(t + (s === 'r' ? 0 : T / 2)), left = s === 'l', side = (v) => (left ? flip(v) : v), sideQ = (q) => (left ? flipQ(q) : q);
      const r = b.legTo(s, { p: side(g.ankle), q: sideQ(up(g.a)), toes: sideQ(up(g.a + g.e)), pole: side(V(-Math.sin(rad(yaw * 0.6)), g.thigh > 60 ? 0.6 : 0, Math.cos(rad(yaw * 0.6)))) });
      if (r.miss > miss.mm) Object.assign(miss, { mm: r.miss, t });
    }
  };
  const n = Math.round(T * fps), total = n * cycles / fps;
  if (Math.abs(n / fps - T) > 1e-6 || n % 2) throw new Error(`цикл ${T} с не делится на кадры`);
  const rhythm = { total, phases: [{ id: 'hold', from: 0, to: round(total) }], u: () => 1 };
  const out = b.repeat(rhythm, (t, i) => { pose(from + i / fps); const a = TAU * i / (n * cycles); return { tracks: speed ? { belt: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)] } : {} }; }, { fps, log });
  if (miss.mm > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.mm.toFixed(1)} мм на ${miss.t.toFixed(2)} с`);
  const ys = Array.from({ length: 100 }, (_, i) => height(T / 2 * i / 100)), all = Array.from({ length: 200 }, (_, i) => ({ t: T * i / 200, ...leg(T * i / 200) })), top = (g) => all.reduce((p, s) => (g(s) > g(p) ? s : p));
  const hi = top((s) => s.thigh), kn = top((s) => s.knee), lo = all.filter((s) => !s.up).reduce((p, s) => (s.knee < p.knee ? s : p));
  log(`темп ${(120 / T).toFixed(0)} шагов в минуту, таз ${cm(Math.min(...ys))}–${cm(Math.max(...ys))} см; бедро до ${hi.thigh.toFixed(0)}° (${hi.t.toFixed(2)} с), колено до ${kn.knee.toFixed(0)}° (${kn.t.toFixed(2)} с), на опоре от ${lo.knee.toFixed(0)}°`);
  check(fig, out.frames.slice(0, n), { fps, ground, speed, n, up: (i) => { const g = leg(from + i / fps); return g.up; } }, log);
  return { frames: out.frames, tempo: rhythm, body: b, pose, leg, extra: { fps, ...(Object.keys({ ...out.tracks, ...tracks }).length ? { tracks: { ...out.tracks, ...tracks } } : {}), levels, gear: gear(round(speed * T * cycles)) } };
}

/** Не скользит ли опорная стопа относительно земли и не проходит ли что-нибудь сквозь неё. */
export function check(fig, frames, { fps, ground = 0, speed = 0, n, up }, log) {
  for (const s of SIDES) {
    const part = fig.select(new RegExp(`^(foot|toes)_${s}`)), start = new Map();
    let slip = 0, deep = 0, when = 0;
    for (let i = 0; i < 2 * n; i++) {
      const { P } = fig.surface(frames[i % n].world, part);
      for (let v = 0; v < part.ids.length; v++) {
        const y = P[v * 3 + 1] - ground, x = P[v * 3], z = P[v * 3 + 2] + speed / fps * i;
        if (y < deep) { deep = y; when = (i % n) / fps; }
        if (y > 0) { start.delete(v); continue; }
        const w = start.get(v);
        if (!w) start.set(v, [x, z]); else slip = Math.max(slip, Math.hypot(x - w[0], z - w[1]));
      }
    }
    if (up && s === 'r') { // просвет под маховой стопой по кадрам
      const low = Array.from({ length: n }, (_, i) => { if (!up(i)) return null; const { P } = fig.surface(frames[i].world, part); let m = Infinity; for (let v = 1; v < P.length; v += 3) m = Math.min(m, P[v]); return `${((m - ground) * 1000).toFixed(0)}`; });
      log(`просвет под маховой стопой, мм: ${low.map((v) => v ?? '·').join(' ')}`);
    }
    log(`стопа ${s}: скользит до ${(slip * 1000).toFixed(1)} мм, утоплена до ${(-deep * 1000).toFixed(1)} мм (${when.toFixed(2)} с)`);
  }
}
