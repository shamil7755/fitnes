// Штанга в сгибах локтей: кисти в замке перед грудью, гриф лежит между плечом и предплечьем, близко к животу.
import * as THREE from 'three';
import { V } from './kit.mjs';
import { SIDES, at, cm, elbowTo, facing, toLine } from './body.mjs';
import { clasp } from './absfloor-clasp.mjs';
import { apart, onChest } from './squat-body.mjs';

/**
 * hands — середина замка от середины плеч [вверх, вперёд]; pole — куда смотрят локти; tip — наклон замка: + — костяшки ниже запястий, °.
 * skin — насколько гриф вдавлен в сгиб. Руки считаются один раз и дальше едут вместе с корпусом. Возвращает место грифа (функция кадра).
 */
export function inElbows(fig, b, { hands = [-0.03, 0.3], pole = V(-0.35, -1, 0.1), yaw = 34, tip = 0, skin = 0.003, r = 0.014, protraction = 8, elevation = 0 } = {}, log) {
  const C = clasp(fig, { yaw }), turn = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), tip * Math.PI / 180);
  for (const s of SIDES) { b.fingers[s] = C[s].fingers; Object.assign(b.arm[s], { protraction, elevation }); }
  let S, tilt;
  for (let i = 0; i < 6; i++) {
    S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
    const mid = S.clone().add(V(0, ...hands));
    tilt = SIDES.map((s) => {
      const p = C[s].p.clone().applyQuaternion(turn).add(mid), q = turn.clone().multiply(C[s].q), to = s === 'r' ? pole : V(-pole.x, pole.y, pole.z);
      if (!i) b.aimAt(s, p, to, 0);
      b.reach(s, (h) => [at(h.wrist, p, 2000), facing(h.m, q, 15), elbowTo(h, to, 60)], { stiff: 0.2, iters: 120, lim: { hand: [-60, 60], deviation: [-30, 38] } });
      return b.plant(s, q);
    });
  }
  // гриф опускается в сгиб: сначала по высоте, а вдоль — туда, где он лежит ниже всего и не упирается в живот
  const arms = b.surface(b.patch('crease', /^(upper_arm|forearm|radius).*_[rl]$/)), belly = b.surface(b.patch('belly', /^(spine|pelvis)/)), e = b.joint('forearm_r'), near = (P, y, z, half) => toLine(P, V(-half, y, z), V(half, y, z));
  let best = null;
  for (let z = e.z - 0.06; z < e.z + 0.12; z += 0.004) {
    let y = e.y + 0.22;
    for (let i = 0; i < 80; i++) { const g = near(arms, y, z, 0.3).gap - r + skin; if (g < 0.0003 || y < e.y - 0.05) break; y -= g * 0.8; }
    if (y < e.y - 0.05) continue; // мимо сгиба
    if (near(belly, y, z, 0.2).gap < r - 0.001) continue;
    if (!best || y < best.y) best = { y, z };
  }
  const h = b.hand('r'), t = near(arms, best.y, best.z, 0.3).where, own = apart(b, b.patch('fore', /^(forearm|radius|hand).*_r$/), b.patch('chest', /^(spine|clavicle)/));
  log?.(`гриф в сгибах: от плеч ${cm(best.y - S.y)} ${cm(best.z - S.z)}, от локтя ${cm(best.y - e.y)} ${cm(best.z - e.z)}, касается у ${t.toArray().map(cm).join(' ')}, до живота ${cm(near(belly, best.y, best.z, 0.2).gap - r)} см`);
  log?.(`руки: плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, довёрнуто ${tilt.map((v) => v.toFixed(0)).join(' и ')}°, ${b.text()}; предплечье до груди ${own.gap.toFixed(0)} мм`);
  return onChest(b, V(0, best.y, best.z));
}
