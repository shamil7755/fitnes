// Упражнения на силу хвата: прогулка и становая тяга «чемодан», пальцы со штангой и блинами, щипок, эспандер, ролл, растяжка кистей.
import * as THREE from 'three';
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo, spin, toLine } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { Girdle } from './lib/traps-shrug.mjs';
import { stroll } from './lib/traps-walk.mjs';
import { corner, onFeet } from './lib/hinge-bar.mjs';
import { cycle } from './lib/cycle.mjs';
import { root } from './lib/solve.mjs';
import { SOFT } from './lib/gait.mjs';
import { stand } from './lib/base.mjs';
import { openHand, planted } from './lib/hands.mjs';
import { gripping, pinching, rolling } from './lib/grips-fingers.mjs';

const BACKWARD = Z.clone().negate(); // рукоять в опущенной руке, ладонь к бедру: большой палец впереди
/** Большой палец, который не держит рукоять, а лежит рядом. */
const ASIDE = { thumb_01: { flexion: -6, abduction: 6, rotation: 4 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 14 } };
/** К каким углам стремятся раскрытые пальцы: рукоять лежит на последних фалангах, как на крючках. */
const HOOKS = [[8, 30, 46], [12, 38, 46], [10, 36, 46], [8, 32, 44]];
const CURL = [{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }];
const FINGERS = { flexor_digitorum_superficialis: 1, flexor_carpi_radialis: 0.8, palmaris_longus: 0.8, flexor_carpi_ulnaris: 0.8 };
/** Доля отрезка от a до b, плавно. */
const part = (u, a, b) => { const k = Math.min(1, Math.max(0, (u - a) / (b - a))); return k * k * (3 - 2 * k); };

/**
 * Сгибание пальцев стоя: руки висят, рукоять скатывается к кончикам пальцев и возвращается в кулак, в конце сгибается запястье.
 * place — где рукоять [x, z] (правая рука), axis — её направление, wrist — [внизу, наверху] сгиб кисти, supination — с чего начать подбор; track(p) — числа для снаряда.
 */
function fingerCurl(b, log, { hold, place, axis, wrist, supination, pole, track, levels, gear }) {
  let err = 0;
  const pose = (u, iters = 40) => {
    b.grasp(hold(part(u, 0, 0.8)));
    const bend = lerp(...wrist, part(u, 0.45, 1));
    const r = b.reach('r', (h) => [(h.hold.x - place[0]) * 1000, (h.hold.z - place[1]) * 1000, along(h.dir, axis), elbowTo(h, pole, 80), (h.a.elbow - 8) * 1.5, (h.a.hand - bend) * 1.5], { wrist: bend, iters, lim: { hand: [-40, 50] } });
    b.mirror('r', ['arm']);
    err = r.error;
    const p = V(place[0], b.hand('r').hold.y, place[1]);
    return { at: { r: p }, tracks: track(p) };
  };
  b.setArms({ flexion: 4, abduction: 10, elbow: 10, supination });
  for (let k = 12; k >= 0; k--) pose(k / 12, 100);
  for (const u of [0, 0.5, 1]) { for (let k = 0; k < 4; k++) pose(u); const h = b.hand('r'); log(`${u}: рукоять ${h.hold.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, ошибка ${err.toFixed(1)}, ${b.text()}`); }
  return cycle(b, log, { rhythm: tempo(CURL), pose, levels, gear });
}

