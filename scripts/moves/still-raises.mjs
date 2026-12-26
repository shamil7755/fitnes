// Неподвижные картинки: подъёмы, разведения, вращения плеча, шраги. Позы — из готовых упражнений или рукой к направлению (lib/still-raises.mjs).
import { BENCH } from './lib/delts-press.mjs';
import { onBench, onThigh, square, elbowOnly } from './lib/base.mjs';
import { ring, strap } from './lib/bands-ring.mjs';
import { onWaist, lowCable } from './lib/cablecurls-hold.mjs';
import { dumbbells, KNURL } from './lib/elbow.mjs';
import { cup, dress, openHand, planted } from './lib/hands.mjs';
import { OVER, span } from './lib/hang.mjs';
import { Body } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { mat, onToes, setup } from './lib/pushups.mjs';
import { FIST } from './lib/prone.mjs';
import { freeze, frameAt } from './lib/still.mjs';
import { lay, touch } from './lib/stretch-touch.mjs';
import { Girdle } from './lib/traps-shrug.mjs';
import { moves as posterior } from './posterior.mjs';
import { ONE } from './lib/still.mjs';
import { Posed, SIDES, STAND, V, X, Y, Z, basis, bent, both, cm, flip, flipQ, held, hold, inclineGear, lerp, only, proneBench, rad, rim, round, seven, softHand, spin, still, turnAll } from './lib/still-raises.mjs';

const FRONT = { deltoid_anterior: 1, deltoid_lateral: 0.55, pectoralis_major_clavicular: 0.45, trapezius_upper: 0.3, serratus_anterior: 0.35 };
const REAR = { deltoid_posterior: 1, trapezius_middle: 0.55, rhomboids: 0.5, infraspinatus: 0.4, teres_minor: 0.4 };
const SIDE = { deltoid_lateral: 1, deltoid_anterior: 0.5, supraspinatus: 0.5, trapezius_upper: 0.4, serratus_anterior: 0.3 };
const DOWN = Y.clone().negate(), BACK = Z.clone().negate();
/** Прямая рука, поднятая до высоты плеч: ahead — 90 вперёд, 0 в сторону; ладонь вниз. */
const level = (ahead, rise = 0, drop = 0) => { const a = rad(ahead); return { d: V(-Math.cos(a), rise, Math.sin(a)), axis: V(-Math.sin(a), -drop, -Math.cos(a)), pole: V(-Math.sin(a) - 0.05, -0.3, -Math.cos(a)) }; };
const girdle = (b, how, sides = SIDES) => { for (const s of sides) Object.assign(b.arm[s], how); return b; };
/** Свободная левая рука висит вдоль тела. */
const loose = (b, fig, s = 'l') => { b.setArm(s, { flexion: 2, abduction: 5, rotation: 0, elbow: 16, supination: -85, hand: 0 }); b.fingers[s] = softHand(fig); return b; };
const bells = (kg, more) => (b) => (frames) => dumbbells(kg, more)(b, frames);
/** Лента через опоры: сразу и пути, и снаряд. */
const band = (b, log, over, how) => { const s = strap('band', over, { width: 0.042, loop: false, tight: 1.5, ...how }); return { tracks: s.tracks(b.world()), gear: (t) => s.gear(t, log) }; };

/** Блин в вытянутых руках: turn — на сколько повёрнут, как руль, tilt — верх блина к себе, °. */
function plateOut(fig, log, { kg = 10, turn = 0, tilt = 0, up = 0, bend = 34, lean = -2, levels }) {
  const b = stand(new Body(fig), { ...STAND, lean, load: [[0.13, V(0, 1.3, 0.3)]] }, log), R = rim(fig, kg, {}, log), q = spin(X, -tilt).multiply(spin(Z, turn));
  b.fingers.r = b.fingers.l = R.fingers;
  girdle(b, { protraction: 6, elevation: -2 });
  const sh = b.joint('upper_arm_r'), c = V(0, sh.y + up, sh.z + 0.5);
  let H;
  for (let i = 0; i < 6; i++) { // блин отодвигается, пока руки не выпрямятся
    H = R.place(c, q);
    const far = Math.max(...SIDES.map((s) => H[s].p.distanceTo(b.joint('upper_arm_' + s))));
    c.z += (span(bend) - far) * 1.05;
  }
  for (const s of SIDES) {
    const pole = V(s === 'r' ? -1 : 1, -0.8, 0);
    let best = null;
    for (const twist of [-80, -20, 40]) { b.aimAt(s, H[s].p, pole, twist); let r; for (let i = 0; i < 3; i++) r = planted(b, s, { ...H[s], pole, wrist: 0 }); if (!best || r.error + r.tilt < best.e) best = { e: r.error + r.tilt, r, arm: { ...b.arm[s] } }; }
    b.arm[s] = best.arm;
    log(`кисть ${s}: ошибка ${best.r.error.toFixed(1)}, довёрнута на ${best.r.tilt.toFixed(0)}°, ${b.text(s)}`);
  }
  return still(b, log, { levels, tracks: { plate: R.track(c, q) }, gear: [{ kind: 'raiseplate', kg }] });
}

