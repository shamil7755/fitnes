// Неподвижные картинки: пресс. Записи — src/body/stills/abs.ts, снаряды — src/body/gear/stills/abs.ts, помощники — lib/still-abs.mjs.
import * as THREE from 'three';
import { V, lerp, rad, round } from './lib/kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo, facing, flip, flipQ, spin } from './lib/body.mjs';
import { sit } from './lib/base.mjs';
import { gripFor } from './lib/grip.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { KNURL } from './lib/elbow.mjs';
import { bowl } from './lib/squat-goblet.mjs';
import { air, alongside, backOf, behindEars, lieDown, liftsText, matGear, settle } from './lib/supine.mjs';
import { deg } from './lib/kit.mjs';
import { shortest, wheelOf } from './lib/cable.mjs';
import { onWaist } from './lib/cablecurls-hold.mjs';
import { cuffOn } from './lib/kick-cuff.mjs';
import { onDecline } from './lib/presses.mjs';
import { DOWN, FIST, between, forearm, knees, lowest, onForearms, onKnees, shoulders, tiptoe } from './lib/prone.mjs';
import { root } from './lib/solve.mjs';
import { freeze, frameAt } from './lib/still.mjs';
import { toLine } from './lib/body.mjs';
import { moves as CORES } from './core.mjs';
import { F, along1, arr, balance, chestOf, footTurn, grab, lift, onBall, onSphere, one, palm, pinned, sum, turnOf } from './lib/still-abs.mjs';

const CORE = { rectus_abdominis: 1, external_oblique: 0.45 }, SIDE = { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.7 }, HIP = { iliacus: 0.4, psoas_major: 0.4, rectus_femoris: 0.35 };
const sitOf = (b) => b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.62 && p[1] < 1.0);
/** Перенести тело так, чтобы середина между плечами встала в p. */
const shouldersAt = (b, p) => { const was = shoulders(b); b.shift.add(p).sub(was); };
const both = (b, leg) => SIDES.map((s) => air(b, s, leg));
/** Скручивание лёжа: ягодицы и поясница на коврике. */
const curl = (b, { spine, neck, rot, bend }, legs) => {
  const B = backOf(b);
  lift(b, () => { b.spine = { flexion: spine, ...(rot ? { rotation: rot } : {}), ...(bend ? { side_bend: bend } : {}) }; b.neck = { flexion: neck }; }, { touch: () => settle(b, F, [[B.seat, 0.004], [B.loin, 0.002]]), legs });
};
const SOFT = (fig) => openHand(fig, { spread: 1, curl: [16, 12, 8], thumb: { thumb_01: { flexion: 2, abduction: 16, rotation: 0 }, thumb_02: { flexion: 8 }, thumb_03: { flexion: 8 } } });
/** Согнутые ноги, стопы на коврике. */
const feetOn = (b, foot) => () => b.steps({ r: { ...foot, pole: V(-0.1, 1, 0) }, l: { ...foot, pole: V(0.1, 1, 0) } });
/** Тело уголком: сидит на ягодицах, корпус и прямые ноги подняты. pitch — таз, leg — ноги к полу, °. */
const vee = (b, { pitch, spine, neck, leg, point = 48 }) => { b.pitch = pitch; b.spine = { flexion: spine }; b.neck = { flexion: neck }; for (let i = 0; i < 2; i++) { both(b, { thigh: leg, shin: leg - 2, x: 0.05, point }); b.rest(b.patch('seatall', /^(pelvis|thigh|spine_0[12])/, (p) => p[1] > 0.7), Y, F, 0.012); b.hipsAt(V(0, b.hips().y, 0)); } };

