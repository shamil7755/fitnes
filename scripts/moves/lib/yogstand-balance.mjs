// Йога стоя, балансы на одной ноге: лук стоя, полумесяцы, стоячий шпагат.
import { Body } from './body.mjs';
import { footing } from './flow-limbs.mjs';
import { dress, openHand } from './hands.mjs';
import { lay } from './stretch-touch.mjs';
import { THIGH, air, onFloor } from './still-yogaa.mjs';
import { F, SIDES, V, Y, Z, ankle, arc, arm, armSpan, armState, between, bones, chest, cm, cycle, deg, fingersAt, footTurn, hump, inLine, leaving, legBetween, legSpan, legState, lerp, longHand, mm, own, pace, palmAt, part, poise, posture, quads, rad, report, say, swerve, turnOf, wristOf, yogaMat } from './yogstand.mjs';

const SHIN = 0.3995;

// Стоит на левой ноге, правая кисть держит правую стопу изнутри. Корпус наклонён вперёд, нога уходит назад и вверх, левая рука вытянута вперёд. Выход — корпус поднимается, пятка у ягодицы, кисть не отпускает стопу
export const standingBow = (fig, log) => {
  const b = new Body(fig), rhythm = pace({ hold: 3, out: 2.5, rest: 0.4, back: 2.6 }), state = leaving(rhythm), foot = { x: 0.03, z: 0, y: F, yaw: 4 };
  dress(b, longHand);
  const BOW = { pitch: 48, flex: [-7, -8, -8, -8, -7], nod: [-3, -4, -5], r: [-14, 2], l: [0, 3] }, TALL = { pitch: 6, flex: [-1, -1, -1, -1, -1], nod: 0, r: [-10, -2], l: [0, 5] };
  const ANGLE = [82, 2], POINT = [62, 36], BEND = [8, 10], pole = V(1, -0.3, 0);
  let up, toe, bend = 80, held = null, main;
  /** Бедро отведено назад на angle ° от отвеса и вбок на side, колено согнуто на k, носок вытянут на point. */
  const back = (angle, k, point, [side, out]) => {
    const a = rad(angle), h = b.joint('thigh_r'), kn = h.clone().add(V(-side, -Math.cos(a), -Math.sin(a)).normalize().multiplyScalar(THIGH)), g = rad(angle + k), p = kn.clone().add(V(-out, -Math.cos(g), -Math.sin(g)).normalize().multiplyScalar(SHIN));
    const d = p.clone().sub(kn).normalize(), front = V(0, -Math.sin(g), Math.cos(g)), c = Math.cos(rad(point)), e = Math.sin(rad(point));
    up = d.clone().multiplyScalar(-c).addScaledVector(front, e); toe = front.clone().multiplyScalar(c).addScaledVector(d, e);
    return b.legTo('r', { p, q: footTurn(b, 'r', up, toe), pole: kn.clone().sub(h) });
  };
  /** Поза целиком: колено согнуто ровно настолько, чтобы почти прямая рука доставала до стопы. */
  const stand = (k, breath = 0) => {
    posture(b, BOW, TALL, k, {}, breath);
    const angle = lerp(...ANGLE, k), point = lerp(...POINT, k), side = [lerp(0.06, 0.2, k), lerp(-0.02, 0.06, k)], want = held ? bones(fig, 'arm', 'r').span(lerp(...BEND, k)) : 0.6, spot = () => (held ? held.follow().p : b.joint('foot_r').lerp(b.joint('toes_r'), 0.35));
    main = poise(b, 'l', foot, 5, { x: foot.x, z: b.arch(foot) }, () => {
      let lo = 20, hi = 156;
      for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; back(angle, m, point, side); if (b.joint('upper_arm_r').distanceTo(spot()) > want) lo = m; else hi = m; }
      bend = (lo + hi) / 2; back(angle, bend, point, side);
      inLine(b, 'l', arc(V(0.05, 0.42, 1), V(0.08, 1, 0.25), k), arc(V(-0.2, 0.9, -0.4), V(-0.1, 0.2, -1), k), { bend: lerp(3, 6, k) });
    }, 8);
  };
  b.hipsAt(V(0, 0.85, 0)); b.setArm('r', { flexion: -40, elbow: 6 });
  for (let i = 0; i < 4; i++) stand(0);
  // ладонь — на внутренней стороне стопы, пальцы обхватывают подъём
  const side = up.clone().cross(toe).normalize();
  if (side.x < 0) side.negate();
  const mid = b.joint('foot_r').lerp(b.joint('toes_r'), 0.45);
  held = lay(b, 'r', { host: /^(foot|toes|shin)(_ease\d)?_r/, to: mid.addScaledVector(side, 0.035), n: side, dir: up.clone().addScaledVector(toe, -0.2), hold: 'foot_r', pole, flex: [40, 45], thumb: [10, 40, 20], wrist: 0, tries: [0, -20, 20], near: [0.08, 0.08, 0.08] }, log);
  const grip = () => arm(b, 'r', held.follow(), pole);
  const pose = (t) => { const { out, breath } = state(t); stand(part(out, 0, 1), breath); const r = grip(); return r; };
  const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { ...quads('r', 0.9), 'iliacus@r': 0.5, 'psoas_major@r': 0.5, 'gluteus_maximus@r': 0.8, 'gluteus_medius@l': 0.8, chest: 0.8, front_deltoids: 0.5, 'hamstring@l': 0.5, lower_back: 0.5, 'calves@l': 0.4 }, gear: () => [yogaMat(-0.05)] });
  for (const t of [0, 3.8, 4.25, 4.8, 5.7]) { const r = pose(t), [f, e] = wristOf(b, 'r'); report(b, log, `${t}`, null, 'l'); log(`   правая рука: локоть ${r.bend.toFixed(0)}, предплечье ${r.supination.toFixed(0)}, запястье ${f.toFixed(0)}/${e.toFixed(0)}, мимо ${r.miss.toFixed(1)}; голеностоп ${say(b.joint('foot_r'))}, до стопы ${mm(b.com().x - foot.x)} и ${mm(b.com().z - b.arch(foot))} мм`); }
  return res;
};

