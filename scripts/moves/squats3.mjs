// Приседания с необычным грузом: гриф у горла без хвата, с упоров, на коленях, штанга позади и между ног, гири, гантели, блин, пояс, трэп-гриф, тренажёры.
import * as THREE from 'three';
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, along, at, cm, elbowTo, sign } from './lib/body.mjs';
import { legSpan } from './lib/stretch-pose.mjs';
import { gripFor } from './lib/grip.mjs';
import { PLAIN, QUADS, barSquat, calves, caged, rise, under } from './lib/barsquat.mjs';
import { cycle } from './lib/cycle.mjs';
import { trap } from './lib/deads3-trap.mjs';
import { dipBelt } from './lib/hangs.mjs';
import { corner } from './lib/hinge-bar.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { footAt, halve, hangArms, loads, put } from './lib/lunge-kit.mjs';
import { back, weight } from './lib/lunges3-bar.mjs';
import { onKnees } from './lib/prone.mjs';
import { apart, barOnBack, squatting, stance, tell } from './lib/squat-body.mjs';
import { aheadBell, arc, atThroat, behind, bellRest, clear, loaded, mix, rad, say, straddle } from './lib/squats3.mjs';
import { LOOSE, X, carried, spin } from './lib/squats2.mjs';
import { vsquat } from './lib/squats3-lever.mjs';
import { OVER } from './lib/hang.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { onHead } from './lib/neck-plate.mjs';
import { plateRaise, wheelGrip } from './lib/overhead.mjs';
import { bellGrip, mid, straight, toPoint } from './lib/still-lifts.mjs';

