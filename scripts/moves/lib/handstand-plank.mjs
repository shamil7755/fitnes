// Планка и «медведь»: прыжки ногами в планке, тяга гантели с опорой на одну ладонь, медвежья походка и протяжка гантели под собой.
import * as THREE from 'three';
import { SIDES, Y, flip, flipQ } from './body.mjs';
import { held } from './cablats1.mjs';
import { KNURL } from './elbow.mjs';
import { armTo } from './flow-limbs.mjs';
import { OnHands, V, clock, cm, ease, film, lerp, palm, placed, round, s5, xyz } from './handstand.mjs';
import { level, mirrored } from './pushfloor.mjs';
import { ring, spiderCrawl } from './plankwork-crawl.mjs';

/** Как высоко рукоять гантели, стоящей на полу гранью, м (DUMBBELLS в src/body/gear/free.ts). */
export const BELL_Y = { 8: 0.05, 10: 0.054, 12: 0.058, 16: 0.065 };
const side = (s, v) => (s === 'r' ? v.clone() : flip(v)), sideQ = (s, q) => (s === 'r' ? q.clone() : flipQ(q));
const basis = (x, y) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));

/**
 * Кисть держит рукоять: c — середина рукояти, axis — от большого пальца к мизинцу, dir — куда вытянута кисть (обычно вдоль предплечья). Всё в мире, для своей стороны.
 * Возвращает { p, q } сустава кисти для armTo.
 */
export function gripAt(b, s, { c, axis, dir }) {
  const own = s === 'r' ? b.holds.r : { at: flip(b.holds.l.at), frame: flipQ(b.holds.l.frame) }, x = side(s, axis).normalize(), d = side(s, dir);
  d.addScaledVector(x, -d.dot(x)).normalize();
  const q = basis(x, d.clone().cross(x)).multiply(own.frame.clone().invert());
  return { q: sideQ(s, q), p: side(s, side(s, c).sub(own.at.clone().applyQuaternion(q))) };
}
/** Рука с рукоятью: кисть продолжает предплечье, поэтому считается в два прохода. down — куда смотрит кисть вначале. */
export function hang(b, s, { c, axis, pole, down = V(0, -1, 0), follow = 0.8, straight = 3 }) {
  let dir = down.clone(), r;
  for (let i = 0; i < 4; i++) {
    const g = gripAt(b, s, { c, axis, dir });
    r = armTo(b, s, { ...g, pole }, { straight });
    const W = b.world(), f = b.joint('hand_' + s, W).sub(b.joint('forearm_' + s, W)).normalize();
    dir = down.clone().lerp(f, follow).normalize();
  }
  return (b.info[s] = r);
}
/** Пальцы между двумя положениями: a и c — { index_01: { flexion, … }, … }. */
export const fingersBetween = (a, c, k) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(c)])].map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n] ?? {}), ...Object.keys(c[n] ?? {})])].map((d) => [d, lerp(a[n]?.[d] ?? 0, c[n]?.[d] ?? 0, k)]))]));
/** Гантели в кистях готового повтора: пути рукоятей и сам снаряд. sides — в каких руках, at — номер кадра, где гантель стоит ровно (по нему она поворачивается вокруг рукояти). */
export function withBells(b, res, { kg, sides = 'rl', at = 0 }) {
  const path = (s) => { let was = null; return res.frames.map((f) => { const g = b.grip(s, f.world); if (was && g[3] * was[3] + g[4] * was[4] + g[5] * was[5] + g[6] * was[6] < 0) for (let i = 3; i < 7; i++) g[i] = -g[i]; return (was = g); }); };
  const { gear, ...extra } = res.extra, W = res.frames[at].world, only = sides.length === 1 ? { only: sides } : {};
  return { ...res, extra: { ...extra, ...(sides.includes('r') ? { grip: path('r') } : {}), ...(sides.includes('l') ? { gripL: path('l') } : {}), gear: [...gear, { kind: 'dumbbells', kg, r: KNURL, spin: b.upright(sides[0], W), ...(sides.length > 1 ? { spinL: b.upright('l', W) } : {}), ...only }] } };
}
const bezier = (a, m, c, v) => a.clone().multiplyScalar((1 - v) ** 2).addScaledVector(m, 2 * v * (1 - v)).addScaledVector(c, v * v);
const flat = (z, length = 1.95, width = 0.8) => ({ kind: 'mat', width, length, thick: 0.012, z });

