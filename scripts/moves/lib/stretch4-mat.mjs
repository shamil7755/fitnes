// Растяжка лёжа на коврике: скручивание (таз повёрнут, лопатки лежат) и нога вверх с ремнём.
import * as THREE from 'three';
import { V, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo, flip, flipQ, spin, xyz } from './body.mjs';
import { armTo } from './flow-limbs.mjs';
import { air as airLeg } from './supine.mjs';
import { ring } from './bands-ring.mjs';
import { lay } from '../../../src/body/gear/bands.ts';
import { gripFor } from './grip.mjs';
import { wristOf } from './neck-hands.mjs';
import { drape, keep, legShell } from './stretch2-skin.mjs';
import { openHand } from './hands.mjs';
import { bisect, floorText, layLeg, lieDown, matUnder, skinText, table } from '../stretch2.mjs';

const F = 0.012; // верх коврика
const mix = (a, u) => (Array.isArray(a[0]) ? a[0].map((v, i) => lerp(v, a[1][i], u)) : lerp(a[0], a[1], u));

/** Длина ремня между кулаками в этом кадре. */
const lengthOf = (g, tr) => lay({ over: [{ fist: 'r' }, { track: 'towel', skin: g.skin }, { fist: 'l' }], width: g.width, thick: g.thick, rest: 9 }, { at: { towel: tr.towel }, grip: { p: V(...tr.r.slice(0, 3)), q: new THREE.Quaternion(...tr.r.slice(3)) }, gripL: { p: V(...tr.l.slice(0, 3)), q: new THREE.Quaternion(...tr.l.slice(3)) } }).length;

/**
 * Лёжа: левая нога на коврике, правая поднята, ремень огибает подушечку стопы, концы — в кулаках.
 * leg — угол поднятой ноги от пола [начало, растяжение], knee — её сгиб, hands — где кулаки в растяжении (от середины вбок, вверх, вдоль).
 * Ремень не тянется: чем ближе нога к отвесу, тем сильнее сгибаются локти.
 */
