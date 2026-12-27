// Растяжка и подвижность спины.
import { V, lerp, rad, round, s5, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, cm, taking } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { cycle } from './lib/cycle.mjs';
import { openHand } from './lib/hands.mjs';
import { LOOSE } from './lib/posterior-arms.mjs';
import { chestLift } from './lib/posterior2-prone.mjs';
import { prone } from './lib/raises-prone.mjs';
import { palmDown, shape, shinDown, touches } from './lib/yoga-floor.mjs';
import { F, aloft, course, hovering, later, taut, wing } from './lib/mobback-prone.mjs';
import { halfKneel, onLeg } from './lib/cablats1.mjs';
import { arc, part } from './lib/plankwork.mjs';
import { root } from './lib/solve.mjs';
import { sink } from './lib/squat-body.mjs';
import { scorpion } from './lib/mobback-cross.mjs';
import { elbowTurn, opening, squatTurn } from './lib/mobback-turn.mjs';
import { beyond, chestToWall, deepening, elbowsUp, limb, mixAll, sideReach, sitBack, slideAway } from './lib/mobback-lean.mjs';

const mat = (z, length, width = 0.7) => ({ kind: 'mat', width, length, thick: F, z });
/** Дыхание, пока поза держится: на вдохе грудь чуть выше. */
const breathing = (t, each) => 0.35 * Math.cos((2 * Math.PI * t) / each);

/** Где лоб касается опоры: z самой низкой точки головы. */
const brow = (b) => { const P = b.surface(b.patch('face', /^head/, (p, n) => n[2] > 0.2)); let y = 9, z = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < y) { y = P[i + 1]; z = P[i + 2]; } return z; };

