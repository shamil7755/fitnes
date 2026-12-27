// Йога стоя на двух ногах: пальма с наклоном, высокий выпад, обратный и смиренный воины, поза богини.
import { root } from './solve.mjs';
import { Body } from './body.mjs';
import { footing } from './flow-limbs.mjs';
import { dress, openHand } from './hands.mjs';
import { outward } from './stretch4-clasp.mjs';
import { clasp } from './absfloor-clasp.mjs';
import { lay } from './stretch-touch.mjs';
import { SOFT } from './still-yogaa.mjs';
import { F, SIDES, THREE, V, X, Y, Z, arc, arm, armState, between, chest, cm, cycle, hump, inLine, leaving, legSpan, lerp, locked, longHand, other, own, pace, palmOn, part, poise, posture, quads, rad, raise, report, say, seesaw, stance, stride, yogaMat } from './yogstand.mjs';

/** Поворот замка: ось d — от плеч к замку, x — от правой кисти к левой. */
const facing = (d, x) => { const y = d.clone().cross(x).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(d), y, d)); };

// Стоит прямо, руки над головой в замке ладонями вверх; корпус, руки и голова одной дугой наклоняются вправо, потом влево, таз чуть уходит в другую сторону
export const swayingPalm = (fig, log) => {
  const b = new Body(fig), C = outward(fig), { rhythm, state } = seesaw({ hold: 3, out: 1.6, rest: 0.4, back: 1.8 }), feet = Object.fromEntries(SIDES.map((s) => [s, { x: 0.095, z: 0, y: F, yaw: 4 }])), memo = {};
  let legs;
  const pose = (t) => {
    const { w, breath } = state(t);
    posture(b, { pitch: 0, flex: [-1, -1, -1.2, -1.2, -1.2], side: [-6.5, -7.5, -7.5, -7, -6].map((v) => v * w), tilt: -3.4 * w, nod: -1, girdle: [2, 9] }, undefined, 0, {}, breath);
    const arms = () => {
      const G = chest(b), a = rad(5 * w), d = G.dir(V(-Math.sin(a), Math.cos(a), 0.05)).normalize(), x = G.dir(V(Math.cos(a), Math.sin(a), 0));
      return locked(b, C, { d, q: facing(d, x), bend: 18, pole: G.dir(V(-1, 0, -0.75)), poleL: G.dir(V(1, 0, -0.75)) }, memo);
    };
    // высоту таза задаёт та нога, от которой он отошёл: она почти прямая, другая чуть мягче
    const far = w > 0 ? 'l' : 'r', near = other(far);
    let free;
    const main = poise(b, far, feet[far], 5, { x: -0.04 * w, z: b.arch(feet.r) }, () => { free = b.step(near, feet[near]); memo.r = arms(); });
    legs = far === 'r' ? [main, free] : [free, main];
  };
  b.hipsAt(V(0, 0.87, 0));
  const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { latissimus_dorsi: 0.9, obliques: 1, abs: 0.4, quadratus_lumborum: 0.5, front_deltoids: 0.3 }, gear: () => [yogaMat(0.05)] });
  for (const t of [0, 4.8]) { pose(t); report(b, log, `${t}`, legs); log(`   ${memo.r.map((r, i) => `рука ${SIDES[i]}: локоть ${r.bend.toFixed(0)}, предплечье ${r.supination.toFixed(0)}, мимо ${r.miss.toFixed(1)}`).join('; ')}, замок ${say(b.joint('middle_01_r'))}, голова ${say(b.joint('head'))}`); }
  return res;
};