export function strapped(fig, { leg, knee, point, hands, width = 0.038, thick = 0.0028, tail = 0.15 }, log) {
  const b = new Body(fig), { grip, offset } = gripFor(fig, 0.009, 0, log);
  b.grasp({ grip, offset });
  const shape = (u) => { b.spine = { flexion: mix([[1, 1, 0, -2, -2], [2, 2, 0, -2, -2]], u) }; for (const s of SIDES) Object.assign(b.arm[s], { protraction: mix([14, 4], u), elevation: mix([2, -2], u) }); };
  let heel;
  const legs = (u) => {
    const l = layLeg(b, 'l', { x: 0.12, z: heel, bend: 6 }), a = mix(leg, u), k = mix(knee, u);
    heel ??= l.z;
    return [l, airLeg(b, 'r', { thigh: a + k / 2, shin: a - k / 2, x: 0.06, point: mix(point, u), out: 0.06, yaw: 4 })];
  };
  const lying = table(6, (u) => { shape(u); legs(u); return lieDown(b, -0.36); });
  heel = undefined; // тело уже на месте: пятка встаёт так, чтобы нога была прямой
  const body = (u) => { shape(u); const [pitch, neck, y, z] = lying(u); b.pitch = pitch; b.neck = { flexion: neck }; b.shift.set(0, y, z); return legs(u); };
  body(1);
  const wrap = ring(b, 'r', 'foot', { above: 0.034, reach: 0.034 }), pole = V(-0.8, -0.7, 0);
  wrap.skin.r = wrap.skin.r.map((row) => row.map((v) => round(v + 2.5, 10))); // запас: ремень лежит на подошве, а не в ней
  const ball = () => V(...wrap.pose(b.world()).slice(0, 3)), side = (p, s) => (s === 'r' ? p : flip(p));
  // место кулака: на прямой от края стопы; длина ремня всегда одна
  const f1 = ball(), h1 = V(-hands[0], hands[1], hands[2]), L = f1.distanceTo(h1.clone().setX(f1.x)), d1 = h1.clone().sub(f1).setX(0).normalize();
  const place = (u, iters = 60) => {
    body(u);
    const f = ball(), S = b.joint('upper_arm_r'), d0 = S.clone().add(V(0, 0.05, 0.1)).sub(f).setX(0).normalize(), d = d0.lerp(d1, u).normalize(), c = f.clone().addScaledVector(d, L), out = {};
    for (const s of SIDES) {
      const p = c.clone().setX(f.x + (s === 'r' ? -1 : 1) * hands[0]), dir = V(s === 'r' ? -0.15 : 0.15, -0.8, 0.6).normalize(), P = side(pole.clone(), s);
      const r = b.reach(s, (h) => [at(h.hold, p, 2000), along(h.dir, dir, 8), elbowTo(h, P, 40)], { iters, wrist: 0, stiff: 3, lim: { hand: [-32, 32], deviation: [-15, 20], supination: [-140, -20] } });
      out[s] = p; out[s + 'e'] = r.error;
    }
    return out;
  };
  body(1);
  for (const s of SIDES) b.setArm(s, { flexion: 50, abduction: 15, elbow: 90, supination: -80 });
  place(1, 200);
  const pose = (u) => { const { r, l } = place(u); return { at: { r, l }, tracks: { towel: wrap.pose(b.world()) } }; };
  const show = () => { for (const u of [1, 0.5, 0]) { const o = place(u, 100), w = b.world(); log(`u ${u}: таз ${xyz(b.hips())}, стопа ${xyz(ball())}, кулак ${xyz(o.r)} / ${xyz(o.l)}, ошибки ${o.re.toFixed(1)} ${o.le.toFixed(1)}, ${b.text('r')}, ремень ${cm(lengthOf({ skin: wrap.skin, width, thick }, { towel: wrap.pose(w), r: b.grip('r', w), l: [...b.grip('l', w)] }))}; коврик ${floorText(b)}; ${skinText(b, ['кисть r/корпус', 'предплечье r/корпус', 'предплечье l/корпус', 'кисть r/бедро r', 'кисть l/бедро r', 'кисть r/голень r'])}`); } };
  /** Снаряды: rest — самая большая длина за повтор. */
  const gear = (_, tracks) => {
    let most = 0, least = 9;
    tracks.towel.forEach((towel, i) => { const n = lengthOf({ skin: wrap.skin, width, thick }, { towel, r: tracks.grip[i], l: tracks.gripL[i] }); most = Math.max(most, n); least = Math.min(least, n); });
    log(`ремень между кулаками: ${cm(least)}–${cm(most)} см`);
    body(1);
    return [matUnder(b), { kind: 'footstrap', skin: wrap.skin, width, thick, rest: round(most), tail }];
  };
  return { b, pose, show, gear };
}

/**
 * Скручивание лёжа: таз повёрнут вправо на twist °, грудная клетка — только на chest, левая нога согнута и идёт через тело, правая ладонь лежит на её колене,
 * левая рука вытянута в сторону, голова повёрнута влево. У каждой величины [начало, растяжение].
 */
