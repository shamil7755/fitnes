// Бег с любым рисунком шагов: беговые упражнения, многоскоки, скачки на одной ноге, разгон и торможение.
// Человек остаётся в кадре, под ним едет земля. В отличие от walks-drill.mjs у каждой ноги свой список касаний на весь повтор, скорость земли может меняться,
// а высота таза получается сама: в полёте центр тяжести летит по параболе, на опоре — самый плавный ход с теми же скоростями по краям; задано только,
// насколько согнуты колени при касании и отрыве. Стоящая стопа едет вместе с землёй и перекатывается без скольжения (rolling из gait.mjs).
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { Body, SIDES, Y, cm, flip, flipQ, spin } from './body.mjs';
import { G } from './jumps-air.mjs';
import { FIST, rolling } from './gait.mjs';
import { clamped } from './walks-drill.mjs';
import { hullOf } from './plyo-body.mjs';

const TAU = Math.PI * 2, SINK = 0.0015, E = 1e-4;
export const mod = (t, T) => ((t % T) + T) % T;
export const wave = (f, at = 0) => Math.cos(TAU * (f - at));
/** Плавно от a к b за отрезок [t0, t1]. */
export const ease = (t, t0, t1, a = 0, b = 1) => { const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); return a + (b - a) * u * u * (3 - 2 * u); };

/**
 * Перекат стопы: heel(t) — насколько поднята пятка, °, tip(t) — насколько под конец отрываются и пальцы.
 * land — при касании (минус — встаёт на пятку), low — как низко она опускается, leave — при отрыве; down и up — за сколько секунд ложится и отрывается.
 */
export const roll = (on, off, { land = 16, low = 4, leave = 46, down = 0.1, up = 0.12, pow = 2, tip = 6 } = {}) => ({
  heel: (t) => low + (land - low) * Math.max(0, 1 - (t - on) / down) ** 2 + (leave - low) * Math.max(0, 1 - (off - t) / up) ** pow, // пятка опускается сразу, как только носок коснулся: пружинит стопа, а не колено
  tip: (t) => tip * Math.max(0, 1 - (off - t) / (up * 0.45)) ** 2,
});
/** Левая нога повторяет правую на полрисунка позже. */
export const both = (T, list) => ({ r: list, l: list.map((c) => ({ ...c, on: c.on + T / 2, off: c.off + T / 2, heel: (t) => c.heel(t - T / 2), tip: (t) => c.tip?.(t - T / 2) ?? 0 })) });

/** Два отрезка кривой пятой степени: третья и четвёртая производные по краям. */
const ends = ([y0, v0, a0], [y1, v1, a1], h) => {
  const V0 = v0 * h, V1 = v1 * h, A0 = a0 * h * h, A1 = a1 * h * h, d = y1 - y0 - V0 - A0 / 2, e = V1 - V0 - A0, f = A1 - A0;
  const c3 = 10 * d - 4 * e + f / 2, c4 = -15 * d + 7 * e - f, c5 = 6 * d - 3 * e + f / 2;
  return { c: [y0, V0, A0 / 2, c3, c4, c5], from: [6 * c3 / h ** 3, 24 * c4 / h ** 4], to: [(6 * c3 + 24 * c4 + 60 * c5) / h ** 3, (24 * c4 + 120 * c5) / h ** 4] };
};
/** Самая плавная кривая по кругу T через узлы { t, y, v?, a? }: где скорость и ускорение не заданы, они такие, что ход нигде не дёргается. */
export function smoothest(nodes, T) {
  const k = [...nodes].sort((p, q) => p.t - q.t), n = k.length, open = k.flatMap((p, i) => (p.v === undefined ? [[i, 1], [i, 2]] : [])), at = k.map((p) => [p.y, p.v ?? 0, p.a ?? 0]);
  const gap = (i) => (i < n - 1 ? k[i + 1].t : k[0].t + T) - k[i].t;
  const error = () => k.flatMap((p, i) => { if (p.v !== undefined) return []; const q = (i + n - 1) % n, l = ends(at[q], at[i], gap(q)).to, r = ends(at[i], at[(i + 1) % n], gap(i)).from; return [l[0] - r[0], (l[1] - r[1]) * 0.1]; });
  if (open.length) { // уравнения линейные: столбцы — отклик на единицу
    const r0 = error(), A = open.map(([i, e]) => { at[i][e] = 1; const r = error(); at[i][e] = 0; return r.map((v, m) => v - r0[m]); }), m = open.length, M = r0.map((v, r) => [...A.map((c) => c[r]), -v]);
    for (let c = 0; c < m; c++) { let p = c; for (let r = c + 1; r < m; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < m; r++) if (r !== c) { const f = M[r][c] / M[c][c]; if (f) for (let e = c; e <= m; e++) M[r][e] -= f * M[c][e]; } }
    open.forEach(([i, e], r) => { at[i][e] = M[r][m] / M[r][r]; });
  }
  const parts = k.map((_, i) => ends(at[i], at[(i + 1) % n], gap(i)).c);
  return (t) => {
    const x = k[0].t + mod(t - k[0].t, T);
    let i = n - 1;
    while (i > 0 && k[i].t > x) i--;
    const u = (x - k[i].t) / gap(i), c = parts[i];
    return c[0] + u * (c[1] + u * (c[2] + u * (c[3] + u * (c[4] + u * c[5]))));
  };
}

