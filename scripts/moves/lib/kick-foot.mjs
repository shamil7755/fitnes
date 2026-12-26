// Нога, которая ходит вперёд-назад: её положение по углам, наклон стопы, расстояние до пола.
import { V, deg, rad } from './kit.mjs';
import { X, Y, flipQ, spin } from './body.mjs';

/**
 * Правая стопа в покое: yaw — насколько носок развёрнут наружу, °; lift — голеностоп над подошвой;
 * back и tip — пятка и носок вдоль стопы от голеностопа (по всей коже, а не только по подошве), м.
 */
export function footOf(fig) {
  if (fig._foot) return fig._foot;
  const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r'), d = V(t.x - a.x, 0, t.z - a.z).normalize();
  let low = Infinity, back = Infinity, tip = -Infinity;
  for (const v of fig.select(/^(foot|toes)_r/).ids) {
    const [x, y, z] = fig.rest.P.subarray(v * 3, v * 3 + 3), k = (x - a.x) * d.x + (z - a.z) * d.z;
    low = Math.min(low, y); tip = Math.max(tip, k);
    if (y < a.y - 0.01) back = Math.min(back, k);
  }
  return (fig._foot = { yaw: deg(Math.atan2(-d.x, d.z)), lift: a.y - low, back, tip });
}

/** Голеностоп от тазобедренного сустава, если смотреть сбоку: thigh — бедро от отвеса, ° (назад — плюс), knee — сгиб колена. */
export function legOf(fig, { thigh, knee }) {
  const long = (n) => fig.rig.joints[fig.rig.index.get(n)].offset.length(), l1 = long('shin_r'), l2 = long('foot_r'), t = rad(thigh), s = rad(thigh + knee);
  return V(0, -l1 * Math.cos(t) - l2 * Math.cos(s), -l1 * Math.sin(t) - l2 * Math.sin(s));
}

/**
 * Поставить ногу s в воздухе: H — середина между тазобедренными суставами, p — голеностоп, pitch — куда смотрит подошва, ° (0 — в пол, 90 — назад), yaw — носок наружу.
 * Колено смотрит вперёд поперёк ноги и чуть наружу, поэтому бедро не закручивается ни впереди, ни сзади.
 */
export function swing(b, s, { H, p, pitch, yaw = 4, out = 0.05 }) {
  const w = p.clone().sub(H), side = s === 'r' ? 1 : -1, q = spin(Y, footOf(b.fig).yaw - yaw);
  return b.legTo(s, { p, q: spin(X, pitch).multiply(side > 0 ? q : flipQ(q)), pole: V(-out * side, 0, 1).applyQuaternion(spin(X, deg(Math.atan2(-w.z, -w.y)))) });
}

/** Насколько стопа s не достаёт до пола, м. */
export function lowest(b, s) {
  const P = b.surface(b.patch('foot_' + s, new RegExp(`^(foot|toes)_${s}`)));
  let m = Infinity;
  for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]);
  return m;
}
