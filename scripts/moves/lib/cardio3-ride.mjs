// Велотренажёры, часть вторая: посадка под длину ноги, наклон стопы на педали, сиденье и спинка под телом.
import { V, deg, rad, round } from './kit.mjs';
import { BALL, ankle, onPedal } from './cardio-cycle.mjs';

const ROUND = Array.from({ length: 24 }, (_, i) => (i / 12) * Math.PI);

/**
 * Наклон педали (носком вниз, °) по углу a: такой, чтобы в голеностопе было want(a) ° (плюс — носок на себя). leg(a, tip) ставит правую ногу.
 * Считается один раз для 48 точек круга, между ними — по прямой.
 */
export function tipsFor(b, { trunk, leg, want, start }) {
  const N = 48, list = [];
  let tip = start;
  for (let i = 0; i < N * 2; i++) {
    const a = ((i % N) / N) * Math.PI * 2;
    trunk(a);
    for (let k = 0; k < 5; k++) { leg(a, tip); tip += (ankle(b, 'r') - want(a)) * 0.9; }
    list[i % N] = tip;
  }
  return (a) => { const x = ((((a / (Math.PI * 2)) % 1) + 1) % 1) * N, i = Math.floor(x) % N, k = x - Math.floor(x); return list[i] * (1 - k) + list[(i + 1) % N] * k; };
}

/** Самое прямое и самое согнутое колено за круг. */
export const knees = (trunk, leg) => { const l = ROUND.map((a) => { trunk(a); return leg(a).knee; }); return [Math.min(...l), Math.max(...l)]; };

/** Насколько высоко стоит сиденье: самая низкая точка кожи за весь круг там, где where(x, z) — над ним. */
export function under(b, { trunk, legs, where }) {
  const part = b.patch('seat', /^(pelvis|thigh)/, (p) => p[1] > 0.5 && p[1] < 1.0);
  let low = Infinity;
  for (const a of ROUND) { trunk(a); legs(a); const P = b.surface(part); for (let i = 0; i < P.length; i += 3) if (where(P[i], P[i + 2])) low = Math.min(low, P[i + 1]); }
  return low;
}

/** Плоскость спинки: n — от неё к спине. Возвращает расстояние до самой дальней точки спины за круг (n·p). */
export function behind(b, { trunk, n, half = 0.17 }) {
  const part = b.patch('spine', /^(spine|scapula|clavicle|pelvis)/, (p, k) => k[2] < -0.2 && p[1] > 0.98 && Math.abs(p[0]) < half);
  return Math.min(...ROUND.map((a) => { trunk(a); return b.gap(part, n, 0); }));
}
export { BALL, V, deg, onPedal, rad, round };
