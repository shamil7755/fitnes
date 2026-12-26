// Выпады с шагом без штанги: стопа перекатывается через основание пальцев, поэтому стоящие пальцы лежат на полу неподвижно;
// в шаге стопа сначала поднимается, потом едет, и опускается, когда уже почти остановилась, — на отрыве и касании она не скользит.
import * as THREE from 'three';
import { V, deg, lerp, rad, s5 } from './kit.mjs';
import { SIDES, Y, cm, flip, flipQ, other, sign, spin } from './body.mjs';
import { cycle } from './cycle.mjs';
import { along, flow, footAt, footing, halve, legLevels, reachOf, sway, turns } from './lunge-kit.mjs';

const TOES = 0.075; // от основания пальцев до их кончиков, м
/** Спина изгибается только в груди: поясница остаётся прямой. */
export const chest = (v) => [0, 0, v, v, v];

/**
 * Правая стопа у места { x, z, y, yaw }: tilt > 0 — пятка поднята, пальцы лежат; tilt < 0 — стоит на пятке, носок поднят.
 * up — на сколько стопа поднята над опорой: пальцы тогда свисают, но не ниже опоры.
 */
export function pose(fig, at, tilt = 0, up = 0) {
  if (tilt <= 0) { const f = footAt(fig, at, tilt); return { ...f, p: f.p.add(V(0, up, 0)) }; }
  const { p, q } = footAt(fig, at, 0), w = fig.pose({}).world, yaw = at.yaw ?? 8, dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), axis = Y.clone().cross(dir).normalize();
  const rest = fig.joint(w, 'toes_r').sub(fig.joint(w, 'foot_r')).applyQuaternion(q), turn = (a) => new THREE.Quaternion().setFromAxisAngle(axis, rad(a));
  const droop = Math.min(tilt * 0.45, deg(Math.asin(Math.min(1, up / TOES))));
  return { p: p.add(rest).sub(rest.clone().applyQuaternion(turn(tilt))).add(V(0, up, 0)), q: turn(tilt).multiply(q), toes: turn(droop).multiply(q) };
}
/** Поставить ногу s; out — насколько колено смотрит наружу, °. */
export function put(b, s, { p, q, toes }, out = 0) {
  const side = (v) => (s === 'r' ? v.clone() : flip(v)), sideQ = (k) => (s === 'r' ? k : flipQ(k));
  return b.legTo(s, { p: side(p), q: sideQ(q), pole: V(sign(s) * Math.sin(rad(out)), 0, Math.cos(rad(out))), toes: toes ? sideQ(toes) : null });
}

/**
 * Шаг из from в to, k = 0…1 — доля пути: до off стопа стоит в from, после on — в to. tilt(k) — наклон стопы, lift — высота дуги, peak — где она выше всего;
 * wait — доля полёта в начале и в конце, когда стопа почти не едет вбок;
 * soft — больше 1: стопа отрывается и касается мягче.
 * when — { x, y, z }: в какой части полёта [от, до] стопа едет вдоль этой оси, если не так, как остальные (например, сначала назад, потом вбок).
 */
export function swing(fig, { from, to, tilt, air: [off, on], lift = 0.06, peak = 0.5, wait = [0.02, 0.03], when = {}, soft = 1 }) {
  // дуга начинается и кончается с заметной скоростью вверх и вниз: стопа отрывается сразу
  const arc = (x) => { const y = x < peak ? (x / peak) / 2 : 0.5 + (x - peak) / (1 - peak) / 2; return Math.sin(Math.PI * y) ** soft; };
  return (k) => {
    if (k <= off || k >= on) return pose(fig, k <= off ? from : to, tilt(k));
    const x = (k - off) / (on - off), part = ([a, b]) => s5(Math.min(1, Math.max(0, (x - a) / (b - a)))), all = [wait[0], 1 - wait[1]], g = part(all), up = lift * arc(x), a = tilt(k);
    const A = pose(fig, from, a, up), B = pose(fig, to, a, up), p = A.p.clone();
    for (const e of ['x', 'y', 'z']) p[e] = lerp(A.p[e], B.p[e], part(when[e] ?? all));
    return { p, q: A.q.slerp(B.q, g), toes: A.toes && B.toes ? A.toes.slerp(B.toes, g) : null };
  };
}

