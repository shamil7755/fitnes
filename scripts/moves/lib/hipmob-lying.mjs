// Подвижность таза, лёжа на спине. «Крендель»: таз поворачивается, стопа стоит снаружи от колена прямой ноги и перекатывается на внутреннее ребро, лопатки остаются на коврике.
// Мир: y вверх, голова к −z, стопы к +z; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { Body, Y, Z, along, at, elbowTo, flip, flipQ } from './body.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { LOOSE, fingers, part } from './hamstretch.mjs';
import { root } from './solve.mjs';
import { Shell, drape, keep, legShell } from './stretch2-skin.mjs';
import { arc, footTurn, legSpan } from './yoga-floor.mjs';
import { TOP, bisect, floors, inside, lowOf, say, table } from './yoga4.mjs';

/**
 * Правая стопа на коврике у точки (x, z): roll 0 — стоит целиком, дальше переваливается на внутреннее ребро; yaw — носок к левой стороне.
 * Точка ребра под большим пальцем с места не сходит. Возвращает place(yaw, roll) → { p, q } голеностопа.
 */
export function edgeFoot(b, { x, z, top = TOP }) {
  const { fig } = b, w = fig.pose({}).world, A = fig.joint(w, 'foot_r'), q0 = footTurn(fig, Z, Y), part = b.patch('foot r', /^(foot|toes)_r$/), v = V(0, 0, 0), P = [];
  for (const i of part.ids) P.push(v.fromArray(fig.rest.P, i * 3).sub(A).applyQuaternion(q0).clone());
  const low = Math.min(...P.map((p) => p.y)), E = P.filter((p) => p.y < low + 0.007 && p.z > 0.07 && p.z < 0.14).sort((a, c) => c.x - a.x)[0], back = q0.clone().invert();
  return (yaw, roll) => {
    const toe = V(Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), in0 = V(toe.z, 0, -toe.x), up = Y.clone().multiplyScalar(Math.cos(rad(roll))).addScaledVector(in0, Math.sin(rad(roll))), q = footTurn(fig, toe, up);
    const p = V(x, 0, z).sub(E.clone().applyQuaternion(back).applyQuaternion(q));
    p.y = top - 0.002 - lowOf(b, 'r', q);
    return { p, q, toe, up };
  };
}

/** Насколько стопа повёрнута в голеностопе: [сгибание (минус — носок от себя), наклон подошвы вбок], °. */
export function ankleOf(b, s, { toe, up }) {
  const shin = b.joint('shin_' + s).sub(b.joint('foot_' + s)).normalize(), side = shin.clone().addScaledVector(toe, -shin.dot(toe)).normalize();
  return [deg(Math.asin(shin.dot(toe))), deg(Math.atan2(side.clone().cross(up).dot(toe), side.dot(up)))];
}

/**
 * «Крендель»: левая нога лежит прямо, правая стопа стоит снаружи от её колена. u = 0 — колено вверху, u = 1 — уведено влево, к полу.
 * turn — поворот таза, chest — грудной клетки, look — головы; foot — { x, z, yaw, roll } стопы; poles — куда смотрит колено от линии «таз — голеностоп»; у каждой пары [начало, конец].
 */
