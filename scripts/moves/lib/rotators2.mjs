// Ротация плеча: локоть согнут под прямым углом и стоит на месте, предплечье поворачивается вокруг плечевой кости. Лёгкая гантель — снаряд lightbell в src/body/gear/rotators2.ts.
import { V, lerp, rad, round, tempo } from './kit.mjs';
import { Body, SIDES, Y, cm, toLine } from './body.mjs';
import { elbowOnly, square } from './base.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';

/** Рукоять лёгкой гантели: радиус, м; размеры голов — как в LIGHT в rotators2.ts. */
export const THIN = 0.0145;
const HEAD = { 1: [0.027, 0.032], 2: [0.032, 0.039], 3: [0.036, 0.044], 4: [0.04, 0.049], 5: [0.043, 0.053] }, HALF = 0.059;
/** Половина длины гантели и расстояние от оси до ребра её головы, м; без гантели — сам кулак. */
export const bulk = (kg) => (kg ? { half: HALF + HEAD[kg][1], r: HEAD[kg][0] / Math.cos(Math.PI / 6) } : { half: 0.045, r: 0.04 });
export const holding = (fig, log, slant = 14, r = THIN) => ({ ...gripFor(fig, r, slant, log), slant });
/** Гантель для приложения: надпись на первом кадре стоит прямо. */
export const bell = (b, frames, kg, hand = 'r') => ({ kind: 'lightbell', kg, r: THIN, spin: b.upright(hand, frames[0].world), ...(hand === 'l' ? { hand } : {}) });

/** Повтор начинается с поднятой гантели: пауза, медленно назад, короткая остановка, поворот. */
export const TURN = tempo([{ id: 'top', dur: 1 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.5 }]);
/** Наружу: подостная и малая круглая, помогает задняя часть плеча. */
export const OUTWARD = { 'infraspinatus@r': 1, 'teres_minor@r': 1, 'deltoid_posterior@r': 0.5, 'rhomboids@r': 0.3, 'trapezius_middle@r': 0.3 };
/** Внутрь: подлопаточная и большая круглая, помогают грудь и широчайшая. */
export const INWARD = { 'subscapularis@r': 1, 'teres_major@r': 0.8, 'deltoid_anterior@r': 0.6, 'pectoralis_major_sternocostal@r': 0.6, 'pectoralis_major_clavicular@r': 0.55, 'latissimus_dorsi@r': 0.5 };

/** Направления предплечья: 0° — вдоль front, 90° — вдоль side; оба — поперёк плеча u. */
export function dial(u, front, side) {
  const a = square(u, front), c = u.clone().normalize().cross(a);
  if (c.dot(side) < 0) c.negate();
  return (deg) => a.clone().multiplyScalar(Math.cos(rad(deg))).addScaledVector(c, Math.sin(rad(deg)));
}

/** Всё тело, кроме предплечья и кисти рабочей руки. */
const others = (b, s) => b.patch('без предплечья ' + s, new RegExp(`^(?!(forearm|radius|hand|thumb|index|middle|ring|little)\\w*_${s}$).*$`));
/** Сколько от гантели до тела и до плоскости y = floor в этом кадре, м. */
export function around(b, s, world, kg, floor = 0) {
  const { half, r } = bulk(kg), h = b.hand(s, world), d = h.dir.clone().multiplyScalar(half), ends = [h.hold.clone().add(d), h.hold.clone().sub(d)];
  return { body: toLine(b.surface(others(b, s), world), ...ends).gap - r, floor: Math.min(ends[0].y, ends[1].y) - r - floor };
}

/**
 * Поворот предплечья вокруг неподвижного плеча u: from и to — углы внизу и наверху, ° (см. dial). pose(k) двигает остальное тело, если нужно.
 * Гантель kg в руке s (0 — без неё); gear — остальные снаряды или функция (frames, tracks); floor — плоскость под гантелью (для отчёта). Возвращает готовый повтор.
 */
export function rotate(b, log, { s = 'r', u, front, side, from, to, bend = 90, wrist = 0, twist = 0, rhythm = TURN, levels, kg = 2, gear = [], pose, floor = 0, tracks, near }) {
  const m = dial(u, front, side), way = (k) => ({ u, m: m(lerp(from, to, k)), bend, twist, wrist }), k0 = rhythm.u(0, s);
  b.aim(s, way(k0));
  for (let i = 0; i < 4; i++) elbowOnly(b, s, { ...way(k0), iters: 150 });
  const E = b.hand(s).elbow.clone();
  let worst = 0, drift = 0;
  const res = cycle(b, log, {
    rhythm, levels, grips: s === 'r' ? 'r' : 'rl', gear: (frames, paths) => [...(kg ? [bell(b, frames, kg, s)] : []), ...(typeof gear === 'function' ? gear(frames, paths) : gear)],
    pose: (k, t) => { pose?.(k, t); const { error } = elbowOnly(b, s, way(k)); worst = Math.max(worst, error); drift = Math.max(drift, b.hand(s).elbow.distanceTo(E)); return { tracks: tracks?.(k) }; },
  });
  report(b, log, res, { s, kg, floor });
  log(`  ошибка подбора до ${worst.toFixed(1)}, локоть сдвигается до ${cm(drift)} см`);
  near?.(res);
  return res;
}

/** Где рукоять и локоть в начале и в конце, запястье, и на сколько гантель проходит мимо тела и пола. */
export function report(b, log, { frames, tempo: rhythm }, { s = 'r', kg, floor = 0 }) {
  const at = (k) => frames.reduce((p, f) => ((k ? rhythm.u(f.t, s) > rhythm.u(p.t, s) : rhythm.u(f.t, s) < rhythm.u(p.t, s)) ? f : p));
  for (const [k, name] of [[0, 'внизу'], [1, 'наверху']]) {
    const f = at(k), h = b.hand(s, f.world), d = h.wrist.clone().sub(h.elbow).normalize(), n = h.hold.clone().sub(h.wrist).normalize();
    log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, предплечье к полу ${(Math.asin(d.y) * 180 / Math.PI).toFixed(0)}°, кисть к предплечью ${(d.angleTo(n) * 180 / Math.PI).toFixed(0)}°`);
  }
  let body = [1, 0], low = [1, 0];
  frames.forEach((f, i) => { if (i % 3) return; const g = around(b, s, f.world, kg, floor); if (g.body < body[0]) body = [g.body, f.t]; if (g.floor < low[0]) low = [g.floor, f.t]; });
  log(`  ${kg ? 'гантель' : 'кулак'} до тела ${cm(body[0])} см (${body[1].toFixed(1)} с), до опоры ${cm(low[0])} см (${low[1].toFixed(1)} с)`);
}
export { Body, SIDES, V, Y, cm, lerp, rad, round, square };
