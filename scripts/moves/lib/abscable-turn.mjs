// Повороты с тросом сбоку: стопы поворачиваются на носках, таз и грудь идут за руками, рукоять держат две руки.
import * as THREE from 'three';
import { lay } from '../../../src/body/gear/bands.ts';
import { V, elbowTo, rad, round, s5 } from './kit.mjs';
import { SIDES, along, at, cm } from './body.mjs';
import { chestOf, turnOf } from './still-abs.mjs';

/** Стопа поворачивается на подушечке, которая стоит на месте: ball — где подушечка [от середины, z]. Возвращает (носок наружу, пятка поднята) → стопа для Body.step. */
export function pivot(fig, ball) {
  const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r'), long = Math.hypot(a.x - t.x, a.z - t.z);
  return (yaw, heel = 0) => ({ x: ball[0] - long * Math.sin(rad(yaw)), z: ball[1] - long * Math.cos(rad(yaw)), yaw, heel: Math.max(heel, 0.01) });
}

/** Встать: таз на высоте hip, центр тяжести (с грузом load) над точкой [x, z]. Возвращает ноги — как Body.steps. */
export function weigh(b, { hip, over: [x, z], feet, load }, times = 3) {
  b.shift.y += hip - b.hips().y;
  for (let i = 0; i < times; i++) { b.steps(feet); const c = b.com(load?.()); b.shift.x += x - c.x; b.shift.z += z - c.z; }
  return b.steps(feet);
}
export const legsText = (legs) => `колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, не достаёт ${legs.map((l) => l.miss.toFixed(0)).join(' и ')} мм`;

/**
 * Запомнить, как грудь стоит сейчас: потом точки и направления, заданные для этого положения, едут вместе с ней.
 * Возвращает () => { p(точка), d(направление), q(поворот) } для нынешнего положения груди.
 */
export function withChest(b) {
  const back = chestOf(b).invert();
  return () => { const m = chestOf(b).multiply(back), q = turnOf(m); return { p: (v) => v.clone().applyMatrix4(m), d: (v) => v.clone().applyQuaternion(q), q: (r) => q.clone().multiply(r) }; };
}

/**
 * Ритм из отрезков, где каждая часть движения идёт своим путём: list — [{ id, dur, side?, …значения к концу отрезка }], start — значения в начале.
 * at(t) → все значения, u(t) — значение main.
 */
export function stages(list, start, main) {
  const total = round(list.reduce((s, p) => s + p.dur, 0)), rows = [];
  let from = 0, was = { ...start };
  for (const { id, dur, side, ease = s5, ...to } of list) { const next = { ...was, ...to }; rows.push({ id, side, from: round(from), to: round(from += dur), a: was, b: next, ease }); was = next; }
  for (const k of Object.keys(start)) if (Math.abs(was[k] - start[k]) > 1e-9) throw new Error(`ритм не замкнут: ${k} ${was[k]} вместо ${start[k]}`);
  const at = (t) => { const x = ((t % total) + total) % total, r = rows.find((p) => x < p.to) ?? rows.at(-1), k = r.ease((x - r.from) / (r.to - r.from)); return Object.fromEntries(Object.keys(start).map((n) => [n, r.a[n] + (r.b[n] - r.a[n]) * k])); };
  return { total, phases: rows.map(({ id, side, from, to }) => ({ id, ...(side ? { side } : {}), from, to })), at, u: (t) => at(t)[main ?? Object.keys(start)[0]] };
}

/**
 * Туда и обратно — одной дорогой: pose(u, iters) подбирает руки, а здесь они один раз находятся для всего пути и сглаживаются.
 * Возвращает u → поставить руки так, как они стоят в этом месте пути: подбор каждого кадра начинается отсюда, а не с прошлого кадра.
 */
export function route(b, pose, { n = 40, sweeps = 2, soften = 2, iters = 60, sides = ['r', 'l'] } = {}) {
  const KEYS = ['elbow', 'supination', 'hand', 'deviation'], rows = [], take = () => Object.fromEntries(sides.map((s) => { const a = b.rebase(s); return [s, { ...a, quat: a.quat.clone() }]; }));
  for (let i = n; i >= 0; i--) pose(i / n, iters);
  for (let k = 0; k < sweeps; k++) {
    for (let i = 0; i <= n; i++) pose(i / n, iters);
    for (let i = n; i >= 0; i--) { pose(i / n, iters); rows[i] = take(); }
  }
  const mix = (a, c, k) => ({ ...a, quat: a.quat.clone().slerp(c.quat, k), ...Object.fromEntries(KEYS.map((x) => [x, a[x] + (c[x] - a[x]) * k])) });
  for (let k = 0; k < soften; k++) { const was = rows.slice(); for (let i = 1; i < n; i++) rows[i] = Object.fromEntries(sides.map((s) => [s, mix(was[i][s], mix(was[i - 1][s], was[i + 1][s], 0.5), 0.5)])); }
  return (u) => { const x = Math.min(1, Math.max(0, u)) * n, i = Math.min(n - 1, Math.floor(x)); for (const s of sides) { const { protraction, elevation } = b.arm[s]; b.arm[s] = { ...mix(rows[i][s], rows[i + 1][s], x - i), protraction, elevation }; } };
}

