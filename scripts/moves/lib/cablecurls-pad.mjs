// Сгибания рук на наклонной подушке (скамья Скотта): посадка, плечи на подушке и место самой подушки под ними.
import { V, rad, round } from './kit.mjs';
import { Body, cm } from './body.mjs';
import { sit, square } from './base.mjs';

/** Те же посадка и подушка, что в 'preacher-curl' (biceps.mjs). */
export const PAD = { slope: 47, seat: 0.43, edge: 0.168, width: 0.56, length: 0.38, thick: 0.045 };

/** Сесть за подушку: { b, u, m, out } — тело, направление плеч, сторона сгиба и «верх» грифа при сгибе bend (в плоскости yz). */
export function atPad(fig, log, { slant = 14, feet = { x: 0.21, z: 0.31, yaw: 16 }, out: side = 0.02 } = {}) {
  const { slope, seat } = PAD, b = sit(new Body(fig, { slant }), { top: seat, z: 0, lean: 13, spine: [2, 2, 2, 2, 2], neck: [-3, -3, -3], feet }, log);
  for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 21, elevation: 3 });
  const u = V(side, -Math.sin(rad(slope)), Math.cos(rad(slope))).normalize(), m = square(u, V(0, 1, 0.35));
  return { b, u, m, out: (bend) => { const a = rad(bend + 3 - slope); return V(0, Math.cos(a), -Math.sin(a)); } };
}

/** Подушка под плечами: касается рук снизу там, где она есть. Возвращает её верхний край [высота, z] — для снаряда. */
export function padUnder(b, frames, log) {
  const { slope, edge } = PAD, n = V(0, Math.cos(rad(slope)), Math.sin(rad(slope))), d = V(0, -Math.sin(rad(slope)), Math.cos(rad(slope)));
  const part = b.patch('arm', /^(upper_arm|forearm|radius).*_r$/), S = b.joint('upper_arm_r', frames[0].world);
  let low = Infinity;
  for (let i = 0; i < frames.length; i += 5) {
    const P = b.surface(part, frames[i].world);
    for (let k = 0; k < P.length; k += 3) if (P[k + 1] * d.y + P[k + 2] * d.z > S.dot(d) + edge) low = Math.min(low, P[k + 1] * n.y + P[k + 2] * n.z);
  }
  low += 0.008;
  const top = S.clone().addScaledVector(d, edge).addScaledVector(n, low - S.dot(n));
  log(`подушка: верхний край ${cm(top.y)} см от пола, z ${top.z.toFixed(3)}`);
  return [round(top.y), round(top.z)];
}
/** Скамья Скотта для приложения. */
export const bench = (pad) => ({ kind: 'preacher', seat: [PAD.seat, -0.02], pad, slope: PAD.slope, width: PAD.width, length: PAD.length, thick: PAD.thick });
