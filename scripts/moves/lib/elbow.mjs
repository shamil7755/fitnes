// Упражнения, где работает только локоть: сгибания на бицепс и разгибания на трицепс.
import { V, lerp } from './kit.mjs';
import { cm, toLine } from './body.mjs';
import { elbowOnly } from './base.mjs';

/**
 * Повтор, в котором работает только локоть: arm(u) — положение правой руки (u = 1 — наверху), левая — отражение; в поочерёдных повторяет то же со сдвигом на полцикла.
 * only — работает одна правая рука, левая остаётся как стоит. track(рука, u) — числа для снаряда.
 */
export function elbows(fig, log, { b, arm, rhythm, turns = false, only = false, track, gear, levels, grips = '', near }) {
  const n = Math.round(rhythm.total * 15), poses = [], start = arm(rhythm.u(0, 'r'));
  // сначала рука как есть, потом кисть плавно подводится к своему месту на грифе: иначе подбор может заломить запястье
  b.aim('r', start);
  elbowOnly(b, 'r', { ...start, half: null });
  if (start.half) { const free = -b.hand('r').hold.x; for (let k = 1; k <= 8; k++) elbowOnly(b, 'r', { ...start, half: lerp(free, start.half, k / 8) }); }
  // первый круг — разгон: повтор должен кончаться той же позой, с которой начался
  let worst = 0;
  for (let i = -n; i < n; i++) { const { error } = elbowOnly(b, 'r', arm(rhythm.u((i + n) / 15, 'r'))); if (i >= 0) { worst = Math.max(worst, error); poses.push(b.arm.r); } }
  const { frames, tracks } = b.repeat(rhythm, (t, i) => {
    if (!only) { b.arm.r = poses[turns ? (i + n / 2) % n : i]; b.mirror('r', ['arm']); }
    b.arm.r = poses[i];
    return { tracks: track?.(b.hand('r'), rhythm.u(t, 'r')) };
  }, { log, grips });
  const at = (k) => frames.reduce((p, f) => ((k ? rhythm.u(f.t, 'r') > rhythm.u(p.t, 'r') : rhythm.u(f.t, 'r') < rhythm.u(p.t, 'r')) ? f : p));
  for (const [k, name] of [[0, 'внизу'], [1, 'наверху']]) { const h = b.hand('r', at(k).world); log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}`); }
  log(`самая большая ошибка подбора ${worst.toFixed(1)}`);
  near?.(at);
  return { frames, tempo: rhythm, extra: { ...tracks, levels, gear: gear(b, frames, tracks) } };
}

/** Насколько гриф не достаёт до бёдер внизу (k = 0) или наверху (k = 1). */
export const toThighs = (b, log, half = 0.1, k = 0) => (at) => {
  const { world } = at(k), h = b.hand('r', world), P = b.surface(b.patch('front', /^(thigh|pelvis|spine)/), world);
  log(`гриф до бёдер: ${cm(toLine(P, V(-half, h.hold.y, h.hold.z), V(half, h.hold.y, h.hold.z)).gap - 0.014)} см`);
};
export const KNURL = 0.0165; // рукоять гантели, м
/** Пара гантелей для приложения: надпись на первом кадре стоит прямо. */
export const dumbbells = (kg, more = {}) => (b, frames) => [{ kind: 'dumbbells', kg, r: KNURL, spin: b.upright('r', frames[0].world), ...more }];
