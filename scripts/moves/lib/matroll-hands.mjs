// Пакет matroll: упоры на прямых руках и отжимания — планш в продвинутой группировке, «уголок» на параллетах, «лучник», «паук».
// Голова — к +z, лицом вниз; правая сторона — x < 0. Верх коврика — F. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { Body, SIDES, X, Y, cm, spin, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { bones, legBy as toAnkle, wristOf } from './flow-limbs.mjs';
import { OnHands, V, deg, ease, lerp, overHands, palm, placed, root, round } from './handstand.mjs';
import { legBy, part, pressed, propped, trunk } from './hanglegs.mjs';
import { tempo } from './kit.mjs';
import { stages } from './matquad.mjs';
import { track } from './muscleup.mjs';
import { Prone, clock, elbow, film, level, mirrored } from './pushfloor.mjs';
import { handle } from './pushgear.mjs';
import { mat as under } from './pushups.mjs';
import { into } from './stretch2-skin.mjs';

const F = 0.012, mat = (z, length = 1.6, width = 0.76) => ({ kind: 'mat', width, length: round(length), thick: F, z: round(z) });
/** Между двумя описаниями позы: числа и списки чисел. */
const between = (A, C, k) => Object.fromEntries(Object.keys(C).map((n) => [n, Array.isArray(C[n]) ? C[n].map((v, i) => lerp(A[n][i], v, k)) : lerp(A[n], C[n], k)]));

/**
 * Планш в продвинутой группировке: с носков — в обычную группировку, оттуда таз уходит назад на уровень плеч, спина становится плоской, колени отходят от груди.
 * Центр тяжести всё время над ладонями, поэтому плечи при этом уходят ещё дальше вперёд.
 */
export function advancedTuck(fig, log, { half = 0.19, apart = 3, side = -0.012 } = {}) {
  const T = { half, bend: 3, load: 0.075, toe: { x: 0.09, z: -0.45, yaw: 10 }, phi: 66 };
  const H = palm(fig, log, 22, { spread: 7, curl: [2, 4, 5] }), b = new OnHands(fig, { hand: H, floor: F }), spot = placed(H, T.half, 0, F), pole = V(-0.6, 0.25, -1), how = { straight: pole, bent: pole };
  // f — куда от таза смотрит голеностоп (° от продолжения корпуса к животу), len — как далеко он
  const LOW = { a: 7, pitch: 74, spine: [10, 9, 7, 4, 1], neck: [-10, -12, -12], f: 58, len: 0.36, blade: [10, 0] };
  const TUCK = { a: 36, pitch: 66, spine: [12, 12, 11, 6, 2], neck: [-12, -14, -15], f: 54, len: 0.25, blade: [18, -4] };
  const FLAT = { a: 43, pitch: 85, spine: [0, 2, 3, 3, 1], neck: [-13, -16, -17], f: 61, len: 0.285, blade: [17, -5] };
  const soles = Object.fromEntries(SIDES.map((s) => [s, b.sole(s, T.toe, T.phi)]));
  let legs;
  const place = (c, w) => {
    b.blades(...c.blade);
    const body = (at) => b.body({ at, pitch: c.pitch, spine: c.spine, neck: c.neck });
    body(overHands(b, spot, c.a, T.bend, body));
    legs = SIDES.map((s) => b.ankleTo(s, { ...soles[s], p: b.fromPolar(s, { f: c.f, len: c.len, side }).lerp(soles[s].p, w) }, { w, foot: -34, axis: X.clone().applyQuaternion(b.turn().multiply(spin(Y, s === 'r' ? -apart : apart))) })); // колени чуть врозь: бёдра не вдавлены друг в друга
    b.props(spot, how);
  };
  for (const c of [TUCK, FLAT]) c.a = root((a) => { c.a = a; place(c, 0); return (b.com().z - T.load) * 100; }, c.a, c.a + 1, 1e-3, 12);
  const foot = b.patch('планш стопа', /^(foot|toes)_r/), knee = b.patch('планш колено', /^(shin|thigh)(_ease\d)?_r$/, (p) => p[1] < 0.75), thigh = b.patch('планш бедро', /^thigh_r$/), belly = b.patch('планш корпус', /^(spine|clavicle|scapula)/), w = (u) => 1 - ease(u, 0.3, 0.95);
  // u — от носков до группировки, v — от группировки до плоской спины
  const pose = (u, v, sway = 0) => { const c = between(between(LOW, TUCK, u), FLAT, v); c.a += sway * 0.4; c.pitch += sway * 0.8; place(c, w(u)); return c; };
  for (const [u, v] of [[1, 1], [1, 0.5], [1, 0], [0.5, 0], [0, 0]]) { const c = pose(u, v); log(`${u} ${v}, руки наклонены на ${c.a.toFixed(1)}°: ${b.say()}`); log(`   колено ${legs[0].knee.toFixed(0)}°, до коврика стопа ${cm(b.gap(foot, Y, F))}, колено ${cm(b.gap(knee, Y, F))}, бедро в груди ${into(b, thigh, belly).mm.toFixed(0)} мм`); }
  const rhythm = stages([
    { id: 'hold', dur: 3.4, to: { u: 1, v: 1 } }, { id: 'fold', dur: 1.3, to: { u: 1, v: 0 } }, { id: 'down', dur: 1.5, to: { u: 0, v: 0 } },
    { id: 'touch', dur: 0.5, to: { u: 0, v: 0 } }, { id: 'up', dur: 1.7, to: { u: 1, v: 0 } }, { id: 'open', dur: 1.5, to: { u: 1, v: 1 } },
  ]);
  const sway = (t) => (t < 3.4 ? ease(t, 0, 0.5) * (1 - ease(t, 2.9, 3.4)) * (0.65 * Math.sin(t * 2.7) + 0.35 * Math.sin(t * 4.6 + 1)) : 0);
  return cycle(b, log, {
    rhythm, pose: (_, t) => { const { u, v } = rhythm.at(t); pose(u, v, sway(t % rhythm.total)); }, gear: () => [mat(-0.08, 1.5)],
    levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, deltoid_posterior: 0.35, chest: 0.6, abs: 0.6, serratus_anterior: 0.35, lower_back: 0.35, forearm: 0.3 },
  });
}

