// Маятник: корпус наклонён, свободная ладонь опирается на сиденье стула, расслабленная рука с гантелью качается по кругу от плеча.
import * as THREE from 'three';
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { Y, cm, xyz } from './body.mjs';
import { elbowOnly, square, stand } from './base.mjs';
import { cycle } from './cycle.mjs';
import { handOn } from './dbrows.mjs';

const DOWN = V(0, -1, 0);

/**
 * Круги в обе стороны: сначала around кругов в одну сторону, потом за turn качаний круг сжимается до маха вперёд-назад и раскрывается в другую — и то же самое обратно.
 * period — одно качание, с. Возвращает { rhythm, at(t) }: at — [вбок, вперёд] в долях радиуса, turn — фаза, рад, side — направление круга (1 … −1).
 */
export function circles({ period = 1.6, around = 2.4, turn = 1.1 } = {}) {
  const total = 2 * (around + turn) * period, parts = [['hold', around], ['turn', turn], ['other', around], ['back', turn]], phases = [];
  let from = 0;
  for (const [id, n] of parts) phases.push({ id, from: round(from), to: round(from += n * period) });
  const side = (t) => { const x = (((t / period) % (2 * (around + turn))) + 2 * (around + turn)) % (2 * (around + turn)); return x < around ? 1 : x < around + turn ? lerp(1, -1, s5((x - around) / turn)) : x < 2 * around + turn ? -1 : lerp(-1, 1, s5((x - 2 * around - turn) / turn)); };
  const at = (t) => { const f = (2 * Math.PI * t) / period, d = side(t); return { x: d * Math.sin(f), z: Math.cos(f), lead: { x: d * Math.cos(f), z: -Math.sin(f) } }; };
  return { at, rhythm: { total: round(total), phases, u: () => 1, rising: () => true }, period };
}

/**
 * Встать в наклон у стула и качать рукой: feet, hip, lean — стойка; chair — где середина спинки стула [x, z], сиденье смотрит на человека; palm — запястье опорной руки [x, z].
 * radius — радиус круга у гантели, м; sway — на сколько таз ходит, ведя за собой руку, м; bend — расслабленный локоть.
 */
export function pendulum(b, log, { feet, hip, lean, spine, neck, over, seat = 0.481, palm, radius = 0.11, sway = 0.012, bend = 16, plan = circles(), levels, gear }) {
  stand(b, { feet, hip, lean, spine, neck, over }, log);
  Object.assign(b.arm.l, { protraction: 8, elevation: 4 }); Object.assign(b.arm.r, { protraction: 14, elevation: 6 });
  const hold = handOn(b, log, { p: V(palm[0], seat, palm[1]), into: -0.1, pole: V(0.5, 0.2, -0.8), wrist: -70, spread: 5 });
  // рука висит: плечо чуть позади отвеса, предплечье чуть впереди, так что рукоять — точно под плечом
  const arm = () => { const h = b.hand('r'); return h.hold.clone().sub(h.shoulder); }, way = (q, back) => { const u = V(0, -Math.cos(back), -Math.sin(back)).applyQuaternion(q), m = square(u, V(0, 0, 1).applyQuaternion(q)); return { u, m, bend, twist: 0, wrist: 0 }; }, one = new THREE.Quaternion();
  let back = rad(9);
  b.aim('r', way(one, back));
  for (let i = 0; i < 5; i++) { elbowOnly(b, 'r', { ...way(one, back), iters: 150 }); const d = arm(); back += Math.atan2(d.z, -d.y); }
  const long = arm().length(), hips = b.hips(), S = b.joint('upper_arm_r'), side = arm().x;
  log(`маятник: плечо ${xyz(S)}, до рукояти ${cm(long)} см, вбок ${cm(side)} см, рукоять на ${cm(S.y - long)} см от пола, круг — угол до ${(Math.asin(radius / long) * 180 / Math.PI).toFixed(1)}°`);
  let worst = 0, slip = 0;
  const palmAt = b.joint('hand_l');
  const res = cycle(b, log, {
    rhythm: plan.rhythm, levels, grips: 'r', gear,
    pose: (_, t) => {
      const p = plan.at(t);
      b.hipsAt(V(hips.x + p.lead.x * sway, hips.y, hips.z + p.lead.z * sway));
      for (let i = 0; i < 2; i++) { b.steps(feet); b.hipsAt(V(hips.x + p.lead.x * sway, hips.y, hips.z + p.lead.z * sway)); }
      b.steps(feet);
      hold();
      slip = Math.max(slip, b.joint('hand_l').distanceTo(palmAt));
      const s = b.joint('upper_arm_r'), x = S.x + p.x * radius - s.x, z = S.z + p.z * radius - s.z, d = V(x, -Math.sqrt(long ** 2 - x * x - z * z), z).normalize(), q = new THREE.Quaternion().setFromUnitVectors(DOWN, d);
      worst = Math.max(worst, elbowOnly(b, 'r', way(q, back)).error);
    },
  });
  log(`ошибка подбора до ${worst.toFixed(1)}, опорная ладонь сдвигается до ${(slip * 1000).toFixed(1)} мм`);
  return res;
}
export { Y };
