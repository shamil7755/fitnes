// Бой с тенью: удары с шагами, уклоны и нырки, удар ногой. Стойка, удары руками и постановка рук — lib/boxing.mjs;
// здесь боец ещё ходит по полу в любую сторону и по кругу (march), подпрыгивает и встаёт на одну ногу.
// Поза — те же числа, что у put из boxing.mjs, и ещё: kick — нога в воздухе, cy — высота центра тяжести вместо высоты таза.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5, tempo } from './kit.mjs';
import { Body, SIDES, X, Y, Z, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { loop, onBall } from './jumps-air.mjs';
import { CROSS, JAB, back, ball, curve, fighter, gaze, omit, pick, skin, stance, track } from './boxing.mjs';
import { PUNCH, beats, strike } from '../boxing.mjs';

const FPS = 30, THIGH = 0.4223, SHIN = 0.3995;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** Доля пути от a до b, плавно. */
export const ease = (t, a, b) => s5(clamp((t - a) / (b - a)));
/** Горка: 0 на краях, 1 посередине, без рывков. */
export const hump = (k) => (k <= 0 || k >= 1 ? 0 : 16 * (k * (1 - k)) ** 2);
/** Слить изменения c в позу a (меняется a). */
export const mix = (a, c) => { for (const [k, v] of Object.entries(c)) if (v && typeof v === 'object' && !Array.isArray(v)) mix((a[k] ??= {}), v); else a[k] = Array.isArray(v) ? [...v] : v; return a; };
/** Поза base с изменениями. */
export const pose = (base, ...more) => more.reduce(mix, structuredClone(base));

// ---------- ноги ----------
/** Стопа на полу или над ним: где голеностоп, как повёрнута стопа, куда смотрит колено. То же, что sole из boxing.mjs, но нога ещё не поставлена. */
function floorFoot(b, s, { x, z, yaw, heel = 0, up = 0, pole }) {
  onBall(b, { x: 0, z: 0 });
  const t = b.fig._toe.clone().applyQuaternion(spin(Y, b.fig._sole.yaw - yaw)), f = onBall(b, { x: x + t.x, z: z - t.z, yaw, heel }), side = (v) => (s === 'r' ? v.clone() : flip(v)), sq = (q) => (s === 'r' ? q.clone() : flipQ(q));
  f.p.y += up;
  const loose = Math.min(Math.max(0, heel) * 0.4, deg(Math.asin(Math.min(1, up / 0.15))));
  return { p: side(f.p), q: sq(f.q), pole: side(pole ? V(...pole) : f.dir), toes: sq(f.tip(heel < 0 ? heel : loose)) };
}
const basis = (d, a) => { const x = d.clone().normalize(), y = a.clone().addScaledVector(x, -a.dot(x)).normalize(); return new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)); };
/**
 * Нога в воздухе по углам: el — бедро от отвеса вперёд-вверх, ° (90 — вдоль пола), az — куда оно смотрит сверху, ° (0 — вперёд, плюс — влево),
 * bend — сгиб колена, side — в какую сторону уходит голень: 0 — под бедро, 90 — наружу (круговой удар), point — вытянут носок.
 */
