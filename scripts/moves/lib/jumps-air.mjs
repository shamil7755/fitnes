// Прыжки: отталкивание, полёт по параболе, мягкое приземление на подушечки и потом на пятки.
// Общее для любых прыжков на двух ногах: на месте, с разведением ног, с приседом, на ящик. Как этим пользоваться:
//   height = curve([...leap(…), [низ, …]], период) — центр тяжести; hopper(b, { flights, com, place, posture }) — ноги под него на каждый момент;
//   loop(b, log, { rhythm, pose, … }) — весь повтор по кадрам.
import * as THREE from 'three';
import { V, deg, rad } from './kit.mjs';
import { SIDES, Y, flip, flipQ, spin } from './body.mjs';

export const G = 9.81;
/** Прыжки быстрые: 15 кадров в секунду, как у остальных упражнений, им мало (за кадр тело в полёте меняет скорость на 0,65 м/с). */
export const FPS = 30;
const SINK = 0.002; // подошва чуть вдавлена в пол, м
const TOES = 0.075; // от подушечки до кончиков пальцев, м

/**
 * Плавная кривая через узлы [время, значение, скорость, ускорение]. period — узлы повторяются по кругу.
 * Скорость можно не указывать: на вершинах и впадинах она 0, на склонах подбирается так, чтобы кривая не перелетала узлы; ускорение без указания — 0.
 * Между узлами — многочлен пятой степени: скорость и ускорение не прыгают, а отрезок полёта (leap) выходит точной параболой.
 */
export function curve(knots, period = 0) {
  const k = [...knots].sort((a, b) => a[0] - b[0]).map((p) => [...p]), n = k.length;
  k.forEach((p, i) => {
    if (p[2] !== undefined) return;
    const a = i ? k[i - 1] : period ? [k[n - 1][0] - period, k[n - 1][1]] : null, b = i < n - 1 ? k[i + 1] : period ? [k[0][0] + period, k[0][1]] : null;
    const l = a && (p[1] - a[1]) / (p[0] - a[0]), r = b && (b[1] - p[1]) / (b[0] - p[0]);
    p[2] = l && r && l * r > 0 ? (2 * l * r) / (l + r) : 0;
  });
  if (period) k.push([k[0][0] + period, ...k[0].slice(1)]);
  return (t) => {
    if (period) t = k[0][0] + ((((t - k[0][0]) % period) + period) % period);
    const next = k.findIndex((p) => p[0] > t), i = next < 0 ? k.length - 1 : Math.max(1, next);
    const [t0, a, va, aa = 0] = k[i - 1], [t1, b, vb, ab = 0] = k[i], h = t1 - t0, x = Math.min(1, Math.max(0, (t - t0) / h)), x3 = x ** 3, x4 = x ** 4, x5 = x ** 5;
    return a + (b - a) * (10 * x3 - 15 * x4 + 6 * x5)
      + h * va * (x - 6 * x3 + 8 * x4 - 3 * x5) + h * vb * (-4 * x3 + 7 * x4 - 3 * x5)
      + (h * h * (aa * (x * x - 3 * x3 + 3 * x4 - x5) + ab * (x3 - 2 * x4 + x5))) / 2;
  };
}
/** Полёт: отрыв в момент t на высоте y0, через air секунд — касание на высоте y1. Два узла для curve. */
export const leap = (t, air, y0, y1 = y0) => { const v = (y1 - y0) / air + (G * air) / 2; return [[t, y0, v, -G], [t + air, y1, v - G * air, -G]]; };
/** На сколько поднимается центр тяжести за полёт такой длины, м. */
export const rise = (air) => (G * air * air) / 8;

/** От тазобедренного сустава до голеностопа, если колено согнуто на k °, м. */
export function legLength(b, k) {
  const { rig } = b, J = (n) => rig.joints[rig.index.get(n)], shin = J('shin_r'), e = shin.dof.find(([n]) => n === 'flexion')[1];
  return J('foot_r').offset.clone().applyAxisAngle(e, rad(k)).add(shin.offset).length();
}

