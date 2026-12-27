// Плечи и верх спины: растяжка с перекладиной за спиной, слипер-стретч на боку, тяга локтей к рёбрам лёжа на животе.
import { V, lerp, rad } from './kit.mjs';
import { Body, Y, along, at, cm, elbowTo } from './body.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { dress, openHand } from './hands.mjs';
import { minimize } from './solve.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { chestLift } from './posterior2-prone.mjs';
import { fromTop, longHand } from './situps-floor.mjs';
import { matGear } from './supine.mjs';
import { lay, touch } from './stretch-touch.mjs';
import { breath, hold } from './stretch-pose.mjs';
import { F, touches } from './yoga-floor.mjs';
import { reflect } from './calves3-skater.mjs';

const UPPER = 0.2708;
const say = (p) => p.toArray().map(cm).join(' ');
/** На сколько участок up выше участка low над одним и тем же местом коврика, м (минус — они заходят друг в друга). */
function above(b, up, low, w = b.world(), cell = 0.012) {
  const A = b.surface(low, w), P = b.surface(up, w), top = new Map(), key = (x, z) => Math.round(x / cell) * 4096 + Math.round(z / cell);
  for (let i = 0; i < A.length; i += 3) { const k = key(A[i], A[i + 2]); if (!(top.get(k) > A[i + 1])) top.set(k, A[i + 1]); }
  let gap = 1;
  for (let i = 0; i < P.length; i += 3) { const h = top.get(key(P[i], P[i + 2])); if (h !== undefined) gap = Math.min(gap, P[i + 1] - h); }
  return gap;
}

/**
 * Перекладина за спиной на высоте таза, руки прямые: колени сгибаются, вес тела тянет плечи вниз и вперёд.
 * u: 1 — самое глубокое положение, 0 — человек встал и отшагнул плечами назад, локти чуть согнуты.
 */
export function behindBar(fig, log) {
  const R = 0.016, BAR = { kind: 'lowbar', height: 0.92, z: -0.385, half: 0.6, r: R }, P = V(-0.25, BAR.height, BAR.z), FEET = { x: 0.13, z: 0.0, yaw: 9 }, pole = V(-0.45, 0.6, -0.7), AXIS = V(-1, 0, 0);
  const { grip, offset } = gripFor(fig, R, 0), b = new Body(fig, { grip, offset });
  const LOW = { lean: 18, hip: 0.735, z: 0.022, spine: [-1, -1, -2, -2, -1], neck: [-3, -3, -2], girdle: [-10, -5] }, UP = { lean: 3, hip: 0.868, z: -0.03, spine: [0, 0, 0, 0, 0], neck: [0, 0, 0], girdle: [-4, 0] };
  const pose = (u, t = 9, iters = 40) => {
    const mix = (k) => (Array.isArray(LOW[k]) ? LOW[k].map((v, i) => lerp(UP[k][i], v, u)) : lerp(UP[k], LOW[k], u)), air = -0.4 * breath(t), [protraction, elevation] = mix('girdle');
    b.pitch = mix('lean'); b.spine = { flexion: mix('spine').map((v, i) => v + (i > 2 ? air : 0)) }; b.neck = { flexion: mix('neck') };
    b.hipsAt(V(0, mix('hip'), mix('z')));
    const legs = b.steps(FEET);
    Object.assign(b.arm.r, { protraction, elevation });
    const r = b.reach('r', (h) => [at(h.hold, P), along(h.dir, AXIS, 10), elbowTo(h, pole, 60)], { iters, wrist: 0, lim: { hand: [-40, 40] } });
    b.mirror('r', ['arm']);
    return { legs, r, at: { r: P } };
  };
  pose(1); b.aimAt('r', P.clone().add(V(0, 0.03, 0.07)), pole, -80);
  for (const u of [1, 1, 0.75, 0.5, 0.25, 0]) {
    const { legs, r } = pose(u, 9, 200), h = b.hand('r'), up = h.elbow.clone().sub(h.shoulder), back = Math.atan2(-up.z, -up.y) * 180 / Math.PI;
    log(`u ${u}: колени ${legs[0].knee.toFixed(0)}° (мимо ${legs[0].miss.toFixed(1)}), таз ${say(b.hips())}, плечо ${say(h.shoulder)}, локоть ${say(h.elbow)}, центр тяжести z ${cm(b.com().z)}, плечо от отвеса назад ${back.toFixed(0)}°, к корпусу ${(back - b.pitch - b.spine.flexion.reduce((s, v) => s + v, 0)).toFixed(0)}°, ошибка ${r.error.toFixed(1)}, ладонь ${h.palm.toArray().map((v) => v.toFixed(2)).join(' ')}, ${b.text()}`);
  }
  return cycle(b, log, {
    rhythm: hold(1.8, 2.0), pose: (u, t) => pose(u, t), grips: 'r', gear: () => [BAR],
    levels: { deltoid_anterior: 1, deltoid_lateral: 0.5, pectoralis_major_clavicular: 0.6, biceps_brachii_long: 0.4, biceps_brachii_short: 0.4 },
  });
}

