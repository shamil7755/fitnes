// Неподвижные картинки: приседания, выпады, жимы ногами, сгибания ног, наклоны.
import * as THREE from 'three';
import { V, rad, round } from './lib/kit.mjs';
import { Body, SIDES, X, Y, along, at, cm, elbowTo, flip, sign, spin } from './lib/body.mjs';
import { clasp } from './lib/bands-clasp.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { OVER } from './lib/hang.mjs';
import { rollerOn } from './lib/curls-legs.mjs';
import { atBend, hold as holdOn, ray, reclined } from './lib/legs-sled.mjs';
import { footAt, hangArms, legLevels, loads, put, reachOf } from './lib/lunge-kit.mjs';
import { yoke } from './lib/lunges3-bar.mjs';
import { press } from './lib/row.mjs';
import { minimize } from './lib/solve.mjs';
import { shelf } from './lib/squat-rack.mjs';
import { barOnBack, onChest, squatting, stance, tell } from './lib/squat-body.mjs';
import { freeze, frameAt, mix } from './lib/still.mjs';
import { FLAT, QUADS, SQUAT, barSquat, hold, loose, split } from './lib/still-legs.mjs';
import { moves as lunges3 } from './lunges3.mjs';
import { moves as curls } from './curls.mjs';

const say = (p) => p.toArray().map(cm).join(' ');
/** Сложенные перед грудью руки. */
const folded = (b, log) => { const S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), t = rad(b.pitch * 0.8); clasp(b, { p: S.add(V(0, -0.13 * Math.cos(t) - 0.26 * Math.sin(t), -0.13 * Math.sin(t) + 0.26 * Math.cos(t))) }, log); };

