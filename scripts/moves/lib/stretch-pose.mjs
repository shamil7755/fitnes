// Растяжка: ритм удержания, дыхание и посадка таза, когда стопы стоят на месте.
import { V, rad, tempo } from './kit.mjs';
import { SIDES } from './body.mjs';

const STAY = 3;
/** Удержание с одним спокойным вдохом, выход, короткая пауза, снова вход. t = 0 — самое сильное растяжение. */
export const hold = (out = 1.6, back = out) => tempo([{ id: 'hold', dur: STAY }, { id: 'down', dur: out }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: back }]);
/** Вдох во время удержания: 0 → 1 → 0, без рывка в начале и в конце. */
export const breath = (t) => (t < STAY ? (1 - Math.cos((t / STAY) * 2 * Math.PI)) / 2 : 0);

/** Расстояние от тазобедренного сустава до голеностопа при таком сгибе колена, м. */
export function legSpan(fig, knee) {
  const { rig } = fig, shin = rig.joints[rig.index.get('shin_r')], foot = rig.joints[rig.index.get('foot_r')], e = shin.dof.find(([n]) => n === 'flexion')[1];
  return foot.offset.clone().applyAxisAngle(e, rad(knee)).add(shin.offset).length();
}

/** Где голеностопы, если стопы стоят так (описание — как у Body.step): считается один раз, пока ноги наверняка достают. */
export function ankles(b, feet) {
  const was = b.shift.clone(), out = {};
  for (const s of SIDES) if (feet[s]) { b.hipsAt(V(0, 0.55, feet[s].z)); b.step(s, feet[s]); out[s] = b.joint('foot_' + s); }
  b.shift.copy(was);
  return out;
}

/** Высота таза, при которой колено ноги s согнуто ровно на knee °: голеностоп стоит в точке a. */
export function hipHeight(b, s, a, knee) {
  const d = legSpan(b.fig, knee);
  for (let i = 0; i < 4; i++) { const h = b.joint('thigh_' + s); b.shift.y += Math.sqrt(Math.max(0, d * d - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - (h.y - a.y); }
}

/** Насколько самая низкая точка правой стопы ниже её голеностопа (минус), если стопа повёрнута как q. */
export function lowest(fig, q, name = 'foot_r') {
  const a = fig.joint(fig.pose({}).world, name), part = fig.select(/^(foot|toes)_r/), v = V(0, 0, 0);
  let m = Infinity;
  for (const i of part.ids) m = Math.min(m, v.fromArray(fig.rest.P, i * 3).sub(a).applyQuaternion(q).y);
  return m;
}
