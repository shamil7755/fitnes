// Пресс на коврике: «лодочка» (холлоу) и её варианты, прямые ноги на весу, перекаты, подтягивание коленей сидя.
// Голова — к −z, лицом вверх; верх коврика — F; правая сторона — x < 0.
import { V, lerp, rad, tempo } from './kit.mjs';
import { SIDES, Y, cm, sign } from './body.mjs';
import { F, mix } from './situps-floor.mjs';
import { armLine } from './pilates-roll.mjs';
import { fold } from './pilmat1-lying.mjs';
import { armTo } from './flow-limbs.mjs';
import { side, sideQ, twoHands } from './deadbug-prone.mjs';
import { armSpan } from './yoga-floor.mjs';
import { table } from './rollers.mjs';
import { root } from './solve.mjs';
import { air, backOf, lieDown, lifts, settle } from './supine.mjs';

/** Удержание → выход → отдых → вход: t = 0 — готовая поза. */
export const HOLD = ({ hold = 3.6, down = 1.8, touch = 0.5, up = 1.7 } = {}) => tempo([{ id: 'hold', dur: hold }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]);
/** Ровное дыхание в удержании: times вдохов за hold секунд, в начале и в конце — ноль. */
export const breathing = (t, hold, times = 2) => (t <= 0 || t >= hold ? 0 : Math.sin((Math.PI * t * times) / hold) ** 2);

/** Форма «лодочки»: сгибы спины и шеи снизу вверх, °. Шея продолжает спину. */
export const HOLLOW = { spine: [7, 9, 11, 12, 11], neck: [5, 5, 4] };
/**
 * «Лодочка» лёжа на спине: ягодицы и поясница на коврике, голова и лопатки подняты одной пологой дугой.
 * legs(u, …ещё) ставит ноги: u = 0 — отдых, 1 — «лодочка»; want — как тело лежит внизу (см. lieDown). Возвращает { low, trunk(u, вдох, …ещё) }: на вдохе грудь чуть расправляется.
 */
export function boat(b, { legs, top = HOLLOW, want }, log) {
  const B = backOf(b), low = lieDown(b, F, () => legs(0), { want }, log), own = lifts(b, F);
  const sink = (u) => [[B.seat, lerp(-own.seat, 4, u) / 1000], [B.loin, lerp(-own.loin, 2, u) / 1000]];
  const trunk = (u, breath = 0, ...more) => {
    b.spine = { flexion: low.spine.map((v, i) => lerp(v, top.spine[i], u) - [0, 0, 0.3, 0.5, 0.5][i] * breath) };
    b.neck = { flexion: mix(low.neck, top.neck, u).map((v) => v + 0.4 * breath) };
    legs(u, ...more);
    for (let i = 0; i < 2; i++) { settle(b, F, sink(u)); b.hipsAt(V(0, b.hips().y, 0)); legs(u, ...more); }
  };
  return { low, trunk };
}

const FORE = /^(forearm|radius)/, HAND = /^(hand|index|middle|ring|little|thumb)/;
/**
 * Прямые руки: put(a, out, wrist) ставит обе — a — от «вперёд, к стопам», ° (90 — вверх, 180 — за голову), out — в стороны, °, wrist — на сколько кисть повёрнута дальше руки, °.
 * Как они лежат на коврике, когда тело уже стоит на месте, → [a, wrist]: alongside(out) — вдоль тела, ладони плашмя вниз; behind(out) — за головой, на предплечьях и тыле кистей.
 */
export function straightArms(b, { bend = 4 } = {}) {
  const { soft } = twoHands(b.fig), l = armSpan(b.fig, bend), fore = b.patch('низ предплечий', FORE), palm = b.patch('низ кистей', HAND);
  for (const s of SIDES) b.fingers[s] = soft.fingers;
  const put = (a, out, wrist = 0) => { const { dir, pole } = armLine(a, out), h = armLine(a + wrist, out), q = soft.turn(h.back, h.dir); return SIDES.map((s) => armTo(b, s, { p: (S) => S.clone().addScaledVector(side(s, dir), l), q: sideQ(s, q), pole: side(s, pole) }, { straight: -8 })); };
  const low = (part, sink) => (b.gap(part, Y, F) + sink) * 1000, find = (f, x) => root(f, x, x + 1, 1e-3, 30);
  return {
    put, over: () => Math.min(b.gap(fore, Y, F), b.gap(palm, Y, F)),
    alongside: (out, flat = -2) => { const a = find((x) => { put(x, out, flat - x); return low(palm, 0.002); }, -8); return [a, flat - a]; },
    behind: (out) => { const a = find((x) => { put(x, out); return low(fore, 0.002); }, 184), wrist = find((x) => { put(a, out, x); return low(palm, 0.001); }, 8); return [a, wrist]; },
  };
}

/** Обе прямые ноги на весу под углами up (° от коврика): одинаково или { r, l }. x — голеностоп от середины, knee — сгиб колена (часть его уходит на то, что стопы стоят уже таза). */
export const straight = (b, up, { x = 0.05, knee = 7, point = 48, out = 0.1 } = {}) => SIDES.map((s) => { const a = up[s] ?? up; return air(b, s, { thigh: a + knee / 2, shin: a - knee / 2, x, point, out }); });

/**
 * Мяч радиуса r зажат между коленями: k = 0 — стопы стоят на коврике (foot — как у Body.step), 1 — ноги на весу (up — как у air из supine).
 * Колени вдавлены в мяч на press, м: для каждой доли пути подбирается, насколько разведены стопы. Возвращает { put(k), ball() }.
 */
export function kneeBall(b, { r, press = 0.005, foot, up, knots = 16 }, log) {
  const inner = b.patch('колено внутри', /^(thigh|shin)(_ease\d)?_r/, (p) => p[1] < 0.72 && p[1] > 0.25);
  const ball = () => { const k = b.joint('shin_r'); return k.lerp(b.joint('thigh_r'), 0.05).setX(0); };
  const gap = () => { const c = ball(), P = b.surface(inner); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - r + press; };
  const legs = (k, x) => { fold(b, 'r', k, { ...foot, x }, { ...up, x }); b.mirror('r', ['leg']); };
  let wide = null;
  const put = (k) => { wide ??= table(knots, (n) => [root((x) => { legs(n, x); return gap() * 1000; }, lerp(0.11, 0.16, n), lerp(0.11, 0.16, n) + 0.005, 1e-3, 30)]); legs(k, wide(k)[0]); };
  log?.(`мяч: стопы от середины ${[0, 0.5, 1].map((k) => { put(k); return `${cm(wide(k)[0])} (колено ${b.leg.r.shin.flexion.toFixed(0)}°, до мяча ${(gap() * 1000).toFixed(1)} мм)`; }).join(', ')} см`);
  return { put, ball };
}

/** Что получилось: где стопы, колени, кисти и голова, см. */
export function places(b, w = b.world()) {
  const p = (n) => b.joint(n, w).toArray().map(cm).join(':');
  return `стопы ${p('foot_r')} | ${p('foot_l')}, колени ${p('shin_r')} | ${p('shin_l')} (${SIDES.map((s) => b.leg[s].shin.flexion.toFixed(0)).join('/')}°), кисть ${p('hand_r')}, плечо ${p('upper_arm_r')}, голова ${p('head')}`;
}
export { F, V, rad, sign };