/**
 * Бег с меняющейся скоростью: speed(t) — м/с, step(v) — сколько секунд длится шаг при такой скорости; за T должно пройти чётное число шагов, поэтому шаги чуть растягиваются.
 * Возвращает way(t) — путь, on — моменты касаний (правая, левая, правая, …), phase(t) — сколько циклов прошло: целое — касается правая, с половиной — левая.
 */
export function paced(T, speed, step) {
  const N = 6000, h = T / N, sum = (f) => { const a = [0]; for (let i = 1; i <= N; i++) a.push(a[i - 1] + ((f((i - 1) * h) + f(i * h)) / 2) * h); return a; }, read = (a) => (t) => { const x = Math.min(N, Math.max(0, t / h)), i = Math.min(N - 1, Math.floor(x)); return a[i] + (a[i + 1] - a[i]) * (x - i); };
  const way = read(sum(speed)), count = sum((t) => 1 / step(speed(t))), n = 2 * Math.round(count[N] / 2), k = n / count[N], steps = read(count);
  const when = (i) => { let lo = 0, hi = T; for (let q = 0; q < 40; q++) { const m = (lo + hi) / 2; if (steps(m) * k < i) lo = m; else hi = m; } return (lo + hi) / 2; };
  return { way, on: Array.from({ length: n }, (_, i) => when(i)), phase: (t) => (steps(t) * k) / 2 };
}

const SHARE = [0.22, 0.24, 0.22, 0.18, 0.14]; // как сгиб спины делится между позвонками
/** Корпус бегуна: таз идёт за коленом (knee — доля рисунка, в которой правое колено дальше всего впереди), плечи — навстречу, перекос — над опорной ногой. */
export const twist = (T, knee, { tilt = 3, turn = 4, list = 2, back = 6, look = 2, spine = 0 } = {}) => (t) => ({ tilt, turn: turn * wave(t / T, knee), list: list * wave(t / T, knee), back: -back * wave(t / T, knee), look, spine });
/** Руки бегуна: локти согнуты, правая впереди в доле рисунка at. */
export const runArms = (T, at, { mid = -14, amp = 28, elbow = 90, bend = 8, out = 15 } = {}) => (t, s) => { const w = wave(t / T + (s === 'r' ? 0 : 0.5), at); return { flexion: mid + amp * w, abduction: out, rotation: -18, elbow: elbow + bend * w, supination: -86, hand: 0, deviation: 0, protraction: 4 * w, elevation: -2 }; };

