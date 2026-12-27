// Упор на ладонях, в котором корпус свободен: стойка на руках, «щучка», отжимания вниз головой, лягушка, планш, эльбоу-левер.
// Ладони стоят точно (запястья — в z = 0, пальцы — к +z), корпус ставится по середине плечевого пояса и наклону: 90° — лицом вниз, 180° — вниз головой, ноги над плечами.
// Мир: y вверх, пол y = 0; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { SIDES, X, Y, cm, sign, spin, xyz } from './body.mjs';
import { bones, legBy, wristOf } from './flow-limbs.mjs';
import { curve } from './jumps-air.mjs';
import { Prone, clock, ease, film, palm, placed } from './pushfloor.mjs';
import { root } from './solve.mjs';

/** Прямая рука от плечевого сустава до запястья, м. */
export const REACH = 0.511;

export class OnHands extends Prone {
  /** Корпус: at — середина плечевого пояса, pitch — наклон, spine и neck — сгибы, pelvis — наклон таза (минус — подкручен). */
  body({ at, pitch, yaw = 0, twist = 0, spine, neck, pelvis }) {
    Object.assign(this, { pitch, yaw, twist });
    if (spine) this.spine = { ...this.spine, flexion: spine };
    if (neck !== undefined) this.neck = { ...this.neck, flexion: neck };
    if (pelvis !== undefined) this.pelvis = { flexion: pelvis };
    const c = this.chest();
    this.shift.add(at).sub(c);
    return this;
  }
  /** Свободная нога углами: f — сгиб в тазу, out — в сторону, k — колено, foot — стопа (минус — носок вытянут). */
  free(s, { f = 0, out = -1, turn = 0, k = 2, foot = -25, toes = 0 } = {}) { this.leg[s] = { thigh: { flexion: f, abduction: out, rotation: turn }, shin: { flexion: k }, foot: { dorsiflexion: foot }, toes: { extension: toes } }; }
  /** Поперечная ось колена у ног, которые смотрят вперёд. */
  get axis() { return X.clone().applyQuaternion(this.turn()); }
  /**
   * Нога, у которой известно, где голеностоп: колено гнётся вокруг axis. w — насколько стопа уже стоит как spot (0 — висит: стопа под углом foot, пальцы свободны; 1 — стоит).
   */
  ankleTo(s, { p, q = new THREE.Quaternion(), toes = q }, { w = 1, foot = -30, axis = this.axis } = {}) {
    const W = this.world(), r = legBy(this, s, { p, q, toes, axis }, W[this.id('pelvis')]), l = this.leg[s];
    if (w < 1) {
      const loose = this.rig.compose(this.id('foot_' + s), { dorsiflexion: foot });
      l.foot = { quat: loose.slerp(l.foot.quat, w) }; l.toes = { quat: new THREE.Quaternion().slerp(l.toes.quat, w) };
    }
    return (this.info.legs = { ...this.info.legs, [s]: r })[s];
  }
  /** Голеностоп ноги s от таза в осях корпуса: f — сгиб в тазу, ° (0 — продолжает корпус, плюс — к животу), len — длина, side — насколько он наружу от тазобедренного сустава, м. */
  polar(s, p) { const d = p.clone().sub(this.joint('thigh_' + s)).applyQuaternion(this.turn().invert()); return { f: deg(Math.atan2(d.z, -d.y)), len: Math.hypot(d.y, d.z), side: d.x * sign(s) }; }
  fromPolar(s, { f, len, side }) { return V(side * sign(s), -len * Math.cos(rad(f)), len * Math.sin(rad(f))).applyQuaternion(this.turn()).add(this.joint('thigh_' + s)); }
  /**
   * Корпус над руками, ноги стоят: наклон подбирается так, чтобы колени были согнуты на knee °. at — середина плечевого пояса, feet — { r, l } из sole, more — остальное для body.
   */
  between(at, feet, knee, more) {
    const L = bones(this.fig, 'leg', 'r').span(knee), far = (p) => { this.body({ at, pitch: p, ...more }); return (this.joint('thigh_r').distanceTo(feet.r.p) - L) * 100; };
    this.tip = root(far, this.tip ?? this.pitch, (this.tip ?? this.pitch) + 0.3, 1e-4); far(this.tip);
    for (const s of SIDES) this.ankleTo(s, feet[s]);
    return this;
  }
  /** Нижняя точка головы над полом, м. */
  head() { return this.gap(this.patch('голова', /^(head|neck)/), Y, 0); }
  /** Одной строкой: где плечи, таз, стопы, центр тяжести; локти и запястья. */
  say() {
    const W = this.world(), S = this.chest(W), H = this.hips(W), c = this.com([], W);
    const arm = (s) => `${s}: локоть ${this.arm[s].elbow.toFixed(0)}° в ${xyz(this.joint('forearm_' + s, W))}${this.info[s]?.miss > 0.5 ? ` НЕ ДОСТАЁТ ${this.info[s].miss.toFixed(0)} мм` : ''}, запястье ${wristOf(this, s).map((v) => v.toFixed(0)).join('/')}, разворот ${this.arm[s].supination.toFixed(0)}`;
    const leg = SIDES.map((s) => `${s} колено ${(this.leg[s].shin.flexion ?? 0).toFixed(0)}° голеностоп ${xyz(this.joint('foot_' + s, W))}${this.info.legs?.[s]?.miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${this.info.legs[s].miss.toFixed(0)} мм` : ''}`).join(', ');
    return `наклон ${this.pitch.toFixed(1)}°, плечи ${xyz(S)}, таз ${xyz(H)}, голова над полом ${cm(this.head())} см, центр тяжести z ${cm(c.z)} x ${cm(c.x)}\n     ${SIDES.map(arm).join('\n     ')}\n     ${leg}`;
  }
}

/** Плечи над ладонями на прямых руках: руки наклонены вперёд на a °. bend — сгиб локтя. Возвращает место середины плечевого пояса: сустав плеча стоит выше неё из-за поднятых лопаток. */
export function overHands(b, spot, a, bend = 4, put) {
  const L = bones(b.fig, 'arm', 'r').span(bend), at = V(0, 0, 0);
  // лопатка двигается вместе с рукой, поэтому точка ищется в несколько проходов
  let y = spot.p.y + L * Math.cos(rad(a)), z = spot.p.z + L * Math.sin(rad(a));
  for (let i = 0; i < 6; i++) {
    at.set(0, y, z); put(at); b.prop('r', spot);
    const S = b.joint('upper_arm_r'), d = S.clone().sub(spot.p), flat = d.x, goal = Math.sqrt(L * L - flat * flat);
    y += spot.p.y + goal * Math.cos(rad(a)) - S.y; z += spot.p.z + goal * Math.sin(rad(a)) - S.z;
  }
  return at.set(0, y, z);
}
export { V, X, Y, bones, clock, cm, curve, deg, ease, film, legBy, lerp, palm, placed, rad, root, round, s5, sign, spin, xyz };
