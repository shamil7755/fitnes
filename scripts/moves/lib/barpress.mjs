// Жимы штанги над головой: строгий жим стоя от любой высоты и до любого сгиба локтей, жим Брэдфорда — гриф проходит над головой вперёд и назад.
import { V, lerp, round } from './kit.mjs';
import { Body, SIDES } from './body.mjs';
import { stand } from './base.mjs';
import { overhead } from './delts-press.mjs';
import { OVER } from './hang.mjs';
import { clear } from './overhead.mjs';
import { bezier, cruise, glide, route, step, take } from './dbpress.mjs';
export { bezier, glide, route, step, take };

export const FRONT = { deltoid_anterior: 1, deltoid_lateral: 0.8, triceps: 0.6, trapezius_upper: 0.35, serratus_anterior: 0.35 };
export const FEET = { x: 0.14, z: 0, yaw: 10 };
export const barbell = (...plates) => ({ kind: 'barbell', plates });
/** Гриф для приложения: [высота, z]. */
export const barTrack = (_, p) => ({ bar: [round(p.y), round(p.z)] });
/** Гриф у ключиц и гриф над головой: высота оси у стоящего человека, м. */
const LOW = 1.43, HIGH = 1.93;

/**
 * Строгий жим стоя: гриф идёт вдоль лица, голова отходит назад и возвращается под гриф. low — высота грифа внизу, bend — сгиб локтей наверху, °:
 * чем он больше, тем ниже остановится гриф. Поза тела зависит только от высоты грифа. live(b, t) — что добавить к позе в момент t (дрожь, дыхание).
 */
export function strict(fig, log, { half = 0.28, feet = FEET, low = LOW, bend = 7, share = 0.5, slant = 12, rhythm, live, levels = FRONT, gear }) {
  const b = new Body(fig, { slant }), mid = b.arch(feet), at = (y) => Math.min(1, Math.max(0, (y - LOW) / (HIGH - LOW)));
  let clock = 0;
  const body = (_, p) => {
    const v = at(p.y), past = step(0, 0.12, v) * (1 - step(0.4, 0.75, v)), done = step(0.45, 0.95, v);
    stand(b, { feet, hip: 0.872, lean: lerp(-4, 1, done), spine: [0, 0, lerp(-1, 0, done), lerp(-1, 0, done), 0], neck: [lerp(-8, 3, done) - 3 * past, lerp(-5, 2, done) - 2 * past, lerp(2, 0, done) + 2 * past], load: [[share, p]] });
    live?.(b, clock);
  };
  const way = (u, high) => {
    const y = lerp(low, high, u), v = at(y);
    return { p: V(-half, y, mid + lerp(lerp(0.037, 0.047, step(0, 0.16, v)), 0.006, step(0.3, 1, v))), axis: OVER, pole: V(-0.55, -1, 0.35).lerp(V(-1, 0, 0.6), step(0, 0.5, v)).lerp(V(-1, 0, 0.1), step(0.45, 1, v)), wrist: lerp(-14, -16, v) };
  };
  return overhead(b, log, {
    way, body, protraction: [4, 10], elevation: [-6, 1], straight: bend, begin: { wrist: V(0, -0.06, 0), twist: -90 },
    rhythm: { ...rhythm, u: (t, s) => { clock = t; return rhythm.u(t, s); } }, track: barTrack, gear, levels, near: clear(b, log),
  });
}

/**
 * Жим Брэдфорда: гриф ходит от плеч спереди (0) над головой (1) к затылку (2) и обратно. body(v, p) ставит тело, p — где гриф; front, back — его место
 * от плечевых суставов [вверх, вперёд], top — [вверх примерно, вперёд]: высоту наверху даёт сгиб локтей bend, °. flat — гриф проходит над головой по ровной дуге,
 * без остановки; out — на сколько он обходит лицо и затылок, м. girdle — лопатки [вперёд, вверх] спереди, наверху и сзади; pole — куда смотрят локти там же.
 */
export function bradford(b, log, { half, body, front, top, back, bend, flat = false, out = [0.05, -0.035], girdle, pole, wrist = [-14, -14, -10], start = 2, times, levels = FRONT, gear }) {
  const mix = (a, v) => (v < 1 ? a[0].map((x, i) => lerp(x, a[1][i], v)) : a[1].map((x, i) => lerp(x, a[2][i], v - 1)));
  // тело уравновешивает гриф, поэтому плечи в каждом положении стоят по-своему
  const spot = (v, [y, z]) => { const p = V(-half, 1.5, 0); for (let i = 0; i < 8; i++) { body(v, p); const S = b.joint('upper_arm_r'); p.set(-half, S.y + y, S.z + z); } return p; };
  const A = spot(0, front), B = spot(2, back), T0 = spot(1, top);
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: girdle[1][0], elevation: girdle[1][1] });
  const T = take(b, 'r', { p: T0, axis: OVER, pole: V(...pole[1]), wrist: wrist[1], bend }, log), over = (dz) => T.clone().add(flat ? V(0, 0, dz) : V(0, -0.13, dz * 0.6));
  b.mirror('r', ['arm']);
  const way = (v) => ({
    p: v < 1 ? bezier(A, A.clone().add(V(0, 0.17, out[0])), over(0.13), T, v) : bezier(T, over(-0.13), B.clone().add(V(0, 0.17, out[1])), B, v - 1),
    axis: OVER, free: 0, pole: V(...mix(pole, v < 1 ? step(0, 1, v) : 1 + step(0, 1, v - 1))), wrist: mix(wrist.map((x) => [x]), v)[0],
  });
  const { down = 1.9, up = 1.5, wait = 0.3, still = 0.3 } = times ?? {};
  const go = (to) => (flat ? [{ id: 'touch', dur: wait }, { ids: [['up', 0.5], ['down', 0.5]], dur: up + down, to, ease: cruise(0.35) }] : [{ id: 'touch', dur: wait }, { id: 'up', dur: up, to: 1 }, { id: 'top', dur: still }, { id: 'down', dur: down, to }]);
  return glide(b, log, {
    way, body, girdle: (v) => mix(girdle, v), range: [0, 2], begin: { wrist: V(0, -0.07, 0), twist: -90 }, levels, gear: () => gear, grips: '', track: barTrack, N: 80, ...(flat ? { pace: [0.2, 120, 0.4] } : {}),
    road: route(start === 2 ? [...go(0), ...go(2)] : [...go(2), ...go(0)], start), near: (res) => clear(b, log)(res),
  });
}
