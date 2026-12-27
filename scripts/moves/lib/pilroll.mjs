// Пилатес на ролле. Ролл лежит вдоль позвоночника: на нём голова, грудь и таз, по бокам — воздух, и тело едва заметно ловит равновесие.
// Голова — к −z, лицом вверх; правая сторона — x < 0; тазобедренные суставы — у z = 0; верх коврика — F.
import { V, lerp, rad, round, tempo } from './kit.mjs';
import { SIDES, X, Y, cm, sign, spin } from './body.mjs';
import { twoHands, side, sideQ } from './deadbug-prone.mjs';
import { armTo } from './flow-limbs.mjs';
import { F, ROLL } from './rollers.mjs';
import { minimize } from './solve.mjs';
import { backOf } from './supine.mjs';
import { armSpan } from './yoga-floor.mjs';

const R = ROLL.r, HIGH = F + R;
/** Ролл вдоль тела: от затылка до копчика; place — его середина. */
export const LONG = { kind: 'foamroll', r: R, length: 0.9, turn: 90 }, place = -0.36;

/** Насколько участок тела не достаёт до ролла, лежащего вдоль z (минус — вмят в него), м. */
export function onTop(b, part, world = b.world()) {
  const P = b.surface(part, world), x0 = b.shift.x;
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) { const x = P[i] - x0; if (Math.abs(x) < R) m = Math.min(m, Math.hypot(x, P[i + 1] - HIGH) - R); }
  return m;
}
/** Все участки спины на ролле, мм. */
export const touching = (b, world = b.world()) => Object.fromEntries(Object.entries(backOf(b)).map(([k, p]) => [k, onTop(b, p, world) * 1000]));
export const touchText = (b) => { const t = touching(b); return `на ролле, мм: ягодицы ${t.seat.toFixed(0)}, поясница ${t.loin.toFixed(0)}, рёбра ${t.ribs.toFixed(0)}, лопатки ${t.blades.toFixed(0)}, затылок ${t.nape.toFixed(0)}`; };

/** Насколько мягкие ткани и пена проминаются, мм. */
const GOAL = { seat: -9, loin: -3, ribs: -2, blades: -9, nape: -5 };
/**
 * Лечь вдоль ролла. legs() ставит ноги. want — как у GOAL, null — участок не лежит; spine и neck — желаемые сгибы, ° (голова и плечи подняты), stiff — насколько твёрдо они держатся.
 */
export function lieAlong(b, legs, { want = {}, spine, neck = [0, 0, 0], stiff = 0.12 } = {}, log) {
  const goal = { ...GOAL, ...want }, keys = Object.keys(goal).filter((k) => goal[k] !== null), soft = { ribs: 0.3 }, bent = spine ?? [0, 0, 0, 0, 0];
  const set = (x) => { b.pitch = -90 + x[0]; b.shift.y = x[1] / 100; b.spine = { ...b.spine, flexion: x.slice(2, 7) }; b.neck = { flexion: spine ? neck : [x[7], x[7], x[8]] }; };
  b.pitch = -96; b.hipsAt(V(0, HIGH + R + 0.1, 0)); legs();
  for (let i = 0, x = null; i < 2; i++) {
    x = minimize(x ?? [-8, b.shift.y * 100, ...(spine ?? [4, 4, 4, 0, 0]), 0, 0], (v) => {
      set(v);
      const g = touching(b), s = v.slice(2, 7), chest = v[0] + s.reduce((a, c) => a + c, 0);
      return [...keys.map((k) => (g[k] - goal[k]) * (soft[k] ?? 1)), ...s.map((a, k) => (a - bent[k]) * stiff), ...s.slice(1).map((a, k) => (a - bent[k + 1] - s[k] + bent[k]) * stiff), ...(spine ? [] : [v[7] * 0.1, v[8] * 0.1, chest * 0.4, (chest + 2 * v[7] + v[8]) * 0.4])];
    }, [[-60, 60], [-100, 100], ...bent.map((v) => [v - 14, v + 14]), [-15, 15], [-15, 15]], { h: 1e-2, iters: 40 }).x;
    set(x);
    b.hipsAt(V(0, b.hips().y, 0)); legs();
  }
  log?.(`лёжа вдоль ролла: таз ${(b.pitch + 90).toFixed(1)}°, спина ${b.spine.flexion.map((v) => v.toFixed(1)).join(' ')}, шея ${[b.neck.flexion].flat().map((v) => v.toFixed(1)).join(' ')}; ${touchText(b)}; плечо ${b.joint('upper_arm_r').toArray().map(cm).join(':')}, таз на высоте ${cm(b.hips().y)}`);
}

/**
 * Равновесие: середина ролла ходит на пару миллиметров, тело на нём — вдвое дальше, без скольжения. total — длина цикла, size — размах, м.
 * Возвращает { at(t) → смещение ролла, put(b, t) — сдвинуть тело, track(t) — путь ролла }.
 */
export function balance(total, { size = 0.0016, waves = [2, 5] } = {}) {
  const at = (t) => size * (Math.sin((2 * Math.PI * waves[0] * t) / total + 0.7) + 0.6 * Math.sin((2 * Math.PI * waves[1] * t) / total + 2.2));
  return { at, put: (b, t) => { b.shift.x = 2 * at(t); }, track: (t) => ({ roll: [round(at(t), 1e5), round(HIGH), place, round(at(t) / R, 1e5)] }) };
}

/** Прямые руки в воздухе: put(s, k) — 0: отвесно над плечом, 1: за головой, у уха. */
export function skyArms(b, { bend = 3, back = 86, wide = 0.05 } = {}) {
  const { soft } = twoHands(b.fig), l = armSpan(b.fig, bend);
  for (const s of SIDES) { b.fingers[s] = soft.fingers; b.aim(s, { u: V(0, 1, 0), m: V(0, 0, -1), bend: 4, twist: 0 }); }
  return (s, k = 0) => {
    Object.assign(b.arm[s], { protraction: lerp(2, -2, k), elevation: lerp(0, 9, k) });
    const turn = spin(X, -lerp(0, back, k)), dir = V(-wide, 1, 0).normalize().applyQuaternion(turn);
    return armTo(b, s, { p: (S) => S.clone().addScaledVector(side(s, dir), l), q: sideQ(s, soft.turn(V(-1, 0, 0).applyQuaternion(turn), dir)), pole: side(s, V(-0.6, 0, 0.8).applyQuaternion(turn)) }, { straight: -8 });
  };
}
export { F, HIGH, R, SIDES, V, X, Y, cm, lerp, rad, round, sign, tempo };
