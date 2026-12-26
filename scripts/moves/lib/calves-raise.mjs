// Подъёмы на носки: пальцы стоят на подставке, стопа поворачивается вокруг их суставов, вместе с пяткой едет всё тело.
import { V, deg, lerp, rad, tempo } from './kit.mjs';
import { Y, cm, flip, flipQ, spin } from './body.mjs';

/** Повтор начинается на носках: этот кадр виден на картинке. */
export const RAISE = tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.2 }]);
/** Икры: колено прямое — главная двуглавая, согнуто — камбаловидная. */
export const STANDING = { gastrocnemius_medial: 1, gastrocnemius_lateral: 1, soleus: 0.7 };
export const SITTING = { soleus: 1, gastrocnemius_medial: 0.5, gastrocnemius_lateral: 0.5 };

/** Правая стопа в покое: сустав пальцев над подошвой, голеностоп от него, куда смотрит носок. */
function footOf(fig) {
  if (fig._ball) return fig._ball;
  const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r'), { P } = fig.surface(w, fig.select(/^(foot|toes)_r/));
  let low = Infinity;
  for (let i = 1; i < P.length; i += 3) low = Math.min(low, P[i]);
  return (fig._ball = { high: t.y - low, ankle: a.clone().sub(t), yaw: deg(Math.atan2(t.x - a.x, t.z - a.z)) });
}

/**
 * Стопа на носке: сустав пальцев стоит в точке (x от середины наружу, z) на опоре высотой y, носок смотрит наружу на yaw °.
 * tilt — наклон подошвы, °: плюс — пятка выше носка, минус — ниже. Возвращает для legTo голеностоп, поворот стопы и пальцев (правая сторона).
 */
export function onBall(fig, { x, z, y, yaw = 7, sink = 0.002 }, tilt) {
  const f = footOf(fig), flat = spin(Y, -yaw - f.yaw), dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw)));
  const r = spin(Y.clone().cross(dir).normalize(), tilt), t = V(-x, y + f.high - sink, z);
  return { t, dir, p: f.ankle.clone().applyQuaternion(flat).applyQuaternion(r).add(t), q: r.clone().multiply(flat), toes: flat };
}

/** Поставить обе ноги: правая — как foot (см. onBall), левая — её отражение. */
export function plantBoth(b, foot) {
  const r = b.legTo('r', { p: foot.p, q: foot.q, pole: foot.pole ?? foot.dir, toes: foot.toes });
  b.legTo('l', { p: flip(foot.p), q: flipQ(foot.q), pole: flip(foot.pole ?? foot.dir), toes: flipQ(foot.toes) });
  return r;
}

/** Длина ноги от таза до голеностопа, если колено согнуто на knee °. */
export function legLong(fig, knee) {
  const J = (n) => fig.rig.joints[fig.rig.index.get(n)], shin = J('shin_r'), foot = J('foot_r'), e = shin.dof.find(([n]) => n === 'flexion')[1];
  return foot.offset.clone().applyAxisAngle(e, rad(knee)).add(shin.offset).length();
}

/** Сгиб голеностопа сейчас, °: плюс — носок к голени, минус — носок вытянут. */
export function ankleAt(b, tilt) {
  const k = b.joint('shin_r').sub(b.joint('foot_r'));
  return deg(Math.atan2(k.z, k.y)) - tilt;
}

/**
 * Стоять на носках: колени согнуты на knee ° и не двигаются, корпус (b.pitch, b.spine, b.neck) — как задан.
 * Центр тяжести вместе с грузом load() — над суставами пальцев (+ over, м). hips — место таза по z, если его держит тренажёр.
 */
export function poise(b, place, tilt, { knee = 6, load, over = 0, hips = null }) {
  const foot = onBall(b.fig, place, tilt), L = legLong(b.fig, knee), hx = Math.abs(b.joint('thigh_r').x);
  const at = (z) => { b.hipsAt(V(0, foot.p.y + Math.sqrt(L * L - (hx + foot.p.x) ** 2 - (z - foot.p.z) ** 2), z)); return plantBoth(b, foot); };
  let z = hips ?? b.hips().z, leg = at(z);
  if (hips === null) for (let i = 0; i < 8; i++) { const d = place.z + over - b.com(load?.() ?? []).z; if (Math.abs(d) < 1e-5) break; z += d; leg = at(z); }
  return { ...leg, foot, z };
}

/** Наклоны подошвы внизу и наверху, при которых голеностоп согнут на ankle = [к голени, вытянут] °: set(tilt) ставит тело. */
export function range(b, [low, high], set, log) {
  const find = (want) => { let t = -want; for (let i = 0; i < 12; i++) { set(t); t += ankleAt(b, t) - want; } set(t); return t; };
  const top = find(high), y1 = b.joint('foot_r').y, down = find(low), y0 = b.joint('foot_r').y;
  log?.(`стопа: подошва от ${down.toFixed(0)}° до ${top.toFixed(0)}°, голеностоп от ${low}° до ${high}°, тело поднимается на ${cm(y1 - y0)} см`);
  return (u) => lerp(down, top, u);
}

/**
 * Подушка, которая лежит на плечах: x и z — [от, до] (x — от середины наружу), roll — насколько наружный край ниже, °, sink — насколько она вдавлена.
 * Возвращает высоту середины её нижней грани.
 */
export function padOn(b, { x, z, roll, sink }) {
  const P = b.surface(b.patch('shoulders', /^(spine|scapula|clavicle|upper_arm|neck)/)), mid = (x[0] + x[1]) / 2, k = Math.tan(rad(roll));
  let top = -Infinity;
  for (let i = 0; i < P.length; i += 3) { const out = Math.abs(P[i]); if (out > x[0] && out < x[1] && P[i + 2] > z[0] && P[i + 2] < z[1]) top = Math.max(top, P[i + 1] + (out - mid) * k); }
  return top - sink;
}
