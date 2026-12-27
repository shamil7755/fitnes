// Лёгкие домашние упражнения: утяжелители на лодыжках, коврик, лёгкие гантели, без снаряда.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, cm, spin, taking, xyz } from './lib/body.mjs';
import { clasp } from './lib/bands-clasp.mjs';
import { stand } from './lib/base.mjs';
import { BREATHING, tide } from './lib/breath-air.mjs';
import { bridge, soles } from './lib/bridges-floor.mjs';
import { cycle } from './lib/cycle.mjs';
import { cruise } from './lib/dbpress.mjs';
import { kneeSide } from './lib/deadbug-side.mjs';
import { gripFor } from './lib/grip.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { proneRest } from './lib/legmach-curls.mjs';
import { sideDip } from './lib/plankwork.mjs';
import { LOOSE } from './lib/posterior-arms.mjs';
import { bell, holding } from './lib/rotators2.mjs';
import { F, floorText, legAlong, legDown, lieOnArm, matGear, palmAhead, palmOnHip, partOf, ray, stacked } from './lib/sidelying.mjs';
import { squatting, stance } from './lib/squat-body.mjs';
import { lay, touch } from './lib/stretch-touch.mjs';
import { onChair, settle, weights } from './lib/womfree.mjs';
import { armCircles, asideSquat, ease, hingeAcross } from './lib/womfree-stand.mjs';
import { MAT, palms } from './posterior.mjs';

const REP = (top, down, touch, up) => tempo([{ id: 'top', dur: top }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]);
/** Тонкий коврик. */
const T = F, prone = (b) => [{ kind: 'mat', width: 0.72, length: 1.95, thick: T, z: round(b.hips().z - 0.05) }];