// Правая стопа впереди, колено над голеностопом; левая нога прямая, пятка поднята; руки вверх. Выход — заднее колено опускается на коврик, руки вниз; стопы стоят на месте
export const highLunge = (fig, log) => {
  const b = new Body(fig), rhythm = pace({ hold: 3, out: 2.6, rest: 0.4, back: 2.6 }), state = leaving(rhythm), HEEL = [62, 78], roll = footing(fig);
  dress(b, longHand);
  const UP = { pitch: 9, flex: [-4, -3, -2, -1, -1], girdle: [0, 5] }, LOW = { pitch: 4, flex: [-1, -1, -1, -0.5, -0.5], girdle: [-2, -3] };
  const S = stride(b, { bend: 86, back: { heel: HEEL[0] }, trunk: () => posture(b, UP) }, log), top = b.hips(), knee = b.patch('колено l', /^(thigh|shin)(_ease\d)?_l/), low = top.clone().add(V(0, 0, -0.02)), { x, yaw } = S.feet.l;
  let z = S.feet.l.z; // задний носок стоит там, где нога почти прямая
  for (let i = 0; i < 8; i++) { const h = b.joint('thigh_l'), a = roll.place('l', { x, z, yaw, phi: HEEL[0], floor: F }).p; z += (h.distanceTo(a) - legSpan(b, 5, 'l')) * 1.05; }
  const legs = (at, heel) => { b.hipsAt(at); return [b.step('r', S.feet.r), b.legTo('l', { ...roll.place('l', { x, z, yaw, phi: heel, floor: F }), pole: V(0.05, 0, 1) })]; };
  posture(b, LOW);
  low.y = root((y) => { legs(V(0, y, low.z), HEEL[1]); return (b.gap(knee, Y, F) + 0.003) * 100; }, 0.42, 0.4);
  let both;
  const pose = (t) => {
    const { out, breath } = state(t), k = part(out, 0, 1), a = part(out, 0.02, 0.96);
    posture(b, UP, LOW, k, {}, breath);
    both = legs(top.clone().lerp(low, k), lerp(...HEEL, k));
    raise(b, lerp(174, 7, a), { wide: lerp(0.02, 0.15, a), bend: lerp(4, 11, a) + 6 * hump(a) });
  };
  const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { ...quads('r', 1), 'gluteus_maximus@r': 0.8, 'gluteus_medius@r': 0.6, abductors: 0.7, 'iliacus@l': 0.6, 'psoas_major@l': 0.6, front_deltoids: 0.35 }, gear: () => [yogaMat(0)] });
  for (const t of [0, 4.3, 5.8]) { pose(t); report(b, log, `${t}`, both); log(`   заднее колено над ковриком ${cm(b.gap(knee, Y, F))} см, кисть ${say(b.hand('r').wrist)}`); }
  return res;
};