/** «Уголок» на параллетах: сесть между ними, руки выпрямляются — таз поднимается, прямые ноги держатся вровень с полом. */
export function lowSit(fig, log) {
  const G = { r: 0.018, x: 0.265, y: F + 0.165, length: 0.36 }, H = handle(fig, log, { r: G.r, axis: V(0, 0, -1), tilt: 16 }), b = new Body(fig, H.own), { p, q } = H.on(V(-G.x, G.y, 0)), pole = V(-1, 0, -0.75), lim = { hand: [-60, 40] };
  const pose = track([
    { k: 0, chest: 7, spine: [3, 3, 3, 2, 1], neck: [-1, -1, -1], pro: 3, up: 4 },
    { k: 1, chest: 14, spine: [4, 4, 3, 2, 1], neck: [-3, -3, -3], pro: 5, up: -14 },
  ]);
  const seat = b.patch('seat', /^(pelvis|thigh|spine_01)/), heel = b.patch('heel', /^(foot|toes)/), calf = b.patch('calf', /^shin/), Z = { sit: -0.07, up: -0.14 };
  let e0 = 60, down = 85;
  const both = (swing, knee) => { for (const s of SIDES) legBy(b, s, { swing, knee, close: 0.8, point: 34 }); };
  const legs = (u) => {
    const knee = lerp(8, 2, part(u, 0, 0.6)); // сидя колени чуть согнуты, иначе икры вдавлены в коврик
    if (u < 0.999) down = root((g) => { both(g, knee); return (b.gap(heel, Y, F) + 0.003) * 1000; }, down, down + 1, 1e-2, 10); // пятка на коврике при нынешней высоте таза
    both(lerp(down, 91, u), knee);
  };
  const place = (u, bend, air = 0, iters = 30) => {
    const k = pose(u);
    trunk(b, { ...k, spine: k.spine.map((v, i) => v - (i > 1 ? air : 0)) });
    b.shift.z += lerp(Z.sit, Z.up, u) - b.hips().z;
    const r = pressed(b, { p, q, pole, straight: bend, lim }, { times: 0, iters });
    legs(u);
    return r;
  };
  trunk(b, pose(1)); b.shift.z += Z.up - b.hips().z; propped(b, p, pole, 0);
  for (let i = 0; i < 9; i++) { place(1, 3, 0, 80); Z.up += 0.008 - b.com().z; } // тяжесть — над серединой рукоятей
  for (let i = 0, lo = 20, hi = 110; i < 12; i++) { e0 = (lo + hi) / 2; place(0, e0, 0, 60); if (b.gap(seat, Y, F) + 0.006 > 0) lo = e0; else hi = e0; }
  log(`сидя локти согнуты на ${e0.toFixed(0)}°, таз сидя z ${cm(Z.sit)}, в «уголке» ${cm(Z.up)}`);
  const put = (u, air, iters) => place(u, lerp(e0, 3, u), air, iters);
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { const r = put(u, 0, 80); log(`${u}: таз ${xyz(b.hips())}, над ковриком таз ${cm(b.gap(seat, Y, F))}, стопа ${cm(b.gap(heel, Y, F))}, икра ${cm(b.gap(calf, Y, F))}, плечо ${xyz(b.joint('upper_arm_r'))}, стопа ${xyz(b.joint('foot_r'))}, тяжесть z ${cm(b.com().z)}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(1)}°, ${b.text()}`); }
  const HOLD = 3.4;
  return cycle(b, log, {
    rhythm: tempo([{ id: 'hold', dur: HOLD }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.8 }]),
    pose: (u, t) => { put(u, t < HOLD ? 0.3 * (1 - Math.cos((2 * Math.PI * t) / HOLD)) : 0); return {}; },
    gear: () => [mat(0.27, 1.75), { kind: 'parallettes', x: G.x, z: 0, y: round(G.y), length: G.length, r: G.r, floor: F }],
    levels: { rectus_abdominis: 1, external_oblique: 0.6, internal_oblique: 0.6, transversus_abdominis: 0.8, triceps: 0.6, quadriceps: 0.5, rectus_femoris: 0.6, trapezius_lower: 0.5, iliacus: 0.35, psoas_major: 0.35, latissimus_dorsi: 0.3 },
  });
}

