// Боковые прыжки с ноги на ногу («конькобежец»): толчок одной ногой вбок, полёт по параболе, мягкое приземление на другую, равновесие — и обратно.
// Считается одна половина — полёт вправо и стойка на правой ноге; вторая — её отражение. Время t идёт от касания правой стопы: полёт — от −air до 0, стойка — до half − air.
import { V, lerp, rad } from './kit.mjs';
import { SIDES, cm, flip, flipQ } from './body.mjs';
import { G, balance, curve, foot, leap, onBall, rise } from './jumps-air.mjs';
import { clamped } from './walks-drill.mjs';
import { ease } from './plyo-body.mjs';

const swapped = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'rotation' || k === 'side_bend' ? (Array.isArray(v) ? v.map((e) => -e) : -v) : v]));
/** Всё тело — в его отражение: правая сторона становится левой. */
export function reflect(b) {
  const q = (o) => (o.quat ? { ...o, quat: flipQ(o.quat) } : { ...o }), arm = (a) => ({ ...q(a), ...(a.fixed ? { fixed: flipQ(a.fixed) } : {}) }), leg = (l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, q(v)]));
  b.yaw = -b.yaw; b.roll = -b.roll; b.shift.x = -b.shift.x;
  for (const k of ['pelvis', 'spine', 'neck']) b[k] = swapped(b[k]);
  b.arm = { r: arm(b.arm.l), l: arm(b.arm.r) };
  b.leg = { r: leg(b.leg.l), l: leg(b.leg.r) };
  b.fingers = { r: b.fingers.l, l: b.fingers.r };
}

/** Узлы для curve на две половины: в другой половине число меняет знак (наклон вбок, поворот, путь в сторону). */
export const turned = (k, half) => [...k, ...k.map(([t, x, w, ...r]) => (w === undefined ? [t + half, -x] : [t + half, -x, -w, ...r.map((e) => -e)]))];

/**
 * wide — между стопами, м; half — от касания до касания другой ногой, air — полёт, с; lead и lag — насколько центр тяжести внутри от стопы при отрыве и касании, м;
 * knee — сгиб колена опорной ноги: { land, low, keep, dip, off }; at — когда: { low, keep, go, dip } — самый низ, начало равновесия, его конец, подсед (с от касания);
 * tip — насколько пятка поднята при касании и при отрыве, °; free — путь голеностопа свободной ноги от её тазобедренного сустава: [[t от касания другой ноги, наружу, вверх, вперёд], …]; toe — наклон её подошвы [[t, °], …];
 * keep — какую часть скорости толчковая нога сохраняет сразу после отрыва (1 — разгибается дальше, 0 — застывает);
 * posture(t, swing) — корпус и руки, swing — от −1 до 1: руки в положении для левой или правой ноги.
 */