// Ноги как в воине II: левая впереди согнута, правая прямая. Корпус вытянут назад дугой, правая ладонь лежит на заднем бедре, левая рука вверх и назад. Выход — воин II, руки в стороны
export const reverseWarrior = (fig, log) => {
  const b = new Body(fig), rhythm = pace({ hold: 3, out: 2, rest: 0.4, back: 2 }), state = leaving(rhythm), bend = 80;
  dress(b, longHand);
  const BACK = { yaw: 14, pitch: 5, roll: -10, flex: -1, side: [-5, -6, -7, -7, -6], turn: -1, nod: -2, tilt: -3, look: 6, r: [2, -4], l: [0, 8] }, TWO = { yaw: 18, pitch: 8, flex: [-2, -2, -2, -1.5, -1.5], turn: -2.8, nod: 0.5, look: 25, girdle: [-2, -4] };
  let long = 1.28, stand, legs, held, rest;
  const place = () => { let z = b.hips().z; for (let i = 0; i < 5; i++) { legs = stand({ r: legSpan(b, 4), l: legSpan(b, bend) }, z); z += 0.025 - b.com().z; } };
  posture(b, BACK);
  for (let i = 0; i < 12; i++) { stand = stance(b, { l: { x: long / 2 - 0.04, z: 0.03, y: F, yaw: 90 }, r: { x: long / 2 + 0.04, z: -0.03, y: F, yaw: -8 } }, X); place(); long += b.joint('shin_l').x - b.joint('foot_l').x; }
  const front = (k) => { const C = chest(b); inLine(b, 'l', arc(C.dir(V(0.02, 1, 0.26)), X, k), arc(V(0, 0, 1), Z, k), { bend: lerp(5, 0, k) }); };
  b.setArm('r', { flexion: -5, abduction: 20, elbow: 12, supination: -60 });
  for (let i = 0; i < 3; i++) { front(0); place(); }
  // ладонь лежит сверху на задней ноге у колена, пальцы вдоль ноги к стопе
  const T = b.joint('thigh_r'), d = b.joint('shin_r').sub(T).normalize(), up = V(-0.3, 1, 0.4), n = up.addScaledVector(d, -up.dot(d)).normalize(), pole = V(-0.5, 0.2, -1);
  held = lay(b, 'r', { host: /^(thigh|shin)(_ease\d)?_r/, to: T.clone().addScaledVector(d, 0.44).addScaledVector(n, 0.07), n, dir: d.clone().applyAxisAngle(n, rad(-10)), hold: 'thigh_r', pole, wrist: -45, near: [0.05, 0.14, 0.12], flex: [6, 10], thumb: [-18, 0, 5], firm: 2, tries: [0, 16, -16, 30], weights: { indexBase: 1, littleBase: 0.8 } }, log);
  const pose = (t) => {
    const { out, breath } = state(t), k = part(out, 0, 1);
    posture(b, BACK, TWO, k, { look: part(out, 0.1, 1) }, breath);
    place(); front(k);
    if (k > 0) { b.fingers.r = longHand.fingers; inLine(b, 'r', X.clone().negate(), Z, { bend: 0 }); between(b, 'r', rest, armState(b, 'r'), part(out, 0, 0.96)); } else { b.fingers.r = held.fingers; arm(b, 'r', held.follow(), pole); }
  };
  for (let i = 0; i < 4; i++) pose(0);
  rest = armState(b, 'r');
  const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { ...quads('l', 1), 'gluteus_maximus@l': 0.5, 'latissimus_dorsi@l': 0.9, 'external_oblique@l': 0.6, 'internal_oblique@l': 0.5, 'quadratus_lumborum@l': 0.5, front_deltoids: 0.6, deltoid_lateral: 0.7, 'adductor_longus@r': 0.35 }, gear: () => [yogaMat(0, 'x')] });
  log(`стойка ${cm(long)} см`);
  for (const t of [0, 5.2]) { pose(t); report(b, log, `${t}`, legs, 'l'); }
  return res;
};

// Ноги как в воине I; корпус наклонён внутрь от переднего колена, макушка к полу, руки в замке подняты над спиной. Выход — корпус поднимается, замок остаётся за спиной
export const humbleWarrior = (fig, log) => {
  const b = new Body(fig), rhythm = pace({ hold: 3, out: 2.4, rest: 0.4, back: 2.4 }), state = leaving(rhythm), C = clasp(fig), memo = {};
  const DOWN = { pitch: 105, yaw: 12.5, flex: [4, 5, 5, 4, 3], side: 2, nod: 5, girdle: [-16, 2] }, HIGH = { pitch: 9, yaw: 7, flex: [-4, -4, -4, -3, -3], turn: -1, nod: -1, girdle: [-16, -2] };
  const S = stride(b, { bend: 82, straight: 4, front: { x: 0.24, yaw: 10, pole: V(-0.24, 0, 1) }, back: { x: 0.19, yaw: 38 }, trunk: () => posture(b, DOWN) }, log);
  let legs, aside = 0.1; // таз сдвинут к передней ноге: центр тяжести остаётся между стопами
  const pose = (t) => {
    const { out, breath } = state(t), k = part(out, 0, 1);
    posture(b, DOWN, HIGH, k, { yaw: part(out, 0.35, 1), nod: part(out, 0.2, 1) }, breath);
    b.spine.side_bend = b.spine.side_bend.map((v) => v + 3 * hump(out, 0, 0.7)); b.yaw += 6 * hump(out, 0, 0.7); // поднимаясь, корпус обходит бедро
    const over = lerp(-0.056, -0.025, k);
    for (let i = 0; i < 6; i++) { legs = S.set(82, 4, aside); aside -= over - b.com().x; }
    const G = chest(b), a = rad(lerp(62, 30, part(out, 0, 0.9))), d = G.dir(V(0, -Math.cos(a), -Math.sin(a))), x = G.dir(X);
    memo.r = locked(b, C, { d, q: facing(d, x), bend: lerp(10, 14, k), pole: G.dir(V(-1, 0, 0.1)), poleL: G.dir(V(1, 0, 0.1)) }, memo);
  };
  b.setArms({ flexion: -62, abduction: 5, elbow: 8 });
  const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { ...quads('r', 1), 'gluteus_maximus@r': 0.6, 'hamstring@r': 0.4, front_deltoids: 0.9, chest: 0.8, lower_back: 0.35 }, gear: () => [yogaMat(0)] });
  for (const t of [0, 4.2, 5.6]) { pose(t); report(b, log, `${t}`, legs); log(`   ${memo.r.map((r, i) => `рука ${SIDES[i]}: локоть ${r.bend.toFixed(0)}, предплечье ${r.supination.toFixed(0)}, мимо ${r.miss.toFixed(1)}`).join('; ')}, замок ${say(b.joint('middle_01_r'))}, макушка ${say(b.joint('head'))}`); }
  return res;
};

