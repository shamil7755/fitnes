// Неподвижные картинки: мобильность суставов и массаж роллом и мячом. Помощники — lib/still-mobility.mjs, снаряды — src/body/gear/stills/mobility.ts.
import * as THREE from 'three';
import { V, rad, round } from './lib/kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo, flip, flipQ, sign } from './lib/body.mjs';
import { sit, stand } from './lib/base.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { gripFor } from './lib/grip.mjs';
import { skull } from './lib/neck-skull.mjs';
import { lock, onHead, onLap } from './lib/neck3.mjs';
import { tangent } from './lib/neck-hands.mjs';
import { freeze, frameAt } from './lib/still.mjs';
import { crossArms, LOOSE } from './lib/posterior-arms.mjs';
import { MAT, armSpan, flatLeg, footTurn, palmDown, props, touches } from './lib/yoga-floor.mjs';
import { moves as pilates2 } from './pilates2.mjs';
import { arr, ballGap, hang, hold, limb, lows, onOne, palm, rollTo, say, still, Skin } from './lib/still-mobility.mjs';

const CHAIR = { top: 0.45, half: 0.21, from: -0.25, to: 0.17, thick: 0.034, back: 0.86 }, chair = { kind: 'mobchair', at: [0, 0, 0], ...CHAIR };
const onChair = (b, log, more = {}) => sit(b, { top: CHAIR.top, feet: { x: 0.16, z: 0.42, yaw: 10 }, seat: [CHAIR.from, CHAIR.to], ...more }, log);
const RAIL = { r: 0.019, y: 1.0 };
/** Руки в замке на затылке, локти в стороны. */
function nape(b, log, pole, girdle = { elevation: 6, protraction: -2 }) {
  const S = skull(b.fig), H = lock(b.fig, S, {}, log);
  for (const s of SIDES) onHead(b, S, s, { held: H[s], pole, wrist: -10, girdle }, log).start(1);
  for (const s of SIDES) log(`рука ${s}: локоть ${say(b.joint('forearm_' + s))}, ${b.text(s)}`);
}