/** Мягкий минимум: таз не поднимается выше, чем позволяют ноги, и подходит к этой границе без рывка; soft — м. */
export function under(list, soft = 0.006) {
  const m = Math.min(...list);
  return m - soft * Math.log(list.reduce((s, v) => s + Math.exp((m - v) / soft), 0));
}
/** Таз не выше want и не выше, чем пускают ноги list: [[где голеностоп, самое прямое колено], …] по сторонам. note собирает, где нога мешает. */
export function hipUnder(b, want, legs, h, note, t) {
  const lim = Object.entries(legs).map(([s, [p, knee]]) => [s, limit(b, s, p, knee, h)]);
  if (note) for (const [s, y] of lim) if (y < want - 0.004) note.push([t, s, (want - y) * 1000]);
  return under([want, ...lim.map((l) => l[1])]);
}
export const tellHeld = (note, log) => { const m = new Map(); for (const [t, s, d] of note) m.set(`${t.toFixed(2)}${s}`, d.toFixed(0)); log(`таз придержан ногой, мм: ${[...m].slice(0, 40).map(([k, d]) => `${k} ${d}`).join(', ') || 'нет'}`); };
/** Самая большая высота таза, при которой нога дотягивается до голеностопа p (мир), а колено согнуто хотя бы на knee °; h — где сейчас середина таза. */
export function limit(b, s, p, knee, h) { const j = b.joint('thigh_' + s), d = reachOf(knee), r = Math.sqrt(Math.max(0, d * d - (j.x - p.x) ** 2 - (j.z - p.z) ** 2)); return p.y + r - (j.y - h.y); }

export const kneeGap = (b, s) => b.gap(b.patch('knee_' + s, new RegExp(`^(shin|thigh)(_ease\\d)?_${s}`)), Y, 0);
/** Не заходит ли одна голень и бедро в другую ногу: самое маленькое расстояние за повтор, мм. */
export function legsApart(b, frames, log, step = 3) {
  const A = b.patch('one', /^(shin|foot|toes|thigh)(_ease\d)?_r/, (p) => p[1] < 0.62), B = b.patch('two', /^(shin|foot|toes|thigh)(_ease\d)?_l/, (p) => p[1] < 0.62);
  let worst = Infinity, when = 0, where;
  for (let f = 0; f < frames.length; f += step) {
    const P = b.surface(A, frames[f].world), { P: Q, N } = b.fig.surface(frames[f].world, B);
    for (let i = 0; i < P.length; i += 9) {
      let best = Infinity, k = 0;
      for (let j = 0; j < Q.length; j += 6) { const d = (P[i] - Q[j]) ** 2 + (P[i + 1] - Q[j + 1]) ** 2 + (P[i + 2] - Q[j + 2]) ** 2; if (d < best) { best = d; k = j; } }
      const s = (P[i] - Q[k]) * N[k] + (P[i + 1] - Q[k + 1]) * N[k + 1] + (P[i + 2] - Q[k + 2]) * N[k + 2], v = Math.sign(s) * Math.sqrt(best);
      if (v < worst) { worst = v; when = frames[f].t; where = V(P[i], P[i + 1], P[i + 2]); }
    }
  }
  log(`между ногами не меньше ${(worst * 1000).toFixed(0)} мм (${when.toFixed(2)} с, у ${where.toArray().map(cm).join(' ')})`);
}
/** Ниже пола: самая глубокая точка стоп за повтор, мм. */
export function floorOf(b, frames, log, y = 0) {
  const part = b.patch('feet', /^(foot|toes)_/);
  let low = 0, t = 0;
  for (const f of frames) { const g = b.gap(part, Y, y, f.world); if (g < low) { low = g; t = f.t; } }
  log(`стопы ниже пола до ${(-low * 1000).toFixed(1)} мм (в ${t.toFixed(2)} с)`);
}
/** Колени по кадрам: видно рывки и слишком прямую ногу. */
export const kneeRow = (rows, log, each = 4) => log(`колени п/л: ${rows.filter((_, i) => i % each === 0).map((r) => `${r[0].toFixed(0)}/${r[1].toFixed(0)}`).join(' ')}`);

/** Нижнее положение: левая стопа впереди в stay, правая сзади на носке в over; заднее колено в T.gap от пола, колено впереди голеностопа на T.shin. Отсюда высота таза low и длина шага long. */
export function deep(b, { stay, over, T }) {
  const out = T.out ?? [0, 0];
  let low = 0.5, long = 0.85;
  const place = () => { b.hipsAt(V(T.shiftX ?? 0, low, T.hip - long)); return [put(b, 'l', pose(b.fig, stay), out[0]), put(b, 'r', pose(b.fig, { ...over, z: -long }, T.heel), out[1])]; };
  for (let i = 0; i < 4; i++) {
    low = halve((y) => { low = y; place(); return kneeGap(b, 'r') - (T.gap ?? 0.03); }, 0.36, 0.66);
    long = halve((z) => { long = z; place(); return T.shin - (b.joint('shin_l').z - b.joint('foot_l').z); }, T.long?.[0] ?? 0.6, T.long?.[1] ?? 1.05);
  }
  return { place, low, long };
}

/**
 * Поочерёдные выпады с возвратом: dir 1 — шаг вперёд, −1 — назад. hands: { set(first) — поставить руки, load(world) — груз, grips, gear(frames) }.
 * T: hip — таз впереди основания задней стопы, heel — задняя пятка, shin — колено впереди голеностопа, lean, neck — [стоя, внизу], over — задняя стопа внизу: x (минус — за серединой), out — куда смотрят колени внизу [передней, задней].
 * go: { air, tilt, heel, y(low), push(c0, c1, S), lift, peak, wait, when, turn } — см. swing; push — куда человек давит на пол [доля пути, м], x — в сторону стоящей ноги.
 */