export function crossed(fig, { twist, chest, thigh, adduct, spinout, knee, head, right }, log) {
  const b = new Body(fig), palm = openHand(fig, { spread: 3, curl: [3, 6, 4] });
  let turn = 0, tilt = -90;
  b.turn = () => spin(Z, turn).multiply(spin(X, tilt)); // поворот вокруг длинной оси лежащего тела
  b.fingers.l = palm.fingers;
  const shape = (u) => {
    const t = mix(twist, u), c = mix(chest, u);
    turn = t;
    b.spine = { rotation: [1, 1, 1, 1, 1].map((k) => (t - c) * k / 5), flexion: mix([[1, 1, 0, -1, -2], [2, 1, 0, -2, -2]], u) };
    b.leg.l = { thigh: { flexion: mix(thigh, u), abduction: -mix(adduct, u), rotation: mix(spinout, u) }, shin: { flexion: mix(knee, u) }, foot: { dorsiflexion: -14 }, toes: {} };
    Object.assign(b.arm.r, { protraction: 8, elevation: 0 }); Object.assign(b.arm.l, { protraction: -2, elevation: 0 });
  };
  const hips = b.patch('hips all', /^(pelvis|thigh|spine_01)/, (p) => p[1] > 0.8 && p[1] < 1.02), back = b.patch('back all', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.1 && p[1] > 1.08), skull = b.patch('head all', /^head/);
  let heel;
  const straight = (u) => { const l = layLeg(b, 'r', { x: right.x, z: heel, bend: 5, roll: mix(right.roll, u), point: 22 }); heel ??= l.z; return l; };
  const settle = (u) => {
    shape(u);
    b.shift.set(0, 0, 0);
    tilt = bisect((p) => { tilt = p; return b.gap(hips, Y, 0) - b.gap(back, Y, 0); }, -112, -70);
    const y = F - 0.004 - b.gap(back, Y, 0), turnHead = mix(head, u);
    b.neck = { rotation: turnHead / 3, flexion: bisect((f) => { b.neck = { rotation: turnHead / 3, flexion: f }; return b.gap(skull, Y, 0) + y - F + 0.003; }, -18, 16) };
    const m = b.joint('spine_05');
    b.shift.set(-m.x, y, -0.4 - m.z);
    return [tilt, b.neck.flexion, b.shift.x, b.shift.y, b.shift.z];
  };
  const lying = table(6, settle), body = (u) => { shape(u); const [t, n, x, y, z] = lying(u); tilt = t; b.neck = { rotation: mix(head, u) / 3, flexion: n }; b.shift.set(x, y, z); return straight(u); };
  body(1);
  // правая ладонь — на наружной стороне левого бедра у колена
  const w = b.world(), H0 = b.joint('thigh_l', w), K = b.joint('shin_l', w), th = K.clone().sub(H0), len = th.length(); th.normalize();
  const shin = b.joint('foot_l', w).sub(K); shin.addScaledVector(th, -shin.dot(th)).normalize();
  const out = th.clone().cross(shin).normalize(); if (out.y < 0) out.negate();
  const face = out.clone().addScaledVector(shin, -0.35).normalize(), shell = legShell(b, 'l', { face, world: w });
  const H = drape(b, 'r', shell, { at: { s: 0.79 * len, out: face }, dir: shin.clone().addScaledVector(th, -0.35).normalize(), name: 'правая на колене' }, log), grab = keep(b, 'thigh_l', H, w);
  b.fingers.r = H.fingers;
  // левая рука лежит на коврике в стороне, ладонью вниз
  const S = b.joint('upper_arm_l'), a = rad(68), q = flipQ(palm.turn(Y, V(-Math.sin(a), 0, Math.cos(a)))), free = V(S.x + 0.47 * Math.sin(a), F + palm.lift - 0.001, S.z + 0.47 * Math.cos(a));
  const arms = () => { const { p, q: g } = grab(); return [armTo(b, 'r', { p, q: g, pole: V(-0.6, -0.5, 0.1) }), armTo(b, 'l', { p: free, q, pole: V(0.2, 0.25, -1) })]; };
  const show = () => { for (const u of [1, 0.5, 0]) { const l = body(u), r = arms(); log(`u ${u}: наклон ${tilt.toFixed(1)}, шея ${b.neck.flexion.toFixed(1)}, таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_r'))} / ${xyz(b.joint('upper_arm_l'))}, левое колено ${xyz(b.joint('shin_l'))}, стопа ${xyz(b.joint('foot_l'))}, правая нога ${l.knee.toFixed(0)}° не достаёт ${l.miss.toFixed(0)}; руки: ${r.map((e, i) => `локоть ${e.bend.toFixed(0)}, не достаёт ${e.miss.toFixed(0)}, запястье ${wristOf(b, SIDES[i]).map((v) => v.toFixed(0)).join('/')}`).join(' | ')}; коврик ${floorText(b)}; ${skinText(b, ['кисть r/бедро l', 'кисть r/голень l', 'предплечье r/бедро l', 'предплечье r/корпус', 'бедро l/корпус', 'бедро l/бедро r', 'голень l/бедро r', 'голень l/голень r', 'стопа l/голень r'])}`); } };
  return { b, body, arms, show, mat: () => { body(1); return matUnder(b); } };
}
