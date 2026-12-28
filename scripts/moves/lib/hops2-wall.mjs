// Броски медбола в стену: присед с мячом у груди, толчок ногами и руками, мяч летит в метку и обратно по настоящим дугам, ловля сразу уходит в следующий присед.
import * as THREE from 'three';
import { V, lerp, round, tempo } from './kit.mjs';
import { Body, cm } from './body.mjs';
import { curve, loop } from './jumps-air.mjs';
import { carry, facingHand, offWall, onSphere } from './balls.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { ease, hullOf, mover, tracks, trunk, under } from './plyo-body.mjs';
import { clamped } from './walks-drill.mjs';

/** Время считается от броска: в 0 мяч уходит из рук; показ начинается двумя кадрами позже — руки уже вытянуты, мяч летит к метке. mark — высота метки, wall — где стена. */
export function wallBall(fig, log, levels, { T = 2.6, R = 0.17, kg = 6, wall = 0.8, mark = 2.7 } = {}) {
  const LOW = 1.74, GO = 1.88, SOFT = 0.37, PUSH = T - 0.47, FROM = V(0, 2.06, 0.33), INTO = V(0, 1.87, 0.35), KEEP = 0.72, START = 2 / 30;
  const hand = onSphere(fig, R, {}, log), b = new Body(fig, { grip: hand.grip, offset: hand.offset });
  // полёт: время подбирается так, чтобы середина мяча пришла точно в метку
  let CATCH = 0.74, out, back;
  for (let i = 0, lo = 0.4, hi = 1.2; i < 40; i++) { CATCH = (lo + hi) / 2; [out, back] = offWall(0, FROM, CATCH, INTO, wall - R, KEEP); if (out.at(out.to).y < mark) lo = CATCH; else hi = CATCH; }
  log(`полёт ${CATCH.toFixed(3)} с, в стену на ${out.to.toFixed(3)} с; бросок ${out.v0.length().toFixed(2)} м/с, ловля ${back.v1.length().toFixed(2)} м/с`);

  const body = tracks({
    pitch: [[0, 2], [0.12, 0, 0], [CATCH, 5], [LOW, 27, 0], [GO, 27, 0], [T - 0.3, 15]],
    spine: [[0, -5], [0.12, -7, 0], [CATCH, -3], [LOW, 2, 0], [GO, 2, 0], [T - 0.3, -1]],
    neck: [[0, -28], [0.24, -36, 0], [0.46, -36, 0], [CATCH, -28], [1.2, -20, 0], [LOW, -27, 0], [GO, -27, 0], [T - 0.3, -24]],
  }, T);
  const lift = curve([[-0.17, 0, 0], [0.08, 30, 0], [0.42, 0, 0]]), heel = (t) => lift(t > T / 2 ? t - T : t), plant = { x: 0.2, z: 0, yaw: 16, on: 0, off: T, heel };
  const z = curve([[0, 0.112], [0.12, 0.128, 0], [0.44, 0.06, 0], [LOW, 0.036, 0], [GO, 0.036, 0], [T - 0.22, 0.055]], T);
  let com = () => V(0, 0.9, 0.05);
  const M = mover(b, { period: T, plants: { r: [plant], l: [plant] }, com: (t) => com(t), posture: (t) => trunk(b, body(t)) });
  b.setArm('r', { flexion: 60, abduction: 15, rotation: 0, elbow: 110, supination: -120 }); b.mirror('r', ['arm']);
  b.hipsAt(V(0, 0.8, 0));

  // мяч у груди: место в осях груди
  const skin = b.patch('front', /^(spine_|clavicle|neck|head|pelvis|thigh)/);
  const chest = () => new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('spine_05')]), tilt = () => { const f = V(0, 0, 1).applyQuaternion(chest()); return Math.atan2(-f.y, f.z); };
  trunk(b, body(LOW));
  const up = b.joint('upper_arm_r').sub(b.joint('spine_05')).applyQuaternion(chest().invert()).y, far = [[0, 0.3], [0.5, 0.3]];
  const rack = () => { const a = tilt(), [[a0, d0], [a1, d1]] = far; return b.joint('spine_05').add(V(0, up, 0).applyQuaternion(chest())).add(V(0, -0.045, d0 + ((d1 - d0) * (a - a0)) / (a1 - a0))); };
  const near = (c) => { const P = b.surface(skin); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - R; };
  // отход мяча от груди: наверху скорости — как у полёта
  let push = () => V(0, 0, 0), soft = push;
  const held = (t) => {
    if (t >= CATCH + SOFT && t <= PUSH) return rack();
    if (t > PUSH) return rack().add(push(t));
    if (t >= CATCH) return rack().add(soft(t));
    return wait(t);
  };
  // пока мяч летит, кисти провожают его, ждут и начинают опускаться вместе с ним
  const wait = (t) => WAIT.at(t), WAIT = carry(0, FROM, out.v0.clone().multiplyScalar(0.3), CATCH, INTO, back.v1.clone().multiplyScalar(0.3), [[0.13, FROM.clone().add(V(0, 0.014, 0.03))], [CATCH - 0.22, INTO.clone().add(V(0, 0.09, 0.01))]]);
  const open = curve([[0, 0, 0], [0.16, 0.022, 0], [CATCH - 0.2, 0.022, 0], [CATCH, 0, 0]]);
  // рука считается без подбора: ладонь лежит на мяче сбоку и чуть снизу, пальцы продолжают предплечье, а локоть смотрит туда, куда ему сказано: у груди — вниз и чуть наружу,
  // над головой — вперёд и наружу. Поэтому локти всё время под кистями, на ширине плеч, и не сходятся
  const palm = [V(0.93, 0.27, 0.2), V(0.84, 0.36, 0.4)], own = b.holds.r, joint = own.at.clone(), basis = (x, y) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  const face = (n, fingers) => { const [x, y] = facingHand('r', n, fingers); return basis(x, y).multiply(own.frame.clone().invert()); };
  const take = (c) => {
    let ahead = V(0, 1, 0.3), r;
    for (let i = 0; i < 12; i++) {
      const S = b.joint('upper_arm_r'), up = Math.atan2(c.y - 0.12 - S.y, c.z - 0.06 - S.z), k = ease((up + 0.75) / 2.1), q = face(palm[0].clone().lerp(palm[1], k), ahead), p = c.clone().sub(joint.clone().applyQuaternion(q));
      b.arm.r = { ...b.arm.r, protraction: lerp(4, 7, k), elevation: lerp(0, 14, k) };
      r = armTo(b, 'r', { p, q, pole: V(-lerp(0.12, 0.34, k), -Math.cos(up), Math.sin(up)) }, { straight: 9 });
      ahead = p.clone().sub(b.joint('forearm_r')).normalize();
    }
    return r;
  };
  let miss = 0;
  const arms = (t) => {
    const c = held(t);
    miss = Math.max(miss, take(c.clone().add(V(-(t < CATCH ? open(t) : 0), 0, 0))).miss);
    b.mirror('r', ['arm']);
    return c;
  };
  const place = (t) => { t = ((t % T) + T) % T; M.solve(t); return arms(t); };

  // колени по времени; у самого броска узлы стоят часто: пятки поднимаются, и высота тела меняется быстро
  const bend = curve([[0, 10], [0.12, 6, 0], [0.3, 8], [0.46, 10], [CATCH, 20], [1.24, 74], [LOW, 110, 0], [GO, 110, 0], [T - 0.5, 92], [T - 0.24, 46], [T - 0.1, 21]], T), FLAT = [0.12, LOW, GO];
  const KNEE = [0, 0.06, 0.12, 0.2, 0.28, 0.36, 0.46, CATCH, 1.24, LOW, GO, T - 0.5, T - 0.24, T - 0.17, T - 0.1, T - 0.05].map((t) => [t, bend(t)]);
  let y = curve([[0, 1.03, 0.5], [0.12, 1.06, 0], [0.44, 0.97], [CATCH, 0.95], [1.24, 0.75], [LOW, 0.62, 0], [GO, 0.62, 0]], T);
  com = (t) => V(0, y(t), z(t));
  for (let round_ = 0; round_ < 4; round_++) {
    // скорость груди в моменты броска и ловли — по соседним положениям
    const at = (t) => { place(t); place(t); return rack(); }, E = 0.02;
    [CATCH + SOFT, LOW].forEach((t, i) => { for (let n = 0; n < 4; n++) { place(t); far[i][0] = tilt(); far[i][1] += 0.003 - near(rack()); } });
    const r0 = at(T - 1e-6), r1 = at(T - E), v0 = r0.clone().sub(r1).divideScalar(E), c0 = at(CATCH), c1 = at(CATCH + E), vc = c1.clone().sub(c0).divideScalar(E);
    const A = carry(PUSH, V(0, 0, 0), V(0, 0, 0), T, FROM.clone().sub(r0), out.v0.clone().sub(v0), [[T - 0.2, V(0, 0.2, 0.05)]]), b0 = INTO.clone().sub(c0), bv = back.v1.clone().sub(vc), By = clamped([[CATCH, b0.y], [CATCH + SOFT, 0]], bv.y, 0), Bz = curve([[CATCH, b0.z, bv.z], [CATCH + 0.18, 0.045, 0], [CATCH + SOFT, 0, 0]]);
    push = A.at; soft = (t) => V(0, By(t), Bz(t));
    const h = KNEE.map(([t, a]) => { place(t); place(t); return M.level(t, a, com(t)); });
    y = curve(KNEE.map(([t], i) => [t, h[i], ...(FLAT.includes(t) ? [0] : [])]), T);
    if (round_ === 3) log(`мяч у груди: наклон ${far.map(([a, d]) => `${(a * 57.3).toFixed(0)}° — ${cm(d)}`).join(", ")} см, плечи выше на ${cm(up)}; грудь в броске ${v0.y.toFixed(2)} м/с, в ловле ${vc.y.toFixed(2)}; центр тяжести ${h.map(cm).join(' ')}`);
  }
  const spun = curve([[0, 0, -90], [out.to, -24], [CATCH, 0, 0], [T, 0, 0]]), rows = [];
  const res = loop(b, log, {
    rhythm: tempo([{ id: 'top', dur: CATCH - START }, { id: 'down', dur: LOW - CATCH }, { id: 'touch', dur: GO - LOW }, { id: 'up', dur: T - GO + START }]), levels,
    gear: () => [{ kind: 'slamball', r: R, kg }, { kind: 'aimwall', z: wall, width: 1.3, height: 2.96, mark: [mark, 0.17] }],
    pose: (time) => {
      const t = (((time + START) % T) + T) % T;
      place(t); place(t);
      const c = arms(t), ball = t < out.to ? out.at(t) : t < CATCH ? back.at(t) : c, a = (t < CATCH ? spun(t) : 0) * Math.PI / 180, h = b.hand('r');
      rows.push(`${M.text(t)} | мяч ${cm(ball.y)} ${cm(ball.z)}, до тела ${cm(near(ball))}; кисть мимо ${(h.hold.distanceTo(c) * 1000).toFixed(0)} мм, локоть ${b.arm.r.elbow.toFixed(0)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, локоть от середины ${cm(-h.elbow.x)}, кисть ${cm(-h.wrist.x)}, предплечье ${b.arm.r.supination.toFixed(0)}, ладонь ${h.palm.toArray().map((v) => v.toFixed(2)).join(' ')}, пол ${under(b).toFixed(0)}`);
      return { tracks: { ball: [...ball.toArray().map((v) => round(v)), round(Math.sin(a / 2), 1e5), 0, 0, round(Math.cos(a / 2), 1e5)] } };
    },
  });
  log(`руке не хватает длины: ${miss.toFixed(1)} мм`);
  rows.slice(-res.frames.length).forEach((r, i) => { if (i % 3 === 0 || /НЕ ДОСТ/.test(r)) log(r); });
  res.extra.hull = hullOf(b, res.frames);
  return res;
}
