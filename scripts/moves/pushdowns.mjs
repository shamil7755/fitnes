// Трицепс на блоке, в тренажёре и на брусьях: варианты упражнений из triceps.mjs.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Y, Z, at, along, cm, elbowTo } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { onBench, onThigh, square, stand } from './lib/base.mjs';
import { barEnd, shortest } from './lib/cable.mjs';
import { cycle } from './lib/cycle.mjs';
import { elbows, toThighs } from './lib/elbow.mjs';
import { angleAxis, angleEnd, knot, onWaist, rope, singleEnd } from './lib/pushdowns.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { edgeFingers } from './lib/pushrings-bench.mjs';
import { span } from './lib/hang.mjs';
import { root } from './lib/solve.mjs';
import { STANCE } from './biceps.mjs';
import { SEAT, SITTING } from './pec-deck.mjs';

const LEVELS = { triceps: 1 }, RIGHT = { 'triceps@r': 1 };
/** Разгибание: пауза с прямыми руками, медленное возвращение, усилие. */
const PRESS = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.2 }, { id: 'up', dur: 1.2 }];
const hang = (side, fore) => V(-side, -1, fore).normalize();
const extend = (fig, log, set) => elbows(fig, log, { rhythm: tempo(PRESS), levels: LEVELS, grips: 'r', ...set });
/** У верхнего блока: корпус чуть наклонён к стойке. */
const AT_CABLE = { ...STANCE, hip: 0.865, lean: 9, spine: [1, 1, 1, 1, 0], neck: [-3, -3, -3] };

