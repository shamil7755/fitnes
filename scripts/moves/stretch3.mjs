// Растяжка ног: икры у опоры, наклоны, выпады, махи. t = 0 — самое сильное растяжение.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './lib/kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo, spin, xyz } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { ankles, breath, hipHeight, hold, lowest as under } from './lib/stretch-pose.mjs';
import { poise } from './lib/calves-raise.mjs';
import { course } from './lib/lunge-kit.mjs';
import { clasp } from './lib/bands-clasp.mjs';
import { strap } from './lib/bands-ring.mjs';
import { kneeling } from './lib/base.mjs';
import { lay, touch } from './lib/stretch-touch.mjs';
import { together } from './lib/asana-pose.mjs';
import { apart, stance, squatting, tell } from './lib/squat-body.mjs';
import { lowest as sole } from './lib/kick-foot.mjs';

/** Смесь двух поз: [начало, растяжение] → число или список для u. */
const mix = (a, u) => (Array.isArray(a[0]) ? a[0].map((v, i) => lerp(v, a[1][i], u)) : lerp(a[0], a[1], u));
const CHAIR = { kind: 'stretchchair', height: 0.94, half: 0.225, r: 0.016 };
/** Насколько голень наклонена вперёд, если стопа стоит целиком: сгиб голеностопа, °. */
const shinLean = (b, s) => { const k = b.joint('shin_' + s).sub(b.joint('foot_' + s)); return deg(Math.atan2(k.z, k.y)); };

/** Обе кисти на спинке стула перед человеком: сверху, локти вниз и чуть наружу. */
function chairHands(b, z, half = 0.14) {
  const p = V(-half, CHAIR.height, z), pole = V(-0.45, -1, -0.35), lim = { hand: [-45, 45] };
  const go = (iters) => { const r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, X.clone().negate()), elbowTo(h, pole, 120)], { wrist: -8, iters, lim }); b.mirror('r', ['arm']); return r; };
  b.aimAt('r', p.clone().add(V(0, 0.03, -0.07)), pole, -90);
  return { p, go };
}

/**
 * Растяжка икры сзади стоящей ноги (правой): стопы стоят на месте, таз ведёт z, колено правой согнуто на knee.
 * T — пары [начало, растяжение]; hands(b) ставит руки и возвращает { go(iters), p }.
 */
function calf(fig, log, { feet, T, hands, levels, gear, grip }) {
  const b = new Body(fig, grip), A = ankles(b, feet);
  const body = (u, t) => {
    const air = -0.4 * breath(t);
    b.pitch = mix(T.pitch, u); b.pelvis = { flexion: mix(T.pelvis ?? [0, 0], u) };
    b.spine = { flexion: [...mix(T.spine ?? [[0, 0, 0], [0, 0, 0]], u), air, air] }; b.neck = { flexion: mix(T.neck, u) };
    b.hipsAt(V(0, 0.8, mix(T.z, u)));
    hipHeight(b, 'r', A.r, mix(T.knee, u));
    return b.steps(feet);
  };
  body(1, 0);
  const H = hands(b);
  H.go(150);
  const res = cycle(b, log, { rhythm: hold(), pose: (u, t) => { body(u, t); H.go(30); return H.rail ? { at: { r: H.p } } : {}; }, levels, gear: () => gear });
  for (const u of [1, 0.5, 0]) { const legs = body(u, 0), r = H.go(60), h = b.hand('r'); log(`u ${u}: таз ${xyz(b.hips())}, колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, не достаёт ${legs.map((l) => l.miss.toFixed(0)).join(' ')} мм, голень ${shinLean(b, 'r').toFixed(0)} и ${shinLean(b, 'l').toFixed(0)}°, тяжесть ${xyz(b.com())}, плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)}, ошибка ${r.error.toFixed(1)}, доворот ${(r.tilt ?? 0).toFixed(0)}°, ${b.text()}`); }
  return res;
}
/** Ладони на стене. */
const wallHands = (fig, log, b, p0, pole = V(-0.15, -1, -0.15), dir = V(0.2, 1, 0)) => {
  const H = openHand(fig, { spread: 4 }, log), q = H.turn(Z.clone().negate(), dir), p = p0.clone().add(V(0, 0, -H.lift));
  dress(b, H);
  b.aimAt('r', p, pole, -80);
  return { p, go: (iters) => { const r = planted(b, 'r', { p, q, pole }, { iters }); b.mirror('r', ['arm']); return r; } };
};
const CALF = { 'gastrocnemius_medial@r': 1, 'gastrocnemius_lateral@r': 1, 'soleus@r': 0.6 }, SOLEUS = { 'soleus@r': 1, 'gastrocnemius_medial@r': 0.4, 'gastrocnemius_lateral@r': 0.4 };


