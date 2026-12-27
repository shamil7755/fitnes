// Растяжка и подвижность спины.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, cm } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { cycle } from './lib/cycle.mjs';
import { openHand } from './lib/hands.mjs';
import { LOOSE } from './lib/posterior-arms.mjs';
import { chestLift } from './lib/posterior2-prone.mjs';
import { prone } from './lib/raises-prone.mjs';
import { touches } from './lib/yoga-floor.mjs';
import { F, aloft, course, hovering, later, taut, wing } from './lib/mobback-prone.mjs';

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
};