/**
 * spec:
 *   T — секунд в рисунке, cycles — сколько рисунков в повторе; speed — скорость земли назад, м/с (минус — человек движется спиной вперёд), или way(t) — сколько метров она проехала за время от 0 до t ≤ T;
 *   steps — { r: [...], l: [...] } (или both(T, [...])) — касания: { on, off, x, z, yaw, heel(t), tip(t), knee: [касание, середина, отрыв], low, swing }: x — голеностоп от середины наружу, z — где он
 *     посередине опоры от середины тела, если стопа стоит целиком (не задано — такое место, при котором таз касается на drop м ниже, чем отрывается); heel и tip — см. roll; knee — сгиб колена, °: середина — не обязательно (в доле low опоры или список [[доля, сгиб], …]), касание null — таз при касании
 *     на drop м ниже, чем был при отрыве; tall: [касание, отрыв] — вместо колена высота таза над опорой, м;
 *     swing — мах после этой опоры: { keys: [[доля маха, бедро, колено, стопа], …], wide }: бедро — к отвесу, стопа — к полу, носок вниз — минус; wide — насколько она обходит другую ногу, clear — просвет под ней посередине, м, claw — какую долю скорости земли стопа набирает назад к касанию, give — как быстро колено уже сгибается в этот миг, °/с;
 *     Чтобы касание не дёргалось: claw 1, give 400–500, сгиб в последней точке маха чуть меньше, чем при касании, а при прыжке на носок — ещё и land 27–30 с down 0.08 (сначала пружинит голеностоп);
 *     середину сгиба лучше не задавать: таз должен опуститься и подняться один раз за опору. Колено при отрыве 18–20° выглядит спокойнее, чем 13°;
 *   loose — { l: (t) => ({ thigh, knee, a, x }) } — нога, которая весь повтор в воздухе;
 *   trunk(t) — { tilt, turn, list — таз: наклон вперёд, поворот, перекос; spine — сгиб спины, back — поворот плеч в мире, bend — какую долю перекоса корпус возвращает, look и gaze — наклон и поворот головы в мире };
 *   arms(t, s) — углы для setArm; side(t), ahead(t) — таз вбок и вперёд; drift — насколько таз уступает рукам и ногам вперёд-назад, чтобы центр тяжести шёл ровно; heed — насколько уступает им вверх-вниз (1 — центр тяжести летит точно по параболе; меньше — таз не проваливается при высоком махе прямой ногой);
 *   nodes — ещё узлы высоты таза над опорой: { t, y } или { t, s, knee } (по стоящей ноге s), нужны там, где человек стоит;
 *   from — с какого момента начинается показ, phases — отрезки [{ id, dur }] для подписей (иначе один hold на всё).
 */