function airFoot(b, s, { el, az, bend, side = 0, point = 40, toes = 0 }) {
  onBall(b, { x: 0, z: 0 });
  const k = s === 'r' ? 1 : -1, h = V(Math.sin(rad(az)), 0, Math.cos(rad(az))), c = Math.cos(rad(el)), n = Math.sin(rad(el));
  const d = h.clone().multiplyScalar(n).addScaledVector(Y, -c), n0 = h.clone().multiplyScalar(-c).addScaledVector(Y, -n), out = d.clone().cross(n0).multiplyScalar(-k), m = n0.multiplyScalar(Math.cos(rad(side))).addScaledVector(out, Math.sin(rad(side)));
  const cb = Math.cos(rad(bend)), sb = Math.sin(rad(bend)), shin = d.clone().multiplyScalar(cb).addScaledVector(m, sb), front = d.clone().multiplyScalar(sb).addScaledVector(m, -cb);
  const p = b.joint('thigh_' + s).addScaledVector(d, THIGH).addScaledVector(shin, SHIN), cp = Math.cos(rad(point)), sp = Math.sin(rad(point));
  const t = front.clone().multiplyScalar(cp).addScaledVector(shin, sp), up = front.clone().multiplyScalar(sp).addScaledVector(shin, -cp), yaw = b.fig._sole.yaw, d0 = V(-k * Math.sin(rad(yaw)), 0, Math.cos(rad(yaw)));
  const q = new THREE.Quaternion().setFromRotationMatrix(basis(t, up).multiply(basis(d0, Y).invert()));
  return { p, q, pole: m.clone().negate(), toes: toes ? new THREE.Quaternion().setFromAxisAngle(t.clone().cross(up).normalize(), rad(toes)).multiply(q) : q.clone() };
}
/** Поставить ногу: стопа на полу (feet), в воздухе (kick) или на пути между ними: kick.k — 0…1. */
function leg(b, s, p) {
  const f = floorFoot(b, s, p.feet[s]), a = p.kick?.[s];
  if (!a || a.k <= 0) return b.legTo(s, f);
  const g = airFoot(b, s, a), k = Math.min(1, a.k);
  if (k >= 1) return b.legTo(s, g);
  return b.legTo(s, { p: f.p.lerp(g.p, k), q: f.q.slerp(g.q, k), pole: f.pole.normalize().lerp(g.pole.normalize(), k), toes: f.toes.slerp(g.toes, k) });
}