export function skater(b, { wide: D, half: H, air: A, lead, lag, knee, at, free, toe, tip = { land: 28, off: 50 }, keep = 0.7, yaw = 6, arch = 0.052, posture, arms }, log) {
  const v = (D - lead - lag) / A, OFF = H - A, T = 2 * H, E = 1 / 400, both = (k) => turned(k, H);
  // касание — далеко внутри от стопы, скорость гасится за полсекунды; перед толчком тело сначала медленно падает внутрь
  const x = curve(both([[-A, D / 2 - lead, -v], [0, -D / 2 + lag, -v], [at.keep, -D / 2 - 0.002], [at.keep + 0.3, -D / 2 + 0.005, 0], [at.go, -D / 2 + 0.005, 0], [OFF - 0.24, -D / 2 + 0.078, v * 0.38]]), T);
  const z = curve([[-A / 2, arch + 0.012, 0], [at.low, arch - 0.004, 0], [at.keep, arch, 0], [at.go, arch, 0], [OFF - 0.05, arch + 0.014, 0]], H);
  let y = () => 0.9;
  const com = (t) => V(x(t), y(t), z(t)), swing = curve(both(arms), T);
  /** Пятка опорной ноги: касание передней частью стопы, пятка сразу опускается и гасит удар; на толчке она отрывается последней. */
  const heel = (t) => (t < 0.15 ? tip.land * (1 - t / 0.15) ** 2.2 : 0) + (t > OFF - 0.19 ? tip.off * ((t - OFF + 0.19) / 0.19) ** 2.4 : 0);
  const way = {}; // путь свободной ноги: от отрыва (t = −air) до касания (t = half)
  /** Свободная нога s: t — от касания другой ноги. out — наружу от своего сустава. */
  const fly = (s, t) => {
    const k = s === 'r' ? -1 : 1, h = b.joint('thigh_' + s), o = way.out(t), u = way.up(t), f = way.fore(t), n = Math.hypot(u, f), a = way.a(t), base = onBall(b, { x: 0, z: 0, yaw, heel: 0 }), side = (q) => (s === 'r' ? q : flipQ(q));
    const r = b.legTo(s, { p: h.clone().add(V(k * o, u, f)), q: side(base.tip(a)), toes: side(base.tip(a + way.e(t))), pole: V(k * 0.12, f / n, -u / n) });
    return { ...r, heel: a, up: 1 };
  };
  const stand = (t) => ({ ...foot(b, 'r', { x: D / 2, z: 0, yaw, heel: heel(t) }), heel: heel(t) });
  /** Поставить тело на момент t от −air до half − air. */
  const pose = (t) => {
    posture(t, swing(t));
    const r = balance(b, com(t), () => { const one = t < 0 ? (way.out ? fly('r', t + H) : null) : stand(t); return { r: one, l: way.out ? fly('l', t) : null }; }, { iters: 12 });
    return r;
  };
  /** Где голеностоп опорной ноги относительно сустава: [наружу, вверх, вперёд, наклон подошвы]. */
  const rel = (t) => { pose(t); const h = b.joint('thigh_r'), p = b.joint('foot_r'); return [-(p.x - h.x), p.y - h.y, p.z - h.z, heel(t)]; };
  const fit = () => {
    // концы пути берутся у опорной ноги; она зависит от свободной через центр тяжести, поэтому в несколько заходов
    for (let i = 0; i < 4; i++) {
      const a = rel(OFF), a1 = rel(OFF - E), c = rel(0), c1 = rel(E), next = {};
      ['out', 'up', 'fore', 'a'].forEach((k, j) => { const mid = k === 'a' ? toe : free.map((f) => [f[0], f[j + 1]]); next[k] = clamped([[-A, a[j]], ...mid, [H, c[j]]], ((a[j] - a1[j]) / E) * keep, ((c1[j] - c[j]) / E) * 0.5); });
      const e0 = -heel(OFF);
      next.e = curve([[-A, e0], [-A + 0.14, 6, 0], [H - 0.18, 3, 0], [H, -heel(0)]]);
      Object.assign(way, next);
    }
  };
  // грубый путь — чтобы было с чего начать
  ['out', 'up', 'fore'].forEach((k, j) => { way[k] = clamped([[-A, [0.14, -0.78, -0.05][j]], ...free.map((f) => [f[0], f[j + 1]]), [H, [0.12, -0.74, 0.08][j]]], 0, 0); });
  way.a = clamped([[-A, 46], ...toe, [H, 15]], 0, 0); way.e = () => 0;
  const level = (t, want) => { let lo = 0.55, hi = 1.15; const was = y; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; y = () => m; if (pose(t).r.knee > want) lo = m; else hi = m; } y = was; return (lo + hi) / 2; };
  let Y;
  for (let i = 0; i < 2; i++) {
    Y = { land: level(0, knee.land), low: level(at.low, knee.low), keep: level((at.keep + at.go) / 2, knee.keep), dip: level(at.dip, knee.dip), off: level(OFF, knee.off) };
    // толчок: ровное ускорение, а в последние tau секунд сила спадает до нуля — иначе ноги распрямились бы рывком
    const fly = leap(-A, A, Y.off, Y.land), up = fly[0][2], tau = 0.07, a = 11;
    y = curve([...fly, [at.low, Y.low, 0, 5], [at.keep, Y.keep, 0], [at.go, Y.keep, 0], [at.dip, Y.dip, 0, 8], [OFF - tau, Y.off - up * tau - (G * tau * tau) / 2 + ((a + G) * tau * tau) / 6, up + ((G - a) * tau) / 2, a]], H);
    fit();
  }
  const up = ((Y.land - Y.off) / A + 4.905 * A) ** 2 / 19.62;
  log(`половина ${H.toFixed(2)} с, полёт ${A} с, вбок ${v.toFixed(2)} м/с, вверх на ${cm(up)} см (${cm(rise(A))}); центр тяжести: касание ${cm(Y.land)}, низ ${cm(Y.low)}, равновесие ${cm(Y.keep)}, подсед ${cm(Y.dip)}, отрыв ${cm(Y.off)}`);
  /** Поставить тело на любой момент: вторая половина — отражение первой. */
  const solve = (time) => {
    let t = (((time + A) % T) + T) % T - A;
    const other = t >= OFF - 1e-9;
    if (other) t -= H;
    const r = pose(t);
    if (other) { reflect(b); return { r: r.l, l: r.r, t, other }; }
    return { ...r, t, other };
  };
  const text = (r) => `${r.other ? 'левая' : 'правая'} ${r.t.toFixed(2)}: ц.т. ${b.com().toArray().map(cm).join(' ')} | ${SIDES.map((s) => `${s}: колено ${r[s].knee.toFixed(0)}, подошва ${r[s].heel.toFixed(0)}, голеностоп ${b.joint('foot_' + s).toArray().map(cm).join(' ')}${r[s].miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${r[s].miss.toFixed(0)} мм` : ''}`).join(' | ')}`;
  return { solve, text, T, OFF, com };
}
export { curve, ease, flip, lerp, rad };