export const moves = {
  // Гриф лежит на передних дельтах у самого горла, руки вытянуты вперёд и его не держат
  'n282': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: -4, curl: [4, 6, 4] }), feet = stance({ x: 0.19, yaw: 22, knee: 28 }), lean = [17, 2], plates = [10], up = [2, 4];
    dress(b, H); b.spine = { flexion: back(-1) }; b.neck = { flexion: -5 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 16, elevation: 5 });
    b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    const arms = (u) => { b.pitch = mix(lean, u); const a = rad(mix(up, u)); for (const s of SIDES) b.aim(s, { u: V(sign(s) * 0.05, Math.sin(a), Math.cos(a)), m: V(0, 1, -0.2), bend: 5, twist: -80 }); };
    // руки поднимаются относительно груди, дельты приподнимают гриф: его место на груди — для каждой глубины своё
    const id = b.id('spine_05'), spot = (u) => { arms(u); b.pitch = 0; const g = atThroat(b); log(`u ${u}: гриф выше плеч на ${cm(g.up)}, впереди на ${cm(g.fore)}, до шеи ${cm(g.neck)} см`); return g.bar.applyMatrix4(b.world()[id].clone().invert()).toArray(); };
    const way = arc(spot(0), spot(0.5), spot(1));
    let now = 1;
    const bar = () => V(...way(now)).applyMatrix4(b.world()[id]);
    return loaded(b, log, {
      feet, pose: { lean, knee: [137, 8], neck: [-7, -4], over: [0.03, 0.035] }, arms: (u) => { now = u; arms(u); }, mass: () => [[weight(plates) / 72, bar()]], rhythm: rise(0.3, 1.4, 0.5, 2.1),
      levels: { ...PLAIN, gluteus_maximus: 0.85, lower_back: 0.3, front_deltoids: 0.35, abs: 0.3 }, gear: [{ kind: 'barbell', plates }],
      out: () => { const p = bar(); return { tracks: { bar: [round(p.y), round(p.z)] } }; },
    });
  },

  // Страховочные штанги рамы стоят у мёртвой точки: гриф ложится на них, и через две секунды человек встаёт с места
  'n1293': (fig, log) => {
    const move = barSquat(fig, log, {
      feet: stance({ x: 0.2, yaw: 22, knee: 28 }), plates: [20], rhythm: rise(2, 1.1, 0.5, 2.2),
      pose: { lean: [39, 10], knee: [104, 8], neck: [-7, -2], over: [0.004, -0.012] },
    });
    return caged(move, { stop: round(Math.min(...move.extra.bar.map(([y]) => y)) - 0.014) }, log);
  },

  // На коленях в силовой раме: таз уходит назад до касания голеней, потом корпус снова выпрямляется
  'n405': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), plates = [15], half = 0.33, T = 0.016, lean = [38, 5], neck = [-7, -2];
    b.spine = { flexion: back(-1) }; b.neck = { flexion: -2 }; b.hipsAt(V(0, 0.87, 0)); b.pitch = 8;
    const bar = barOnBack(b, { half }, log), K = onKnees(b, { floor: T, half: 0.13, z: 0 });
    const seat = b.patch('buttocks', /^(pelvis|thigh)/, (p, n) => n[2] < -0.2 && p[1] > 0.76 && p[1] < 1), calf = b.patch('heels', /^(shin|foot)/, (p, n) => n[2] < 0.3 && p[1] < 0.4);
    /** Самое малое расстояние от ягодиц до голеней и пяток, мм. */
    const near = () => { const w = b.world(), S = b.surface(seat, w), C = b.surface(calf, w); let m = Infinity; for (let i = 0; i < S.length; i += 3) for (let k = 0; k < C.length; k += 3) m = Math.min(m, (S[i] - C[k]) ** 2 + (S[i + 1] - C[k + 1]) ** 2 + (S[i + 2] - C[k + 2]) ** 2); return Math.sqrt(m) * 1000; };
    let low = -55;
    const pose = (u) => { b.pitch = mix(lean, u); b.neck = { flexion: mix(neck, u) }; return K.set(mix([low, 2], u)); };
    for (let a = -56; a > -71.5; a -= 0.5) { low = a; pose(0); if (near() < 6) break; }
    for (const u of [1, 0.5, 0]) { const leg = pose(u), p = bar(); log(`u ${u}: колено ${leg.knee.toFixed(0)}°, таз ${say(b.hips())}, гриф ${say(p)}, центр тяжести z ${cm(b.com([[weight(plates) / 72, p]]).z)}, ягодицы до голеней ${near().toFixed(0)} мм`); }
    const move = cycle(b, log, {
      rhythm: tempo(rise(0.4, 1.4, 0.5, 2)), levels: { gluteus_maximus: 1, hamstring: 0.5, lower_back: 0.5, rectus_femoris: 0.3, vastus_lateralis: 0.3, vastus_medialis: 0.3 },
      gear: () => [{ kind: 'barbell', plates }, { kind: 'mat', width: 0.86, length: 1, thick: T, z: -0.22 }],
      pose: (u) => { pose(u); const p = bar(); return { at: { r: V(-half, p.y, p.z) }, tracks: { bar: [round(p.y), round(p.z)] } }; },
    });
    return caged(move, { front: 0.36, rear: -0.86 }, log);
  },

  // Штанга на прямых руках позади ног: гриф обходит ягодицы и внизу оказывается за голенями
  'n50': (fig, log) => {
    const b = new Body(fig, { slant: 10 }), feet = stance({ x: 0.2, yaw: 24, knee: 31 }), plates = [15], half = 0.26;
    b.spine = { flexion: back(-1) }; b.hipsAt(V(0, 0.87, 0)); b.pitch = 5; b.steps(feet);
    const B = behind(b, log, { half, feet, share: 0.15, girdle: { protraction: [-14, -8], elevation: [-10, -10] }, pose: { lean: (u) => 27 - 22 * u ** 1.5, knee: (u) => 118 - 110 * u, neck: (u) => -9 + 7 * u, over: (u) => -0.05 + 0.035 * u } });
    for (const u of [1, 0.75, 0.5, 0.25, 0.1, 0]) { const r = B.pose(u); tell(b, log, `u ${u}`, feet, [[0.25, B.where()]]); log(`  гриф до ног ${r.gap.toFixed(1)} мм, ошибка ${r.error.toFixed(1)}, ${b.text()}`); clear(b, log); }
    return cycle(b, log, { rhythm: tempo(rise(0.3, 1.5, 0.4, 2.2)), levels: { ...QUADS, gluteus_maximus: 0.6, abductors: 0.45, forearm: 0.35, lower_back: 0.3, trapezius_upper: 0.25, hamstring: 0.25 }, gear: () => [{ kind: 'barbell', plates }], pose: (u) => { const { at, tracks } = B.pose(u); return { at, tracks }; } });
  },

  // Штанга лежит вдоль между ног: правая рука держит гриф спереди, левая — сзади, корпус чуть развёрнут и почти отвесен
  'n368': (fig, log) => {
    const b = new Body(fig, { slant: 4 }), feet = stance({ x: 0.25, yaw: 28, knee: 36 }), plates = [15];
    b.spine = { flexion: back(-1) }; b.hipsAt(V(0, 0.87, 0)); b.pitch = 5; b.steps(feet); b.setArms({ flexion: 0, abduction: 6, elbow: 4, supination: -80 });
    const step = straddle(b, log, { feet, beta: 12, grip: 0.19, girdle: [14, -14], share: 0.4, pose: { lean: (u) => 14 - 9 * u ** 1.5, knee: (u) => 120 - 111 * u, neck: (u) => -6 + 4 * u, over: (u) => -0.045 + 0.015 * u } });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = step(u); tell(b, log, `u ${u}`, feet, [[0.4, V(...r.tracks.rod)]]); log(`  ошибка рук ${r.error.r.toFixed(1)} и ${r.error.l.toFixed(1)}; правая ${b.text('r')}; левая ${b.text('l')}`); }
    for (let i = 0; i <= 8; i++) step(i / 8);
    return cycle(b, log, {
      rhythm: tempo(rise(0.3, 1.5, 0.4, 2.2)), levels: { ...QUADS, gluteus_maximus: 0.9, hamstring: 0.45, abductors: 0.5, trapezius: 0.45, forearm: 0.35, lower_back: 0.35 },
      gear: () => [{ kind: 'sidebar', plates }], pose: (u) => { const { at, tracks } = step(u); return { at, tracks }; },
    });
  },

  // Две гири на груди: предплечья почти отвесно, шары лежат на них снаружи; глубокий присед с остановкой, колени врозь
  'n297': (fig, log) => {
    const kg = 16, b = new Body(fig, bellGrip(fig, 28)), feet = stance({ x: 0.22, yaw: 27, knee: 34 }), lean = [18, 2];
    b.spine = { flexion: back(-1) }; b.neck = { flexion: -5 }; b.hipsAt(V(0, 0.87, 0)); b.pitch = 2; b.steps(feet);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: -4 });
    let first = true;
    const arms = (u) => { b.pitch = mix(lean, u); const S = mid(b); toPoint(b, 'r', { p: V(-0.13, S.y + 0.03, S.z + 0.18), axis: V(0.45, -0.42, 0.75).normalize(), pole: V(-0.35, -1, 0.05), wrist: -4, first }); first = false; };
    arms(1); arms(1);
    const bell = bellRest(b, 'r', {}, log), mass = () => { const c = bell.centre(); return [[2 * kg / 72, V(0, c.y, c.z)]]; };
    return loaded(b, log, {
      feet, pose: { lean, knee: [126, 8], neck: [-6, -2], over: [0, 0] }, arms, mass, rhythm: rise(1, 1.4, 0.5, 2.2), grips: 'r', gear: [{ kind: 'kettlebell', kg, hold: 'rl', spin: bell.spin }],
      levels: { ...QUADS, gluteus_maximus: 0.9, abductors: 0.45, front_deltoids: 0.45, deltoid_lateral: 0.4, trapezius_upper: 0.3, abs: 0.35, lower_back: 0.3, forearm: 0.3 },
      note: () => { log(`  гиря ${say(b.hand('r').hold)}, шар ${say(bell.centre())}, ${b.text()}`); clear(b, log); },
    });
  },

  // Гиря в прямой правой руке над головой, левая отведена в сторону для равновесия; внизу — секунда неподвижно
  'n507': (fig, log) => {
    const kg = 16, b = new Body(fig, bellGrip(fig, 28)), feet = stance({ x: 0.21, yaw: 26, knee: 32 }), lean = [27, 2];
    b.fingers.l = LOOSE; b.spine = { flexion: back(-1) }; b.neck = { flexion: -5 }; b.hipsAt(V(0, 0.87, 0)); b.pitch = 2; b.steps(feet);
    Object.assign(b.arm.r, { protraction: 2, elevation: 10 }); Object.assign(b.arm.l, { protraction: 2, elevation: 0 });
    let first = true;
    const arms = (u) => {
      b.pitch = mix(lean, u); const a = rad(mix([76, 40], u));
      straight(b, 'r', { x: mix([0.235, 0.215], u), z: mid(b).z + mix([-0.05, -0.01], u), axis: V(-0.75, 0.17, 0.55).normalize(), pole: V(-1, 0, 0.1), wrist: -4, first, mirror: false }); first = false;
      b.aim('l', { u: V(Math.sin(a), -Math.cos(a), mix([0.45, 0.12], u)).normalize(), m: V(0, 0.2, 1), bend: 16, twist: -20 });
    };
    arms(1); arms(1);
    const bell = bellRest(b, 'r', {}, log);
    return loaded(b, log, {
      feet, pose: { lean, knee: [124, 8], neck: [-7, -2], over: [0, 0] }, arms, mass: () => [[kg / 72, bell.centre()]], rhythm: rise(1, 1.5, 0.5, 2.2), grips: 'r', gear: [{ kind: 'kettlebell', kg, hold: 'r', spin: bell.spin }],
      levels: { ...QUADS, gluteus_maximus: 0.9, 'deltoid_anterior@r': 0.5, 'deltoid_lateral@r': 0.55, 'triceps@r': 0.5, 'trapezius@r': 0.45, 'serratus_anterior@r': 0.35, abductors: 0.35, lower_back: 0.35, abs: 0.3 },
      note: () => log(`  гиря ${say(b.hand('r').hold)}, шар ${say(bell.centre())}, плечо ${say(b.joint('upper_arm_r'))}, ${b.text()}`),
    });
  },

  // На правой ноге до самого низа, левая вытянута вперёд; гирю держат обеими руками перед собой — чем ниже, тем дальше
  'n384': (fig, log) => {
    const kg = 16, slant = 12, b = new Body(fig, { ...gripFor(fig, 0.0165, slant, log), slant }), foot = { x: 0.05, z: 0, yaw: 6, pole: V(-0.1, 0, 1) }, over = V(-foot.x - 0.008, 0, b.arch(foot));
    const T = { knee: [130, 7], lean: [18, 2], curl: [6, 0], neck: [-6, -1], leg: [84, 32], roll: [0, -1.5] };
    b.hipsAt(V(-0.05, 0.87, 0));
    const bell = aheadBell(b, (u) => ({ up: mix([-0.055, -0.13], u), fore: mix([0.29, 0.245], u), tilt: mix([4, 14], u) }), { pole: (u) => V(-0.45, -1, mix([0.1, 0], u)) });
    let K;
    const pose = (u) => {
      const at = (k) => mix(T[k], u), d = legSpan(fig, at('knee')), c = at('curl');
      b.pitch = at('lean'); b.roll = at('roll'); b.spine = { flexion: [c, c, c, c * 0.8, c * 0.6] }; b.neck = { flexion: at('neck') };
      b.leg.l = { thigh: { flexion: at('leg') + b.pitch, abduction: 1, rotation: 2 }, shin: { flexion: 5 }, foot: { dorsiflexion: 6 }, toes: {} };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: mix([12, 6], u), elevation: -3 });
      K = bell(u);
      let r = b.step('r', foot);
      for (let i = 0; i < 9; i++) {
        const S = mid(b), m = b.com([[kg / 72, K.mass]]), a = b.joint('foot_r'), h = b.joint('thigh_r'), dx = over.x - m.x, dz = over.z - m.z;
        b.shift.x += dx; b.shift.z += dz; h.x += dx; h.z += dz;
        b.shift.y += a.y + Math.sqrt(Math.max(0.01, d * d - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y;
        r = b.step('r', foot); K.mass.add(mid(b).sub(S));
      }
      K = bell(u);
      return r;
    };
    for (let i = 0; i < 6; i++) pose(1);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) {
      const r = pose(u), c = b.com([[kg / 72, K.mass]]), P = b.surface(b.patch('free', /^(thigh|shin|foot|toes)(_ease\d)?_l$/)); let near = Infinity;
      for (let i = 0; i < P.length; i += 3) near = Math.min(near, Math.hypot(P[i] - K.mass.x, P[i + 1] - K.mass.y, P[i + 2] - K.mass.z) - 0.096);
      tell(b, log, `u ${u}`, foot); log(`  не достаёт ${r.miss.toFixed(1)} мм, центр тяжести вбок от стопы ${cm(c.x - over.x)}, левая стопа над полом ${cm(b.gap(b.patch('sole', /^(foot|toes)_l/), Y, 0))}, руки ${K.error.toFixed(1)}, гиря ${say(K.mass)} до левой ноги ${cm(near)}, ${b.text()}`);
    }
    return cycle(b, log, {
      rhythm: tempo(rise(1, 1.7, 0.4, 2.4)), gear: () => [{ kind: 'kettlebell', kg }], pose: (u) => { pose(u); return { at: { r: K.hold }, tracks: { bell: K.track } }; },
      levels: { ...Object.fromEntries(Object.entries(QUADS).map(([n, v]) => [`${n}@r`, v])), 'gluteus_maximus@r': 1, 'gluteus_medius@r': 0.6, 'hamstring@r': 0.45, 'abductors@r': 0.45, 'rectus_femoris@l': 0.35, 'iliacus@l': 0.35, 'psoas_major@l': 0.35, abs: 0.35, front_deltoids: 0.35 },
    });
  },

  // Блин держат за края на прямых руках перед грудью; внизу — остановка на две секунды
  'n903': (fig, log) => {
    const kg = 10, b = new Body(fig), feet = stance({ x: 0.21, yaw: 24, knee: 30 }), disc = onHead({ at: () => ({ p: V(0, 0, 0), n: V(0, 0, 1) }) }, { kg, az: 0, y: 0, soft: -0.015 });
    b.spine = { flexion: back(-1) }; b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    const plate = () => mid(b).add(V(0, -0.02, 0.55)), body = squatting(b, { feet, lean: [27, 2], knee: [128, 8], neck: [-7, -2], what: () => b.com([[kg / 72, plate()]]).z });
    return plateRaise(b, log, {
      hold: wheelGrip(fig, disc, {}, log), arm: (u) => ({ raise: mix([91, 88], u), tilt: 0 }), pole: () => V(-1, -0.75, 0), body, rhythm: tempo(rise(2, 1.5, 0.5, 2.3)), gear: () => [{ kind: 'heldplate', kg }],
      levels: { ...QUADS, gluteus_maximus: 0.9, abductors: 0.45, front_deltoids: 0.5, deltoid_lateral: 0.3, trapezius_upper: 0.3, serratus_anterior: 0.3, lower_back: 0.35 },
      near: (u) => tell(b, log, `  u ${u}`, feet, [[kg / 72, plate()]]),
    });
  },

  // Гантели висят по бокам, таз уходит назад и касается скамьи, стоящей позади поперёк
  'n248': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), kg = 16, feet = stance({ x: 0.17, yaw: 14, knee: 17 }), top = 0.43, lean = [40, 4], knee = [100, 8], wide = 0.29;
    b.spine = { flexion: back(-1) }; b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    let first = true;
    const arms = (u) => { b.pitch = mix(lean, u); hangArms(b, { side: mix([0.31, 0.22], u), fore: mix([0, -0.1], u), bend: 17 }, first); first = false; };
    const body = squatting(b, { feet, lean, knee, neck: [-8, -2], over: [-0.01, 0], extra: arms, what: () => b.com(loads(b, kg)).z }), edge = () => Math.min(calves(b) - 0.03, b.hips().z + 0.14);
    body(1); body(0.5);
    knee[0] = halve((k) => { knee[0] = k; body(0); const e = edge(); return under(b, e - wide, e).low - top + 0.013; }, 70, 125, 16);
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet, loads(b, kg)); log(`  гантель ${say(b.hand('r').hold)}, ${b.text()}`); clear(b, log); }
    const e = edge(), toes = b.surface(b.patch('toe_tips', /^toes_r/)); let tip = -Infinity; for (let i = 2; i < toes.length; i += 3) tip = Math.max(tip, toes[i]);
    log(`скамья: передний край ${cm(e)}, колено внизу ${knee[0].toFixed(0)}°, впереди носка на ${cm(b.joint('shin_r').z - tip)} см, гантель до скамьи ${cm(b.hand('r').hold.z - 0.146 - e)}`);
    return cycle(b, log, {
      rhythm: tempo(rise(0.5, 1.4, 0.4, 2.2)), levels: { ...QUADS, gluteus_maximus: 0.95, abductors: 0.45, hamstring: 0.35, lower_back: 0.35, forearm: 0.3, trapezius_upper: 0.25 }, grips: 'r', pose: (u) => { body(u); },
      gear: (frames) => [...dumbbells(kg)(b, frames), { kind: 'bench', top, width: wide, length: 1.15, thick: 0.075, from: -0.575, alone: true, at: [0, round(e - wide / 2, 1e3), 90] }],
    });
  },

  // Стопы стоят на клиньях носками вниз: корпус почти отвесный, колени уходят далеко вперёд
  'n1682': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), kg = 16, W = { x: 0.135, slope: 15, low: 0.012, rear: -0.072, front: 0.192, width: 0.15 }, rise0 = Math.tan(rad(W.slope));
    const feet = stance({ x: W.x, yaw: 8, knee: 10, tip: -W.slope, y: round(W.low + W.front * rise0) }), lean = [21, 2];
    b.spine = { flexion: back(-1) }; b.hipsAt(V(0, 0.93, 0)); b.steps(feet);
    let first = true;
    const arms = (u) => { b.pitch = mix(lean, u); hangArms(b, { side: mix([0.27, 0.22], u), fore: mix([-0.06, -0.1], u), bend: 17 }, first); first = false; };
    const body = squatting(b, { feet, lean, knee: [132, 8], neck: [-5, -1], over: [0.004, 0], extra: arms, what: () => b.com(loads(b, kg)).z });
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet, loads(b, kg)); log(`  гантель ${say(b.hand('r').hold)}, ${b.text()}`); clear(b, log); }
    const P = b.surface(b.patch('sole', /^(foot|toes)_r/)), n = V(0, Math.cos(rad(W.slope)), Math.sin(rad(W.slope))), o = V(0, W.low, W.front); let low = Infinity, box = [Infinity, -Infinity, Infinity, -Infinity];
    for (let i = 0; i < P.length; i += 3) { low = Math.min(low, V(P[i], P[i + 1], P[i + 2]).sub(o).dot(n)); box = [Math.min(box[0], P[i]), Math.max(box[1], P[i]), Math.min(box[2], P[i + 2]), Math.max(box[3], P[i + 2])]; }
    log(`стопа до клина ${(low * 1000).toFixed(1)} мм, занимает x ${cm(box[0])}…${cm(box[1])}, z ${cm(box[2])}…${cm(box[3])}`);
    return cycle(b, log, {
      rhythm: tempo(rise(0.3, 1.5, 0.4, 2.2)), levels: { ...QUADS, gluteus_maximus: 0.6, abductors: 0.45, hamstring: 0.25, lower_back: 0.25, forearm: 0.3, trapezius_upper: 0.25 }, grips: 'r', pose: (u) => { body(u); },
      gear: (frames) => [...dumbbells(kg)(b, frames), { kind: 'heelwedges', ...W }],
    });
  },

  // На носках: колени уходят вперёд, корпус и бёдра — одна прямая; левая рука держится за стойку рамы, правая прижимает блин к груди
  'n858': (fig, log) => {
    const b = new Body(fig), kg = 10, R = 0.1625, thick = 0.03, post = { x: 0.56, z: 0.12, r: 0.026 }, foot = { x: 0.1, z: 0, yaw: 6 }, H = openHand(fig, { spread: -7, curl: [14, 10, 6] }), T = { heel: [52, 24], shin: [52, 7], back: [42, 2] };
    b.grasp({ ...gripFor(fig, post.r + 0.0015, 8, log), slant: 8 }, ['l']); dress(b, H, ['r']);
    b.spine = { flexion: [1, 1, 1, 1, 1] };
    const legs = (u) => {
      const A = footAt(fig, foot, mix(T.heel, u)), shin = rad(mix(T.shin, u)), lay = rad(mix(T.back, u));
      b.pitch = -mix(T.back, u); b.neck = { flexion: mix([7, 0], u) };
      b.hipsAt(V(0, A.p.y + Math.cos(shin) * 0.3995 + Math.cos(lay) * 0.4223, A.p.z + Math.sin(shin) * 0.3995 - Math.sin(lay) * 0.4223));
      return SIDES.map((s) => put(b, s, A, V(sign(s) * 0.08, 0.2, 1)));
    };
    // блин лежит на груди, ладонь — на его середине: дальше они едут вместе с корпусом
    legs(0); Object.assign(b.arm.r, { protraction: 8, elevation: 0 });
    const tilt = rad(mix(T.back, 0) + 4), n = V(0, Math.sin(tilt), Math.cos(tilt)), up = V(0, n.z, -n.y), S = mid(b), P = b.surface(b.patch('ribs', /^(spine|clavicle)/)), c = S.clone().addScaledVector(up, -0.165), v = V(0, 0, 0);
    let top = -Infinity;
    for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(c); const d = v.dot(n); if (d > 0 && v.lengthSq() - d * d < R * R) top = Math.max(top, d); }
    const C = c.clone().addScaledVector(n, top - 0.002 + thick / 2), disc = carried(b, C, spin(X, -(90 - 90 + mix(T.back, 0) + 4)));
    const w = C.clone().addScaledVector(n, thick / 2 + H.lift + 0.002).addScaledVector(up, -0.035).add(V(-0.06, 0, 0)), pole = V(-1, 0, 0).addScaledVector(n, 0.8).addScaledVector(up, -0.55), q = H.turn(n, V(1, 0, 0).addScaledVector(up, 0.25));
    b.aimAt('r', w, pole, -40);
    let e; for (let i = 0; i < 3; i++) e = planted(b, 'r', { p: w, q, pole, wrist: -10, k: 60 });
    const F = b.surface(b.patch('fore', /^(forearm|radius)(_ease\d)?_r$/)); let near = Infinity; for (let i = 0; i < F.length; i += 3) { v.set(F[i], F[i + 1], F[i + 2]).sub(C); const d = v.dot(n); if (v.lengthSq() - d * d < R * R) near = Math.min(near, d - thick / 2); }
    log(`предплечье до блина ${(near * 1000).toFixed(1)} мм`);
    log(`блин на груди ${say(C)}, правая рука: ошибка ${e.error.toFixed(1)}, доворот ${e.tilt.toFixed(0)}°, локоть ${say(b.joint('forearm_r'))}, ${b.text()}`);
    // левая кисть остаётся на стойке на одной высоте
    const held = V(post.x, 1.18, post.z), pl = V(0.35, -1, -0.45), down = Y.clone().negate();
    let first = true;
    const pose = (u) => {
      const l = legs(u); Object.assign(b.arm.l, { protraction: mix([8, 2], u), elevation: mix([4, -4], u) });
      const want = (h) => [at(h.hold, held), along(h.dir, down), elbowTo(h, pl, 60)];
      if (first) { first = false; b.aimAt('l', held.clone().add(V(-0.05, 0, -0.06)), pl, 0); for (let i = 0; i < 3; i++) b.reach('l', want, { iters: 200 }); }
      return { l, f: b.reach('l', want, { iters: 40 }) };
    };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const { l, f } = pose(u); log(`u ${u}: колено ${l[0].knee.toFixed(0)}°, не достаёт ${l[0].miss.toFixed(1)}, таз ${say(b.hips())}, колено ${say(b.joint('shin_r'))}, плечо ${say(b.joint('upper_arm_l'))}, левая рука ${f.error.toFixed(1)}: ${b.text('l')}, центр тяжести ${say(b.com([[kg / 72, V(...disc().slice(0, 3))]]))}, носки ${say(b.joint('toes_r'))}`); }
    return cycle(b, log, {
      rhythm: tempo(rise(1, 1.6, 0.5, 2.6)), levels: { ...QUADS, abs: 0.3, calves: 0.3, 'forearm@l': 0.25 }, pose: (u) => { pose(u); return { at: { l: held }, tracks: { disc: disc() } }; },
      gear: () => [{ kind: 'heldplate', kg }, { kind: 'tuberack', half: post.x, front: post.z, rear: -0.98, r: post.r, height: 2.05, hook: 1.4 }],
    });
  },

  // Стопы на двух скамьях, на поясе между ног висит блин; руки вытянуты вдоль тела
  'n860': (fig, log) => {
    const b = new Body(fig), top = 0.43, kg = 10, feet = stance({ x: 0.25, y: top, yaw: 26, knee: 38 }), lean = [21, 3], wide = 0.29, gap = 0.18;
    for (const s of SIDES) b.fingers[s] = LOOSE;
    b.spine = { flexion: back(-1) }; b.hipsAt(V(0, 0.87 + top, 0)); b.steps(feet);
    const belt = dipBelt(b, { kg, drop: 0.55 }, log);
    let first = true;
    const arms = (u) => { b.pitch = mix(lean, u); hangArms(b, { side: mix([0.24, 0.17], u), fore: mix([-0.06, -0.08], u), bend: 15 }, first); first = false; };
    const body = squatting(b, { feet, lean, knee: [98, 8], neck: [-6, -2], over: [0.01, 0], extra: arms, what: () => b.com(belt.load()).z }), inner = b.patch('inner', /^(thigh|shin|foot)(_ease\d)?_r$/);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) {
      body(u); const w = belt.where(), c = V(0, -0.57, 0).applyQuaternion(w.q).add(w.p), P = b.surface(inner); let near = Infinity;
      for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2] - c.z) < 0.02 && Math.abs(P[i + 1] - c.y) < 0.1625) near = Math.min(near, -P[i] - Math.sqrt(0.1625 ** 2 - (P[i + 1] - c.y) ** 2));
      tell(b, log, `u ${u}`, feet, belt.load()); log(`  блин ${say(c)}, наклон цепи ${w.a.toFixed(1)}°, вбок до ноги ${cm(near)}, кисть ${say(b.hand('r').hold)}`);
    }
    return cycle(b, log, {
      rhythm: tempo(rise(0.3, 1.4, 0.4, 2.1)), levels: { ...PLAIN, gluteus_maximus: 0.85, lower_back: 0.3 }, pose: (u) => { body(u); return { tracks: belt.tracks() }; },
      gear: () => [belt.gear, ...SIDES.map((s) => ({ kind: 'bench', top, width: wide, length: 1.15, thick: 0.075, from: -0.575, alone: true, at: [sign(s) * (gap + wide / 2), 0.04, 0] }))],
    });
  },

  // Приседания внутри шестигранного грифа: таз ниже и корпус прямее, чем в становой тяге
  'n1494': (fig, log) => {
    const r = 0.0145, G = { kind: 'trapbar', half: 0.32, rise: 0.08, r, plates: [25] }, lean = corner(33, 32, 1, 1.3), pole = V(-0.32, 0, 1);
    return trap(new Body(fig, { ...gripFor(fig, r, 14, log), slant: 14 }), log, {
      feet: { x: 0.15, z: 0, yaw: 15, r: { x: 0.15, z: 0, yaw: 15, pole }, l: { x: 0.15, z: 0, yaw: 15, pole: V(-pole.x, 0, 1) } }, half: G.half, rise: G.rise, floor: 0.225, from: 112, path: (low) => { const knee = corner(low, 58, 5, 1.1); return (s) => ({ knee: knee(s), lean: lean(s) }); },
      over: [0, 0], share: 0.9, spine: back(-1), neck: [[-6, 0], [-5, 0], [-4, 0]], girdle: [[4, -3], [-4, -3]], rhythm: tempo(rise(0.4, 1.5, 0.5, 2.1)),
      levels: { ...QUADS, gluteus_maximus: 0.95, hamstring: 0.45, trapezius: 0.45, lower_back: 0.45, abductors: 0.3, forearm: 0.35 }, gear: () => [G],
    });
  },

  // Пояс на тазу держит трос, уходящий между стоп под платформу: груз поднимается вместе с человеком, руки придерживаются за поручень
  'n1581': (fig, log) => {
    const M = { top: 0.3, hole: 0.045, rail: [1.33, 0.4], r: 0.016, plates: [20, 20], low: 0.3 }, b = new Body(fig, { ...gripFor(fig, M.r, 12, log), slant: 12 }), feet = stance({ x: 0.23, y: M.top, yaw: 24, knee: 31 }), lean = [15, 3], grip = V(-0.178, ...M.rail);
    b.spine = { flexion: back(-1) }; b.hipsAt(V(0, 0.87 + M.top, 0)); b.steps(feet);
    const belt = dipBelt(b, { kg: 10, drop: 0.3, y: 0.955 }, log), id = b.id('spine_01'), at0 = belt.where().p.applyMatrix4(b.world()[id].clone().invert()), pull = () => at0.clone().applyMatrix4(b.world()[id]);
    let first = true;
    const arms = (u) => {
      b.pitch = mix(lean, u); for (const s of SIDES) Object.assign(b.arm[s], { protraction: mix([9, 5], u), elevation: mix([4, -3], u) });
      const pole = V(-0.75, -1, -0.1), want = (h) => [at(h.hold, grip), along(h.dir, OVER), elbowTo(h, pole, 60)];
      if (first) { first = false; b.aimAt('r', grip.clone().add(V(0, 0.01, -0.07)), pole, -90); for (let i = 0; i < 4; i++) { b.reach('r', want, { iters: 150, lim: { hand: [-45, 40] } }); b.mirror('r', ['arm']); } }
      const r = b.reach('r', want, { iters: 40, lim: { hand: [-45, 40] } }); b.mirror('r', ['arm']); return r.error;
    };
    const body = squatting(b, { feet, lean, knee: [130, 8], neck: [-5, -2], over: [0, 0], extra: arms, what: () => b.com([[0.55, pull()]]).z }), hole = V(0, M.top - 0.03, M.hole), long = () => pull().distanceTo(hole);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); const e = arms(u); tell(b, log, `u ${u}`, feet, [[0.55, pull()]]); log(`  кольца пояса ${say(pull())}, трос ${cm(long())}, руки ${e.toFixed(1)}: ${b.text()}, плечо ${say(b.joint('upper_arm_r'))}`); }
    const short = long();
    return cycle(b, log, {
      rhythm: tempo(rise(0.3, 1.5, 0.4, 2.2)), levels: { ...QUADS, gluteus_maximus: 0.9, abductors: 0.45, hamstring: 0.25, lower_back: 0.15 },
      pose: (u) => { body(u); arms(u); const { belt: own, hang } = belt.tracks(); return { at: { r: grip }, tracks: { belt: own, hang: [...pull().toArray().map((v) => round(v)), 0, 0, 0, 1], load: [round(M.low + long() - short)] } }; },
      gear: () => [{ kind: 'beltsquat', top: M.top, hole: M.hole, rail: M.rail, r: M.r, plates: M.plates, belt: belt.gear }],
    });
  },

  // Лицом к подушке: рычаги с осью позади человека везут подушку и упоры по дуге, корпус наклоняется, таз уходит назад
  'n1649': (fig, log) => vsquat(fig, log, { feet: { x: 0.2, yaw: 18, knee: 24 }, tip: 8, shin: 22, thigh: 6, lean: [42, 14], knee: 14, rhythm: rise(0.3, 1.6, 0.5, 2.2), levels: { ...QUADS, gluteus_maximus: 1, hamstring: 0.55, abductors: 0.45, lower_back: 0.35 } }),
};
