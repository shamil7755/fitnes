// Приседания с шагами по полу: место каждой стопы — функция времени, стопа может поворачиваться на подушечке; центр тяжести идёт по своей кривой.
import { V, deg, rad } from './kit.mjs';
import { SIDES, Y, cm, flip, flipQ, spin } from './body.mjs';
import { balance, onBall } from './jumps-air.mjs';

/**
 * feet — { r(t), l(t) } → { x, z — подушечка стопы на полу, head — куда смотрит носок, ° влево от +z, heel — пятка над полом, °, up — стопа над полом, м, knee — на сколько ° колено смотрит наружу от носка }.
 * com(t) — центр тяжести, posture(t) — корпус и руки, load(t) — груз, как у Body.com. Возвращает { solve(t), level(t, knee, at), text(t), info }.
 */
export function stepper(b, { feet, com, posture, load }) {
  b.arch({ z: 0 });
  const info = {};
  const put = (s, t) => {
    const f = { heel: 0, up: 0, knee: 0, ...feet[s](t) }, o = onBall(b, { x: 0, z: 0, yaw: 0, heel: f.heel }), R = spin(Y, f.head), k = s === 'r' ? 1 : -1, side = (q) => R.clone().multiply(s === 'r' ? q : flipQ(q));
    const toe = V(...b.fig._toe).applyQuaternion(onBall(b, { x: 0, z: 0, yaw: 0 }).q).setY(0);
    if (s === 'l') toe.x = -toe.x;
    const p = (s === 'r' ? o.p : flip(o.p)).clone().applyQuaternion(R).add(V(f.x, f.up, f.z)).sub(toe.applyQuaternion(R)), droop = Math.min(f.heel * 0.5, 0.3 * deg(Math.asin(Math.min(1, f.up / 0.075))));
    // колено — в плоскости стопы, чуть наружу от носка
    const K = spin(Y, f.head - k * f.knee), v = p.clone().sub(b.joint('thigh_' + s)).applyQuaternion(K.clone().invert()), n = Math.hypot(v.y, v.z);
    return (info[s] = { ...f, p, ...b.legTo(s, { p, q: side(o.q), toes: side(o.tip(droop)), pole: V(0, v.z / n, -v.y / n).applyQuaternion(K) }) });
  };
  const solve = (t) => { posture(t); balance(b, com(t), () => SIDES.forEach((s) => put(s, t)), { load: load?.(t), iters: 12 }); return info; };
  /** Высота центра тяжести, при которой колено ноги s (или обеих в среднем) согнуто на knee °. */
  const level = (t, knee, at, s) => {
    let lo = at.y - 0.6, hi = at.y + 0.5;
    for (let i = 0; i < 22; i++) { const y = (lo + hi) / 2; posture(t); balance(b, V(at.x, y, at.z), () => SIDES.forEach((q) => put(q, t)), { iters: 6, load: load?.(t) }); if ((s ? info[s].knee : (info.r.knee + info.l.knee) / 2) > knee) lo = y; else hi = y; }
    return (lo + hi) / 2;
  };
  const text = (t) => { const c = b.com(load?.(t)); return `${t.toFixed(2)} таз ${cm(b.hips().x)} ${cm(b.hips().y)} ${cm(b.hips().z)}, ц.т. ${cm(c.x)} ${cm(c.y)} ${cm(c.z)} | ${SIDES.map((s) => `${s}: колено ${info[s].knee.toFixed(0)}, пятка ${info[s].heel.toFixed(0)}, над полом ${cm(info[s].up)}${info[s].miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${info[s].miss.toFixed(0)} мм` : ''}`).join(' | ')}`; };
  return { solve, level, text, info };
}
/** Шаг стопы: доля пути 0…1 между off и on (до — 0, после — 1). */
export const step = (t, off, on) => Math.min(1, Math.max(0, (t - off) / (on - off)));
/** Подъём стопы за шаг: 0 → 1 → 0, у пола плавно. */
export const arc = (k) => 16 * (k * (1 - k)) ** 2;
export { V, rad };