/** Основание пальцев от голеностопа, м: вокруг него поворачивается стопа, когда пятка отрывается, — пальцы при этом лежат на полу неподвижно. */
function toeJoint(fig) {
  if (fig._toe) return fig._toe;
  const w = fig.pose({}).world;
  return (fig._toe = fig.joint(w, 'toes_r').sub(fig.joint(w, 'foot_r')));
}
/**
 * Правая стопа, стоящая на подушечке: x, z, yaw — как у Body.step, heel — насколько поднята пятка, °, floor — высота опоры.
 * p — где при этом голеностоп, q — поворот стопы, dir — куда смотрит носок, tip(a) — поворот стопы или пальцев, наклонённых на a °.
 */
export function onBall(b, { x, z, floor = 0, yaw = 8, heel = 0 }) {
  b.arch({ z: 0 }); // размеры подошвы считаются один раз и лежат в фигуре
  const sole = b.fig._sole, dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), over = Y.clone().cross(dir).normalize(), q = spin(Y, sole.yaw - yaw), tip = (a) => new THREE.Quaternion().setFromAxisAngle(over, rad(a)).multiply(q);
  const ball = toeJoint(b.fig).clone().applyQuaternion(q), p = ball.clone().multiplyScalar(-1).applyAxisAngle(over, rad(heel)).add(ball).add(V(-x, floor + sole.lift - SINK, z));
  return { p, q: tip(heel), dir, tip };
}
/**
 * Стопа на опоре или в воздухе. x, z, yaw — как у Body.step, heel — насколько поднята пятка, ° (стопа поворачивается вокруг подушечки, та стоит на месте).
 * floor — высота опоры. Стопа либо поднята на up над ней, либо висит на ноге, согнутой в колене на knee °: тогда высота получается сама, а ниже опоры стопа не уйдёт.
 * loose — насколько пальцы в воздухе свисают вслед за стопой (0 — остаются ровными). pole — куда смотрит колено (для правой ноги), обычно — куда носок.
 */
export function foot(b, s, { up = 0, knee = null, heel = 0, loose = 0.4, pole, ...stand }) {
  const side = (v) => (s === 'r' ? v : flip(v)), sideQ = (q) => (s === 'r' ? q : flipQ(q)), { p, q, dir, tip } = onBall(b, { ...stand, heel });
  if (knee !== null) {
    const h = side(b.joint('thigh_' + s)), l = legLength(b, knee);
    up = Math.max(0, h.y - Math.sqrt(Math.max(0, l * l - (h.x - p.x) ** 2 - (h.z - p.z) ** 2)) - p.y);
  }
  p.y += up;
  const toes = Math.min(heel * loose, deg(Math.asin(Math.min(1, up / TOES)))); // пальцы свисают не ниже опоры
  return { ...b.legTo(s, { p: side(p), q: sideQ(q), pole: side(pole ?? dir), toes: sideQ(tip(toes)) }), up };
}
/** Обе стопы: одно описание или { r, l }. */
export const feet = (b, f) => SIDES.map((s) => foot(b, s, f[s] ?? f));

/** Сдвинуть тело так, чтобы центр тяжести оказался в точке c. limbs() ставит ноги (и руки) заново после каждого сдвига и возвращает, что получилось. */
export function balance(b, c, limbs, { iters = 9, load } = {}) {
  for (let i = 0; i < iters; i++) { limbs(); const d = c.clone().sub(b.com(load)); b.shift.add(d); if (d.length() < 2e-5) break; }
  return limbs();
}

/**
 * Нога в полёте { off, on, heel, knee }: heel и knee — пятка и сгиб колена в середине. before и after — { heel(t), knee(t) } на опоре до отрыва и после касания:
 * в полёте и пятка, и колено продолжают движение, с которым стопа оторвалась, поэтому рывка на отрыве и касании нет.
 * settle — { heel, knee }: за сколько секунд после отрыва нога приходит в это положение (и за сколько до касания выходит из него); без него — ровно к середине.
 */
export function aloft({ off, on, heel, knee, settle }, before, after) {
  const e = 1 / 240, rate = (g, t, h) => (g(t + h) - g(t)) / h, mid = (off + on) / 2;
  const path = (k, top) => curve([[off, before[k](off), rate(before[k], off, -e)], ...(settle ? [[off + settle[k], top, 0], [on - settle[k], top, 0]] : [[mid, top, 0]]), [on, after[k](on), rate(after[k], on, e)]]);
  return { heel: path('heel', heel), knee: path('knee', knee) };
}