export const moves = {
  // Боковой выпад без веса: таз у согнутой ноги, вторая прямая
  's1108': (fig, log) => {
    const b = new Body(fig), W = 'l', S = 'r', half = 0.5, F = { l: { x: half, z: 0, yaw: 30 }, r: { x: half, z: 0, yaw: 10 } }, A = { l: footAt(fig, F.l), r: footAt(fig, F.r) }, h = V(0.2, 0.6, -0.1);
    b.pitch = 30; b.spine = { flexion: FLAT }; b.neck = { flexion: -6 };
    b.hipsAt(h); folded(b, log);
    const far = (s, k) => { const p = A[s].p, a = b.joint('thigh_' + s); return (a.distanceTo(V(s === 'r' ? p.x : -p.x, p.y, p.z)) - reachOf(k)) * 1000; };
    for (let i = 0; i < 10; i++) {
      const r = minimize([h.x, h.y], ([x, y]) => { b.hipsAt(V(x, y, h.z)); return [far(W, 102), far(S, 6)]; }, [[-0.2, 0.7], [0.3, 1]], { iters: 20 });
      h.x = r.x[0]; h.y = r.x[1]; b.hipsAt(h);
      put(b, W, A[W], V(0.62, 0, 1).normalize()); put(b, S, A[S], V(-0.2, 0, 1));
      h.z += b.arch(F.l) - b.com().z;
    }
    b.hipsAt(h); put(b, W, A[W], V(0.62, 0, 1).normalize()); put(b, S, A[S], V(-0.2, 0, 1));
    log(`таз ${say(h)}, центр тяжести ${say(b.com())}`);
    return hold(b, log, { levels: { ...legLevels({ quads: 1, glute: 0.9, medius: 0.4, hams: 0.4, inner: 0.8 }, W), [`abductors@${S}`]: 0.6 } });
  },

  // Выпады в движении: середина шага — передняя стопа ещё в воздухе, задняя уходит на носок
  's66': (fig, log) => { const res = lunges3['barbell-lunge'](fig, log); return freeze(res, Math.round((2.5 + 0.52 * 2.3) * 15)); },

  's1663': (fig, log) => {
    const { b, out } = barSquat(fig, log, { feet: stance({ x: 0.19, yaw: 21, knee: 26 }), lean: 38, knee: 130 });
    return hold(b, log, { ...out, levels: SQUAT, gear: [{ kind: 'barbell', plates: [15, 5] }] });
  },

  // Стопы почти рядом
  's479': (fig, log) => {
    const { b, out } = barSquat(fig, log, { feet: stance({ x: 0.085, yaw: 9, knee: 11 }), lean: 42, knee: 116 });
    return hold(b, log, { ...out, levels: { ...SQUAT, adductor_magnus: 0.2 }, gear: [{ kind: 'barbell', plates: [20] }] });
  },

  // То же движение, что присед на ящик, но сзади плоская скамья
  's64': (fig, log) => {
    const res = lunges3['box-squat'](fig, log), [bar, box] = res.extra.gear, w = 0.29;
    return freeze(res, frameAt(res, 'low'), { gear: [bar, { kind: 'bench', top: box.top, width: w, length: 1.15, thick: 0.075, from: -0.575, alone: true, at: [0, round(box.z - w / 2), 90] }] });
  },

  's248': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), kg = 16, feet = stance({ x: 0.17, yaw: 14, knee: 17 }), w = 0.29;
    b.spine = { flexion: FLAT };
    b.hipsAt(V(0, 0.87, 0)); b.steps(feet); hangArms(b, {}, true);
    const body = squatting(b, { feet, lean: [40, 5], knee: [100, 8], neck: [-8, -2], over: [-0.01, 0], what: () => b.com(loads(b, kg)).z });
    for (const u of [1, 0.75, 0.5, 0.25, 0, 0, 0]) { body(u); hangArms(b, { side: 0.3 }); }
    tell(b, log, 'внизу', feet, loads(b, kg));
    const P = b.surface(b.patch('seat', /^(pelvis|thigh)/)), hip = b.hips(), C = b.surface(b.patch('calves', /^(shin|foot)/));
    let low = Infinity, front = Infinity;
    for (let i = 2; i < C.length; i += 3) front = Math.min(front, C[i]);
    const z = Math.min(front - 0.03, hip.z + 0.12);
    for (let i = 0; i < P.length; i += 3) if (P[i + 2] < z) low = Math.min(low, P[i + 1]);
    const top = round(low + 0.015, 1e3);
    log(`скамья ${cm(top)}, край ${cm(z)}, таз ${say(hip)}`);
    return hold(b, log, { grips: 'rl', levels: SQUAT, gear: (f) => [...dumbbells(kg, { spinL: b.upright('l', f[0].world) })(b, f), { kind: 'bench', top, width: w, length: 1.15, thick: 0.075, from: -0.575, alone: true, at: [0, round(z - w / 2), 90] }] });
  },

  // Работает правая нога, левая стоит внизу за валиком
  's890': (fig, log) => {
    const res = curls['leg-extension'](fig, log), a = frameAt(res, 'top'), c = frameAt(res, 'low'), one = freeze(res, a, { levels: Object.fromEntries(Object.keys(QUADS).map((k) => [k + '@r', 1])) }), f = mix(fig, res.frames[a], res.frames[c], /^(thigh|shin|foot|toes).*_l$/);
    return { ...one, frames: [f, f, f] };
  },

  // Платформу толкает правая нога, левая свободно опущена
  's1677': (fig, log) => {
    const { b, foot, tip, bar, P, gear } = reclined(fig, log);
    const set = (r) => { const q = foot(r); return b.step('r', { x: 0.1, z: q.z, y: q.y, yaw: 8, tip }).knee; };
    const low = atBend(set, 93, 0.3, 0.95), high = atBend(set, 10, 0.3, 0.95), r = atBend(set, 62, 0.3, 0.95);
    set(r);
    const L = b.step('l', { x: 0.17, z: b.hips().z + 0.4, y: 0.21, yaw: 12, pole: V(0.12, 1, 0.6) }), c = bar(r);
    log(`левое колено ${L.knee.toFixed(0)}°, голеностоп ${say(b.joint('foot_l'))}, колено ${say(b.joint('shin_l'))}, правое ${say(b.joint('shin_r'))}, платформа ${say(foot(r))}`);
    return hold(b, log, { at: { r: P }, tracks: { bar: [round(c.y), round(c.z)] }, levels: { 'quadriceps@r': 1, 'gluteus_maximus@r': 0.6, 'adductor_magnus@r': 0.4, 'hamstring@r': 0.35 }, gear: gear(low, high + 0.08) });
  },

  // Сплит-присед в машине Смита: гриф прямо над тазом
  's1391': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), half = 0.32;
    b.spine = { flexion: FLAT }; b.hipsAt(V(0, 0.87, 0)); b.pitch = 6;
    const bar = barOnBack(b, { half }, log);
    split(b, { F: 'l', lean: 8, hip: 0.5, shin: 0.06 }, log);
    const p = bar(), z = round(p.z);
    return hold(b, log, { at: { r: V(-half, p.y, p.z) }, tracks: { bar: [round(p.y), z] }, levels: legLevels({ quads: 1, glute: 0.9, medius: 0.3, hams: 0.6, inner: 0.35 }, 'l'), gear: [{ kind: 'smith', z, half: 0.6, height: 2.1, plates: [15], stop: round(p.y - 0.14) }] });
  },

  // Сплит-присед без веса, левая рука держится за стойку
  's1640': (fig, log) => {
    const post = { kind: 'post', x: 0.5, z: 0, r: 0.026, height: 1.35 }, b = new Body(fig);
    b.grasp({ ...gripFor(fig, post.r + 0.0025, 8, log), slant: 8 }, ['l']);
    b.spine = { flexion: 0 }; loose(b, ['r']);
    split(b, { F: 'r', lean: 4, neck: -1, hip: 0.46, shin: 0.07 }, log);
    const s = b.joint('upper_arm_l'); post.z = round(s.z + 0.3);
    const p = V(post.x, s.y - 0.06, post.z), pole = V(0.45, -1, -0.3);
    b.aimAt('l', p.clone().add(V(-0.06, 0, -0.05)), pole, 0);
    for (let i = 0; i < 3; i++) b.reach('l', (h) => [at(h.hold, p), along(h.dir, Y.clone().negate()), elbowTo(h, pole, 30)], { iters: 150 });
    log(`стойка ${say(p)}, ${b.text('l')}`);
    return hold(b, log, { at: { l: p }, levels: legLevels({ quads: 1, glute: 0.9, medius: 0.3, hams: 0.5, inner: 0.35 }, 'r'), gear: [post] });
  },

  // «Реверанс»: правая нога скрестно сзади, на носке, таз смотрит вперёд
  's1183': (fig, log) => {
    const b = new Body(fig), front = { x: 0.07, z: 0, yaw: 8 }, rear = footAt(fig, { x: -0.3, z: -0.5, yaw: 0 }, 52), h = V(0.03, 0.56, -0.2);
    b.pitch = 14; b.spine = { flexion: FLAT }; b.neck = { flexion: -4 };
    b.hipsAt(h); folded(b, log);
    let l, r;
    for (let i = 0; i < 8; i++) { // колено передней ноги согнуто на 88°
      b.hipsAt(h); l = b.step('l', front); r = put(b, 'r', rear, V(0.05, -0.1, 1));
      h.y -= (88 - l.knee) * 0.003;
    }
    b.hipsAt(h); l = b.step('l', front); r = put(b, 'r', rear, V(0.05, -0.1, 1));
    const c = b.com();
    log(`колени ${l.knee.toFixed(0)}° и ${r.knee.toFixed(0)}° (не достаёт ${r.miss.toFixed(0)}), таз ${say(h)}, колено сзади ${say(b.joint('shin_r'))}, спереди ${say(b.joint('shin_l'))}, центр тяжести ${say(c)}, стопа сзади ${say(b.joint('toes_r'))}`);
    return hold(b, log, { levels: legLevels({ quads: 1, glute: 0.9, medius: 0.8, hams: 0.4, inner: 0.4 }, 'l') });
  },

  // Наклон на правой ноге, гантель в правой руке отвесно под плечом
  's1470': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), feet = { x: 0.02, z: 0, yaw: 6 }, kg = 16;
    b.shift.y = 0.06; b.step('r', feet);
    const ankle = b.joint('foot_r'), over = V(ankle.x - 0.004, 0, b.arch(feet)), long = reachOf(17);
    b.pitch = 72; b.spine = { flexion: FLAT }; b.neck = { flexion: -5 };
    b.leg.l = { thigh: { flexion: 2, abduction: 1 }, shin: { flexion: 7 }, foot: { dorsiflexion: -6 }, toes: { extension: -4 } };
    loose(b, ['l']);
    Object.assign(b.arm.r, { protraction: 8 }); Object.assign(b.arm.l, { protraction: 4 });
    const arms = (first) => { hangArms(b, { side: 0.04, fore: -0.03 }, first); b.aim('l', { u: V(0.55, -1, -0.15), m: V(-0.2, 0, 1), bend: 18, twist: -14 }); };
    arms(true);
    let leg;
    for (let i = 0; i < 14; i++) {
      const c = b.com([[kg / 72, b.hand('r').hold]]);
      b.shift.x += over.x - c.x; b.shift.z += over.z - c.z;
      const h = b.joint('thigh_r');
      b.shift.y += ankle.y + Math.sqrt(long ** 2 - (h.x - ankle.x) ** 2 - (h.z - ankle.z) ** 2) - h.y;
      leg = b.step('r', feet); arms();
    }
    log(`колено ${leg.knee.toFixed(0)}°, гантель ${say(b.hand('r').hold)}, голеностоп ${say(ankle)}`);
    return hold(b, log, { grips: 'rl', levels: { 'hamstring@r': 1, 'gluteal@r': 0.8, lower_back: 0.45, 'calves@r': 0.2, 'forearm@r': 0.25 }, gear: (f) => dumbbells(kg, { only: 'r' })(b, f) });
  },

  // Гриф сзади у икр на прямых руках, ладони назад
  's50': (fig, log) => {
    const b = new Body(fig, { slant: 10 }), feet = stance({ x: 0.17, yaw: 14, knee: 18 }), half = 0.29, bar = V(0, 0.4, -0.1), pole = V(-0.5, 0.1, -1);
    b.spine = { flexion: FLAT }; for (const s of SIDES) Object.assign(b.arm[s], { protraction: -14, elevation: -2 });
    b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    const body = squatting(b, { feet, lean: [40, 6], knee: [113, 8], neck: [-10, -2], over: [0, 0], what: () => b.com([[0.35, bar]]).z });
    for (const u of [1, 0.6, 0.3]) body(u);
    let e, first = true;
    for (let i = 0; i < 6; i++) {
      body(0);
      const s = b.joint('upper_arm_r'), hip = b.hips(), P = b.patch('rear', /^(thigh|shin|foot)/, (p) => p[1] < 0.8);
      bar.y = s.y - Math.sqrt(0.585 ** 2 - (s.z - bar.z) ** 2 - (half + s.x) ** 2);
      bar.y = Math.min(bar.y, hip.y - 0.09);
      const q = press(b, P, V(0, bar.y, hip.z - 0.3), V(0, 0, 1), 0.014 + 0.004, 0.3); bar.z = q.z;
      const p = V(-half, bar.y, bar.z);
      if (first) { b.aimAt('r', p.clone().add(V(0, 0.08, 0)), pole, -90); first = false; }
      e = b.reach('r', (h) => [at(h.hold, p), along(h.dir, OVER), elbowTo(h, pole, 60)], { iters: 150, lim: { hand: [-40, 40] } });
      b.mirror('r', ['arm']);
    }
    tell(b, log, 'внизу', feet, [[0.35, bar]]);
    log(`гриф ${say(bar)}, таз ${say(b.hips())}, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
    return hold(b, log, { at: { r: V(-half, bar.y, bar.z) }, tracks: { bar: [round(bar.y), round(bar.z)] }, levels: { ...SQUAT, gluteus_maximus: 0.7, forearm: 0.35, trapezius: 0.25 }, gear: [{ kind: 'barbell', plates: [15] }] });
  },

  // Гриф лежит на передних дельтах, прямые руки вытянуты вперёд и его не держат
  's282': (fig, log) => {
    const b = new Body(fig), feet = stance({ x: 0.19, yaw: 22, knee: 27 }), H = openHand(fig, { spread: -4, curl: [4, 6, 4] });
    dress(b, H); b.spine = { flexion: FLAT };
    for (const s of SIDES) { Object.assign(b.arm[s], { protraction: 12, elevation: 8 }); b.aim(s, { u: V(sign(s) * 0.06, 0.42, 1), m: V(0, 1, -0.4), bend: 4, twist: -90 }); }
    b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    const g = shelf(b), bar = onChest(b, g.bar), body = squatting(b, { feet, lean: [18, 3], knee: [130, 8], neck: [-12, -8], over: [0.03, 0.03], what: () => bar().z });
    for (const u of [1, 0.6, 0.3, 0]) body(u);
    tell(b, log, 'внизу', feet, [[0.6, bar()]]);
    const p = bar();
    log(`гриф ${say(p)}, от плеч вверх ${cm(g.up)}, вперёд ${cm(g.fore)}`);
    return hold(b, log, { tracks: { bar: [round(p.y), round(p.z)] }, levels: { ...SQUAT, deltoid_anterior: 0.35 }, gear: [{ kind: 'barbell', plates: [10] }] });
  },

  // Пистолетик: гиря за дужку перед грудью
  's384': (fig, log) => {
    const r = 0.016, b = new Body(fig, { ...gripFor(fig, r, 8, log), slant: 8 }), foot = { x: 0.03, z: 0, yaw: 6 }, kg = 16 / 72, A = footAt(fig, foot), over = V(-0.035, 0, b.arch(foot)), h = V(0.03, 0.3, -0.25), flat = footAt(fig, { x: 0, z: 0, yaw: 0 }, -72);
    b.pitch = 36; b.spine = { flexion: [2, 2, 1, 0, 0] }; b.neck = { flexion: -8 };
    const pole = V(-0.45, -1, 0.1), bell = () => { const s = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5); return s.add(V(0, -0.1, 0.36)); }, w = 0.062;
    let e, L, R, first = true;
    for (let i = 0; i < 14; i++) {
      b.hipsAt(h);
      R = put(b, 'r', A, V(-0.1, 0, 1));
      const hip = b.joint('thigh_l'), p = V(0.12, 0.33, hip.z + 0.79), d = p.clone().sub(hip); p.copy(hip).addScaledVector(d.normalize(), 0.812);
      L = put(b, 'l', { p: flip(p), q: flat.q, toes: flat.toes }, V(0.1, 1, 0));
      const c = bell(), q = c.clone().add(V(-w, 0, 0));
      if (first) { b.aimAt('r', q.clone().add(V(-0.06, 0, -0.05)), pole, 0); first = false; }
      e = b.reach('r', (k) => [at(k.hold, q), along(k.dir, V(0, -1, -0.12).normalize()), elbowTo(k, pole, 60)], { iters: 60, lim: { hand: [-35, 40] } });
      b.mirror('r', ['arm']);
      const m = b.com([[kg, c]]); h.x += (over.x - m.x) * 0.8; h.z += (over.z - m.z) * 0.8; h.y += (R.knee - 132) * 0.002;
    }
    const c = bell();
    log(`опорное колено ${R.knee.toFixed(0)}°, вытянутая ${L.knee.toFixed(0)}°, таз ${say(b.hips())}, стопа ${say(b.joint('foot_l'))}, гиря ${say(c)}, руки ${e.error.toFixed(1)} ${b.text()}, центр тяжести мимо ${say(b.com([[kg, c]]).sub(over))}`);
    return hold(b, log, { at: { r: c.clone().add(V(-w, 0, 0)) }, tracks: { kettle: [...c.toArray().map((v) => round(v)), ...spin(X, 7).toArray().map((v) => round(v, 1e5))] }, levels: { 'quadriceps@r': 1, 'gluteus_maximus@r': 0.9, 'gluteus_medius@r': 0.5, 'hamstring@r': 0.4, 'rectus_femoris@l': 0.4, abs: 0.25, deltoid_anterior: 0.25 }, gear: [{ kind: 'kettle', w, r, size: 0.1 }] });
  },

  // Прямые руки держат блин за края перед собой
  's903': (fig, log) => {
    const R = 0.1625, thick = 0.03, b = new Body(fig, { slant: 0 }), feet = stance({ x: 0.2, yaw: 22, knee: 27 }), kg = 10 / 72, H = openHand(fig, { spread: -3, curl: [58, 22, 8], thumb: { thumb_01: { flexion: 8, abduction: 20, rotation: 10 }, thumb_02: { flexion: 12 }, thumb_03: { flexion: 12 } } });
    dress(b, H); b.spine = { flexion: FLAT };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 14, elevation: 0 });
    b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    const plate = () => b.joint('upper_arm_r').setX(0).add(V(0, -0.03, 0.585)), body = squatting(b, { feet, lean: [27, 3], knee: [126, 8], neck: [-6, -2], over: [0, 0], what: () => b.com([[kg, plate()]]).z });
    for (const u of [1, 0.6, 0.3, 0]) body(u);
    const c = plate(), q = H.turn(V(-1, 0, 0), V(0, 0, 1)), p = c.clone().add(V(-R - H.lift + 0.004, 0, -0.092)), pole = V(-0.5, -1, 0);
    b.aimAt('r', p, pole, 0);
    let e; for (let i = 0; i < 3; i++) e = planted(b, 'r', { p, q, pole, wrist: 0, k: 40 });
    b.mirror('r', ['arm']);
    tell(b, log, 'внизу', feet, [[kg, c]]);
    log(`блин ${say(c)}, запястье ${say(b.joint('hand_r'))} цель ${say(p)}, довёрнута на ${e.tilt.toFixed(0)}, ${b.text()}`);
    return hold(b, log, { tracks: { disc: [...c.clone().add(V(0, 0, -thick / 2)).toArray().map((v) => round(v)), ...spin(Y, -90).toArray().map((v) => round(v, 1e5))] }, levels: { ...SQUAT, deltoid_anterior: 0.45 }, gear: [{ kind: 'stilldisc', kg: 10 }] });
  },

  // Шестигранный гриф: человек стоит внутри, рукояти по бокам
  's1494': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, 0.0155, 8, log), slant: 8 }), feet = stance({ x: 0.13, yaw: 9, knee: 11 }), load = 80 / 72;
    b.spine = { flexion: FLAT }; for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: -4 });
    b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    const arms = { side: 0.21, fore: 0, bend: 14, inward: 0 };
    hangArms(b, arms, true);
    const at2 = () => { const h = b.hand('r').hold; return V(0, h.y, h.z); };
    const body = squatting(b, { feet, lean: [42, 4], knee: [84, 8], neck: [-9, -2], over: [0, 0], what: () => b.com([[load, at2()]]).z });
    for (const u of [1, 0.7, 0.4, 0.1, 0, 0]) { body(u); hangArms(b, arms); }
    tell(b, log, 'внизу', feet, [[load, at2()]]);
    const h = b.hand('r').hold;
    log(`рукоять ${say(h)}, направление ${b.hand('r').dir.toArray().map((v) => v.toFixed(2)).join(' ')}`);
    return hold(b, log, { at: { r: h }, levels: { quadriceps: 0.9, gluteus_maximus: 1, hamstring: 0.7, erector_spinae: 0.5, trapezius: 0.35, forearm: 0.35 }, gear: [{ kind: 'stilltrapbar', y: round(h.y), z: round(h.z), x: round(-h.x), r: 0.0155, plates: [25] }] });
  },

  // Сисси: от коленей до головы одна линия, пятки высоко, правая рука прижимает блин, левая держится за стойку
  's858': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.1, z: 0, yaw: 6 }, A = footAt(fig, foot, 52), post = { kind: 'post', x: 0.44, z: 0.12, r: 0.026, height: 1.35 }, back = 42, H = openHand(fig, { spread: -7, curl: [14, 10, 6] });
    b.grasp({ ...gripFor(fig, post.r + 0.0025, 8), slant: 8 }, ['l']); dress(b, H, ['r']);
    b.pitch = -back; b.spine = { flexion: [1, 1, 1, 1, 1] }; b.neck = { flexion: 7 };
    const shin = rad(38), knee = A.p.clone().add(V(0, Math.sin(shin) * 0.3995, Math.cos(shin) * 0.3995)), hip = knee.clone().add(V(0, Math.cos(rad(back)) * 0.4223, -Math.sin(rad(back)) * 0.4223));
    b.hipsAt(hip.setX(0)); const l = SIDES.map((s) => put(b, s, A, V(sign(s) * 0.08, 0.2, 1)));
    // блин лежит на груди
    const n = V(0, Math.sin(rad(back + 6)), Math.cos(rad(back + 6))), up = V(0, n.z, -n.y), R = 0.1625, S = b.joint('upper_arm_r').setX(0), P = b.surface(b.patch('ribs', /^(spine|clavicle)/)), c = S.clone().addScaledVector(up, -0.17);
    let top = -Infinity; const v = V(0, 0, 0);
    for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(c); const d = v.dot(n); if (d > 0 && v.lengthSq() - d * d < R * R) top = Math.max(top, d); }
    const face = c.clone().addScaledVector(n, top - 0.004), Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(n, up, n.clone().cross(up)));
    const w = face.clone().addScaledVector(n, 0.03 + H.lift + 0.003).addScaledVector(up, -0.035).add(V(-0.045, 0, 0)), pole = V(-1, 0, 0).addScaledVector(n, 0.75).addScaledVector(up, -0.35);
    b.aimAt('r', w, pole, -40);
    let e; for (let i = 0; i < 3; i++) e = planted(b, 'r', { p: w, q: H.turn(n, V(1, 0, 0).addScaledVector(up, 0.25)), pole, wrist: -10, k: 60 });
    const s = b.joint('upper_arm_l'), p = V(post.x, s.y + 0.02, post.z), pl = V(0.4, -1, -0.3);
    b.aimAt('l', p.clone().add(V(-0.05, 0, -0.06)), pl, 0);
    let f; for (let i = 0; i < 3; i++) f = b.reach('l', (h) => [at(h.hold, p), along(h.dir, Y.clone().negate()), elbowTo(h, pl, 30)], { iters: 150 });
    log(`колени ${l[0].knee.toFixed(0)}°, таз ${say(hip)}, колено ${say(b.joint('shin_r'))}, плечи ${say(s)}, блин ${say(face)}, правая ошибка ${e.error.toFixed(1)}, доворот ${e.tilt.toFixed(0)}, ${b.text()}; левая ${f.error.toFixed(1)} ${b.text('l')}, центр тяжести ${say(b.com())}`);
    return hold(b, log, { at: { l: p }, tracks: { disc: [...face.toArray().map((k) => round(k)), ...Q.toArray().map((k) => round(k, 1e5))] }, levels: { ...QUADS, abs: 0.3, hip_flexors: 0, calves: 0.35 }, gear: [post, { kind: 'stilldisc', kg: 10 }] });
  },

  // Петля лежит на шее, проходит между ногами к стойке сзади
  's37': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, 0.01, 8), slant: 8 }), feet = { x: 0.23, z: 0, yaw: 12 }, h = V(0, 0.8, -0.2), post = { kind: 'post', x: 0, z: -1.05, r: 0.026, height: 0.75 };
    b.pitch = 66; b.spine = { flexion: FLAT }; b.neck = { flexion: -7 };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 0 });
    let l;
    for (let i = 0; i < 12; i++) { b.hipsAt(h); l = b.steps(feet); h.y -= (15 - l[0].knee) * 0.0015; h.z += (b.arch(feet) - 0.01 - b.com().z) * 0.9; }
    // лента обходит шею: сзади — у её основания, спереди — ниже; на каждом угле ложится на кожу
    const turn = b.turn(), up = V(0, 1, 0).applyQuaternion(turn), fore = V(0, 0, 1).applyQuaternion(turn), c = b.joint('neck_01').setX(0).addScaledVector(up, 0.012), dip = rad(24);
    const m = up.clone().multiplyScalar(Math.cos(dip)).addScaledVector(fore, Math.sin(dip)), f = fore.clone().multiplyScalar(Math.cos(dip)).addScaledVector(up, -Math.sin(dip)), P = b.surface(b.patch('collar', /^(neck|spine_0[345]|clavicle|scapula)/)), v = V(0, 0, 0);
    const dirAt = (a) => f.clone().multiplyScalar(Math.cos(rad(a))).add(V(-Math.sin(rad(a)), 0, 0)), rim = (a) => { const e = dirAt(a); let far = 0.05; for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(c); if (Math.abs(v.dot(m)) > 0.016) continue; const d = v.dot(e); if (d > 0 && d < 0.2 && v.addScaledVector(e, -d).addScaledVector(m, -v.dot(m)).length() < 0.02) far = Math.max(far, d); } return far + 0.004; };
    const chest = (q) => { const o = c.clone().addScaledVector(up, q).setX(-0.088); let far = -1; for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(o); if (Math.abs(v.x) < 0.02 && Math.abs(v.dot(up)) < 0.02) far = Math.max(far, v.dot(fore)); } return o.addScaledVector(fore, far + 0.005); };
    const angles = [180, 160, 140, 120, 100], radii = angles.map(rim), loop = angles.map((a, i) => c.clone().addScaledVector(dirAt(a), radii[i])), to = V(-post.r - 0.003, 0.17, post.z), F = chest(-0.16);
    // кисти держат обе ветви ленты у груди
    const p = chest(-0.24).addScaledVector(fore, 0.075), d = to.clone().sub(p).normalize(), pole = V(-1, 0, 0).addScaledVector(up, -0.8);
    b.aimAt('r', p.clone().add(V(-0.05, -0.05, 0.02)), pole, 0);
    let e; for (let i = 0; i < 3; i++) e = b.reach('r', (k) => [at(k.hold, p), along(k.dir, d), elbowTo(k, pole, 30)], { iters: 150, lim: { hand: [-45, 45] } });
    b.mirror('r', ['arm']);
    const half = [...loop.map((q) => [q, m]), [chest(-0.03), X], [chest(-0.09), X], [F, X], [p, X], [p.clone().lerp(to, 0.2), X], [p.clone().lerp(to, 0.8), Y], [to, Y], [V(-post.r * 0.75, to.y, post.z - post.r * 0.75), Y], [V(0, to.y, post.z - post.r - 0.003), Y]];
    const nums = (q) => q.toArray().map((x) => round(x)), pts = [...half.slice(1).reverse().map(([q, a]) => [flip(q), a === X ? X : flip(a)]), ...half].map(([q, a]) => [nums(q), nums(a)]);
    log(`колено ${l[0].knee.toFixed(0)}°, таз ${say(b.hips())}, шея ${say(c)}, лента от оси шеи ${radii.map(cm).join(' ')}, кисть ${say(p)}, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
    return hold(b, log, { at: { r: p }, levels: { hamstring: 1, gluteus_maximus: 0.9, lower_back: 0.6 }, gear: [post, { kind: 'sling', pts, width: 0.034, thick: 0.004 }] });
  },

  // Лёжа на каретке: спина и голова на подушке, валики у плеч, стопы на вертикальной платформе
  's454': (fig, log) => {
    const top = 0.62, width = 0.32, r = 0.0165, b = new Body(fig, { ...gripFor(fig, r, 8, log), slant: 8 }), tip = 78;
    b.spine = { flexion: [3, 3, 2, 1, 0] };
    for (const s of SIDES) { b.leg[s] = { thigh: { flexion: 90, abduction: 8 }, shin: { flexion: 90 }, foot: {}, toes: {} }; Object.assign(b.arm[s], { protraction: 2, elevation: -2 }); }
    b.lie({ top, width, sink: { hips: 0.014, back: 0.012, head: 0.004 }, tilt: 4 });
    const H = b.hips(), y = H.y + 0.1, set = (z) => { const l = b.step('r', { x: 0.15, z, y, yaw: 12, tip, pole: V(-0.2, 1, 0.1) }); b.mirror('r', ['leg']); return l.knee; };
    const z = atBend(set, 97, H.z + 0.2, H.z + 0.95), P = V(-0.29, top + 0.02, H.z - 0.02), lean = 72;
    holdOn(b, { p: P, axis: ray(lean).negate(), pole: V(-0.6, -1, -0.4) }, log);
    const T = b.surface(b.patch('shoulder', /^(clavicle|scapula|upper_arm|spine_0[45])/, (p) => p[0] < 0));
    let edge = Infinity; for (let i = 0; i < T.length; i += 3) if (Math.abs(T[i] + 0.16) < 0.05 && T[i + 1] > top + 0.02) edge = Math.min(edge, T[i + 2]);
    let crown = Infinity; const C = b.surface(b.patch('skull', /^head/)); for (let i = 2; i < C.length; i += 3) crown = Math.min(crown, C[i]);
    log(`таз ${say(H)}, колено ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, платформа z ${cm(z)}, верх плеч ${cm(edge)}, макушка ${cm(crown)}`);
    return hold(b, log, { at: { r: P }, levels: { quadriceps: 1, gluteus_maximus: 0.7, hamstring: 0.4, adductor_magnus: 0.35, soleus: 0.3 }, gear: [{ kind: 'liesled', top: round(top + b.hinge * Math.tan(rad(4))), width, thick: 0.07, tilt: 4, from: round(crown - 0.05), to: round(H.z + 0.12), roll: round(edge + 0.012), hand: [-P.x, round(P.y), round(P.z), lean], r, plate: [round(y), round(z)], tip }] });
  },

  // Покрышка поднята за ближний край: ладони снизу, грудь у протектора, толчок ногами
  's823': (fig, log) => {
    const b = new Body(fig), R = 0.56, W = 0.3, tilt = 38, far = 1.2, H = openHand(fig, { spread: 0, curl: [34, 30, 18] });
    dress(b, H);
    const u = V(0, Math.sin(rad(tilt)), -Math.cos(rad(tilt))), n = V(0, Math.cos(rad(tilt)), Math.sin(rad(tilt))), edge = V(0, 0, far).addScaledVector(u, 2 * R), c = V(0, 0, far).addScaledVector(u, R).addScaledVector(n, W / 2);
    b.pitch = 46; b.spine = { flexion: FLAT }; b.neck = { flexion: -9 }; for (const s of SIDES) Object.assign(b.arm[s], { protraction: 14, elevation: 0 });
    b.hipsAt(V(0, 0.68, edge.z - 0.46));
    const L = put(b, 'l', footAt(fig, { x: 0.15, z: edge.z - 0.62, yaw: 8 }, 10), V(0.2, 0, 1)), Rr = put(b, 'r', footAt(fig, { x: 0.15, z: edge.z - 1.05, yaw: 8 }, 44), V(-0.2, 0, 1));
    // ладонь под краем: чуть глубже кромки, пальцы вперёд
    const p = edge.clone().addScaledVector(n, -H.lift).addScaledVector(u, -0.02).setX(-0.2), dir = u.clone().negate().add(V(0.15, 0, 0)), pole = V(-0.7, -1, -0.4);
    b.aimAt('r', p, pole, 90);
    let e; for (let i = 0; i < 4; i++) e = planted(b, 'r', { p, q: H.turn(n.clone().negate(), dir), pole, wrist: -20, k: 60 });
    b.mirror('r', ['arm']);
    log(`край ${say(edge)}, ладонь ${say(p)}, запястье ${say(b.joint('hand_r'))}, доворот ${e.tilt.toFixed(0)}, ${b.text()}, плечи ${say(b.joint('upper_arm_r'))}, колени ${L.knee.toFixed(0)} ${Rr.knee.toFixed(0)}, не достаёт ${L.miss.toFixed(0)} ${Rr.miss.toFixed(0)}`);
    return hold(b, log, { levels: { quadriceps: 1, gluteus_maximus: 1, hamstring: 0.7, lower_back: 0.5, chest: 0.4, trapezius: 0.35, forearm: 0.35, calves: 0.4 }, gear: [{ kind: 'tyre', r: R, width: W, at: c.toArray().map((v) => round(v)), tilt }] });
  },

  // Сани: прямые руки на стойках, корпус наклонён, одна нога толкает сзади
  's699': (fig, log) => {
    const r = 0.021, b = new Body(fig, { ...gripFor(fig, r, 8, log), slant: 8 }), h = V(0, 0.71, 0), x = 0.21;
    b.pitch = 50; b.spine = { flexion: FLAT }; b.neck = { flexion: -10 }; for (const s of SIDES) Object.assign(b.arm[s], { protraction: 10, elevation: 0 });
    b.hipsAt(h);
    const L = put(b, 'l', footAt(fig, { x: 0.1, z: 0.06, yaw: 4 }, 16), V(0.1, 0, 1)), R = put(b, 'r', footAt(fig, { x: 0.1, z: -0.68, yaw: 4 }, 50), V(-0.05, -0.3, 1));
    const s = b.joint('upper_arm_r'), p = V(-x, s.y - 0.09, s.z + 0.572), pole = V(-0.6, -1, 0), tilt = V(0, -1, 0);
    b.aimAt('r', p.clone().add(V(-0.02, 0, -0.1)), pole, 0);
    let e; for (let i = 0; i < 4; i++) e = b.reach('r', (k) => [at(k.hold, p), along(k.dir, tilt), elbowTo(k, pole, 30)], { iters: 150, lim: { hand: [-35, 35] } });
    b.mirror('r', ['arm']);
    log(`колени ${L.knee.toFixed(0)} ${R.knee.toFixed(0)}, не достаёт ${R.miss.toFixed(0)}, плечи ${say(s)}, стойка ${say(p)}, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
    return hold(b, log, { at: { r: p }, levels: { quadriceps: 1, gluteus_maximus: 1, hamstring: 0.7, calves: 0.7, chest: 0.3, triceps: 0.35, abs: 0.3 }, gear: [{ kind: 'pushsled', x, z: round(p.z), r, high: round(p.y + 0.14), plates: 4 }] });
  },

  // Йок: перекладина на спине, кисти на боковых стойках, короткий шаг
  's876': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), rp = 0.026, w = 0.56;
    b.spine = { flexion: FLAT }; b.neck = { flexion: -2 }; b.hipsAt(V(0, 0.85, 0)); b.pitch = 9;
    const bar = barOnBack(b, { half: 0.3, r: 0.03, protraction: -6 }, log), load = 1.4;
    b.grasp({ ...gripFor(fig, rp, 8), slant: 8 });
    const f = { z: 0.2 }, q = { z: -0.2 };
    let L, R;
    b.pelvis = { rotation: -4 }; b.spine.rotation = 0.8;
    for (let i = 0; i < 8; i++) { L = b.step('l', { x: 0.1, z: f.z, yaw: 6 }); R = put(b, 'r', footAt(fig, { x: 0.1, z: q.z, yaw: 6 }, 24)); b.shift.y -= (22 - L.knee) * 0.0012; b.shift.z += 0.09 - b.com([[load, bar()]]).z; }
    L = b.step('l', { x: 0.1, z: f.z, yaw: 6 }); R = put(b, 'r', footAt(fig, { x: 0.1, z: q.z, yaw: 6 }, 24));
    const c = bar(), errs = SIDES.map((s) => { const k = sign(s), p = V(k * w, b.joint('upper_arm_r').y - 0.17, c.z), pole = V(k * 0.5, -1, -0.5); b.aimAt(s, p.clone().add(V(-k * 0.05, 0, 0.05)), pole, 0); let e; for (let i = 0; i < 4; i++) e = b.reach(s, (h) => [at(h.hold, p), along(h.dir, Y.clone().negate()), elbowTo(h, pole, 30)], { iters: 150, lim: { hand: [-35, 40] } }); return e.error.toFixed(1); });
    log(`перекладина ${say(c)}, колени ${L.knee.toFixed(0)} ${R.knee.toFixed(0)}, руки ${errs.join(' ')}, ${b.text()}`);
    return hold(b, log, { levels: { quadriceps: 1, gluteus_maximus: 0.8, gluteus_medius: 0.5, hamstring: 0.5, erector_spinae: 0.6, abs: 0.5, trapezius: 0.5, calves: 0.5 }, gear: [{ kind: 'yokeframe', y: round(c.y), z: round(c.z), x: w, r: 0.03, post: rp, lift: 0.05, plates: [20, 20] }] });
  },

  // Сгибание стоя: левая нога стоит, правая тянет валик к ягодице
  's974': (fig, log) => {
    const r = 0.0155, b = new Body(fig, { ...gripFor(fig, r, 8, log), slant: 8 }), foot = { x: 0.1, z: 0, yaw: 5 };
    b.pitch = 14; b.spine = { flexion: FLAT }; b.neck = { flexion: -4 };
    b.hipsAt(V(0, 0.876, -0.05));
    b.leg.r = { thigh: { flexion: 12, abduction: 1 }, shin: { flexion: 100 }, foot: { dorsiflexion: 8 }, toes: {} };
    const l = b.step('l', foot), k = b.joint('shin_r'), roll = rollerOn(b, { at: 0.31, r: 0.05, press: 0.01, front: false });
    const T = b.surface(b.patch('front', /^thigh/)), S = b.surface(b.patch('belly', /^(spine|pelvis)/)), most = (P, y, half) => { let z = -Infinity; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - y) < half) z = Math.max(z, P[i + 2]); return z; };
    const thigh = [k.y + 0.13, most(T, k.y + 0.13, 0.07)], belly = [1.13, most(S, 1.13, 0.1)];
    const s = b.joint('upper_arm_r'), p = V(-0.22, s.y - 0.27, s.z + 0.35), pole = V(-0.6, -1, -0.3), lean = 55;
    holdOn(b, { p, axis: ray(lean).negate(), pole }, log);
    log(`левое колено ${l.knee.toFixed(0)}, правое ${say(k)}, валик ${say(roll.c)}, бедро спереди ${thigh.map(cm).join(' ')}, живот ${belly.map(cm).join(' ')}, рукоять ${say(p)}, стопа ${say(b.joint('foot_r'))}`);
    return hold(b, log, { at: { r: p }, levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.4, 'gastrocnemius_lateral@r': 0.4 }, gear: [{ kind: 'stillstandcurl', knee: [round(k.x), round(k.y), round(k.z)], roll: [round(roll.c.y), round(roll.c.z)], rr: 0.05, thigh: thigh.map((v) => round(v)), belly: belly.map((v) => round(v)), hand: [-p.x, round(p.y), round(p.z), lean], r }] });
  },

  // Мостик, пятки на скользящих дисках уезжают от таза
  's1510': (fig, log) => {
    const b = new Body(fig), M = 0.012, disc = 0.012, H = openHand(fig, { spread: 3 });
    dress(b, H); for (const s of SIDES) Object.assign(b.arm[s], { protraction: -2, elevation: -4 });
    const back = b.patch('upper', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.05), nape = b.patch('nape', /^(head|neck)/, (p, n) => n[2] < -0.1), arm = b.patch('elbow', /^(forearm|radius)(_ease\d)?_r/);
    const p = V(-0.29, M + H.lift, 0.47), q = H.turn(Y, V(0.06, 0, 1)), pole = V(-1, -0.2, 0);
    let l, z = 0.95, e, first = true;
    for (let i = 0; i < 8; i++) {
      b.pitch = -90 - 19; b.spine = { flexion: [0, 0, 0, 2, 3] }; b.shift.set(0, 0, 0);
      b.shift.y = M - 0.004 - b.gap(back, Y, 0);
      let lo = -20, hi = 25; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; b.neck.flexion = m; if (b.gap(nape, Y, M) + 0.003 > 0) hi = m; else lo = m; }
      b.shift.z -= b.joint('upper_arm_r').z;
      l = SIDES.map((s) => { const f = b.heelOn(s, { x: 0.12, z, y: disc, up: 24, yaw: 5 }); return b.legTo(s, { ...f, pole: V(0, 1, 0.3) }); });
      z += (l[0].knee - 62) * 0.004;
      if (first) { b.aimAt('r', p, pole, -80); first = false; }
      e = planted(b, 'r', { p, q, pole, rest: (h) => Math.min(0, b.gap(arm, Y, M, h.world) + 0.003) * 1500 });
      b.mirror('r', ['arm']);
    }
    log(`колени ${l[0].knee.toFixed(0)}°, таз ${say(b.hips())}, колено ${say(b.joint('shin_r'))}, пятки z ${cm(z)}, кисть довёрнута на ${e.tilt.toFixed(0)}`);
    return hold(b, log, { levels: { hamstring: 1, gluteal: 0.7, calves: 0.4, erector_spinae: 0.3 }, gear: [{ kind: 'mat', width: 0.78, length: 1.15, thick: M, z: 0.13 }, { kind: 'gliders', x: 0.12, z: round(z + 0.02), r: 0.095, thick: disc }] });
  },
};