/** «Звёздочка» в планке: ладони стоят, стопы прыжком расходятся и сходятся, таз почти не прыгает. */
export function plankJacks(fig, log) {
  const T = { half: 0.195, hand: 1.262, near: 0.075, wide: 0.33, ahead: 0.055, high: 0.035, total: 1.2, off: 0.2, air: 8 / 30 }, half = T.total / 2;
  const H = palm(fig, log, 6), b = new OnHands(fig, { hand: H, floor: 0.012, feet: { x: T.near, z: 0, yaw: 4 }, spine: [-1, -1, -1, 0, 1], neck: -5 }), spot = placed(H, T.half, T.hand, 0.012);
  b.blades(8, -4);
  const at = level(b, (p) => b.lay({ at: p, line: 1.5, knee: 6 }), { z: T.hand, spot, bend: 6 });
  /** Стопы: вместе или врозь и насколько подняты. Первый прыжок — внутрь, второй — наружу. */
  const jump = (t) => {
    const x = ((t % T.total) + T.total) % T.total, inn = (x - T.off) / T.air, out = (x - T.off - half) / T.air, k = inn >= 0 && inn <= 1 ? inn : out >= 0 && out <= 1 ? out : 0;
    return { w: 1 - ease(inn, 0, 1) + ease(out, 0, 1), up: T.high * 16 * (k * (1 - k)) ** 2 };
  };
  const pose = (t) => {
    const { w, up } = jump(t), c = Math.cos((2 * Math.PI * (t - T.off - T.air / 2)) / half); // c = 1 — середина полёта, −1 — середина опоры
    b.feet = Object.fromEntries(SIDES.map((s) => [s, { x: lerp(T.near, T.wide, w), z: T.ahead * w, yaw: lerp(4, 11, w), up, loose: ease(up, 0, T.high) * 0.25 }]));
    b.lay({ at: V(0, at.y - 0.004 + 0.004 * c, at.z + 0.006 * c), line: 2.6 + 2.2 * c, knee: 9 - 4.5 * c });
    b.props(spot);
    return { w, up };
  };
  for (const t of [0, 0.2, 0.31, 0.43, 0.6, 0.8, 0.91, 1.03]) { const j = pose(t); log(`${t}: стопы ${j.w.toFixed(2)} подняты на ${cm(j.up)}, ${b.text()}`); }
  return film(b, log, {
    dur: T.total, fps: 30, pose, phases: [{ id: 'top', dur: T.off }, { id: 'down', dur: T.air }, { id: 'touch', dur: half - T.air }, { id: 'up', dur: T.air }, { id: 'top', dur: half - T.off - T.air }],
    levels: { rectus_abdominis: 1, external_oblique: 0.6, internal_oblique: 0.6, transversus_abdominis: 0.6, deltoid_anterior: 0.5, gluteus_medius: 0.6, gluteus_maximus: 0.4, triceps: 0.3 }, gear: () => [flat(0.68, 1.95, 0.9)],
  });
}

/** Планка на левой ладони: правая рука тянет гантель от пола к поясу. Вес заранее уходит на левую руку, таз не поворачивается. */
export function plankRow(fig, log) {
  const T = { hand: 1.262, half: 0.17, kg: 12, foot: 0.29, sway: 0.062, roll: 3 }, y = BELL_Y[T.kg];
  const H = palm(fig, log, 8), b = new OnHands(fig, { hand: H, floor: 0, feet: { x: T.foot, z: 0, yaw: 6 }, spine: [-1, -2, -1, 0, 1], neck: -5 }), spot = placed(H, T.half, T.hand, 0);
  b.grasp(held(fig, log, KNURL, 6), ['r']);
  const low = V(-0.205, y, T.hand - 0.012);
  let top = null, at = null;
  const body = (p, w, v) => { b.blades({ r: lerp(6, -13, v), l: 9 }, { r: -4, l: -4 }); b.spine = { flexion: [-1, -2, -1, 0, 1], rotation: lerp(0, -T.roll, v) / 5 }; b.lay({ at: V(T.sway * w, p.y, p.z), line: 1.2, knee: 3 }); };
  at = level(b, (p) => body(p, 0.4, 0), { z: T.hand, s: 'l', spot, bend: 5 });
  /** v — путь гантели, w — насколько тело ушло на левую руку. */
  const pose = (v, w) => {
    body(at, w, v);
    top ??= (() => { body(at, 1, 1); const W = b.world(), c = b.chest(W), h = b.hips(W), d = h.clone().sub(c); const p = c.clone().addScaledVector(d, 0.6); body(at, w, v); return V(-0.245 + T.sway, p.y + 0.005, p.z); })();
    b.prop('l', spot);
    hang(b, 'r', { c: bezier(low, V(lerp(low.x, top.x, 0.7), lerp(low.y, top.y, 0.5), low.z - 0.03), top, v), axis: V(0.06 * v, 0, -1), pole: V(-0.35, 0, -1).lerp(V(-0.22, 1, -0.35), v) });
  };
  for (const v of [0, 0.25, 0.5, 0.75, 1]) { pose(v, 1); log(`гантель ${v}: ${b.text()}`); const m = b.com([[0.16, b.hand('r').hold]]); log(`   рукоять ${xyz(b.hand('r').hold)}, центр тяжести с гантелью x ${cm(m.x)}, внутри опоры на ${cm(b.balance() / 100)} см без гантели`); }
  const c = clock([['touch', 0.6], ['up', 1.0], ['top', 0.4], ['down', 1.4]]), total = c.total;
  // тело уходит на опорную руку до отрыва гантели и возвращается, когда она уже стоит
  const w = (t) => { const x = ((t % total) + total) % total; return 0.45 + 0.55 * (x < 0.6 ? 1 - ease(x, 0, 0.3) + ease(x, 0.3, 0.65) : 1); };
  const res = film(b, log, {
    dur: total, phases: c.phases, pose: (t) => { const k = c.k(t), v = k.id === 'touch' ? 0 : k.id === 'top' ? 1 : k.id === 'up' ? s5(k.x) : 1 - s5(k.x); pose(v, w(t)); },
    levels: { 'latissimus_dorsi@r': 1, 'teres_major@r': 0.8, 'deltoid_posterior@r': 0.6, 'biceps@r': 0.5, 'trapezius_middle@r': 0.5, abs: 0.5, 'deltoid_anterior@l': 0.5, 'triceps@l': 0.4 },
    gear: () => [],
  });
  return withBells(b, res, { kg: T.kg, sides: 'r' });
}

