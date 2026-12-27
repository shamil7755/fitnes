// Жимы в машине Смита и в рычажных тренажёрах. Плечевые суставы — в z = 0, если не сказано иначе.
import { V, lerp, round } from './kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo } from './body.mjs';
import { onBench } from './base.mjs';
import { cycle } from './cycle.mjs';
import { seated } from './delts-press.mjs';
import { gripFor } from './grip.mjs';
import { OVER } from './hang.mjs';
import { SITTING } from '../incline-bench-press.mjs';

/** Машина Смита под этот повтор: гриф ходит в z, упоры — чуть ниже его нижней точки. Поперечины на полу нет: внутри стоит скамья. */
export const smith = (bar, plates, more = {}) => ({ kind: 'smithopen', z: round(bar[0][1]), half: 0.6, height: 2.1, plates, stop: round(Math.min(...bar.map(([y]) => y)) - 0.095), ...more });
/** n + 1 чисел от a до b. */
export const span = (a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
/** Угол плеча к горизонтали, °: 0 — плечо параллельно полу, минус — локоть ниже плеча. */
export const level = (h) => (Math.asin((h.elbow.y - h.shoulder.y) / h.elbow.distanceTo(h.shoulder)) * 180) / Math.PI;

// ---------- рычажный тренажёр ----------
export const HANDLE = 0.0165;
/** Человек сидит у спинки тренажёра: seat — сиденье и спинка (как у station в src/body/gear/machines.ts). */
export function inSeat(fig, { seat, spine, neck = 0, feet, slant = 14, r = HANDLE }, log) {
  const b = new Body(fig, { ...gripFor(fig, r, slant), slant });
  if (seat.tilt > 60) return seated(b, { bench: seat, spine, neck, feet }, log);
  return onBench(b, { bench: seat, sink: { ...SITTING.sink, seat: 0.014 }, spine, feet, head: neck }, log);
}
/** Сиденье и спинка для приложения. */
export const seatGear = (b, s) => ({ top: s.top, z: round(b.hinge), width: s.width, thick: s.thick, tilt: s.tilt, back: s.back, seat: s.seat, rise: s.rise });

/**
 * Жим рычага сидя. axle — ось рычагов [высота, z]; start — рукоять у груди [выше плечевых суставов, z]; half — середина рукояти от середины тела (null — предплечья идут прямо вперёд, если глядеть сверху).
 * Угол рычага: 0 — рукоять впереди оси, +90° — над ней; way — куда он растёт при жиме (1 или −1).
 * Локоть: в начале предплечье идёт вдоль пути рукояти (lift — на сколько локоть отступает от этой линии прочь от оси, м), к концу локоть смотрит в сторону pole; guide — доли этих двух правил у груди и на прямых руках.
 * begin — примерная рука у груди (см. Body.aim). Рычаг едет, пока локоть не разогнётся до lockout °. dial(угол) — в каких углах считает свой рычаг снаряд.
 */
export function leverPress(b, log, { axle: [ay, az], start: [sy, sz], half = null, way = 1, axis = () => OVER, begin, pole = () => V(-1, -0.4, 0), lift = 0, guide = [[1, 0], [0.1, 1]], lockout = 11, wrist = -12, protraction = [-10, 4], elevation = [-4, -3], dial = (t) => t, rhythm, levels, gear, near }) {
  const S = b.joint('upper_arm_r').clone(), y0 = S.y + sy, R = Math.hypot(y0 - ay, sz - az), from = Math.atan2(y0 - ay, sz - az);
  const spot = (t, h) => V(-h, ay + R * Math.sin(t), az + R * Math.cos(t));
  const girdle = (u) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(protraction[0], protraction[1], u), elevation: lerp(elevation[0], elevation[1], u) }); };
  const share = (k, u) => lerp(guide[0][k], guide[1][k], u);
  const rule = (h, t, u) => [((h.elbow.y - h.wrist.y) * Math.sin(t) + (h.elbow.z - h.wrist.z) * Math.cos(t) - lift) * 120 * share(0, u), ...elbowTo(h, pole(u), 120 * share(1, u))];
  const solve = (t, u, w, { extra = [], more = () => [], iters = 60 } = {}) => {
    girdle(u);
    const r = b.reach('r', (h, e) => { const a = t(e); return [at(h.hold, spot(a, w(e))), along(h.dir, axis(u, a)), rule(h, a, u), more(h, e)]; }, { extra, wrist, iters, lim: { hand: [-32, 32] } });
    b.mirror('r', ['arm']);
    return r;
  };
  const say = (name, t, r) => {
    const h = b.hand('r'), u = h.elbow.clone().sub(h.shoulder), trunk = b.hips().sub(b.joint('upper_arm_r').setX(0)).normalize();
    log(`${name}: рычаг ${(t * 180 / Math.PI).toFixed(0)}°, рукоять ${h.hold.toArray().map(cm).join(' ')} (от плеча ${cm(h.hold.y - h.shoulder.y)} ${cm(h.hold.z - h.shoulder.z)}), локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо к корпусу ${(Math.acos(u.normalize().dot(trunk)) * 180 / Math.PI).toFixed(0)}°, ошибка ${r.error.toFixed(2)}, ${b.text()}`);
  };
  girdle(0);
  b.aim('r', begin);
  let w = half ?? 0.32, r;
  for (let i = 0; i < 3; i++) {
    r = half ? solve(() => from, 0, () => w, { iters: 150 }) : solve(() => from, 0, ([h]) => h, { extra: [[w, 0.2, 0.48]], more: (h) => (h.elbow.x - h.wrist.x) * 300, iters: 150 });
    if (!half) w = r.extra[0];
  }
  w = round(w, 1e3);
  r = solve(() => from, 0, () => w, { iters: 100 });
  log(`рычаг ${cm(R)} см, хват ${(w * 200).toFixed(0)} см, плечи на ${cm(S.y)} см от пола`);
  say('у груди', from, r);
  const first = b.arm.r;
  let to = from;
  for (let i = 0; i < 40 && b.arm.r.elbow > 36; i++) { to += way * 0.035; solve(() => to, Math.min(1, i / 16), () => w); }
  for (let i = 0; i < 2; i++) { r = solve(([t]) => t, 1, () => w, { extra: [[to, Math.min(to, to + way * 0.6), Math.max(to, to + way * 0.6)]], more: (h) => (h.a.elbow - lockout) * 0.5, iters: 150 }); to = r.extra[0]; }
  say('руки выпрямлены', to, r);
  if (rhythm.u(0, 'r') < 0.5) { b.arm.r = first; b.mirror('r', ['arm']); girdle(0); }
  let worst = 0;
  const res = cycle(b, log, {
    rhythm, levels, pose: (u) => { const t = lerp(from, to, u); worst = Math.max(worst, solve(() => t, u, () => w, { iters: 40 }).error); return { at: { r: spot(t, w) }, tracks: { lever: round(dial(t)) } }; },
    gear: () => gear({ arm: round(R), half: w, from: round(dial(from)), to: round(dial(to)) }),
  });
  log(`рычаг прошёл ${(Math.abs(to - from) * 180 / Math.PI).toFixed(0)}°, рукоять ${cm(spot(to, w).distanceTo(spot(from, w)))} см: вперёд ${cm(spot(to, w).z - spot(from, w).z)}, вверх ${cm(spot(to, w).y - spot(from, w).y)}; ошибка подбора до ${worst.toFixed(1)}`);
  near?.(res);
  return res;
}