/**
 * Прыжки по кругу: ставит тело на любой момент t.
 * flights — полёты по порядку: { off, on, heel: [при отрыве, в середине, при касании], low, knee } — моменты отрыва и касания, пятка (°), пятка в самом низу
 *   следующего приземления и сгиб колен в середине полёта. На опоре пятка опускается и поднимается вместе с центром тяжести, колени решает его высота; полёт — см. aloft.
 *   late — насколько поздно пятка отрывается и как быстро ложится после касания: 1.4 — вместе с коленями (маленькие прыжки), 6 — у самого отрыва (прыжок из приседа).
 * com(t) — центр тяжести (Vector3); place(t) — где стопы: { x, z, yaw, floor }; posture(t) — корпус и руки.
 */
export function hopper(b, { period, flights, com, place, posture = () => {} }) {
  const n = flights.length, turn = (t) => ((t % period) + period) % period;
  const step = (t, f) => { posture(t); return balance(b, com(t), () => { const r = foot(b, 'r', { ...place(t), ...f }); b.mirror('r', ['leg']); return r; }); };
  // опора после полёта i: от касания from до следующего отрыва to
  const stands = flights.map((f, i) => {
    const next = flights[(i + 1) % n], from = f.on, to = next.off + (i + 1 === n ? period : 0), y = (t) => com(t).y;
    let deep = Infinity, tb = from;
    for (let k = 0; k <= 300; k++) { const t = from + ((to - from) * k) / 300; if (y(t) < deep) { deep = y(t); tb = t; } }
    // у самого отрыва и сразу после касания работает больше голеностоп, а колено — глубже
    const heel = (t) => { const [a, top] = t < tb ? [f.heel[2], y(from)] : [next.heel[0], y(to)]; return f.low + (a - f.low) * Math.max(0, (y(t) - deep) / (top - deep)) ** ((t < tb ? f : next).late ?? 1.4); };
    return { from, to, heel };
  });
  const airs = flights.map((f, i) => {
    const before = stands[(i + n - 1) % n], back = i ? 0 : period, after = stands[i], h0 = (t) => before.heel(t + back); // опора перед первым полётом — в конце прошлого круга
    return { ...f, ...aloft({ ...f, heel: f.heel[1] }, { heel: h0, knee: (t) => step(t, { heel: h0(t) }).knee }, { heel: after.heel, knee: (t) => step(t, { heel: after.heel(t) }).knee }) };
  });
  return (t) => {
    t = turn(t);
    for (const u of [t, t + period, t - period]) {
      const a = airs.find((f) => u > f.off && u < f.on);
      if (a) return { ...step(u, { heel: a.heel(u), knee: Math.max(4, a.knee(u)) }), heel: a.heel(u), air: (u - a.off) / (a.on - a.off) };
      const c = stands.find((f) => u >= f.from && u <= f.to);
      if (c) return { ...step(u, { heel: c.heel(u) }), heel: c.heel(u), air: 0 };
    }
    throw new Error('момент вне полётов и опор');
  };
}

const OWN = ['bar', 'lever', 'grip', 'gripL'];
/** Весь повтор: как cycle из cycle.mjs, но с частотой кадров прыжка; pose(t) ставит тело и возвращает { tracks, at }. */
export function loop(b, log, { rhythm, pose, levels, gear, grips = '', fps = FPS }) {
  const n = Math.round(rhythm.total * fps);
  for (let i = 0; i < n; i++) pose(i / fps); // разгон: повтор должен кончаться той же позой, с которой начался
  const { frames, tracks } = b.repeat(rhythm, pose, { log, fps, grips }), own = {}, more = {};
  for (const [k, v] of Object.entries(tracks)) (OWN.includes(k) ? own : more)[k] = v;
  return { frames, tempo: rhythm, extra: { fps, ...own, ...(Object.keys(more).length ? { tracks: more } : {}), levels, gear: gear(frames, tracks) } };
}
/** Строка с тем, что сейчас с ногами, — для проверки. */
export const legText = (b, r) => `таз ${(b.hips().y * 100).toFixed(1)}, колено ${r.knee.toFixed(1)}°${r.miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${r.miss.toFixed(0)} мм` : ''}, пятка ${r.heel.toFixed(0)}°, стопа над полом ${(r.up * 100).toFixed(1)}`;