/**
 * Лёжа на левом боку лицом к −x, головой к +z: ноги согнуты одна на другой, голова на подушке, нижняя рука вынесена вперёд, локоть стоит на коврике.
 * under(u) — на сколько предплечье опущено к ступням (0…1), trunk — корпус и шея (air — вдох, °).
 */
function onSide(fig, log) {
  const b = new Body(fig), H = longHand(fig), BACK = 0.2, turn = [6, 8, 10, 11, 11], THIGH = 62, KNEE = 86, PILLOW = F + 0.15;
  b.yaw = -90; b.roll = 90;
  dress(b, H);
  // ноги согнуты и лежат одна на другой
  const hip = b.patch('hip_l', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.08 && p[1] > 0.7), part = (s) => ({ knee: b.patch('knee_' + s, new RegExp(`^(thigh|shin)(_ease\\d)?_${s}`), (p) => p[1] > 0.38 && p[1] < 0.6), foot: b.patch('foot_' + s, new RegExp(`^(foot|toes|shin)(_ease\\d)?_${s}`), (p) => p[1] < 0.25) });
  const low = part('l'), up = part('r'), lower = b.patch('leg_l', /^(thigh|shin|foot|toes)(_ease\d)?_l/), one = (abduction, rotation) => ({ thigh: { flexion: THIGH, abduction, rotation }, shin: { flexion: KNEE }, foot: { dorsiflexion: -22 }, toes: {} });
  const legs = (x) => { b.leg.l = one(x[0], x[1]); b.leg.r = one(x[2], x[3]); };
  let x = [0, 0, -8, 0];
  legs(x); b.rest(hip, Y, F, 0.008);
  for (let i = 0; i < 3; i++) {
    x = [...minimize(x.slice(0, 2), (v) => { legs([...v, x[2], x[3]]); const w = b.world(); return [(b.gap(low.knee, Y, F, w) + 0.003) * 1000, (b.gap(low.foot, Y, F, w) + 0.002) * 1000]; }, [[-30, 30], [-40, 40]], { h: 0.05, iters: 30 }).x, x[2], x[3]];
    legs(x); b.rest(hip, Y, F, 0.008);
  }
  x = [x[0], x[1], ...minimize([-18, -4], (v) => { legs([x[0], x[1], ...v]); const w = b.world(); return [(above(b, up.knee, lower, w) + 0.003) * 1000, (above(b, up.foot, lower, w) + 0.002) * 1000]; }, [[-45, 10], [-40, 40]], { h: 0.05, iters: 30 }).x];
  legs(x);
  b.hipsAt(V(0.12, b.hips().y, 0));
  // корпус чуть откинут назад: часть веса на лопатке; голова на подушке
  const side = b.patch('side_l', /^(spine|scapula|clavicle|upper_arm)(_\d\d)?(_ease\d)?(_l)?$/, (p) => p[1] > 1.2 && p[1] < 1.42 && p[0] > -0.13), head = b.patch('skull', /^head/);
  const bisect = (f, lo, hi) => { for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return (lo + hi) / 2; };
  let lean = 0, nod = 0;
  const trunk = (air = 0) => { b.spine = { flexion: [1, 2, 2, 1 + air, air], rotation: turn.map((v) => -v * BACK), side_bend: lean }; b.neck = { flexion: [4, 4, 3], rotation: 4, side_bend: nod }; };
  Object.assign(b.arm.l, { protraction: 5, elevation: -2 }); Object.assign(b.arm.r, { protraction: 14, elevation: -2 });
  b.setArm('l', { flexion: 88, abduction: 0, rotation: 0, elbow: 90, supination: -90 });
  for (let i = 0; i < 2; i++) {
    lean = bisect((v) => { lean = v; trunk(); return b.gap(side, Y, F) + 0.008; }, 4, -9); trunk();
    nod = bisect((v) => { nod = v; trunk(); return b.gap(head, Y, PILLOW) + 0.01; }, 14, -14); trunk();
  }
  { const w = b.world(); log(`на боку: ноги ${x.map((v) => v.toFixed(1)).join(' ')}; над ковриком, мм: бедро ${(b.gap(hip, Y, F, w) * 1000).toFixed(0)}, колено ${(b.gap(low.knee, Y, F, w) * 1000).toFixed(0)}, стопа ${(b.gap(low.foot, Y, F, w) * 1000).toFixed(0)}, плечо ${(b.gap(side, Y, F, w) * 1000).toFixed(0)}; между коленями ${(above(b, up.knee, lower, w) * 1000).toFixed(0)}, между стопами ${(above(b, up.foot, lower, w) * 1000).toFixed(0)}, спина вбок ${lean.toFixed(1)}°, шея вбок ${nod.toFixed(1)}°, плечи ${say(b.joint('upper_arm_l'))} | ${say(b.joint('upper_arm_r'))}`); }
  // нижняя рука: плечо вперёд, локоть на коврике; turnIn — на сколько предплечье опущено от отвеса к ступням
  const TURN = [35, 72], elbow = b.patch('локоть l', /^(upper_arm|forearm)(_ease\d)?_l$/, (p) => p[1] > 0.98 && p[1] < 1.12);
  let ey = F + 0.045;
  const under = (u) => {
    const a = rad(lerp(TURN[0], TURN[1], u)), sh = b.joint('upper_arm_l'), d = Math.asin((ey - sh.y) / UPPER);
    for (let i = 0; i < 2; i++) b.aim('l', { u: V(-Math.cos(d), Math.sin(d), 0), m: V(0, Math.cos(a), -Math.sin(a)), bend: 90, twist: 0 });
    Object.assign(b.arm.l, { hand: 10, deviation: 0 });
  };
  for (let i = 0; i < 6; i++) { under(0.5); ey -= b.gap(elbow, Y, F) + 0.005; }
  return { b, trunk, under, PILLOW };
}

