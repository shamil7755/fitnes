// Планка на предплечьях, в которой колено выносится наружу и вперёд, к локтю той же стороны. Тело — Plank из matplank.mjs, здесь — боковое сгибание корпуса и путь ноги.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { X, Y } from './body.mjs';
import { legBy } from './flow-limbs.mjs';
import { FLAT, ease } from './matplank.mjs';
import { newton } from './pushfloor.mjs';

const quatOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);
/** Направление бедра: a — от «назад» через «в сторону» к «вперёд», °; e — насколько колено ниже таза, °. */
const aim = (a, e) => V(-Math.sin(rad(a)) * Math.cos(rad(e)), -Math.sin(rad(e)), -Math.cos(rad(a)) * Math.cos(rad(e)));
const turnTo = (p, q, k) => { const w = p.angleTo(q); return w < 1e-4 ? p.clone() : p.clone().multiplyScalar(Math.sin((1 - k) * w)).addScaledVector(q, Math.sin(k * w)).divideScalar(Math.sin(w)); };

/**
 * spot, at — из under(b, A). out и low — куда смотрит бедро в конце (см. aim), shin — куда голень; side — на сколько таз уходит в сторону колена, м, roll — на сколько ° эта сторона таза
 * приподнимается; lift — насколько нога сначала поднимается над полом, °; point — насколько вытянут носок. Возвращает pose(k, w): k — доля времени, за которое правое колено приходит к локтю (разгон и торможение уже внутри), w — вес перенесён на левую ногу.
 */
export function kneeOut(b, log, { spot, at: C, out = 151, low = 13, shin = V(-0.3, -0.12, -0.94), side = 0.08, roll = 8, lift = 7, point = 26, foot = b.feet.r }) {
  b.spine = { flexion: FLAT.spine }; b.lay({ at: C, line: FLAT.line }); b.props(spot);
  const W0 = b.world(), Q0 = quatOf(W0[b.crown]), H0 = b.hips(W0), P0 = b.pitch, { rig } = b;
  const legs = (s) => { const w = b.world(), h = b.joint('thigh_' + s, w), k = b.joint('shin_' + s, w), a = b.joint('foot_' + s, w); return { t: k.clone().sub(h).normalize(), s: a.clone().sub(k).normalize(), l: [k.distanceTo(h), a.distanceTo(k)] }; };
  const flat = legs('r'), [L1, L2] = flat.l, end = shin.clone().normalize(), pointed = { foot: rig.compose(b.id('foot_r'), { dorsiflexion: -point }), toes: rig.compose(b.id('toes_r'), { extension: 4 }) };
  let x = [P0, 0, 0, 0, 0];
  const trunk = (k, w) => {
    const want = Q0, y = H0.y + 0.004 * k, hx = -side * k + 0.016 * w * (1 - k);
    b.twist = -roll * k; b.neck = { flexion: FLAT.neck };
    const f = ([pitch, yaw, flexion, bend, rotation]) => {
      Object.assign(b, { pitch, yaw }); b.spine = { flexion: FLAT.spine.map((v) => v + flexion), side_bend: Array(5).fill(bend), rotation: Array(5).fill(rotation) };
      b.shift.add(C.clone().sub(b.chest()));
      const W = b.world(), d = quatOf(W[b.crown]).multiply(want.clone().invert()), c = d.w < 0 ? -114.6 : 114.6, h = b.hips(W);
      return [d.x * c, d.y * c, d.z * c, (h.y - y) * 100, (h.x - hx) * 100];
    };
    const r = newton(x, f, [0.01, 0.01, 0.01, 0.01, 0.01], 1e-4);
    x = r.x; b.info = { off: r.size, legs: {} };
  };
  /** Нога. Сначала вся нога поднимается над полом, потом колено сгибается и уходит в сторону и вперёд, а голень идёт за ним параллельно полу. */
  const knee = (k) => {
    const from = b.step('r', foot, { knee: 3, from: b.phi.r });
    b.phi.r = from.phi;
    if (k <= 0) return from;
    const home = { foot: b.leg.r.foot.quat.clone(), toes: b.leg.r.toes.quat.clone() }, now = legs('r'), a0 = deg(Math.atan2(-now.t.x, -now.t.z)), e0 = deg(Math.asin(-now.t.y));
    const u = ease(k, 0.08, 1), up = lift * ease(k, 0, 0.3) * (1 - 0.75 * u), t = aim(lerp(a0, out, u), lerp(e0, low, u) - up), s = turnTo(now.s, end, ease(k, 0.08, 0.96)); // голень направлена сама по себе, она не поворачивается вместе с бедром
    s.applyAxisAngle(X, rad(up * (1 - 0.5 * u))).normalize();
    const W = b.world(), hip = W[b.id('pelvis')], p = b.joint('thigh_r', W).addScaledVector(t, L1).addScaledVector(s, L2), bent = t.clone().cross(s), size = bent.length();
    const axis = turnTo(b.hinge(), size > 1e-3 ? bent.divideScalar(size) : b.hinge(), ease(k, 0.06, 0.86));
    const r = legBy(b, 'r', { p, q: new THREE.Quaternion(), toes: new THREE.Quaternion(), axis }, hip), v = ease(k, 0.08, 0.75);
    b.leg.r.foot = { quat: home.foot.clone().slerp(pointed.foot, v) }; b.leg.r.toes = { quat: home.toes.clone().slerp(pointed.toes, ease(k, 0.05, 0.42)) };
    return r;
  };
  const pose = (k, w = 1) => {
    trunk(ease(k, 0.04, 1), w);
    const l = b.step('l', foot, { knee: 4, from: b.phi.l }); b.phi.l = l.phi;
    const r = knee(k);
    b.props(spot);
    return { l, r };
  };
  pose.text = (k, { l, r }) => { const c = (n) => b.joint(n).toArray().map((v) => (v * 100).toFixed(0)).join(' '), E = b.joint('forearm_r'), K = b.joint('shin_r'), g = (n, re) => (b.gap(b.patch(n, re), Y, b.floor) * 1000).toFixed(0); return `${k}: не сошлось ${b.info.off.toFixed(4)}, таз ${c('pelvis')}, колено ${c('shin_r')} (сгиб ${r.knee.toFixed(0)}°, до локтя ${(K.distanceTo(E) * 100).toFixed(0)} см), стопа ${c('foot_r')}; над полом: стопа ${g('стопа r', /^(foot|toes)_r/)}, колено и голень ${g('голень r', /^(shin|thigh)(_ease\d)?_r/)} мм; левое колено ${l.knee.toFixed(0)}°, корпус ${x.map((v) => v.toFixed(1)).join(' ')}, центр тяжести внутри опоры на ${b.balance().toFixed(1)} см`; };
  return pose;
}
