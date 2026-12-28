// Пилатес боком на одном колене: опора на левое колено и прямую левую руку, правая ладонь за головой, прямая правая нога на весу на высоте таза.
// Лицом к +z, корпус наклонён влево, к +x; правая сторона сверху. Верх коврика — F.
import { V, rad } from './kit.mjs';
import { Y, cm, flipQ, xyz } from './body.mjs';
import { dress, openHand } from './hands.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { F, armSpan, kneel, legSpan, shinDown } from './yoga-floor.mjs';
import { behindEars } from './supine.mjs';
import { bisect } from './pilmat2-side.mjs';

const THIGH = 0.4223;
/**
 * Встать: левое бедро отвесно (over — на сколько таз сдвинут к руке, м), ладонь под плечом, рука прямая (bend — запас в локте, °). Наклон корпуса находится сам.
 * Возвращает { put(), kick(φ, стопа) }: φ — угол ноги в горизонтальной плоскости, ° (0 — точно в сторону, плюс — вперёд).
 */
export function sideKneel(b, { over = 0.03, bend = 6, side = [-2, -2, -2, -2, -1], neck = -5, elbow = V(-1, 0.1, -0.1), knee = 2 } = {}, log) {
  const { fig } = b, H = openHand(fig, { spread: 4 }), shin = shinDown(fig, { x: 0, z: 0 });
  const K = V(0, shin.K.y, 0), hip = K.clone().add(V(over, Math.sqrt(THIGH ** 2 - over ** 2), 0)), far = armSpan(fig, bend), long = legSpan(fig, knee);
  b.spine = { flexion: [1, 1, 1, 0, 0], side_bend: side }; b.neck = { flexion: 2, side_bend: neck };
  Object.assign(b.arm.l, { protraction: 2, elevation: -6 });
  const W = V(0, F + H.lift, 0), set = (roll) => { b.roll = roll; const was = b.joint('thigh_l'); b.shift.add(hip).sub(was); };
  // лопатка идёт за рукой, поэтому ладонь и наклон подбираются в несколько проходов
  const free = behindEars(b, { elbow }, log);
  let palm = null;
  const arm = () => armTo(b, 'l', { p: W, q: flipQ(H.turn(Y, V(-0.93, 0, 0.35).normalize())), pole: V(0.1, 0, -1) }, { straight: -8 });
  b.setArm('l', { flexion: 0, abduction: 70, rotation: 0, elbow: 4, supination: -80 });
  for (let i = 0; i < 5; i++) {
    bisect((r) => { set(r); return b.joint('upper_arm_l').y - W.y - far; }, 100, 40);
    const S = b.joint('upper_arm_l'); W.set(S.x, W.y, S.z + 0.005); palm = arm();
  }
  const top = () => free.put(['r'], { iters: 60 });
  top(); dress(b, H, ['l']);
  const put = () => { const l = arm(), r = top(); b.fingers.l = H.fingers; return { l, r: r[0] }; };
  const kick = (a, foot, up = 0) => {
    const h = b.joint('thigh_r'), c = Math.cos(rad(a)), s = Math.sin(rad(a)), u = Math.sin(rad(up)), v = Math.cos(rad(up));
    b.legTo('r', { p: h.addScaledVector(V(-c * v, u, s * v), long), q: b.turn(), pole: V(s, 0, c) });
    b.leg.r.foot = { dorsiflexion: foot }; b.leg.r.toes = { extension: foot < -20 ? -6 : 0 };
  };
  const down = kneel(b, 'l', shin);
  const r = put();
  log?.(`корпус наклонён на ${b.roll.toFixed(1)}°, колено мимо ${down.off.toFixed(1)} мм; ладонь ${xyz(W)}, левый локоть ${r.l.bend.toFixed(1)}° мимо ${r.l.miss.toFixed(1)}, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join('/')}, супинация ${r.l.supination.toFixed(0)}°; правая кисть у головы мимо ${r.r.off.toFixed(1)}, довёрнута на ${r.r.tilt.toFixed(0)}°, ${b.text('r')}; плечи ${xyz(b.joint('upper_arm_l'))} | ${xyz(b.joint('upper_arm_r'))}, таз ${xyz(b.hips())}, над ковриком ${cm(b.hips().y - F)} см`);
  return { put, kick, palm };
}