export const moves = {
  // Хват снизу, руки опущены: гриф скатывается на последние фаланги, потом пальцы и запястья поднимают его
  'barbell-finger-curl': (fig, log) => {
    const b = stand(new Body(fig), { feet: { x: 0.19, z: 0, yaw: 12 }, hip: 0.862, lean: 1, spine: 0, neck: [1, 1, 1], load: [[0.25, V(0, 0.75, 0.16)]] }, log), y = 0.78;
    const P = b.surface(b.patch('front', /^(thigh|pelvis|spine_01)/)), z = 0.4 - toLine(P, V(-0.2, y, 0.4), V(0.2, y, 0.4)).gap + 0.014 + 0.022;
    log(`гриф в ${cm(z)} см, плечи z ${cm(b.joint('upper_arm_r').z)}`);
    return fingerCurl(b, log, {
      hold: rolling(fig, { r: 0.014, slant: [4, 14], open: HOOKS, thumb: ASIDE }, log), place: [-0.228, z], axis: X, wrist: [-4, 40], supination: -10, pole: V(0.25, 0, -1),
      track: (p) => ({ bar: [round(p.y), round(p.z)] }), levels: { ...FINGERS, biceps: 0.2 }, gear: () => [{ kind: 'barbell', plates: [10] }],
    });
  },

  // По блину в каждой руке, за край у прорези: блин опускается на кончики пальцев и поднимается обратно в кулак
  'plate-finger-curl': (fig, log) => {
    const b = stand(new Body(fig), { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.873, lean: 1, spine: 0, neck: [-1, 0, 0] }, log), z = b.joint('upper_arm_r').z + 0.02;
    return fingerCurl(b, log, {
      hold: rolling(fig, { r: 0.014, slant: [2, 8], open: HOOKS, thumb: ASIDE }, log), place: [-0.3, z], axis: BACKWARD, wrist: [0, 14], supination: -80, pole: V(-0.5, 0, -1),
      track: (p) => ({ plate: p.toArray().map((v) => round(v)) }), levels: { ...FINGERS, 'trapezius_upper': 0.25 }, gear: () => [{ kind: 'slotplates', kg: 10 }],
    });
  },

  // Одна тяжёлая гантель в правой руке, левая свободно качается: корпус не наклоняется, пол едет назад
  'suitcase-carry': (fig, log) => {
    const b = new Girdle(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), W = { kind: 'walkway', length: 1.3, width: 0.56, step: 0.2, top: 0.012, z: 0.03 };
    b.setArms({ flexion: 0, abduction: 12, elbow: 8, supination: -75, protraction: -5, elevation: 0 });
    b.fingers.l = SOFT;
    const arms = (body, f) => {
      const sh = body.joint('upper_arm_r'), swing = -0.012 * Math.cos(2 * Math.PI * f), z = sh.z + 0.015 + swing, a = (z - sh.z) / 0.6, x = sh.x - 0.105;
      body.reach('r', (h) => [(h.hold.x - x) * 1000, (h.hold.z - z) * 1000, along(h.dir, V(0, -Math.sin(a), -Math.cos(a))), elbowTo(h, V(-0.5, 0, -1), 160), (h.a.elbow - 6) * 3], { iters: 40, lim: { hand: [-32, 32] } });
      // свободная рука идёт вперёд вместе с правой ногой
      const k = Math.cos(2 * Math.PI * (f - 0.04));
      body.setArm('l', { flexion: 2 + 13 * k, abduction: 8, rotation: -12, elbow: 16 + 8 * k, supination: -86, hand: 4, deviation: 0 });
      return { at: { r: V(x, body.hand('r').hold.y, z) } };
    };
    return stroll(b, log, {
      walk: { step: 0.4, floor: W.top }, period: 4 / 3, strides: 3, hip: 0.8675 + W.top, first: 0.5, neck: [-1, 0, 0], arms, mark: W.step,
      rhythm: tempo([{ id: 'hold', dur: 4 }]), grips: 'r',
      levels: { 'obliques@l': 1, 'forearm@r': 1, abs: 0.6, 'obliques@r': 0.45, 'trapezius_upper@r': 0.7, lower_back: 0.35, gluteal: 0.2, quadriceps: 0.12, hamstring: 0.12, calves: 0.12, soleus: 0.12 },
      gear: (frames) => [W, ...dumbbells(24, { only: 'r' })(b, frames)],
    });
  },

  // Штанга стоит вдоль тела справа, её держит одна рука за середину: ноги и спина работают как в становой тяге, плечи ровно
  'suitcase-deadlift': (fig, log) => {
    const b = new Body(fig, { slant: 6 }), feet = { x: 0.115, z: 0, yaw: 8 }, x = 0.272, floor = 0.225, share = 0.45, z = b.arch(feet) + 0.02, on = onFeet(b, feet);
    b.fingers.l = SOFT;
    b.neck = { flexion: 0 };
    const lean = corner(62, 60, 1, 1.5), turn = new THREE.Quaternion().setFromAxisAngle(Y, -Math.PI / 2).toArray().map((v) => round(v, 1e5));
    let hz = -0.2, low = 88, hold = V(0, 0, 0), err = 0;
    const pose = (u, iters = 40) => {
      const knee = corner(low, 32, 4, 1.4)(u);
      b.pitch = lean(u); b.spine = { flexion: [0, 0, -1, -1, 0] }; b.neck = { flexion: lerp(-7, -0.5, u) };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(5, -4, u), elevation: s === 'r' ? lerp(-6, -4, u) : -2 });
      for (let i = 0; i < 4; i++) { on(knee, hz); hz += (z - 0.015 - b.com([[share, V(-x, hold.y || 0.3, z)]]).z) * 0.85; }
      on(knee, hz);
      const r = b.reach('r', (h) => [(h.hold.x + x) * 1000, (h.hold.z - z) * 1000, along(h.dir, BACKWARD), elbowTo(h, V(-0.6, 0, -1), 160), (h.a.elbow - 6) * 3], { iters, lim: { hand: [-32, 32] } });
      err = r.error; hold = b.hand('r').hold;
      // свободная рука просто висит
      b.aim('l', { u: V(0.13, -1, lerp(0.1, 0.03, u)).normalize(), m: V(-0.35, 0, 1), bend: lerp(16, 13, u), twist: -8 });
      const p = V(-x, hold.y, z);
      return { at: { r: p }, tracks: { rod: [...p.toArray().map((v) => round(v)), ...turn] } };
    };
    b.pitch = 0; on(8, 0);
    b.setArm('r', { flexion: 0, abduction: 12, elbow: 10, supination: -80 });
    for (let k = 12; k >= 0; k--) pose(k / 12, 100);
    low = root((v) => { low = v; pose(0); pose(0); return hold.y - floor; }, 88, 90, 2e-5, 10);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) {
      pose(u);
      const h = b.hand('r'), leg = b.patch('leg', /^(thigh|shin|foot)(_ease\d)?_r/), P = b.surface(leg);
      let out = 0; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - hold.y) < 0.02) out = Math.min(out, P[i]);
      log(`${u}: колено ${b.leg.r.shin.flexion.toFixed(0)}°, наклон ${b.pitch.toFixed(0)}°, гриф ${cm(hold.y)}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, таз ${cm(b.hips().y)} ${cm(b.hips().z)}, от ноги до оси грифа ${cm(x + out)} см, ошибка ${err.toFixed(1)}, ${b.text()}`);
    }
    for (let k = 12; k >= 0; k--) pose(k / 12);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2 }]), pose,
      levels: { quadriceps: 1, gluteus_maximus: 0.8, 'obliques@l': 0.9, 'obliques@r': 0.4, abs: 0.4, lower_back: 0.7, hamstring: 0.6, 'forearm@r': 0.7, 'trapezius@r': 0.5, calves: 0.2 },
      gear: () => [{ kind: 'sidebar', plates: [20] }],
    });
  },

  // Рука согнута в локте, эспандер стоит в кулаке пружиной вверх: пальцы сводят рукояти и медленно отпускают
  'hand-gripper': (fig, log) => {
    const G = gripping(fig, { r: 0.0112, top: 0.066, gap: 0.0258, slant: -2, side: 54, low: 0.019, open: 20, shut: 1, fingers: [[[39, 34, 20], [36, 44, 22], [27, 40, 18], [20, 36, 18]], [[56, 60, 24], [57, 70, 25], [52, 66, 28], [46, 62, 28]]], thumb: [6, 32, 28, 14, 20] }, log);
    const b = new Body(fig, G.hold);
    b.fingers.l = SOFT;
    stand(b, { feet: { x: 0.12, z: 0, yaw: 10 }, hip: 0.873, lean: 1, spine: 0, neck: [6, 6, 5] }, log);
    b.setArm('l', { flexion: -9, abduction: 10, rotation: -8, elbow: 16, supination: -82, hand: 4 });
    b.setArm('r', { flexion: 12, abduction: 8, rotation: -14, elbow: 84, supination: -82 });
    const sh = b.joint('upper_arm_r'), p = V(-0.17, sh.y - 0.2, sh.z + 0.35), axis = V(0.05, -1, -0.12).normalize();
    b.fingers.r = G.fingers(0);
    for (let i = 0; i < 3; i++) b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, V(-0.35, -1, -0.4), 160)], { lim: { hand: [-32, 32] } });
    log(`рука: ${b.text()}, локоть ${b.joint('forearm_r').toArray().map(cm).join(' ')}`);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.1 }, { id: 'top', dur: 1.1 }, { id: 'down', dur: 1.8 }]), grips: 'r', warm: false,
      pose: (u) => { b.fingers.r = G.fingers(u); return { at: { r: b.hand('r').hold }, tracks: { squeeze: [round(rad(G.angle(u)), 1e5)] } }; },
      levels: Object.fromEntries(Object.entries({ ...FINGERS, forearm: 0.6 }).map(([k, v]) => [k + '@r', v])),
      gear: () => [{ kind: 'gripper', r: 0.0112, top: 0.066, gap: 0.0258, side: 54 }],
    });
  },

  // Два гладких блина висят под ладонью: пальцы на одной стороне, большой на другой. Постоять, поставить на платформу и снова поднять
  'plate-pinch': (fig, log) => {
    const wide = 0.036, r = 0.1625, H = pinching(fig, { wide, r, fingers: [[27, 6, 3], [29, 8, 4], [28, 8, 4], [25, 6, 3]], thumb: [6, 30, 30, 2, 2], tilt: -32 }, log);
    const b = new Body(fig, { grip: H.grip, offset: H.offset, slant: H.slant }), x = 0.3;
    b.fingers.l = SOFT;
    let z = 0.03, y = 0;
    const pose = (u, t = 0, iters = 40) => {
      const breath = 0.4 * Math.sin(2 * Math.PI * Math.min(1, t / 3)) * (t < 3 ? 1 : 0);
      stand(b, { feet: { x: 0.125, z: 0, yaw: 10 }, hip: lerp(0.755, 0.872, u), lean: lerp(17, 1, u), spine: [0, 0, 0, -breath, -breath], neck: lerp(-3, 0, u) });
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(2, -4, u), elevation: s === 'r' ? -5 : -2 });
      b.reach('r', (h) => [(h.hold.x + x) * 1000, (h.hold.z - z) * 1000, along(h.dir, BACKWARD), along(H.down.clone().transformDirection(h.m), Y.clone().negate()), elbowTo(h, V(-0.6, 0, -1), 160), (h.a.elbow - 6) * 3], { iters, lim: { hand: [-40, 40] } });
      b.aim('l', { u: V(0.15, -1, lerp(0.08, 0.03, u)).normalize(), m: V(-0.35, 0, 1), bend: 14, twist: -8 });
      y = b.hand('r').hold.y;
      const p = V(-x, y, z);
      return { at: { r: p }, tracks: { pinch: p.toArray().map((v) => round(v)) } };
    };
    b.setArms({ flexion: 0, abduction: 12, elbow: 10, supination: -80 });
    pose(1, 0, 150); z = b.joint('upper_arm_r').z + 0.03;
    for (let k = 0; k <= 10; k++) pose(1 - k / 10, 0, 100);
    const low = y - 2 * r;
    log(`внизу блины на высоте ${cm(low)} см, плечо z ${cm(b.joint('upper_arm_r').z)}, ${b.text()}`);
    for (let k = 0; k <= 10; k++) pose(k / 10);
    log(`стоя: блины на высоте ${cm(y - 2 * r)} см, ${b.text()}`);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.5 }]), pose,
      levels: { ...Object.fromEntries(Object.entries({ ...FINGERS, forearm: 0.7 }).map(([k, v]) => [k + '@r', v])), 'trapezius_upper@r': 0.3 },
      gear: () => [{ kind: 'pinchplates', kg: 10, r, wide }, { kind: 'stepbox', top: round(low), width: 0.28, depth: 0.42, at: [-x - 0.035, round(z)] }],
    });
  },

  // Прямые руки держат ролл перед собой, кисти по очереди крутят его на себя: шнур наматывается, груз поднимается; потом так же вниз
  'wrist-roller': (fig, log) => {
    const R = 0.0165, own = gripFor(fig, R, 14, log), b = new Girdle(fig, { ...own, slant: 14 }), half = 0.19, spool = 0.034, turn = 25, strokes = 4, load = V(0, 1.1, 0.45);
    for (let i = 0; i < 2; i++) stand(b, { feet: { x: 0.14, z: 0, yaw: 10 }, hip: 0.87, lean: -1, spine: [0, -1, -1, -1, 0], neck: [1, 1, 1], load: [[0.08, load]] }, i ? log : null);
    const sh = b.joint('upper_arm_r'), P = V(0, sh.y - 0.03, sh.z + 0.568), out = V(...fig.meta.anchors.palm_r.back).negate().normalize();
    // возвращается слегка раскрытая кисть: пальцы не держат, а скользят по рукояти
    const hold = (open) => ({ grip: Object.fromEntries(Object.entries(own.grip).map(([k, a]) => [k, k.startsWith('thumb') ? { ...a, abduction: (a.abduction ?? 0) + (k === 'thumb_01' ? 6 * open : 0), flexion: a.flexion * (1 - 0.25 * open) } : { ...a, flexion: a.flexion * (1 - 0.2 * open) }])), offset: V(...own.offset).addScaledVector(out, 0.004 * open).toArray(), slant: 14 });
    const RHYTHM = tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 3.2 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 3.2 }]);
    let err = 0;
    const pose = (_, t, iters = 40) => {
      const s = t < 0.4 ? 0 : t < 3.6 ? (t - 0.4) / 0.8 : t < 4 ? strokes : strokes - (t - 4) / 0.8, i = Math.min(strokes - 1, Math.floor(s + 1e-9)), k = Math.min(1, Math.max(0, s - i)), e = k * k * (3 - 2 * k);
      const open = Math.sin(Math.PI * e) ** 0.8 || 0;
      SIDES.forEach((side, j) => {
        const works = i % 2 === j, phi = lerp(-turn, turn, works ? e : 1 - e), o = works ? 0 : open;
        b.grasp(hold(o), [side]);
        Object.assign(b.arm[side], { protraction: 6, elevation: 2, upward: 6 });
        const p = V(side === 'r' ? -half : half, P.y, P.z), sign = side === 'r' ? -1 : 1, palm = Y.clone().negate().applyQuaternion(spin(X, -phi + 6));
        err = Math.max(err, b.reach(side, (h) => [at(h.hold, p), along(h.dir, X.clone().multiplyScalar(sign)), along(h.palm, palm, 40), elbowTo(h, V(sign * 0.9, -0.6, 0), 60)], { iters, stiff: 0.3, lim: { hand: [-50, 50] } }).error);
      });
      const a = -rad(2 * turn) * (i + e);
      return { at: { r: V(-half, P.y, P.z), l: V(half, P.y, P.z) }, tracks: { bar: [round(P.y), round(P.z), round(a, 1e5)] } };
    };
    for (const s of SIDES) b.aimAt(s, V((s === 'r' ? -1 : 1) * (half + 0.01), P.y + 0.03, P.z - 0.08), V(s === 'r' ? -0.9 : 0.9, -0.6, 0), -90);
    for (let i = 0; i < 4; i++) pose(0, 0, 150);
    for (const t of [0, 0.8, 1.2]) { pose(0, t); err = 0; pose(0, t); const h = b.hand('r'); log(`${t} с: правая кисть ${b.text()}; левая ${b.text('l')}; запястье ${h.wrist.toArray().map(cm).join(' ')}, ошибка ${err.toFixed(1)}`); }
    return cycle(b, log, {
      rhythm: RHYTHM, pose, levels: { extensor_carpi_radialis_longus: 1, extensor_carpi_radialis_brevis: 1, extensor_carpi_ulnaris: 1, extensor_digitorum: 1, forearm: 0.7, deltoid_anterior: 0.6, deltoid_lateral: 0.3 },
      gear: () => [{ kind: 'wristroll', r: R, spool, half: 0.29, cord: 0.56, kg: 5 }],
    });
  },

  // Ладони сложены, пальцы вверх: руки опускаются от груди к животу, локти в стороны, внизу — удержание
  'prayer-wrist-stretch': (fig, log) => {
    const H = openHand(fig, { spread: -4, curl: [1, 2, 2] }, log), b = new Body(fig);
    for (const s of SIDES) b.fingers[s] = H.fingers;
    let r;
    const pose = (u, t = 0) => { // u = 1 — внизу, в растяжке
      const breath = t < 3 ? 0.4 * Math.sin((2 * Math.PI * t) / 3) : 0;
      stand(b, { feet: { x: 0.12, z: 0, yaw: 10 }, hip: 0.873, lean: 1, spine: [0, 0, 0, -breath, -breath], neck: [2, 2, 2] });
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: 3, elevation: -3 });
      const S = b.joint('upper_arm_r'), a = rad(lerp(78, 84, u)), p = V(-H.lift, S.y - lerp(0.13, 0.25, u), S.z + lerp(0.235, 0.215, u)), pole = V(-1, lerp(-0.9, -0.25, u), lerp(-0.1, 0, u));
      if (!r) b.aimAt('r', p, pole, 0);
      r = planted(b, 'r', { p, q: H.turn(V(-1, 0, 0), V(0, Math.sin(a), Math.cos(a))), pole, k: 100, wrist: lerp(-45, -80, u), rest: (h) => (h.a.supination - lerp(-110, -126, u)) * 0.3 }); // при кисти под 90° поворот предплечья неоднозначен: держим его, иначе он перескакивает
      b.mirror('r', ['arm']);
      return {};
    };
    const own = b.patch('кисть', /^(hand|thumb|radius|forearm).*_r$/), body = b.patch('живот', /^(spine|pelvis)/, (p, n) => n[2] > 0);
    for (let k = 0; k <= 10; k++) pose(k / 10);
    for (const u of [1, 0.5, 0]) {
      for (let k = 0; k < 3; k++) pose(u);
      const h = b.hand('r'), P = b.surface(own), Q = b.surface(body); let near = Infinity;
      for (let i = 0; i < P.length; i += 9) for (let j = 0; j < Q.length; j += 9) near = Math.min(near, Math.hypot(P[i] - Q[j], P[i + 1] - Q[j + 1], P[i + 2] - Q[j + 2]));
      log(`${u}: запястье ${h.wrist.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, до живота ${cm(near)} см, ${b.text()}`);
    }
    for (let k = 0; k <= 10; k++) pose(k / 10);
    return cycle(b, log, { rhythm: tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }]), pose, levels: { ...Object.fromEntries(Object.keys(FINGERS).map((n) => [n, 1])), forearm: 0.5 }, gear: () => [] });
  },
};
