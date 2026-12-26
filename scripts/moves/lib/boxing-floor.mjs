// Борьба на ковре: спрол (защита от прохода в ноги) и «креветка» (уход бёдрами лёжа).
import * as THREE from 'three';
import { V, lerp, rad, tempo } from './kit.mjs';
import { Body, X, Y, Z, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { openHand, planted } from './hands.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { minimize, root } from './solve.mjs';
import { loop, onBall } from './jumps-air.mjs';
import { sole, track } from './boxing.mjs';

const MAT = { width: 0.9, length: 2.1, thick: 0.012 }, F = MAT.thick;
const share = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), ease = (x) => x * x * (3 - 2 * x);
const mixHand = (a, b, k) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n] ?? {}), ...Object.keys(b[n] ?? {})])].map((x) => [x, (a[n]?.[x] ?? 0) * (1 - k) + (b[n]?.[x] ?? 0) * k]))]));

/** Спрол: из стойки ноги улетают назад, таз падает на ковёр, руки упираются; прыжком — обратно в стойку. Цикл начинается внизу. */
export function sprawl(fig, log) {
  const palm = openHand(fig, { spread: 5 }), loose = openHand(fig, { ...LOOSE, curl: [16, 20, 14] }).fingers, b = new Body(fig, { grip: palm.fingers });
  const H = { x: 0.25, y: F + palm.lift, z: 0.36, yaw: 6 }, flat = palm.turn(Y, V(-Math.sin(rad(H.yaw)), 0, Math.cos(rad(H.yaw))));
  const belly = b.patch('belly', /^(pelvis|thigh|spine_0[12])/, (p, n) => n[2] > 0.1 && p[1] > 0.6 && p[1] < 1.05), all = b.patch('all', /./);
  const front = (f, out) => { const h = b.hips(), d = V(0, onBall(b, { x: f.x, z: f.z, yaw: f.yaw, heel: f.heel }).p.y + f.up - h.y, f.z - h.z).normalize(); return [-Math.sin(rad(out)), d.z * Math.cos(rad(out)), -d.y * Math.cos(rad(out))]; };
  const set = (p) => {
    b.pitch = p.pitch; b.spine = { flexion: [0.22, 0.24, 0.22, 0.18, 0.14].map((k) => k * p.spine) }; b.neck = { flexion: p.neck };
    b.hipsAt(V(0, p.hy, p.hz));
    const l = sole(b, 'r', { ...p.foot, floor: F, pole: front(p.foot, p.foot.yaw + 4) });
    b.mirror('r', ['leg']);
    // рука: в воздухе кисть продолжает предплечье, у ковра ложится плашмя
    const to = V(-p.hand[0], p.hand[1], p.hand[2]), pole = V(...p.pole), near = 1 - ease(share(p.hand[1] - H.y, 0.0, 0.55));
    Object.assign(b.arm.r, { protraction: 6, elevation: 0, hand: 0, deviation: 0, fixed: undefined });
    b.fingers.r = b.fingers.l = mixHand(loose, palm.fingers, near);
    const q = to.clone();
    for (let i = 0; i < 6; i++) { b.aimAt('r', q, pole, -35 * (1 - near) - 80 * near); Object.assign(b.arm.r, { hand: -10 * (1 - near), deviation: 0 }); q.add(to).sub(b.joint('hand_r')); }
    let tilt = 0;
    if (near > 0) { const m = new THREE.Quaternion().setFromRotationMatrix(b.hand('r').m).slerp(flat, near), r = planted(b, 'r', { p: to, q: m, pole, lim: { hand: [-105, 10] } }, { iters: 30 }); tilt = r.tilt; }
    b.mirror('r', ['arm']);
    return { ...l, off: b.joint('hand_r').distanceTo(to) * 1000, tilt };
  };
  const low = { pitch: 74, spine: -26, neck: -9, hy: 0.12, hz: -0.1, foot: { x: 0.17, z: -0.95, yaw: 4, heel: 58, up: 0 }, hand: [H.x, H.y, H.z], pole: [-0.75, 0.25, -0.6] };
  const up = { pitch: 44, spine: 10, neck: -12, hy: 0.665, hz: -0.23, foot: { x: 0.185, z: 0.02, yaw: 14, heel: 6, up: 0 }, hand: [0.2, 0.86, 0.4], pole: [-0.5, -1, -0.2] };
  // таз лежит на ковре, ноги почти прямые
  low.hy = root((y) => { set({ ...low, hy: y }); return b.gap(belly, Y, F) * 100 + 0.7; }, 0.12, 0.13);
  { let lo = -1, hi = -0.8; for (let i = 0; i < 20; i++) { low.foot.z = (lo + hi) / 2; if (set(low).knee < 9) lo = low.foot.z; else hi = low.foot.z; } }
  // в стойке центр тяжести над серединой стопы
  for (let i = 0; i < 8; i++) { set(up); up.hz += -0.045 - b.com().z; }
  set(low); log(`внизу: таз ${cm(low.hy)}, стопы z ${low.foot.z.toFixed(3)}, плечи ${xyz(b.joint('upper_arm_r'))}, кисти z ${H.z}, центр тяжести ${xyz(b.com())}, локоть ${b.arm.r.elbow.toFixed(0)}`);
  set(up); log(`стойка: таз ${up.hz.toFixed(3)}, плечи ${xyz(b.joint('upper_arm_r'))}, локоть ${b.arm.r.elbow.toFixed(0)}`);
  const PH = [['touch', 0.4], ['up', 1.35], ['top', 0.5], ['down', 1.05]], T = PH.reduce((s, p) => s + p[1], 0), back = 0.4, S = 1.75, D = 2.25;
  const { hand: hu, ...upBody } = up, { hand: hl, ...lowBody } = low;
  const at = track(low, [
    [0, lowBody], [back, lowBody], [0, { hand: hl }],
    // вверх: руки толкают, стопы прыжком к рукам, потом корпус поднимается
    [back + 0.36, { hy: 0.43, hz: -0.17, pitch: 84, spine: -2, neck: -14, foot: { up: 0.09 } }], [back + 0.18, { foot: { z: low.foot.z, x: low.foot.x, up: 0, heel: 58 } }],
    [back + 0.52, { hy: 0.53, hz: -0.23, pitch: 84, spine: 16, pole: [-0.7, -0.1, -0.7], foot: { up: 0.06, heel: 48 } }], [back + 0.72, { foot: { z: 0.02, x: 0.185, up: 0, heel: 32, yaw: 14 } }],
    [back + 0.72, { hand: hl, hy: 0.52, hz: -0.27, pitch: 80, spine: 20 }], [S - 0.05, { hand: hu }], [S, upBody], [S + 0.25, { hy: up.hy - 0.012 }], [D, upBody], [D + 0.02, { hand: hu }],
    // вниз: таз падает, ладони встречают ковёр, стопы улетают назад
    [D + 0.12, { foot: { z: 0.02, x: 0.185, up: 0, heel: 14, yaw: 14 } }], [D + 0.44, { hand: hl }], [D + 0.36, { hy: 0.5, hz: -0.23, pitch: 78, spine: 12, neck: -12, pole: [-0.7, -0.1, -0.7], foot: { heel: 46 } }],
    [D + 0.46, { foot: { up: 0.1 } }], [D + 0.74, { foot: { z: low.foot.z, x: low.foot.x, up: 0, heel: 58, yaw: 4 }, hy: 0.32, hz: -0.14, pitch: 80, spine: -12 }], [T - 0.08, lowBody], [T - 0.001, { hand: hl }],
  ], T), rows = [];
  const res = loop(b, log, {
    rhythm: tempo(PH.map(([id, dur]) => ({ id, dur }))), levels: { quadriceps: 0.8, abs: 1, gluteal: 0.5, triceps: 0.6, deltoid_anterior: 0.7, chest: 0.5, calves: 0.4 }, gear: () => [{ kind: 'mat', ...MAT, z: -0.32 }],
    pose: (t) => {
      const r = set(at(t)), c = b.com();
      rows.push(`${t.toFixed(2)} колено ${r.knee.toFixed(0)}${r.miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${r.miss.toFixed(0)}` : ''}, локоть ${b.arm.r.elbow.toFixed(0)}${r.off > 1 ? ` МИМО ${r.off.toFixed(0)}` : ''}, доворот ${r.tilt.toFixed(0)}, ц.т. ${cm(c.y)} ${cm(c.z)}, живот ${cm(b.gap(belly, Y, F))}, низ ${cm(b.gap(all, Y, F))}, плечи ${cm(b.joint('upper_arm_r').y)} ${cm(b.joint('upper_arm_r').z)}`);
      return {};
    },
  });
  rows.slice(-res.frames.length).filter((_, i) => i % 3 === 0).forEach((x) => log(x));
  return res;
}

/** Всё тело — в отражение: то, что делала правая сторона, теперь делает левая. */
function flipAll(b) {
  const minus = (o) => ({ ...o, rotation: -(o.rotation ?? 0), side_bend: -(o.side_bend ?? 0) }), { r } = b.arm, leg = b.leg.r;
  b.q = flipQ(b.q); b.shift.x = -b.shift.x; b.spine = minus(b.spine); b.neck = minus(b.neck);
  b.mirror('l'); const arm = b.arm.r, l = b.leg.r;
  b.arm.r = r; b.leg.r = leg; b.mirror('r');
  b.arm.r = arm; b.leg.r = l;
}
/** «Креветка»: лёжа на спине повернуться на бок, оттолкнуться стопой и отвести таз назад; вернуться на спину и повторить в другую сторону. Цикл начинается с отведённого таза. */
export function shrimp(fig, log) {
  const loose = openHand(fig, { ...LOOSE, curl: [16, 20, 14] }).fingers, b = new Body(fig, { grip: loose }), mat = { width: 1.24, length: 1.8, thick: 0.012 };
  b.turn = () => b.q; b.q = spin(X, -90);
  const low = b.patch('low', /^(pelvis|thigh_ease)/, (p) => p[1] > 0.74), top = b.patch('top', /^(spine_0[345]|scapula|clavicle|upper_arm)/, (p) => p[1] > 1.12), head = b.patch('head', /^(head|neck)/, (p) => p[1] > 1.45), all = b.patch('all', /./);
  const middle = () => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
  /** k — 0: на спине, 1: на боку с отведённым тазом; roll идёт раньше таза, hip — позже. */
  const set = ({ roll, out, legs, arms }) => {
    b.spine = { flexion: [lerp(3, 9, out), lerp(3, 9, out), lerp(2, 7, out), 3, 2], side_bend: 0, rotation: 0 };
    b.neck = { flexion: lerp(3, 5, roll), side_bend: lerp(0, 1, roll), rotation: 0 };
    const near = V(lerp(0, -0.05, out), 0, -0.5), aim = (tilt) => { b.q = spin(Y, lerp(0, 30, out)).multiply(spin(Z, 62 * roll)).multiply(spin(X, -90 + tilt)); };
    // бок (или спина) лежит на ковре и плечом, и тазом
    const limbs = () => {
      const push = { x: 0.13, z: 0.6, yaw: 6, heel: 14 * out, floor: F };
      const l = sole(b, 'l', { ...push, pole: [lerp(-0.12, 0.5, roll), 1, lerp(0.2, 0.1, roll)] });
      // правая нога: из упора стопой ложится на бок и подтягивается к животу
      const o = b.fig._toe.clone().applyQuaternion(spin(Y, b.fig._sole.yaw - 6)), f = onBall(b, { x: 0.13 + o.x, z: 0.6 - o.z, yaw: 6 }), a = V(f.p.x, f.p.y + F, f.p.z), side = legs, H = b.joint('thigh_r');
      const thigh = V(-0.86, 0, 0.5).normalize(), shin = V(0.78, 0, 0.62).normalize(), knee = H.clone().addScaledVector(thigh, 0.42).setY(F + 0.074), lie = knee.clone().addScaledVector(shin, 0.3995).setY(F + 0.05);
      // стопа лежит на наружном крае, носок вытянут вслед за голенью
      const toe = shin.clone().multiplyScalar(0.62).add(V(-0.62, 0, 0.5).multiplyScalar(0.7)).normalize(), up = V(0.8, 0, 0.6).addScaledVector(toe, -V(0.8, 0, 0.6).dot(toe)).normalize(), t = fig.joint(fig.pose({}).world, 'toes_r').sub(fig.joint(fig.pose({}).world, 'foot_r')).setY(0).normalize();
      const basis = (z, y) => new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z), q1 = new THREE.Quaternion().setFromRotationMatrix(basis(toe, up).multiply(basis(t, Y).invert()));
      const p = a.clone().lerp(lie, side), q = f.q.clone().slerp(q1, side);
      p.y += 0.07 * 16 * (side * (1 - side)) ** 2;
      const pole = V(lerp(-0.12, -1, side), lerp(1, 0.12, side), lerp(0.2, -0.35, side)), r = b.legTo('r', { p, q, pole });
      return { l, r };
    };
    const place = (x) => { aim(x[0]); const m = middle(); b.shift.x += near.x - m.x; b.shift.z += near.z - m.z; b.shift.y = x[1] / 100; };
    let x = [b.tilt ?? 0, b.shift.y * 100], l;
    for (let i = 0; i < 3; i++) {
      l = limbs();
      x = minimize(x, (v) => { place(v); const w = b.world(); return [(b.gap(low, Y, F, w) + 0.006) * 1000, (b.gap(top, Y, F, w) + 0.006) * 1000]; }, [[-25, 25], [-300, 300]], { h: 0.02, iters: 20 }).x;
      place(x);
    }
    b.tilt = x[0];
    l = limbs();
    const arm = (s, p, q, k) => b.setArm(s, Object.fromEntries(Object.keys(p).map((n) => [n, lerp(p[n], q[n], k)])));
    const rest = { flexion: 14, abduction: 20, rotation: -22, elbow: 118, supination: -70, hand: -4, protraction: 4, elevation: 0 };
    arm('r', rest, { ...rest, flexion: 50, abduction: 8, rotation: -14, elbow: 42, supination: -120, hand: -18, protraction: 12 }, arms);
    arm('l', rest, { ...rest, flexion: 30, abduction: 2, rotation: -26, elbow: 38, supination: -120, hand: -18, protraction: 12 }, arms);
    return l;
  };
  const ease = (x) => x * x * x * (x * (6 * x - 15) + 10), PH = [['top', 0.35], ['down', 1.15], ['touch', 0.35], ['up', 1.25]], half = PH.reduce((s, p) => s + p[1], 0) + 0.0;
  /** Доля пути на момент t своей половины: 0 — конец усилия; lag — позже на столько секунд от начала отрезка. */
  const path = (t, a, c, d, e) => (t < 0.35 ? 1 : t < 1.5 ? 1 - ease(share(t, 0.35 + a, 0.35 + c)) : t < 1.85 ? 0 : ease(share(t, 1.85 + d, 1.85 + e)));
  const rows = [], res = loop(b, log, {
    rhythm: tempo([...PH, ...PH].map(([id, dur]) => ({ id, dur }))), levels: { obliques: 1, abs: 0.7, gluteal: 0.8, gluteus_medius: 0.6, hamstring: 0.4, lower_back: 0.4 }, gear: () => [{ kind: 'mat', ...mat, z: -0.06 }],
    pose: (t) => {
      const first = t < half - 1e-6 ? t < 0.35 + 1.15 + 0.17 : t > 2 * half - 1.25 - 0.18, x = t % half;
      // правый бок: конец первого усилия, возврат; потом левый бок целиком; усилие в конце цикла — снова правый
      if (b.flipped) { flipAll(b); b.flipped = false; }
      const l = set({ roll: path(x, 0.12, 1.12, 0, 1), out: path(x, 0, 1, 0.12, 1.25), legs: path(x, 0.15, 1.05, 0.05, 0.95), arms: path(x, 0, 1, 0.15, 1.25) });
      rows.push(`${t.toFixed(2)} колени ${l.r.knee.toFixed(0)} ${l.l.knee.toFixed(0)}${l.r.miss + l.l.miss > 1 ? ' НОГА НЕ ДОСТАЁТ' : ''}, таз ${xyz(b.hips())}, наклон ${b.tilt.toFixed(1)}, таз-плечи-голова-всё от ковра ${[low, top, head, all].map((p) => cm(b.gap(p, Y, F))).join(' ')}`);
      if (!first) { flipAll(b); b.flipped = true; }
      return {};
    },
  });
  rows.slice(-res.frames.length).filter((_, i) => i % 5 === 0).forEach((x) => log(x));
  return res;
}
void [flip];
