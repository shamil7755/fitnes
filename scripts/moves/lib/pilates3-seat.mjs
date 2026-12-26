// Сидя на коврике с прямыми ногами: таз, ноги и стопы стоят как вкопанные, двигается только корпус.
import * as THREE from 'three';
import { V } from './kit.mjs';
import { SIDES, Y } from './body.mjs';
import { minimize } from './solve.mjs';
import { cushion } from './pilates2-mat.mjs';

const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);

/**
 * Сесть: икры и пятки лежат на коврике, носки на себя. abduction — ноги в стороны, °, rotation — поворот бедра наружу, °, foot — стопа (dorsiflexion: 0 — под прямым углом к голени).
 * Возвращает { trunk(позы), hips, thigh, knee }: trunk({ tilt, ...}) наклоняет таз, а ноги остаются на месте.
 */
export function seated(b, { top, abduction, rotation, foot = 6, toes = 5, volume = 0.6e-5 }) {
  const seat = cushion(b, { part: b.patch('seat', /^(pelvis|thigh|spine_01)/, (p) => p[1] > 0.55 && p[1] < 1), top, volume });
  const heel = b.patch('heel', /^foot_r/), calf = b.patch('calf', /^shin_r/);
  const legs = (f, k) => { for (const s of SIDES) b.leg[s] = { thigh: { flexion: f, abduction, rotation }, shin: { flexion: k }, foot: { dorsiflexion: foot }, toes: { extension: toes } }; };
  b.pelvis = {}; b.pitch = 0;
  const [thigh, knee] = minimize([88, 5], (x) => { legs(...x); b.shift.set(0, 0, 0); seat.settle(); return [(b.gap(heel, Y, top) + 0.002) * 1000, (b.gap(calf, Y, top) + 0.008) * 1000]; }, [[80, 100], [0, 20]], { h: 0.05 }).x;
  legs(thigh, knee); b.shift.set(0, 0, 0); seat.settle(); b.shift.z -= b.hips().z;
  const hips = b.hips(), w = b.world(), own = Object.fromEntries(SIDES.map((s) => [s, turnOf(w[b.id('thigh_' + s)])]));
  return {
    hips, thigh, knee,
    /** tilt — наклон таза вперёд, ° ; spine, neck, arm — как у Body. Бёдра остаются повёрнуты в мире так же, как стояли. */
    trunk({ tilt = 0, spine, neck = {}, arm = {} }) {
      b.pelvis = { flexion: tilt }; b.spine = spine; b.neck = neck;
      for (const s of SIDES) Object.assign(b.arm[s], arm[s] ?? arm);
      const p = turnOf(b.world()[b.rig.joints[b.id('thigh_r')].parent]).invert();
      for (const s of SIDES) b.leg[s].thigh = { quat: p.clone().multiply(own[s]) };
      b.hipsAt(hips);
      return b;
    },
  };
}
/** Оси грудной клетки в мире. */
export const chestOf = (b, world = b.world()) => { const q = turnOf(world[b.id('spine_05')]); return { q, x: V(1, 0, 0).applyQuaternion(q), y: V(0, 1, 0).applyQuaternion(q), z: V(0, 0, 1).applyQuaternion(q) }; };