const BLOCK = [0.1, 0.23, 0.15]; // блок стоит на торце: 10 × 23 × 15 см
/** Свободная правая нога в осях таза: бедро отведено назад на a ° и в сторону на side, колено согнуто на k, носок вытянут на point. Возвращает, куда смотрят подъём и носок (мир). */
function trailing(b, a, k, point, side = 0.03) {
  const G = turnOf(b, 'pelvis'), D = (x, y, z) => V(x, y, z).normalize().applyQuaternion(G), h = b.joint('thigh_r'), c = (v) => Math.cos(rad(v)), s = (v) => Math.sin(rad(v));
  const kn = h.clone().addScaledVector(D(-side, -c(a), -s(a)), THIGH), d = D(-side * 0.3, -c(a + k), -s(a + k)), front = D(0, -s(a + k), c(a + k)), p = kn.clone().addScaledVector(d, SHIN);
  const up = d.clone().multiplyScalar(-c(point)).addScaledVector(front, s(point)), toe = front.clone().multiplyScalar(c(point)).addScaledVector(d, s(point));
  const pole = k > 12 ? kn.sub(h) : front;
  return { up, toe, leg: b.legTo('r', { p, q: footTurn(b, 'r', up, toe), pole }) };
}

// Полумесяц на левой ноге, левая ладонь всё время на блоке. Правое колено сгибается, правая кисть берёт стопу за наружный край и подъём; потом бедро уходит назад, грудь раскрывается, стопа давит в ладонь
export const moonBow = (fig, log) => {
  const b = new Body(fig), H = openHand(fig, { spread: 1, curl: [5, 16, 18] }), rhythm = pace({ hold: 3, out: 2.9, rest: 0.4, back: 3 }), state = leaving(rhythm), top = F + BLOCK[1], foot = { x: 0, z: 0, y: F, yaw: 90 }, mid = b.arch({ z: 0, yaw: 0 });
  dress(b, longHand); b.fingers.l = H.fingers;
  const BOW = { pitch: 4, hip: [0, 0, 6], flex: [-5, -7, -7, -7, -6], turn: [-4, -5, -6, -6, -6], nod: -4, look: -9, tilt: -2, r: [-16, 0], l: [2, -2] };
  const TAKE = { pitch: 4, hip: [0, 0, 10], flex: [-2, -3, -3, -3, -3], turn: [-2, -3, -3.5, -3.5, -3.5], nod: -2, look: -6, tilt: -2, r: [-14, 0], l: [2, -2] };
  const MOON = { pitch: 4, hip: [0, 0, 12], flex: 0, turn: [-1.5, -2.5, -3, -3, -3], look: -5, tilt: -2, r: [-2, 0], l: [2, -2] };
  const CATCH = 0.36, ANGLE = [32, 10], POINT = [50, 40, 12], poleL = V(0.45, 0, -0.9), poleR = V(0, 0.4, -1);
  let roll = 92, palm, held = null, lift, main, free, bend = 110, caught = 110, take;
  const up = () => { const C = chest(b); inLine(b, 'r', C.dir(lift), C.dir(Z), { bend: 5 }); };
  /** x: 0 — лук, CATCH — кисть взяла стопу, 1 — полумесяц. */
  const stand = (x, breath = 0, times = 8) => {
    const near = x <= CATCH, k = near ? part(x, 0, CATCH) : part(x, CATCH, 1), A = near ? BOW : TAKE, B = near ? TAKE : MOON;
    const a = near ? lerp(...ANGLE, k) : lerp(ANGLE[1], 0, k), pt = near ? lerp(POINT[0], POINT[1], k) : lerp(POINT[1], POINT[2], k), side = near ? 0.05 : lerp(0.05, 0.0, k);
    const spot = () => (held ? held.follow().p : b.joint('foot_r').lerp(b.joint('toes_r'), 0.35)), want = held ? bones(fig, 'arm', 'r').span(9) : 0.58;
    for (let i = 0; i < times; i++) {
      posture(b, { ...A, roll }, { ...B, roll }, k, {}, breath);
      main = poise(b, 'l', foot, 5, { x: mid + 0.03, z: 0.012 }, () => {
        if (!near) { free = trailing(b, a, lerp(caught, 4, k), pt, side); return; }
        let lo = 40, hi = 150;
        for (let j = 0; j < 22; j++) { const m = (lo + hi) / 2; free = trailing(b, a, m, pt, side); if (b.joint('upper_arm_r').distanceTo(spot()) > want) lo = m; else hi = m; }
        bend = (lo + hi) / 2; free = trailing(b, a, bend, pt, side);
      }, 16);
      if (!palm) break;
      const S = b.joint('upper_arm_l'), e = S.distanceTo(palm.p) - armSpan(b, 6, 'l');
      roll += e * 100; // плечо ниже — крен больше
      if (Math.abs(e) < 1e-6) break;
    }
  };
  b.hipsAt(V(-0.02, 0.88, 0));
  lift = V(-1, 0.05, 0); b.setArm('r', { abduction: 90 }); b.setArm('l', { abduction: 90 });
  for (let i = 0; i < 12; i++) {
    stand(1);
    const C = chest(b); lift = V(0, 1, 0).applyQuaternion(C.q.clone().invert()); up();
    const S = b.joint('upper_arm_l'); inLine(b, 'l', V(0, -1, 0), Z, { bend: 7, straight: 0 });
    roll += (S.y - (top + H.lift) - armSpan(b, 6, 'l')) * 60;
    if (i === 11) palm = palmAt(H, 'l', { x: S.x + 0.005, z: S.z - 0.01, yaw: 0, top });
  }
  stand(1); arm(b, 'l', palm, poleL, log, 'на блоке'); report(b, log, 'полумесяц', [main, free.leg], 'l'); log(`крен ${roll.toFixed(1)}`);
  stand(CATCH); caught = bend; arm(b, 'l', palm, poleL, log, 'на блоке'); report(b, log, 'взял', [main, free.leg], 'l'); log(`крен ${roll.toFixed(1)}, колено ${bend.toFixed(0)}`);
  stand(0); arm(b, 'l', palm, poleL, log, 'на блоке'); report(b, log, 'лук', [main, free.leg], 'l'); log(`крен ${roll.toFixed(1)}, колено ${bend.toFixed(0)}`);
  // ладонь — на наружном краю стопы, пальцы обхватывают подъём
  const side = free.toe.clone().cross(free.up).normalize();
  if (side.y < 0) side.negate();
  const at = b.joint('foot_r').lerp(b.joint('toes_r'), 0.45);
  held = lay(b, 'r', { host: /^(foot|toes|shin)(_ease\d)?_r/, to: at.addScaledVector(side, 0.035), n: side, dir: free.up.clone().addScaledVector(free.toe, -0.2), hold: 'foot_r', pole: poleR, flex: [40, 45], thumb: [10, 40, 20], wrist: 0, tries: [0, -20, 20], near: [0.08, 0.08, 0.08] }, log);
  for (const x of [0, 0.2, CATCH]) { for (let i = 0; i < 4; i++) { stand(x, 0, 14); arm(b, 'l', palm, poleL); arm(b, 'r', held.follow(), poleR); } const r = arm(b, 'r', held.follow(), poleR, log, `${x}`); report(b, log, `${x}`, [main, free.leg], 'l'); log(`колено ${bend.toFixed(0)}, крен ${roll.toFixed(1)}, мимо ${r.miss.toFixed(1)}`); }
  caught = bend; take = armState(b, 'r');
  const pose = (t) => {
    const { out, breath } = state(t);
    stand(out, breath);
    arm(b, 'l', palm, poleL);
    if (out <= CATCH) { b.fingers.r = held.fingers; arm(b, 'r', held.follow(), poleR); } else { b.fingers.r = longHand.fingers; up(); between(b, 'r', take, armState(b, 'r'), part(out, CATCH, 0.97)); b.fingers.r = fingersAt(held.fingers, longHand.fingers, part(out, CATCH, CATCH + 0.22)); }
    return {};
  };
  const block = { kind: 'yogablock', at: [palm.p.x, F, palm.p.z + 0.055], size: BLOCK };
  const res = cycle(b, log, { rhythm, pose: (_, t) => pose(t), levels: { 'gluteal@l': 1, 'gluteus_maximus@r': 0.8, ...quads('r', 0.8), 'hamstring@l': 0.8, obliques: 0.5, lower_back: 0.5, chest: 0.4, 'calves@l': 0.4 }, gear: () => [yogaMat(0, 'x'), block] });
  for (const t of [0, 3.6, 4.13, 4.6, 5.2, 5.8]) { pose(t); report(b, log, `${t}`, [main, free.leg], 'l'); }
  return res;
};

