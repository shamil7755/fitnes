// Сгибания с гантелями: повтор, в котором рука зависит и от времени (разворот кистей на месте, дыхание в удержании), и ритм, где свободная рука ждёт наверху.
import { V, lerp, rad, s5 } from './kit.mjs';
import { cm, taking } from './body.mjs';
import { elbowOnly } from './base.mjs';
import { gripFor } from './grip.mjs';
import { KNURL } from './elbow.mjs';

/** Гантели — размеры из src/body/gear/free.ts: вес → [половина размера «под ключ», длина головы]; GRIP_LEN — рукоять между головами. */
export const SIZE = { 8: [0.05, 0.062], 10: [0.054, 0.068], 12: [0.058, 0.074], 16: [0.065, 0.082], 20: [0.071, 0.09], 24: [0.076, 0.097] };
export const GRIP_LEN = 0.128;

/** Цикл начинается наверху: это кадр для картинки. */
export const CURL = [{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.3 }];
export const BI = { biceps_brachii_long: 1, biceps_brachii_short: 1, brachialis: 0.7, brachioradialis: 0.4 };
/** Нейтральный хват: плечевая и плечелучевая работают наравне с бицепсом. */
export const HAMMER = { biceps_brachii_long: 1, biceps_brachii_short: 0.8, brachialis: 1, brachioradialis: 0.85 };
/** Работает только правая рука. */
export const right = (l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k + '@r', v]));
/** Плечо: насколько отведено в сторону и подано вперёд. */
export const hang = (side, fore) => V(-side, -1, fore).normalize();
/** Плавно от 0 до 1, пока x идёт от a до b. */
export const ease = (x, a, b) => s5(Math.min(1, Math.max(0, (x - a) / (b - a))));
/** Хват гантели: slant — насколько наискось рукоять лежит в ладони. */
export const held = (fig, slant, log, r = KNURL) => ({ ...gripFor(fig, r, slant, log), slant });

/** Как taking из body.mjs, но пока работает другая сторона, эта ждёт наверху, а не внизу. */
export function dropping(phases, options) {
  const r = taking(phases, options), at = (t) => { const x = ((t % r.total) + r.total) % r.total; return r.phases.find((p) => x < p.to) ?? r.phases.at(-1); };
  return { ...r, u: (t, s) => (at(t).side === s ? r.u(t, s) : 1) };
}

/**
 * Работает только локоть, но рука зависит и от времени: arm(k, t) — правая рука (см. elbowOnly; k = 1 — наверху), левая — отражение; only — левая остаётся как стоит,
 * turns — повторяет то же со сдвигом на полцикла. body(k, t) — поза тела, если оно двигается (не вместе с turns). track(рука, k, t) — числа для снаряда.
 */
export function curling(fig, log, { b, rhythm, arm, body, only = false, turns = false, track, gear, levels, grips = 'r', near }) {
  const n = Math.round(rhythm.total * 15), when = (i) => { const t = ((i + n) % n) / 15; return [rhythm.u(t, 'r'), t]; }, poses = [];
  body?.(...when(0));
  const start = arm(...when(0));
  b.aim('r', start);
  elbowOnly(b, 'r', { ...start, half: null });
  if (start.half) { const free = -b.hand('r').hold.x; for (let k = 1; k <= 8; k++) elbowOnly(b, 'r', { ...start, half: lerp(free, start.half, k / 8) }); }
  // первый круг — разгон: повтор должен кончаться той же позой, с которой начался
  let worst = 0;
  for (let i = -n; i < n; i++) { body?.(...when(i)); const { error } = elbowOnly(b, 'r', arm(...when(i))); if (i >= 0) { worst = Math.max(worst, error); poses.push(b.arm.r); } }
  const { frames, tracks } = b.repeat(rhythm, (t, i) => {
    body?.(...when(i));
    if (!only) { b.arm.r = poses[turns ? (i + n / 2) % n : i]; b.mirror('r', ['arm']); }
    b.arm.r = poses[i];
    return { tracks: track?.(b.hand('r'), ...when(i)) };
  }, { log, grips });
  const at = (k) => frames.reduce((p, f) => ((k ? rhythm.u(f.t, 'r') > rhythm.u(p.t, 'r') : rhythm.u(f.t, 'r') < rhythm.u(p.t, 'r')) ? f : p));
  for (const [k, name] of [[0, 'внизу'], [1, 'наверху']]) { const h = b.hand('r', at(k).world); log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}`); }
  log(`самая большая ошибка подбора ${worst.toFixed(1)}`);
  near?.(at, frames);
  return { frames, tempo: rhythm, extra: { ...tracks, levels, gear: gear(b, frames, tracks) } };
}

/**
 * Насколько гантель не достаёт до подушки за весь повтор, см: pad — { top, slope, length, width, x }: верхний край (точка), наклон °, длина, ширина и середина по x.
 * Гантель считается по углам её шестигранных голов.
 */
export function bellToPad(b, frames, { top, slope, length, width, x = 0 }, kg, s = 'r') {
  const a = rad(slope), n = V(0, Math.cos(a), Math.sin(a)), d = V(0, -Math.sin(a), Math.cos(a)), [r, len] = SIZE[kg], R = r / Math.cos(Math.PI / 6), end = GRIP_LEN / 2 + len, v = V(0, 0, 0);
  let best = { gap: Infinity };
  frames.forEach((f, i) => {
    const { hold, dir } = b.hand(s, f.world), p = V(1, 0, 0).addScaledVector(dir, -dir.x).normalize(), q = dir.clone().cross(p);
    for (const e of [-end, -GRIP_LEN / 2, GRIP_LEN / 2, end]) for (let k = 0; k < 24; k++) {
      const c = k * Math.PI / 12;
      v.copy(hold).addScaledVector(dir, e).addScaledVector(p, R * Math.cos(c)).addScaledVector(q, R * Math.sin(c));
      if (Math.abs(v.x - x) > width / 2) continue;
      v.sub(top);
      const l = v.y * d.y + v.z * d.z, h = v.y * n.y + v.z * n.z;
      if (l < 0 || l > length) continue;
      if (h < best.gap) best = { gap: h, i };
    }
  });
  return best.gap === Infinity ? 'мимо подушки' : `${cm(best.gap)} см (кадр ${best.i})`;
}

/** Сколько между правой гантелью и её отражением, см: до середины тела от самой близкой к ней точки, дважды. */
export function apart(b, world, kg) {
  const { hold, dir } = b.hand('r', world), [r, len] = SIZE[kg], R = r / Math.cos(Math.PI / 6), end = GRIP_LEN / 2 + len, side = R * Math.sqrt(Math.max(0, 1 - dir.x ** 2));
  return cm(-2 * (hold.x + Math.abs(dir.x) * end + side));
}
