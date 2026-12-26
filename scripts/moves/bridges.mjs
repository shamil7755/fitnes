// Хип-трасты и мостики: на полу, от скамьи, в тренажёре.
import * as THREE from 'three';
import { V, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, along, at, cm, elbowTo, flipQ, taking } from './lib/body.mjs';
import { clasp } from './lib/absfloor-clasp.mjs';
import { HOLD, breath, footTurn } from './lib/yoga-floor.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { crossArms } from './lib/posterior-arms.mjs';
import { air } from './lib/supine.mjs';
import { BRIDGE, MAT, palms } from './posterior.mjs';
import { T, barOnLap, bellOnLap, bridge, bisect, seatGap, soles } from './lib/bridges-floor.mjs';
import { EDGE, across, thrust } from './lib/bridges-bench.mjs';

/** Куда смотрит колено правой ноги, стоящей на полу: вверх и чуть наружу. */
const KNEE = V(-0.08, 1, 0.6);
const mat = (z = 0.39) => ({ kind: 'mat', ...MAT, z });
/** Ладони на коврике вдоль тела — как в обычном мостике. */
const flat = (fig, b, log, at = { x: 0.295, z: 0.482, pole: V(-1, -0.2, 0) }) => { const H = openHand(fig, { spread: 3 }, log); dress(b, H); return palms(b, H, at); };

/** Поворот левой стопы на вытянутой ноге: d — вдоль голени, up — куда смотрит колено, point — насколько вытянут носок, °. */
const footAhead = (fig, d, up, point) => { const c = Math.cos(point * Math.PI / 180), n = Math.sin(point * Math.PI / 180); return flipQ(footTurn(fig, up.clone().multiplyScalar(c).addScaledVector(d, n), d.clone().multiplyScalar(-c).addScaledVector(up, n))); };