/** Кисть на своём поясе: корпус наклонён как угодно, ладонь лежит на боку таза, локоть в сторону. */
export function hipHand(b, s, log) {
  const G = turnOf(b, 'pelvis'), D = (v) => own(s, v).applyQuaternion(G), at = b.joint('spine_01').lerp(b.hips(), 0.25);
  return lay(b, s, { host: /^(pelvis|spine_0[12]|thigh)/, to: at.add(D(V(-0.14, 0, 0))), n: D(V(-1, 0.1, 0.05)), dir: D(V(0.1, -0.4, 1)), hold: 'pelvis', pole: D(V(-1, 0, -0.5)), wrist: -10, flex: [16, 20], thumb: [0, 40, 8], near: [0.06, 0.06, 0.06] }, log);
}

// Стоит на правой ноге, левая ладонь всё время на блоке под плечом. Корпус параллелен полу и скручен вправо, правая рука отвесно вверх, левая нога прямая назад. Выход — опорное колено сгибается, корпус разворачивается вниз, носок левой стопы касается коврика
export const revolvedMoon = (fig, log) => {
  const b = new Body(fig), H = openHand(fig, { spread: 1, curl: [5, 16, 18] }), rhythm = pace({ hold: 3, out: 2.6, rest: 0.4, back: 2.8 }), state = leaving(rhythm), top = F + BLOCK[1], foot = { x: 0.06, z: 0, y: F, yaw: 3 }, roll = footing(fig), poleL = V(1, 0, -0.4);
  dress(b, longHand); b.fingers.l = H.fingers;
  const MOON = { hip: [0, 0, -5], flex: [0, 0, 0.5, 0.5, 0.5], turn: -11.5, look: -8, l: [3, 0], r: [-5, 0] }, LEAN = { hip: [0, 0, 0], flex: [1, 1, 1.5, 1.5, 1], turn: 0, nod: -5, l: [3, 1], r: [-3, -2] };
  let pitch = 86, palm = null, toe = null, main, HIGH, LOW, mix = 0;
  const high = () => air(b, 'l', { dir: V(0.02, 0.03, -1), front: V(0, -1, 0), knee: 3, point: 14 });
  const stand = (k, breath = 0, times = 10) => {
    for (let i = 0; i < times; i++) {
      posture(b, { ...MOON, pitch }, { ...LEAN, pitch }, k, {}, breath);
      main = poise(b, 'r', foot, lerp(4, 42, k), { x: -foot.x, z: b.arch({ z: 0, yaw: 0 }) + 0.005 }, () => {
        if (HIGH) legBetween(b, 'l', HIGH, LOW, mix, 10 * hump(mix)); else if (k && toe) b.legTo('l', { ...toe, pole: V(0.05, 0.3, 1) }); else high();
      }, 16);
      if (!palm) break;
      const e = b.joint('upper_arm_l').distanceTo(palm.p) - armSpan(b, 6, 'l');
      pitch += e * 90; // плечо выше — корпус наклоняется дальше
      if (Math.abs(e) < 1e-6) break;
    }
  };
  b.hipsAt(V(0, 0.87, 0)); b.setArm('l', { flexion: 90 }); b.setArm('r', { abduction: 90 });
  const rise = () => inLine(b, 'r', V(-0.02, 1, 0), chest(b).dir(V(0, 0.6, 0.8)), { bend: 4, twist: 0 });
  for (let i = 0; i < 14; i++) {
    stand(0); rise(); inLine(b, 'l', V(0, -1, 0), poleL, { bend: 6, straight: 0 });
    pitch += (b.joint('upper_arm_l').y - top - H.lift - armSpan(b, 6, 'l')) * 70;
  }
  const S = b.joint('upper_arm_l');
  palm = palmAt(H, 'l', { x: S.x + 0.05, z: S.z - 0.02, yaw: 0, top });
  stand(0, 0, 30); arm(b, 'l', palm, poleL, log, 'на блоке'); report(b, log, 'поза', [main], 'r'); log(`наклон ${pitch.toFixed(1)}`); HIGH = null;
  const hold = legState(b, 'l');
  // пауза: носок левой стопы на коврике там, где нога почти прямая
  let z = -0.45;
  for (let i = 0; i < 12; i++) { toe = roll.place('l', { x: 0.1, z, yaw: 3, phi: 58, floor: F }); stand(1, 0, 12); b.setArm('r', { abduction: 40, flexion: -10, elbow: 90, supination: -60 }); z -= (legSpan(b, 14, 'l') - b.joint('thigh_l').distanceTo(toe.p)) * 1.2; }
  hipHand(b, 'r', log); arm(b, 'l', palm, poleL, log, 'на блоке'); report(b, log, 'пауза', [main], 'r'); log(`наклон ${pitch.toFixed(1)}, носок ${say(b.joint('toes_l'))}, колено l ${b.leg.l.shin.flexion.toFixed(0)}`);
  const low = legState(b, 'l'), rest = armState(b, 'r');
  HIGH = hold; LOW = low;
  // правая рука опускается через сторону: локоть сгибается, кисть обходит бок
  b.fingers.r = longHand.fingers;
  for (let i = 0; i < 6; i++) { stand(0, 0, 20); rise(); arm(b, 'l', palm, poleL); } // рука тоже весит: корпус и рука сходятся вместе
  const skyward = armState(b, 'r');
  b.setArm('r', { abduction: 70, flexion: -12, elbow: 62, supination: -50, hand: -6 }); const aside = armState(b, 'r');
  const pose = (t) => {
    const { out, breath } = state(t), k = part(out, 0, 1);
    mix = part(out, 0.02, 0.98);
    for (let i = 0; i < 2; i++) {
      stand(k, breath, 12);
      if (out > 0) swerve(b, 'r', skyward, aside, rest, part(out, 0.02, 0.98)); else { b.fingers.r = longHand.fingers; rise(); }
    }
    b.fingers.l = H.fingers; arm(b, 'l', palm, poleL);
    return {};
  };
  const block = { kind: 'yogablock', at: [palm.p.x, F, palm.p.z + 0.055], size: BLOCK };
  const res = cycle(b, log, { rhythm, pose: (_, t) => pose(t), levels: { 'hamstring@r': 1, 'gluteal@r': 0.8, 'gluteus_medius@r': 0.8, lower_back: 0.8, 'gluteus_maximus@l': 0.6, obliques: 0.6, 'calves@r': 0.4 }, gear: () => [yogaMat(-0.1), block] });
  for (const t of [0, 3.8, 4.3, 4.8, 5.8]) { pose(t); report(b, log, `${t}`, [main], 'r'); log(`   носок l ${say(b.joint('toes_l'))}, над ковриком ${cm(b.gap(b.patch('стопа l', /^(foot|toes)_l/), Y, F))} см, наклон ${pitch.toFixed(1)}`); }
  return res;
};