/** Стоя с гантелями, руки в одном положении. */
const withBells = (fig, log, { arm, kg = 8, slant = 8, levels, lean = 0, scapula = { protraction: 4, elevation: 0 } }) => {
  const b = girdle(stand(new Body(fig, held(fig, slant, log)), { ...STAND, lean, neck: -lean / 3, load: [[0.2, V(0, 1.2, 0.25)]] }, log), scapula);
  both(b, arm, log);
  return still(b, log, { levels, grips: 'r', gear: bells(kg)(b) });
};

/** Лёжа на животе, как в «супермене» внизу; руки свои. */
function prone(fig, log, arm, { up = 0, levels, elevation = 0, protraction = -6 }) {
  const res = posterior.superman(fig, () => {}), f = res.frames[frameAt(res, up)], b = new Posed(fig, f);
  b.fingers.r = b.fingers.l = softHand(fig, [6, 8, 6]);
  girdle(b, { protraction, elevation });
  const h = both(b, arm, log), P = b.surface(b.patch('hands', /^(hand|index|middle|ring|little|thumb|radius).*_r$/));
  let low = Infinity;
  for (let i = 1; i < P.length; i += 3) low = Math.min(low, P[i]);
  log(`кисти над полом на ${cm(low)} см, плечи ${cm(h.shoulder.y)}`);
  return still(b, log, { levels, gear: [{ ...res.extra.gear[0], width: 0.8, length: 2.0, z: -0.12 }] });
}

/** Стойка сбоку: блок слева от человека. Всё считается лицом к +z, потом человек поворачивается, а блок стоит вдоль z. */
function sideCable(b, log, { far, z, pulley, levels }) {
  turnAll(b, -90);
  const C = { kind: 'lowcable', x: round(-z), z: far, pulley, hold: 'handle', r: KNURL };
  return still(b, log, { levels, grips: 'r', gear: (frames) => [lowCable(C)(b, frames)] });
}

/** Лента тянет предплечье внутрь (снаружи — side = 1) или наружу (side = −1); локоть прижат к боку под прямым углом. */
function rotation(fig, log, { out, side, levels }) {
  const b = stand(new Body(fig, held(fig, 8, log, 0.0095)), STAND, log);
  onWaist(b, log);
  girdle(b, { protraction: -4, elevation: -3 }, ['r']);
  const u = V(-0.1, -1, 0.02).normalize(), m = square(u, V(-Math.sin(rad(out)), 0, Math.cos(rad(out))));
  b.aim('r', { u, m, bend: 88, twist: 0 });
  for (let i = 0; i < 3; i++) elbowOnly(b, 'r', { u, m, bend: 88, twist: 0, axis: square(square(u, m), DOWN), wrist: 0 });
  const h = b.hand('r'), post = { kind: 'post', x: side * 0.82, z: round(h.hold.z + 0.05), r: 0.026, height: 1.5 };
  log(`кулак ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ${b.text()}`);
  const L = band(b, log, [{ fist: 'r' }, { at: [post.x, round(h.hold.y), post.z], r: post.r }], { loop: true, tight: 1.3 });
  return still(b, log, { levels: only(levels), grips: 'r', gear: (f, t) => [post, L.gear(t)] });
}

