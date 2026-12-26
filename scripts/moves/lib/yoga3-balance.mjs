// Йога: равновесие на руках (ворона) и на седалищных костях (лодка).
import * as THREE from 'three';
import { V, lerp, rad, tempo } from './kit.mjs';
import { Body, SIDES, sign } from './body.mjs';
import { cycle } from './cycle.mjs';
import { minimize } from './solve.mjs';
import { cushion, rolling, stretch } from './pilates2-mat.mjs';
import { into } from './stretch2-skin.mjs';
import { tiptoe } from './prone.mjs';
import { F, HOLD, MAT, SHIN, THIGH, Y, between, breath, cm, dress, openHand, palmDown, props, root, shape, spot3, touches } from './yoga-floor.mjs';

/** Ворона: ладони стоят, колени лежат на плечах сзади, вес уходит вперёд — и стопы отрываются от коврика. */
export function crow(fig, log) {
  const b = new Body(fig), H = openHand(fig, { spread: 8, curl: [2, 4, 6] }, log), palm = palmDown(H, { x: 0.185, z: 0, yaw: 4 });
  dress(b, H);
  // y, z — плечевой сустав; shin — наклон голени к полу (плюс — стопа выше колена), °; in — насколько стопа ближе к середине, чем колено
  const UP = { y: 0.42, z: 0.225, spine: [12, 11, 8, 4, 1], neck: [-18, -20, -20], shin: 14, in: 0.13, protraction: 16, elevation: 4, turn: 0.72 }, LOW = { y: 0.44, z: 0.07, spine: [12, 12, 9, 5, 2], neck: [-15, -17, -18], shin: -40, in: 0.1, protraction: 14, elevation: 2, turn: 0.72 };
  const pole = V(-0.3, -0.25, -1).normalize(), knee = V(0, 0, 0), ankle = V(0, 0, 0);
  let off = 0.095, footLow = null, footUp = b.rig.compose(b.id('foot_r'), { dorsiflexion: -38 }), r, load = 0;
  const shoulders = () => b.joint('upper_arm_r').setX(0);
  const pin = (c) => { const s = shoulders(); b.shift.y += c.y - s.y; b.shift.z += c.z - s.z; };
  const place = (c, u, iters) => {
    shape(b, c);
    for (let i = 0; i < 3; i++) {
      pin(c); r = props(b, palm, pole, { iters, rest: (h) => (h.a.supination + 140) * 0.25 }); pin(c);
      // колено лежит сзади на плече
      const w = b.world(), S = b.joint('upper_arm_r', w), E = b.joint('forearm_r', w), d = E.clone().sub(S), l = d.length(), n = V(-0.1, 1, -0.55); d.divideScalar(l);
      n.addScaledVector(d, -n.dot(d)).normalize();
      knee.copy(S).addScaledVector(d, c.turn * l).addScaledVector(n, off);
      const far = () => (b.joint('thigh_r').distanceTo(knee) - THIGH) * 100;
      b.pitch = root((p) => { b.pitch = p; pin(c); return far(); }, b.pitch, b.pitch + 0.5, 1e-6);
      pin(c); load = far();
    }
    r = props(b, palm, pole, { iters, rest: (h) => (h.a.supination + 140) * 0.25 });
    const a = rad(c.shin), flat = Math.sqrt((SHIN * Math.cos(a)) ** 2 - c.in ** 2);
    ankle.set(knee.x + c.in, knee.y + SHIN * Math.sin(a), knee.z - flat);
    const leg = b.legTo('r', { p: ankle, q: new THREE.Quaternion(), pole: knee.clone().sub(b.joint('thigh_r').add(ankle).multiplyScalar(0.5)) });
    if (footLow) { b.leg.r.foot = { quat: footLow.foot.clone().slerp(footUp, u) }; b.leg.r.toes = { quat: footLow.toes.clone().slerp(new THREE.Quaternion(), u) }; }
    b.mirror('r', ['leg']);
    return leg;
  };
  const arm = b.patch('ворона плечо', /^(upper_arm|forearm)(_ease\d)?_r$/), shank = b.patch('ворона колено', /^(shin|thigh)(_ease\d)?_r$/, (p) => p[1] < 0.75), belly = b.patch('ворона корпус', /^(spine|pelvis|clavicle|scapula)/);
  b.pitch = 125; b.shift.y = 0.5; pin(UP); b.aimAt('r', palm.p, pole, -90);
  for (let i = 0; i < 4; i++) place(UP, 1);
  off = root((v) => { off = v; place(UP, 1); return (into(b, shank, arm, b.world(), 0.05).mm + 6) / 100; }, 0.095, 0.1, 1e-3, 12);
  place(UP, 1);
  // вес — над серединой ладоней
  UP.z = root((z) => { UP.z = z; place(UP, 1); return (b.com().z - palm.p.z - 0.065) * 100; }, UP.z, UP.z + 0.01, 1e-2, 12);
  const show = (u) => { const w = b.world(); log(`u ${u}: корпус ${b.pitch.toFixed(0)}°, таз ${spot3(b.hips(w))}, плечо ${spot3(b.joint('upper_arm_r', w))}, локоть ${spot3(b.joint('forearm_r', w))}, колено ${spot3(knee)} (от сустава ${cm(knee.distanceTo(b.joint('shin_r', w)))} см), голеностоп ${spot3(ankle)}, центр тяжести ${spot3(b.com([], w))}, невязка ${load.toFixed(3)}, ошибка ${r.error.toFixed(1)}, кисть довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}`); log(`   кожа, мм: колено в плече ${into(b, shank, arm, w).mm.toFixed(0)}, колено в корпусе ${into(b, shank, belly, w).mm.toFixed(0)}`); touches(b, log, '   '); };
  show(1);
  for (const k of [0.75, 0.5, 0.25, 0]) place(between(LOW, UP, k), k);
  // внизу носки стоят на коврике
  const toe = tiptoe(fig, { floor: F }), LIFT = 58, high = toe.on(LIFT).p.y;
  LOW.shin = root((a) => { LOW.shin = a; place(LOW, 0); return (ankle.y - high) * 100; }, LOW.shin, LOW.shin + 1, 1e-4);
  { const t = toe.on(LIFT); b.legTo('r', { p: ankle, q: t.q, toes: t.toes, pole: knee.clone().sub(b.joint('thigh_r').add(ankle).multiplyScalar(0.5)) }); footLow = { foot: b.leg.r.foot.quat.clone(), toes: b.leg.r.toes.quat.clone() }; }
  for (const k of [0, 0.25, 0.5, 0.75, 1]) { place(between(LOW, UP, k), k); show(k); }
  return cycle(b, log, {
    rhythm: tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.8 }]),
    pose: (u, t) => { const c = between(LOW, UP, u), k = breath(t); c.spine = c.spine.map((v, i) => v + [0, 0.2, 0.3, 0.3, 0.2][i] * k); place(c, u, 25); },
    levels: { abs: 1, forearm: 0.8, triceps: 0.6, front_deltoids: 0.7, serratus_anterior: 0.4 }, gear: () => [{ kind: 'mat', ...MAT, length: 1.4, z: 0.08 }],
  });
}