export const moves = {
  // Одно колено подтянуто к груди, таз поднимает только правая нога
  'single-leg-glute-bridge': (fig, log) => {
    const b = new Body(fig), hands = flat(fig, b, log);
    const res = bridge(fig, log, b, {
      hands, rhythm: tempo(BRIDGE), gear: () => [mat()],
      legs: () => { b.leg.l = { thigh: { flexion: 104, abduction: 3 }, shin: { flexion: 104 }, foot: { dorsiflexion: -12 }, toes: {} }; return b.step('r', { x: 0.075, z: 0.86, yaw: 5, y: T, pole: KNEE }); },
      levels: { 'gluteal@r': 1, 'hamstring@r': 0.6, erector_spinae: 0.35, abs: 0.25, 'gluteus_medius@r': 0.7 },
    });
    log(`ладони сдвигаются не больше чем на ${hands.worst.toFixed(2)} мм`);
    return res;
  },

  // Подошвы вместе, колени разведены, на бёдрах гантель
  'frog-pump': (fig, log) => {
    const b = new Body(fig), legs = soles(b, { z: 0.8 });
    return bridge(fig, log, b, {
      legs, high: 19, hands: bellOnLap(b, { size: [0.071, 0.154], lap: { thigh: 0 }, down: [-0.05, -0.02], poles: [V(-0.7, -0.9, 0), V(-0.7, -0.9, 0)] }, log), rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.2 }, { id: 'up', dur: 1.1 }]),
      gear: () => [{ kind: 'dumbbell', kg: 20, r: 0.0165 }, mat()], levels: { gluteal: 1, gluteus_medius: 0.6, hamstring: 0.3, erector_spinae: 0.25 },
    });
  },

  // Таз всё время наверху, колени поочерёдно поднимаются к груди
  'bridge-march': (fig, log) => {
    const b = new Body(fig), hands = flat(fig, b, log), rhythm = taking([{ id: 'up', dur: 1 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 1 }, { id: 'touch', dur: 0.25 }], { first: 1 });
    const foot = { x: 0.1, z: 0.86, yaw: 5, y: T, pole: KNEE }, turn = (s) => new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('foot_' + s)]);
    let share = { r: 0, l: 0 }, ends = null;
    const legs = () => {
      if (!ends) return SIDES.map((s) => b.step(s, { ...foot, pole: s === 'r' ? KNEE : KNEE.clone().setX(-KNEE.x) }));
      return SIDES.map((s) => { const [a, c] = ends[s], k = share[s]; return b.legTo(s, { p: a.p.clone().lerp(c.p, k), q: a.q.clone().slerp(c.q, k), pole: V(s === 'r' ? -0.08 : 0.08, 1, 0.15) }); });
    };
    // наклон корпуса — как наверху обычного мостика; дальше он не меняется
    const still = bridge(fig, () => {}, b, { hands, legs, rhythm: tempo([{ id: 'hold', dur: 0.2 }]), levels: {}, gear: () => [] });
    ends = Object.fromEntries(SIDES.map((s) => { const a = { p: b.joint('foot_' + s), q: turn(s) }; air(b, s, { thigh: 97, shin: -6, x: 0.09, point: 22, out: 0.05 }); return [s, [a, { p: b.joint('foot_' + s), q: turn(s) }]]; }));
    legs();
    const hip = b.hips();
    const res = cycle(b, log, {
      rhythm, levels: { gluteal: 1, hamstring: 0.6, abs: 0.5, obliques: 0.35, erector_spinae: 0.3, iliacus: 0.4, psoas_major: 0.4, rectus_femoris: 0.3 }, gear: () => [mat()],
      pose: (_, t) => { for (const s of SIDES) share[s] = rhythm.u(t, s); legs(); hands(b, 1); return {}; },
    });
    log(`таз ${hip.toArray().map(cm).join(' ')}, сдвиг за цикл ${cm(b.hips().distanceTo(hip))} см, кадров подготовки ${still.frames.length}`);
    return res;
  },

  // Мягкий мяч зажат между коленями, спина поднимается с пола по позвонку
  'bridge-ball-squeeze': (fig, log) => {
    const b = new Body(fig), R = 0.09, hands = flat(fig, b, log), knee = b.patch('колено внутри', /^(thigh|shin)(_ease\d)?_r/, (p) => p[1] < 0.72 && p[1] > 0.25), foot = { x: 0.11, z: 0.86, yaw: 3, y: T };
    const ball = () => { const k = b.joint('shin_r'), h = b.joint('thigh_r'); return k.lerp(h, 0.06).add(V(0, 0.004, 0)).setX(0); };
    const squeeze = () => { let r; bisect((k) => { r = b.step('r', { ...foot, pole: V(-k, 1, 0.6) }); const c = ball(), P = b.surface(knee); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - R + 0.007; }, -0.6, 1.2, 14); b.mirror('r', ['leg']); return r; };
    return bridge(fig, log, b, {
      legs: squeeze, hands, roll: [3, 3, 2.5, 1.5, 0], after: () => ({ tracks: { ball: ball().toArray().map((v) => round(v)) } }),
      rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.7 }]),
      levels: { gluteal: 1, abductors: 0.8, hamstring: 0.5, abs: 0.35, erector_spinae: 0.2 }, gear: () => [{ kind: 'kneeball', r: R, flat: 0.95 }, mat()],
    });
  },

  // Поза йоги: грудь к подбородку, руки в замке под тазом
  'yoga-bridge': (fig, log) => {
    const b = new Body(fig), C = clasp(fig), own = Object.fromEntries(SIDES.map((s) => [s, b.patch('кисть ' + s, new RegExp(`^(hand|index|middle|ring|little|thumb).*_${s}$`))]));
    for (const s of SIDES) b.fingers[s] = C[s].fingers;
    const O = V(0, T + 0.047, 0.548);
    let first = true, worst = 0;
    const set = (iters) => SIDES.map((s) => planted(b, s, { p: C[s].p.clone().add(O), q: C[s].q, pole: V(s === 'r' ? -1 : 1, -0.4, 0), wrist: 0, k: 60, turnTo: 40, lim: { hand: [-40, 40] } }, { iters }));
    const hands = () => {
      if (first) {
        for (const s of SIDES) b.aimAt(s, C[s].p.clone().add(O), V(s === 'r' ? -1 : 1, -0.4, 0), 0);
        first = false;
      }
      const r = set(40);
      worst = Math.max(worst, ...r.map((e) => e.tilt), ...SIDES.map((s) => b.joint('hand_' + s).distanceTo(C[s].p.clone().add(O)) * 1000));
      return {};
    };
    const legs = () => SIDES.map((s) => b.step(s, { x: 0.115, z: 0.8, yaw: 2, y: T, pole: s === 'r' ? KNEE : KNEE.clone().setX(-KNEE.x) }));
    const res = bridge(fig, log, b, {
      legs, hands, spine: [[0, 0, 0, 0, 0], [-1, -2, -2, -3, -3]], girdle: { protraction: -14, elevation: -2 }, bottom: 0.1, high: 27, steep: true, rhythm: tempo(HOLD),
      levels: { gluteal: 1, hamstring: 0.6, erector_spinae: 0.6, quadriceps: 0.3, back_deltoids: 0.25 }, gear: () => [mat()],
    });
    const w = b.world();
    log(`замок: кисти над ковриком ${SIDES.map((s) => (b.gap(own[s], Y, T, w) * 1000).toFixed(1)).join(' и ')} мм, запястья довёрнуты или не на месте до ${worst.toFixed(1)}° / мм, под тазом ${cm(seatGap(b))} см`);
    return res;
  },

  // Скамья поперёк, лопатки на её крае, штанга с накладкой в сгибе бедра
  'hip-thrust': (fig, log) => {
    const b = new Body(fig, { slant: 10 }), pad = { r: 0.047, length: 0.4 };
    return thrust(fig, log, b, {
      feet: { x: 0.15, yaw: 10 }, hands: barOnLap(b, { half: 0.3, pad, poles: [V(-1, -0.15, 0.6), V(-1, -0.7, 0)] }), rhythm: tempo(BRIDGE),
      levels: { gluteal: 1, hamstring: 0.5, quadriceps: 0.4, erector_spinae: 0.3 }, gear: () => [{ kind: 'barbell', plates: [20] }, { kind: 'barpad', ...pad }, across()],
    });
  },
  'dumbbell-hip-thrust': (fig, log) => {
    const b = new Body(fig);
    return thrust(fig, log, b, {
      feet: { x: 0.14, yaw: 8 }, hands: bellOnLap(b, { size: [0.076, 0.161], slant: -16, poles: [V(-0.9, -0.75, 0.6), V(-0.7, -0.9, 0.2)] }, log), rhythm: tempo(BRIDGE),
      levels: { gluteal: 1, hamstring: 0.5, quadriceps: 0.4, erector_spinae: 0.3 }, gear: () => [{ kind: 'dumbbell', kg: 24, r: 0.0165 }, across()],
    });
  },
  // Одна нога на полу, другая вытянута: бёдра всё время рядом
  'single-leg-hip-thrust': (fig, log) => {
    const b = new Body(fig), long = b.rig.joints[b.id('shin_l')].offset.length() + b.rig.joints[b.id('foot_l')].offset.length();
    crossArms(fig, b, { girdle: { protraction: 16, elevation: 0 }, hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } } }, log);
    return thrust(fig, log, b, {
      feet: { x: 0.08, yaw: 5 }, girdle: { protraction: 16, elevation: 0 }, rhythm: tempo(BRIDGE), bottom: 0.08,
      legs: (u, step) => {
        const r = step('r'), h = b.joint('thigh_l'), d = b.joint('shin_r').sub(b.joint('thigh_r')).setX(0.0).normalize();
        const up = V(0, d.z, -d.y), q = footAhead(fig, d, up, 28);
        return [r, b.legTo('l', { p: h.addScaledVector(d, long * 0.997), q, pole: up })];
      },
      levels: { 'gluteal@r': 1, 'gluteus_medius@r': 0.7, 'hamstring@r': 0.6, 'quadriceps@r': 0.4, erector_spinae: 0.3, abs: 0.35, 'rectus_femoris@l': 0.35, 'iliacus@l': 0.3 }, gear: () => [across()],
    });
  },

  // Тренажёр: лопатки на крае подушки, поясной ремень пристёгнут к двум рычагам, руки держатся за рукояти по бокам
  'glute-drive-machine': (fig, log) => {
    const b = new Body(fig), pad = [0.475, 0.34, 0.56, 0.075], py = 0.08, edge = { ...EDGE, top: pad[0], deep: pad[1] }, axle = [pad[0] - 0.045, -0.06], side = 0.385, arm = 0.42, grip = [0.45, 0.575, 0.31];
    const { grip: fingers, offset } = gripFor(fig, 0.016, 6), hold = V(-grip[0], grip[1], grip[2]), poles = [V(-1, -0.3, 0.1), V(-1, -0.4, 0)], belly = 0.078, tall = 0.075;
    b.grasp({ grip: fingers, offset, slant: 6 });
    let first = true;
    const pelvis = () => b.world()[b.id('pelvis')], rest = fig.pose({}).world[b.id('pelvis')].clone(), turn = () => new THREE.Quaternion().setFromRotationMatrix(pelvis().clone().multiply(new THREE.Matrix4().extractRotation(rest).invert()));
    const hands = (_, u) => {
      const pole = poles[0].clone().lerp(poles[1], u);
      if (first) { b.aimAt('r', hold.clone().add(V(0.02, 0.06, -0.04)), pole, 0); first = false; }
      b.reach('r', (h) => [at(h.hold, hold), along(h.dir, V(0, -1, 0)), elbowTo(h, pole, 160)], { lim: { hand: [-40, 40] } });
      b.mirror('r', ['arm']);
      return { at: { r: hold } };
    };
    // контур ремня: самая широкая из форм таза за всё движение, в его осях
    const waist = b.patch('пояс', /^(pelvis|spine_0[12])/, (p, n) => p[1] > 0.7 && p[1] < 1.0), N = 25, rim = Array(N).fill(0), zc = 0.0;
    const measure = () => {
      const o = b.joint('pelvis'), q = turn().invert(), P = b.surface(waist), v = V(0, 0, 0);
      for (let i = 0; i < P.length; i += 3) {
        v.set(P[i], P[i + 1], P[i + 2]).sub(o).applyQuaternion(q);
        if (Math.abs(v.y - belly) > tall / 2) continue;
        const a = Math.atan2(v.x, v.z - zc) * 180 / Math.PI, k = Math.round((a + 96) / 8), r = Math.hypot(v.x, v.z - zc);
        if (k >= 0 && k < N && r < 0.24) rim[k] = Math.max(rim[k], r);
      }
    };
    const res = thrust(fig, log, b, {
      edge, bottom: 0.09, feet: { x: 0.15, yaw: 12, y: py }, hands, rhythm: tempo(BRIDGE),
      after: () => {
        measure();
        const h = b.hips(), back = V(0, 0, -1).applyQuaternion(b.turn()), c = h.addScaledVector(back, 0.035), o = b.joint('pelvis'), q = turn();
        return { tracks: { lever: round(Math.atan2(c.y - axle[0], c.z - axle[1])), pelvis: [...o.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))] } };
      },
      levels: { gluteal: 1, hamstring: 0.5, quadriceps: 0.4, erector_spinae: 0.25 }, gear: () => {
        const soft = rim.map((_, i) => Math.max(...[-1, 0, 1].map((d) => rim[i + d] ?? 0))).map((_, i, l) => ((l[i - 1] ?? l[i]) + l[i] + (l[i + 1] ?? l[i])) / 3);
        const ankle = b.joint('foot_r').z;
        return [{
          kind: 'glutedrive', pad, axle, arm, tail: [0.4, 28], side, plate: [py, round(ankle + 0.05), 0.42, 0.62], grip, r: 0.016,
          belt: soft.map((r, i) => { const a = (i * 8 - 96) * Math.PI / 180; return [round((r + 0.001) * Math.sin(a)), round(zc + (r + 0.001) * Math.cos(a))]; }), belly, tall,
        }];
      },
    });
    const l = res.extra.lever;
    log(`рычаг от ${(Math.min(...l) * 180 / Math.PI).toFixed(0)} до ${(Math.max(...l) * 180 / Math.PI).toFixed(0)}°, ремень ${rim.map((r) => (r * 100).toFixed(0)).join(' ')} см`);
    return res;
  },
};