/**
 * Слипер-стретч: лёжа на боку, другая ладонь мягко опускает предплечье нижней руки к полу, локоть остаётся на месте.
 * Считается на левом боку, а в кадр идёт отражение: работает правая рука.
 */
export function sleeper(fig, log) {
  const { b, trunk, under, PILLOW } = onSide(fig, log);
  // верхняя ладонь лежит на тыльной стороне запястья, пальцы наискось обхватывают предплечье; дальше кисть едет вместе с ним
  trunk(); under(1);
  /** Локоть верхней руки — над животом: turn отсчитывается вокруг линии «плечо — кисть» от направления к ступням. */
  const pole = (u, p) => { const w = p.clone().sub(b.joint('upper_arm_r')).normalize(), e = V(0, 0, -1).addScaledVector(w, w.z).normalize(), a = rad(lerp(-18, 8, u)); return e.clone().multiplyScalar(Math.cos(a)).addScaledVector(w.clone().cross(e), Math.sin(a)); };
  const h = b.hand('l'), f = h.wrist.clone().sub(h.elbow).normalize(), back = h.palm.clone().negate().addScaledVector(f, h.palm.dot(f)).normalize().applyAxisAngle(f, rad(-15));
  const dir = V(-1, 0, 0).addScaledVector(back, back.x).normalize().applyAxisAngle(back, rad(58)), to = h.wrist.clone().addScaledVector(f, 0.02).addScaledVector(back, 0.022);
  const held = lay(b, 'r', { host: /^(forearm|radius|hand)(_ease\d)?_l$/, hold: 'radius_l', to, n: back, dir, pole: pole(1, to.clone().addScaledVector(dir, -0.08)), wrist: -10, twist: -30, flex: [30, 34], thumb: [0, 25, 12], near: [0.6, 0.5, 0.5], tries: [0], lim: { deviation: [-14, 16], hand: [-50, 40] } }, log);
  let mirrored = false;
  const pose = (u, t = 9, iters = 40) => {
    if (mirrored) reflect(b);
    trunk(-0.5 * breath(t)); under(u);
    const r = touch(b, 'r', held, { pole: pole(u, held.follow().p), iters, wrist: -10 });
    reflect(b); mirrored = true;
    return r;
  };
  for (const u of [1, 0.5, 0, 0.5, 1]) { const r = pose(u, 9, 120), k = b.hand('r'), c = b.hand('l'); log(`u ${u}: локоть ${say(k.elbow)}, запястье ${say(k.wrist)}, ладонь смотрит ${k.palm.toArray().map((v) => v.toFixed(2)).join(' ')}; верхняя рука: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, локоть ${say(c.elbow)}, кисть ${say(c.wrist)}, ${b.text('l')} | ${b.text('r')}`); }
  touches(b, log, 'слипер');
  const P = b.joint('head');
  return cycle(b, log, {
    rhythm: hold(2, 2.2), pose: (u, t) => { pose(u, t); }, levels: { 'infraspinatus@r': 1, 'teres_minor@r': 1, 'deltoid_posterior@r': 0.8 },
    gear: () => [matGear(0.06, { length: 1.85, width: 1.15 }), { kind: 'pillow', top: PILLOW, base: F, at: [Math.round((P.x) * 100) / 100, Math.round((P.z + 0.145) * 100) / 100], size: [0.36, 0.28] }],
  });
}