export const moves = {
  // Блин повёрнут, как руль
  's143': (fig, log) => plateOut(fig, log, { turn: 48, levels: { deltoid_anterior: 1, deltoid_lateral: 0.6, forearm: 0.7, trapezius_upper: 0.3, serratus_anterior: 0.35 } }),
  // Блин на высоте плеч, руки прямые
  's940': (fig, log) => plateOut(fig, log, { up: 0.03, tilt: 6, levels: FRONT }),

  // Гиря за головой чуть сбоку, вниз шаром; руки держат боковины дужки
  's377': (fig, log) => {
    const r = 0.0155, b = stand(new Body(fig, held(fig, 6, log, r)), { ...STAND, load: [[0.16, V(0, 1.45, -0.12)]] }, log), sh = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
    girdle(b, { protraction: 4, elevation: 12 });
    const a = rad(22), K = { r: 0.088, half: 0.064, grip: r, top: 0.205 }, x = V(Math.cos(a), 0, Math.sin(a)), v = V(-Math.sin(a) * 0.35, 1, Math.cos(a) * 0.35).normalize(), q = basis(x, v);
    const mid = V(Math.sin(a) * 0.19, sh.y + 0.2, sh.z + 0.02 - Math.cos(a) * 0.19), c = mid.clone().addScaledVector(v, -0.152);
    hold(b, 'r', { p: mid.clone().addScaledVector(x, -K.half), axis: v, pole: V(-0.75, 0.7, 0.6), wrist: 0, lim: { hand: [-40, 40], supination: [-175, 10] } }, log);
    hold(b, 'l', { p: mid.clone().addScaledVector(x, K.half), axis: flip(v), pole: V(-0.75, 0.7, 0.6), wrist: 0, lim: { hand: [-40, 40] } }, log);
    return still(b, log, { levels: { deltoid_anterior: 0.8, deltoid_lateral: 1, deltoid_posterior: 0.6, trapezius_upper: 0.6, triceps: 0.5, abs: 0.45, obliques: 0.45 }, tracks: { kettle: seven(c, q) }, gear: [{ kind: 'raisekettle', ...K }] });
  },

  // Спина и руки прижаты к стене, локти согнуты
  's1427': (fig, log) => {
    const b = stand(new Body(fig), { ...STAND, hip: 0.865, neck: -1 }, log), u = V(-1, 0.12, -0.015).normalize();
    b.fingers.r = b.fingers.l = softHand(fig, [6, 8, 6]);
    girdle(b, { protraction: -14, elevation: -2 });
    b.aim('r', { u, m: Y, bend: 80, twist: 90 });
    for (let i = 0; i < 3; i++) elbowOnly(b, 'r', { u, m: square(u, V(0, 1, -0.1)), bend: 78, twist: 90, axis: OVER, wrist: -4 });
    b.mirror('r', ['arm']);
    const low = (re) => { const P = b.surface(b.patch(String(re), re)); let m = Infinity; for (let i = 2; i < P.length; i += 3) m = Math.min(m, P[i]); return m; };
    const wall = low(/^(pelvis|spine|scapula|thigh)/);
    log(`сзади: тело ${cm(wall)}, голова ${cm(low(/^(head|neck)/))}, плечо ${cm(low(/^upper_arm/))}, предплечье ${cm(low(/^(forearm|radius)/))}, кисть ${cm(low(/^(hand|middle|index).*_r/))}`);
    return still(b, log, { levels: { deltoid_lateral: 1, deltoid_anterior: 0.6, deltoid_posterior: 0.8, trapezius_lower: 1, trapezius_middle: 0.8, infraspinatus: 0.7, serratus_anterior: 0.5 }, gear: [{ kind: 'wall', z: round(wall - 0.003), turn: 180, width: 1.7, height: 2.15 }] });
  },

  // На животе, прямые руки над полом разведены в стороны
  's1192': (fig, log) => prone(fig, log, { d: V(-1, 0.1, 0.12), bend: 8, axis: BACK, pole: V(0, 0.8, -1) }, { up: 0.35, levels: { deltoid_posterior: 1, trapezius_middle: 0.8, trapezius_lower: 0.7, rhomboids: 0.6, lower_back: 0.4, gluteal: 0.3 } }),
  // Буква Y: руки вверх и в стороны, большие пальцы вверх
  's1609': (fig, log) => prone(fig, log, { d: V(-0.62, 0.3, 0.8), bend: 6, axis: V(-0.15, -1, 0.3), pole: V(-0.8, 0.1, -0.6) }, { up: 0.35, elevation: 6, protraction: -8, levels: { trapezius_lower: 1, trapezius_middle: 0.8, deltoid_posterior: 0.8, rhomboids: 0.6, infraspinatus: 0.4, lower_back: 0.25 } }),

  // Прямые руки подняты буквой Y
  's1395': (fig, log) => {
    const b = stand(new Body(fig), STAND, log);
    b.fingers.r = b.fingers.l = softHand(fig, [6, 8, 6]);
    girdle(b, { protraction: -4, elevation: 8 });
    both(b, { d: V(-0.68, 0.76, -0.03), bend: 5, axis: V(-0.76, -0.68, -0.1), pole: V(-0.5, -0.5, -0.8) }, log);
    return still(b, log, { levels: { deltoid_lateral: 1, deltoid_anterior: 0.7, deltoid_posterior: 0.5, trapezius_upper: 0.6, trapezius_lower: 0.7, serratus_anterior: 0.5 } });
  },

  // Палка над головой и чуть позади, хват очень широкий, руки прямые
  's1138': (fig, log) => {
    const r = 0.0135, b = stand(new Body(fig, held(fig, 10, log, r)), { ...STAND, neck: 1 }, log);
    girdle(b, { protraction: -6, elevation: 12 });
    const sh = b.joint('upper_arm_r'), half = 0.45, L = 0.57, dz = -0.1, y = sh.y + Math.sqrt(L * L - (half + sh.x) ** 2 - dz * dz), p = V(-half, y, sh.z + dz);
    const h = both(b, { p, axis: OVER, pole: V(-0.6, -0.8, -0.4), wrist: -6, lim: { deviation: [-30, 32] } }, log);
    return still(b, log, { levels: { deltoid_lateral: 1, deltoid_anterior: 0.8, deltoid_posterior: 0.7, trapezius_lower: 0.6, infraspinatus: 0.5, pectoralis_major_clavicular: 0.4 }, tracks: { bar: [round(h.hold.y), round(h.hold.z)] }, gear: [{ kind: 'raisestick', length: 1.5, r }] });
  },

  // Полуприсед: одна рука с канатом наверху, другая внизу, по канатам бегут волны
  's67': (fig, log) => {
    const r = 0.018, b = stand(new Body(fig, held(fig, 6, log, r)), { feet: { x: 0.2, z: 0, yaw: 16 }, hip: 0.74, lean: 28, spine: [0, 0, -1, -1, -1], neck: [-6, -6, -6] }, log), at = (s, x, y, z) => b.joint('upper_arm_' + s).add(V(s === 'r' ? -x : x, y, z));
    girdle(b, { protraction: 8, elevation: 2 }); 
    hold(b, 'r', { p: at('r', 0.02, 0.03, 0.44), axis: V(0, -0.96, -0.28), pole: V(-1, -0.25, 0) }, log);
    hold(b, 'l', { p: at('l', 0.03, -0.42, 0.3), axis: V(0, -0.62, -0.78), pole: V(-0.7, 0, -1) }, log);
    return still(b, log, { grips: 'rl', levels: { deltoid_anterior: 1, deltoid_lateral: 0.7, forearm: 0.7, abs: 0.5, obliques: 0.4, quadriceps: 0.35, gluteal: 0.3, chest: 0.4 }, gear: [{ kind: 'raiseropes', anchor: 2.15, r, high: 1.3, waves: 2 }] });
  },

  // Лента тянет к левой стойке, предплечье развёрнуто наружу
  's265': (fig, log) => rotation(fig, log, { out: 42, side: 1, levels: { infraspinatus: 1, teres_minor: 1, deltoid_posterior: 0.5, supraspinatus: 0.4 } }),
  // Лента тянет к правой стойке, предплечье у живота
  's356': (fig, log) => rotation(fig, log, { out: -42, side: -1, levels: { subscapularis: 1, pectoralis_major_sternocostal: 0.6, pectoralis_major_clavicular: 0.6, latissimus_dorsi: 0.4, teres_major: 0.5, deltoid_anterior: 0.6 } }),

  // Лёжа на левом боку: локоть прижат к боку, предплечье с гантелью поднято
  's1453': (fig, log) => {
    const T = 0.012, b = new Body(fig, held(fig, 6, log));
    b.fingers.l = softHand(fig, [8, 12, 8]);
    b.yaw = -90; b.roll = 90; b.neck = { flexion: 4, side_bend: -3 };
    b.leg.l = { thigh: { flexion: 32, abduction: 0 }, shin: { flexion: 62 }, foot: { dorsiflexion: -18 }, toes: {} };
    b.leg.r = { thigh: { flexion: 38, abduction: 0 }, shin: { flexion: 62 }, foot: { dorsiflexion: -18 }, toes: {} };
    Object.assign(b.arm.l, { protraction: 10, elevation: 6 }); Object.assign(b.arm.r, { protraction: -4, elevation: 0 });
    b.setArm('l', { flexion: 150, abduction: 0, rotation: 0, elbow: 30, supination: -60 });
    const g = (name, re, keep) => b.gap(b.patch(name, re, keep), Y, T) * 1000;
    const low = () => ({ hip: g('hipL', /^(pelvis|thigh.*_l)$/, (p) => p[1] > 0.75), rib: g('ribL', /^(spine|scapula_l|clavicle_l|upper_arm_l)/, (p) => p[1] > 1.1), knee: g('kneeL', /^(thigh|shin).*_l$/, (p) => p[1] < 0.6 && p[1] > 0.3), foot: g('footL', /^(foot|toes)_l$/) });
    for (let i = 0; i < 12; i++) {
      let l = low();
      b.shift.y -= Math.min(l.hip, l.rib) / 1000 + 0.012;
      b.roll += (l.rib - l.hip) * 0.06;
      l = low();
      b.leg.l.thigh.abduction += Math.max(-4, Math.min(4, (l.foot + l.knee) * 0.03));
      const k = b.joint('shin_r').y - b.joint('shin_l').y, f = b.joint('foot_r').y - b.joint('foot_l').y;
      b.leg.r.thigh.abduction += (0.092 - k) * 60;
      b.leg.r.thigh.rotation = (b.leg.r.thigh.rotation ?? 0) + (0.066 - f) * 0;
    }
    log(`на боку, мм над ковриком: ${JSON.stringify(low())}, наклон ${b.roll.toFixed(1)}°, бедро отведено ${b.leg.l.thigh.abduction.toFixed(0)} и ${b.leg.r.thigh.abduction.toFixed(0)}°`);
    const S = b.joint('upper_arm_r'), down = b.joint('thigh_r').sub(S).normalize(), front = V(0, 0, 1).applyQuaternion(b.turn()), u = down.clone().addScaledVector(Y, 0.05).addScaledVector(front, 0.06).normalize(), m = square(u, Y.clone().multiplyScalar(Math.sin(rad(58))).addScaledVector(front, Math.cos(rad(58))));
    b.aim('r', { u, m, bend: 90, twist: 0 });
    for (let i = 0; i < 3; i++) elbowOnly(b, 'r', { u, m, bend: 90, twist: 0, wrist: 0 });
    log(`${b.text()}, голова ${b.joint('head').toArray().map(cm).join(' ')}, левая кисть ${b.joint('hand_l').toArray().map(cm).join(' ')}`);
    return still(b, log, { grips: 'r', levels: only({ infraspinatus: 1, teres_minor: 1, deltoid_posterior: 0.6 }), gear: (f) => [...dumbbells(8, { only: 'r' })(b, f), { kind: 'mat', width: 0.86, length: 2.1, thick: T, z: round(b.joint('upper_arm_l').z - 0.32) }] });
  },

  // Лента вокруг стойки впереди, прямые руки разведены в стороны
  's30': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 10, log, 0.0095)), { ...STAND, lean: -2 }, log);
    girdle(b, { protraction: -14, elevation: -4 });
    const h = both(b, { d: V(-1, 0.0, -0.06), bend: 10, axis: DOWN, pole: V(0, -0.3, -1) }, log), post = { kind: 'post', x: 0, z: 0.85, r: 0.03, height: 1.6 };
    const L = band(b, log, [{ fist: 'r' }, { at: [0, round(h.hold.y), post.z], r: post.r }, { fist: 'l' }]);
    return still(b, log, { grips: 'r', levels: REAR, gear: (f, t) => [post, L.gear(t)] });
  },

  // Левая рука держится за стойку, корпус наклонён от неё, правая рука поднята до высоты плеч
  's509': (fig, log) => {
    const post = { kind: 'post', x: 0.53, z: 0.08, r: 0.026, height: 1.5 }, tilt = 9, b = new Body(fig, held(fig, 8, log)), s = Math.sin(rad(tilt)), feet = { x: 0.1, z: 0, yaw: 8 };
    b.grasp(held(fig, 8, log, post.r + 0.002), ['l']);
    b.roll = -tilt; b.neck = { side_bend: 3 };
    b.hipsAt(V(-0.86 * s + 0.05, 0.86, 0));
    b.steps(feet);
    b.shift.z += b.arch(feet) - b.com().z;
    const legs = b.steps(feet);
    log(`колени ${legs.map((l) => `${l.knee.toFixed(0)}° (${l.miss.toFixed(0)} мм)`).join(' и ')}`);
    girdle(b, { protraction: 2, elevation: 0 });
    hold(b, 'l', { p: V(post.x, 1.16, post.z), axis: DOWN, pole: V(-0.2, -1, -0.5) }, log);
    hold(b, 'r', { ...level(12, 0.0, 0.12), bend: 13 }, log);
    return still(b, log, { grips: 'rl', levels: only(SIDE), gear: (f) => [...dumbbells(8, { only: 'r' })(b, f), post] });
  },

  // Обе гантели подняты вперёд — вторая половина связки
  's1298': (fig, log) => withBells(fig, log, { arm: { ...level(87, 0.0), bend: 10 }, slant: 10, levels: { ...FRONT, deltoid_lateral: 0.9 } }),
  // Гантели на высоте плеч идут из положения «вперёд» в стороны
  's672': (fig, log) => withBells(fig, log, { arm: { ...level(45, 0.0), bend: 10 }, levels: { ...SIDE, deltoid_anterior: 1 } }),

  // Одна гантель стоит на ладонях под верхней головой, прямые руки подняты вперёд
  's689': (fig, log) => {
    const b = stand(new Body(fig), { ...STAND, feet: { ...STAND.feet, x: 0.17 }, hip: 0.862, lean: -2, load: [[0.15, V(0, 1.35, 0.35)]] }, log), C = cup(fig, { spread: 0, curl: [0, 26, 18] }, log), w = V(0, 1, 0.1).normalize(), { q, from } = C.place(w, Z), sh = b.joint('upper_arm_r');
    dress(b, C);
    girdle(b, { protraction: 8, elevation: 0 });
    const p = V(from.x, sh.y + 0.03, sh.z + 0.4);
    p.z = sh.z + Math.sqrt(span(12) ** 2 - (p.x - sh.x) ** 2 - (p.y - sh.y) ** 2);
    const pole = V(-0.5, -1, 0);
    b.aimAt('r', p, pole, 90);
    let r; for (let i = 0; i < 3; i++) r = planted(b, 'r', { p, q, pole, wrist: -10 });
    log(`кисть: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`);
    b.mirror('r', ['arm']);
    return still(b, log, { levels: FRONT, tracks: { bell: C.track(p.clone().sub(from), w) }, gear: [{ kind: 'dumbbell', kg: 12, r: KNURL }] });
  },

  // Спина на наклонной скамье, руки с гантелями подняты перед собой
  's292': (fig, log) => {
    const bench = { ...BENCH, top: 0.43, tilt: 48, width: 0.29, thick: 0.075, back: 0.88, seat: 0.33, rise: 4 };
    const b = onBench(new Body(fig, held(fig, 10, log)), { bench, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.01 }, spine: [-1, -1, 0, 1, 1], feet: { x: 0.17, z: 0.74, yaw: 12 } }, log);
    girdle(b, { protraction: 4, elevation: -2 });
    both(b, { d: V(-0.03, 0.1, 1), bend: 10, axis: V(-1, 0, -0.05), pole: V(-1, -0.4, 0) }, log);
    return still(b, log, { grips: 'r', levels: FRONT, gear: (f) => [...dumbbells(8)(b, f), inclineGear(b, bench, { adjust: true })] });
  },

  // Спиной к нижнему блоку: правая рука с рукоятью поднята вперёд, трос идёт сбоку
  's1465': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 10, log)), { feet: { r: { x: 0.1, z: -0.12, yaw: 10 }, l: { x: 0.11, z: 0.14, yaw: 8 } }, hip: 0.862, lean: 5, spine: 0, neck: -1 }, log);
    onWaist(b, log);
    girdle(b, { protraction: 6, elevation: -2 }, ['r']);
    hold(b, 'r', { d: V(-0.16, -0.02, 1), bend: 12, axis: V(-1, 0, -0.15), pole: V(-1, -0.4, 0) }, log);
    const C = { kind: 'lowcable', x: -0.42, z: -1.0, pulley: 0.2, face: 1, hold: 'handle', r: KNURL };
    return still(b, log, { grips: 'r', levels: only(FRONT), gear: (f) => [lowCable(C)(b, f)] });
  },

  // Спиной к блоку, трос проходит между ног к изогнутой рукояти
  's1085': (fig, log) => {
    const slant = 10, G = { x: 0.221, y: 0.0265, slope: -0.4727 }, b = stand(new Body(fig, { slant }), { feet: { x: 0.24, z: 0.12, yaw: 14 }, hip: 0.83, lean: 6, spine: 0, neck: -1 }, log), sh = b.joint('upper_arm_r'), o = V(0, 1, 0.05).normalize();
    girdle(b, { protraction: 6, elevation: -2 });
    const p = V(-G.x, sh.y - 0.1, sh.z + 0.55), axis = V(-1, 0, 0).addScaledVector(o, G.slope).normalize();
    p.z = sh.z + Math.sqrt(0.585 ** 2 - (p.x - sh.x) ** 2 - (p.y - sh.y) ** 2);
    const h = both(b, { p, axis, pole: V(-1, -0.4, 0), wrist: -4 }, log), c = h.hold.clone().addScaledVector(o, -G.y).setX(0), C = { z: -0.5, pulley: 0.13, face: 1, r: 0.0145 }, wheel = V(0, C.pulley, C.z + 0.107);
    log(`трос на уровне паха: ${cm(lerp(wheel.y, c.y, (b.hips().z - wheel.z) / (c.z - wheel.z)))} см`);
    return still(b, log, { grips: 'r', levels: FRONT, tracks: { ez: seven(c, basis(X, o)) }, gear: [{ kind: 'raiseez', ...C, rope: round(c.distanceTo(wheel) - 0.6) }] });
  },

  // Стоя на середине ленты, концы в кулаках, прямые руки подняты вперёд
  's1651': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 10, log, 0.0095)), { ...STAND, feet: { ...STAND.feet, y: 0.004 }, lean: -1 }, log);
    girdle(b, { protraction: 5, elevation: -2 });
    both(b, { ...level(88, -0.02), bend: 10 }, log);
    const z = round(b.joint('foot_r').z + 0.05), L = band(b, log, [{ fist: 'r' }, { at: [-0.125, 0.0005, z], half: 0.05 }, { at: [0.125, 0.0005, z], half: 0.05 }, { fist: 'l' }]);
    return still(b, log, { grips: 'r', levels: FRONT, gear: (f, t) => [L.gear(t)] });
  },

  // Грудью на наклонной скамье, руки с гантелями разведены в стороны
  's1075': (fig, log) => {
    const b = new Body(fig, held(fig, 8, log));
    girdle(b, { protraction: 10, elevation: 2 });
    b.setArms({ flexion: 45, abduction: 6, elbow: 10, supination: -10 });
    const B = proneBench(b, { tilt: 38 }, log);
    girdle(b, { protraction: -10, elevation: -2 });
    both(b, { d: V(-1, 0.02, 0.05), bend: 15, axis: B.d.clone().negate(), pole: B.n.clone().addScaledVector(X, 0) }, log);
    return still(b, log, { grips: 'r', levels: REAR, gear: (f) => [...dumbbells(8)(b, f), B.gear] });
  },

  // Почти горизонтальная скамья, работает одна рука, другая свободно висит
  's231': (fig, log) => {
    const b = new Body(fig, held(fig, 8, log));
    girdle(b, { protraction: 8, elevation: 2 });
    b.setArms({ flexion: 45, abduction: 6, elbow: 10, supination: -10 });
    const B = proneBench(b, { tilt: 23, over: 0.02, sink: 0.01 }, log);
    Object.assign(b.arm.r, { protraction: -10, elevation: -2 });
    hold(b, 'r', { d: V(-1, 0.03, 0.02), bend: 9, axis: B.d.clone().negate(), pole: B.n }, log);
    b.fingers.l = softHand(fig, [16, 22, 14]);
    hold(b, 'l', { d: V(-0.1, -1, 0.12), bend: 32, axis: V(-0.3, 0, -1), pole: V(-1, 0, -0.6) }, log);
    return still(b, log, { grips: 'r', levels: only(REAR), gear: (f) => [...dumbbells(8, { only: 'r' })(b, f), B.gear] });
  },

  // Корпус почти параллелен полу, левая ладонь на бедре, трос от нижнего блока слева проходит под грудью
  's81': (fig, log) => {
    const b = new Body(fig, held(fig, 10, log)), T = bent(b, { lean: 66, hip: 0.79, x: 0.17, mass: 0.03 }, log);
    girdle(b, { protraction: 2, elevation: 0 }, ['l']);
    onThigh(b, 'l', { k: 0.78, up: V(0, 0.6, 1), pole: V(1, 0.1, -0.3), slant: 0 }, log);
    girdle(b, { protraction: -10, elevation: -2 }, ['r']);
    const h = hold(b, 'r', { d: V(-1, -0.04, 0.06), bend: 14, axis: T.head.clone().negate(), pole: V(0, 1, -0.4) }, log);
    return sideCable(b, log, { far: 1.12, z: h.hold.z, pulley: 0.2, levels: only(REAR) });
  },

  // Левым боком к блоку на высоте плеч: рука уходит в сторону и чуть назад
  's1582': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 12, log)), { ...STAND, lean: 1 }, log);
    onWaist(b, log);
    girdle(b, { protraction: -12, elevation: -3 }, ['r']);
    hold(b, 'r', { d: V(-1, -0.02, 0.1), bend: 16, axis: V(0.0, -1, 0), pole: V(0, 0, -1) }, log);
    return sideCable(b, log, { far: 1.15, z: 0.66, pulley: 1.36, levels: only(REAR) });
  },

  // Наклон, локти в стороны до уровня спины, гантели под ними
  's1201': (fig, log) => {
    const b = new Body(fig, held(fig, 8, log));
    bent(b, { lean: 68, mass: 0.2 }, log);
    girdle(b, { protraction: -12, elevation: -2 });
    const u = V(-1, 0.04, 0.0).normalize(), how = { u, m: square(u, DOWN), bend: 86, twist: -90, axis: OVER, wrist: 0 };
    b.aim('r', how); for (let i = 0; i < 3; i++) elbowOnly(b, 'r', how);
    b.mirror('r', ['arm']);
    log(b.text());
    return still(b, log, { grips: 'r', levels: { ...REAR, biceps: 0.35, erector_spinae: 0.35 }, gear: bells(12)(b) });
  },
  // То же со штангой широким хватом
  's55': (fig, log) => {
    const b = new Body(fig, { slant: 8 });
    bent(b, { lean: 72, hip: 0.78, mass: 0.35 }, log);
    girdle(b, { protraction: -12, elevation: -2 });
    const u = V(-1, 0.02, 0.0).normalize(), how = { u, m: square(u, DOWN), bend: 84, twist: -90, axis: OVER, half: 0.45, wrist: 0 };
    b.aim('r', how); for (let i = 0; i < 4; i++) elbowOnly(b, 'r', { ...how, half: i ? 0.45 : null });
    b.mirror('r', ['arm']);
    const h = b.hand('r');
    log(`гриф ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ${b.text()}`);
    return still(b, log, { levels: { ...REAR, biceps: 0.35, latissimus_dorsi: 0.35, erector_spinae: 0.4 }, tracks: { bar: [round(h.hold.y), round(h.hold.z)] }, gear: [{ kind: 'barbell', plates: [10] }] });
  },

  // Планка на прямых руках, левая ладонь на правом плече
  's1146': (fig, log) => {
    const H = openHand(fig, { spread: 5 }, log), hand = { ...H, q: H.turn(Y, V(-0.1, 0, 1)) }, s = setup(fig, log, { hand, width: 0.15, tuck: 40, scapula: [-13, 6], feet: (b) => onToes(b, { floor: 0.012, x: 0.19 }) }), { b } = s;
    s.body(1, s.high); s.arms(1);
    b.shift.x -= 0.03; // вес над опорной ладонью
    b.steps && s.legs.put(1, s.high);
    planted(b, 'r', { p: s.p, q: s.q, pole: s.poles[1], wrist: -70 });
    const S = b.joint('upper_arm_r'), down = b.joint('thigh_r').sub(S).normalize(), to = S.clone().add(V(-0.03, -0.055, 0.01)), pole = V(0.7, -0.5, -0.5);
    b.setArm('l', { flexion: 80, abduction: -10, elbow: 120, supination: -60 });
    Object.assign(b.arm.l, { protraction: 12, elevation: 0 });
    const T = lay(b, 'l', { host: /^(upper_arm|scapula|clavicle|spine)(_ease\d)?(_r)?$/, hold: 'upper_arm_r', to, n: V(-0.35, -1, 0.1), dir: V(-1, 0.25, 0.3), pole, wrist: 5, spread: 0, thumb: [4, 10, 8], flex: [16, 18] }, log);
    const r = touch(b, 'l', T, { pole, iters: 80 });
    log(`касание: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text('l')}`);
    return still(b, log, { levels: { deltoid_anterior: 1, deltoid_lateral: 0.7, abs: 0.9, obliques: 0.8, serratus_anterior: 0.6, triceps: 0.4, gluteal: 0.35 }, gear: [mat(b, { from: s.legs.back })] });
  },

  // На ладонях и подушечках стоп, колени над полом: правая ладонь и левая стопа впереди
  's889': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }, log), hip = V(0, 0.6, -0.42), feet = { r: { x: 0.13, z: -0.92, heel: 62, yaw: 4 }, l: { x: 0.13, z: -0.56, heel: 50, yaw: 6 } };
    dress(b, H);
    b.spine = { flexion: [0, 1, 1, 0, 0] }; b.neck = { flexion: [-8, -8, -8] };
    girdle(b, { protraction: 6, elevation: 0 });
    b.pitch = 99; b.hipsAt(hip);
    const L = SIDES.map((s) => b.step(s, { ...feet[s], pole: V(s === 'r' ? -0.25 : 0.25, -0.6, 1) }));
    log(`колени ${L.map((l) => `${l.knee.toFixed(0)}° (${l.miss.toFixed(0)})`).join(' и ')} на высоте ${cm(b.joint('shin_r').y)} и ${cm(b.joint('shin_l').y)}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
    for (const s of SIDES) {
      const k = s === 'r' ? -1 : 1, sh = b.joint('upper_arm_' + s), p = V(k * 0.18, H.lift - 0.002, sh.z + (s === 'r' ? 0.17 : -0.16)), q = H.turn(Y, V(-0.08, 0, 1)), pole = V(k * 0.6, 0.1, -1);
      b.aimAt(s, p, pole, -60);
      let r; for (let i = 0; i < 3; i++) r = planted(b, s, { p, q: s === 'r' ? q : flipQ(q), pole, wrist: -70 });
      log(`рука ${s}: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text(s)}`);
    }
    return still(b, log, { levels: { deltoid_anterior: 1, triceps: 0.6, chest: 0.5, abs: 0.7, obliques: 0.4, quadriceps: 0.45, gluteal: 0.3, calves: 0.3, serratus_anterior: 0.5 } });
  },

  // Без веса: плечи подняты к ушам, руки висят
  's1024': (fig, log) => {
    const b = new Girdle(fig);
    b.fingers.r = b.fingers.l = softHand(fig);
    stand(b, { ...STAND, neck: [-1, 0, 0] }, log);
    b.girdle({}, { elevation: 25, upward: 10, protraction: -10 }, 1);
    both(b, { d: V(-0.15, -1, 0.05), bend: 7, axis: V(-0.25, 0, -1), pole: V(-0.5, 0, -1) }, log);
    return still(b, log, { levels: { trapezius_upper: 1, levator_scapulae: 0.7, trapezius_middle: 0.45, rhomboids: 0.3 } });
  },
};
