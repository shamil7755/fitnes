// Шпагаты и шаги к ним: колено задней ноги на коврике, передняя стоит или скользит на пятке, ладони на блоках.
// Мир: y вверх, пол y = 0, лицом к +z; правая сторона — x < 0, впереди правая нога. Углы — в градусах, длины — в метрах.
import { V, deg, lerp, rad } from './kit.mjs';
import { X, Y, flip, flipQ, spin } from './body.mjs';
import { armTo } from './flow-limbs.mjs';
import { onTips } from './hamstretch.mjs';
import { openHand } from './hands.mjs';
import { F, THIGH, legSpan, shinDown } from './yoga-floor.mjs';
import { bisect, table } from './yoga4.mjs';

/**
 * Стопа на пятке — как Body.heelOn, но место пятки не прыгает на носок, когда стопа опускается целиком: up — от 0. Возвращает голеностоп: { p, q }.
 */
export function heelOn(b, s, { x, z, y = F, yaw = 4, up, sink = 0.003 }) {
  const { fig } = b, w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r'), v = V(0, 0, 0);
  const q = spin(X, -up).multiply(spin(Y, deg(Math.atan2(-(t.x - a.x), t.z - a.z)) - yaw)), all = b.patch('стопа r вся', /^(foot|toes)_r/);
  let low = Infinity, heel = V(0, Infinity, 0);
  for (const i of all.ids) { v.fromArray(fig.rest.P, i * 3).sub(a); const back = v.z < -0.01; v.applyQuaternion(q); low = Math.min(low, v.y); if (back && v.y < heel.y) heel.copy(v); }
  const p = V(-x, y - sink - low, z - heel.z);
  return s === 'r' ? { p, q } : { p: flip(p), q: flipQ(q) };
}

/**
 * Нога s стоит на пятке: up — на сколько ° поднят носок (0 — вся стопа на полу), y — на чём стоит. Задано bend — пятка сама уходит вперёд на длину ноги с таким сгибом колена;
 * задано z — пятка стоит там, а колено сгибается, насколько придётся. Возвращает ногу, место пятки heel и наклон голени lean от отвеса.
 */
export function onHeel(b, s, { x, y = F, yaw = 4, up, bend, z, pole = V(-0.03, 1, 0.15) }) {
  const h = b.joint('thigh_' + s), f = heelOn(b, s, { x, z: z ?? 0, y, yaw, up });
  let heel = z;
  if (z === undefined) { heel = h.z + Math.sqrt(legSpan(b.fig, bend) ** 2 - (h.y - f.p.y) ** 2 - (h.x - f.p.x) ** 2) - f.p.z; f.p.z += heel; }
  const l = b.legTo(s, { ...f, pole: s === 'r' ? pole : flip(pole) }), k = b.joint('shin_' + s), a = b.joint('foot_' + s);
  return { ...l, heel, lean: deg(Math.atan2(a.z - k.z, k.y - a.y)) };
}

/** Левое колено на коврике в месте z, голень лежит за ним. a — бедро отклонено вперёд от отвеса, °: им задан таз. rise — сустав колена над ковриком. */
export function rearKnee(b, { a, z, x = 0.09, rise = 0.044, drop = 27 }) {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a));
  for (let i = 0; i < 2; i++) { const w = b.world(), h = b.hips(w), t = b.joint('thigh_l', w), L = Math.sqrt(THIGH ** 2 - (t.x - x) ** 2); b.hipsAt(V(h.x, h.y - t.y + F + rise + L * c, h.z - t.z + z + L * s)); }
  const g = shinDown(b.fig, { x, z, drop, knee: rise + 0.002, ankle: 0.033 }), l = b.legTo('l', { p: flip(g.A), q: flipQ(g.q), toes: flipQ(g.toes), pole: V(0, -1, 0) });
  return { ...l, off: b.joint('shin_l').distanceTo(flip(g.K)) * 1000 };
}

/**
 * Носок передней ноги поднимается вместе с голенью: в начале стопа стоит целиком, в конце носок поднят на top °. leg(u, up) ставит ноги и возвращает переднюю (см. onHeel).
 * Возвращает up(u).
 */
export function toesUp(leg, top, n = 8) {
  const first = leg(0, 0).lean;
  let last = 0;
  for (let i = 0; i < 4; i++) last = leg(1, top).lean;
  const up = table(n, (u) => { let v = top * u; for (let i = 0; i < 5; i++) v = Math.max(0, leg(u, v).lean - lerp(first, last - top, u)); return [v]; });
  return (u) => Math.max(0, up(u)[0]);
}

/**
 * Обе ладони лежат на блоках и с места не сходят: x, z — запястья, top — верх блока. body(u) ставит всё, кроме рук; наклон корпуса подбирается так, чтобы локти были согнуты на bend °.
 * Возвращает { lean(u), arms(u) }.
 */
export function onBlocks(b, body, { x, z, top, yaw = 6, bend = 7, range = [10, 85], pole = V(-0.8, 0, -0.6), n = 8 }) {
  const H = openHand(b.fig, { spread: 2 }), f = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), tip = V(-x, top, z).addScaledVector(f, 0.186), palm = onTips(H, tip, yaw, 0);
  palm.p.y -= 0.002;
  const arms = () => { b.fingers.r = b.fingers.l = H.fingers; const r = armTo(b, 'r', { ...palm, pole }, { straight: 2 }); b.mirror('r', ['arm']); return r; };
  let last = range[0];
  const lean = table(n, (u) => { last = bisect((p) => { body(u, p); const e = arms(); return e.miss > 0.05 ? -e.miss : e.bend - bend; }, ...range, 20); return [last]; });
  return { lean: (u) => lean(u)[0], arms };
}
/** Блок для йоги под ладонью s: ладонь лежит вдоль него. */
export const blockUnder = (s, { x, z, top, yaw = 6, size = [0.1, 0.23] }) => ({ kind: 'yogablock', at: [Math.round((s === 'r' ? -1 : 1) * (x + 0.075 * Math.sin(rad(yaw))) * 1e4) / 1e4, F, Math.round((z + 0.075) * 1e4) / 1e4], size: [size[0], Math.round((top - F) * 1e4) / 1e4, size[1]] });