export function runner(fig, log, spec) {
  const { T, cycles = 1, fps = 60, speed = 0, ground = 0, steps, loose = {}, trunk, arms, side = () => 0, ahead = () => 0, drift = 1, heed = 1, nodes = [], hands = FIST, from = 0, phases, levels, gear = () => [] } = spec;
  const b = new Body(fig), R = rolling(fig), J = (n) => fig.rig.joints[fig.rig.index.get(n)].offset, l1 = J('shin_r').length(), l2 = J('foot_r').length(), full = l1 + l2, half = Math.abs(J('thigh_r').x);
  for (const s of SIDES) b.fingers[s] = hands[s] ?? hands;
  const own = spec.way ?? ((t) => speed * t), LOOP = own(T) - own(0), way = (t) => { const n = Math.floor(t / T + 1e-9); return own(t - n * T) + n * LOOP; };
  const list = Object.fromEntries(SIDES.map((s) => [s, (steps[s] ?? []).map((c) => ({ x: 0.07, yaw: 4, tip: () => 0, low: 0.42, knee: [], drop: 0.012, ...c, z: c.z ?? 0, free: c.z === undefined, s })).sort((p, q) => p.on - q.on)]));

  // ---------- таз ----------
  const N = Math.round(T * fps * 2), lag = { y: new Float64Array(N), z: new Float64Array(N) }; // где центр тяжести относительно таза: уточняется по готовым позам
  const look = (a, t) => { const x = (mod(t, T) / T) * N, i = Math.floor(x), u = x - i, [p, q, r, w] = [-1, 0, 1, 2].map((k) => a[(i + k + N) % N]); return q + 0.5 * u * (r - p + u * (2 * p - 5 * q + 4 * r - w + u * (3 * (q - r) + w - p))); };
  let lift = () => 0;
  const flat = (t) => V(side(mod(t, T)), 0, ahead(mod(t, T)) - drift * look(lag.z, t));
  const hipsOf = (t) => { const p = flat(t); p.y = lift(t) - look(lag.y, t) + ground; return p; };
  /** Тазобедренный сустав как у правой ноги: у левой всё отражено. */
  const socket = (s, t, p) => { const o = trunk(mod(t, T)), k = s === 'r' ? 1 : -1; return V(-half, 0, 0).applyQuaternion(fig.rig.compose(fig.rig.index.get('pelvis'), { flexion: o.tilt ?? 0, rotation: k * (o.turn ?? 0), side_bend: k * (o.list ?? 0) })).add(V(k * p.x, p.y, p.z)); };

  // ---------- нога ----------
  const sole = (c, t) => {
    const a = -c.heel(t), tip = -c.tip(t), [z, y] = R.at(a, tip), sy = Math.sin(rad(c.yaw)), cy = Math.cos(rad(c.yaw));
    return { ankle: V(-c.x - z * sy, ground + y - SINK, c.z - (way(t) - way((c.on + c.off) / 2)) + z * cy), a, e: tip - a };
  };
  const onGround = (c, t) => {
    const f = sole(c, t), h = socket(c.s, t, hipsOf(t)), dz = f.ankle.z - h.z, dy = h.y - f.ankle.y, d = Math.hypot(dz, dy), m = Math.min(d, full - 1e-5);
    return { ...f, long: Math.hypot(d, f.ankle.x - h.x) - full, thigh: deg(Math.atan2(dz, dy) + Math.acos((l1 * l1 + m * m - l2 * l2) / (2 * l1 * m))), knee: deg(Math.acos((m * m - l1 * l1 - l2 * l2) / (2 * l1 * l2))) };
  };
  /** Высота таза над опорой, при которой колено ноги, стоящей в касании c, согнуто на knee °. */
  const level = (c, t, knee) => { const { ankle } = sole(c, t), h = socket(c.s, t, flat(t)); return ankle.y - ground + Math.sqrt(Math.max(0.01, l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(rad(knee)) - (ankle.x - h.x) ** 2 - (ankle.z - h.z) ** 2)) - h.y; };

  // ---------- высота ----------
  const all = [...list.r, ...list.l].sort((p, q) => p.on - q.on), stands = [];
  for (const c of all) { const g = stands.at(-1); if (!g || c.on > g.to + 1e-9) stands.push({ from: c.on, to: c.off, first: c, last: c }); else if (c.off > g.to) Object.assign(g, { to: c.off, last: c }); }
  if (stands.length > 1 && stands.at(-1).to >= stands[0].from + T - 1e-9) { const g = stands.pop(); Object.assign(stands[0], { from: g.from - T, first: g.first }); }
  const always = stands.length === 1 && stands[0].to - stands[0].from >= T - 1e-9, flights = always ? [] : stands.map((g, i) => ({ off: g.to, last: g.last, on: i + 1 < stands.length ? stands[i + 1].from : stands[0].from + T, next: stands[(i + 1) % stands.length].first }));
  const standing = (s, t) => { for (const c of list[s]) for (const n of [0, 1]) if (t + n * T >= c.on - 1e-9 && t + n * T <= c.off + 1e-9) return [c, t + n * T]; throw new Error(`нога ${s} на ${t.toFixed(2)} с не стоит`); };
  /** Где ставить стопу, чтобы при касании таз был на drop ниже, чем при отрыве. */
  const settle = (c) => {
    let lo = -0.5, hi = 0.3;
    for (let k = 0; k < 24; k++) { c.z = (lo + hi) / 2; if (level(c, c.on, c.knee[0] ?? 14) + look(lag.y, c.on) + c.drop > level(c, c.off, c.knee[2] ?? 14) + look(lag.y, c.off)) lo = c.z; else hi = c.z; }
  };
  const heights = () => {
    const out = [];
    for (const c of all) if (c.free) settle(c);
    for (const f of flights) {
      const air = f.on - f.off, y0 = (f.last.tall?.[1] ?? level(f.last, f.last.off, f.last.knee[2] ?? 14)) + look(lag.y, f.off), y1 = (f.next.tall?.[0] != null ? f.next.tall[0] : f.next.knee[0] === null ? y0 - f.next.drop - look(lag.y, f.off) : level(f.next, f.next.on, f.next.knee[0] ?? 16)) + look(lag.y, f.on), v = (y1 - y0) / air + (G * air) / 2;
      Object.assign(f, { air, v, top: v > 0 ? (v * v) / (2 * G) : 0, down: y1 - y0 });
      out.push({ t: mod(f.off, T), y: y0, v, a: -G }, { t: mod(f.on, T), y: y1, v: v - G * air, a: -G });
    }
    for (const c of all) if (c.knee[0] != null && !flights.some((f) => f.next === c)) out.push({ t: mod(c.on, T), y: level(c, c.on, c.knee[0]) + look(lag.y, c.on) });
    for (const c of all) if (c.knee[1] != null) for (const [k, knee] of Array.isArray(c.knee[1]) ? c.knee[1] : [[c.low, c.knee[1]]]) { const t = c.on + k * (c.off - c.on); out.push({ t: mod(t, T), y: level(c, t, knee) + look(lag.y, t) }); }
    for (const p of nodes) { const t = mod(p.t, T); out.push({ t, y: (p.knee === undefined ? p.y : level(...standing(p.s, t), p.knee)) + look(lag.y, t), ...(p.v === undefined ? {} : { v: p.v, a: p.a ?? 0 }) }); }
    lift = smoothest(out, T);
  };

  // ---------- мах ----------
  const swings = {};
  const turnUp = () => {
    for (const s of SIDES) swings[s] = list[s].map((c, i) => {
      const next = list[s][(i + 1) % list[s].length], wrap = i + 1 === list[s].length ? T : 0, on = next.on + wrap, len = on - c.off, own = { off: c.off, on, clear: c.swing.clear ?? 0.022 };
      const A = onGround(c, c.off), A1 = onGround(c, c.off - E), B = onGround(next, next.on), B1 = onGround(next, next.on + E), g = c.swing, most = { thigh: [-220, 260], knee: [-120, 400], a: [-700, 400] }, late = { knee: [-200, g.give ?? 40], a: [-160, 100] };
      const cut = ([lo, hi], v) => Math.min(hi, Math.max(lo, v)); // после отрыва нога почти сразу перестаёт разгибаться, а к касанию начинает сгибаться не быстрее give
      const v = (way(next.on + E) - way(next.on - E)) / (2 * E), bend = cut(late.knee, (B1.knee - B.knee) / E), r1 = l1 * Math.cos(rad(B.thigh)), r2 = l2 * Math.cos(rad(B.thigh - B.knee)), claw = (r2 * bend - deg((g.claw ?? 0.6) * v)) / (r1 + r2); // к касанию стопа уже идёт назад вместе с землёй
      ['thigh', 'knee', 'a'].forEach((k, j) => { own[k] = clamped([[c.off, A[k]], ...g.keys.map((p) => [c.off + p[0] * len, p[j + 1]]), [on, B[k]]], cut(most[k], (A[k] - A1[k]) / E), k === 'thigh' ? claw : k === 'knee' ? bend : cut(late.a, (B1.a - B.a) / E)); });
      own.x = clamped([[c.off, A.ankle.x], [(c.off + on) / 2, (A.ankle.x + B.ankle.x) / 2 - (g.wide ?? 0)], [on, B.ankle.x]], 0, 0);
      own.e = clamped([[c.off, A.e], [c.off + 0.42 * len, 5], [c.off + 0.7 * len, 4], [on, B.e]], Math.max(-600, (A.e - A1.e) / E), 0);
      return own;
    });
  };
  /** Маховая стопа держится над землёй: clear — просвет посередине маха, м; к отрыву и касанию он сходит на нет. */
  const above = (g, since, until, clear) => {
    const near = (x, d) => ease(x, 0, d), c = clear * near(since, 0.09) * near(until, 0.08), k = 0.004 * near(since, 0.05) * near(until, 0.05) + 1e-7, x = (c - (g.ankle.y - ground - R.low(g.a, g.e))) / k;
    g.ankle.y += x > 30 ? x * k : k * Math.log(1 + Math.exp(x));
    return g;
  };
  const hang = (f, h) => { const { thigh, knee } = f, shin = thigh - knee; return { ...f, ankle: V(f.x, h.y - l1 * Math.cos(rad(thigh)) - l2 * Math.cos(rad(shin)), h.z + l1 * Math.sin(rad(thigh)) + l2 * Math.sin(rad(shin))), up: true }; };
  const leg = (s, t0) => {
    const t = mod(t0, T);
    if (!list[s].length) { const f = loose[s](t); return hang({ e: 4, x: -0.075, ...f }, socket(s, t, hipsOf(t))); }
    for (const u of [t, t + T]) {
      const c = list[s].find((k) => u >= k.on - 1e-9 && u <= k.off + 1e-9);
      if (c) return { ...onGround(c, u), up: false, yaw: c.yaw };
      const w = swings[s].find((k) => u > k.off && u < k.on);
      if (w) return { ...above(hang({ thigh: w.thigh(u), knee: Math.max(1.5, w.knee(u)), a: w.a(u), e: w.e(u), x: w.x(u) }, socket(s, u, hipsOf(u))), u - w.off, w.on - u, w.clear), yaw: list[s][0].yaw };
    }
    throw new Error(`нет ноги ${s} на ${t}`);
  };

  // ---------- всё тело ----------
  const miss = { mm: 0, t: 0 };
  const pose = (t0) => {
    const t = mod(t0, T), k = { tilt: 3, turn: 0, list: 0, spine: 0, back: 0, bend: 0.9, look: 2, gaze: 0, ...trunk(t) }, spine = Array.isArray(k.spine) ? k.spine : SHARE.map((v) => v * k.spine), lean = k.tilt + spine.reduce((p, v) => p + v, 0), bend = -k.list * k.bend;
    b.pelvis = { flexion: k.tilt, rotation: k.turn, side_bend: k.list };
    b.spine = { flexion: spine, rotation: (k.back - k.turn) / 5, side_bend: bend / 5 };
    b.neck = { flexion: (k.look - lean) / 3, rotation: (k.gaze - k.back) / 3, side_bend: -(k.list + bend) / 3 };
    for (const s of SIDES) b.setArm(s, arms(t, s));
    b.hipsAt(hipsOf(t));
    for (const s of SIDES) {
      const g = leg(s, t), yaw = g.yaw ?? 4, base = spin(Y, R.yaw - yaw), dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), axis = Y.clone().cross(dir).normalize(), up = (a) => new THREE.Quaternion().setFromAxisAngle(axis, rad(-a)).multiply(base);
      // колено смотрит поперёк линии «таз — голеностоп», чуть наружу, как носок
      const h = socket(s, t, hipsOf(t)), dz = g.ankle.z - h.z, dy = h.y - g.ankle.y, n = Math.hypot(dz, dy), pole = V(-Math.sin(rad(yaw * 0.6)), dz / n, dy / n), side = (v) => (s === 'l' ? flip(v) : v), sideQ = (q) => (s === 'l' ? flipQ(q) : q);
      const r = b.legTo(s, { p: side(g.ankle), q: sideQ(up(g.a)), toes: sideQ(up(g.a + g.e)), pole: side(pole) });
      if (r.miss > miss.mm) Object.assign(miss, { mm: r.miss, t, s });
    }
  };
  // центр тяжести относительно таза меняется вместе с руками и ногами, а они — вместе с высотой таза: сходится за три-четыре круга
  for (let k = 0; k < 4; k++) {
    heights(); turnUp();
    const y = [], z = [];
    for (let i = 0; i < N; i++) { pose((T * i) / N); const c = b.com(), h = b.hips(); y.push(c.y - h.y); z.push(c.z - h.z); }
    const mean = z.reduce((p, v) => p + v, 0) / N;
    const height = y.reduce((p, v) => p + v, 0) / N;
    y.forEach((v, i) => { lag.y[i] = height + heed * (v - height); lag.z[i] = z[i] - mean; });
  }
  heights(); turnUp();
  Object.assign(miss, { mm: 0, t: 0 });

  // ---------- кадры ----------
  const n = Math.round(T * fps), total = (n * cycles) / fps, track = Math.abs(LOOP) > 1e-6, whole = Math.abs(LOOP) * cycles;
  if (Math.abs(n / fps - T) > 1e-6) throw new Error(`рисунок ${T} с не делится на кадры`);
  let at = 0;
  const rhythm = { total, phases: (phases ?? [{ id: 'hold', dur: total }]).map((p) => ({ id: p.id, from: round(at), to: round(at += p.dur), ...(p.side ? { side: p.side } : {}) })), u: () => 1 };
  if (Math.abs(at - total) > 1e-3) throw new Error(`отрезки — ${at.toFixed(3)} с, а повтор — ${total.toFixed(3)} с`);
  rhythm.phases.at(-1).to = round(total);
  const out = b.repeat(rhythm, (t, i) => { spec.before?.(b, from + i / fps, i / fps); pose(from + i / fps); spec.after?.(b, from + i / fps, i / fps); const a = (TAU * (way(from + i / fps) - way(from))) / whole; return { tracks: track ? { belt: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)] } : {} }; }, { fps, log });
  if (miss.mm > 0.5) log(`НОГА ${miss.s} НЕ ДОСТАЁТ ${miss.mm.toFixed(1)} мм на ${miss.t.toFixed(2)} с`);
  report({ list, all, flights, lift: (t) => hipsOf(t).y - ground, leg, T, n, speed: LOOP / T, way }, log);
  check(fig, out.frames.slice(0, n), { fps, ground, way: (i) => way(from + i / fps), n, up: (s, i) => leg(s, from + i / fps).up }, log);
  const extra = { fps, ...(Object.keys(out.tracks).length ? { tracks: out.tracks } : {}), levels, hull: hullOf(b, out.frames.slice(0, spec.before || spec.after ? undefined : n)), gear: gear(round(whole)) };
  return { frames: out.frames, tempo: rhythm, body: b, pose, leg, extra };
}