/** Медвежья походка: ладонь и противоположная стопа переставляются вместе, колени идут низко над полом, спина ровная. Человек остаётся в кадре, назад едет дорожка. */
export const bearCrawl = (fig, log) => spiderCrawl(fig, log, {
  way: 0.6, period: 2, duty: 0.56, chest: 0.52, hips: 0.575, mark: 0.2,
  hand: { x: 0.185, land: 0.175, yaw: 5, lift: 0.035, droop: 12 }, foot: { x: 0.12, land: -0.71, yaw: 5, lift: 0.045 }, elbow: [V(-0.45, 0.1, -1), V(-0.45, 0.1, -1)],
  knee: [V(-0.13, 0.12, -0.3), V(-0.12, -0.75, 0.75)], sole: ring([[0, 46], [0.3, 54], [0.56, 72], [0.78, 58]]),
  bend: 5, turn: 5, sway: 0.028, spine: [0, 1, 1, 0, 0], neck: -9, first: 0.45,
  levels: { deltoid_anterior: 1, deltoid_lateral: 0.6, quadriceps: 0.9, abs: 0.5, triceps: 0.35, pectoralis_major_clavicular: 0.35, serratus_anterior: 0.35 },
});

/**
 * «Медведь» на месте: колени на весу, гантель стоит у одной ладони, противоположная рука проходит под корпусом, берёт её и протягивает на свою сторону; потом — другой рукой.
 * Половина повтора считается для левой руки (гантель справа), вторая — её отражение.
 */