export const moves = {
  // ---------- лёжа и сидя на коврике ----------
  // Тело сложено уголком, прямые руки подводят мяч к голеням
  's1100': (fig, log) => {
    const b = new Body(fig), R = 0.115, leg = 62;
    vee(b, { pitch: -52, spine: [10, 9, 8, 6, 4], neck: [2, 2, 2], leg });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: 2 });
    const d = V(0, Math.sin(rad(leg)), Math.cos(rad(leg))), n = V(0, d.z, -d.y), knee = b.joint('shin_r').setX(0), c = knee.addScaledVector(d, 0.31).addScaledVector(n, R + 0.045);
    const S = b.joint('upper_arm_r').setX(0), dir = c.clone().sub(S).normalize();
    log(`до мяча ${cm(c.distanceTo(S))} см, центр тяжести z ${cm(b.com([[0.04, c]]).z)}`);
    onBall(b, c, R, { dir, pole: V(-0.6, -1, 0.2) }, log);
    return one(b, log, { levels: { ...CORE, ...HIP }, gear: [matGear(-0.1, { length: 1.75 }), { kind: 'absball', at: arr(c), r: R }] });
  },
  // Ноги и корпус подняты невысоко, прямые руки параллельны ногам
  's366': (fig, log) => {
    const b = new Body(fig), leg = 38, H = SOFT(fig);
    vee(b, { pitch: -66, spine: [9, 9, 8, 6, 4], neck: [2, 2, 2], leg });
    for (const s of SIDES) { Object.assign(b.arm[s], { protraction: 10, elevation: 2 }); along1(b, s, H, V(0, Math.sin(rad(leg)), Math.cos(rad(leg))), V(s === 'r' ? 0.4 : -0.4, 1, -0.6), { twist: -40 }); }
    log(`центр тяжести z ${cm(b.com().z)}, кисть ${b.joint('hand_r').toArray().map(cm)}`);
    return one(b, log, { levels: { ...CORE, ...HIP }, gear: [matGear(0, { length: 1.8 })] });
  },
  // Лопатки на полу, таз оторван, прямые ноги смотрят в потолок
  's98': (fig, log) => {
    const b = new Body(fig), B = backOf(b), leg = () => both(b, { thigh: 92, shin: 90, x: 0.05, point: 46 });
    lieDown(b, F, leg, {}, log);
    const arms = alongside(b, F, {}, log), z0 = b.joint('spine_05').z;
    b.spine = { flexion: [13, 14, 13, 8, -2] }; b.pitch = -90 - sum(b.spine.flexion) + 1;
    for (let i = 0; i < 2; i++) { leg(); b.rest(B.blades, Y, F, 0.004); b.shift.z += z0 - b.joint('spine_05').z; }
    leg(); arms();
    log(liftsText(b, F));
    return one(b, log, { levels: { ...CORE, ...HIP }, gear: [matGear(-0.2, { length: 1.45 })] });
  },
  // Голени лежат на скамье, правый локоть тянется к левому колену, левая рука на полу
  's483': (fig, log) => {
    const b = new Body(fig), legs = () => both(b, { thigh: 96, shin: 0, x: 0.09, point: 12, out: 0.05 });
    const low = lieDown(b, F, legs, {}, log), sh = b.joint('upper_arm_l');
    curl(b, { spine: [10, 13, 18, 18, 15], neck: [4, 4, 5], rot: [5, 8, 12, 13, 12], bend: [1, 2, 3, 3, 2] }, legs);
    b.arm.r.protraction = 8;
    const hands = behindEars(b, {}, log); hands.put(['r'], { pole: V(-1, 0, 0.75), iters: 120 });
    palm(b, 'l', openHand(fig, { spread: 4, curl: [2, 3, 2] }), { touch: V(0.42, F, sh.z + 0.42), n: Y, dir: V(0.35, 0, 1), pole: V(1, 0.1, -0.4), wrist: -30 }, log);
    const calf = b.patch('calf', /^(shin|foot)/, (p) => p[1] < 0.36), P = b.surface(calf); let top = Infinity; for (let i = 1; i < P.length; i += 3) top = Math.min(top, P[i]);
    const z = b.joint('foot_r').z - 0.1;
    log(`голени на высоте ${cm(top)}, ${liftsText(b, F)}, локоть — колено ${cm(b.joint('forearm_r').distanceTo(b.joint('shin_l')))}`);
    return one(b, log, { levels: SIDE, gear: [matGear(-0.35, { length: 1.2 }), { kind: 'bench', top: round(top + 0.008), width: 0.32, length: 1.1, thick: 0.075, from: -0.55, alone: true, at: [0.12, round(z), 90] }] });
  },
  // Правая голень лежит на левом колене, левый локоть тянется к правому колену
  's256': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.1, z: 0.38, y: F, yaw: 4, pole: V(0.05, 1, 0) };
    const legs = () => {
      b.step('l', foot);
      const K = b.joint('shin_l'), t = K.clone().sub(b.joint('thigh_l')).normalize(), n = V(0, t.z, -t.y).normalize();
      const p = K.clone().addScaledVector(t, -0.075).addScaledVector(n, 0.098).add(V(0.05, 0, 0)), knee = V(-1, 0.25, -0.1);
      const u = b.joint('shin_r').sub(p).normalize();
      return b.legTo('r', { p, q: footTurn(b, 'r', u.x < -0.5 ? u : V(-1, 0, 0), t.clone().addScaledVector(n, 0.35)), pole: knee });
    };
    lieDown(b, F, () => { legs(); legs(); }, {}, log);
    curl(b, { spine: [10, 13, 18, 18, 15], neck: [4, 4, 5], rot: [-5, -8, -12, -13, -12], bend: [-1, -2, -3, -3, -2] }, () => { legs(); legs(); });
    b.arm.l.protraction = 8; b.arm.r.protraction = -6;
    const hands = behindEars(b, {}, log); hands.put(['r'], { pole: V(-1, 0.1, 0) }); hands.put(['l'], { pole: V(-1, 0, 0.8), iters: 120 });
    log(`${liftsText(b, F)}, локоть — колено ${cm(b.joint('forearm_l').distanceTo(b.joint('shin_r')))}, колено ${b.joint('shin_r').toArray().map(cm)}`);
    return one(b, log, { levels: SIDE, gear: [matGear(-0.12, { length: 1.6 })] });
  },
  // Лопатки оторваны, корпус наклонён вправо: правая рука достаёт до пятки
  's10': (fig, log) => {
    const b = new Body(fig), legs = feetOn(b, { x: 0.2, z: 0.36, y: F, yaw: 8 }), H = SOFT(fig);
    lieDown(b, F, legs, {}, log);
    curl(b, { spine: [6, 8, 10, 11, 9], neck: [4, 4, 4], bend: [-5, -6, -7, -6, -4] }, legs);
    b.arm.r.elevation = -6; b.arm.l.elevation = -2;
    const heel = (s) => fig.anchor(b.world(), 'heel_' + s);
    for (const s of SIDES) { const k = s === 'r' ? -1 : 1, d = heel(s).add(V(k * 0.045, 0.045, 0)).sub(b.joint('upper_arm_' + s)); along1(b, s, H, d, V(0.2 * -k, 1, 0), { twist: 0, bend: 8 }); log(`${s}: до пятки ${cm(d.length())}, кисть ${b.joint('hand_' + s).toArray().map(cm)}, кончик ${b.joint('middle_03_' + s).toArray().map(cm)}`); }
    return one(b, log, { levels: SIDE, gear: [matGear(-0.18, { length: 1.5 })] });
  },
  // Гантель лежит в ладонях у груди, плечи оторваны от пола
  's1283': (fig, log) => {
    const b = new Body(fig), legs = feetOn(b, { x: 0.125, z: 0.5, y: F, yaw: 8 }), G = bowl(fig, { kg: 16, r: KNURL, out: 8, roll: 40, turn: 180 }, log);
    lieDown(b, F, legs, {}, log);
    curl(b, { spine: [8, 10, 13, 14, 12], neck: [5, 5, 4] }, legs);
    dress(b, G);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: -4 });
    const Q = turnOf(chestOf(b)), w = Y.clone().applyQuaternion(Q), S = b.joint('upper_arm_r').setX(0), c = S.clone().add(V(0, -0.1, 0.235).applyQuaternion(Q));
    const T = G.place(w), q = T.q, p = c.clone().add(T.from), pole = V(-0.5, -1, 0.3).applyQuaternion(Q);
    b.aimAt('r', p, pole, -60);
    const r = b.reach('r', (h) => [at(h.wrist, p, 2000), facing(h.m, q, 20), elbowTo(h, pole, 60)], { wrist: -50, stiff: 0.2, iters: 200, lim: { hand: [-85, 40], deviation: [-25, 32] } }), tilt = b.plant('r', q);
    b.mirror('r', ['arm']);
    log(`ошибка ${r.error.toFixed(1)}, доворот ${tilt.toFixed(0)}°, до груди ${cm(G.gap(b.surface(b.patch('trunk', /^(spine|clavicle|scapula|neck|head)/)), c, w).gap)}, ${b.text()}`);
    return one(b, log, { levels: CORE, tracks: { bell: G.track(c, w) }, gear: [{ kind: 'dumbbell', kg: 16, r: KNURL }, matGear(-0.04, { length: 1.72 })] });
  },
  // Корпус поднят, блин выжат над головой
  's524': (fig, log) => {
    const r = 0.0155, slant = 8, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), legs = feetOn(b, { x: 0.13, z: 0.56, y: F, yaw: 8 });
    b.pitch = -20; b.spine = { flexion: [4, 4, 3, 2, 1] }; b.neck = { flexion: [-1, -2, -2] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 2, elevation: 14 });
    for (let i = 0; i < 3; i++) { legs(); b.rest(sitOf(b), Y, F, 0.012); b.hipsAt(V(0, b.hips().y, 0)); }
    legs();
    const half = 0.185, S = b.joint('upper_arm_r'), p = V(-half, S.y + 0.575, S.z + 0.09);
    grab(b, 'r', { p, axis: Z, pole: V(-0.8, 0, 0.7), rest: (h) => (h.a.elbow - 12) * 0 }, log);
    b.mirror('r', ['arm']);
    log(`плечо ${S.toArray().map(cm)}`);
    return one(b, log, { levels: { ...CORE, ...HIP, deltoid_anterior: 0.45, deltoid_lateral: 0.4, triceps: 0.4 }, gear: [matGear(0.05, { length: 1.6 }), { kind: 'absplate', at: [0, round(p.y), round(p.z)], along: [1, 0, 0], up: [0, 0, 1], half, r }] });
  },
  // Сидя с упором рук сзади: согнутые ноги подтянуты к груди и повёрнуты вбок
  's1325': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 });
    b.pitch = -46; b.roll = -7; b.pelvis = {}; b.spine = { flexion: [6, 6, 5, 3, 1], rotation: [-5, -6, -7, -6, -5], side_bend: [4, 4, 3, 2, 1] }; b.neck = { flexion: [3, 3, 3], rotation: 6 };
    const knees = () => SIDES.map((s) => { const k = s === 'r' ? -1 : 1, h = b.joint('thigh_' + s), t = V(0.42, 0.9, 0.12).normalize(), knee = h.clone().addScaledVector(t, 0.4223), sh = V(0.2, -0.42, 0.85).normalize(), p = knee.addScaledVector(sh, 0.3995); p.x += -k * 0.02; return b.legTo(s, { p, q: footTurn(b, s, sh.clone().negate().add(V(0, 0.2, 0)), V(0.15, 0.35, 0.9)), pole: V(0.3, 1, -0.1) }); });
    for (let i = 0; i < 3; i++) { knees(); b.rest(sitOf(b), Y, F, 0.012); b.hipsAt(V(0, b.hips().y, 0)); }
    const S = SIDES.map((s) => b.joint('upper_arm_' + s));
    for (const s of SIDES) { const k = s === 'r' ? -1 : 1; Object.assign(b.arm[s], { protraction: -8, elevation: -8 }); palm(b, s, H, { touch: V(b.joint('upper_arm_' + s).x + k * 0.06, F, b.joint('upper_arm_' + s).z + (s === 'r' ? -0.06 : -0.02)), n: Y, dir: V(k * 0.35, 0, 1), pole: V(k * 0.3, 0, -1), wrist: -70, twist: -20 }, log); }
    log(`плечи ${S.map((v) => v.toArray().map(cm).join(' ')).join(' | ')}, центр тяжести ${cm(b.com().z)}`);
    return one(b, log, { levels: { ...SIDE, ...HIP }, gear: [matGear(-0.05, { length: 1.5 })] });
  },
  // Корпус повёрнут, медбол касается пола у бедра
  's1144': (fig, log) => {
    const b = new Body(fig), R = 0.115, turn = [5, 7, 9, 10, 10], bend = [0.5, 1, 2, 2, 1.5], s0 = -1;
    const heel = Object.fromEntries(SIDES.map((s) => [s, b.heelOn(s, { x: 0.1, z: 0.6, y: F, yaw: 6, up: 22 })]));
    b.pitch = -36; b.spine = { flexion: [8, 8, 7, 5, 3], rotation: turn.map((v) => v * s0), side_bend: bend.map((v) => v * s0) }; b.neck = { flexion: [5, 5, 5], rotation: 3 * s0 };
    b.arm.r.protraction = -6; b.arm.l.protraction = 18;
    b.rest(sitOf(b), Y, F, 0.005); b.hipsAt(V(0, b.hips().y, 0));
    SIDES.forEach((k) => b.legTo(k, { ...heel[k], pole: V(k === 'r' ? -0.12 : 0.12, 1, 0.3) }));
    const c = V(-0.31, 0.25, 0.066), S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), dir = c.clone().sub(S).normalize(), side = V(0.72, 0, 0.7);
    side.addScaledVector(dir, -side.dot(dir)).normalize();
    onBall(b, c, R, { dir, side, tuck: -8, pole: V(-0.7, -0.4, -0.5), wrist: 0 }, log);
    return one(b, log, { levels: { ...SIDE, erector_spinae: 0.35, ...HIP }, gear: [matGear(0.12, { length: 1.4, width: 0.9 }), { kind: 'absball', at: arr(c), r: R }] });
  },

  // ---------- стоя ----------
  // Гантель в правой руке, корпус наклонён к ней, левая рука за головой
  's1028': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 8, log), slant: 8 }), hold = b.fingers.r, feet = { x: 0.12, z: 0, yaw: 10 };
    b.pitch = 1; b.roll = -4; b.spine = { flexion: [1, 1, 0, 0, 0], side_bend: [-6, -7, -8, -7, -5] }; b.neck = { side_bend: -2 };
    let p = V(-0.3, 0.7, 0.03);
    balance(b, feet, { hip: 0.866, load: () => [[0.2, p]] }, log);
    const hands = behindEars(b, {}, log); b.fingers.r = hold;
    const S = b.joint('upper_arm_r'); p = V(S.x - 0.045, S.y - 0.592, S.z + 0.03);
    grab(b, 'r', { p, axis: V(0.05, 0, -1).normalize(), pole: V(-0.4, 0, -1) }, log);
    balance(b, feet, { hip: 0.866, load: () => [[0.2, b.hand('r').hold]] }, log); hands.put(['l'], { pole: V(-1, 0.25, 0.05), iters: 120 });
    return one(b, log, { levels: { ...SIDE, 'external_oblique@r': 0.6, forearm: 0.3 }, grips: 'r', gear: [{ kind: 'dumbbells', kg: 16, r: KNURL, spin: b.upright('r'), only: 'r' }] });
  },
  // Руки за головой, корпус сильно наклонён вправо, локоть идёт к бедру
  's1286': (fig, log) => {
    const b = new Body(fig), feet = { x: 0.19, z: 0, yaw: 14 };
    b.pitch = 2; b.roll = -8; b.spine = { flexion: [2, 2, 2, 2, 1], side_bend: [-8, -10, -11, -10, -7], rotation: [0, 1, 1, 1, 1] }; b.neck = { side_bend: -2, flexion: 2 };
    balance(b, feet, { hip: 0.86 }, log);
    const hands = behindEars(b, {}, log); hands.put(['r'], { pole: V(-1, -0.25, 0.25), iters: 120 }); hands.put(['l'], { pole: V(-1, 0.2, 0.05), iters: 120 });
    balance(b, feet, { hip: 0.86 }, log); hands.put(['r'], { pole: V(-1, -0.25, 0.25), iters: 60 }); hands.put(['l'], { pole: V(-1, 0.2, 0.05), iters: 60 });
    return one(b, log, { levels: { ...SIDE, 'external_oblique@l': 0.6 } });
  },
  // Штанга на верху спины наклонена вместе с корпусом
  's61': (fig, log) => {
    const r = 0.014, slant = 24, half = 0.36, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), feet = { x: 0.17, z: 0, yaw: 12 };
    b.pitch = 3; b.neck = { flexion: -2 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -12, elevation: 0 });
    balance(b, feet, {}, log);
    const back = b.patch('upper', /^(spine_0[45]|scapula|clavicle|neck|upper_arm)/, (p, n) => n[2] < 0.5), pole = V(-1, -1, -0.4);
    let c;
    for (let i = 0; i < 3; i++) {
      const P = b.surface(back), y = b.joint('neck_01').y - 0.005; let z = b.hips().z - 0.4;
      for (let k = 0; k < 60; k++) { const g = toLine(P, V(-0.24, y, z), V(0.24, y, z)).gap - r + 0.002; z += g; if (g < 1e-5) break; }
      c = V(0, y, z); grab(b, 'r', { p: V(-half, y, z), axis: V(-1, 0, 0), pole, wrist: -10, k: 40 }, i === 2 ? log : null); b.mirror('r', ['arm']);
    }
    const where = pinned(b, c);
    b.roll = -4; b.spine = { side_bend: [-6, -7, -8, -7, -4] }; b.neck = { side_bend: 2, flexion: -2 };
    balance(b, feet, { hip: 0.865, load: () => [[0.35, where().p]] }, log);
    const w = where();
    return one(b, log, { levels: { ...SIDE, erector_spinae: 0.5, trapezius: 0.3 }, gear: [{ kind: 'absbar', at: arr(w.p), q: w.q.toArray().map((v) => round(v, 1e5)), plates: [10] }] });
  },
  // Блок сверху справа: рукоять у плеча, корпус наклоняется к стойке, левая рука на поясе
  's490': (fig, log) => {
    const r = 0.0165, slant = 8, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), feet = { x: 0.11, z: 0, yaw: 8 }, C = { at: [-0.86, 0.03, 90], pulley: 1.95 };
    b.pitch = 2; b.spine = { flexion: [2, 2, 2, 1, 1], side_bend: [-6, -7, -8, -7, -4] }; b.neck = { side_bend: 2 };
    balance(b, feet, {}, log); onWaist(b, log); balance(b, feet, {}, log);
    const S = b.joint('upper_arm_r'), p = V(S.x - 0.12, S.y + 0.2, S.z + 0.12), rope = V(C.at[0] + 0.107, C.pulley, C.at[1]).sub(p).normalize(), axis = V(-0.5, 0, 1);
    axis.addScaledVector(rope, -axis.dot(rope)).normalize();
    b.arm.r.elevation = 4;
    grab(b, 'r', { p, axis, pole: V(0.2, -1, -0.5) }, log);
    return one(b, log, { levels: { ...SIDE, 'external_oblique@l': 0.4, 'internal_oblique@l': 0.4, latissimus_dorsi: 0.3, biceps: 0.3 }, gear: [{ kind: 'absblock', ...C, to: arr(p), along: arr(axis), half: 0.056, r }] });
  },
  // Блок внизу справа: обе прямые руки вывели рукоять вверх и влево, задняя стопа провернулась
  's756': (fig, log) => {
    const r = 0.0165, slant = 8, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), feet = { r: { x: 0.24, z: -0.1, yaw: -42, heel: 34 }, l: { x: 0.2, z: 0.06, yaw: 22 } }, C = { at: [-1.02, 0.5, 90], pulley: 0.28 };
    b.yaw = 26; b.pitch = 1; b.spine = { flexion: [-1, -1, -1, -1, 0], rotation: [2, 3, 4, 5, 5], side_bend: [0, 0, 1, 1, 1] }; b.neck = { flexion: -5, rotation: 3 };
    b.arm.r.elevation = 12; b.arm.l.elevation = 10; b.arm.r.protraction = 14; b.arm.l.protraction = 4;
    balance(b, feet, { x: 0.05 }, log);
    const S = shoulders(b), mid = S.clone().add(V(0.4, 0.4, 0.27).normalize().multiplyScalar(0.545)), d = V(C.at[0] + 0.107, C.pulley, C.at[1]).sub(mid).normalize(), a = V(1, 0.1, -0.25);
    a.addScaledVector(d, -a.dot(d)).normalize();
    grab(b, 'r', { p: mid.clone().addScaledVector(a, -0.038), axis: a.clone().negate(), pole: V(-0.3, -1, 0.1) }, log);
    grab(b, 'l', { p: mid.clone().addScaledVector(a, 0.062), axis: a, pole: V(0.5, -1, 0.1) }, log);
    { const w = V(C.at[0] + 0.107, C.pulley, C.at[1]).sub(mid), h = 0.12 + 0.014; w.addScaledVector(a, -w.dot(a)).normalize(); const at2 = (x, y) => mid.clone().addScaledVector(a, x).addScaledVector(w, y), arm = b.surface(b.patch('fore', /^(forearm|radius)/)); // дуга рукояти не задевает предплечья
      log(`от дуги до предплечий ${[-1, 1].map((k) => cm(Math.min(toLine(arm, at2(k * h, 0.03), at2(k * h, 0.085)).gap, toLine(arm, at2(k * h, 0.085), at2(0, 0.205)).gap) - 0.0052)).join(' и ')} см`); }
    return one(b, log, { levels: { ...SIDE, deltoid_anterior: 0.55, deltoid_lateral: 0.4, gluteus_maximus: 0.35 }, gear: [{ kind: 'absblock', ...C, to: arr(mid), along: arr(a), half: 0.12, r }] });
  },
  // Гиря над головой на прямой руке, таз отведён к ней, другая рука касается пола у стопы
  's391': (fig, log) => {
    const r = 0.0165, slant = 14, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), H = SOFT(fig), feet = { r: { x: 0.27, z: -0.04, yaw: -32 }, l: { x: 0.25, z: 0.04, yaw: 48 } };
    b.roll = 72; b.pitch = 24; b.pelvis = { rotation: 18 }; b.spine = { flexion: [2, 2, 1, 0, 0], rotation: [-6, -7, -8, -9, -9], side_bend: [1, 1, 1, 0, 0] }; b.neck = { rotation: -16, side_bend: -3 };
    Object.assign(b.arm.r, { protraction: -6, elevation: -2 }); Object.assign(b.arm.l, { protraction: 8, elevation: 6 });
    const legs = balance(b, feet, { hip: 0.755, load: () => [[0.16, b.joint('upper_arm_r').add(V(0, 0.6, 0))]] }, log);
    const S = b.joint('upper_arm_r'), p = S.clone().add(V(0, 0.578, -0.02)), L = b.joint('upper_arm_l');
    grab(b, 'r', { p, axis: V(-1, 0, -0.25).normalize(), pole: V(-0.6, 0, -0.8), wrist: -6 }, log);
    along1(b, 'l', H, V(0.02, -1, 0.05), V(0, 0, 1), { twist: 0, bend: 6 });
    log(`плечи ${S.toArray().map(cm)} | ${L.toArray().map(cm)}, кончик пальцев ${cm(lowest(b, b.patch('tips', /^(middle|index|ring)_0\d_l/)))} см от пола, ноги ${legs.map((l) => l.knee.toFixed(0))}`);
    const q = b.hand('r');
    return one(b, log, { levels: { ...SIDE, gluteus_maximus: 0.6, hamstring: 0.6, 'deltoid_lateral@r': 0.6, 'deltoid_anterior@r': 0.5, 'triceps@r': 0.5 }, gear: [{ kind: 'abskettle', at: arr(q.hold), along: arr(q.dir), down: [0, -0.2, -1], r }] });
  },
  // Гриф закреплён на полу впереди: прямые руки опустили его конец к правому бедру, корпус повёрнут
  's406': (fig, log) => {
    const r = 0.025, slant = 10, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), feet = { r: { x: 0.33, z: 0, yaw: 16 }, l: { x: 0.33, z: 0, yaw: 0, heel: 14 } };
    b.yaw = -16; b.pitch = 9; b.spine = { flexion: [2, 2, 2, 2, 1], rotation: [-4, -6, -7, -8, -7] }; b.neck = { rotation: 2, flexion: -2 };
    b.arm.r.protraction = 0; b.arm.l.protraction = 16;
    balance(b, feet, { hip: 0.78, load: () => [[0.15, V(-0.3, 0.9, 0.3)]] }, log);
    const to = shoulders(b).add(V(-0.3, -0.385, 0.02)), y = 0.05, long = 1.78, from = V(0.1, y, to.z + Math.sqrt(long ** 2 - (to.y - y) ** 2 - (to.x - 0.1) ** 2)), d = from.clone().sub(to).normalize();
    grab(b, 'r', { p: to.clone().addScaledVector(d, 0.055), axis: d.clone().negate(), pole: V(-1, -0.2, -0.6) }, log);
    grab(b, 'l', { p: to.clone().addScaledVector(d, 0.155), axis: d, pole: V(0.6, -1, 0) }, log);
    return one(b, log, { levels: { ...SIDE, deltoid_anterior: 0.5, gluteus_maximus: 0.4, erector_spinae: 0.4 }, gear: [{ kind: 'absmine', from: arr(from), to: arr(to), plate: 0.215 }] });
  },
  // Прямое тело сильно наклонено вперёд, руки с петлями вытянуты вперёд и вверх
  's1212': (fig, log) => {
    const r = 0.0165, slant = 10, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), toe = tiptoe(fig, { x: 0.09, z: 0 }), lean = 47;
    b.pitch = lean; b.spine = { flexion: [1, 1, 1, 0, 0] }; b.neck = { flexion: [-1, -2, -2] };
    for (const s of SIDES) { b.leg[s] = { thigh: { flexion: 0, abduction: 0.5 }, shin: { flexion: 1 }, foot: {}, toes: {} }; Object.assign(b.arm[s], { protraction: 4, elevation: 14 }); }
    const t = toe.on(lean + 2), a = b.joint('foot_r').setX(t.p.x); b.shift.add(t.p).sub(a); b.legTo('r', { ...t, pole: V(0, 0, 1) }); b.mirror('r', ['leg']);
    const S = b.joint('upper_arm_r'), u = V(0, Math.sin(rad(28)), Math.cos(rad(28))), p = V(-0.2, S.y + u.y * 0.592, S.z + u.z * 0.592);
    grab(b, 'r', { p, axis: V(-1, 0, 0), pole: V(-1, 0, -0.3) }, log); b.mirror('r', ['arm']);
    log(`плечо ${S.toArray().map(cm)}, рукоять ${p.toArray().map(cm)}`);
    return one(b, log, { levels: { ...CORE, latissimus_dorsi: 0.45, deltoid_anterior: 0.35, serratus_anterior: 0.4 }, gear: [{ kind: 'absloops', anchor: [0, 2.35, 0.1], ends: [-1, 1].map((k) => ({ at: [k * 0.2, round(p.y), round(p.z)], along: [1, 0, 0] })), r, beam: true }] });
  },
  // Стопы на полу, таз высоко, ладони по очереди шагают вперёд
  's1156': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), feet = { x: 0.1, z: 0, yaw: 5 };
    b.pitch = 118; b.spine = { flexion: [6, 6, 5, 4, 3] }; b.neck = { flexion: [2, 2, 2] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 10 });
    b.hipsAt(V(0, 0.84, -0.09)); const legs = b.steps(feet), S = b.joint('upper_arm_r');
    log(`колени ${legs.map((l) => l.knee.toFixed(0))}, не достают ${legs.map((l) => l.miss.toFixed(0))}, плечо ${S.toArray().map(cm)}`);
    b.spine.rotation = [1, 1, 2, 2, 2];
    for (const [s, z] of [['r', S.z + 0.36], ['l', S.z + 0.12]]) palm(b, s, H, { touch: V(s === 'r' ? -0.18 : 0.18, 0, z), n: Y, dir: Z, pole: V(s === 'r' ? -0.6 : 0.6, 0.2, -1), wrist: -50, twist: -60 }, log);
    return one(b, log, { levels: { ...CORE, hamstring: 0.4, deltoid_anterior: 0.45, latissimus_dorsi: 0.3 } });
  },

  // ---------- упоры ----------
  's1233': (fig, log) => { const res = CORES['side-plank'](fig, log); return freeze(res, frameAt(res, 0.3)); },
  // Правая рука вытянута вперёд, тело стоит на левом предплечье и носках
  's1484': (fig, log) => {
    const b = new Body(fig), H = SOFT(fig); b.spine = { flexion: [2, 2, 1, 0, 0] }; b.neck = { flexion: [-2, -2, -2] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: -4 });
    const { pose, toe, wrist } = onForearms(b, { floor: F, foot: { x: 0.12 } }, log); pose({ thigh: 0, knee: 2 });
    Object.assign(b.arm.r, { protraction: 8, elevation: 16 });
    along1(b, 'r', H, V(-0.12, 0.16, 1), V(1, 0.3, 0), { twist: 0, bend: 6 });
    return one(b, log, { levels: { ...CORE, ...SIDE, deltoid_anterior: 0.5, gluteus_maximus: 0.3 }, gear: [{ kind: 'mat', width: 0.64, length: 1.83, thick: F, z: round((toe.ball.z + wrist.z + 0.08) / 2) }] });
  },
  // Тело лицом вверх прямой линией: ладони под плечами, опора на пятки
  's1005': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 });
    b.spine = { flexion: [-1, -1, 0, 0, 0] }; b.neck = { flexion: [3, 3, 3] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -14, elevation: -6 });
    const heel = b.heelOn('r', { x: 0.08, z: 0.9, y: F, yaw: 6, up: 52 });
    const lay = (p) => { b.pitch = p; for (const s of SIDES) b.leg[s] = { thigh: { flexion: -1, abduction: 0 }, shin: { flexion: 2 }, foot: {}, toes: {} }; const S = shoulders(b); b.shift.add(V(0, F + 0.545, 0)).sub(S); return (b.joint('foot_r').y - heel.p.y) * 100; };
    lay(root(lay, -68, -66, 1e-4)); heel.p.z = b.joint('foot_r').z; b.legTo('r', { ...heel, pole: V(-0.1, 1, 0) }); b.mirror('r', ['leg']);
    const S = b.joint('upper_arm_r');
    palm(b, 'r', H, { touch: V(S.x - 0.02, F, S.z + 0.045), n: Y, dir: V(-0.12, 0, 1), pole: V(-0.4, 0, -1), wrist: -75, twist: -20 }, log); b.mirror('r', ['arm']); b.fingers.l = H.fingers;
    log(`наклон ${b.pitch.toFixed(1)}, плечо ${S.toArray().map(cm)}`);
    return one(b, log, { levels: { ...CORE, gluteus_maximus: 0.7, hamstring: 0.5, erector_spinae: 0.5, triceps: 0.35, deltoid_posterior: 0.35 }, gear: [matGear(round((heel.p.z + S.z) / 2), { length: 1.8 })] });
  },
  // Ладони на полу, голени на мяче, колени подтянуты под живот
  's262': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }), R = 0.26;
    b.spine = { flexion: [10, 10, 9, 7, 4] }; b.neck = { flexion: [1, 0, 0] }; b.pitch = 106;
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: -2 });
    shouldersAt(b, V(0, 0.58, 0));
    const h = b.hips(), ky = 2 * R + 0.052, kz = h.z + Math.sqrt(Math.max(0.01, 0.4223 ** 2 - (h.y - ky) ** 2)), A = V(-0.055, 2 * R + 0.03, kz - 0.4);
    const leg = b.legTo('r', { p: A, q: footTurn(b, 'r', V(0, -1, 0.25), V(-0.05, -0.3, -1)), pole: V(-0.05, -0.2, 1) }); b.mirror('r', ['leg']);
    const c = V(0, R, kz - 0.27), shins = b.patch('shins', /^(shin|foot|toes)/); let gap = Infinity; const P = b.surface(shins), v = V(0, 0, 0); for (let i = 0; i < P.length; i += 3) gap = Math.min(gap, v.set(P[i], P[i + 1], P[i + 2]).sub(c).length() - R);
    b.shift.y -= gap + 0.012;
    const S = b.joint('upper_arm_r');
    palm(b, 'r', H, { touch: V(-0.2, 0, S.z + 0.05), n: Y, dir: V(-0.1, 0, 1), pole: V(-0.1, 0, -1), wrist: -70 }, log); b.mirror('r', ['arm']); b.fingers.l = H.fingers;
    log(`таз ${h.toArray().map(cm)}, колено ${b.joint('shin_r').toArray().map(cm)} сгиб ${leg.knee.toFixed(0)}, мяч z ${cm(c.z)}, зазор ${cm(gap)}, плечо ${S.toArray().map(cm)}`);
    return one(b, log, { levels: { ...CORE, ...HIP, deltoid_anterior: 0.4, serratus_anterior: 0.35 }, gear: [{ kind: 'absball', at: arr(c), r: R, soft: true }] });
  },
  // Колени на коврике, прямые руки укатили штангу далеко вперёд
  's42': (fig, log) => {
    const R = 0.1625, half = 0.25, slant = 8, b = new Body(fig, { ...gripFor(fig, 0.014, slant, log), slant }), kneel = onKnees(b, { floor: F }), u = 0.12;
    kneel.set(lerp(70, -3, u)); b.spine = { flexion: [3, 4, 3, 2, 1] }; b.neck = { flexion: -4 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 3, elevation: 10 });
    const high = 0.2, lay = (p) => { b.pitch = p; b.hipsAt(kneel.hip); return (b.joint('upper_arm_r').y - R - high) * 100; };
    b.pitch = 60; lay(root(lay, 62, 63, 1e-6)); kneel.legs();
    const S = b.joint('upper_arm_r'), p = V(-half, R, S.z + Math.sqrt(0.592 ** 2 - high ** 2 - (S.x + half) ** 2));
    grab(b, 'r', { p, axis: V(-1, 0, 0), pole: V(-1, -0.1, 0.1), wrist: -10 }, log); b.mirror('r', ['arm']); kneel.legs();
    log(`наклон ${b.pitch.toFixed(0)}, живот до пола ${cm(lowest(b, b.patch('belly', /^(spine|pelvis|scapula|clavicle)/)))}, плечо ${S.toArray().map(cm)}`);
    return one(b, log, { levels: { ...CORE, serratus_anterior: 0.4, latissimus_dorsi: 0.45, deltoid_anterior: 0.35 }, tracks: { bar: [R, round(p.z), 0] }, gear: [{ kind: 'barbell', plates: [10] }, { kind: 'mat', width: 0.6, length: 0.84, thick: F, z: -0.2 }] });
  },
  // Упор на брусьях, прямые ноги держатся вровень с полом
  's983': (fig, log) => {
    const B = { height: 1.2, width: 0.48, length: 0.8, r: 0.0215 }, slant = 18, b = new Body(fig, { ...gripFor(fig, B.r, slant, log), slant }), p = V(-B.width / 2, B.height - B.r, 0);
    b.pitch = -6; b.spine = { flexion: [4, 4, 3, 1, 0] }; b.neck = { flexion: [2, 1, 1] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: -12 });
    shouldersAt(b, V(0, p.y + 0.57, -0.08));
    for (let i = 0; i < 4; i++) { both(b, { thigh: 1, shin: 1, x: 0.05, point: 50 }); grab(b, 'r', { p, axis: V(0, 0, -1), pole: V(-0.5, 0, -0.87), wrist: -28, stiff: 1 }, i === 3 ? log : null); b.mirror('r', ['arm']); if (i < 3) { b.shift.z -= b.com().z; const far = b.joint('upper_arm_r').distanceTo(b.joint('hand_r')); b.shift.y += 0.508 - far; } }
    log(`центр тяжести ${cm(b.com().z)}, плечо ${b.joint('upper_arm_r').toArray().map(cm)}`);
    return one(b, log, { levels: { ...CORE, ...HIP, rectus_femoris: 0.6, triceps: 0.4, latissimus_dorsi: 0.35 }, gear: [{ kind: 'dipbars', z: 0, ...B }] });
  },
  // Предплечья на подлокотниках, спина у спинки, прямые ноги подняты до параллели с полом
  's980': (fig, log) => {
    const r = 0.0165, slant = 8, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), S0 = 1.5;
    b.pitch = -4; b.spine = { flexion: [3, 3, 2, 1, 0] }; b.neck = { flexion: [1, 1, 1] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 0, elevation: 6 });
    shouldersAt(b, V(0, S0, 0));
    both(b, { thigh: 4, shin: 3, x: 0.05, point: 48 });
    const S = b.joint('upper_arm_r'), E = V(-0.235, S.y - 0.262, S.z + 0.03), p = V(-0.2, E.y + 0.035, E.z + 0.335);
    grab(b, 'r', { p, axis: V(0, -1, -0.08).normalize(), pole: V(-0.4, -1, -0.3), rest: (h) => at(h.elbow, E, 400) }, log); b.mirror('r', ['arm']);
    const back = b.gap(b.patch('back', /^(pelvis|spine|scapula)/, (q, n) => n[2] < -0.3), Z, 0), low = lowest(b, b.patch('fore', /^(forearm|radius)(_ease\d)?_r/));
    log(`спина z ${cm(back)}, низ предплечья ${cm(low)}`);
    return one(b, log, { levels: { ...CORE, ...HIP }, gear: [{ kind: 'abschair', back: round(back + 0.012), high: [1.06, 1.62], arm: [round(low + 0.012), round(back - 0.05), round(p.z - 0.075), 0.225], grip: [0.2, round(p.y), round(p.z)], r }] });
  },

  // ---------- скамьи ----------
  // Скамья вниз головой: корпус поднят и повёрнут, руки у головы, локоть идёт к колену
  's202': (fig, log) => {
    const b = new Body(fig), tilt = 22, G = onDecline(b, { deck: { top: 0.42, tilt, width: 0.29, thick: 0.075, head: -0.36, length: 1.2 }, sink: { hips: 0.02, back: 0.012, head: 0 }, spine: 0, thigh: 14 }, log);
    const w = b.world(), ankle = Object.fromEntries(SIDES.map((s) => [s, { p: b.joint('foot_' + s, w), q: turnOf(w[b.id('foot_' + s)]) }])), h = b.hips(w), seat = b.patch('seat', /^(pelvis|thigh)/, (p, n) => n[2] < 0 && p[1] > 0.76 && p[1] < 0.95), n = V(0, Math.cos(rad(tilt)), -Math.sin(rad(tilt))), d = b.gap(seat, n, 0), low = sitOf(b);
    b.pitch += 94; b.spine = { flexion: [11, 13, 14, 14, 11], rotation: [5, 8, 10, 11, 10], side_bend: [0, 1, 1, 1, 1] }; b.neck = { flexion: [3, 3, 3], rotation: 2 }; b.arm.r.protraction = 8;
    for (let i = 0; i < 4; i++) { b.hipsAt(h); for (const s of SIDES) b.legTo(s, { ...ankle[s], pole: V(s === 'r' ? -0.12 : 0.12, 1, 0.4) }); h.addScaledVector(n, d + 0.009 - b.gap(low, n, 0)); }
    const hands = behindEars(b, {}, log); hands.put(['r'], { pole: V(-1, -0.35, 0.8), iters: 120 });
    b.arm.l.protraction = -4; hands.put(['l'], { pole: V(-1, 0.05, 0.15), iters: 120 });
    log(`грудь под ${(b.pitch + 90 + sum(b.spine.flexion)).toFixed(0)}°, локоть — колено ${cm(b.joint('forearm_r').distanceTo(b.joint('shin_l')))}`);
    return one(b, log, { levels: SIDE, gear: [G] });
  },
  // Скамья головой вверх: ноги подтянуты к груди, таз оторван от подушки
  's204': (fig, log) => bench(fig, log, { tilt: 24, up: (b, B, n, d) => {
    const Z0 = b.joint('spine_05').z, sp = [12, 13, 12, 8, 1], was = b.pitch + sum(b.spine.flexion ?? [0]);
    b.spine = { flexion: sp }; b.pitch = was - sum(sp) + 2;
    for (let i = 0; i < 3; i++) { both(b, { thigh: 128, shin: 30, x: 0.06, point: 38 }); b.shift.addScaledVector(n, -(b.gap(B.blades, n, 0) - d)); b.shift.z += Z0 - b.joint('spine_05').z; }
  } }),
  // Скамья головой вверх: прямые ноги подняты к потолку, спина прижата
  's1552': (fig, log) => bench(fig, log, { tilt: 32, up: (b) => { both(b, { thigh: 74, shin: 73, x: 0.05, point: 46 }); } }),
  // На скамье только лопатки: всё тело прямое, как доска, руки держат рукоять за головой
  's1279': (fig, log) => bench(fig, log, { tilt: 0, low: 0.85, up: (b, B, n, d) => {
    const line = 38, top = b.patch('top', /^(spine_0[45]|scapula|clavicle|neck)/, (p) => p[1] > 1.2 && Math.abs(p[0]) < 0.13), z = b.joint('spine_05').z;
    b.pitch = -90 - line - 4; b.spine = { flexion: [0, 0, 1, 2, 3] };
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: 0, abduction: -1 }, shin: { flexion: 1 }, foot: { dorsiflexion: -40 }, toes: {} };
    b.rest(top, Y, d, 0.002); b.shift.z += z - b.joint('spine_05').z;
    const nape = b.patch('skull', /^(head|neck_02)/); b.neck.flexion = root((k) => { b.neck.flexion = k; return (b.gap(nape, Y, d) + 0.004) * 100; }, 10, 11, 1e-3);
  } }),

  // ---------- блок и мяч ----------
  // Манжеты на лодыжках, трос от нижнего блока: колени подтянуты к груди, таз приподнят
  's125': (fig, log) => {
    const b = new Body(fig), B = backOf(b), C = { kind: 'column', z: 0.95, pulley: 0.24, hold: 'cuff', r: 0.0036 }, u = 0.55, leg = (k) => both(b, { thigh: lerp(90, 140, k), shin: lerp(0, 32, k), x: 0.075, point: 20 });
    const low = lieDown(b, F, () => leg(0), {}, log), z0 = b.joint('spine_05').z, flat = low.pitch + 90 + sum(low.spine), top = [15, 16, 15, 9, -3];
    b.spine.flexion = low.spine.map((v, i) => lerp(v, top[i], u)); b.pitch = -90 - sum(b.spine.flexion) + flat;
    leg(u); b.rest(B.blades, Y, F, 0.004); b.shift.z += z0 - b.joint('spine_05').z; leg(u);
    const hands = behindEars(b, {}, log); hands.put(['r'], { pole: V(-1, 0.05, 0.2), iters: 120 }); b.mirror('r', ['arm']);
    const w = b.world(), cuffs = SIDES.map((s) => cuffOn(fig, [w], { side: s, ring: s === 'r' ? 0 : 0 })), t = cuffs.map((c) => c.track(w)), wheel = wheelOf(C);
    log(`${liftsText(b, F)}, голеностоп ${b.joint('foot_r', w).toArray().map(cm)}`);
    return one(b, log, { levels: { ...CORE, ...HIP }, tracks: { cuff: t[0] }, gear: [{ ...C, cuff: cuffs[0].gear, rope: round(shortest(C, [cuffs[0].end(C, t[0])]) - 0.12) }, { kind: 'abscuff', cuff: cuffs[1].gear, r: C.r, wheel: arr(wheel), track: t[1] }, matGear(-0.3, { length: 1.35 })] });
  },
  // Сидя на скамье спиной к блоку: канат у головы, корпус скручен вперёд
  's129': (fig, log) => {
    const r = 0.0145, slant = 14, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), C = { kind: 'column', z: -0.95, pulley: 1.9, face: 1, hold: 'rope', r };
    sit(b, { top: 0.44, lean: 6, spine: [9, 10, 11, 10, 7], neck: [3, 3, 3], feet: { x: 0.17, z: 0.44, yaw: 12 }, seat: [-0.3, 0.12] }, log);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: 8 });
    ropeHands(b, C, { spot: V(-0.155, 1.56, 0.0), out: V(-0.35, -0.5, 1) }, log);
    return one(b, log, { levels: CORE, grips: 'r', gear: [{ ...C, rope: round(shortest(C, [strand(C, b.hand('r')).end]) - 0.2) }, { kind: 'bench', top: 0.44, width: 0.28, length: 0.79, thick: 0.08, from: -0.64, alone: true }] });
  },
  // На коленях у верхнего блока: корпус скручен и повёрнут, локоть идёт к противоположному колену
  's398': (fig, log) => {
    const r = 0.0145, slant = 14, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), C = { kind: 'column', z: 0.85, pulley: 1.98, hold: 'rope', r }, kneel = onKnees(b, { floor: F });
    b.pitch = 32; kneel.set(-16); b.spine = { flexion: [15, 16, 15, 14, 10] }; b.neck = { flexion: 3 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 10, elevation: 4 });
    b.hipsAt(kneel.hip); kneel.legs();
    ropeHands(b, C, { spot: V(-0.172, 1.65, 0.15), out: V(-0.3, -0.75, 0.65) }, log);
    b.spine = { ...b.spine, rotation: [3, 6, 8, 9, 8], side_bend: [0, 1, 2, 2, 1] }; b.hipsAt(kneel.hip); kneel.legs();
    log(`локоть ${b.joint('forearm_r').toArray().map(cm)}, колено ${b.joint('shin_l').toArray().map(cm)}`);
    return one(b, log, { levels: SIDE, grips: 'rl', gear: [{ ...C, rope: round(shortest(C, [strand(C, b.hand('r')).end]) - 0.2) }, { kind: 'mat', width: 0.6, length: 0.84, thick: F, z: -0.2 }] });
  },
  // Поясница на мяче, стопы на полу, плечи оторваны и скручены вперёд
  's913': (fig, log) => {
    const b = new Body(fig), R = 0.29, c = V(0, R, 0), back = b.patch('back', /^(pelvis|spine|scapula)/, (p, n) => n[2] < 0.2), foot = { x: 0.16, z: 0.76, yaw: 10 };
    b.pitch = -76; b.spine = { flexion: [1, 5, 10, 13, 12] }; b.neck = { flexion: [4, 4, 4] };
    b.hipsAt(V(0, 0.52, 0.28)); 
    for (let i = 0; i < 3; i++) { b.steps(foot); onSphere(b, back, c, R, V(0, 0.72, 0.7).normalize(), 0.017); }
    const legs = b.steps(foot), hands = behindEars(b, {}, log); hands.put(['r'], { iters: 100 }); b.mirror('r', ['arm']);
    log(`таз ${b.hips().toArray().map(cm)}, колени ${legs.map((l) => l.knee.toFixed(0))}, колено ${b.joint('shin_r').toArray().map(cm)}`);
    return one(b, log, { levels: CORE, gear: [{ kind: 'absball', at: arr(c), r: R, soft: true }] });
  },
};