/** Что получилось: ритм, полёты, углы на опоре и в махе. */
function report({ list, all, flights, lift, leg, T, n, speed, way }, log) {
  const ys = Array.from({ length: 2 * n }, (_, i) => lift((T * i) / (2 * n)));
  log(`скорость ${speed.toFixed(2)} м/с, касаний ${(all.length / T).toFixed(2)} в секунду, таз ${cm(Math.min(...ys))}–${cm(Math.max(...ys))} см; полёты: ${flights.map((f) => `${(f.air * 1000).toFixed(0)} мс, вверх ${cm(f.top)}, касание ниже отрыва на ${cm(-f.down)} см`).slice(0, 12).join('; ') || 'нет'}`);
  for (const s of SIDES) {
    const rows = list[s].slice(0, 12).map((c) => { const k = Array.from({ length: 21 }, (_, i) => leg(s, c.on + ((c.off - c.on) * i) / 20)), deep = k.reduce((p, v) => (v.knee > p.knee ? v : p)); return `${c.on.toFixed(2)}–${c.off.toFixed(2)}: стопа от ${cm(k[0].ankle.z)} до ${cm(k[20].ankle.z)} (${cm(way(c.off) - way(c.on))}), колено ${k[0].knee.toFixed(0)} → ${deep.knee.toFixed(0)} → ${k[20].knee.toFixed(0)}, бедро ${k[0].thigh.toFixed(0)} → ${k[20].thigh.toFixed(0)}, пятка ${(-k[0].a).toFixed(0)} → ${Math.min(...k.map((v) => -v.a)).toFixed(0)} → ${(-k[20].a).toFixed(0)}, голеностоп ${(k[0].a - k[0].thigh + k[0].knee).toFixed(0)} → ${Math.max(...k.map((v) => v.a - v.thigh + v.knee)).toFixed(0)} → ${(k[20].a - k[20].thigh + k[20].knee).toFixed(0)}`; });
    if (rows.length) log(`опора ${s}: ${rows.join(' | ')}`);
    const air = Array.from({ length: 4 * n }, (_, i) => ({ t: (T * i) / (4 * n), ...leg(s, (T * i) / (4 * n)) })), up = air.filter((v) => v.up), top = (g) => up.reduce((p, v) => (g(v) > g(p) ? v : p));
    if (up.length) { const hi = top((v) => v.thigh), lo = top((v) => -v.thigh), kn = top((v) => v.knee), st = top((v) => -v.knee), sh = top((v) => v.thigh - v.knee); log(`мах ${s}: бедро от ${lo.thigh.toFixed(0)}° (${lo.t.toFixed(2)}) до ${hi.thigh.toFixed(0)}° (${hi.t.toFixed(2)}), колено от ${st.knee.toFixed(0)}° (${st.t.toFixed(2)}) до ${kn.knee.toFixed(0)}° (${kn.t.toFixed(2)}), голень вперёд до ${(sh.thigh - sh.knee).toFixed(0)}° (${sh.t.toFixed(2)})`); }
  }
}