export function bearDrag(fig, log) {
  const T = { half: 0.2, kg: 10, x: 0.22, z: -0.18, chest: 0.532, sway: 0.075, follow: 0.7, roll: 12, pitch: 87, foot: { x: 0.18, z: -0.95, yaw: 5 }, phi: 58 }, TIME = { hold: 0.6, reach: 0.8, pull: 1.2, back: 12 / 15 }, y = BELL_Y[T.kg];
  const H = palm(fig, log, 6), b = new OnHands(fig, { hand: H, floor: 0 }), spot = placed(H, T.half, 0, 0), G = held(fig, log, KNURL, 6);
  b.grasp(G); const GRIP = b.fingers.r; b.fingers = { r: H.fingers, l: H.fingers };
  const lean = V(0.45, 0.1, -1), how = { straight: flip(lean), bent: flip(lean) }, cross = V(0.25, 0.05, -1), Z = V(0, 0, -1), half = TIME.hold + TIME.reach + TIME.pull + TIME.back;
  const soles = Object.fromEntries(SIDES.map((s) => [s, b.sole(s, T.foot, T.phi)]));
  /** sx — тело над правой (−1) или левой (1) ладонью, w — грудь повёрнута к гантели: левое плечо ниже. */
  const body = (sx, w) => {
    b.blades({ r: 8, l: lerp(8, 19, w) }, { r: -3, l: -3 }); b.spine = { flexion: [1, 1, 1, 0, 0], rotation: (-T.roll * w) / 5 }; b.neck = { flexion: [-7, -8, -8], rotation: (T.roll * w) / 4 };
    b.body({ at: V(T.sway * sx, T.chest, 0), pitch: T.pitch, yaw: (Math.asin((T.sway * sx * (1 - T.follow)) / 0.5) * 180) / Math.PI });
    for (const s of SIDES) b.ankleTo(s, soles[s]);
  };
  const bell = (k) => V(lerp(-T.x, T.x, k), y, T.z), floor = { p: flip(spot.p), q: flipQ(spot.q) };
  /** Левая кисть на рукояти: где она, когда гантель в этом месте. */
  const onBell = (k) => { hang(b, 'l', { c: bell(k), axis: Z, pole: cross, follow: 0.85, straight: 2 }); const W = b.world(); return { p: b.joint('hand_l', W), q: new THREE.Quaternion().setFromRotationMatrix(W[b.id('hand_l')]) }; };
  /** Кисть переносится над гранью гантели: rise и over — когда меняется высота и когда — место. */
  const go = (A, B, k, up, back, rise, over) => { const e = ease(k, ...over), h = 16 * (k * (1 - k)) ** 2, p = A.p.clone().lerp(B.p, e).add(V(0, up * h, back * h)); p.y = lerp(A.p.y, B.p.y, ease(k, ...rise)) + up * h; return { p, q: A.q.clone().slerp(B.q, ease(k, 0.05, 0.95)), pole: lean.clone().lerp(cross, e) }; };
  const pose = (t) => {
    const [t1, t2, t3] = [TIME.hold, TIME.hold + TIME.reach, TIME.hold + TIME.reach + TIME.pull], drag = ease(t, t2 + 0.22, t3 - 0.12), w = ease(t, t1 + 0.05, t2) * (1 - ease(t, t2 + 0.35, t3));
    body(lerp(1, -1, ease(t, 0, t1)), w);
    b.prop('r', spot, how);
    if (t <= t1) { b.fingers.l = H.fingers; b.prop('l', spot, how); return drag; }
    if (t < t2) { const k = (t - t1) / TIME.reach, B = onBell(0), g = go(floor, B, k, 0.075, -0.03, [0, 0.75], [0.08, 1]); b.fingers.l = fingersBetween(H.fingers, GRIP, 0.35 * ease(k, 0.1, 0.8)); b.info.l = armTo(b, 'l', g, { straight: 0 }); return drag; }
    if (t < t3) { onBell(drag); b.fingers.l = fingersBetween(H.fingers, GRIP, lerp(0.35, 1, ease(t, t2, t2 + 0.22)) - 0.25 * ease(t, t3 - 0.16, t3)); return drag; }
    const k = (t - t3) / TIME.back, C = onBell(1), g = go(C, floor, k, 0.055, -0.01, [0.3, 1], [0, 0.88]);
    g.pole = cross.clone().lerp(lean, ease(k, 0, 1)); b.fingers.l = fingersBetween(H.fingers, GRIP, 0.75 * (1 - ease(k, 0.12, 0.92))); b.info.l = armTo(b, 'l', g, { straight: 0 });
    return drag;
  };
  const kneeOver = () => cm(b.gap(b.patch('колени', /^(shin(_ease\d)?|thigh_ease2)_[rl]$/), Y, 0)), hand = b.patch('левая кисть', /^(hand|index|middle|ring|little|thumb)\w*_l$/);
  for (const t of [0, 0.6, 0.9, 1.2, 1.4, 1.7, 2, 2.3, 2.6, 2.9, 3.2]) { const k = pose(t); log(`${t}: гантель ${k.toFixed(2)}, плечи ${xyz(b.chest())}, таз ${xyz(b.hips())}, колени над полом ${kneeOver()}, левая рука: локоть ${b.info.l.bend.toFixed(0)}°${b.info.l.miss > 0.5 ? ` НЕ ДОСТАЁТ ${b.info.l.miss.toFixed(0)} мм` : ''} в ${xyz(b.joint('forearm_l'))}, кисть над полом ${cm(b.gap(hand, Y, 0))}, правая: локоть ${b.info.r.bend.toFixed(0)}°; центр тяжести x ${cm(b.com().x)} z ${cm(b.com().z)}`); }
  const flat7 = (p) => [round(p.x), round(p.y), round(p.z), 0, 0.70711, 0, 0.70711], times = [], phases = ['hold', 'reach', 'pull', 'back'].map((id) => ({ id, dur: TIME[id] }));
  const res = film(b, log, {
    dur: half, pose: (t) => { times.push(pose(t)); }, rest: (f) => [...f, ...f.map((o) => mirrored(fig, o))], phases: [...phases, ...phases],
    levels: { quadriceps: 0.9, rectus_abdominis: 1, external_oblique: 0.7, internal_oblique: 0.7, transversus_abdominis: 0.8, deltoid_anterior: 0.6, triceps: 0.35, latissimus_dorsi: 0.3 }, gear: () => [{ kind: 'dumbbell', kg: T.kg, r: KNURL }],
  });
  return { ...res, extra: { ...res.extra, tracks: { bell: [...times.map((k) => flat7(bell(k))), ...times.map((k) => flat7(flip(bell(k))))] } } };
}