export function lunges(fig, log, { b, hands, dir, rhythm: list, T, go: G, levels, check = false }) {
  const stay = { x: T.x ?? 0.1, z: 0, yaw: T.yaw ?? 6 }, rhythm = turns(list), out = T.out ?? [0, 0], over = { x: T.over ?? stay.x, yaw: T.back ?? stay.yaw };
  const torso = (k) => { b.pitch = lerp(...T.lean, k); b.spine = { ...b.spine, flexion: chest(lerp(...(T.spine ?? [-0.3, 0]), k)) }; b.neck = { flexion: lerp(...(T.neck ?? [-0.5, -2]), k) }; };
  const mass = () => b.com(hands.load());
  // стоя
  torso(0); b.hipsAt(V(0, 0.872, 0));
  for (const s of SIDES) put(b, s, pose(fig, stay));
  hands.set(true);
  for (let i = 0; i < 6; i++) { b.hipsAt(V(0, 0.872, b.hips().z)); for (const s of SIDES) put(b, s, pose(fig, stay)); hands.set(); b.shift.z += b.arch(stay) - mass().z; }
  for (const s of SIDES) put(b, s, pose(fig, stay));
  const c0 = mass();
  // внизу: левая впереди в нуле, правая сзади
  torso(1);
  const { place, low, long } = deep(b, { stay, over, T });
  const legs = place(); hands.set();
  const c1 = mass(), k1 = b.joint('shin_l'), k2 = b.joint('shin_r');
  if (dir > 0) c1.z += long;
  log(`внизу: таз ${cm(low)} см, шаг ${cm(long)} см, колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}° (${k1.toArray().map(cm).join(' ')}; ${k2.toArray().map(cm).join(' ')}), центр тяжести ${cm(c0.z)} → ${cm(c1.x)} ${cm(c1.z)}`);

  const y = flow(G.y(low)), push = G.push(c0.z, c1.z, c1.x), tilt = flow(G.tilt), heel = dir > 0 ? flow(G.heel) : () => 0, turn = flow([[0, 0], [0.6, G.turn ?? 3], [1, G.turn ?? 3]]);
  const cx = sway(along(rhythm, push.x, (W) => sign(other(W))), rhythm.total, G.rate ?? 2.5), cz = sway(along(rhythm, push.z), rhythm.total, G.rate ?? 2.5);
  const there = dir > 0 ? { ...stay, z: long } : { ...over, z: -long }, step = swing(fig, { ...G, from: stay, to: there, tilt });
  const front = flow([[0.05, 0], [1, out[0]]]), rear = flow([[0.05, 0], [1, out[1]]]), h = b.hips(), rows = [];
  h.set(0, 0.872, c0.z);
  let miss = 0, off = 0;
  const note = [];
  const body = (t) => {
    const { side: W } = rhythm.find(t), S = other(W), k = rhythm.down(t), c = sign(S), spinTo = -c * dir * turn(k);
    torso(k);
    b.spine.rotation = spinTo / 5; b.pelvis = { rotation: -spinTo };
    const ps = pose(fig, stay, heel(k)), pw = step(k), side = (s, p) => (s === 'r' ? p : flip(p)), [os, ow] = dir > 0 ? [rear(k), front(k)] : [front(k), rear(k)];
    let ls, lw;
    for (let i = 0; i < 5; i++) {
      b.hipsAt(h);
      h.y = hipUnder(b, y(k), { [S]: [side(S, ps.p), 6], [W]: [side(W, pw.p), 6] }, h, i === 4 && note, t);
      b.hipsAt(h);
      ls = put(b, S, ps, os); lw = put(b, W, pw, ow); if (i === 4 || !hands.late) hands.set();
      const m = mass(), ex = cx(t) - m.x, ez = cz(t) - m.z;
      off = Math.max(i === 4 ? Math.hypot(ex, ez) : 0, off);
      if (i < 4) { h.x += ex; h.z += ez; }
    }
    miss = Math.max(miss, ls.miss, lw.miss);
    rows.push(S === 'r' ? [ls.knee, lw.knee] : [lw.knee, ls.knee]);
    return { at: hands.at?.() };
  };
  const res = cycle(b, log, { rhythm, grips: hands.grips ?? '', pose: (_, t) => body(t), levels: legLevels(levels), gear: hands.gear ?? (() => []) });
  kneeRow(rows.slice(-res.frames.length), log);
  tellHeld(note, log);
  if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
  footing(b, res.frames, 0, log, { load: hands.load });
  floorOf(b, res.frames, log);
  if (check) legsApart(b, res.frames, log);
  return res;
}