export function pretzel(fig, { turn, chest, look, foot, poles, straight, hand, belly, elbow }, log) {
  const b = new Body(fig), mix = (a, u) => lerp(a[0], a[1], u);
  const blades = b.patch('blades', /^(spine|scapula|clavicle)/, (p, n) => n[2] < -0.3 && p[1] > 1.12 && p[1] < 1.34), seat = b.patch('any seat', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.72 && p[1] < 1), skull = b.patch('all head', /^head/);
  const FLAT = [0, 2, 3, 1, -3], SHARE = [0.15, 0.19, 0.22, 0.23, 0.21], place = edgeFoot(b, foot);
  Object.assign(b.arm.r, { protraction: -4, elevation: 0 });
  let info;
  const shape = (u) => { const a = mix(turn, u), c = mix(chest, u); b.pelvis = { rotation: a }; b.spine = { flexion: FLAT.map((v) => v * (1 - u)), rotation: SHARE.map((k) => -k * (a - c)) }; };
  const legs = (u) => {
    // левая лежит прямо, чуть разворачивается вместе с тазом
    const roll = mix(straight.roll, u), out = V(Math.sin(rad(roll)), Math.cos(rad(roll)), 0), toe = out.clone().multiplyScalar(Math.cos(rad(28))).addScaledVector(Z, Math.sin(rad(28))), q = flipQ(footTurn(fig, flip(toe), V(0, 0, -1)));
    const y = TOP - 0.003 - lowOf(b, 'l', q), h = b.joint('thigh_l'), p = V(mix(straight.x, u), y, 0); p.z = h.z + Math.sqrt(legSpan(fig, straight.bend) ** 2 - (h.y - y) ** 2 - (h.x - p.x) ** 2);
    const l = b.legTo('l', { p, q, pole: out }), F = place(mix(foot.yaw, u), mix(foot.roll, Math.max(0, u) ** foot.late)), r = b.legTo('r', { p: F.p, q: F.q, pole: arc(poles[0], poles[1], u) });
    info = { l, r, F };
  };
  const solve = (u) => {
    shape(u); legs(u);
    b.neck = { flexion: 0, rotation: [-0.29, -0.34, -0.37].map((k) => -k * mix(look, u)) };
    b.pitch = root((p) => { b.pitch = p; const w = b.world(); return (b.gap(blades, Y, 0, w) + 0.004 - b.gap(seat, Y, 0, w) - 0.006) * 100; }, b.pitch || -92, (b.pitch || -92) + 1, 1e-4, 20);
    b.shift.y += TOP - 0.004 - b.gap(blades, Y, 0);
    const c = b.joint('spine_05'); b.shift.x -= c.x; b.shift.z -= c.z + 0.45;
    const n = bisect((k) => { b.neck.flexion = k; return b.gap(skull, Y, TOP) + 0.003; }, -14, 16, 14);
    b.neck.flexion = n;
    return [b.pitch, b.shift.x, b.shift.y, b.shift.z, n];
  };
  b.pitch = -92;
  for (let i = 0; i < 3; i++) solve(0); // таз ставит ноги, ноги чуть двигают таз
  const lying = table(8, (u) => { solve(u); return solve(u); });
  const body = (u) => { shape(u); const [p, x, y, z, n] = lying(u); b.pitch = p; b.shift.set(x, y, z); b.neck = { flexion: n, rotation: [-0.29, -0.34, -0.37].map((k) => -k * mix(look, u)) }; legs(u); };

  // правая рука лежит в стороне на высоте плеча, ладонью вверх; локоть касается коврика
  body(1);
  b.fingers.r = LOOSE;
  const S = b.joint('upper_arm_r'), low = b.patch('кисть низ', /^(hand|index|middle|ring|little|thumb).*_r/), W = V(S.x - 0.482, TOP + 0.03, S.z + 0.03), SOFT = V(0, 0, 1);
  b.setArm('r', { flexion: 0, abduction: 85, rotation: 60, elbow: 8, supination: -30 });
  for (let i = 0; i < 6; i++) { b.reach('r', (h) => [at(h.wrist, W), along(h.palm, V(0, 1, 0.1).normalize(), 20), elbowTo(h, SOFT, 60)], { iters: 80, lim: { elbow: [4, 40], supination: [-110, 8] } }); W.y -= b.gap(low, Y, TOP) + 0.003; }
  const Q = new THREE.Quaternion(); b.world()[b.id('hand_r')].decompose(V(0, 0, 0), Q, V(0, 0, 0));
  const arm = b.patch('рука низ', /^(forearm|radius|upper_arm)(_ease\d)?_r$/, (p) => p[1] < 1.33), lay = (a) => armTo(b, 'r', { p: W, q: Q, pole: V(0, -Math.sin(rad(a)), Math.cos(rad(a))) }, { straight: 3 });
  const drop = table(6, (u) => { body(u); return [bisect((a) => { lay(a); return b.gap(arm, Y, TOP) + 0.003; }, -60, 80, 14)]; });
  const right = (u) => lay(drop(u)[0]);

  // левая ладонь: сначала лежит на животе, потом ложится на правое бедро у колена и ведёт его
  Object.assign(b.arm.l, { protraction: hand.girdle[1], elevation: 0 });
  const w = b.world(), hip = b.joint('thigh_r', w), th = b.joint('shin_r', w).sub(hip), L = th.length(); th.normalize();
  const face = Y.clone().addScaledVector(th, -th.y).normalize(), cross = th.clone().cross(face).normalize(); if (cross.z > 0) cross.negate(); // к голове
  const shell = legShell(b, 'r', { face, world: w, to: 1.12 }), out = face.clone().multiplyScalar(Math.cos(rad(hand.side))).addScaledVector(cross, Math.sin(rad(hand.side))), dir = th.clone().multiplyScalar(Math.cos(rad(hand.turn))).addScaledVector(cross, -Math.sin(rad(hand.turn)));
  const G = drape(b, 'l', shell, { at: { s: hand.k * L, out }, dir, name: 'левая у колена' }, log), grab = keep(b, 'thigh_r', G, w), off = out.clone().transformDirection(w[b.id('thigh_r')].clone().invert());
  body(0);
  const w0 = b.world(), a = b.joint('pelvis', w0), c = b.joint('spine_05', w0), trunk = new Shell({ a, d: c.clone().sub(a), e: Y, from: 0, to: 0.42 }).add(b.fig, b.patch('живот', /^(pelvis|spine)/), w0).done();
  const R = drape(b, 'l', trunk, { at: { s: belly.s, out: V(belly.x, 1, 0) }, dir: V(-1, 0, belly.slope), name: 'левая на животе', press: [1, 0.5] }, log), rest = keep(b, 'spine_02', R, w0);
  const left = (u) => {
    const k = part(u, ...hand.when), A = rest(), B = grab(), up = 4 * k * (1 - k), n = off.clone().transformDirection(b.world()[b.id('thigh_r')]), p = A.p.clone().lerp(B.p, k).addScaledVector(Y.clone().lerp(n, k).normalize(), hand.lift * up); // подходит к бедру со стороны кожи
    Object.assign(b.arm.l, { protraction: lerp(hand.girdle[0], hand.girdle[1], k), elevation: 0 });
    b.fingers.l = fingers(R.fingers, G.fingers, k);
    return { ...armTo(b, 'l', { p, q: A.q.clone().slerp(B.q, k), pole: arc(elbow[0], elbow[1], k) }, { straight: 4 }), k };
  };
  const show = (list = [1, 0.85, 0.7, 0.5, 0.35, 0.2, 0]) => {
    for (const u of list) {
      body(u); const r = right(u), l = left(u);
      log(`u ${u}: наклон ${b.pitch.toFixed(1)}, таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))} / ${say(b.joint('upper_arm_l'))}, правое колено ${say(b.joint('shin_r'))} согнуто ${info.r.knee.toFixed(0)}°, голеностоп ${say(info.F.p)} (${ankleOf(b, 'r', info.F).map((v) => v.toFixed(0)).join('/')}°), левое колено ${say(b.joint('shin_l'))}, не достаёт ${Math.max(info.r.miss ?? 0, info.l.miss ?? 0).toFixed(1)}`);
      log(`   правая рука: локоть ${r.bend.toFixed(0)}, мимо ${r.miss.toFixed(1)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}, супинация ${r.supination.toFixed(0)}; левая: k ${l.k.toFixed(2)}, локоть ${l.bend.toFixed(0)}, мимо ${l.miss.toFixed(1)}, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join('/')}, супинация ${l.supination.toFixed(0)}`);
      log('   коврик: ' + floors(b)); log('   кожа: ' + inside(b, ['кисть l/бедро r', 'кисть l/голень r', 'кисть l/корпус', 'предплечье l/бедро r', 'предплечье l/корпус', 'бедро r/бедро l', 'бедро r/голень l', 'голень r/бедро l', 'голень r/голень l', 'стопа r/голень l', 'стопа r/бедро l', 'бедро r/корпус']));
    }
  };
  return { b, body, right, left, show };
}