/** Поставить тело в позу. Возвращает { info, off, legs }: строка для проверки, промах запястий, мм, и ноги. */
export function place(b, p, { rounds = 5 } = {}) {
  Object.assign(b, { yaw: p.yaw, pitch: p.pitch, roll: p.roll, spine: { flexion: p.flex, rotation: p.turn, side_bend: p.side } });
  if (p.cy === undefined) b.shift.y += p.hip - b.hips().y;
  let info = [], off = 0, legs;
  const down = () => { legs = Object.fromEntries(SIDES.map((s) => [s, leg(b, s, p)])); for (const s of SIDES) info.push(`${s} колено ${legs[s].knee.toFixed(0)}${legs[s].miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${legs[s].miss.toFixed(0)}` : ''}`); };
  const hands = () => {
    off = 0;
    for (const s of SIDES) {
      const a = p.arms[s];
      Object.assign(b.arm[s], { protraction: a.pro, elevation: a.up, hand: 0, deviation: a.dev, fixed: undefined });
      const to = b.joint(a.from ?? 'head').add(V(...a.at)), q = to.clone();
      for (let i = 0; i < 10; i++) { // почти прямая рука проскакивает цель туда-обратно, поэтому дальше первого раза поправка неполная
        b.aimAt(s, q, V(...a.pole), a.twist); Object.assign(b.arm[s], { hand: a.hand ?? 0, deviation: a.dev });
        const d = to.clone().sub(b.joint('hand_' + s));
        if (d.length() < 3e-4) break;
        q.addScaledVector(d, i ? 0.6 : 1);
      }
      const miss = b.joint('hand_' + s).distanceTo(to) * 1000;
      off = Math.max(off, miss);
      info.push(`${s} локоть ${b.arm[s].elbow.toFixed(0)}${miss > 2 ? ` мимо ${miss.toFixed(0)}` : ''}`);
    }
  };
  for (let i = 0; i < rounds; i++) {
    info = []; down(); gaze(b, V(...p.look), p.tilt); hands();
    const c = b.com(); b.shift.x += p.cx - c.x; b.shift.z += p.cz - c.z; if (p.cy !== undefined) b.shift.y += p.cy - c.y;
  }
  info = []; down(); const g = gaze(b, V(...p.look), p.tilt); hands();
  if (g > 3) info.push(`взгляд мимо на ${g.toFixed(0)}°`);
  return { info: info.join(', '), off, legs };
}

// ---------- шаги ----------
/**
 * Шаги в стойке. list — [{ t, d, to: [x, z, поворот], first, lift, push }]: за d секунд вся стойка переезжает в место to (м и ° от начала); первой переставляется стопа first
 * (ближняя к направлению), вторая догоняет; стоящая стопа не скользит. push — на сколько ° толкающая стопа приподнимает пятку, toe — на сколько ° шагающая первой тянет носок вверх. Повторяется через T.
 * Возвращает (t) → { F: место тела [x, z, °], feet: стопы от этого места, mid: 0…1 — середина шага }.
 */
export function march(S, T, list, { start = [0, 0, 0], lift = 0.035, push = 10, toe = 0 } = {}) {
  const spots = [start, ...list.map((s) => s.to)], end = spots.at(-1), lap = end.map((v, i) => v - start[i]); // полный круг: в конце тело повёрнуто на 360°
  const world = (s, [x, z, yaw]) => { const f = S.feet[s], k = s === 'l' ? 1 : -1, p = V(k * f.x, 0, f.z).applyAxisAngle(Y, rad(yaw)); return [x + p.x, z + p.z, yaw]; };
  const blend = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const at = (t) => {
    let F = start, foot = { l: world('l', start), r: world('r', start) }, up = { l: 0, r: 0 }, heel = { l: 0, r: 0 }, mid = 0;
    list.forEach((s, i) => {
      const a = spots[i], c = spots[i + 1], first = s.first, then = first === 'l' ? 'r' : 'l', w = s.shares ?? [0, 0.5, 0.42, 0.92], x = (t - s.t) / s.d;
      const body = ease(x, s.body?.[0] ?? -0.04, s.body?.[1] ?? 0.96);
      if (body > 0) F = blend(a, c, body);
      mid += hump(clamp(x));
      for (const [side, from, to] of [[first, w[0], w[1]], [then, w[2], w[3]]]) {
        const k = clamp((x - from) / (to - from));
        if (k <= 0) continue;
        // поворот вокруг соперника: стопа идёт по дуге вместе с местом, а не по хорде
        foot[side] = world(side, blend(a, c, s5(k)));
        up[side] += (s.lift ?? lift) * hump(k);
        if (side === first) heel[side] -= (s.toe ?? toe) * hump(k);
      }
      const p = s.push ?? push;
      heel[then] += p * hump(clamp((x + 0.12) / (w[2] + 0.2)));
    });
    return { F, foot, up, heel, mid };
  };
  return (time) => {
    const t = ((time % T) + T) % T, { F, foot, up, heel, mid } = at(t), out = {};
    for (const s of SIDES) {
      const k = s === 'l' ? 1 : -1, [x, z, yaw] = foot[s], p = V(x - F[0], 0, z - F[1]).applyAxisAngle(Y, rad(-F[2]));
      out[s] = { x: k * p.x, z: p.z, yaw: S.feet[s].yaw + k * (yaw - F[2]), up: up[s], heel: heel[s] };
    }
    return { F, feet: out, lap, mid };
  };
}

// ---------- весь повтор ----------
/**
 * Повтор по ключам, как fight из boxing.mjs. walk — шаги (march): стопы и место тела берутся из них, а ключи меняют остальное (feet в ключах тогда — добавка: heel, up, yaw).
 * edit(p, t) — последняя правка позы перед расчётом. more(t, res) — что ещё посчитать в кадре: { tracks, at }. lap — через сколько секунд повторяются ключи, если это чаще всего круга.
 */
export function bout(b, log, { T, base, keys = [], phases, levels, gear = () => [], grips = '', more, walk, edit, fps = FPS, rounds, every, fit, lap = T }) {
  const at = track(base, keys, lap), marks = new Set(keys.map(([t]) => Math.round((((t % T) + T) % T) * fps))), rows = [];
  let worst = 0, F = null, own = b.shift.clone();
  const plain = Object.getPrototypeOf(b).turn;
  b.turn = () => (F ? spin(Y, F[2]).multiply(plain.call(b)) : plain.call(b));
  const res = loop(b, log, {
    rhythm: tempo(phases), levels, gear, grips, fps,
    pose: (t) => {
      F = null; b.shift.copy(own);
      const p = at(t), w = walk?.(t);
      if (w) for (const s of SIDES) { const f = p.feet[s], z = base.feet[s]; p.feet[s] = { ...f, x: w.feet[s].x + f.x - z.x, z: w.feet[s].z + f.z - z.z, yaw: w.feet[s].yaw + f.yaw - z.yaw, up: f.up + w.feet[s].up, heel: f.heel + w.feet[s].heel }; }
      edit?.(p, t);
      const r = place(b, p, { rounds }), i = Math.round(t * fps);
      own = b.shift.clone();
      if (w) { F = w.F; b.shift.copy(own.clone().applyAxisAngle(Y, rad(F[2])).add(V(F[0], 0, F[1]))); }
      worst = Math.max(worst, r.off);
      if (every ? i % every === 0 : marks.has(i) || r.off > 3 || /НОГА|взгляд/.test(r.info)) rows[i] = `${t.toFixed(2)} ${r.info}, таз ${xyz(b.hips())}, голова ${xyz(b.joint('head'))}`;
      return more?.(t, r) ?? {};
    },
  });
  rows.forEach((r) => log(r));
  log(`запястья мимо цели до ${worst.toFixed(1)} мм`);
  if (fit) res.extra.fit = fit;
  return res;
}
/** Та же стойка, но впереди другая нога. */
export function mirrored(S) {
  const a = ({ at, pole, ...o }) => ({ ...o, at: [-at[0], at[1], at[2]], pole: [-pole[0], pole[1], pole[2]] });
  return { ...structuredClone(S), yaw: -S.yaw, roll: -S.roll, turn: -S.turn, side: -S.side, cx: -S.cx, tilt: -S.tilt, look: [-S.look[0], S.look[1], S.look[2]], feet: { l: { ...S.feet.r }, r: { ...S.feet.l } }, arms: { l: a(S.arms.r), r: a(S.arms.l) } };
}
/** Поза между a и b, доля k; у стоп и рук — каждое число отдельно. */
export function between(a, b, k) {
  if (typeof a === 'number') return typeof b === 'number' ? a + (b - a) * k : a;
  if (Array.isArray(a)) return a.map((v, i) => between(v, b[i], k));
  return a && typeof a === 'object' ? Object.fromEntries(Object.entries(a).map(([n, v]) => [n, b && n in b ? between(v, b[n], k) : v])) : a;
}
/** Живая стойка на шагах: на середине шага таз чуть опускается, кулаки и плечи едва заметно качаются — n раз за T секунд. */
export function alive(p, t, T, n, mid = 0, { dip = 0.014, sway = 1 } = {}) {
  const a = (2 * Math.PI * n * t) / T;
  p.hip -= dip * mid;
  p.yaw += 1.6 * sway * Math.sin(a); p.turn += 0.4 * sway * Math.sin(a + 0.7); p.flex += 0.4 * sway * Math.sin(a - 0.6);
  for (const [s, k] of [['l', 0], ['r', 1.1]]) { p.arms[s].at[1] += 0.007 * sway * Math.sin(a + k); p.arms[s].at[2] += 0.006 * sway * Math.cos(a + k); }
}
/** Вернуться из удара в стойку: руки к t, корпус и ноги чуть позже. */
export const home = (S, hit, t, late = 0.07) => { const h = back(S, hit); return [[t, { arms: h.arms }], [t + late, omit(h, 'arms')]]; };
/** Вернулась только одна рука. */
export const arm = (S, s, t) => [t, { arms: { [s]: S.arms[s] } }];
/** Насколько близко точки кожи к отрезку a–c, м, и где. */
export function toSegment(P, a, c) {
  const d = c.clone().sub(a), l = d.lengthSq();
  let best = Infinity, where = null;
  for (const p of P) { const k = clamp(p.clone().sub(a).dot(d) / l), m = p.distanceTo(a.clone().addScaledVector(d, k)); if (m < best) { best = m; where = p; } }
  return { gap: best, where };
}
export { floorFoot };
export { Body, CROSS, FPS, JAB, PUNCH, SIDES, V, X, Y, Z, back, ball, beats, cm, curve, deg, fighter, flip, flipQ, lerp, omit, pick, rad, round, skin, spin, stance, strike, tempo, track, xyz };
