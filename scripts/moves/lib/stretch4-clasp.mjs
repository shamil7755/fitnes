// Руки в замке у прямых рук: за спиной и перед грудью ладонями от себя.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { SIDES, X, Y, cm, flip, flipQ } from './body.mjs';
import { clasp } from './absfloor-clasp.mjs';
import { armTo, bones } from './flow-limbs.mjs';
import { wristOf } from './neck-hands.mjs';

export const two = (a, u) => (Array.isArray(a) ? lerp(a[0], a[1], u) : a);

/**
 * Обе руки держат одно место: замок C (см. clasp) стоит от середины плеч вдоль d так далеко, чтобы локти были согнуты на bend °; q — его поворот.
 * pole — куда смотрят локти (для правой руки).
 */
function held(b, C, { d, q, bend, pole }, state) {
  const B = bones(b.fig, 'arm', 'r').span(bend);
  let r;
  for (let i = 0; i < 12; i++) {
    const R = b.joint('upper_arm_r'), S = R.clone().add(b.joint('upper_arm_l')).multiplyScalar(0.5), k = state.k ?? 0.5;
    const c = C.r.p.clone().applyQuaternion(q).add(S).sub(R), t = c.dot(d), next = -t + Math.sqrt(Math.max(0, t * t - c.lengthSq() + B * B));
    r = SIDES.map((s) => armTo(b, s, { p: C[s].p.clone().applyQuaternion(q).add(S).addScaledVector(d, next), q: q.clone().multiply(C[s].q), pole: s === 'r' ? pole : flip(pole) }));
    state.k = next;
    if (Math.abs(next - k) < 1e-6) break;
  }
  state.r = r;
  return r;
}
const wear = (b, C, girdle) => { for (const s of SIDES) b.fingers[s] = C[s].fingers; return (u) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: two(girdle.protraction, u), elevation: two(girdle.elevation, u) }); }; };
const textOf = (b, state) => () => SIDES.map((s, i) => `${s}: не достаёт ${state.r[i].miss.toFixed(1)} мм, локоть ${state.r[i].bend.toFixed(0)}, предплечье ${state.r[i].supination.toFixed(0)}, запястье ${wristOf(b, s).map((v) => v.toFixed(0)).join('/')}`).join(' | ') + `, замок ${b.joint('middle_01_r').toArray().map(cm).join(' ')}`;

/**
 * Замок за спиной: прямые руки отведены назад на angle ° от отвеса (в осях мира), большие пальцы смотрят вниз, ладони — друг к другу.
 * bend — сгиб локтей, girdle — лопатки; у каждой величины одно число или [начало, растяжение].
 */
export function behind(b, { angle, bend = 5, yaw = 30, out = 0.7, girdle }) {
  const C = clasp(b.fig, { yaw }), state = {}, blades = wear(b, C, girdle);
  return {
    put(u) {
      blades(u);
      const a = rad(two(angle, u)), s = Math.sin(a), c = Math.cos(a), d = V(0, -c, -s), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, V(0, -s, c), d));
      return held(b, C, { d, q, bend: two(bend, u), pole: V(-out, s, -c) }, state);
    },
    text: textOf(b, state),
  };
}

const FINGERS = ['index', 'middle', 'ring', 'little'];
/** Замок ладонями от себя, подобран по сетке фигуры. Пальцы от указательного к мизинцу: [сгиб у основания, в середине, у кончика, разведение]; последняя строка — большой: [сгиб, отведение, середина, кончик], °. */
const OUT = {
  yaw: 72, apart: 0.0276, shift: 0.0119,
  r: [[18, 11, 4, 11], [17, 4, 2, 6], [14, 8, 2, 21], [9, 11, 4, 4], [-9, 8, 9, 10]],
  l: [[8, 19, 6, 0], [14, 21, 5, 7], [15, 17, 5, -16], [17, 12, 3, -1], [-8, 10, 9, 10]],
};
const bent = (h) => {
  const f = {}, t = h[4];
  FINGERS.forEach((n, i) => { f[n + '_01'] = { flexion: h[i][0], spread: h[i][3] }; f[n + '_02'] = { flexion: h[i][1] }; f[n + '_03'] = { flexion: h[i][2] }; });
  return { ...f, thumb_01: { flexion: t[0], abduction: t[1] }, thumb_02: { flexion: t[2] }, thumb_03: { flexion: t[3] } };
};
/** Вывернутый замок в тех же осях, что clasp: ладони смотрят от груди, большие пальцы — вниз, пальцы лежат на тыле другой кисти. */
export function outward(fig, { yaw, apart, shift, r, l } = OUT) {
  const palm = fig.meta.anchors.palm_r, x = V(...palm.along).normalize(), y = V(...palm.back).negate();
  y.addScaledVector(x, -y.dot(x)).normalize();
  const own = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))).invert();
  const w = fig.pose({}).world, wrist = fig.joint(w, 'hand_r'), knuckles = FINGERS.reduce((s, f) => s.add(fig.joint(w, f + '_01_r')), V(0, 0, 0)).multiplyScalar(0.25).sub(wrist);
  const face = V(Math.cos(rad(yaw)), 0, Math.sin(rad(yaw))), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Y, face, Y.clone().cross(face))).multiply(own);
  const at = (dy) => V(-apart, dy, 0).sub(knuckles.clone().applyQuaternion(q));
  return { r: { p: at(shift / 2), q, fingers: bent(r) }, l: { p: flip(at(-shift / 2)), q: flipQ(q), fingers: bent(l) } };
}

/** Вывернутый замок перед грудью: руки вытянуты вперёд, drop — на сколько ° ниже горизонта (в осях мира). Остальное — как в behind. */
export function ahead(b, { drop, bend, out = 0.8, girdle }) {
  const C = outward(b.fig), state = {}, blades = wear(b, C, girdle);
  return {
    put(u) {
      blades(u);
      const a = rad(two(drop, u)), d = V(0, -Math.sin(a), Math.cos(a)), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, d.clone().cross(X), d));
      return held(b, C, { d, q, bend: two(bend, u), pole: V(-out, 0.3, 0) }, state);
    },
    text: textOf(b, state),
  };
}
