// Движения взрывом от таза: махи гирей, протяжка каната между ног, взятие на грудь, присед со штангой над головой, трастер.
import * as THREE from 'three';
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo, spin, toLine } from './lib/body.mjs';
import { shortest, wheelOf } from './lib/cable.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { OVER } from './lib/hang.mjs';
import { apart, onChest, squatting, stance, tell } from './lib/squat-body.mjs';
import { bezier, fast, hung, say, shifted, step, swinger, swingTo, toBall } from './lib/swings.mjs';
import { cleaner } from './lib/swings-clean.mjs';
const BELL = { ball: 0.099, drop: 0.172, r: 0.0165 }; // гиря 16 кг: размеры — как в SWINGBELLS (src/body/gear/swings.ts)

const HIPS = { gluteus_maximus: 1, hamstring: 1, lower_back: 0.6 };
const LEGS = /^(pelvis|thigh|shin|foot)/;
const pointed = (p, q) => [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];

export const moves = {
  // Обе руки на дужке. Внизу таз отведён назад, предплечья у бёдер, гиря за ногами; наверху человек стоит прямо, а гиря долетает до груди
  'kettlebell-swing': (fig, log) => {
    const G = BELL, slant = 10, b = new Body(fig, { ...gripFor(fig, G.r, slant, log), slant }), feet = stance({ x: 0.32, yaw: 32, knee: 44 }), half = 0.043;
    const path = (s) => { // руки начинают первыми только вниз: пока они падают, корпус ещё стоит, а складывается, когда предплечья дошли до бёдер
      const arm = lerp(-35, 84, s), up = step(-40, 34, arm), late = step(30, 84, arm);
      return { arm, lean: lerp(63, 0, up) - 3 * late, knee: lerp(34, 5, up), neck: [lerp(-9, 0, up), lerp(-9, 0, up), lerp(-6, 0, up)], over: lerp(-0.005, 0, up), share: lerp(0.16, 0.06, s), axis: OVER, twist: -20, wrist: lerp(0, 4, s), protraction: lerp(4, 8, s), elevation: -4 };
    };
    const body = swinger(b, { feet, path, half, pole: (d) => V(-1, 0, 0).addScaledVector(X.clone().cross(d), 0.6) });
    const place = (s, iters) => { const f = body(s, iters), tilt = f.p.arm - lerp(4, 7, s), q = hung(tilt), c = f.hold.clone().setX(0); return { ...f, bell: c, q, ball: c.clone().addScaledVector(swingTo(tilt), G.drop) }; };
    const fore = b.patch('fore', /^(forearm|radius|hand|thumb)\w*_r$/), legs = b.patch('legs', LEGS), near = b.patch('near', /^(pelvis|thigh|shin|spine)/);
    for (const s of [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1]) {
      const f = place(s, 80), a = apart(b, fore, near);
      log(`${s}: рука ${f.p.arm.toFixed(0)}°, корпус ${f.p.lean.toFixed(0)}°, колено ${f.p.knee.toFixed(0)}°, ${say(b, f)}`);
      log(`   шар ${cm(f.ball.y)} ${cm(f.ball.z)}, до ног ${cm(toBall(b.surface(legs), f.ball, G.ball))} см; рука до тела ${a.gap.toFixed(0)} мм (${a.where.toArray().map(cm).join(' ')})`);
    }
    for (const s of [0.8, 0.6, 0.4, 0.2, 0]) place(s, 60);
    for (const s of [0.2, 0.4, 0.6, 0.8, 1]) place(s, 60);
    return fast(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.2 }, { id: 'down', dur: 1.0 }, { id: 'touch', dur: 0.1 }, { id: 'up', dur: 0.9 }]),
      levels: { ...HIPS, quadriceps: 0.4, abs: 0.4, front_deltoids: 0.25, forearm: 0.4 },
      pose: (u) => { const f = place(u); return { at: { r: f.hold }, tracks: { bell: pointed(f.bell, f.q) } }; },
      gear: () => [{ kind: 'swingbell', kg: 16 }],
    });
  },

  // Спиной к нижнему блоку, канат между ног: руки прямые и только держат, корпус выпрямляется толчком таза
  'cable-pull-through': (fig, log) => {
    const r = 0.0145, slant = 6, C = { kind: 'column', z: -1.2, pulley: 0.12, face: 1, hold: 'rope', r }, long = 0.26, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), feet = stance({ x: 0.3, yaw: 30, knee: 42 }), half = 0.039, wheel = wheelOf(C);
    const path = (s) => {
      const arm = lerp(-37, 27, 1 - (1 - s) ** 1.3), a = rad(arm - lerp(-14, 0, s));
      return { arm, lean: lerp(66, 0, s), knee: lerp(26, 5, s), neck: [lerp(-9, 0, s), lerp(-9, 0, s), lerp(-6, 0, s)], over: lerp(0.005, 0.01, s), share: 0.02, axis: V(0, -Math.sin(a), -Math.cos(a)), twist: 0, protraction: lerp(8, 2, s), elevation: -4 };
    };
    const place = swinger(b, { feet, path, half, pole: (d) => V(-1, 0, 0).addScaledVector(X.clone().cross(d), 2) });
    // прядь каната выходит из кулака со стороны мизинца и идёт к карабину, оттуда трос — к ролику
    const strand = ({ hold, dir }) => { const from = hold.clone().addScaledVector(dir, 0.05), m = V(0, from.y, from.z), d = wheel.clone().sub(m).normalize(), knot = m.addScaledVector(d, Math.sqrt(Math.max(0.0009, long * long - from.x * from.x))); return { from, knot, end: knot.clone().addScaledVector(d, 0.09) }; };
    const body = b.patch('legs', LEGS), fore = b.patch('fore', /^(forearm|radius|hand|thumb)\w*_r$/), near = b.patch('near', /^(pelvis|thigh|shin|spine)/);
    for (const s of [0, 0.25, 0.5, 0.75, 1]) {
      const f = place(s, 80), l = strand(b.hand('r')), P = b.surface(body), a = apart(b, fore, near);
      log(`${s}: корпус ${f.p.lean.toFixed(0)}°, ${say(b, f)}`);
      log(`   пряди до ног ${cm(toLine(P, l.from, l.knot).gap - r)} см, трос ${cm(toLine(P, l.knot, wheel).gap)} см, карабин ${cm(l.knot.y)} ${cm(l.knot.z)}; рука до тела ${a.gap.toFixed(0)} мм (${a.where.toArray().map(cm).join(' ')})`);
    }
    for (const s of [0.75, 0.5, 0.25, 0]) place(s, 60);
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }]), grips: 'r',
      levels: { ...HIPS, quadriceps: 0.25, abs: 0.3, forearm: 0.3 },
      pose: (u) => ({ at: { r: place(u).hold } }),
      gear: (frames) => [{ ...C, rope: shortest(C, frames.map((f) => strand(b.hand('r', f.world)).end)) }],
    });
    // в приложении канат выходит из кулака со стороны большого пальца, а здесь — мизинца: рукоять записывается перевёрнутой
    res.extra.grip = res.extra.grip.map((g) => [...g.slice(0, 3), ...new THREE.Quaternion(...g.slice(3)).multiply(spin(Y, 180)).toArray().map((v) => round(v, 1e5))]);
    return res;
  },

  // С пола до плеч: гриф идёт вдоль ног, в конце тяги человек поднимается на носки, подсаживается и встаёт. Цикл начинается в подседе
  'clean': (fig, log) => {
    const slant = 10, feet = stance({ x: 0.15, yaw: 14, knee: 19 }), b = new Body(fig, { slant }), half = 0.31;
    const key = (dur, hold, v) => ({ dur, hold, ...v }), PULL = { way: 0, line: 0.045, shrug: -4 }, RACK = { way: 2, line: 0.05 };
    const run = cleaner(b, log, {
      feet, half, slant, floor: 0.225, high: [-0.27, 0.17], share: 0.5,
      rack: { drape: { slant: 46, curl: [[34, 38, 42, 46], [44, 48, 52, 56], [22, 24, 26, 28]], low: 0.088, thumb: { thumb_01: { flexion: 2, abduction: 22, rotation: 0 }, thumb_02: { flexion: 14 }, thumb_03: { flexion: 22 } } }, elbow: V(0.1, -0.4, 0.92), wrist: -65, girdle: [22, 12], fore: 0.07 },
      keys: [
        key(0.36, 0.2, { ...RACK, knee: 72, lean: 13, neck: -3, over: 0.01 }),
        key(0.9, 0.6, { ...RACK, knee: 7, lean: 1, neck: -1, over: 0.005 }),
        key(0.55, 0, { ...PULL, way: 1, knee: 16, lean: 3, neck: 0, over: 0.005, shrug: 4 }),
        key(0.45, 0.2, { ...PULL, knee: 22, lean: 14, neck: -3, over: 0.005 }),
        key(0.65, 0, { ...PULL, knee: 42, lean: 58, neck: -7, over: 0.005 }),
        key(0.55, 0.4, { ...PULL, knee: 88, lean: 60, neck: -9, over: 0.01, down: true }),
        key(0.85, 0, { ...PULL, knee: 44, lean: 58, neck: -8, over: 0.005 }),
        key(0.35, 0, { ...PULL, knee: 38, lean: 30, neck: -4, over: 0.01 }),
        key(0.25, 0, { ...PULL, knee: 5, lean: -5, heel: 30, neck: 0, over: 0.05, shrug: 12 }),
        key(0.2, 0, { ...PULL, way: 1, knee: 34, lean: 3, heel: 12, neck: 0, over: 0.03, shrug: 8 }),
      ],
    });
    const { total, nodes } = run, at0 = (i) => round(nodes[i].from), at1 = (i) => round(nodes[i].to);
    const phases = [{ id: 'up', from: 0, to: at0(1) }, { id: 'top', from: at0(1), to: at1(1) }, { id: 'down', from: at1(1), to: at0(5) }, { id: 'touch', from: at0(5), to: at1(5) }, { id: 'up', from: at1(5), to: round(total) }];
    return fast(b, log, {
      rhythm: { total: round(total), phases, u: () => 0 }, levels: { gluteus_maximus: 1, quadriceps: 0.8, hamstring: 0.8, lower_back: 0.6, trapezius: 0.6, calves: 0.5, front_deltoids: 0.4, forearm: 0.4 },
      pose: (_, t) => { const { bar } = run.pose(t); return { at: { r: V(-half, bar.y, bar.z) }, tracks: { bar: [round(bar.y), round(bar.z)] } }; },
      gear: () => [{ kind: 'barbell', plates: [20] }],
    });
  },

  // Гриф над головой на прямых руках широким хватом и всё время над серединой стоп; корпус прямее, чем со штангой на спине
  'overhead-squat': (fig, log) => {
    const slant = 28, b = new Body(fig, { ...gripFor(fig, 0.014, slant, log), slant }), feet = stance({ x: 0.21, yaw: 25, knee: 31 }), half = 0.43, mid = b.arch(feet), z = mid;
    const body = squatting(b, { feet, lean: [25, 1], knee: [119, 6], neck: [-6, -2], over: [0.004, 0], what: () => b.com([[0.35, V(0, 1.8, z)]]).z, extra: () => { b.spine = { flexion: [0, -1, -3, -4, -4] }; } });
    let high = 1.9;
    const girdle = (k) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(4, -4, k), elevation: lerp(-4, 12, k) }); };
    const arms = (p, w, iters) => { const e = b.reach('r', (h, x) => [at(h.hold, x.length ? p.clone().setY(high = x[0]) : p), along(h.dir, OVER), elbowTo(h, w, 160), x.length ? (h.a.elbow - 5) * 3 : 0], { iters, wrist: -18, lim: { hand: [-45, 32] }, ...(p.top ? { extra: [[high, 1, 2.4]] } : {}) }); b.mirror('r', ['arm']); return e.error; };
    // руки попадают наверх от плеч, как в жиме, чтобы кисти взялись за гриф правильно
    girdle(0); body(1);
    b.aimAt('r', V(-0.28, 1.37, mid + 0.04), V(-0.55, -1, 0.35), -90);
    for (let i = 0; i <= 20; i++) { const v = i / 20; girdle(v); body(1); arms(V(-lerp(0.28, half, v), lerp(1.43, 1.83, v), mid + lerp(0.1, 0, v)), V(-0.55, -1, 0.35).lerp(V(-1, 0, 0), Math.min(1, v * 2)), 80); }
    const up = Object.assign(V(-half, 0, z), { top: true }), OUT = V(-1, 0, -0.15), place = (u, iters) => { girdle(1); body(u); const error = arms(up, OUT, iters); return { error }; };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) {
      place(u, 120); const { error } = place(u, 80), h = b.hand('r');
      tell(b, log, `u ${u}`, feet, [[0.35, V(0, high, z)]]);
      log(`  гриф ${cm(high)} ${cm(z)}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, до головы ${cm(toLine(b.surface(b.patch('head', /^(head|neck)/)), V(-0.2, high, z), V(0.2, high, z)).gap - 0.014)} см, ошибка ${error.toFixed(1)}, ${b.text()}`);
    }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.2 }]),
      levels: { quadriceps: 1, gluteus_maximus: 0.7, front_deltoids: 0.55, back_deltoids: 0.4, triceps: 0.5, trapezius: 0.5, abs: 0.5, lower_back: 0.45, hamstring: 0.35 },
      pose: (u) => { place(u, 40); return { at: { r: V(-half, high, z) }, tracks: { bar: [round(high), round(z)] } }; },
      gear: () => [{ kind: 'barbell', plates: [10] }],
    });
  },

  // Присед с гантелями на плечах и жим одним движением: ноги почти выпрямились — и гантели сразу уходят вверх
  'dumbbell-thruster': (fig, log) => {
    const slant = 8, b = new Body(fig, { ...gripFor(fig, KNURL, slant, log), slant }), feet = stance({ x: 0.2, yaw: 22, knee: 28 }), mid = b.arch(feet), S0 = () => b.joint('upper_arm_r');
    const load = V(0, 1.4, mid + 0.06), body = squatting(b, { feet, lean: [20, 1], knee: [118, 5], neck: [-5, -1], over: [0.004, 0], what: () => b.com([[0.3, load]]).z, extra: () => { b.spine = { flexion: [0, 0, -1, -2, -2] }; } });
    let rackAt = null, high = 1.8;
    const place = (u, iters, legs = step(0, 0.62, u), v = step(0.42, 1, u)) => {
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(8, 6, v), elevation: lerp(0, 8, v) });
      body(legs);
      const S = S0(), R = rackAt?.() ?? S.clone().add(V(-0.035, 0.13, 0.135)), a = rad(b.pitch * 0.5);
      const p = bezier(R, R.clone().add(V(-0.03, 0.16, 0.01)), V(-0.225, high - 0.16, S.z + 0.05), V(-0.17, high, S.z + 0.005), v), axis = V(0, -Math.sin(a), Math.cos(a)).lerp(Z, v).normalize();
      const pole = V(-0.35, -1, 0.45).applyAxisAngle(X, rad(b.pitch)).lerp(V(-1, -0.2, 0.35), step(0, 0.5, v)).lerp(V(-1, 0, 0.2), step(0.4, 1, v));
      const r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, pole, 120)], { iters, wrist: lerp(-6, -8, v), lim: { hand: [-32, 32] } });
      b.mirror('r', ['arm']);
      load.z = p.z;
      return { p, error: r.error, legs, v };
    };
    b.steps(feet); body(1);
    b.aimAt('r', S0().add(V(-0.035, 0.04, 0.13)), V(-0.35, -1, 0.45), 0);
    for (let i = 0; i < 3; i++) place(1, 150, 1, 0);
    rackAt = onChest(b, S0().add(V(-0.035, 0.13, 0.135)));
    for (let i = 0; i <= 20; i++) place(1, 60, 1, i / 20);
    for (let i = 0; i < 24; i++) { place(1, 60, 1, 1); high += Math.min(0.03, (b.arm.r.elbow - 8) * 0.002); }
    const head = b.patch('head', /^(head|neck)/), trunk = b.patch('trunk', /^(spine|clavicle|scapula|upper_arm)/), low = b.patch('low', /^(forearm|radius)\w*_r$/), thigh = b.patch('thigh', /^(thigh|shin)\w*_r$/);
    for (const u of [1, 0.85, 0.7, 0.55, 0.4, 0.2, 0]) {
      place(u, 100); const f = place(u, 80), h = b.hand('r'), ends = [h.hold.clone().addScaledVector(h.dir, -0.138), h.hold.clone().addScaledVector(h.dir, 0.138)];
      tell(b, log, `u ${u}`, feet, [[0.3, load]]);
      log(`  рукоять ${f.p.toArray().map(cm).join(' ')} (от плеча ${f.p.clone().sub(h.shoulder).toArray().map(cm).join(' ')}), локоть ${h.elbow.toArray().map(cm).join(' ')}, гантель до плеча ${cm(toLine(b.surface(trunk), ...ends).gap - 0.063)}, до головы ${cm(toLine(b.surface(head), ...ends).gap - 0.063)}, предплечье до бедра ${apart(b, low, thigh).gap.toFixed(0)} мм, ошибка ${f.error.toFixed(1)}, ${b.text()}`);
    }
    for (const u of [0.2, 0.4, 0.6]) place(u, 60);
    return cycle(b, log, {
      rhythm: shifted(tempo([{ id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.8 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 2.4 }]), 1.1), grips: 'r',
      levels: { quadriceps: 1, gluteus_maximus: 0.8, front_deltoids: 0.9, triceps: 0.5, hamstring: 0.4, trapezius: 0.35, abs: 0.35, lower_back: 0.3 },
      pose: (u) => ({ at: { r: place(u, 40).p } }), gear: (frames) => dumbbells(12)(b, frames),
    });
  },
};
