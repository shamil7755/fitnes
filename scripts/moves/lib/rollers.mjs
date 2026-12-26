// Валик для массажа: тело лежит на нём и ползёт вперёд-назад, а валик катится под ним по коврику вдвое медленнее.
import { lerp, round, tempo } from './kit.mjs';
import { Y } from './body.mjs';

export const MAT = { width: 0.7, length: 1.83, thick: 0.012 }, F = MAT.thick;
export const ROLL = { kind: 'roller', r: 0.075, length: 0.9 };
/** Короткий валик — когда рука опирается на пол рядом с ним. */
export const SHORT = 0.45;
/** Насколько мягкие ткани и пена проминаются, м. */
export const SOFT = 0.012;
export const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
export const mat = (z, length = MAT.length) => ({ kind: 'mat', ...MAT, length, z });
/** Медленно туда и обратно, в крайних точках — остановка. */
export const SLOW = tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 3 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 3 }]);
export const bisect = (f, lo, hi, n = 22) => { for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };

/** На сколько поднять участок тела, чтобы он лежал на валике с серединой в z (минус — опустить), м. */
export function lift(b, part, z, { sink = SOFT, r = ROLL.r, world = b.world() } = {}) {
  const P = b.surface(part, world), q = r - sink, c = F + r;
  let m = -Infinity;
  for (let i = 0; i < P.length; i += 3) { const d = P[i + 2] - z; if (Math.abs(d) < q) m = Math.max(m, c + Math.sqrt(q * q - d * d) - P[i + 1]); }
  return m;
}
/** Валик на пути: стоит в z, а при z0 повёрнут на 0. Катится без скольжения. */
export const rolled = (z, z0 = 0, x = 0, r = ROLL.r) => ({ roll: [x, round(F + r), round(z), round((z - z0) / r)] });

/** Числа, посчитанные в n + 1 положениях, — плавно между ними; лёгкое сглаживание убирает дрожь от точек кожи. */
export function table(n, f, soft = 1) {
  let T = Array.from({ length: n + 1 }, (_, i) => f(i / n));
  for (let g = 0; g < soft; g++) T = T.map((v, i) => (i && i < n ? v.map((x, k) => (T[i - 1][k] + 2 * x + T[i + 1][k]) / 4) : v));
  return (u) => {
    const x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x), t = x - i, [a, b, c, d] = [T[Math.max(0, i - 1)], T[i], T[i + 1], T[Math.min(n, i + 2)]];
    return b.map((q, k) => q + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * q + 4 * c[k] - d[k] + t * (3 * (q - c[k]) + d[k] - a[k]))));
  };
}

const PARTS = { таз: /^(pelvis|spine_01)/, спина: /^(spine_0[2345]|scapula|clavicle)/, голова: /^(head|neck)/, 'бедро r': /^thigh.*_r$/, 'бедро l': /^thigh.*_l$/, 'голень r': /^shin.*_r$/, 'голень l': /^shin.*_l$/, 'стопа r': /^(foot|toes)_r$/, 'стопа l': /^(foot|toes)_l$/, 'рука r': /^(upper_arm|forearm|radius|hand|thumb|index|middle|ring|little).*_r$/, 'рука l': /^(upper_arm|forearm|radius|hand|thumb|index|middle|ring|little).*_l$/ };
/** Сколько от каждой части тела до коврика (к) и до валика в z (в), мм; минус — вдавлена. */
export function where(b, z) {
  const w = b.world();
  return Object.entries(PARTS).map(([n, re]) => { const p = b.patch('low ' + n, re), P = b.surface(p, w); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i + 1] - F - ROLL.r, P[i + 2] - z) - ROLL.r); return `${n} к${(b.gap(p, Y, F, w) * 1000).toFixed(0)}${m < 0.03 ? ` в${(m * 1000).toFixed(0)}` : ''}`; }).join(', ');
}