/** Едет ли стоящая стопа вместе с землёй (в кадрах и посередине между ними), не уходит ли она в неё, и какой просвет под маховой. */
export function check(fig, frames, { fps, ground = 0, way, n, up }, log) {
  const rig = fig.rig;
  for (const s of SIDES) {
    const part = fig.select(new RegExp(`^(foot|toes)_${s}`)), start = new Map(), low = [];
    let slip = 0, deep = 0, when = 0, half = 0, mid = 0;
    const between = (i) => { const a = frames[i % n], c = frames[(i + 1) % n]; return fig.surface(rig.world(a.q.map((q, k) => q.clone().slerp(c.q[k], 0.5)), a.shift.clone().lerp(c.shift, 0.5)), part).P; };
    const at = (i) => fig.surface(frames[i % n].world, part).P;
    for (let i = 0; i < 2 * n; i++) {
      const P = at(i), w = way(i);
      let least = Infinity;
      for (let v = 0; v < part.ids.length; v++) {
        const y = P[v * 3 + 1] - ground, x = P[v * 3], z = P[v * 3 + 2] + w;
        least = Math.min(least, y);
        if (y < deep) { deep = y; when = (i % n) / fps; }
        if (y > 0.0005) { start.delete(v); continue; }
        const p = start.get(v);
        if (!p) start.set(v, [x, z]); else slip = Math.max(slip, Math.hypot(x - p[0], z - p[1]));
      }
      if (i < n) {
        low.push(up(s, i) ? (least * 1000).toFixed(0) : '·');
        const M = between(i), Q = at(i + 1), w2 = way(i + 1);
        for (let v = 0; v < part.ids.length; v++) {
          mid = Math.min(mid, M[v * 3 + 1] - ground);
          if (P[v * 3 + 1] - ground < 0.0005 && Q[v * 3 + 1] - ground < 0.0005) half = Math.max(half, Math.abs(M[v * 3 + 2] - (P[v * 3 + 2] + Q[v * 3 + 2]) / 2), Math.abs(P[v * 3 + 2] + w - Q[v * 3 + 2] - w2));
        }
      }
    }
    log(`стопа ${s}: скользит до ${(slip * 1000).toFixed(1)} мм, утоплена до ${(-deep * 1000).toFixed(1)} мм (${when.toFixed(2)} с от начала показа); между кадрами — сдвиг ${(half * 1000).toFixed(1)}, утоплена ${(-mid * 1000).toFixed(1)} мм; просвет в махе, мм: ${low.join(' ')}`);
  }
}