/**
 * Лёжа на животе, грудь чуть поднята: прямые руки впереди над полом, потом локти идут к рёбрам и лопатки сводятся.
 * u: 1 — локти у рёбер, 0 — руки вытянуты.
 */
export function pronePull(fig, log) {
  const b = new Body(fig), H = openHand(fig, LOOSE);
  dress(b, H);
  const body = chestLift(b, { low: { spine: [0, 1, 3, 5, 6], protraction: 4, elevation: 6 }, up: { pitch: 88, spine: [-2, -3, -4, -3, -2], neck: [-2, -2, -2], protraction: 0, elevation: 0 } }, log);
  const ARMS = { out: [7, 141], fore: [4, 16], rise: [9, 12], level: [9, 3], protraction: [4, -15], elevation: [12, -7] };
  const pose = (u) => {
    const g = (k) => lerp(ARMS[k][0], ARMS[k][1], u), [o, f, e, l] = ['out', 'fore', 'rise', 'level'].map((k) => rad(g(k)));
    body(lerp(0.84, 1, u));
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: g('protraction'), elevation: g('elevation') });
    const d = V(-Math.sin(o) * Math.cos(e), Math.sin(e), Math.cos(o) * Math.cos(e)), fore = V(-Math.sin(f) * Math.cos(l), Math.sin(l), Math.cos(f) * Math.cos(l)), bend = d.angleTo(fore) * 180 / Math.PI;
    for (let i = 0; i < 2; i++) b.aim('r', { u: d, m: V(Math.cos(o), 0, Math.sin(o)), bend, twist: 0 });
    Object.assign(b.arm.r, { hand: 0, deviation: 0 });
    const real = b.hand('r'), way = real.wrist.clone().sub(real.elbow).normalize(), tilt = b.plant('r', H.turn(Y, way));
    b.mirror('r', ['arm']);
    return { bend, tilt };
  };
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { const { bend, tilt } = pose(u), h = b.hand('r'); log(`u ${u}: плечо ${say(h.shoulder)}, локоть ${say(h.elbow)}, запястье ${say(h.wrist)}, сгиб ${bend.toFixed(0)}°, доворот ${tilt.toFixed(0)}°, рука над ковриком ${cm(b.gap(b.patch('рука', /^(forearm|radius|hand|index|middle|ring|little|thumb).*_r$/), Y, F))} см`); }
  touches(b, log, 'на животе');
  return cycle(b, log, {
    rhythm: fromTop(0.9, 1.9, 0.3, 1.6), pose: (u) => { pose(u); }, gear: () => [{ kind: 'mat', width: 0.74, length: 2.3, thick: F, z: 0.12 }],
    levels: { rhomboids: 1, trapezius_middle: 1, deltoid_posterior: 0.9, trapezius_lower: 0.7, latissimus_dorsi: 0.5, infraspinatus: 0.4, erector_spinae: 0.4 },
  });
}
