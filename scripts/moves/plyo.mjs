// Прыжки на тумбу, через скамью, в длину и с подтягиванием коленей, броски мяча в пол, челночный бег.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, X, cm, spin } from './lib/body.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { curve, leap, loop } from './lib/jumps-air.mjs';
import { LOOSE, armToLeg, ease, hullOf, mover, nearBox, sideArms, swingArm, tracks, trunk, under } from './lib/plyo-body.mjs';
import { across } from './lib/plyo-across.mjs';
import { shuttle } from './lib/plyo-shuttle.mjs';

const QUADS = { rectus_femoris: 1, vastus_lateralis: 1, vastus_medialis: 1 };
const CALVES = { gastrocnemius_medial: 0.8, gastrocnemius_lateral: 0.8, soleus: 0.7 };

export const moves = {
  // толчок в момент 0; через 0,46 с — на тумбе; выпрямиться, спуститься спиной вперёд шагом
  'box-jump': (fig, log) => {
    const T = 4.8, AIR = 0.46, BOX = { top: 0.45, width: 0.6, depth: 0.52, front: 0.4 }, Z = 0.57, FROM = 0.2, S = { x: 0.12, yaw: 9 };
    const b = new Body(fig, { grip: LOOSE });
    const body = tracks({
      pitch: [[-0.62, 22], [-0.3, 46, 0], [0, 10, -90], [0.24, 26], [AIR, 34], [0.68, 44, 0], [1.25, 2, 0], [1.6, 2, 0], [2.0, 14], [2.4, 24, 0], [2.85, 12], [3.3, 2, 0], [3.7, 2, 0]],
      spine: [[-0.3, 14, 0], [0, -4], [0.26, 20], [0.68, 16], [1.25, 0, 0], [1.6, 0, 0], [2.4, 12, 0], [3.3, 0, 0], [3.7, 0, 0]],
      neck: [[-0.3, -26, 0], [0, -4], [0.3, -8], [0.68, -20, 0], [1.25, 0, 0], [1.6, 0, 0], [2.4, 6, 0], [3.3, 0, 0], [3.7, 0, 0]],
    }, T);
    const arm = tracks({
      a: [[-0.95, 25], [-0.34, -52, 0], [-0.02, 75], [0.13, 112, 0], [AIR, 70], [0.7, 48, 0], [1.3, -2, 0], [1.65, -2, 0], [2.2, 14, 0], [2.6, 14], [3.3, -2, 0], [3.7, -2, 0]],
      out: [[-0.34, 14, 0], [0.13, 12, 0], [0.7, 16, 0], [1.3, 9, 0], [2.3, 20, 0], [3.3, 9, 0]],
      bend: [[-0.95, 30], [-0.34, 22, 0], [0, 50], [0.2, 40, 0], [0.7, 50, 0], [1.3, 14, 0], [1.65, 14, 0], [2.3, 30, 0], [3.3, 14, 0], [3.7, 14, 0]],
      inward: 0.2, twist: [[-0.34, 0], [0.2, 20], [0.7, 15], [1.3, 0, 0], [3.7, 0, 0]],
    }, T);
    // пока левая нога сходит с тумбы и сгибается, левая рука отведена чуть дальше: кисть обходит бедро
    const aside = curve([[2.35, 0, 0], [2.78, 1, 0], [3.02, 1, 0], [3.5, 0, 0]]);
    const posture = (t) => { const a = arm(t), k = t > 2.35 && t < 3.5 ? aside(t) : 0; trunk(b, body(t)); swingArm(b, 'r', a); b.mirror('r', ['arm']); if (k > 0) swingArm(b, 'l', { ...a, out: a.out + 11 * k }); };
    const jump = { keys: [[0.3, 26, 50, -40], [0.62, 68, 92, -14], [0.86, 74, 84, 4]] };
    const top = { ...S, z: Z, floor: BOX.top }, land = curve([[AIR, 16, -190], [AIR + 0.09, 2, -20], [AIR + 0.16, 0, 0]]);
    // спуск: стопа уходит назад за край, потом вниз
    const back = { heel: 38, along: (k) => ease(k / 0.8), height: curve([[0, BOX.top, 0], [0.24, BOX.top + 0.05, 0], [0.5, BOX.top - 0.02], [1, 0, -0.25]]) };
    const off = curve([[T - 0.14, 0, 0], [T, 48, 720]]), touch = (t0) => (t) => 26 * (1 - ease((t - t0) / 0.34));
    const plants = {
      r: [{ ...S, z: 0, on: 2.5, off: T, heel: (t) => touch(2.5)(t) + (t > T - 0.14 ? off(t) : 0), swing: jump }],
      l: [{ ...S, z: 0, on: 3.16, off: T, heel: (t) => touch(3.16)(t) + (t > T - 0.14 ? off(t) : 0), swing: jump }],
    };
    plants.r.unshift({ ...top, on: AIR, off: 1.72, heel: (t) => land(t) + 24 * ease((t - 1.5) / 0.22), swing: back });
    plants.l.unshift({ ...top, on: AIR, off: 2.62, heel: (t) => land(t) + 30 * ease((t - 2.15) / 0.45), swing: back });
    let com = (t) => V(0, 1, 0.05);
    const M = mover(b, { period: T, plants, com: (t) => com(t), posture });
    const at = (z, y = 0.9) => V(0, y, z), lv = (t, k, z, y) => { const r = M.level(t, k, at(z, y)); log(`${t.toFixed(2)} колено ${k}: ц.т. ${cm(r)}`); return r; };
    b.hipsAt(V(0, 0.8, 0));
    const deep = lv(T - 0.3, 88, 0.06), y0 = lv(T, 14, 0.17, 1), stand = lv(3.7, 5, 0.05), y1 = lv(AIR, 66, Z + 0.02, 1.3), low = lv(0.68, 92, Z + 0.06, 1.3), up = lv(1.4, 8, Z + 0.05, 1.4);
    log(`прыжок: отрыв ${cm(y0)}, касание ${cm(y1)}, вверх на ${cm(((y1 - y0) / AIR + 4.905 * AIR) ** 2 / 19.62)} см`);
    const y = curve([...leap(0, AIR, y0, y1), [0.68, low, 0, 6], [1.3, up, 0], [1.6, up, 0], [2.5, 0.995, -0.38], [2.8, 0.935], [3.35, stand, 0], [3.75, stand, 0], [T - 0.32, deep, 0, 9]], T);
    const z = curve([[0, 0.17, (Z - 0.17) / AIR, 0], [AIR, Z, (Z - 0.17) / AIR, 0], [0.7, Z + 0.07, 0], [1.3, Z + 0.05, 0], [1.6, Z + 0.05, 0], [2.5, 0.29, -0.55], [2.95, 0.085], [3.35, 0.05, 0], [3.8, 0.05, 0], [T - 0.32, 0.055, 0.02]], T);
    const x = curve([[1.35, 0, 0], [1.75, 0.085, 0], [2.2, 0.075], [2.62, -0.05], [2.95, -0.085, 0], [3.4, 0, 0], [T - 0.3, 0, 0]], T);
    com = (t) => V(x(t), y(t), z(t));
    const legs = b.patch('legs', /^(thigh|shin|foot|toes)/), solid = { x: [-BOX.width / 2, BOX.width / 2], y: [0, BOX.top], z: [BOX.front, BOX.front + BOX.depth] };
    const rows = [], res = loop(b, log, {
      rhythm: tempo([{ id: 'up', dur: 1.05 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 1.75 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: T - 3.55 }]),
      levels: { ...QUADS, gluteal: 0.9, ...CALVES, hamstring: 0.45, front_deltoids: 0.3 }, gear: () => [{ kind: 'stepbox', top: BOX.top, width: BOX.width, depth: BOX.depth, at: [0, BOX.front + BOX.depth / 2] }],
      pose: (time) => { const t = (time + FROM) % T; M.solve(t); const n = nearBox(b.surface(legs), solid); rows.push(`${time.toFixed(2)} ${M.text(t)} | до тумбы ${cm(n.m)}, пол ${under(b).toFixed(0)} мм`); return {}; },
    });
    rows.slice(-res.frames.length).forEach((r) => log(r));
    res.extra.hull = hullOf(b, res.frames);
    return res;
  },

  // прыжок на месте: колени в верхней точке — у ладоней
  'tuck-jump': (fig, log) => {
    const T = 1.9, AIR = 0.5, FROM = 0.25, S = { x: 0.11, z: 0, yaw: 8 }, Z = 0.075;
    const b = new Body(fig, { grip: LOOSE });
    const body = tracks({
      pitch: [[-0.36, 34, 0], [0, 5, -60], [0.25, 12, 0], [AIR, 9], [0.72, 36, 0], [1.14, 4, 0]],
      spine: [[-0.34, 8, 0], [0, -2], [0.25, 20, 0], [AIR, 4], [0.72, 10, 0], [1.14, 0, 0]],
      neck: [[-0.34, -24, 0], [0, -2], [0.25, -12, 0], [AIR, -8], [0.72, -26, 0], [1.14, -2, 0]],
    }, T);
    const arm = tracks({ a: [[-0.34, 16, 0], [0, 28], [0.25, 24, 0], [0.72, 18, 0], [1.14, 24, 0]], out: 16, bend: [[-0.34, 84, 0], [0.02, 72], [0.25, 54, 0], [0.72, 80, 0], [1.14, 80, 0]], inward: 0.42, twist: -72, hand: -4 }, T);
    const posture = (t) => { trunk(b, body(t)); swingArm(b, 'r', arm(t)); b.mirror('r', ['arm']); };
    const down = curve([[AIR, 32, -520], [AIR + 0.09, 4, -40], [AIR + 0.17, 0, 0]]), up = curve([[T - 0.13, 0, 0], [T, 46, 720]]);
    const plant = { ...S, on: AIR, off: T, heel: (t) => (t < 1 ? down(t) : up(t)), swing: { keys: [[0.26, 42, 62, -44], [0.5, 112, 128, -22], [0.74, 58, 78, -26]] } };
    let com = (t) => V(0, 1, Z);
    const M = mover(b, { period: T, plants: { r: [plant], l: [plant] }, com: (t) => com(t), posture }), lv = (t, k, y) => { const r = M.level(t, k, V(0, y, Z)); log(`${t.toFixed(2)} колено ${k}: ц.т. ${cm(r)}`); return r; };
    b.hipsAt(V(0, 0.8, 0));
    const y0 = lv(T, 12, 1), y1 = lv(AIR, 24, 1), low = lv(0.72, 74, 0.9), stand = lv(1.17, 12, 0.95), deep = lv(T - 0.36, 72, 0.9);
    const y = curve([...leap(0, AIR, y0, y1), [0.72, low, 0, 9], [1.17, stand, 0], [T - 0.36, deep, 0, 9]], T);
    com = (t) => V(0, y(t), Z);
    const rows = [], res = loop(b, log, {
      rhythm: tempo([{ id: 'down', dur: 0.5 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: T - 1.1 }]),
      levels: { ...QUADS, hamstring: 0.8, gluteal: 0.7, ...CALVES, iliacus: 0.6, psoas_major: 0.6, abs: 0.5 }, gear: () => [],
      pose: (time) => { const t = (time + FROM) % T; M.solve(t); const h = b.hand('r'), k = b.joint('shin_r'); rows.push(`${time.toFixed(2)} ${M.text(t)} | кисть ${h.hold.toArray().map(cm).join(' ')} колено ${k.toArray().map(cm).join(' ')} пол ${under(b).toFixed(0)} мм`); return {}; },
    });
    rows.slice(-res.frames.length).forEach((r) => log(r));
    res.extra.hull = hullOf(b, res.frames);
    return res;
  },

  // «звёздочка» без прыжка: шаг в сторону одной ногой, обратно, потом другой
  'step-jack': (fig, log) => {
    const T = 2.4, FROM = 0.5, HOME = { x: 0.085, z: 0, yaw: 7 }, WIDE = { x: 0.5, z: 0, yaw: 14 }, OUT = [0.02, 0.4], IN = [0.64, 1.02];
    const b = new Body(fig, { grip: LOOSE }), wave = (t) => { const x = ((t % (T / 2)) + T / 2) % (T / 2); return x < 0.56 ? ease((x - 0.0) / 0.5) : 1 - ease((x - 0.58) / 0.56); };
    const posture = (t) => { const k = wave(t), v = (wave(t + 0.01) - wave(t - 0.01)) / 0.02; trunk(b, { pitch: 2.5, spine: -1, neck: -2 }); sideArms(b, k, 3 * v); };
    // стопа ложится с носка на пятку и так же уходит; левая повторяет правую на полкруга позже
    const lay = (t, on, off, a) => a * (1 - ease((t - on) / 0.16)) + 24 * ease((t - off + 0.12) / 0.12) ** 1.5;
    const step = (d) => [{ ...WIDE, on: OUT[1] + d, off: IN[0] + d, heel: (t) => lay(t, OUT[1] + d, IN[0] + d, 14), swing: { up: 0.055, heel: 20 } }, { ...HOME, on: IN[1] + d, off: T + OUT[0] + d, heel: (t) => lay(t, IN[1] + d, T + OUT[0] + d, 16), swing: { up: 0.055, heel: 20 } }];
    const plants = { r: step(0), l: step(T / 2) };
    const side = (t) => { const x = ((t % T) + T) % T, k = x < T / 2 ? -1 : 1, u = x % (T / 2); return k * 0.18 * (u < 0.52 ? ease((u + 0.06) / 0.58) : 1 - ease((u - 0.52) / 0.62)); };
    const y = curve([[0.0, 0.863, 0], [0.5, 0.824, 0], [1.06, 0.863, 0]], T / 2), M = mover(b, { period: T, plants, hips: (t) => V(side(t), y(t), 0.03), posture });
    const rows = [], res = loop(b, log, {
      rhythm: tempo([{ id: 'hold', dur: T }]), levels: { gluteus_medius: 1, gluteus_minimus: 1, deltoid_lateral: 1, deltoid_anterior: 0.7, quadriceps: 0.6, trapezius: 0.4, abs: 0.3, abductors: 0.4 }, gear: () => [],
      pose: (time) => { const t = (time + FROM) % T; M.solve(t); rows.push(`${time.toFixed(2)} ${M.text(t)} | x ${cm(b.com().x)} пол ${under(b).toFixed(0)} мм`); return {}; },
    });
    rows.slice(-res.frames.length).forEach((r) => log(r));
    res.extra.hull = hullOf(b, res.frames);
    return res;
  },

  // мяч над головой → бросок в пол между стоп → присесть за ним → к груди → снова вверх. Пока мяч летит, кисти идут за ним по той же дуге
  'medicine-ball-slam': (fig, log) => {
    const T = 3, R = 0.12, S = { x: 0.24, z: 0, yaw: 28 }, SPOT = V(0, R, 0.2), GO = 0.27, GRAB = [0.98, 1.08], Z = 0.055, f = rad(12);
    const hand = openHand(fig, { spread: 5, curl: [[14, 13, 13, 16], 20, 16] }, log), b = dress(new Body(fig), hand);
    const body = tracks({
      pitch: [[0, -5, 0], [GO, 30], [0.5, 51], [GRAB[0], 54, 0], [GRAB[1], 54, 0], [1.75, 6], [2.05, 1, 0], [2.7, -4, 0]],
      spine: [[0, -14, 0], [GO, 24], [0.5, 28], [GRAB[0], 27, 0], [GRAB[1], 27, 0], [1.75, 2], [2.05, 0, 0], [2.7, -13, 0]],
      neck: [[0, 0, 0], [GO, 4], [0.5, -8], [GRAB[0], -14, 0], [GRAB[1], -14, 0], [1.75, -2], [2.05, 0, 0], [2.7, -2, 0]],
    }, T);
    const rise = curve([[2.2, 0, 0], [2.72, 34, 0], [T + 0.02, 34, 0], [T + 0.2, 0, 0]]), plant = { ...S, on: 0.2, off: T + 0.2, heel: rise };
    let com = () => V(0, 0.9, Z);
    const M = mover(b, { period: T, plants: { r: [plant], l: [plant] }, com: (t) => com(t), posture: (t) => trunk(b, body(t)) }), lv = (t, k, y) => M.level(t, k, V(0, y, Z));
    b.setArm('r', { flexion: 60, abduction: 10, rotation: 0, elbow: 30, supination: -90 }); b.mirror('r', ['arm']);
    b.hipsAt(V(0, 0.8, 0));
    let y = curve([[0, 1.04, 0], [GO, 0.88], [0.62, 0.6], [GRAB[0], 0.46, 0], [GRAB[1], 0.46, 0], [2.0, 0.97, 0], [2.15, 0.97, 0], [2.75, 1.04, 0]], T);
    com = (t) => V(0, y(t), Z);
    const wide = curve([[0, 1, 0], [GO, 1, 0], [0.6, 0, 0], [1.5, 0, 0], [2, 1, 0]], T); // внизу локти идут между коленей
    // мяч относительно середины между плечами: угол (0 — вниз, 90 — вперёд, 180 — вверх) и расстояние
    const mid = () => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
    let angle, far;
    const spot = () => {
      M.solve(1.03);
      const g = SPOT.clone().sub(mid()), ag = deg(Math.atan2(g.z, -g.y)), dg = g.length();
      angle = curve([[0, 176, 0], [GO, 66, -620], [0.48, 14], [0.72, 12], [GRAB[0], ag, 0], [GRAB[1], ag, 0], [1.75, 58], [2.12, 82, 0], [2.7, 176, 0]], T);
      far = curve([[0, 0.585, 0], [GO, 0.59], [0.5, 0.57], [GRAB[0], dg, 0], [GRAB[1], dg, 0], [1.75, 0.38], [2.1, 0.33, 0], [2.4, 0.42], [2.7, 0.585, 0]], T);
      return `мяч на полу от плеч: ${ag.toFixed(0)}°, ${cm(dg)} см`;
    };
    spot();
    const open = curve([[GO - 0.01, 0, 0], [0.42, 0.075, 0], [0.7, 0.07, 0], [GRAB[0] - 0.02, 0, 0]], T);
    const held = (t) => { const a = rad(angle(t)); return mid().add(V(0, -Math.cos(a), Math.sin(a)).multiplyScalar(far(t))); };
    // пальцы продолжают предплечье: куда смотрит оно, туда повёрнуты и кисти с мячом
    const arms = (t) => {
      const c = held(t), a = rad(angle(t)), pole = V(-0.4 * wide(t), -0.7 * Math.sin(a), -0.7 * Math.cos(a));
      let r, d, p;
      for (let i = 0; i < 5; i++) {
        const v = b.joint('hand_r').sub(b.joint('forearm_r')), dir = V(0, v.y, v.z).normalize(), n = V(-Math.cos(f), 0, 0).addScaledVector(dir, -Math.sin(f)), along = dir.clone().multiplyScalar(Math.cos(f)).addScaledVector(X, -Math.sin(f));
        d = deg(Math.atan2(dir.z, -dir.y));
        p = c.clone().addScaledVector(n, R + hand.lift - 0.004).addScaledVector(along, -0.068).add(V(-open(t), 0, 0));
        r = planted(b, 'r', { p, q: hand.turn(n, dir), pole, wrist: -10, k: 100, turnTo: 24, lim: { hand: [-60, 35] } });
      }
      b.mirror('r', ['arm']);
      return { c, d, off: b.joint('hand_r').distanceTo(p) * 1000, tilt: r.tilt };
    };
    // высота тела при нужном сгибе коленей зависит и от того, где руки, поэтому подбирается в несколько кругов
    const KNEE = [[0, 7], [GO, 34], [0.62, 84], [GRAB[0], 102], [2.0, 12], [2.75, 7]];
    for (let k = 0; k < 5; k++) {
      const h = KNEE.map(([t, a]) => { M.solve(t); arms(t); return lv(t, a, y(t)); });
      y = curve([[0, h[0], 0], [GO, h[1]], [0.62, h[2]], [GRAB[0], h[3], 0], [GRAB[1], h[3], 0], [2.0, h[4], 0], [2.15, h[4], 0], [2.75, h[5], 0]], T);
      spot();
    }
    log(spot());
    // полёт мяча: от места, где его отпустили, прямо к полу между стоп; резина почти не отскакивает
    const at = (t) => { M.solve(t); return arms(t); };
    for (const t of [0, 0.1, 0.2]) at(t);
    const p0 = at(GO).c, v0 = p0.clone().sub(at(GO - 0.005).c).divideScalar(0.005), speed = Math.max(6.5, v0.length()), hit = GO + p0.distanceTo(SPOT) / speed;
    log(`отпустил на ${cm(p0.y)} ${cm(p0.z)}, скорость ${v0.length().toFixed(1)} м/с (${v0.toArray().map((v) => v.toFixed(1)).join(' ')}); до пола ${(hit - GO).toFixed(2)} с`);
    const hop = 0.2, ball = (t, c) => {
      if (t <= GO || t >= GRAB[1]) return c;
      if (t < hit) return p0.clone().lerp(SPOT, (t - GO) / (hit - GO));
      const k = (t - hit) / hop;
      return k < 1 ? SPOT.clone().add(V(0, 4 * 0.045 * k * (1 - k), 0)) : SPOT.clone();
    };
    const d0 = at(GO).d, d1 = [0.5, 0.75, GRAB[0]].map((t) => at(t).d).at(-1), spinOf = (t, d) => (t > GO && t < GRAB[1] ? lerp(d0, d1, ease((t - GO) / (hit + 0.15 - GO))) : d);
    const thighs = b.patch('legs', /^(thigh|shin|foot|toes|spine|pelvis|head|neck)/);
    const rows = [], res = loop(b, log, {
      rhythm: tempo([{ id: 'down', dur: 0.6 }, { id: 'touch', dur: 0.48 }, { id: 'up', dur: T - 1.32 }, { id: 'top', dur: 0.24 }]),
      levels: { latissimus_dorsi: 1, abs: 1, front_deltoids: 0.6, triceps: 0.5, gluteal: 0.7, quadriceps: 0.7, calves: 0.35 }, gear: () => [{ kind: 'slamball', r: R, kg: 8 }],
      pose: (t) => {
        M.solve(t);
        const a = arms(t), c = ball(t, a.c), q = spin(X, 90 - spinOf(t, a.d)), P = b.surface(thighs);
        let near = Infinity;
        for (let i = 0; i < P.length; i += 3) near = Math.min(near, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z));
        rows.push(`${M.text(t)} | мяч ${cm(c.y)} ${cm(c.z)}, до тела ${cm(near - R)}, рука от ноги ${cm(armToLeg(b))}; кисть мимо ${a.off.toFixed(1)} мм, доворот ${a.tilt.toFixed(0)}, ${b.text()}, пол ${under(b).toFixed(0)}`);
        return { tracks: { ball: [...c.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))] } };
      },
    });
    rows.slice(-res.frames.length).forEach((r) => log(r));
    res.extra.hull = hullOf(b, res.frames);
    return res;
  },

  // через скамью и обратно: приземлиться, развернуться шагами на месте
  'bench-jumps': (fig, log) => across(fig, log, {
    length: 1.16, air: 0.56, lead: 0.17, lag: 0.06, from: 0.27, stance: { x: 0.12, yaw: 9 }, knee: { dip: 82, off: 12, land: 42, low: 88 }, pitch: { dip: 44, air: 26, land: 22, low: 42 }, arm: { top: 100, land: 58 },
    keys: [[0.26, 16, 52, -46], [0.52, 74, 98, -22], [0.78, 58, 66, -14]], levels: { ...QUADS, gluteal: 0.9, ...CALVES, hamstring: 0.5, front_deltoids: 0.3 },
    gear: [{ kind: 'bench', top: 0.42, width: 0.28, length: 1.2, thick: 0.07, from: -0.6, alone: true, at: [0, 0, 90] }], solid: { x: [-0.6, 0.6], y: [0, 0.42], z: [-0.14, 0.14] },
  }),

  // в длину: корпус летит вперёд, стопы приземляются впереди него; обратно — после разворота
  'standing-long-jump': (fig, log) => across(fig, log, {
    length: 1.7, air: 0.52, lead: 0.34, lag: 0.2, from: 0.36, floor: 0.014, stance: { x: 0.12, yaw: 7 }, knee: { dip: 92, off: 12, land: 38, low: 104 }, pitch: { dip: 50, air: 24, land: 40, low: 50 }, arm: { top: 128, land: 66 },
    keys: [[0.24, -10, 42, -56], [0.52, 52, 92, -36], [0.78, 74, 66, 0]], levels: { ...QUADS, gluteal: 1, ...CALVES, hamstring: 0.7, front_deltoids: 0.4 },
    gear: [{ kind: 'jumpmat', length: 2.9, width: 0.9, thick: 0.014, line: 0.99 }],
  }),

  // туда и обратно по десять метров: разгон, торможение, касание линии правой рукой, разворот; земля едет под бегуном
  'shuttle-run': (fig, log) => shuttle(fig, log, { ...QUADS, calves: 1, soleus: 0.9, gluteal: 0.9, hamstring: 0.8, gluteus_medius: 0.6 }),
};