export const moves = {
  // Лоб на сложенном полотенце, прямые руки в стороны ладонями вниз: лопатки сводятся, руки поднимаются и держатся три секунды
  'n996': (fig, log) => {
    const b = new Body(fig), towel = 0.036;
    prone(b, F, {}, log);
    const face = b.patch('face', /^head/, (p, n) => n[2] > 0.2);
    let lo = -8, hi = 14; // лоб лежит на полотенце
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; b.neck = { flexion: m }; if (b.gap(face, Y, F + towel) > -0.004) lo = m; else hi = m; }
    const arms = wing(b, openHand(fig, LOOSE)), low = { up: [90, -9], fore: [88, -12], roll: 88, tip: 2, blade: [3, 2] }, high = { up: [90, 4], fore: [88, 0], roll: 88, tip: -3, blade: [-15, -4] };
    const pose = (u) => arms({ up: low.up.map((v, i) => lerp(v, high.up[i], u)), fore: low.fore.map((v, i) => lerp(v, high.fore[i], u)), roll: 88, tip: lerp(low.tip, high.tip, u), blade: low.blade.map((v, i) => lerp(v, high.blade[i], u)) });
    for (const u of [0, 0.5, 1]) hovering(b, log, `u ${u}`, pose(u));
    const h = b.joint('head');
    log(`шея ${b.neck.flexion.toFixed(1)}° на сустав, голова ${h.toArray().map(cm).join(':')}`);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 3 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.5 }]), pose: (u) => void pose(u),
      levels: { trapezius_middle: 1, rhomboids: 0.9, trapezius_lower: 0.6, deltoid_posterior: 0.8, infraspinatus: 0.4, teres_minor: 0.4 },
      gear: () => [mat(-0.6, 1.86, 0.78), { kind: 'mbkfold', at: [0, round(brow(b))], floor: F, width: 0.24, length: 0.17, thick: towel, press: 0.003 }],
    });
  },

  // Грудь чуть поднята и не опускается, руки складываются в буквы: Y — W — T — W — Y, большие пальцы вверх
  'n1140': (fig, log) => {
    const b = new Body(fig), lay = chestLift(b, { low: { spine: [0, 1, 3, 5, 6], protraction: 6, elevation: 0 }, up: { pitch: 86.5, spine: [-1, -1, -1, 0, 0], neck: [-1, -1, -1], protraction: -8, elevation: 0 } }, log);
    lay(1);
    const arms = wing(b, openHand(fig, LOOSE));
    const Yy = { up: [47, 9], fore: [41, 6], roll: 8, tip: 0, blade: [-4, 6] }, W = { up: [107, 5], fore: [13, 11], roll: 4, tip: 0, blade: [-15, -5] }, T = { up: [92, 9], fore: [86, 6], roll: 6, tip: 0, blade: [-15, -2] };
    const C = course([{ id: 'hold', dur: 2.4, at: Yy }, { id: 'w', dur: 1.3, at: W }, { id: 'w', dur: 1.6, at: W }, { id: 't', dur: 1.3, at: T }, { id: 't', dur: 2.2, at: T }, { id: 'w2', dur: 1.3, at: W }, { id: 'w2', dur: 1.4, at: W }, { id: 'y', dur: 1.4, at: Yy }]);
    for (const [k, p] of [['Y', Yy], ['W', W], ['T', T]]) hovering(b, log, k, arms(p));
    touches(b, log, 'тело');
    return cycle(b, log, {
      rhythm: C.rhythm, pose: (_, t) => { const k = breathing(t, C.rhythm.total / 3); lay(1, [k, k, k, k, k].map((v) => -v)); arms(C.at(t)); },
      levels: { trapezius_lower: 1, trapezius_middle: 1, rhomboids: 0.8, deltoid_posterior: 0.8, infraspinatus: 0.5, teres_minor: 0.5, deltoid_lateral: 0.4, erector_spinae: 0.35 },
      gear: () => [mat(-0.1, 1.95, 0.78)],
    });
  },

  // Руки над полом описывают дугу: вытянуты за головой — через стороны — к бёдрам и обратно, ладони всё время к полу
  'n1192': (fig, log) => {
    const b = new Body(fig), lay = chestLift(b, { low: { spine: [0, 1, 3, 5, 6], protraction: 6, elevation: 0 }, up: { pitch: 87, spine: [-1, -1, -1, 0, 1], neck: [-1, 0, 0], protraction: -8, elevation: 0 } }, log);
    lay(1);
    const arms = wing(b, openHand(fig, LOOSE));
    // u: 0 — за головой, 1 — у бёдер
    const at = (u) => {
      const a = lerp(13, 164, u), s = Math.sin(rad(a)), back = Math.max(0, -Math.cos(rad(a)));
      return { up: [a, 6 + 1.5 * s], fore: [a + lerp(-5, 4, u), 1 + 2 * s], roll: 90, tip: -2, blade: [lerp(2, -10, Math.min(1, u * 1.6)) - 3 * s, lerp(12, -8, u) + 2 * back] };
    };
    for (const u of [0, 0.25, 0.5, 0.75, 1]) hovering(b, log, `u ${u}`, arms(at(u)));
    touches(b, log, 'тело');
    return cycle(b, log, {
      rhythm: later(tempo([{ id: 'up', dur: 2.4 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.6 }, { id: 'touch', dur: 0.4 }]), 1.4), pose: (u, t) => { const k = breathing(t, 5.9); lay(1, [k, k, k, k, k].map((v) => -v)); arms(at(u)); },
      levels: { deltoid_posterior: 1, trapezius_middle: 0.9, trapezius_lower: 0.9, rhomboids: 0.6, infraspinatus: 0.4, latissimus_dorsi: 0.35, erector_spinae: 0.35 },
      gear: () => [mat(-0.1, 1.95, 0.78)],
    });
  },

  // Грудь, руки и ноги на весу; двигаются только ноги: сходятся вместе и расходятся шире плеч
  'n1190': (fig, log) => {
    const b = new Body(fig), lay = aloft(b, { pitch: 88.5, spine: [-3, -4, -4, -3, -1], neck: [-1, -1, -1], thigh: -11 });
    lay(20);
    const arms = wing(b, openHand(fig, LOOSE)), Tt = { up: [92, 11], fore: [86, 7], roll: 6, tip: 0, blade: [-15, -3] };
    for (const a of [25, 12, -1.5]) { lay(a); hovering(b, log, `ноги ${a}°`, arms(Tt)); }
    const wide = 25, shut = -1.5, C = course([{ id: 'hold', dur: 0.5, at: { a: wide } }, { id: 'in', dur: 1.3, at: { a: shut } }, { id: 'in', dur: 0.4, at: { a: shut } }, { id: 'out', dur: 1.3, at: { a: wide } }]);
    return cycle(b, log, {
      rhythm: C.rhythm, pose: (_, t) => { lay(C.at(t).a, -breathing(t, C.rhythm.total)); arms(Tt); },
      levels: { lower_back: 1, gluteus_maximus: 0.8, gluteus_medius: 0.6, trapezius_middle: 0.6, trapezius_lower: 0.6, rhomboids: 0.5, deltoid_posterior: 0.6, hamstring: 0.5, abductors: 0.35 },
      gear: () => [mat(-0.1, 1.95, 0.78)],
    });
  },

  // Грудь и ноги чуть подняты; натянутое полотенце идёт от вытянутых рук под подбородком к верху груди и обратно
  'n1307': (fig, log) => {
    const R = 0.015, half = 0.31, b = new Body(fig, { ...gripFor(fig, R, 8, log), slant: 8 }), lay = aloft(b, { pitch: 88, spine: [-4, -5, -5, -4, -2], neck: [-2, -2, -2], thigh: -8 });
    lay(4);
    const S = b.joint('upper_arm_r'), P = taut(b, { half, far: V(0, S.y + 0.035, S.z + 0.555), mid: V(0, S.y - 0.115, S.z + 0.27), near: V(0, S.y - 0.115, S.z + 0.075), pole: [V(-1, 0.25, 0.1), V(-0.8, 0.45, -0.75)], blade: [[4, 12], [-12, -8]] }, log);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) P.report(u);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.1 }]), grips: 'r',
      pose: (u, t) => { lay(4, -breathing(t, 5)); return { at: { r: P.put(u) } }; },
      levels: { lower_back: 1, latissimus_dorsi: 0.8, teres_major: 0.6, trapezius_lower: 0.6, trapezius_middle: 0.6, rhomboids: 0.5, deltoid_posterior: 0.5, gluteus_maximus: 0.5, biceps: 0.3 },
      gear: () => [mat(-0.1, 1.95, 0.78), { kind: 'mbktaut', half, r: R, flat: [0.1, 0.014], tail: 0.11 }],
    });
  },

  // ---------- растяжка с опорой для рук ----------
  // На коленях перед скамьёй поперёк: локти на ней, ладони вместе, голова висит между руками; грудь уходит вниз, кисти — к лопаткам
  'n1135': (fig, log) => {
    const b = new Body(fig), top = 0.45, edge = 0.63, from = { low: 0.61, spine: [2, 2, 2, 1, 1], neck: [16, 16, 16], fold: 4, blade: [6, 4] }, to = { low: 0.505, spine: [-1, -3, -5, -5, -4], neck: [21, 21, 21], fold: 54, blade: [10, 12] };
    const P = elbowsUp(b, { knee: { x: 0.1, z: 0, inward: 0.02 }, elbow: { x: 0.15, z: edge + 0.03 }, top, edge, form: (w) => mixAll(from, to, w) }, log);
    for (const w of [0, 0.33, 0.67, 1, 1.05]) P.report(w);
    const rhythm = tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.2 }]), w = deepening(rhythm, { by: 0.05, lift: 0.05 });
    return cycle(b, log, {
      rhythm, pose: (_, t) => void P.put(w(t)),
      levels: { latissimus_dorsi: 1, triceps: 0.9, teres_major: 0.8, pectoralis_major_sternocostal: 0.4, deltoid_posterior: 0.35 },
      gear: () => [mat(-0.1, 1.1, 0.6), { kind: 'bench', top, width: 0.3, length: 1.15, thick: 0.08, from: -0.575, alone: true, at: [0, round(edge + 0.15), 90] }],
    });
  },

  // У торца скамьи: локти стоят на нём и всё время согнуты, таз отходит к пяткам, грудь опускается и остаётся внизу
  'n1448': (fig, log) => {
    const b = new Body(fig), top = 0.45, edge = 0.54, from = { low: 0.6, spine: [3, 3, 3, 2, 1], neck: [18, 18, 18], fold: 8, blade: [6, 4] }, to = { low: 0.5, spine: [0, -2, -4, -4, -4], neck: [21, 21, 21], fold: 26, blade: [8, 12] };
    const P = elbowsUp(b, { knee: { x: 0.11, z: 0, inward: 0.02 }, elbow: { x: 0.14, z: edge + 0.03 }, top, edge, form: (w) => mixAll(from, to, w) }, log);
    for (const w of [0, 0.33, 0.67, 1, 1.12]) P.report(w);
    const rhythm = tempo([{ id: 'hold', dur: 6.4 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2 }]), w = deepening(rhythm, { by: 0.12, lift: 0.08, breaths: 2 });
    return cycle(b, log, {
      rhythm, pose: (_, t) => void P.put(w(t)),
      levels: { latissimus_dorsi: 1, triceps: 0.9, teres_major: 0.8, pectoralis_major_sternocostal: 0.35, deltoid_posterior: 0.35 },
      gear: () => [mat(-0.12, 1.1, 0.6), { kind: 'bench', top, width: 0.35, length: 1.15, thick: 0.08, from: -0.575, alone: true, at: [0, round(edge + 0.575), 180] }],
    });
  },

  // Ладони на стене выше плеч: таз уходит назад, прямые руки вытягиваются над головой, грудь опускается между ними
  'n1691': (fig, log) => {
    const b = new Body(fig), wall = 0.88, from = { pitch: 34, spine: [1, 1, 1, 1, 1], neck: [-3, -3, -3], knee: 6, bend: 14, blade: [8, 4] }, to = { pitch: 74, spine: [0, -2, -4, -5, -4], neck: [-1, 0, 1], knee: 12, bend: 4, blade: [6, 14] };
    const P = chestToWall(b, { feet: { x: 0.11, z: 0, yaw: 6 }, hand: { x: 0.19, y: 1.42 }, wall, form: (w) => mixAll(from, to, w) }, log);
    for (const w of [0, 0.25, 0.5, 0.75, 1, 1.08]) P.report(w);
    const rhythm = tempo([{ id: 'hold', dur: 6 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.2 }]), w = deepening(rhythm, { by: 0.08, lift: 0.05, breaths: 2 });
    return cycle(b, log, {
      rhythm, pose: (_, t) => void P.put(w(t)),
      levels: { latissimus_dorsi: 1, teres_major: 0.8, pectoralis_major_sternocostal: 0.6, pectoralis_major_abdominal: 0.6, triceps_long: 0.4, deltoid_posterior: 0.35 },
      gear: () => [{ kind: 'wall', z: wall, width: 1.4, height: 2.1 }],
    });
  },

  // Сидя, прямые руки в пол позади пальцами назад: стопы переступают, таз скользит вперёд, плечи опускаются
  'n1516': (fig, log) => {
    const b = new Body(fig), from = { z: 0, spine: [2, 3, 3, 3, 2], neck: [3, 3, 3], blade: [-2, 4], bend: 4 }, to = { z: 0.21, spine: [1, 1, 0, -1, -1], neck: [5, 6, 6], blade: [-10, 8], bend: 3 };
    const step = (x, a, c) => { const k = Math.min(1, Math.max(0, (x - a) / (c - a))); return { go: k * k * (3 - 2 * k), up: Math.sin(Math.PI * k) ** 2 * 0.035 }; };
    let now = 0;
    const legs = () => SIDES.map((s) => { const m = s === 'r' ? step(now, 0.04, 0.5) : step(now, 0.42, 0.9); return b.step(s, { x: 0.13, z: 0.5 + 0.21 * m.go, y: F + m.up, yaw: 8, pole: V(s === 'r' ? -0.15 : 0.15, 1, 0) }); });
    const P = slideAway(b, { hand: { x: 0.2, z: -0.4 }, turn: V(-0.42, 0, -1), form: (w) => { now = w; return mixAll(from, to, w); }, legs }, log);
    for (const w of [0, 0.25, 0.5, 0.75, 1, 1.06]) P.report(w);
    const rhythm = tempo([{ id: 'hold', dur: 4.4 }, { id: 'down', dur: 2.6 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.8 }]), w = deepening(rhythm, { by: 0.06, lift: 0.05 });
    return cycle(b, log, {
      rhythm, pose: (_, t) => void P.put(w(t)),
      levels: { deltoid_anterior: 1, pectoralis_major_clavicular: 0.8, pectoralis_major_sternocostal: 0.6, biceps: 0.6, coracobrachialis: 0.4 },
      gear: () => [mat(0.1, 1.73, 0.66)],
    });
  },

  // Руки держат перекладину, стопы остаются на полу: колени сгибаются, тело повисает на прямых руках, и вес тянет широчайшие
  'n1572': (fig, log) => {
    const r = 0.016, slant = 12, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), height = 1.74, P0 = V(-0.29, height, 0), by = 0.06;
    const from = { z: -0.07, pitch: 4, spine: [1, 1, 1, 1, 1], neck: [0, 0, 0], blade: [4, 4], bend: 91, wrist: 4 }, to = { z: -0.25, pitch: 15, spine: [3, 4, 4, 3, 2], neck: [4, 4, 4], blade: [8, 18], bend: 4, wrist: 8 };
    const P = sitBack(b, { P: P0, feet: { x: 0.13, z: 0.08, yaw: 8 }, form: beyond(from, to, { z: -0.262, blade: [10, 25], neck: [6, 6, 6] }, by) }, log);
    for (const w of [0, 0.25, 0.5, 0.75, 1, 1.06]) P.report(w);
    const rhythm = tempo([{ id: 'hold', dur: 6 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.2 }]), w = deepening(rhythm, { by, lift: 0.04, breaths: 2 });
    return cycle(b, log, {
      rhythm, grips: 'r', pose: (_, t) => { P.put(w(t)); return { at: { r: P0, l: V(0.29, height, 0) } }; },
      levels: { latissimus_dorsi: 1, teres_major: 0.8, trapezius_lower: 0.4, rhomboids: 0.35, triceps_long: 0.35 },
      gear: () => [{ kind: 'lowbar', height, z: 0, half: 0.6, r }],
    });
  },

  // Стоя: рука поднимается через сторону над головой, корпус наклоняется в другую сторону; потом наоборот
  'n1532': (fig, log) => {
    const b = new Body(fig), S = sideReach(b, { feet: { x: 0.17, z: 0, yaw: 10 }, tall: 0.872, bend: [6, 7, 7, 6, 4], neck: 3, shift: 0.05, over: 4, soft: openHand(fig, LOOSE) }, log);
    for (const w of [0, 0.3, 0.6, 1, 1.06]) { const { legs, work } = S.put(Math.min(1, w), w), c = b.com(); log(`${w}: колени ${legs.map((k) => k.knee.toFixed(0)).join(' ')}°, центр тяжести ${cm(c.x)}:${cm(c.z)}, кисть r ${b.joint('hand_r').toArray().map(cm).join(':')}, предплечье ${work.supination.toFixed(0)}°, кисть l ${b.joint('hand_l').toArray().map(cm).join(':')}, до бедра ${S.near().hand.toFixed(0)} мм, рука до головы ${S.near().head.toFixed(0)} мм`); }
    // touch — поднимается рука, up — наклон, down — корпус выпрямляется, и рука опускается
    const rhythm = taking([{ id: 'touch', dur: 1.6 }, { id: 'up', dur: 1.8 }, { id: 'hold', dur: 2 }, { id: 'down', dur: 2.5 }], { first: 2 }), ease = (x) => s5(Math.min(1, Math.max(0, x)));
    return cycle(b, log, {
      rhythm, pose: (_, t) => {
        const p = rhythm.phases.find((f) => t < f.to) ?? rhythm.phases.at(-1), x = t - p.from, k = x / (p.to - p.from);
        if (p.id === 'touch') S.put(ease(x / 2.1), 0, p.side);
        else if (p.id === 'up') S.put(ease((x + 1.6) / 2.1), ease(k), p.side);
        else if (p.id === 'hold') S.put(1, 1 + 0.06 * Math.sin(Math.PI * k) ** 2, p.side);
        else S.put(1 - ease((x - 0.4) / 2.1), 1 - ease(k / 0.72), p.side);
      },
      levels: { latissimus_dorsi: 1, external_oblique: 1, internal_oblique: 0.6, quadratus_lumborum: 0.6, teres_major: 0.5 },
      gear: () => [],
    });
  },

  // ---------- повороты грудного отдела ----------
  // На четвереньках, левая кисть у затылка: локоть уходит под грудь к опорной руке, потом раскрывается к потолку
  'n1136': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }), base = 0.485, palm = palmDown(H, { x: 0.13, z: base / 2, yaw: 4 }), spot = shinDown(fig, { x: 0.1, z: -base / 2 });
    shape(b, { spine: [1, 1, 0, -1, -1], neck: [-3, -3, -3] }); b.pitch = 90; b.hipsAt(V(0, 0.47, -base / 2));
    const from = { turn: -36, look: -10, spine: [2, 3, 3, 3, 2], neck: [3, 3, 3], prop: [0, -2], blade: [16, 2], pole: [-0.12, -0.2, 1] }, to = { turn: 46, look: 34, spine: [0, 0, 0, 0, 0], neck: [-3, -3, -3], prop: [14, -2], blade: [-16, 0], pole: [-1, 0.15, -0.3] };
    const P = elbowTurn(b, { palm, spot, form: (u) => { const f = mixAll(from, to, u); return { ...f, pole: V(...f.pole) }; } }, log);
    b.fingers.r = H.fingers;
    for (const u of [0, 0.25, 0.5, 0.75, 1]) P.report(u);
    touches(b, log, 'итог');
    return cycle(b, log, {
      rhythm: tempo([{ id: 'hold', dur: 1 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.4 }]), pose: (u) => void P.put(u),
      levels: { obliques: 1, rhomboids: 0.8, trapezius_middle: 0.8, lower_back: 0.6, latissimus_dorsi: 0.4, deltoid_posterior: 0.35 },
      gear: () => [mat(-0.1, 1.73, 0.7)],
    });
  },

  // На правом колене правым боком к стене: левая рука раскрывается в сторону и назад, грудь и взгляд идут за ней, таз не двигается
  'n1499': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 2, curl: [6, 8, 6] });
    for (const s of SIDES) b.fingers[s] = H.fingers;
    halfKneel(b, log, { lean: 0, thigh: 2 });
    const put = opening(b, { H, turn: 48, look: 30, open: [-15.6, 154] });
    for (const v of [0, 0.25, 0.5, 0.75, 1]) { const r = put(v); log(`${v}: кисти ${b.joint('hand_l').toArray().map(cm).join(':')} и ${b.joint('hand_r').toArray().map(cm).join(':')}, предплечья ${r.l.supination.toFixed(0)}° ${r.r.supination.toFixed(0)}°`); }
    // раскрывание — одно движение: первая половина на вдохе (touch), вторая на выдохе (up)
    const rhythm = tempo([{ id: 'hold', dur: 1.4 }, { id: 'down', dur: 2.8 }, { id: 'touch', dur: 1.7 }, { id: 'up', dur: 1.8 }]), ease = (x) => s5(Math.min(1, Math.max(0, x))), at = rhythm.phases.find((p) => p.id === 'touch').from;
    return cycle(b, log, {
      rhythm, pose: (_, t) => { put(t < 1.4 ? 1 + 0.02 * Math.sin((Math.PI * t) / 1.4) ** 2 : t < at ? 1 - ease((t - 1.4) / 2.8) : ease((t - at - 0.3) / 3.2)); },
      levels: { 'pectoralis_major_sternocostal@l': 1, 'pectoralis_major_clavicular@l': 0.8, 'deltoid_anterior@l': 0.6, obliques: 0.8, rhomboids: 0.6, trapezius_middle: 0.6, lower_back: 0.4 },
      gear: () => [mat(-0.12, 1.4, 0.6), { kind: 'wall', x: -0.38, z: 0.05, turn: 90, width: 1.7, height: 1.75 }],
    });
  },

  // Глубокий присед, пятки на полу: правая кисть держит левую голень у голеностопа, грудь раскрывается влево, и левый локоть смотрит вверх
  'n1624': (fig, log) => {
    const b = new Body(fig);
    const from = { lean: 56, spine: [6, 6, 6, 5, 3], neck: [-6, -6, -6], turn: -4, look: 0, prop: [16, 2], blade: [6, 0], elbow: [1, -0.4, 0] }, to = { lean: 43, spine: [3, 3, 2, 1, 0], neck: [-6, -6, -6], turn: 60, look: 36, prop: [16, 4], blade: [-18, 6], elbow: [1, 0.9, -0.5] };
    const palm = { at: [0.11, -0.07], dir: [-1, 0.15] }, palmUp = { at: [0.11, -0.07], dir: [-0.85, -0.5] };
    const P = squatTurn(b, { foot: { x: 0.21, yaw: 28, knee: 32 }, bend: 136, form: (u) => ({ ...mixAll(from, to, u), palm: u < 0.5 ? palm : palmUp }) }, log);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) P.report(u);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'hold', dur: 1.4 }, { id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.3 }]), pose: (u) => void P.put(u),
      levels: { obliques: 1, rhomboids: 0.8, trapezius_middle: 0.8, lower_back: 0.6, adductor_longus: 0.5, adductor_magnus: 0.5, gluteus_maximus: 0.4 },
      gear: () => [],
    });
  },

  // ---------- упор лёжа и наклон ----------
  // Из упора лёжа: колено к груди, согнутая нога вверх, таз разворачивается, и стопа опускается за опорной ногой; ладони и грудь остаются на месте
  'n1187': (fig, log) => {
    const S = scorpion(fig, log, { keys: {
      knee: { high: 0.52, side: 0.02, spine: [8, 8, 7, 6, 4], neck: [0, 0, 0], blade: [14, -4], leg: { flex: 104, out: 6, spin: 0, knee: 130, point: 45 } },
      lift: { turn: -10, tip: 6, high: 0.455, side: 0.02, spine: [-1, -3, -3, -2, 0], neck: [-4, -4, -4], blade: [9, -4], shear: 4, leg: { flex: -14, out: 4, spin: 4, knee: 92, point: 30 } },
      cross: { turn: -66, tip: 60, high: 0.41, side: 0.01, spine: [-2, -4, -4, -2, 0], neck: [-3, -3, -3], blade: [9, -4], shear: 36, leg: { flex: -17, out: -18, spin: 48, knee: 74, point: 46 } },
    } }), { K } = S, tell = (name, k, back) => { const m = S.mix(k, back); S.report(name, m.body, m.leg); };
    S.report('планка', K.plank.body, K.plank.leg, 1);
    for (const k of [0.1, 0.25, 0.5, 0.75, 1]) tell(`колено ${k}`, [Math.min(1, k * 1.25), k, 0, 0]);
    for (const k of [0.25, 0.5, 1]) tell(`вверх ${k}`, [1, 1, k, 0]);
    for (const k of [0.5, 1]) tell(`поворот ${k}`, [1, 1, 1, k]);
    for (const k of [[0.3, 0.1], [0.6, 0.3], [0.85, 0.6], [1, 0.9]]) tell(`назад ${k}`, [1, 1, 1, 1], k);
    const plan = [{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.35 }, { id: 'lift', dur: 1.35 }, { id: 'cross', dur: 1.7 }, { id: 'hold', dur: 0.55 }, { id: 'down', dur: 2.1 }], rhythm = taking(plan, { first: 4 }), half = rhythm.total / 2, from = plan.slice(0, 4).reduce((a, p) => a + p.dur, 0);
    return cycle(S.b, log, {
      rhythm, pose: (_, time) => {
        const x = (time + from) % rhythm.total, s = x < half ? 'r' : 'l', t = x % half; // t — от начала планки
        const m = S.mix([part(t, 0.2, 1.4), part(t, 0.33, 1.72), part(t, 1.66, 3.12), part(t, 2.84, 4.75)], [part(t, 5.3, 7.05), part(t, 5.55, 7.38)]);
        S.put(m.body, m.leg, Math.max(1 - part(t, 0.33, 0.62), part(t, 7, 7.4)), s);
      },
      levels: { obliques: 1, gluteus_maximus: 0.9, rectus_abdominis: 0.7, psoas_major: 0.5, iliacus: 0.5, lower_back: 0.5, serratus_anterior: 0.4, triceps: 0.3 },
      gear: () => [mat(-0.52, 1.95, 0.78)],
    });
  },

  // Наклон, левая ладонь на левом колене: прямая правая рука поднимается от пола вперёд и в сторону, выше головы, большой палец вверх; лопатка остаётся внизу
  'n1511': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, LOOSE), feet = { x: 0.15, z: 0, yaw: 8 };
    for (const s of SIDES) b.fingers[s] = H.fingers;
    b.spine = { flexion: [1, 1, 0, 0, 0] }; b.neck = { flexion: [-5, -5, -5] };
    Object.assign(b.arm.l, { protraction: 6, elevation: -2 });
    const mid = b.arch(feet), set = (z) => sink(b, { feet, knee: 34, z, lean: 74 });
    set(root((z) => { set(z); return b.com().z - mid; }, -0.2, -0.19, 1e-6));
    const prop = onLeg(b, 1, log, { n: V(0.15, 0.85, 0.5), dir: V(-0.35, -0.3, 0.85), pole: V(0.9, 0.25, -0.5), up: 0.06, wrist: -45 });
    { const w = b.world(), j = (n) => b.joint(n, w).toArray().map(cm).join(':'); log(`левая рука: плечо ${j('upper_arm_l')}, локоть ${j('forearm_l')}, запястье ${j('hand_l')}, середина ладони ${b.hand('l', w).hold.toArray().map(cm).join(':')}, колено ${j('shin_l')}, таз ${j('thigh_l')}`); }
    // k: 0 — рука висит, 1 — поднята
    const put = (k) => {
      Object.assign(b.arm.r, { protraction: lerp(-7, -15, k), elevation: lerp(-7, -2, k) });
      const d = arc(V(-0.05, -1, 0.06), V(-0.7, 0.33, 0.635), k);
      return limb(b, 'r', H, d, arc(V(1, 0, 0.15), V(0.68, 0, 0.72), k), lerp(8, 5, k), arc(V(-0.5, 0, -1), V(-0.35, -1, 0.1), k));
    };
    for (const k of [0, 0.25, 0.5, 0.75, 1]) { const r = put(k), w = b.world(); log(`${k}: кисть ${b.joint('hand_r', w).toArray().map(cm).join(':')}, плечо ${b.joint('upper_arm_r', w).toArray().map(cm).join(':')}, голова ${b.joint('head', w).toArray().map(cm).join(':')}, таз ${b.hips(w).toArray().map(cm).join(':')}, предплечье ${r.supination.toFixed(0)}°`); }
    touches(b, log, 'итог');
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 1 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.7 }]), pose: (u) => { put(u); prop(12); },
      levels: { 'trapezius_lower@r': 1, 'trapezius_middle@r': 0.7, 'rhomboids@r': 0.6, 'deltoid_posterior@r': 0.6, 'deltoid_lateral@r': 0.5, 'infraspinatus@r': 0.4, erector_spinae: 0.35 },
      gear: () => [],
    });
  },
};