const PUSH = { chest: 1, triceps: 0.5, deltoid_anterior: 0.5, abs: 0.3 }, BLADES = [-13, 8]; // лопатки сведены внизу и разведены вверху
/** Вторая половина повтора — то же самое в другую сторону. */
const both = (fig) => (frames) => [...frames, ...frames.map((f) => mirrored(fig, f))];

/**
 * «Лучник»: ладони очень широко. Одна рука сгибается, другая остаётся прямой, поэтому плечи идут не вниз, а по дуге вокруг ладони прямой руки — вбок и вниз,
 * и внизу грудь лежит почти над работающей ладонью.
 */
export function archer(fig, log) {
  const T = { half: 0.43, yaw: 42, z: 1.125, stiff: 5, gap: 0.05 };
  const H = palm(fig, log, T.yaw, { spread: 7 }), b = new Prone(fig, { hand: H, feet: { x: 0.16 } }), spot = placed(H, T.half, T.z), how = { straight: elbow(16), bent: elbow(33, 0.6) };
  // e: 0 — вверху посередине, 1 — внизу сбоку; w — сторона: −1 — правая рука сгибается
  const body = (at, e, w) => { b.blades(lerp(BLADES[1], BLADES[0], e)); b.lay({ at, twist: -w * 3 * e }); };
  const zAt = (e) => lerp(1.262, 1.272, e);
  /** Где плечи, когда они ушли к работающей руке на x: высоту задаёт прямая левая рука. */
  const over = (x, e) => level(b, (at) => body(at, e, -1), { x: -x, z: zAt(e), s: 'l', spot, bend: T.stiff }, 0.42);
  const far = root((x) => { over(x, 1); return (b.gapOf() - T.gap) * 100; }, 0.17, 0.18, 1e-3, 14), path = [0, 0.2, 0.4, 0.6, 0.8, 1].map((e) => [e, over(far * e, e).y]);
  const yAt = (e) => { const i = Math.min(4, Math.floor(e * 5)), k = [Math.max(0, i - 1), i, i + 1, Math.min(5, i + 2)].map((j) => path[j][1]), x = e * 5 - i; return k[1] + 0.5 * x * (k[2] - k[0] + x * (2 * k[0] - 5 * k[1] + 4 * k[2] - k[3] + x * (3 * (k[1] - k[2]) + k[3] - k[0]))); };
  log(`внизу плечи сдвинуты на ${cm(far)} см, высоты плеч по пути ${path.map(([, y]) => cm(y)).join(' ')}`);
  const pose = (e, w) => { body(V(far * w * e, yAt(e), zAt(e)), e, w); b.props(spot, how); };
  for (const e of [0, 0.25, 0.5, 0.75, 1]) { pose(e, -1); log(`${e}: ${b.text()}`); }
  const time = clock([['touch', 0.35], ['up', 1.5], ['top', 0.35], ['down', 2]], { half: true });
  return film(b, log, {
    dur: time.total, phases: time.phases, rest: both(fig), levels: { ...PUSH, obliques: 0.3, serratus_anterior: 0.3 },
    pose: (t) => { const k = time.k(t); pose(k.id === 'touch' ? 1 : k.id === 'top' ? 0 : k.id === 'up' ? 1 - ease(k.x, 0, 1) : ease(k.x, 0, 1), k.id === 'down' ? 1 : -1); },
    gear: () => { pose(0, -1); return [under(b, { from: -0.12, width: 1.32 })]; },
  });
}