export const moves = {
  // Стоя, правая рука вверх, корпус наклонён влево
  's100644': (fig, log) => {
    const b = new Body(fig), feet = { x: 0.17, z: 0, yaw: 9 };
    b.pelvis = { side_bend: 3 };
    b.spine = { side_bend: [5, 7, 7, 7, 5], flexion: 0 }; b.neck = { side_bend: 4, flexion: 0 };
    b.arm.r.elevation = 8;
    b.hipsAt(V(-0.05, 0.86, 0));
    for (let i = 0; i < 8; i++) { b.steps(feet); const c = b.com(); b.shift.x += 0.02 - c.x; b.shift.z += b.arch(feet) - c.z; }
    log(`ноги: ${b.steps(feet).map((l) => `${l.knee.toFixed(0)}°/${l.miss.toFixed(0)}`).join(' ')}`);
    const a = rad(218), g = rad(82);
    b.fingers.r = openHand(fig, { spread: 1, curl: [12, 16, 12] }).fingers;
    for (let i = 0; i < 2; i++) b.aim('r', { u: V(-Math.sin(a), -Math.cos(a), 0.03), m: V(-Math.cos(a) * Math.sin(g), Math.sin(a) * Math.sin(g), Math.cos(g)), bend: 20, twist: 50 });
    b.arm.r.hand = 5;
    hang(b, 'l', { out: 0.05, fwd: 0.04 });
    return still(b, log, { levels: { 'obliques@r': 1, 'latissimus_dorsi@r': 1, 'quadratus_lumborum@r': 0.8, 'serratus_anterior@r': 0.5, 'intercostals@r': 0.5 } });
  },

  // Руки за спиной в замке: правая сверху, левая снизу, согнутые пальцы держатся друг за друга
  's100646': (fig, log) => {
    const b = new Body(fig);
    stand(b, { feet: { x: 0.11, z: 0, yaw: 9 }, hip: 0.872, neck: 2 }, log);
    const hook = { spread: -6, curl: [34, 74, 42], thumb: { thumb_01: { flexion: 0, abduction: 6, rotation: 0 }, thumb_02: { flexion: 14 }, thumb_03: { flexion: 14 } } }, H = openHand(fig, hook, log);
    dress(b, H);
    Object.assign(b.arm.r, { elevation: 10, protraction: -4 }); Object.assign(b.arm.l, { elevation: -2, protraction: -8 });
    // сколько от участка до спины вдоль z: спина — карта самых дальних назад точек
    const spine = fig.select(/^(spine|scapula|pelvis|clavicle)/, (p, n) => n[2] < 0 && Math.abs(p[0]) < 0.17), key = (x, y) => `${Math.round(x / 0.014)},${Math.round(y / 0.014)}`;
    const toBack = (part) => { const w = b.world(), S = fig.surface(w, spine).P, Q = fig.surface(w, part).P, map = new Map(); let m = 9; for (let i = 0; i < S.length; i += 3) { const k = key(S[i], S[i + 1]); map.set(k, Math.min(map.get(k) ?? 9, S[i + 2])); } for (let i = 0; i < Q.length; i += 3) { const z = map.get(key(Q[i], Q[i + 1])); if (z !== undefined) m = Math.min(m, z - Q[i + 2]); } return m * 1000; };
    const mine = fig.select(/^(hand|index|middle|ring|little|thumb)\w*_l$/), other = fig.select(/^(hand|index|middle|ring|little|thumb)\w*_r$/);
    const C = V(0.005, 1.29, 0), a = V(0.68, -0.733, 0), low = { z: -0.13 }, up = { z: -0.17 }, far = 0.105, poleR = V(-0.8, 1, 0.3), poleL = V(0.4, -1, -0.4);
    const qR = H.turn(V(0, -0.04, -1), a), qL = flipQ(H.turn(V(0, 0.08, 1), flip(a.clone().negate()))), pR = () => C.clone().addScaledVector(a, -far).setZ(up.z), pL = () => C.clone().addScaledVector(a, far).setZ(low.z);
    const place = () => [planted(b, 'r', { p: pR(), q: qR, pole: poleR, wrist: 0, k: 40, turnTo: 14 }, { iters: 80 }), planted(b, 'l', { p: pL(), q: qL, pole: poleL, wrist: 0, k: 60 }, { iters: 80 })];
    b.setArm('l', { flexion: -25, abduction: 20, rotation: -60, elbow: 90, supination: -80 });
    b.aimAt('l', pL(), poleL, -90);
    b.aimAt('r', pR(), poleR, 0); b.arm.r.supination = -10;
    let r;
    for (let i = 0; i < 6; i++) { r = place(); low.z -= (0 - toBack(mine)) / 1000; up.z = low.z - 0.13; }
    log(`замок: z ${cm(low.z)} ${cm(up.z)}, до спины ${toBack(mine).toFixed(1)} мм и ${toBack(other).toFixed(1)}, доворот ${r.map((e) => e.tilt.toFixed(0)).join(' ')}, ошибка ${r.map((e) => e.error.toFixed(1)).join(' ')}; ${b.text('r')} | ${b.text('l')}; локти ${say(b.joint('forearm_r'))}, ${say(b.joint('forearm_l'))}`);
    log(`кисть к кисти ${new Skin(fig.surface(b.world(), mine)).low(b.surface(other)).toFixed(1)} мм`);
    return still(b, log, { levels: { 'triceps@r': 1, 'latissimus_dorsi@r': 0.7, 'teres_major@r': 0.7, 'deltoid_anterior@l': 1, 'chest@l': 0.6, 'infraspinatus@l': 0.6 } });
  },

  // Пальцы на затылке, локти разведены и идут вверх-назад
  's100614': (fig, log) => {
    const b = new Body(fig);
    stand(b, { feet: { x: 0.13, z: 0, yaw: 9 }, hip: 0.872, spine: [0, 0, 0, -1, -2], neck: 1 }, log);
    nape(b, log, V(-1, 0.55, -0.25), { elevation: 14, protraction: -8 });
    return still(b, log, { levels: { trapezius: 1, rhomboids: 0.8, deltoid_lateral: 0.8, deltoid_posterior: 0.7, deltoid_anterior: 0.5, serratus_anterior: 0.4 } });
  },

  // Сидя на стуле, руки за головой, корпус наклонён влево
  's100653': (fig, log) => {
    const b = new Body(fig);
    b.spine = { side_bend: [6, 7, 7, 6, 4] }; b.neck = { side_bend: 2 };
    onChair(b, log, { spine: 0, neck: 1 });
    nape(b, log, V(-1, 0.1, -0.1));
    return still(b, log, { levels: { 'obliques@r': 1, 'obliques@l': 0.6, 'quadratus_lumborum@r': 0.8, 'latissimus_dorsi@r': 0.6 }, gear: [chair] });
  },

  // Сидя на стуле, спина округлена, ладони на коленях
  's100654': (fig, log) => {
    const b = new Body(fig);
    onChair(b, log, { z: 0.0, lean: -14, spine: [9, 11, 12, 11, 9], neck: [13, 12, 9], feet: { x: 0.13, z: 0.42, yaw: 8 } });
    for (const s of SIDES) onLap(b, s, { t: 0.8, turn: 0.15, pole: V(-1, 0.1, -0.5), side: 0, girdle: { protraction: 14, elevation: 2 } }, log).start(1);
    for (const s of SIDES) log(`рука ${s}: ${say(b.joint('hand_' + s))}, ${b.text(s)}`);
    return still(b, log, { levels: { erector_spinae: 1, trapezius: 0.7, rhomboids: 0.7, splenius: 0.5, abs: 0.4 }, gear: [chair] });
  },

  // Стоит на левой ноге, левая рука на поручне сбоку, правое колено поднято и отведено наружу
  's100618': (fig, log) => {
    const b = new Body(fig);
    onOne(b, 'l', { x: 0.05, z: 0, yaw: 5 }, () => limb(b, 'r', { thigh: V(-0.62, -0.08, 0.78), shin: V(0.06, -1, -0.08), toe: V(-0.6, -0.35, 0.8) }), { over: 0.01 }, log);
    const rail = side(fig, b, log);
    hang(b, 'r', { out: 0.3, fwd: -0.12, bend: 20 });
    return still(b, log, { levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.8, 'quadriceps@r': 0.8, 'abductors@r': 0.5, 'iliacus@r': 0.8, 'psoas_major@r': 0.8, 'tensor_fasciae_latae@r': 0.8, 'gluteus_medius@l': 0.4 }, gear: [rail] });
  },

  // Боком к опоре: прямая правая нога идёт вперёд
  's100642': (fig, log) => {
    const b = new Body(fig);
    onOne(b, 'l', { x: 0.05, z: 0, yaw: 5 }, () => limb(b, 'r', { thigh: V(-0.05, -0.14, 0.98), shin: V(-0.05, -0.22, 0.97), toe: V(-0.05, 0.92, 0.35), pole: V(0, 1, 0.4) }), { over: 0.01 }, log);
    const rail = side(fig, b, log);
    hang(b, 'r', { out: 0.25, fwd: -0.22, bend: 18 });
    return still(b, log, { levels: { 'hamstring@r': 1, 'rectus_femoris@r': 0.8, 'iliacus@r': 0.8, 'psoas_major@r': 0.8, 'gluteus_maximus@r': 0.6, 'quadriceps@r': 0.6 }, gear: [rail] });
  },

  // Лицом к опоре: прямая правая нога отведена в сторону
  's100643': (fig, log) => {
    const b = new Body(fig), z = 0.4, g = gripFor(fig, RAIL.r, 6);
    onOne(b, 'l', { x: 0.03, z: 0, yaw: 5 }, () => limb(b, 'r', { thigh: V(-0.74, -0.68, 0.06), shin: V(-0.74, -0.68, 0.0), toe: V(-0.2, -0.05, 1), pole: V(-0.1, 0.1, 1) }), { over: 0.0 }, log);
    b.grasp({ ...g, slant: 6 });
    const x = b.joint('spine_05').x;
    for (const s of SIDES) hold(b, s, { p: V(x + sign(s) * 0.21, RAIL.y, z), dir: V(sign(s), 0, 0), pole: V(sign(s) * 0.5, -1, -0.3), palm: V(0, -1, 0.3), wrist: -10 }, log);
    return still(b, log, { levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.7, 'abductors@r': 1, 'tensor_fasciae_latae@r': 0.6, 'gluteus_medius@l': 0.4 }, gear: [{ kind: 'mobrail', at: [round(x), 0, z], ...RAIL, half: 0.6 }] });
  },

  // Маятник Кодмана: левая ладонь на столе, корпус наклонён, правая рука свободно висит
  's100622': (fig, log) => {
    const b = new Body(fig), top = 0.74, feet = { r: { x: 0.12, z: -0.2, yaw: 8 }, l: { x: 0.12, z: 0.14, yaw: 6 } };
    stand(b, { feet, hip: 0.83, lean: 42, spine: [5, 5, 5, 3, 2], neck: [-3, -3, -2], over: 0.12 }, log);
    const S = b.joint('upper_arm_l');
    palm(b, 'l', { p: V(S.x + 0.14, top, S.z + 0.12), dir: V(-0.25, 0, 1), pole: V(1, 0.1, -0.5) }, log);
    hang(b, 'r', { out: 0.03, fwd: 0.16, bend: 8, girdle: { protraction: 8, elevation: -6 } });
    log(`правая кисть ${say(b.joint('hand_r'))}`);
    return still(b, log, { levels: { 'front_deltoids@r': 1, 'deltoid_lateral@r': 1, 'back_deltoids@r': 1, 'supraspinatus@r': 0.8, 'infraspinatus@r': 0.8, 'teres_minor@r': 0.6, 'triceps@l': 0.3 }, gear: [{ kind: 'mobtable', at: [round(S.x + 0.33), 0, round(S.z + 0.2)], size: [0.72, top, 0.56] }] });
  },

  // Палка широким хватом проходит над головой назад
  's100636': (fig, log) => {
    const b = new Body(fig), r = 0.0135, back = rad(42), half = 0.48;
    stand(b, { feet: { x: 0.13, z: 0, yaw: 9 }, hip: 0.872, neck: -1 }, log);
    b.grasp({ ...gripFor(fig, r, 16), slant: 16 });
    Object.assign(b.arm.r, { elevation: 12, protraction: -6 });
    const S = b.joint('upper_arm_r'), dir = V(0, Math.cos(back), -Math.sin(back)), pole = V(-0.6, -0.3, -1), P = (L) => S.clone().addScaledVector(dir, L).setX(-half);
    let e = null, best = null; const log2 = [];
    for (const tw of [-150, -90, -30, 30]) {
      b.aimAt('r', P(0.42), pole, tw);
      e = b.reach('r', (h, [L]) => [at(h.hold, P(L)), along(h.dir, V(-1, 0, 0), 40), (h.a.elbow - 7) * 2, along(h.palm, V(0, 0.5, 1), 1)], { extra: [[0.45, 0.3, 0.6]], iters: 200, stiff: 0.5, lim: { hand: [-45, 45], deviation: [-32, 32] } });
      log2.push(e.error.toFixed(1));
      if (!best || e.error < best.e.error) best = { e, arm: b.arm.r };
    }
    e = best.e; b.arm.r = best.arm;
    log(`начала ${log2.join(' ')}; рукоять вдоль ${b.hand('r').dir.toArray().map((v) => v.toFixed(2))}, ладонь ${b.hand('r').palm.toArray().map((v) => v.toFixed(2))}`);
    b.mirror('r', ['arm']);
    const h = b.hand('r').hold;
    log(`палка ${say(h)}, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
    return still(b, log, { levels: { deltoid_anterior: 1, chest: 0.8, deltoid_lateral: 0.5, trapezius: 0.5, biceps: 0.4 }, gear: [{ kind: 'mobstick', a: arr(h.clone().setX(-0.68)), b: arr(h.clone().setX(0.68)), r }] });
  },

  // Шаг на пятках: носки обеих стоп подняты
  's100631': (fig, log) => {
    const b = new Body(fig), F = { r: { x: 0.085, z: 0.22, yaw: 5, up: 34 }, l: { x: 0.085, z: -0.12, yaw: 5, up: 27 } };
    b.pitch = 1; b.spine = { rotation: [1, 1, 1, 1, 1] }; b.neck = { rotation: -1.5 }; b.pelvis = { rotation: 3 };
    const legs = () => SIDES.map((s) => { const { p, q } = b.heelOn(s, F[s]); return b.legTo(s, { p, q, pole: V(sign(s) * 0.09, 0, 1) }); });
    b.hipsAt(V(0, 0.87, 0.04));
    for (let i = 0; i < 12; i++) { const l = legs(), k = Math.min(l[0].knee, l[1].knee); b.shift.y += (k - 9) * 0.0006; }
    const l = legs();
    log(`колени ${l.map((e) => `${e.knee.toFixed(0)}°/${e.miss.toFixed(0)}`).join(' ')}, таз ${say(b.hips())}, центр ${say(b.com())}`);
    hang(b, 'r', { out: 0.12, fwd: -0.38, bend: 22 }); hang(b, 'l', { out: 0.12, fwd: 0.36, bend: 30 });
    return still(b, log, { levels: { tibialis_anterior: 1, extensor_digitorum_longus: 0.8, extensor_hallucis_longus: 0.7, gluteus_medius: 0.3 } });
  },

  // Спиной к стене, мяч между лопаткой и позвоночником справа, руки скрещены на груди, колени согнуты
  's100581': (fig, log) => {
    const b = new Body(fig), r = 0.036;
    crossArms(fig, b, { girdle: { protraction: 16, elevation: 0 }, hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } } }, log);
    stand(b, { feet: { x: 0.12, z: 0.3, yaw: 8 }, hip: 0.77, lean: -5, spine: 0, neck: 2, over: 0.12 }, log);
    return atWall(b, log, r, V(-0.062, b.joint('upper_arm_r').y - 0.07, -0.6), { levels: { rhomboids: 1, trapezius_middle: 1, 'trapezius_lower@r': 0.7 } });
  },

  // Спиной к стене, мяч на верхней трапеции справа, руки опущены
  's100592': (fig, log) => {
    const b = new Body(fig), r = 0.036;
    stand(b, { feet: { x: 0.12, z: 0.3, yaw: 8 }, hip: 0.83, lean: -11, spine: [0, 0, 0, -1, -1], neck: [5, 5, 4], over: 0.06 }, log);
    b.neck.side_bend = 4;
    hang(b, 'r', { out: 0.12, fwd: 0.05 }); hang(b, 'l', { out: 0.12, fwd: 0.05 });
    return atWall(b, log, r, V(-0.095, b.joint('upper_arm_r').y + 0.045, -0.6), { levels: { 'trapezius_upper@r': 1, 'levator_scapulae@r': 0.8 } });
  },

  // Сидя на стуле, правая стопа стоит серединой на мяче
  's100587': (fig, log) => {
    const b = new Body(fig), r = 0.036, F = { x: 0.13, z: 0.44, yaw: 6 };
    onChair(b, log, { lean: 6, spine: [2, 3, 3, 3, 2], neck: [8, 8, 7], feet: F });
    const foot = b.patch('foot r', /^(foot|toes)_r/), c = V(-F.x - 0.004, r, b.arch(F) + 0.012);
    let y = 0.06;
    for (let i = 0; i < 12; i++) { b.step('r', { ...F, y }); y -= ballGap(b, foot, c, r) + 0.004; }
    for (const s of SIDES) onLap(b, s, { t: 0.62 }, log).start(1);
    log(`стопа на ${cm(y)} см, до мяча ${(ballGap(b, foot, c, r) * 1000).toFixed(1)} мм`);
    return still(b, log, { levels: { 'flexor_digitorum_brevis@r': 1, 'calves@r': 0.3 }, gear: [chair, { kind: 'mobball', at: arr(c), r }] });
  },

  // Лёжа вдоль ролла, прямые руки по полу уходят за голову
  's100600': (fig, log) => {
    const b = new Body(fig), gear = onRoller(b, log);
    toFloor(b, 152, log);
    return still(b, log, { levels: { chest: 1, deltoid_anterior: 0.7, latissimus_dorsi: 0.7 }, gear });
  },

  // Лёжа вдоль ролла, руки раскрыты в стороны ладонями вверх
  's100601': (fig, log) => {
    const b = new Body(fig), gear = onRoller(b, log);
    toFloor(b, 82, log);
    return still(b, log, { levels: { chest: 1, deltoid_anterior: 0.8, biceps: 0.3 }, gear });
  },

  // Сидя на полу, ролл под бёдрами, ноги прямые, левая щиколотка на правой, ладони позади держат таз на весу
  's100595': (fig, log) => {
    const b = new Body(fig), r = 0.072, z0 = 0.25, half = 0.3;
    b.spine = { flexion: [3, 4, 4, 3, 2] }; b.neck = { flexion: 5 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -8, elevation: 2 });
    const part = fig.select(/^(thigh|pelvis)/), gap = () => { const P = b.surface(part); let m = 9; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < half) m = Math.min(m, Math.hypot(P[i + 1] - r, P[i + 2] - z0) - r); return m; };
    let y = 0.23, up = 0.09;
    const rightLeg = fig.select(/^(shin(_ease\d)?|foot|toes)_r$/), leftLeg = fig.select(/^(shin(_ease\d)?|foot|toes)_l$/);
    const legs = () => {
      const h = b.joint('thigh_r'), a = V(-0.075, h.y - 0.015, 0), foot = (s, yaw) => { const q = footTurn(fig, V(-yaw, 0.95, 0.3), V(0, 0, -1)); return s === 'r' ? q : flipQ(q); };
      a.z = h.z + 0.812;
      const e = b.legTo('r', { p: a, q: foot('r', 0.16), pole: V(-0.1, 1, 0) });
      const k = b.legTo('l', { p: a.clone().add(V(-0.035, up, -0.11)), q: foot('l', 0.1), pole: V(0.1, 1, 0) });
      return [e, k];
    };
    const sitUp = () => { let lo = -75, hi = -20; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; b.pitch = m; b.hipsAt(V(0, y, 0)); if (b.joint('upper_arm_r').y > 0.525) hi = m; else lo = m; } };
    let l;
    for (let i = 0; i < 6; i++) { sitUp(); l = legs(); y -= gap() + 0.014; }
    sitUp(); l = legs();
    for (let i = 0; i < 8; i++) { up -= (new Skin(fig.surface(b.world(), rightLeg)).low(b.surface(leftLeg)) + 2) / 1000; l = legs(); }
    log(`щиколотка на щиколотке: выше на ${cm(up)} см, касание ${new Skin(fig.surface(b.world(), rightLeg)).low(b.surface(leftLeg)).toFixed(1)} мм`);
    log(`наклон ${b.pitch.toFixed(0)}, таз ${say(b.hips())}, до ролла ${(gap() * 1000).toFixed(0)} мм, колени ${l.map((e) => e.knee.toFixed(0)).join(' ')}; ${lows(b, { таз: /^pelvis/, бёдра: /^thigh/ })}`);
    behind(b, log);
    return still(b, log, { levels: { 'hamstring@r': 1, 'hamstring@l': 0.5, triceps: 0.4, gluteal: 0.3 }, gear: [{ kind: 'mobroller', at: [0, r, z0], dir: [1, 0, 0], r, length: half * 2 }] });
  },

  // Правая ягодица на мяче, правая щиколотка лежит на левом бедре, ладони позади
  's100585': (fig, log) => {
    const b = new Body(fig), r = 0.04, F = { x: 0.1, z: 0.5, yaw: 6 };
    b.spine = { flexion: [3, 4, 4, 3, 2] }; b.neck = { flexion: 5 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -8, elevation: 2 });
    const seat = fig.select(/^(pelvis|thigh)/), c = V(-0.085, r, -0.035);
    let y = 0.17, h = 0.1, l;
    const cross = () => {
      const hip = b.joint('thigh_l'), knee = b.joint('shin_l'), d = knee.clone().sub(hip).normalize(), up = b.joint('foot_l').sub(knee).negate(); up.addScaledVector(d, -up.dot(d)).normalize();
      const p = hip.clone().lerp(knee, 0.84).addScaledVector(up, h).add(V(0.045, 0, 0)), shin = V(1, 0.12, 0.05);
      return b.legTo('r', { p, q: footTurn(fig, d.clone().multiplyScalar(0.7).addScaledVector(up, 0.6), shin.clone().negate()), pole: V(-1, 0.02, 0.15) });
    };
    const put = () => { let lo = -75, hi = -10; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; b.pitch = m; b.hipsAt(V(0, y, 0)); if (b.joint('upper_arm_r').y > 0.525) hi = m; else lo = m; } b.step('l', { ...F, pole: V(0.05, 1, 0.3) }); l = cross(); };
    const low = fig.select(/^(shin(_ease\d)?|foot)_r$/, (p) => p[1] < 0.3), host = fig.select(/^(thigh|shin)(_ease\d)?_l$/);
    for (let i = 0; i < 8; i++) { put(); y -= ballGap(b, seat, c, r) + 0.016; put(); h -= (new Skin(b.fig.surface(b.world(), host)).low(b.surface(low)) + 2) / 1000; }
    put();
    log(`наклон ${b.pitch.toFixed(0)}, таз ${say(b.hips())}, щиколотка над бедром ${cm(h)}, колено ${l.knee.toFixed(0)}° ${say(b.joint('shin_r'))}, до мяча ${(ballGap(b, seat, c, r) * 1000).toFixed(0)}; ${lows(b, { таз: /^pelvis/, 'бедро л': /^thigh.*_l/ })}`);
    behind(b, log);
    return still(b, log, { levels: { 'piriformis@r': 1, 'gluteus_maximus@r': 1, 'gluteus_medius@r': 0.7, 'deep_hip_rotators@r': 0.8 }, gear: [{ kind: 'mobball', at: arr(c), r }] });
  },

  // На правом боку головой к +z, правая рука вытянута за голову, ролл под трицепсом
  's100577': (fig, log) => {
    const b = new Body(fig), r = 0.062;
    b.yaw = 90; b.roll = -80; b.pitch = 0;
    b.spine = { side_bend: [1, 2, 2, 1, 0], flexion: 1 }; b.neck = { side_bend: 5, flexion: 3 };
    Object.assign(b.arm.r, { elevation: 16, protraction: 6 }); Object.assign(b.arm.l, { protraction: 10, elevation: 0 });
    const pel = b.patch('бок таза', /^(pelvis|thigh(_ease\d)?_r)$/, (p) => p[1] > 0.5);
    // таз лежит на полу, плечо поднято роллом
    const at0 = () => { let lo = -100, hi = -70; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; b.roll = m; if (b.joint('upper_arm_r').y - b.gap(pel, Y, 0) - 0.008 > 0.16) hi = m; else lo = m; } b.shift.y -= b.gap(pel, Y, 0) + 0.008; };
    at0();
    const legs = () => {
      const h = b.joint('thigh_r'), low = b.patch('низ голени', /^(shin|foot|toes)(_ease\d)?_r$/);
      let y = 0.08, k;
      for (let i = 0; i < 6; i++) {
        const p = V(h.x + 0.1, y, h.z - 0.79);
        k = b.legTo('r', { p, q: footTurn(fig, V(0.9, 0.1, -0.35), h.clone().sub(p)), pole: V(1, 0.05, 0) });
        y -= b.gap(low, Y, 0) + 0.002;
      }
      const H = b.joint('thigh_l'), q = footTurn(fig, V(-0.97, 0, -0.1), Y); // левая стопа стоит на полу перед правым бедром
      const e = b.legTo('l', { p: V(H.x + 0.36, 0.075, H.z - 0.42), q: flipQ(q), pole: V(0.5, 1, 0.1) });
      return [k, e];
    };
    let l = legs(); for (let i = 0; i < 4; i++) { at0(); l = legs(); }
    { const s = b.patch('подошва л', /^(foot|toes)_l$/), g = b.gap(s, Y, 0), H = b.joint('foot_l'); l[1] = b.legTo('l', { p: H.add(V(0, -g - 0.002, 0)), q: new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('foot_l')]), pole: V(0.5, 1, 0.1) }); }
    const S = b.joint('upper_arm_r'), upper = b.patch('плечо', /^upper_arm(_ease\d)?_r/), z0 = S.z + 0.17;
    const gap = () => { const P = b.surface(upper); let m = 9; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i + 1] - r, P[i + 2] - z0) - r); return m; };
    b.fingers.r = openHand(fig, LOOSE).fingers;
    const arm = (k) => { for (let i = 0; i < 2; i++) b.aim('r', { u: V(0.12, k, 1), m: V(0.35, 0.9, 0), bend: 78, twist: 0 }); Object.assign(b.arm.r, { hand: 6, deviation: 0, fixed: undefined }); };
    let k = 0;
    for (let i = 0; i < 12; i++) { arm(k); k -= (gap() + 0.014) * 4; }
    arm(k);
    const L = b.joint('upper_arm_l'), face = new Skin(fig.surface(b.world(), fig.select(/^head/)));
    log(`рука до головы ${face.low(b.surface(fig.select(/^(forearm|radius|hand|index|middle|ring|little|thumb)\w*_r$/))).toFixed(0)} мм`);
    palm(b, 'l', { p: V(S.x + 0.16, 0, L.z - 0.06), dir: V(0.5, 0, 0.85), pole: V(0.6, 0.5, -0.8) }, log);
    log(`плечо ${say(S)}, наклон руки ${k.toFixed(2)}, до ролла ${(gap() * 1000).toFixed(0)} мм, колени ${l.map((e) => `${e.knee.toFixed(0)}/${e.miss.toFixed(0)}`).join(' ')}; ${lows(b, { таз: /^pelvis/, рёбра: /^spine/, голова: /^head/, 'нога п': /^(thigh|shin|foot|toes).*_r$/, 'стопа л': /^(foot|toes)_l/, 'кисть п': /^(hand|index|middle|ring|little).*_r/ })}`);
    return still(b, log, { levels: { 'triceps@r': 1 }, gear: [{ kind: 'mobroller', at: [round(S.x + 0.04), r, round(z0)], dir: [1, 0, 0], r, length: 0.45 }] });
  },

  // Лёжа на животе, руки почти выпрямлены, таз остаётся на полу
  's100634': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }, log);
    dress(b, H);
    b.pitch = 72; b.spine = { flexion: [-13, -14, -14, -12, -9] }; b.neck = { flexion: [-1, -2, -2] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 2, elevation: 6 });
    const front = b.patch('таз спереди', /^(pelvis|thigh)/, (p, n) => n[2] > 0.1 && p[1] > 0.6);
    let last, y = 0.113;
    for (let i = 0; i < 6; i++) { b.hipsAt(V(0, y, 0)); last = flatLeg(b, 'r', { last }); b.mirror('r', ['leg']); y -= b.gap(front, Y, MAT.thick) + 0.008; }
    const S = b.joint('upper_arm_r'), w = MAT.thick + H.lift, span = armSpan(fig, 7), dx = 0.03, dz = Math.sqrt(Math.max(0, span ** 2 - (S.y - w) ** 2 - dx * dx));
    const r = props(b, palmDown(H, { x: -S.x + dx, z: S.z + dz, yaw: 0 }), V(-0.35, 0, -1), { iters: 200 });
    log(`плечи ${say(S)}, ладони впереди плеч на ${cm(dz)} см, таз ${say(b.hips())}, доворот ${r.tilt.toFixed(0)}°, ${b.text()}`);
    touches(b, log, 'на коврике');
    return still(b, log, { levels: { lower_back: 1, erector_spinae: 1, triceps: 0.5 }, gear: [{ kind: 'mat', ...MAT, length: 1.9, z: -0.09 }] });
  },

  // «Качалка»: момент, когда перекат дошёл до лопаток
  's100638': (fig, log) => { const res = pilates2['pilates-rolling-ball'](fig, log); return freeze(res, frameAt(res, 'low')); },
};

/** Мяч между спиной и стеной: катится к коже от c, стена — сразу за ним. */
function atWall(b, log, r, c, { levels }) {
  const part = b.fig.select(/^(spine|scapula|clavicle|neck|upper_arm)/), p = rollTo(b, part, c, Z, r, 0.008), z = p.z - r;
  const back = (re) => (b.gap(b.fig.select(re), Z, z) * 1000).toFixed(0);
  log(`мяч ${say(p)}, стена z ${z.toFixed(3)}; до стены, мм: спина ${back(/^(spine|scapula)/)}, таз ${back(/^(pelvis|thigh)/)}, голова ${back(/^head/)}, руки ${back(/^(upper_arm|forearm|hand)/)}`);
  return still(b, log, { levels, gear: [{ kind: 'wall', z: round(z), turn: 180, width: 0.8, height: 1.75 }, { kind: 'mobball', at: arr(p), r }] });
}
/** Ладони стоят на полу позади таза, пальцы наружу-назад. */
function behind(b, log) {
  const S = b.joint('upper_arm_r');
  palm(b, 'r', { p: V(S.x - 0.07, 0, S.z - 0.1), dir: V(-0.75, 0, -0.65), pole: V(-0.3, 0.2, -1) }, log);
  b.mirror('r', ['arm']); b.fingers.l = b.fingers.r;
}
/** Лечь на ролл вдоль позвоночника: таз, лопатки и затылок на нём, стопы на полу. Плечи — в z = 0. */
function onRoller(b, log, r = 0.072) {
  const top = (x) => r + Math.sqrt(Math.max(0, r * r - x * x));
  const gap = (part) => { const P = b.surface(part); let m = 9; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < r * 0.85) m = Math.min(m, P[i + 1] - top(P[i])); return m; };
  const hips = b.patch('hips', /^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1.0), back = b.patch('back', /^(spine_0[2345]|scapula)/, (p, n) => n[2] < -0.2 && p[1] > 1.08), head = b.patch('head', /^head/, (p, n) => n[2] < -0.1);
  const find = (f, lo, hi) => { for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };
  b.spine = { flexion: [2, 2, 1, 0, 0] };
  // выше pitch — выше плечи относительно таза; таз и лопатки вдавлены одинаково
  b.shift.set(0, 0.25, 0);
  find((p) => { b.pitch = p; b.hipsAt(V(0, 0.25, 0.5)); return gap(back) - gap(hips); }, -105, -75);
  b.shift.y -= gap(back) + 0.012;
  find((f) => { b.neck.flexion = f; return gap(head) + 0.005; }, -15, 20);
  const legs = b.steps({ x: 0.15, z: b.hips().z + 0.4, yaw: 8, pole: V(-0.12, 1, 0.3) });
  for (const [s, x] of [['r', -0.12], ['l', 0.12]]) b.step(s, { x: 0.15, z: b.hips().z + 0.4, yaw: 8, pole: V(x, 1, 0.3) });
  b.shift.z -= 0;
  log(`на ролле: наклон ${b.pitch.toFixed(1)}, шея ${b.neck.flexion.toFixed(1)}, до ролла, мм: таз ${(gap(hips) * 1000).toFixed(0)}, спина ${(gap(back) * 1000).toFixed(0)}, голова ${(gap(head) * 1000).toFixed(0)}; колени ${legs.map((l) => l.knee.toFixed(0)).join(' ')}, плечи ${say(b.joint('upper_arm_r'))}, таз ${say(b.hips())}`);
  const z1 = b.joint('head').z - 0.2, z2 = b.hips().z + 0.12;
  return [{ kind: 'mobroller', at: [0, r, round((z1 + z2) / 2)], dir: [0, 0, 1], r, length: round(z2 - z1) }];
}
/** Обе руки лежат на полу ладонями вверх; out — угол от направления к ногам, °. */
function toFloor(b, out, log) {
  const { fig } = b, hand = b.patch('кисть', /^(hand|index|middle|ring|little|thumb).*_r/), a = rad(out);
  b.fingers.r = b.fingers.l = openHand(fig, LOOSE).fingers;
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: -8, elevation: out > 100 ? 10 : 2 });
  let y = 0.035, r;
  const S = b.joint('upper_arm_r'), u = V(-Math.sin(a), -0.3, Math.cos(a));
  b.aim('r', { u, m: Y, bend: 14, twist: 60 });
  for (let i = 0; i < 6; i++) {
    const far = Math.sqrt(armSpan(fig, 12) ** 2 - (S.y - y) ** 2), W = V(S.x - far * Math.sin(a), y, S.z + far * Math.cos(a));
    r = b.reach('r', (h) => [at(h.wrist, W), along(h.palm, V(0, 1, 0), 20), elbowTo(h, out > 100 ? V(-1, -0.12, 0) : V(0, -1, 0.15), 40)], { iters: 120, lim: { supination: [-120, 10], elbow: [2, 40] } });
    y -= b.gap(hand, Y, 0) + 0.002;
  }
  b.mirror('r', ['arm']);
  log(`руки: ошибка ${r.error.toFixed(1)}, ${b.text()}, локоть ${say(b.joint('forearm_r'))}, кисть ${say(b.joint('hand_r'))}, ${lows(b, { кисть: /^(hand|index|middle|ring|little|thumb).*_r/, предплечье: /^(forearm|radius).*_r/ })}`);
}

/** Поручень слева вдоль z, левая рука держится за него; возвращает снаряд. */
function side(fig, b, log) {
  b.grasp({ ...gripFor(fig, RAIL.r, 6), slant: 6 }, ['l']);
  const S = b.joint('upper_arm_l'), p = V(S.x + 0.27, RAIL.y, S.z);
  hold(b, 'l', { p, dir: V(0, 0, -1), pole: V(0.25, -1, -0.25), palm: V(0.3, -1, 0), wrist: -10 }, log);
  log(`рукоять вдоль ${b.hand('l').dir.toArray().map((v) => v.toFixed(2))}, локоть ${say(b.joint('forearm_l'))}, кисть ${say(b.joint('hand_l'))}`);
  return { kind: 'mobrail', at: [round(p.x), 0, round(p.z)], turn: 90, ...RAIL, half: 0.6 };
}
