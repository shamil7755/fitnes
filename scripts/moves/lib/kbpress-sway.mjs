// Маятник с гирей: прямые руки и гиря качаются от одного плеча к другому, корпус и стопы поворачиваются следом.
import * as THREE from 'three';
import { V, deg, lerp, round } from './kit.mjs';
import { SIDES, Y, along, at, cm, elbowTo } from './body.mjs';
import { ball, sole } from './boxing.mjs';
import { fast, swingTo, toBall } from './swings.mjs';

const say = (p) => p.toArray().map(cm).join(' '), mid = (b) => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
/**
 * Маятник. v: 1 — гиря справа у головы, 0 — висит внизу перед телом, −1 — слева. Каждая пара [внизу, вверху]: arm — угол рук от отвеса, lag — насколько шар отстаёт от линии рук, hip — высота таза, lean — наклон вперёд, °.
 * yaw, chest — поворот таза и груди вверху, °; feet — подушечки стоп { x, z, yaw }, pivot — доворот и подъём пятки дальней стопы; path(t) → v. bell — гиря { kg, ball, drop }, half — от середины рукояти до середины ладони.
 */
export function pendulum(b, log, { bell, half, arm, lag, yaw, chest, hip, lean, neck = [0, 0], feet, pivot, sway, load = 0.12, straight = 6, rhythm, path, levels, gear, near }) {
  const toe = ball(b, feet), state = { error: 0, miss: 0, knee: [180, 0] };
  let L = 0.58, c = V(0, 0.8, 0.2), begun = false;
  const pose = (v, iters) => {
    const k = lerp(Math.sin(v * Math.PI / 2), v, 0.3), up = 1 - Math.cos(v * Math.PI / 2), A = lerp(arm[0], arm[1], up);
    Object.assign(b, { yaw: -yaw * k, pitch: lerp(lean[0], lean[1], up), spine: { flexion: 0, rotation: (-chest * k) / 5 }, neck: { flexion: lerp(neck[0], neck[1], up), rotation: 0 } });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(4, 8, up), elevation: lerp(-4, 0, up) });
    // стопа с той стороны, от которой отвернулись, поворачивается на подушечке следом за тазом
    const legs = () => SIDES.map((s) => { const w = Math.max(0, s === 'l' ? k : -k), n = Math.max(0, s === 'l' ? -k : k); return sole(b, s, { ...toe, yaw: feet.yaw + pivot.yaw * w + pivot.near * n, heel: pivot.heel * w }); });
    b.shift.y += lerp(hip[0], hip[1], up) - b.hips().y;
    let l, C, d, lat, up1, front, r;
    for (let i = 0; i < 6; i++) { l = legs(); const m = b.com([[load, c]]); b.shift.z += feet.z - m.z; b.shift.x -= m.x + sway * k; }
    l = legs();
    for (let i = 0; i < 2; i++) {
      C = mid(b); lat = b.joint('upper_arm_l').sub(b.joint('upper_arm_r')).normalize();
      // руки ходят в плоскости симметрии груди: она поворачивается вместе с корпусом
      up1 = Y.clone().addScaledVector(lat, -lat.y).normalize(); front = lat.clone().cross(up1);
      const D = swingTo(A), P = V(0, 0, 0), axis = lat.clone().negate(), to = (len) => P.copy(C).addScaledVector(d, len).addScaledVector(lat, -half);
      d = up1.clone().multiplyScalar(D.y).addScaledVector(front, D.z).normalize();
      const pole = lat.clone().negate().addScaledVector(lat.clone().cross(d), 0.6);
      if (!begun) { b.aimAt('r', to(0.48).clone(), pole, -20); begun = true; }
      r = b.reach('r', (h, [len]) => [at(h.hold, to(len)), along(h.dir, axis), elbowTo(h, pole, 160), (h.a.elbow - straight) * 3], { extra: [[L, 0.3, 0.75]], wrist: lerp(0, 4, up), iters, lim: { hand: [-40, 40] } });
      b.mirror('r', ['arm']);
      L = r.extra[0];
    }
    const hold = C.clone().addScaledVector(d, L).addScaledVector(lat, -half), at0 = C.clone().addScaledVector(d, L), H = swingTo(A - lerp(lag[0], lag[1], up)), fall = up1.clone().multiplyScalar(H.y).addScaledVector(front, H.z), y = fall.clone().negate(), turn = deg(Math.atan2(-lat.z, lat.x));
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(lat, y, lat.clone().cross(y)));
    c = at0.clone().addScaledVector(fall, bell.drop);
    state.error = Math.max(state.error, r.error); state.miss = Math.max(state.miss, l[0].miss, l[1].miss);
    state.knee = [Math.min(state.knee[0], l[0].knee, l[1].knee), Math.max(state.knee[1], l[0].knee, l[1].knee)];
    return { at: { r: hold, l: at0.clone().addScaledVector(lat, half) }, tracks: { bell: [...at0.toArray().map((x) => round(x)), ...q.toArray().map((x) => round(x, 1e5))] }, ball: c, turn, L, legs: l };
  };
  b.hipsAt(V(0, hip[0], feet.z - 0.04)); b.steps({ x: feet.x, z: feet.z, yaw: feet.yaw });
  for (let i = 0; i < 5; i++) pose(0, 120);
  for (let i = 1; i <= 20; i++) pose(path(0) * i / 20, 60);
  Object.assign(state, { error: 0, miss: 0, knee: [180, 0] });
  const body = b.patch('ноги и корпус', /^(pelvis|thigh|shin|spine)/), head = b.patch('вся голова', /^(head|neck)/);
  const res = fast(b, log, { rhythm, levels, gear, pose: (_, t) => pose(path(t), 40) });
  log(`ошибка подбора до ${state.error.toFixed(1)}, колени ${state.knee.map((k) => k.toFixed(0)).join('…')}°${state.miss > 0.5 ? `, НОГА НЕ ДОСТАЁТ ${state.miss.toFixed(0)} мм` : ''}`);
  for (const v of [0, 0.2, 0.4, 0.6, 0.8, 1]) { let f; for (let i = 0; i < 6; i++) f = pose(v, 80); log(`${v}: рукоять ${say(f.at.r.clone().add(f.at.l).multiplyScalar(0.5))}, шар ${say(f.ball)}, поворот груди ${f.turn.toFixed(0)}°, шар до тела ${cm(toBall(b.surface(body), f.ball, bell.ball))}, до головы ${cm(toBall(b.surface(head), f.ball, bell.ball))} см, таз ${say(b.hips())}, колени ${f.legs.map((e) => `${e.knee.toFixed(0)}° (мимо ${e.miss.toFixed(0)})`).join(' и ')}, ${b.text('r')}`); }
  near?.(res);
  return res;
}