/** Повтор, в котором после отрезка в seconds всё продолжается уже в другую сторону (дальше записано в отражённом виде), а потом повторяется наоборот. */
const swap = (fig, seconds, fps = 15) => (frames) => { const n = Math.round(seconds * fps), a = frames.slice(0, n), c = frames.slice(n), other = (l) => l.map((f) => mirrored(fig, f)); return [...a, ...other(c), ...other(a), ...c]; };

/** «Паук»: пока руки сгибаются, колено идёт сбоку к локтю той же стороны; руки выпрямляются — нога возвращается на носок. Корпус остаётся прямой линией. */
export function spiderPush(fig, log) {
  const T = { knee: 128, turn: 84 }, H = palm(fig, log, 10), b = new Prone(fig, { hand: H, feet: { x: 0.11 } }), spot = placed(H, 0.3, 1.14), how = { straight: elbow(32), bent: elbow(46, 0.7) }, SHIN = bones(fig, 'leg', 'r').c.length(), THIGH = bones(fig, 'leg', 'r').a.length();
  const body = (at, u) => { b.blades(lerp(...BLADES, u)); b.lay({ at }); };
  const top = level(b, (at) => body(at, 1), { z: 1.268, spot, bend: 7 }), low = level(b, (at) => body(at, 0), { z: 1.285, gap: 0.055 });
  // внизу: колено снаружи у локтя, чуть ниже него; голень назад вдоль пола, стопа на весу
  body(low, 0); b.props(spot, how);
  const hip = b.joint('thigh_r'), elb = b.joint('forearm_r'), goal = V(elb.x - 0.07, F + 0.12, elb.z - 0.06), t1 = goal.clone().sub(hip), far = t1.length();
  t1.normalize();
  /** Нога в осях таза: бедро ведёт колено от прямой ноги назад — в сторону — вперёд, разворачивается коленом наружу, голень всё время остаётся сзади. */
  const back = V(0, 0, -1), swing = back.clone().cross(t1).normalize(), whole = deg(Math.acos(back.dot(t1)));
  log(`внизу: таз ${xyz(hip)}, локоть ${xyz(elb)}, до места колена ${cm(far)} (бедро ${cm(THIGH)}), бедро поворачивается на ${whole.toFixed(0)}°`);
  const leg = (k) => {
    if (k <= 0) return null;
    const M = b.world(), h = b.joint('thigh_r', M), stay = b.sole('r', b.feet.r, b.phi.r, b.yaw * 0.85), t0 = b.joint('shin_r', M).sub(h).normalize(), a0 = X.clone().applyQuaternion(b.turn()), rest = b.leg.r;
    // бедро ведёт колено по дуге с ровной скоростью; наружу нога разворачивается в начале пути, чтобы колено прошло над полом, а не под телом
    const flat = new THREE.Quaternion().setFromUnitVectors(back, t0), soon = 1 - (1 - k) ** 2.5, sweep = spin(swing, whole * k), base = new THREE.Quaternion().slerp(flat, (1 - k) ** 2);
    const t = back.clone().applyQuaternion(sweep).applyQuaternion(base), a = a0.clone().applyQuaternion(flat.clone().invert()).applyQuaternion(sweep).applyQuaternion(base);
    a.applyQuaternion(spin(t, T.turn * soon)); a.addScaledVector(t, -a.dot(t)).normalize();
    const beta = lerp(b.info.legs.r.knee, T.knee, k), shin = t.clone().applyQuaternion(spin(a, beta)), p = h.clone().addScaledVector(t, THIGH).addScaledVector(shin, SHIN);
    // стопа отрывается вместе с голенью: из положения на носке её угол в суставе плавно становится свободным
    const r = toAnkle(b, 'r', { p, q: stay.q, toes: stay.toes, axis: a }, M[b.id('pelvis')]), l = b.leg.r;
    l.foot = { quat: rest.foot.quat.clone().slerp(b.rig.compose(b.id('foot_r'), { dorsiflexion: -26 }), soon) }; l.toes = { quat: rest.toes.quat.clone().slerp(new THREE.Quaternion(), soon) };
    return r;
  };
  const pose = (u, k) => { body(low.clone().lerp(top, u), u); b.props(spot, how); return leg(k); };
  const foot = b.patch('паук стопа', /^(foot|toes)_r/), shin = b.patch('паук колено', /^(shin|thigh)(_ease\d)?_r$/, (p) => p[1] < 0.75), arm = b.patch('паук рука', /^(upper_arm|forearm|radius)(_ease\d)?_r$/);
  for (const [u, k] of [[0, 1], [0.25, 0.75], [0.5, 0.5], [0.75, 0.25], [0.9, 0.1], [1, 0]]) { const r = pose(u, k); log(`${u} ${k}: ${b.text()}`); log(`   колено ${r ? r.knee.toFixed(0) : '-'}° ${xyz(b.joint('shin_r'))}, локоть ${xyz(b.joint('forearm_r'))}, над ковриком стопа ${cm(b.gap(foot, Y, F))}, колено ${cm(b.gap(shin, Y, F))}, колено в руке ${into(b, shin, arm, b.world(), 0.05).mm.toFixed(0)} мм, запястья ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}`); }
  const time = clock([['touch', 1 / 3], ['up', 22 / 15], ['top', 0.4], ['down', 2]], { half: true });
  return film(b, log, {
    dur: time.total, phases: time.phases, levels: { ...PUSH, abs: 0.6, obliques: 0.5, iliacus: 0.3, psoas_major: 0.3 },
    // рука и нога двигаются вместе: стопа отрывается сразу и становится на место чуть раньше, чем выпрямятся руки
    pose: (t) => { const k = time.k(t); if (k.id === 'touch') pose(0, 1); else if (k.id === 'top') pose(1, 0); else if (k.id === 'up') pose(ease(k.x, 0, 1), 1 - ease(k.x, 0.02, 0.92)); else pose(1 - ease(k.x, 0, 1), ease(k.x, 0.06, 1)); },
    rest: swap(fig, 2), // смена ноги — посередине верхней паузы, когда стоят обе
    gear: () => { pose(1, 0); return [under(b, { from: -0.12, width: 0.9 })]; },
  });
}