export const moves = {
  // ---------- утяжелители на лодыжках ----------
  // На боку, нижняя нога согнута для опоры. Верхняя прямая нога поднимается, её колено и носок чуть смотрят в пол
  'n100480': (fig, log) => {
    const b = new Body(fig), low = () => legDown(b, { ahead: 22, bend: 75 }), IN = 20;
    const high = (u) => { const up = lerp(-3, 32, u); return legAlong(b, 'r', { dir: ray(lerp(1, -1, u), up), foot: 4, turn: 27, pole: V(-Math.cos(rad(IN)), -Math.sin(rad(IN)) * Math.cos(rad(up)), -Math.sin(rad(IN)) * Math.sin(rad(up))) }); };
    lieOnArm(b, { legs: () => { low(); high(0); } }, log);
    const put = palmAhead(b, {}, log), W = weights(fig, [0, 1].map((u) => { high(u); return b.world(); }), { sides: ['r'] }, log);
    for (const u of [0, 1]) { high(u); log(`${u}: голеностоп ${xyz(b.joint('foot_r'))}, носок ${xyz(b.joint('toes_r'))}, до нижней ноги ${cm(stacked(b, partOf(b, 'голень r'), partOf(b, 'голень l')))} см; ${floorText(b)}`); }
    return cycle(b, log, {
      rhythm: REP(0.6, 2, 0.3, 1.5), levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.35, 'tensor_fasciae_latae@r': 0.35 },
      pose: (u) => { high(u); put(); return { tracks: W.tracks(b.world()) }; }, gear: () => [matGear(0.12, 2), W.gear],
    });
  },

  // Верхняя нога согнута и стоит впереди; прямая нижняя поднимается на 10–15 см и держится наверху
  'n100483': (fig, log) => {
    const b = new Body(fig), over = () => b.step('r', { x: 0.17, z: -0.3, y: F, yaw: 78, pole: V(-0.35, 1, 0.1) }), lift = (a) => legAlong(b, 'l', { dir: ray(1, a), foot: 2, turn: 30 });
    lift(0);
    const W = weights(fig, [b.world()], { sides: ['l'] }, log);
    let a = 0;
    const rest = () => { a = settle(lift, () => W.low('l', b.world()), F, a); };
    lieOnArm(b, { legs: () => { rest(); over(); } }, log);
    const put = palmAhead(b, {}, log);
    rest();
    for (const u of [0, 1]) { lift(a + 10.5 * u); const l = over(); log(`${u}: голеностоп ${xyz(b.joint('foot_l'))}, утяжелитель над ковриком ${cm(W.low('l', b.world()) - F)} см, верхнее колено ${l.knee.toFixed(0)}° ${xyz(b.joint('shin_r'))}, не достаёт ${l.miss.toFixed(1)}; ${floorText(b)}`); }
    return cycle(b, log, {
      rhythm: REP(1.5, 2, 0.3, 1.4), levels: { 'adductor_longus@l': 1, 'adductor_magnus@l': 1, 'adductor_brevis@l': 1, 'gracilis@l': 1, 'pectineus@l': 0.7 },
      pose: (u) => { lift(a + 10.5 * u); over(); put(); return { tracks: W.tracks(b.world()) }; }, gear: () => [matGear(0.12, 2), W.gear],
    });
  },

  // На животе, лоб на кистях: прямые ноги поднимаются по очереди
  'n100526': (fig, log) => {
    const b = new Body(fig), low = proneRest(b, log, { T, foot: -56 }), W = weights(fig, [b.world()], {}, log), leg = (thigh, shin) => ({ thigh: { flexion: thigh, abduction: 3 }, shin: { flexion: shin }, foot: { dorsiflexion: -56 }, toes: { extension: -5 } });
    // нога лежит на носке, утяжелитель — чуть выше коврика
    log(`нога лежит: бедро ${low.thigh.toFixed(1)}°, колено ${low.shin.toFixed(1)}°, утяжелитель над ковриком ${cm(W.low('r', b.world()) - T)} см; ${floorText(b)}`);
    const set = (s, u) => { b.leg[s] = leg(lerp(low.thigh, -20, u), lerp(low.shin, 2, Math.min(1, u * 2))); };
    set('r', 1); log(`поднята: голеностоп ${xyz(b.joint('foot_r'))}, лежит ${xyz(b.joint('foot_l'))}`);
    const rhythm = taking([{ id: 'up', dur: 1.4 }, { id: 'top', dur: 0.7 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.3 }], { first: 1 });
    return cycle(b, log, {
      rhythm, levels: { gluteal: 1, hamstring: 0.6, lower_back: 0.35 },
      pose: (_, t) => { for (const s of SIDES) set(s, rhythm.u(t, s)); return { tracks: W.tracks(b.world()) }; }, gear: () => [...prone(b), W.gear],
    });
  },

  // На животе: правая пятка идёт к ягодице, нога медленно выпрямляется
  'n100495': (fig, log) => {
    const b = new Body(fig), low = proneRest(b, log, { T, foot: -56 }), leg = (shin, foot) => ({ thigh: { flexion: low.thigh, abduction: 3 }, shin: { flexion: shin }, foot: { dorsiflexion: foot }, toes: { extension: -5 } });
    b.leg.r = leg(110, -30); const bent = b.world(); b.leg.r = leg(low.shin, -56);
    const W = weights(fig, [b.world(), bent], { kg: 2, thick: 0.025 }, log);
    log(`нога лежит: бедро ${low.thigh.toFixed(1)}°, колено ${low.shin.toFixed(1)}°, утяжелитель над ковриком ${cm(W.low('r', b.world()) - T)} см; ${floorText(b)}`);
    return cycle(b, log, {
      rhythm: REP(0.6, 2.5, 0.4, 1.6), levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.35, 'gastrocnemius_lateral@r': 0.35 },
      pose: (u) => { b.leg.r = leg(lerp(low.shin, 114, u), lerp(-56, -30, Math.min(1, u * 1.4))); return { tracks: W.tracks(b.world()) }; }, gear: () => [...prone(b), W.gear],
    });
  },

  // На стуле, кисти держат сиденье: правая голень медленно поднимается до параллели с полом
  'n100494': (fig, log) => {
    const b = new Body(fig), chair = onChair(b, log, { chair: { kind: 'neckchair', top: 0.38, half: 0.21, thick: 0.034, back: 0.82 }, feet: { x: 0.1, z: 0.46, yaw: 5 }, palms: { t: 0.5 } });
    const L = b.leg.r, k = L.shin.flexion, flat = L.foot.quat.clone(), up = b.rig.compose(b.id('foot_r'), { dorsiflexion: 6 }).multiply(spin(Y, 14)), sole = b.patch('подошва r', /^(foot|toes)_r/);
    const set = (u) => { b.leg.r = { thigh: L.thigh, shin: { flexion: lerp(k, 2.5, u) }, foot: { quat: flat.clone().slerp(up, Math.min(1, u * 1.6)) }, toes: L.toes }; };
    const W = weights(fig, [0, 0.4, 1].map((u) => { set(u); return b.world(); }), { kg: 2, thick: 0.025 }, log);
    for (const u of [0, 0.05, 0.1, 0.2, 0.5, 1]) { set(u); log(`${u}: стопа над полом ${cm(b.gap(sole, Y, 0))} см, колено ${xyz(b.joint('shin_r'))}, голеностоп ${xyz(b.joint('foot_r'))}`); }
    return cycle(b, log, {
      rhythm: REP(1.1, 2.2, 0.4, 1.8), levels: { 'quadriceps@r': 1 },
      pose: (u) => { set(u); return { tracks: W.tracks(b.world()) }; }, gear: () => [chair, W.gear],
    });
  },

  // ---------- на коврике ----------
  // Боковая планка на предплечье: тело стоит прямой линией, верхняя прямая нога поднимается
  'n100524': (fig, log) => {
    const { b, place } = sideDip(fig, log);
    place(1, 60);
    const L = structuredClone({ abduction: b.leg.r.thigh.abduction, flexion: 0 }), hand = palmOnHip(b, { up: 0.1 }, log);
    const set = (u) => { b.leg.r = { ...b.leg.r, thigh: { flexion: lerp(0, -3, u), abduction: lerp(L.abduction, 34, u), rotation: lerp(0, -4, u) } }; return hand(); };
    for (const u of [0, 0.5, 1]) { const r = set(u); log(`${u}: таз ${xyz(b.hips())}, голеностоп ${xyz(b.joint('foot_r'))}, ладонь мимо на ${r.error.toFixed(1)}`); }
    return cycle(b, log, {
      rhythm: REP(0.6, 1.9, 0.3, 1.5), pose: (u) => { set(u); }, gear: () => [{ kind: 'mat', width: 0.66, length: 1.83, thick: F, z: -0.55 }],
      levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'external_oblique@l': 1, 'internal_oblique@l': 1, rectus_abdominis: 0.8, 'gluteus_medius@l': 0.8, 'gluteus_maximus@r': 0.5, 'external_oblique@r': 0.5, 'internal_oblique@r': 0.5, 'tensor_fasciae_latae@r': 0.35, 'deltoid_lateral@l': 0.35 },
    });
  },

  // На предплечье и коленях: таз опускается почти до коврика и поднимается до прямой линии
  'n100523': (fig, log) => {
    const b = new Body(fig), pose = kneeSide(b, log), low = 0.2, high = 1.1, hip = b.patch('бедро над ковриком', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.1 && p[1] > 0.7);
    for (const u of [high, 1, low]) { pose(u, 0); log(`${u}: бедро над ковриком ${cm(b.gap(hip, Y, F))} см, таз ${xyz(b.hips())}`); }
    return cycle(b, log, {
      rhythm: REP(0.6, 1.8, 0.3, 1.5), pose: (u) => { pose(lerp(low, high, u), 0); }, gear: () => [{ kind: 'mat', width: 0.9, length: 1.6, thick: F, z: -0.42 }],
      levels: { 'external_oblique@l': 1, 'internal_oblique@l': 1, rectus_abdominis: 0.8, 'external_oblique@r': 0.5, 'internal_oblique@r': 0.5, 'gluteus_medius@l': 0.6, 'gluteus_maximus@l': 0.4, 'deltoid_lateral@l': 0.35 },
    });
  },

  // На спине, подошвы вместе, колени разведены: таз поднимается и опускается, не касаясь коврика
  'n100718': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }, log), hands = palms(b, H, { x: 0.33, z: 0.45, pole: V(-1, -0.2, 0) });
    dress(b, H);
    const res = bridge(fig, log, b, { legs: soles(b, { z: 0.8 }), high: 19, bottom: 0.02, hands, rhythm: REP(0.7, 1.7, 0.2, 1.2), gear: () => [{ kind: 'mat', ...MAT, z: 0.39 }], levels: { gluteal: 1, hamstring: 0.3, erector_spinae: 0.25 } });
    log(`ладони сдвигаются не больше чем на ${hands.worst.toFixed(2)} мм, кисть довёрнута на ${hands.tilt.toFixed(0)}°`);
    return res;
  },

  // ---------- стоя ----------
  // Стойка на правой ноге, лёгкая гантель — в левой руке: корпус и свободная нога наклоняются вместе
  'n100497': (fig, log) => {
    const kg = 4, b = new Body(fig, holding(fig, log, 6));
    b.fingers.r = openHand(fig, LOOSE).fingers;
    return hingeAcross(b, log, {
      feet: { x: 0.02, z: 0, yaw: 6 }, kg, T: { pitch: [76, 3], neck: [-5, 0], knee: [16, 9], thigh: [0, 14], shin: [5, 58], foot: [-8, -8], protraction: [7, 0], out: [-0.06, 0.15], fore: [-0.12, 0.06], wide: [0.28, 0.16], turn: [40, 8] },
      rhythm: tempo([{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.6 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.2 }]), gear: (frames) => [bell(b, frames, kg, 'l')],
      levels: { 'hamstring@r': 1, 'gluteal@r': 0.9, lower_back: 0.5, 'gastrocnemius_medial@r': 0.2, 'gastrocnemius_lateral@r': 0.2, 'soleus@r': 0.2 },
    });
  },

  // Руки в стороны на уровне плеч: три маленьких круга вперёд, три назад
  'n100515': (fig, log) => {
    const b = new Body(fig, holding(fig, log, 6)), kg = 1, D = { ahead: 3.9, hold: 0.5, back: 3.9, rest: 0.5 }, run = cruise(0.12), FULL = 3 * 360;
    stand(b, { feet: { x: 0.13, z: 0, yaw: 9 }, hip: 0.872 }, log);
    const turn = (t) => 90 + (t < D.ahead ? FULL * run(t / D.ahead) : t < D.ahead + D.hold ? FULL : t < D.ahead + D.hold + D.back ? FULL * (1 - run((t - D.ahead - D.hold) / D.back)) : 0);
    return armCircles(b, log, {
      turn, r: 0.1, rhythm: tempo(Object.entries(D).map(([id, dur]) => ({ id, dur }))), gear: (frames) => SIDES.map((s) => bell(b, frames, kg, s)),
      levels: { deltoid_lateral: 1, deltoid_anterior: 0.8, deltoid_posterior: 0.8, supraspinatus: 0.6, trapezius_upper: 0.4, trapezius_middle: 0.4 },
    });
  },

  // Присед; вставая, прямая нога уходит в сторону, ноги чередуются
  'n100527': (fig, log) => {
    const b = new Body(fig), feet = stance({ x: 0.13, yaw: 13, knee: 17 }), P = [0.5, 2.4, 0.25, 1.85], half = P.reduce((a, v) => a + v, 0), low = P[0] + P[1], up = low + P[2];
    stand(b, { feet, hip: 0.87 }, log);
    clasp(b, { p: b.joint('upper_arm_r').setX(0).add(V(0, -0.13, 0.27)) }, log);
    const way = (t) => {
      const T = 2 * half, x = ((t % T) + T) % T, i = x < half ? 0 : 1, y = x - i * half, g = i ? -1 : 1; // сначала поднята правая нога, вес на левой
      const was = 1 - ease(y, P[0], P[0] + 1.2), next = ease(y, up + 0.8, half + 0.05);
      return {
        deep: ease(y, P[0] + 0.45, low) - ease(y, up, up + 1.5), side: g * (1 - ease(y, P[0] + 0.45, P[0] + 1.55) - ease(y, up + 0.2, up + 1.1)),
        out: i ? { l: was, r: next } : { r: was, l: next },
      };
    };
    return asideSquat(b, log, {
      feet, way, knee: [8, 104], lean: [3, 33], neck: [-1, -7], spine: [0, 0, -1, -1, -1], angle: 36, hike: 4, upright: 0.2,
      rhythm: tempo([0, 1].flatMap(() => [{ id: 'top', dur: P[0] }, { id: 'down', dur: P[1] }, { id: 'touch', dur: P[2] }, { id: 'up', dur: P[3] }])),
      levels: { quadriceps: 1, gluteus_maximus: 0.8, gluteus_medius: 0.8, gluteus_minimus: 0.6, adductor_magnus: 0.5, adductor_longus: 0.4, adductor_brevis: 0.4, hamstring: 0.3 },
    });
  },

  // Корпус наклонён, ладони на бёдрах: полный выдох, живот втянут под рёбра и держится, потом мягкий вдох
  'n90094': (fig, log) => {
    const b = new Body(fig), feet = stance({ x: 0.14, yaw: 8, knee: 12 }), SPINE = [[3, 3, 2, 1, -1], [4, 4, 3, 2, 0]];
    b.hipsAt(V(0, 0.8, 0)); b.steps(feet);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 6 });
    const body = squatting(b, { feet, knee: [27, 30], lean: [44, 47.5], neck: [-7, -6], extra: (u) => { b.spine = { flexion: SPINE[0].map((v, i) => lerp(v, SPINE[1][i], u)) }; } });
    body(1);
    const h = b.joint('thigh_r'), k = b.joint('shin_r'), th = k.clone().sub(h).normalize(), n = V(-0.15, 0.1, 1), pole = V(-1, 0.1, -0.5);
    n.addScaledVector(th, -n.dot(th)).normalize();
    b.setArm('r', { flexion: 45, abduction: 12, elbow: 20, supination: -130 });
    const held = lay(b, 'r', { host: /^(thigh|shin)(_ease\d)?_r/, hold: 'thigh_r', to: h.clone().lerp(k, 0.6).addScaledVector(n, 0.072), n, dir: V(0.3, 0, 0).add(th), pole, wrist: -30, thumb: [0, 34, 8], flex: [14, 20] }, log);
    b.fingers.l = b.fingers.r;
    const palm = (iters = 30) => { const r = touch(b, 'r', held, { pole, iters, wrist: -30 }); b.mirror('r', ['arm']); return r; };
    for (const u of [1, 0]) { for (let i = 0; i < 4; i++) { body(u); palm(100); } const r = palm(100); log(`${u}: корпус ${b.pitch.toFixed(0)}°, таз ${xyz(b.hips())}, ладонь мимо на ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text()}`); }
    const air = tide([[0, -1.45, 0.35], [4, -1.45, 0.35], [6.4, 0.5, 0.5], [6.8, 0.45, 0.45], [9, -0.45, -0.1], [10.4, -1.45, 0.35]]);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'hold', dur: 4 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 3.6 }]), pose: (u, t) => { body(u); palm(); return { tracks: { air: air(t) } }; },
      levels: { transversus_abdominis: 1, internal_oblique: 0.8, rectus_abdominis: 0.5, external_oblique: 0.5 }, gear: () => [BREATHING],
    });
  },
};