/** Свободная кисть: пальцы чуть согнуты. */
const LOOSE = {
  ...Object.fromEntries([['index', 14, 22], ['middle', 19, 26], ['ring', 23, 28], ['little', 26, 28]].flatMap(([f, a, c], i) => [[f + '_01', { flexion: a, spread: -1 - i }], [f + '_02', { flexion: c }], [f + '_03', { flexion: c / 2 }]])),
  thumb_01: { flexion: 4, abduction: 10, rotation: 8 }, thumb_02: { flexion: 12 }, thumb_03: { flexion: 14 },
};
/** Мах туда и обратно без остановок, как маятник: 1 — нога впереди (или в стороне), 0 — в другом конце. */
const SWING = (() => { const r = course([{ id: 'down', dur: 1.2 }, { id: 'up', dur: 1.2 }]); return { ...r, u: (t) => 0.5 + 0.5 * Math.cos((2 * Math.PI * t) / r.total) }; })();

/**
 * Махи правой ногой стоя на левой; левая рука держится за спинку стула сбоку.
 * leg(u, c) — углы правой ноги, trunk(u) — корпус, free(u) — углы правой руки; c — насколько сильнее согнута нога у отвеса (u0), чтобы стопа прошла над полом.
 */
function swinging(fig, log, { leg, trunk, free, levels, u0 }) {
  const slant = 8, b = new Body(fig), G = gripFor(fig, CHAIR.r, slant, log), foot = { x: 0.075, z: 0, yaw: 6 }, rail = V(0.43, CHAIR.height, 0.07), A = ankles(b, { l: foot });
  b.grasp({ ...G, slant }, ['l']);
  b.fingers.r = LOOSE;
  const over = V(foot.x, 0, b.arch(foot));
  let lift = 0;
  const raw = (u) => {
    trunk(b, u);
    b.leg.r = leg(u, lift * Math.max(0, 1 - ((u - u0) / 0.42) ** 2) ** 2);
    b.setArm('r', free(u));
    let L;
    for (let i = 0; i < 5; i++) { hipHeight(b, 'l', A.l, 5); L = b.step('l', foot); const c = b.com(); b.shift.x += over.x - c.x; b.shift.z += over.z - c.z; }
    return L;
  };
  // таз почти стоит на месте: за опору держится рука, поэтому центр тяжести может чуть гулять
  b.hipsAt(V(0.05, 0.87, 0));
  const spots = [0, 1].map((u) => { raw(u); return b.shift.clone(); }), rest = spots[0].clone().lerp(spots[1], 0.5);
  const body = (u) => { raw(u); b.shift.x = lerp(rest.x, b.shift.x, 0.35); b.shift.z = lerp(rest.z, b.shift.z, 0.35); hipHeight(b, 'l', A.l, 5); return b.step('l', foot); };
  // стопа проходит в 1,5 см над полом
  for (let i = 0, a = 0, c = 3; i < 10; i++) { lift = (a + c) / 2; const low = Math.min(...[-0.1, 0, 0.1].map((d) => { body(u0 + d); return sole(b, 'r'); })); if (low < 0.015) a = lift; else c = lift; }
  log(`у отвеса нога согнута сильнее в ${lift.toFixed(2)} раза`);
  const pole = V(0.9, -0.3, -0.7), hold = (iters) => b.reach('l', (h) => [at(h.hold, rail), along(h.dir, Z.clone().negate()), elbowTo(h, pole, 60)], { iters, lim: { hand: [-40, 40] } });
  body(0.5);
  b.aimAt('l', rail.clone().add(V(-0.03, 0.08, -0.02)), pole, 0);
  hold(200);
  const res = cycle(b, log, { rhythm: SWING, grips: '', pose: (u) => { body(u); hold(30); return { at: { l: rail } }; }, levels, gear: () => [{ ...CHAIR, x: rail.x, z: rail.z, turn: 90 }] });
  for (const u of [1, 0.75, 0.5, 0.35, 0.2, 0]) { const l = body(u), r = hold(60), c = b.com(); log(`u ${u}: таз ${xyz(b.hips())}, опорное колено ${l.knee.toFixed(0)}°, между ногами ${apart(b, b.patch('low r', /^(shin|foot|toes)(_ease\d)?_r$/), b.patch('low l', /^(shin|foot|toes)(_ease\d)?_l$/)).gap.toFixed(0)} мм, стопа ${xyz(b.joint('foot_r'))}, до пола ${cm(sole(b, 'r'))} см, тяжесть от стопы ${cm(c.x - over.x)} ${cm(c.z - over.z)} см, рука: ошибка ${r.error.toFixed(1)}, ${b.text('l')}`); }
  return res;
}