// Наклон к левой ноге, ладони на полу по бокам, правая нога прямая вверх. В паузе обе стопы на полу, тело сложено вперёд
export const standingSplit = (fig, log) => {
  const b = new Body(fig), H = openHand(fig, { spread: 5 }), rhythm = pace({ hold: 3, out: 3.1, rest: 0.4, back: 3.2 }), state = leaving(rhythm), foot = { x: 0.065, z: 0, y: F, yaw: 2 }, palms = Object.fromEntries(SIDES.map((s) => [s, onFloor(H, s, { x: 0.19, z: 0.13, yaw: 6 })]));
  dress(b, H);
  const SPLIT = { pitch: 123, flex: [6, 8, 9, 9, 7], nod: 5 }, FOLD = { pitch: 112, flex: [7, 10, 11, 10, 8], nod: 5 }, TOP = 160;
  let main, free;
  // таз: над левой стопой в позе, посередине в паузе
  const stand = (k, breath) => {
    posture(b, SPLIT, FOLD, k, {}, breath);
    const a = (foot.ankle ??= ankle(b, 'l', foot));
    for (let i = 0; i < 6; i++) {
      b.step('l', foot);
      const h = b.joint('thigh_l'), L = legSpan(b, lerp(5, 9, k), 'l'), x = lerp(a.x + 0.03, 0.0866, k), z = a.z - lerp(0.05, 0.065, k) + 0.02 * hump(k);
      b.shift.x += x - h.x; b.shift.z += z - h.z; b.shift.y += a.y + Math.sqrt(L * L - (x - a.x) ** 2 - (z - a.z) ** 2) - h.y;
    }
    main = b.step('l', foot);
  };
  b.hipsAt(V(0, 0.86, 0)); b.arm.r.flexion = b.arm.l.flexion = 90;
  // свободная нога качается вокруг таза: turn — угол назад от отвеса, °. У пола носок подтянут, колено чуть согнуто: стопа проходит над ковриком и ставится целиком
  stand(1, 0); b.step('r', foot);
  const down = b.joint('foot_r'), hip0 = b.joint('thigh_r'), last = deg(Math.atan2(hip0.z - down.z, hip0.y - down.y));
  const swing = (out) => {
    const k = part(out, 0, 0.92), turn = lerp(last, TOP, 1 - k), near = Math.max(0, turn - last), point = lerp(0, 38, part(near, 30, 130)) - 14 * hump((near / 62) ** 0.7), a = rad(turn), h = b.joint('thigh_r'), r = legSpan(b, lerp(9, 3, part(near, 10, 60)) + 12 * hump((near / 34) ** 0.55)), side = lerp(down.x - h.x, -0.03, part(near, 0, 80)) / r, c = Math.sqrt(1 - side * side);
    const p = V(side, -Math.cos(a) * c, -Math.sin(a) * c).multiplyScalar(r).add(h).add(V(0, 0.011 * (1 - part(out, 0.84, 1)) * part(-near, -40, -10), 0)), f = rad(near + point), toe = V(-0.035, -Math.sin(f), Math.cos(f)), up = V(0, Math.cos(f), Math.sin(f));
    free = b.legTo('r', { p, q: footTurn(b, 'r', up, toe), pole: V(-0.12, -Math.sin(a), Math.cos(a)) });
  };
  const hands = (say) => SIDES.map((s) => arm(b, s, palms[s], own(s, V(-0.5, 0.2, -1)), say));
  const pose = (t, say) => { const { out, breath } = state(t); stand(part(out, 0, 1), breath); swing(out); hands(say); return {}; };
  const res = cycle(b, log, { rhythm, pose: (_, t) => pose(t), levels: { 'hamstring@l': 1, 'calves@l': 0.8, 'gluteus_maximus@r': 0.8, 'gluteus_medius@l': 0.5, 'iliacus@r': 0.5, lower_back: 0.4 }, gear: () => [yogaMat(0)] });
  for (const t of [0, 4.3, 4.8, 5, 5.2, 5.4, 5.6, 5.8, 6, 6.3]) { pose(t, t === 0 || t === 6.3 ? log : null); report(b, log, `${t}`, [free, main], 'l'); log(`   стопа r над ковриком ${cm(b.gap(b.patch('стопа r', /^(foot|toes)_r/), Y, F))} см, носок ${say(b.joint('toes_r'))}`); }
  return res;
};