/** Лодка: спина прямая и отклонена назад, бёдра подняты, голени параллельны полу, руки вытянуты вперёд; выход — стопы встают на коврик. */
export function boat(fig, log) {
  const b = new Body(fig), H = openHand(fig, { spread: -4, curl: [[10, 12, 14, 16], [14, 16, 18, 20], [8, 10, 12, 12]], thumb: { thumb_01: { flexion: 0, abduction: -5, rotation: 0 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 12 } } });
  dress(b, H);
  const bed = cushion(b, { part: b.patch('лодка опора', /^(pelvis|thigh|spine_0[12])/, (p, n) => p[1] > 0.55 && p[1] < 1.05 && n[2] < 0.5), top: F, volume: 0.8e-5 });
  // thigh и shin — наклон бедра и голени к полу (плюс — вверх), °
  const UP = { lean: -36, spine: [2, 1, 0, -1, -1], neck: [2, 2, 2], thigh: 50, shin: 0, foot: -14, toes: 0, arm: -6 }, LOW = { lean: -20, spine: [2, 2, 1, 0, 0], neck: [1, 1, 1], thigh: 44, shin: -50, foot: -40, toes: 0, arm: -14 };
  const set = (c) => {
    b.spine = { flexion: c.spine }; b.neck = { flexion: c.neck }; b.pelvis = { flexion: c.lean }; b.shift.set(0, 0, 0);
    for (const s of SIDES) {
      b.leg[s] = { thigh: { flexion: 90 + c.thigh + c.lean, abduction: -0.6, rotation: 5 }, shin: { flexion: c.thigh - c.shin }, foot: { dorsiflexion: c.foot }, toes: { extension: c.toes } };
      stretch(b, s, { line: V(sign(s) * 0.06, Math.sin(rad(c.arm)), Math.cos(rad(c.arm))), m: V(-sign(s) * 0.4, 1, 0), twist: -35 });
    }
  };
  UP.lean = root((p) => { UP.lean = p; set(UP); return (b.com().z - bed.press().z) * 100; }, -36, -35, 0.01);
  const foot = b.patch('лодка стопа', /^(foot|toes)_r/), heel = b.patch('лодка пятка', /^foot_r/, (p) => p[2] < 0.13), ball = b.patch('лодка носок', /^(foot|toes)_r/, (p) => p[2] > 0.17);
  { const s = minimize([LOW.shin, LOW.foot], ([shin, foot]) => { Object.assign(LOW, { shin, foot }); set(LOW); bed.settle(); const w = b.world(); return [(b.gap(heel, Y, F, w) + 0.002) * 1000, (b.gap(ball, Y, F, w) + 0.002) * 1000]; }, [[-85, -20], [-60, 20]], { h: 0.05, iters: 25 }); [LOW.shin, LOW.foot] = s.x; log(`стопы на коврике: голень ${s.x[0].toFixed(1)}°, стопа ${s.x[1].toFixed(1)}°, ошибка ${Math.sqrt(s.cost).toFixed(2)}; в равновесии корпус ${UP.lean.toFixed(1)}°`); }
  // голени поднимаются чуть позже, чем корпус отклоняется
  const mix = (u) => between(LOW, UP, u), z = rolling(b, bed, (k) => set(mix(k)));
  const pose = (u, k = 0) => { const c = mix(u); c.spine = c.spine.map((v, i) => v - [0, 0.2, 0.3, 0.3, 0.2][i] * k); set(c); b.shift.z = z(u); return bed.settle(); };
  for (const u of [0, 0.1, 0.25, 0.5, 0.75, 1]) { const p = pose(u), w = b.world(); log(`u ${u}: коврик вдавлен на ${(p.deep * 1000).toFixed(1)} мм, таз ${spot3(b.hips(w))}, плечо ${spot3(b.joint('upper_arm_r', w))}, колено ${spot3(b.joint('shin_r', w))}, голеностоп ${spot3(b.joint('foot_r', w))}, кисть ${spot3(b.joint('hand_r', w))}, стопа над ковриком ${(b.gap(foot, Y, F, w) * 1000).toFixed(0)} мм, центр тяжести ${spot3(b.com([], w))}, опора z ${cm(p.z)}; рука в ноге ${into(b, b.patch('лодка рука', /^(forearm|radius|hand|index|middle|ring|little|thumb)(_0\d)?(_ease\d)?_r$/), b.patch('лодка нога', /^(thigh|shin)(_ease\d)?_r$/), w).mm.toFixed(0)} мм`); }
  return cycle(b, log, { rhythm: tempo(HOLD), warm: false, pose: (u, t) => { pose(u, breath(t)); }, levels: { abs: 1, iliacus: 0.8, psoas_major: 0.8, rectus_femoris: 0.6, lower_back: 0.4 }, gear: () => [{ kind: 'mat', ...MAT, length: 1.5, z: 0.22 }] });
}