export const moves = {
  // Уголок: большие пальцы выше мизинцев, кисти ближе друг к другу, чем на прямой рукояти
  'v-bar-pushdown': (fig, log) => {
    const slant = 8, b = stand(new Body(fig, { ...gripFor(fig, 0.0155, slant, log), slant }), AT_CABLE, log), C = { kind: 'pushcable', x: 0, z: 0.66, pulley: 1.92, hold: 'angle', half: 0.1, slope: 35, r: 0.0155, picked: 6 };
    const u = hang(0.1, 0.12), m = square(u, Z), S = b.joint('upper_arm_r').addScaledVector(u, 0.27);
    const at = (bend) => S.clone().addScaledVector(u, 0.33 * Math.cos(rad(bend))).addScaledVector(m, 0.33 * Math.sin(rad(bend)));
    return extend(fig, log, {
      b, near: toThighs(b, log, 0.1, 1),
      arm: (k) => { const bend = lerp(108, 8, k); return { u, m, bend, twist: -60, axis: angleAxis(C, at(bend)), half: C.half, wrist: -4 }; },
      gear: (body, frames) => [{ ...C, rope: rope(C, frames.map((f) => angleEnd(C, body.hand('r', f.world)))) }],
    });
  },

  // Та же стойка и прямая рукоять, но ладони смотрят вверх
  'reverse-grip-pushdown': (fig, log) => {
    const b = stand(new Body(fig, { slant: 14 }), AT_CABLE, log), C = { kind: 'column', z: 0.66, pulley: 1.92, hold: 'bar', r: 0.0145, width: 0.5 };
    const u = hang(0.12, 0.12), m = square(u, Z);
    return extend(fig, log, {
      b, near: toThighs(b, log, 0.1, 1),
      arm: (k) => ({ u, m, bend: lerp(112, 8, k), twist: 90, axis: X, half: 0.185, wrist: 2 }),
      gear: (body, frames) => [{ ...C, rope: shortest(C, frames.map((f) => barEnd(C, body.hand('r', f.world).hold))) }],
    });
  },

  // Спиной к стойке: плечи вдоль головы стоят на месте, канат уходит за голову
  'overhead-rope-extension': (fig, log) => {
    const slant = 6, r = 0.0145, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), C = { kind: 'column', z: -0.95, face: 1, pulley: 1.82, hold: 'rope', r };
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { elevation: 6, protraction: 4 });
    stand(b, { feet: { r: { x: 0.11, z: -0.3, yaw: 10, heel: 28 }, l: { x: 0.11, z: 0.14, yaw: 6 } }, hip: 0.825, lean: 24, spine: [1, 1, 1, 0, 0], neck: [-3, -3, -3] }, log);
    const u = V(0.03, Math.sin(rad(44)), Math.cos(rad(44))).normalize();
    return extend(fig, log, {
      b, rhythm: tempo([PRESS[2], PRESS[3], PRESS[0], PRESS[1]]), levels: { triceps_long: 1, triceps: 0.85 },
      arm: (k) => ({ u, m: square(u, V(lerp(0.12, 0.04, k), 1, -1)), bend: lerp(122, 10, k), twist: lerp(6, -20, k ** 2), wrist: 0 }),
      gear: (body, frames) => [{ ...C, rope: rope(C, frames.map((f) => knot(C, body.hand('r', f.world)))) }],
    });
  },

  // Работает правая рука, ладонь вверх; левая лежит на поясе
  'one-arm-pushdown': (fig, log) => {
    const r = 0.0165, slant = 12, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), C = { kind: 'pushcable', x: -0.22, z: 0.72, pulley: 1.92, hold: 'single', r, picked: 3 };
    stand(b, { ...AT_CABLE, lean: 7, feet: { r: { x: 0.115, z: -0.12, yaw: 12 }, l: { x: 0.115, z: 0.16, yaw: 8 } } }, log);
    onWaist(b, 'l', {}, log);
    const u = hang(0.1, 0.1), m = square(u, Z);
    return extend(fig, log, {
      b, only: true, levels: RIGHT, arm: (k) => ({ u, m, bend: lerp(114, 8, k), twist: 90, axis: X, wrist: 2 }),
      gear: (body, frames) => [{ ...C, rope: rope(C, frames.map((f) => singleEnd(C, body.hand('r', f.world)))) }],
    });
  },

  // Корпус наклонён к нижнему ролику, левая рука опирается на колено; плечо правой идёт вдоль корпуса
  'cable-triceps-kickback': (fig, log) => {
    const r = 0.0165, slant = 12, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), C = { kind: 'pushcable', x: -0.28, z: 1.2, pulley: 0.42, hold: 'single', r, picked: 2 };
    stand(b, { feet: { r: { x: 0.11, z: -0.22, yaw: 14 }, l: { x: 0.11, z: 0.24, yaw: 6 } }, hip: 0.74, lean: 62, spine: [2, 2, 1, 0, 0], neck: [-9, -9, -9] }, log);
    onThigh(b, 'l', { k: 0.8, up: V(0, 1, 0), pole: V(1, 0.2, -0.5) }, log);
    const u = V(-0.26, -0.14, -1).normalize(), m = square(u, V(-0.1, -1, 0)); // рука чуть в стороне: скоба проходит мимо бедра
    return extend(fig, log, {
      b, only: true, levels: { ...RIGHT, 'deltoid_posterior@r': 0.4 }, arm: (k) => ({ u, m, bend: lerp(88, 6, k), twist: -72, wrist: 0 }),
      gear: (body, frames) => [{ ...C, rope: rope(C, frames.map((f) => singleEnd(C, body.hand('r', f.world)))) }],
    });
  },

  // Плечи лежат на подушке, ось рычага проходит через локти: рукояти идут по дуге вокруг неё
  'triceps-machine': (fig, log) => {
    const r = 0.0165, slant = 6, half = 0.16, slope = 24, tilt = rad(15), bends = [114, 23]; // углы — до середины рукояти, сам локоть согнут чуть меньше
    const b = new Body(fig, { ...gripFor(fig, r, slant, log), slant });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 9, elevation: 2 });
    onBench(b, { bench: SEAT, sink: SITTING.sink, spine: SITTING.spine, head: -1, feet: SITTING.feet }, log);
    const u = V(-0.03, -Math.sin(rad(slope)), Math.cos(rad(slope))).normalize(), m = square(u, V(0, 1, 0.3));
    b.aim('r', { u, m, bend: 60, twist: 0 });
    let R = 0.318;
    const E = b.joint('forearm_r').setX(-0.185), phi = (k) => -slope + lerp(bends[0], bends[1], k); // угол предплечья к полу, °
    const ray = (a) => V(0, Math.sin(rad(a)), Math.cos(rad(a))), spot = (k) => ray(phi(k)).multiplyScalar(R).add(E).setX(-half), axis = (k) => { const d = ray(phi(k)); return V(0, -d.z, d.y).multiplyScalar(Math.cos(tilt)).addScaledVector(d, -Math.sin(tilt)); }; // верх рукояти чуть дальше: запястье прямое
    let e;
    const pose = (k, iters = 150) => {
      e = b.reach('r', (h) => [at(h.hold, spot(k)), along(h.dir, axis(k), 30), at(h.elbow, E, 40)], { calm: 0.004, wrist: 0, iters, lim: { hand: [-32, 32] } });
      b.mirror('r', ['arm']);
      return { at: { r: spot(k) }, tracks: { lever: round(rad(phi(k)), 1e5) } };
    };
    // длина рычага и точное место локтя: какие они у этой руки в конце разгибания
    for (let i = 12; i <= 20; i++) pose(i / 20, 100);
    for (let i = 0; i < 6; i++) {
      R = b.reach('r', (a, [d]) => [at(a.hold, ray(phi(1)).multiplyScalar(d).add(E).setX(-half)), along(a.dir, axis(1)), at(a.elbow, E, 300), a.a.elbow - 9], { extra: [[R, 0.28, 0.36]], stiff: 3, iters: 150 }).extra[0];
    }
    R = round(R); log(`рычаг ${cm(R)} см`);
    for (let i = 20; i >= 0; i--) pose(i / 20, 100);
    for (let i = 0; i <= 10; i++) pose(i / 10, 60);
    const res = cycle(b, log, { rhythm: tempo(PRESS), pose: (k) => pose(k), levels: LEVELS, gear: () => [] });
    // подушка — под плечами: её плоскость касается рук снизу
    const n = V(0, Math.cos(rad(slope)), Math.sin(rad(slope))), d = V(0, -Math.sin(rad(slope)), Math.cos(rad(slope))), S = b.joint('upper_arm_r'), part = b.patch('arm', /^(upper_arm|forearm|radius).*_r$/), long = 0.18, near = 0.135;
    let low = Infinity;
    for (let i = 0; i < res.frames.length; i += 5) { const P = b.surface(part, res.frames[i].world); for (let v = 0; v < P.length; v += 3) { const t = P[v + 1] * d.y + P[v + 2] * d.z - S.dot(d); if (t > near && t < near + long) low = Math.min(low, P[v + 1] * n.y + P[v + 2] * n.z); } }
    low += 0.01;
    const top = S.clone().addScaledVector(d, near + long / 2).addScaledVector(n, low - S.dot(n));
    for (const k of [0, 1]) { for (let i = 0; i < 4; i++) pose(k); const h = b.hand('r'); log(`${k ? 'внизу' : 'вверху'}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${e.error.toFixed(1)}, ${b.text()}`); }
    log(`плечи ${S.toArray().map(cm).join(' ')}, ось ${cm(E.y)} ${cm(E.z)}, подушка ${top.toArray().map(cm).join(' ')}, сгиб сиденья ${cm(b.hinge)}, колени ${b.joint('shin_r').toArray().map(cm).join(' ')}`);
    res.extra.gear = [{ kind: 'tricepspress', seat: { ...SEAT, z: round(b.hinge) }, axle: [round(E.y), round(E.z)], arm: R, half, tilt: round(deg(tilt)), r, pad: [round(top.y), round(top.z), slope, long], from: round(rad(phi(0)) + 0.02) }];
    return res;
  },

  // Как обратные отжимания от скамьи, но пятки лежат на второй скамье, а на бёдрах — блин
  'weighted-bench-dips': (fig, log) => {
    const seat = 0.43, kg = 10, b = new Body(fig), H = openHand(fig, { spread: 1 }, log);
    const tip = rad(24), n = V(0, Math.cos(tip), Math.sin(tip)), ahead = V(0, -Math.sin(tip), Math.cos(tip)), q = H.turn(n, ahead.clone().add(V(-0.1, 0, 0)));
    const p = V(-0.2, seat - 0.024, -0.024).addScaledVector(n, 0.024 - 0.004 + H.lift).addScaledVector(ahead, -0.045), pole = V(-0.12, 0.1, -1), long = 0.8192;
    dress(b, { fingers: edgeFingers(fig, H.fingers, { p, q }, { seat, edge: 0.024, thick: 0.075, curl: [42, 28] }, log) });
    b.spine = { flexion: [1, 1, 1, 0, 0] };
    const heel = b.heelOn('r', { x: 0.1, z: 0.97, y: seat, yaw: 6, up: 76 });
    const body = (y, k) => { // таз на высоте y, корпус у самой скамьи, взгляд прямо
      b.pitch = lerp(-4, -10, k); b.neck.flexion = lerp(-1, 4, k);
      for (const s of SIDES) b.arm[s].elevation = lerp(5, -8, k);
      b.hipsAt(V(0, y, heel.p.z - Math.sqrt(long ** 2 - (heel.p.y - y) ** 2 - 0.013 ** 2)));
      const leg = b.legTo('r', { ...heel, pole: Y }), r = planted(b, 'r', { p, q, pole, lim: { deviation: [-20, 20] } });
      b.mirror('r');
      return { ...r, leg };
    };
    const high0 = (want, k, y0) => { let y = y0; b.aimAt('r', p, pole, -76); for (let i = 0; i < 3; i++) y = root((v) => { body(v, k); return b.joint('upper_arm_r').distanceTo(p) - want; }, y, y + 0.01, 1e-4, 8); return y; };
    const high = high0(span(9), 1, 0.43), low = high0(span(92), 0, 0.24), thighs = b.patch('thighs', /^thigh/), turn = new THREE.Quaternion();
    const plate = () => { // блин лежит на обоих бёдрах и наклоняется вместе с ними
      const world = b.world(), h = b.joint('thigh_r', world).setX(0), d = b.joint('shin_r', world).setX(0).sub(h).normalize(), up = V(0, d.z, -d.y), c = h.clone().addScaledVector(d, 0.32), P = b.surface(thighs, world), v = V(0, 0, 0);
      let top = -Infinity;
      for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(c); if (Math.abs(v.dot(d)) < 0.11 && Math.abs(v.x) < 0.13) top = Math.max(top, v.dot(up)); }
      c.addScaledVector(up, top - 0.003);
      turn.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up, d.clone().negate(), d.clone().cross(up)));
      return [...c.toArray().map((x) => round(x)), ...turn.toArray().map((x) => round(x, 1e5))];
    };
    log(`таз: ${cm(high)} → ${cm(low)} см от пола, голеностоп ${cm(heel.p.y)}`);
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.4 }]),
      pose: (k) => { body(lerp(low, high, k), k); return { tracks: { disc: plate() } }; }, levels: { triceps: 1, pectoralis_major_sternocostal: 0.35, pectoralis_major_abdominal: 0.35, deltoid_anterior: 0.45 },
      gear: () => [-0.145, 1.045].map((z) => ({ kind: 'bench', top: seat, width: 0.29, length: 1.2, thick: 0.075, from: -0.6, alone: true, at: [0, z, 90] })).concat({ kind: 'disc', kg }),
    });
    for (const [k, y] of [[1, high], [0, low]]) { const r = body(y, k), h = b.hand('r'); log(`${k ? 'наверху' : 'внизу'}: плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, колено ${r.leg.knee.toFixed(0)}°, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`); }
    return res;
  },

  // Колени на подушке гравитрона: она поднимается вместе с человеком и помогает. Корпус почти прямой, локти назад
  'assisted-dips': (fig, log) => {
    const G = { kind: 'dipassist', height: 1.24, half: 0.27, r: 0.0215 }, slant = 11, b = new Body(fig, { ...gripFor(fig, G.r, slant, log), slant }), P = V(-G.half, G.height, 0), axis = V(0, 0, -1), flare = rad(16), pole = V(-Math.sin(flare), 0, -Math.cos(flare));
    const wrist = -26, front = 0.0, knee = 0.05; // где стоят колени (z) и на сколько сустав выше подушки
    b.spine = { flexion: [1, 1, 1, 0, 0] }; b.neck = { flexion: [-2, -2, -2] };
    let e;
    const pose = (y, k, iters = 150) => { // плечевые суставы на высоте y
      b.pitch = lerp(21, 7, k);
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(-10, 2, k), elevation: lerp(4, -8, k) });
      const s = b.joint('spine_05').setX(0), h0 = b.hips();
      b.shift.y += y - s.y; b.shift.z += lerp(0.12, 0.0, k) - s.z;
      const h = h0.add(V(0, y - s.y, lerp(0.12, 0.0, k) - s.z)), t = deg(Math.asin((front - h.z) / 0.4223));
      for (const q of SIDES) b.leg[q] = { thigh: { flexion: b.pitch + t, abduction: 2 }, shin: { flexion: 88 + t }, foot: { dorsiflexion: -30 }, toes: { extension: -8 } };
      e = b.reach('r', (a) => [at(a.hold, P), along(a.dir, axis), elbowTo(a, pole, 200), (a.wrist.x - P.x) * 150 * k], { calm: 0.004, wrist, iters, lim: { hand: [-75, 20] } });
      b.mirror('r', ['arm']);
      return e;
    };
    b.aimAt('r', P.clone().add(V(0, 0.08, 0)), pole, 0);
    let high = G.height + 0.48, low = G.height + 0.3;
    for (let i = 0; i < 12; i++) { pose(high, 1, 120); const h = b.hand('r'); high += (span(10) - h.shoulder.distanceTo(h.wrist.add(P).sub(h.hold))) * 0.9; }
    for (let i = 0; i < 60 && b.arm.r.elbow < 8; i++) { high -= 0.001; pose(high, 1); }
    for (let i = 1; i <= 10; i++) pose(lerp(high, low, i / 10), 1 - i / 10, 60);
    for (let i = 0; i < 8; i++) { pose(low, 0, 80); const h = b.hand('r'); low += (h.elbow.y + 0.02 - h.shoulder.y) * 0.6; }
    for (let i = 1; i <= 10; i++) pose(lerp(low, high, i / 10), i / 10, 60);
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.5 }]),
      pose: (k) => { pose(lerp(low, high, k), k); return { at: { r: P }, tracks: { pad: [round(b.joint('shin_r').y - knee)] } }; },
      levels: { triceps: 1, pectoralis_major_abdominal: 0.45, pectoralis_major_sternocostal: 0.45, deltoid_anterior: 0.45 }, gear: () => [G],
    });
    for (const [k, y] of [[1, high], [0.5, (high + low) / 2], [0, low]]) { pose(y, k, 100); const h = b.hand('r'); log(`ход ${k}: плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}, бедро ${b.leg.r.thigh.flexion.toFixed(0)}°, ошибка ${e.error.toFixed(1)}, ${b.text()}`); }
    return res;
  },
};