/** Прядь каната у стойки C: от кулака к карабину. */
function strand(C, { hold, dir }) {
  const from = hold.clone().addScaledVector(dir, -0.05), mid = V(0, from.y, from.z), d = wheelOf(C).sub(mid).normalize(), knot = mid.addScaledVector(d, Math.sqrt(Math.max(0.0009, 0.26 ** 2 - from.x ** 2)));
  return { from, knot, end: knot.clone().addScaledVector(d, 0.09), d: knot.clone().sub(from).normalize() };
}
/** Кулаки с канатом у головы: spot — где правый кулак у стоящего человека, out — куда смотрит локоть в осях груди. */
function ropeHands(b, C, { spot, out }, log) {
  const kink = (h) => deg(Math.acos(Math.max(-1, Math.min(1, -strand(C, h).d.dot(h.dir))))), home = b.fig.joint(b.fig.pose({}).world, 'spine_05'), m = chestOf(b), P = spot.clone().sub(home).applyMatrix4(m), pole = out.clone().applyQuaternion(turnOf(m));
  b.setArms({ flexion: 100, abduction: 20, rotation: 0, elbow: 110, supination: -90 });
  let e;
  for (const k of [0.05, 0.3]) e = b.reach('r', (h) => [at(h.hold, P, 5000), kink(h) * k, elbowTo(h, pole, 160), (h.a.deviation - 10) * 0.4, (h.a.supination + 95) * 0.3], { iters: 200, stiff: 6, lim: { hand: [-32, 32] } });
  b.mirror('r', ['arm']);
  const h = b.hand('r'), l = strand(C, h);
  log(`кулак ${P.toArray().map(cm)}, излом каната ${kink(h).toFixed(0)}°, от каната до головы ${((toLine(b.surface(b.patch('head', /^(head|neck)/)), l.from, l.knot).gap - 0.0145) * 1000).toFixed(0)} мм, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
}
/** Лёжа на скамье с рукоятями за головой: up(b, участки спины, нормаль подушки, её расстояние) ставит корпус и ноги. */
function bench(fig, log, { tilt, up, low = 0.62 }) {
  const r = 0.0165, slant = 8, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), high = { 0: 0.45, 24: 0.74, 32: 0.8 }[tilt], width = 0.3, n = V(0, Math.cos(rad(tilt)), Math.sin(rad(tilt)));
  const legs = () => both(b, { thigh: tilt ? 60 : 20, shin: tilt ? 60 : 20, x: 0.05, point: 40 });
  let top = high;
  for (let i = 0; i < 4; i++) { legs(); b.lie({ top, width, sink: { hips: 0.02, back: 0.012, head: 0.004 }, tilt }); top = high - b.hinge * Math.tan(rad(tilt)); }
  b.lie({ top, width, sink: { hips: 0.02, back: 0.012, head: 0.004 }, tilt }); legs();
  const z = b.hinge, d = top * n.y + z * n.z - 0.012;
  up(b, backOf(b), n, tilt ? d : d - 0.004);
  // подушка кончается сразу за макушкой, рукоять — чуть дальше и выше неё
  const head = b.joint('head').sub(V(0, top, z)), along = V(0, Math.sin(rad(tilt)), -Math.cos(rad(tilt))), end = head.dot(along) + 0.2, foot = low - V(0, -top + high, -z).dot(along), g = [0.07, 0.045, 0.13, r], p = V(-g[2], top, z).addScaledVector(along, end + g[0]).addScaledVector(n, g[1]);
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 14 });
  grab(b, 'r', { p, axis: V(-1, 0, 0), pole: V(-0.35, n.y, n.z).addScaledVector(along, 0.1), wrist: 0 }, log); b.mirror('r', ['arm']);
  log(`скамья: сгиб z ${z.toFixed(2)}, край ${end.toFixed(2)}, плечо ${b.joint('upper_arm_r').toArray().map(cm)}, рукоять ${p.toArray().map(cm)}`);
  return one(b, log, { levels: { ...CORE, ...HIP, latissimus_dorsi: 0.35, ...(tilt ? {} : { external_oblique: 0.7, gluteus_maximus: 0.5 }) }, gear: [{ kind: 'abspad', top, z: round(z), tilt, up: round(end), low: round(foot), width, thick: 0.07, grip: g }] });
}