/** Плавный путь через узлы: list — [[u, V], …] по порядку. Возвращает u → точку. */
export function through(list) {
  const slope = list.map(([u, p], i) => { const a = list[Math.max(0, i - 1)], b = list[Math.min(list.length - 1, i + 1)]; return i && i < list.length - 1 ? b[1].clone().sub(a[1]).divideScalar(b[0] - a[0]) : V(0, 0, 0).add(list[i ? i : 1][1]).sub(list[i ? i - 1 : 0][1]).divideScalar(i ? u - a[0] : b[0] - u); });
  return (u) => {
    const i = Math.min(list.length - 2, Math.max(0, list.findIndex(([x]) => x > u) - 1)), j = u >= list.at(-1)[0] ? list.length - 2 : i, [u0, p0] = list[j], [u1, p1] = list[j + 1], h = u1 - u0, t = (u - u0) / h;
    return p0.clone().multiplyScalar((1 + 2 * t) * (1 - t) ** 2).addScaledVector(slope[j], h * t * (1 - t) ** 2).addScaledVector(p1, t * t * (3 - 2 * t)).addScaledVector(slope[j + 1], h * t * t * (t - 1));
  };
}

/**
 * Два кулака друг над другом на одной рукояти, как на бите: mid — точка между ними, axis — от больших пальцев к мизинцам, top — чей кулак сверху,
 * gap — половина расстояния между кулаками; pole — { r, l }, куда смотрят локти, turn — { r, l }, привычный поворот предплечий;
 * firm и hard — насколько важны направление рукояти и место кулака, side — [от, до], насколько запястье гнётся вбок (мягкая граница: жёсткая останавливает подбор). Возвращает { at, error }.
 */
export function stacked(b, { mid, axis, top = 'l', gap = 0.043 }, { pole, turn = {}, roll = 0.2, k = 160, firm = 8, hard = 5000, side, lim, ...more }, iters = 40) {
  const spots = {}, error = {}, n = axis.clone().normalize();
  for (const s of SIDES) {
    const p = spots[s] = mid.clone().addScaledVector(n, s === top ? -gap : gap);
    error[s] = b.reach(s, (h) => [at(h.hold, p, hard), along(h.dir, n, 57 * firm), elbowTo(h, pole[s], k), (h.a.supination - (turn[s] ?? -95)) * roll, side ? Math.max(0, side[0] - h.a.deviation, h.a.deviation - side[1]) * 1.5 : 0], { iters, stiff: 4, lim: { hand: [-40, 40], ...(side ? { deviation: [-60, 60] } : {}), ...lim }, ...more }).error;
  }
  return { at: spots, error };
}

/** Замкнутая лента через опоры over: длина в покое — чуть короче самого короткого положения (tight — во сколько раз она растянута уже в нём). */
export function ringBand(frames, tracks, { over, width, thick, tight = 1.04 }, log) {
  const hand = (g) => g && { p: V(...g), q: new THREE.Quaternion(...g.slice(3)) }, set = { over, width, thick, rest: 1e9, loop: true };
  const long = frames.map((_, i) => lay(set, { at: {}, grip: hand(tracks.grip[i]), gripL: hand(tracks.gripL?.[i]) }).length), rest = Math.min(...long) / tight;
  log?.(`петля: ${cm(Math.min(...long))}…${cm(Math.max(...long))} см, в покое ${cm(rest)}, растягивается до ${(Math.max(...long) / rest).toFixed(2)}`);
  return { kind: 'band', loop: true, over, width, thick, rest: round(rest) };
}

/** Насколько близко отрезок a–b проходит от участка тела part, м (from — с какого расстояния от a считать). */
export function clearance(b, part, a, c, from = 0) {
  const P = b.surface(part), d = c.clone().sub(a), L = d.length(), v = V(0, 0, 0);
  let m = Infinity;
  d.divideScalar(L);
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(a); const t = Math.min(L, Math.max(from, v.dot(d))); m = Math.min(m, v.addScaledVector(d, -t).length()); }
  return m;
}
/** Насколько скоба одиночной рукояти (размеры — onecable в raises.ts) не достаёт до участка тела part, м. */
export function bracket(b, s, part, wheel) {
  const h = b.hand(s), x = h.dir.clone(), y = wheel.clone().sub(h.hold);
  y.addScaledVector(x, -y.dot(x)).normalize();
  const pt = ([i, j]) => h.hold.clone().addScaledVector(x, 0.009 + i).addScaledVector(y, j), list = [[-0.07, 0], [-0.07, 0.085], [0, 0.205], [0.07, 0.085], [0.07, 0]].map(pt), hook = pt([0, 0.262]);
  return Math.min(...list.slice(1).map((p, i) => clearance(b, part, list[i], p)), clearance(b, part, list[2], hook)) - 0.0052;
}