// Широкий присед, носки и колени наружу, руки «рогаткой». Выход — ноги прямые, руки вытянуты в стороны; стопы стоят на месте
export const goddess = (fig, log) => {
  const b = new Body(fig), H = openHand(fig, SOFT), rhythm = pace({ hold: 3, out: 2, rest: 0.4, back: 2 }), state = leaving(rhythm), foot = { x: 0.52, z: 0, y: F, yaw: 50 }, low = 82;
  dress(b, H);
  const DOWN = { pitch: 6, flex: [-2, -2, -1, -1, 0], girdle: [-8, -6] }, HIGH = { pitch: 2, flex: [-1, -1, -1, -0.5, -0.5], girdle: [-4, -5] };
  let hip = V(0, 0.5, -0.05), legs;
  const squat = (knee, times = 6) => {
    for (let i = 0; i < times; i++) {
      b.hipsAt(hip); legs = b.steps(foot);
      const a = b.joint('foot_r'), h = b.joint('thigh_r');
      hip = V(0, hip.y + a.y + Math.sqrt(Math.max(0.05, legSpan(b, knee) ** 2 - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y, hip.z + b.arch(foot) - 0.008 - b.com().z);
    }
    b.hipsAt(hip); legs = b.steps(foot);
  };
  const UPPER = 0.2708, FORE = 0.2476;
  const cactus = () => { for (const s of SIDES) { const S = b.joint('upper_arm_' + s), u = own(s, V(-1, -0.03, -0.04)).normalize(), E = S.clone().addScaledVector(u, UPPER), W = E.clone().addScaledVector(own(s, V(-0.05, 1, 0.05)).normalize(), FORE); arm(b, s, { p: W, q: palmOn(H, s, own(s, V(0.12, 0.06, -1)).normalize(), own(s, V(-0.02, 1, 0.08))) }, E.clone().sub(S.clone().lerp(W, 0.5))); } };
  posture(b, DOWN); b.setArms({ abduction: 80, elbow: 90 });
  for (let i = 0; i < 16; i++) { squat(low, 2); foot.x += (b.joint('foot_r').x - b.joint('shin_r').x) * 0.8; cactus(); }
  for (let i = 0; i < 4; i++) { squat(low); cactus(); }
  const bent = Object.fromEntries(SIDES.map((s) => [s, armState(b, s)]));
  const pose = (t) => {
    const { out, breath } = state(t), k = part(out, 0, 1);
    posture(b, DOWN, HIGH, k, {}, breath);
    for (const s of SIDES) { b.fingers[s] = longHand.fingers; inLine(b, s, own(s, V(-1, -0.04, 0.03)), V(0, 0, 1), { bend: 6, straight: 0.8 }); between(b, s, bent[s], armState(b, s), part(out, 0.02, 0.98)); }
    squat(lerp(low, 7, k));
  };
  const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { quadriceps: 1, gluteal: 0.8, abductors: 0.9, back_deltoids: 0.35, trapezius: 0.3 }, gear: () => [yogaMat(0, 'x')] });
  log(`стопы на ${cm(foot.x)} см от середины`);
  for (const t of [0, 4, 5.2]) { pose(t); report(b, log, `${t}`, legs); }
  return res;
};