export const moves = {
  // Руки на спинке стула, правая нога сзади прямая, пятка на полу; таз идёт вперёд
  'standing-calf-stretch': (fig, log) => {
    const slant = 8, z = 0.42;
    return calf(fig, log, {
      grip: { ...gripFor(fig, CHAIR.r, slant, log), slant }, feet: { r: { x: 0.095, z: -0.5, yaw: 2 }, l: { x: 0.095, z: 0.1, yaw: 3 } },
      T: { pitch: [20, 17], pelvis: [3, -3], spine: [[-1, -1, 0], [1, 1, 0]], neck: [-5, -4], z: [-0.2, -0.105], knee: [18, 3] },
      hands: (b) => ({ ...chairHands(b, z), rail: true }), levels: CALF, gear: [{ ...CHAIR, x: 0, z }],
    });
  },
  // То же место, но обе ноги согнуты, шаг короче, корпус прямой: тянется низ голени
  'soleus-stretch-standing': (fig, log) => {
    const slant = 8, z = 0.27;
    return calf(fig, log, {
      grip: { ...gripFor(fig, CHAIR.r, slant, log), slant }, feet: { r: { x: 0.095, z: -0.32, yaw: 2 }, l: { x: 0.095, z: 0, yaw: 3 } },
      T: { pitch: [7, 11], pelvis: [0, -3], neck: [-2, -3], z: [-0.16, -0.165], knee: [14, 47] },
      hands: (b) => ({ ...chairHands(b, z), rail: true }), levels: SOLEUS, gear: [{ ...CHAIR, x: 0, z }],
    });
  },
  // У стены: стопы почти рядом, одна чуть впереди, оба колена согнуты, пятки на полу
  'soleus-stretch': (fig, log) => calf(fig, log, {
    feet: { r: { x: 0.09, z: -0.12, yaw: 2 }, l: { x: 0.09, z: 0.08, yaw: 3 } },
    T: { pitch: [6, 10], pelvis: [0, -3], neck: [-2, -3], z: [-0.02, -0.03], knee: [8, 56] },
    hands: (b) => wallHands(fig, log, b, V(-0.2, 1.31, 0.42)), levels: SOLEUS, gear: [{ kind: 'wall', z: 0.42, width: 1.05, height: 1.78 }],
  }),
  // Носки на подставке, пятки свисают и опускаются ниже её края; ладони на стене
  'step-calf-stretch': (fig, log) => {
    const b = new Body(fig), BLOCK = { kind: 'calfblock', y: 0.1, z: 0, width: 0.62, deep: 0.3 }, W = { kind: 'wall', z: 0.41, width: 1.05, height: 1.9 }, place = { x: 0.1, z: 0.004, y: BLOCK.y, yaw: 5 };
    const body = (u, t) => {
      const air = -0.4 * breath(t);
      b.pitch = mix([3, 6], u); b.pelvis = { flexion: mix([0, -2], u) }; b.spine = { flexion: [0, 0, 0, air, air] }; b.neck = { flexion: mix([-1, -2], u) };
      return poise(b, place, mix([2, -24], u), { knee: 4, over: mix([0.004, 0.012], u) });
    };
    body(1, 0);
    const H = wallHands(fig, log, b, V(-0.21, 1.43, W.z));
    H.go(150);
    const res = cycle(b, log, { rhythm: hold(), pose: (u, t) => { body(u, t); H.go(30); }, levels: { gastrocnemius_medial: 1, gastrocnemius_lateral: 1, soleus: 0.6 }, gear: () => [BLOCK, W] });
    for (const u of [1, 0]) { const l = body(u, 0), r = H.go(60); log(`u ${u}: колено ${l.knee.toFixed(0)}°, таз ${xyz(b.hips())}, пятка ${cm(fig.anchor(b.world(), 'heel_r').y)} см, тяжесть ${xyz(b.com())}, плечо ${xyz(b.joint('upper_arm_r'))}, ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text()}`); }
    return res;
  },
  // Прямая нога идёт вперёд и назад рядом со стулом
  'leg-swings-front': (fig, log) => swinging(fig, log, {
    u0: 0.33,
    trunk: (b, u) => { b.pitch = mix([10, -3], u); b.pelvis = { flexion: mix([4, -8], u), side_bend: 3 }; b.spine = { flexion: mix([[-3, -2, -1, 0, 0], [3, 3, 2, 1, 1]], u), side_bend: [-1, -1, -1, 0, 0] }; b.neck = { flexion: mix([-3, 1], u) }; },
    leg: (u, c) => ({ thigh: { flexion: mix([-30, 78], u) + 4 * c, abduction: 3, rotation: 3 }, shin: { flexion: 7 + 13 * c }, foot: { dorsiflexion: mix([-12, 2], u) + 8 * c }, toes: {} }),
    free: (u) => ({ flexion: mix([24, -20], u), abduction: 14, rotation: 0, elbow: mix([26, 14], u), supination: -78 }),
    levels: { 'hamstring@r': 1, 'gluteus_maximus@r': 0.5, 'iliacus@r': 0.5, 'psoas_major@r': 0.5, 'rectus_femoris@r': 0.5, 'gluteus_medius@l': 0.35 },
  }),
  // Прямая нога идёт в сторону и обратно, перед опорной
  'leg-swings-side': (fig, log) => swinging(fig, log, {
    u0: 0.3,
    trunk: (b, u) => { b.pitch = 2; b.roll = mix([-1, 5], u); b.pelvis = { flexion: 0, side_bend: mix([0, 3], u) }; b.spine = { flexion: 0, side_bend: mix([[0, 0, 0, 0, 0], [-1, -1, -1, -1, 0]], u) }; b.neck = { flexion: 0, side_bend: mix([0, -1], u) }; },
    leg: (u, c) => ({ thigh: { flexion: mix([22, 6], u) + 3 * c, abduction: mix([-17, 44], u), rotation: 4 }, shin: { flexion: 6 + 9 * c }, foot: { dorsiflexion: 4 + 4 * c }, toes: {} }),
    free: (u) => ({ flexion: 8, abduction: mix([42, 62], u), rotation: 0, elbow: 22, supination: -80 }),
    levels: { 'adductor_longus@r': 1, 'adductor_brevis@r': 1, 'adductor_magnus@r': 1, 'gracilis@r': 1, 'pectineus@r': 0.8, 'gluteus_medius@r': 0.6, 'gluteus_minimus@r': 0.6, 'gluteus_medius@l': 0.35 },
  }),
  // Ноги прямые, корпус и руки свободно свисают вниз
  'standing-toe-touch': (fig, log) => {
    const b = new Body(fig), feet = { x: 0.1, z: 0, yaw: 5 }, A = ankles(b, { r: feet }), over = b.arch(feet), hand = b.patch('hand', /^(hand|index|middle|ring|little|thumb)\w*_r$/);
    let deep = 90;
    b.fingers.r = b.fingers.l = LOOSE;
    const body = (u, t) => {
      const air = 0.7 * breath(t);
      b.pitch = mix([0, deep], u);
      b.spine = { flexion: mix([[0, 0, 0, 0, 0], [9, 10, 10, 9, 7]], u).map((v, i) => v - (i > 1 ? air : 0)) }; b.neck = { flexion: mix([[0, 0, 0], [9, 9, 7]], u) };
      Object.assign(b.arm.r, { protraction: mix([0, 10], u), elevation: mix([0, 6], u) });
      // руки висят отвесно от плеч
      const d = V(mix([-0.16, -0.02], u), -1, mix([-0.07, 0.03], u)).normalize(), m = V(mix([0.25, 0.1], u), 0, 1);
      for (let i = 0; i < 4; i++) { b.aim('r', { u: d, m, bend: mix([15, 12], u), twist: mix([4, 0], u) }); Object.assign(b.arm.r, { hand: 4, deviation: 0 }); b.mirror('r', ['arm']); hipHeight(b, 'r', A.r, mix([4, 7], u)); b.steps(feet); b.shift.z += (over - b.com().z) * 1.25; }
      hipHeight(b, 'r', A.r, mix([4, 7], u));
      const l = b.steps(feet);
      return l;
    };
    b.hipsAt(V(0, 0.86, 0));
    // кончики пальцев — у самого пола
    for (let i = 0, a = 70, c = 105; i < 12; i++) { deep = (a + c) / 2; body(1, 0); if (b.gap(hand, Y, 0) > 0.008) a = deep; else c = deep; }
    log(`наклон ${deep.toFixed(1)}°`);
    const res = cycle(b, log, { rhythm: hold(2.4), pose: (u, t) => { body(u, t); }, levels: { hamstring: 1, calves: 0.45, gluteus_maximus: 0.45, lower_back: 0.5 }, gear: () => [] });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = body(u, 0); log(`u ${u}: колени ${l[0].knee.toFixed(0)}°, таз ${xyz(b.hips())}, голова ${xyz(b.joint('head'))}, пальцы рук до пола ${cm(b.gap(hand, Y, 0))} см, кисть ${xyz(b.joint('hand_r'))}, тяжесть ${cm(b.com().z - over)}`); }
    return res;
  },
  // Сидя, прямые ноги разведены; наклон от таза, ладони скользят по полу вперёд
  'wide-seated-fold': (fig, log) => {
    const b = new Body(fig), M = { kind: 'mat', width: 1.5, length: 1.2, thick: 0.012, z: 0.38 }, F = M.thick, H = openHand(fig, { spread: 4 }, log), OUT = 38;
    dress(b, H);
    const butt = b.patch('butt', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.68 && p[1] < 1.0 && p[2] < 0.08), calfs = b.patch('calf', /^shin(_ease\d)?_r$/), v = V(0, 0, 0);
    // стопа стоит на пятке, носок вверх
    const w0 = fig.pose({}).world, a0 = fig.joint(w0, 'foot_r'), t0 = fig.joint(w0, 'toes_r'), q = spin(Y, -OUT).multiply(spin(X, -90 + 10)).multiply(spin(Y, deg(Math.atan2(a0.x - t0.x, t0.z - a0.z))));
    let low = Infinity;
    for (const i of b.patch('foot', /^(foot|toes)_r$/).ids) low = Math.min(low, v.fromArray(fig.rest.P, i * 3).sub(a0).applyQuaternion(q).y);
    const ankle = V(0, F - 0.003 - low, 0), pole = V(0, 1, 0), dir = V(-Math.sin(rad(OUT)), 0, Math.cos(rad(OUT)));
    const legs = () => { const l = b.legTo('r', { p: ankle, q, pole }); b.mirror('r', ['leg']); return l; };
    const shape = (u, t = 9) => {
      const air = 0.6 * breath(t);
      b.pitch = mix([27, 45], u); b.spine = { flexion: mix([[3, 4, 4, 3, 2], [5, 7, 8, 8, 6]], u).map((k, i) => k - (i > 1 ? air : 0)) }; b.neck = { flexion: mix([0, -2], u) };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: mix([4, 12], u), elevation: mix([0, 6], u) });
    };
    let y = 0.1;
    const body = (u, t) => { shape(u, t); for (let i = 0; i < 3; i++) { b.hipsAt(V(0, y, 0)); legs(); y += F - 0.004 - b.gap(butt, Y, 0); } b.hipsAt(V(0, y, 0)); return legs(); };
    // пятки — так далеко, чтобы икры только касались коврика
    shape(1); b.hipsAt(V(0, y, 0));
    for (let i = 0; i < 4; i++) { const h = b.joint('thigh_r'); let a = 0.78, c = 0.82; for (let j = 0; j < 20; j++) { const m = (a + c) / 2; ankle.x = h.x + dir.x * m; ankle.z = h.z + dir.z * m; legs(); if (b.gap(calfs, Y, F) + 0.004 > 0) a = m; else c = m; } body(1); }
    const palm = (u) => V(-0.17, F + H.lift - 0.002, mix([0.4, 0.74], u)), turn = (u) => H.turn(Y, V(mix([0, 0.12], u), 0, 1)), elbow = V(-0.35, 0.3, -0.9);
    const arms = (u, iters) => { const r = planted(b, 'r', { p: palm(u), q: turn(u), pole: elbow, wrist: -70 }, { iters }); b.mirror('r', ['arm']); return r; };
    body(1); b.aimAt('r', palm(1), elbow, -120); arms(1, 150);
    const say = (u) => { const l = body(u), r = arms(u, 60); log(`u ${u}: таз ${xyz(b.hips())}, колено ${l.knee.toFixed(1)}°, икра до коврика ${cm(b.gap(calfs, Y, F))}, плечо ${xyz(b.joint('upper_arm_r'))}, голова ${xyz(b.joint('head'))}, ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, не достаёт ${(b.joint('hand_r').distanceTo(palm(u)) * 1000).toFixed(1)} мм, ${b.text()}`); };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) say(u);
    return cycle(b, log, { rhythm: hold(2), pose: (u, t) => { body(u, t); arms(u, 30); }, levels: { hamstring: 1, adductor_longus: 0.8, adductor_magnus: 0.8, gracilis: 0.8, lower_back: 0.4 }, gear: () => [M] });
  },
  // Сидя, правая нога прямая; лента под носком, руки тянут его на себя
  'seated-calf-stretch': (fig, log) => {
    const slant = 8, b = new Body(fig, { ...gripFor(fig, 0.009, slant, log), slant }), M = { kind: 'mat', width: 0.7, length: 1.75, thick: 0.012, z: 0.32 }, F = M.thick;
    const butt = b.patch('butt', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.68 && p[1] < 1.0 && p[2] < 0.08), calfs = { r: b.patch('calf r', /^shin(_ease\d)?_r$/), l: b.patch('calf l', /^shin(_ease\d)?_l$/) }, X0 = 0.075;
    // место ленты: подошва под подушечками пальцев, в осях стопы
    const w0 = fig.pose({}).world, T = fig.joint(w0, 'toes_r'), A0 = fig.joint(w0, 'foot_r'), low = under(fig, new THREE.Quaternion()), yaw0 = deg(Math.atan2(A0.x - T.x, T.z - A0.z)), inv = w0[b.id('foot_r')].clone().invert();
    const pad = new THREE.Matrix4().makeRotationFromQuaternion(spin(Y, -yaw0)).setPosition(T.x, A0.y + low - 0.004, T.z - 0.004).premultiply(inv);
    const ball = (w = b.world()) => { const p = V(0, 0, 0), q = new THREE.Quaternion(); w[b.id('foot_r')].clone().multiply(pad).decompose(p, q, V(0, 0, 0)); return [...p.toArray(), ...q.toArray()].map((k) => round(k, 1e5)); };
    let zr = 0.8, zl = 0.8, y = 0.1;
    // голеностоп стоит на месте, стопа поворачивается вокруг него
    const heel = (s, up) => { const h = b.heelOn(s, { x: s === 'r' ? X0 : 0.2, z: 0, y: F, yaw: s === 'r' ? 0 : 14, up, sink: 0.004 }); h.p.z = s === 'r' ? zr : zl; return h; };
    const legs = (u) => ['r', 'l'].map((s) => b.legTo(s, { ...heel(s, s === 'r' ? mix([66, 108], u) : 74), pole: V(s === 'r' ? 0 : 0.2, 1, 0) }));
    const body = (u, t = 9) => {
      const air = -0.4 * breath(t);
      b.pitch = mix([-1, -7], u); b.spine = { flexion: [...mix([[1, 1, 2], [1, 1, 1]], u), 1 + air, 1 + air] }; b.neck = { flexion: mix([3, 4], u) };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: mix([10, -8], u), elevation: -2 });
      for (let i = 0; i < 3; i++) { b.hipsAt(V(0, y, 0)); legs(u); y += F - 0.004 - b.gap(butt, Y, 0); }
      b.hipsAt(V(0, y, 0));
      return legs(u);
    };
    // пятка — так далеко, чтобы в растяжке колено осталось почти прямым
    for (let i = 0; i < 3; i++) for (const s of SIDES) { let a = 0.7, c = 0.86; for (let j = 0; j < 14; j++) { const m = (a + c) / 2; if (s === 'r') zr = m; else zl = m; if (legs(1), b.gap(calfs[s], Y, F) > -0.004) a = m; else c = m; } body(1); }
    const hands = (u) => V(-X0 - 0.11, mix([0.3, 0.36], u), mix([0.42, 0.27], u)), dir = (u) => V(0.05, -1, mix([-0.55, -0.25], u)).normalize(), pole = V(-0.25, -0.6, -1);
    const arms = (u, iters) => SIDES.map((s) => { const p = hands(u), k = s === 'r' ? p : V(-X0 + 0.11, p.y, p.z), g = dir(u), d = s === 'r' ? g : V(-g.x, g.y, g.z), o = s === 'r' ? pole : V(-pole.x, pole.y, pole.z); return { k, ...b.reach(s, (h) => [at(h.hold, k), along(h.dir, d, 30), elbowTo(h, o, 60)], { iters, wrist: -6, lim: { hand: [-35, 30] } }) }; });
    body(1);
    for (const s of SIDES) { const p = hands(1); b.aimAt(s, V(s === 'r' ? p.x : -X0 + 0.11, p.y + 0.03, p.z - 0.07), s === 'r' ? pole : V(-pole.x, pole.y, pole.z), 0); }
    arms(1, 200);
    for (const u of [1, 0.5, 0]) { const l = body(u), r = arms(u, 80); log(`u ${u}: таз ${xyz(b.hips())}, колени ${l.map((k) => k.knee.toFixed(0)).join(' и ')}°, не достаёт ${l.map((k) => k.miss.toFixed(0)).join(' ')}, икра до коврика ${cm(b.gap(calfs.r, Y, F))}, носок ${xyz(b.joint('toes_r'))}, плечо ${xyz(b.joint('upper_arm_r'))}, ошибки ${r.map((k) => k.error.toFixed(1)).join(' ')}, ${b.text()} | ${b.text('l')}`); }
    const over = [{ fist: 'r' }, { track: 'sole', half: 0.052 }, { fist: 'l' }], band = strap('sole', over, { width: 0.055, thick: 0.004, loop: false, tight: 1.12 });
    return cycle(b, log, {
      rhythm: hold(1.5), grips: 'rl', pose: (u, t) => { body(u, t); const [r, l] = arms(u, 30); return { at: { r: r.k, l: l.k }, tracks: { sole: ball() } }; },
      levels: { 'gastrocnemius_medial@r': 1, 'gastrocnemius_lateral@r': 1, 'soleus@r': 0.7, 'hamstring@r': 0.35 }, gear: (_, tracks) => [M, band.gear(tracks, log)],
    });
  },
  // Глубокий присед, носки наружу: локти изнутри разводят колени, ладони сложены перед грудью
  'deep-sumo-squat-stretch': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: -4 }, log), Q = { x: 0.32, yaw: 46, wide: [48, 50] };
    dress(b, H);
    const spread = (u) => stance({ x: Q.x, yaw: Q.yaw, knee: mix(Q.wide, 1 - u) });
    b.spine = { flexion: [3, 3, 3, 2, 1] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: 0 });
    b.hipsAt(V(0, 0.45, 0)); b.steps(spread(0));
    // u у приседа: 0 — внизу, 1 — наверху
    const squat = squatting(b, { feet: spread, lean: [31, 27], knee: [135, 92], neck: [-9, -7], extra: (u) => { b.spine = { flexion: mix([[3, 3, 2, 1, 1], [3, 3, 3, 2, 1]], 1 - u) }; } });
    const legs = b.patch('leg', /^(thigh|shin)(_ease\d)?_r$/), arm = b.patch('arm', /^(upper_arm|forearm)(_ease\d)?_r$/);
    const hands = (u, iters) => together(b, H, { y: -0.12, z: 0.26, tilt: 8, pole: V(-0.7, -1, 0.15), wrist: -40 }, iters ? { iters } : {});
    squat(0);
    b.aimAt('r', b.joint('upper_arm_r').add(V(0.14, -0.15, 0.24)), V(-1, -0.7, 0.2), 0);
    hands(1);
    // колени разведены ровно настолько, чтобы локти упирались в них изнутри
    for (let i = 0, a = 28, c = 72; i < 10; i++) { Q.wide[1] = (a + c) / 2; squat(0); hands(1); const g = apart(b, arm, legs).gap; if (i === 9) log(`колени наружу на ${Q.wide[1].toFixed(1)}°, локоть до ноги ${g.toFixed(1)} мм`); if (g < -6) a = Q.wide[1]; else c = Q.wide[1]; }
    const body = (u, t) => { const air = 0.4 * breath(t); squat(1 - u); if (air) b.spine.flexion = b.spine.flexion.map((v, i) => v - (i > 2 ? air : 0)); return hands(u, 40); };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = body(u, 9), g = apart(b, arm, legs); tell(b, log, `u ${u}`, spread(1 - u)); log(`   руки: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, локоть ${xyz(b.joint('forearm_r'))}, до ноги ${g.gap.toFixed(1)} мм, ${b.text()}`); }
    return cycle(b, log, { rhythm: hold(1.8), pose: (u, t) => { body(u, t); }, levels: { adductor_longus: 1, adductor_brevis: 1, adductor_magnus: 1, gracilis: 1, pectineus: 0.8, gluteus_maximus: 0.6, soleus: 0.35 }, gear: () => [] });
  },
  // Вес на левой согнутой ноге, правая прямая в сторону и стоит на пятке, носок вверх
  'side-lunge-stretch': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.3, z: 0, yaw: 32 }, T = { hip: [0.62, 0.45], lean: [16, 32], knee: 5, yaw: 72, up: 74 }, dir = rad(T.yaw);
    b.neck = { flexion: -4 };
    const heel = { x: 0.7, z: 0.02 }, hip = V(0.2, 0.5, -0.1);
    const span = Math.sqrt(0.4223 ** 2 + 0.3995 ** 2 + 2 * 0.4223 * 0.3995 * Math.cos(rad(T.knee)));
    const A = b.heelOn('r', { ...heel, yaw: T.yaw, up: T.up }), over = b.arch(foot);
    const body = (u, t = 9) => {
      const air = 0.4 * breath(t);
      b.pitch = mix(T.lean, u); b.roll = mix([1, 3], u); b.pelvis = { side_bend: 0 }; b.spine = { flexion: [0, -1, -2, -2 - air, -2 - air], side_bend: mix([[0, 0, 0, 0, 0], [-1, -1, -1, 0, 0]], u) };
      let l;
      hip.y = mix(T.hip, u);
      for (let i = 0; i < 8; i++) {
        b.hipsAt(hip);
        const h = b.joint('thigh_r'); // правая нога прямая: отсюда, насколько таз ушёл влево
        hip.x += A.p.x + Math.sqrt(Math.max(0, span ** 2 - (h.y - A.p.y) ** 2 - (h.z - A.p.z) ** 2)) - h.x;
        b.hipsAt(hip); b.legTo('r', { ...A, pole: V(-Math.sin(dir) * 0.2, 1, 0.45) }); l = b.step('l', { ...foot, pole: V(Math.sin(rad(foot.yaw + 6)), 0, Math.cos(rad(foot.yaw + 6))) });
        hip.z += (over - 0.025 - b.com().z) * 1.1;
      }
      b.hipsAt(hip);
      return [b.legTo('r', { ...A, pole: V(-Math.sin(dir) * 0.2, 1, 0.45) }), b.step('l', { ...foot, pole: V(Math.sin(rad(foot.yaw + 6)), 0, Math.cos(rad(foot.yaw + 6))) })];
    };
    body(1);
    const S = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: -2 });
    body(1);
    const C = V(0, -0.13, 0.25).applyQuaternion(b.turn());
    clasp(b, { p: S.clone().add(C) }, log);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = body(u), c = b.com(); log(`u ${u}: таз ${xyz(b.hips())}, колени ${l.map((k) => k.knee.toFixed(0)).join(' и ')}°, не достаёт ${l.map((k) => k.miss.toFixed(0)).join(' ')}, левая стопа x ${cm(foot.x)}, голень вперёд ${shinLean(b, 'l').toFixed(0)}°, колено ${xyz(b.joint('shin_l'))}, тяжесть ${xyz(c)}`); }
    return cycle(b, log, { rhythm: hold(1.8), pose: (u, t) => { body(u, t); }, levels: { 'adductor_longus@r': 1, 'adductor_brevis@r': 1, 'adductor_magnus@r': 1, 'gracilis@r': 1, 'hamstring@r': 0.6, 'gluteus_maximus@l': 0.5 }, gear: () => [] });
  },
  // Левое колено и подъём стопы на коврике, правая нога впереди; таз опускается вперёд, ладони на переднем бедре
  'low-lunge-stretch': (fig, log) => {
    const b = new Body(fig), M = { kind: 'mat', width: 0.66, length: 1.75, thick: 0.012, z: 0.02 }, footQ = kneeling(fig, 14), front = { x: 0.105, z: 0.42, y: M.thick, yaw: 4 };
    const knee = V(0.09, M.thick + 0.05, -0.24), ay = M.thick - 0.002 - under(fig, footQ), ankle = V(0.095, ay, knee.z - Math.sqrt(0.3995 ** 2 - (knee.y - ay) ** 2)), q = new THREE.Quaternion(footQ.x, -footQ.y, -footQ.z, footQ.w), kneeSkin = b.patch('knee', /^(shin(_ease\d)?|thigh_ease2)_l$/);
    const body = (u, t = 9) => {
      const air = -0.4 * breath(t), a = rad(mix([8, 43], u));
      b.pitch = mix([8, 4], u); b.pelvis = { flexion: mix([2, -6], u) }; b.spine = { flexion: [...mix([[0, 0, 1], [-3, -2, 0]], u), 1 + air, 1 + air] }; b.neck = { flexion: mix([-2, 0], u) };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: 0 });
      for (let i = 0; i < 3; i++) { const h = b.joint('thigh_l'); b.shift.add(V(knee.x - 0.004, knee.y + 0.4223 * Math.cos(a), knee.z + 0.4223 * Math.sin(a)).sub(h)); }
      return [b.step('r', front), b.legTo('l', { p: ankle, q, pole: V(0, -1, 0.3) })];
    };
    body(1);
    for (let i = 0; i < 3; i++) { knee.y -= b.gap(kneeSkin, Y, M.thick) + 0.004; body(1); }
    const host = /^(thigh|shin|pelvis)(_ease\d)?_?(r|$)/, place = (s, k, side, dir, pole, thumb) => {
      const h = b.joint('thigh_r'), n = b.joint('shin_r'), d = n.clone().sub(h).normalize(), up = Y.clone().addScaledVector(d, -d.y).normalize(), m = up.clone().addScaledVector(X, side).normalize();
      b.setArm(s, { flexion: 40, abduction: 8, elbow: 50, supination: -80 });
      return lay(b, s, { host, hold: 'thigh_r', to: h.clone().lerp(n, k).addScaledVector(m, 0.075), n: m, dir, thumb, flex: [14, 20], pole, wrist: -30 }, log);
    };
    const poles = { r: V(-0.9, 0.1, -0.6), l: V(0.9, 0.1, -0.5) };
    const held = { r: place('r', 0.8, -0.4, V(0.3, 0.1, 1), poles.r, [0, 30, 8]), l: place('l', 0.49, 0.4, V(-0.85, 0.05, 0.5), poles.l, [0, 25, 8]) };
    const arms = (iters) => SIDES.map((s) => touch(b, s, held[s], { pole: poles[s], iters, wrist: -30 }));
    const hand = (s) => b.patch('hand ' + s, new RegExp(`^(hand|index|middle|ring|little|thumb)\\w*_${s}$`)), fore = b.patch('fore r', /^(hand|radius|forearm|index|middle|ring|little|thumb)\w*_r$/);
    for (const u of [1, 0.5, 0]) { const l = body(u), r = arms(80); log(`между руками ${apart(b, hand('l'), fore).gap.toFixed(1)} мм`); log(`u ${u}: таз ${xyz(b.hips())}, колени ${l.map((k) => k.knee.toFixed(0)).join(' и ')}°, не достаёт ${l.map((k) => k.miss.toFixed(0)).join(' ')}, голень вперёд ${shinLean(b, 'r').toFixed(0)}°, заднее колено до коврика ${cm(b.gap(kneeSkin, Y, M.thick))}, тяжесть ${xyz(b.com())}, руки ${r.map((k) => `${k.error.toFixed(1)}/${k.tilt.toFixed(0)}°`).join(' ')}, ${b.text()} | ${b.text('l')}`); }
    return cycle(b, log, { rhythm: hold(1.8), pose: (u, t) => { body(u, t); arms(30); }, levels: { 'iliacus@l': 1, 'psoas_major@l': 1, 'rectus_femoris@l': 1, 'tensor_fasciae_latae@l': 0.5, 'gluteus_maximus@r': 0.35 }, gear: () => [M] });
  },
};
