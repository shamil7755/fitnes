// Дыхание, изометрия, повороты таза.
import { V, lerp, tempo } from './lib/kit.mjs';
import { SIDES, Y } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { air as legUp, alongside } from './lib/supine.mjs';
import { armTo } from './lib/flow-limbs.mjs';
import { side, sideQ, twoHands } from './lib/deadbug-prone.mjs';
import { armSpan } from './lib/yoga-floor.mjs';
import { tide } from './lib/breath-air.mjs';
import { F, bed, feet, onBack, wideArms } from './lib/breath-floor.mjs';
import { handsReport, onSkin, restingArm, skinReport } from './lib/breath-hands.mjs';


export const moves = {
  // Лёжа, колени согнуты: на выдохе живот уходит под рёбра и остаётся там, рёбра спокойно дышат. Таз и поясница не двигаются
  'n1505': (fig, log) => {
    const L = onBack(fig, { legs: (b) => feet(b, { x: 0.11, z: 0.52 }), shapes: [{ seat: -4, loin: 9, ribs: 2 }] }, log), { b } = L;
    const arms = alongside(b, 0, { out: 0.31, toe: 38, bend: 26, pole: V(-0.5, -0.3, -1) }, log);
    const air = tide([[0, -1, 0.1], [1.7, -0.92, 0.65], [3.6, -1, 0.1], [5.4, 0.55, 0.45], [5.8, 0.5, 0.4], [8.6, -1, 0.1]]);
    L.trunk(); arms(); L.report(0);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'hold', dur: 3.6 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.8 }]),
      pose: (_, t) => { L.trunk(); arms(); return { tracks: { air: L.air(air(t)) } }; },
      levels: { transversus_abdominis: 1, internal_oblique: 0.6, external_oblique: 0.45, rectus_abdominis: 0.45 },
      gear: () => bed(),
    });
  },

  // Поясница прижимается к коврику: таз подкручен прессом и ягодицами, пять секунд держится, потом отпускается
  'n1618': (fig, log) => {
    const L = onBack(fig, { legs: (b) => feet(b, { x: 0.115, z: 0.5 }), shapes: [{ seat: -6, loin: 23, ribs: 10 }, { seat: -2, loin: -8, ribs: -2 }] }, log), { b } = L;
    L.trunk(0.5);
    const arms = wideArms(b, log); // сбоку виден просвет под поясницей
    const rhythm = tempo([{ id: 'hold', dur: 5 }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.8 }]);
    const air = tide([[0, -0.45, 0], [1.3, -0.35, 0.5], [3.1, -0.45, 0], [4.2, -0.4, 0.4], [5, -0.42, 0.25], [6.9, 0.45, 0.6], [9, -0.45, 0]]);
    for (const u of [0, 1]) { L.trunk(u); arms(); L.report(u); }
    return cycle(b, log, {
      rhythm, pose: (u, t) => { L.trunk(u); arms(); return { tracks: { air: L.air(air(t)) } }; },
      levels: { rectus_abdominis: 1, gluteus_maximus: 0.8, transversus_abdominis: 0.6, external_oblique: 0.45, internal_oblique: 0.45 },
      gear: () => bed(),
    });
  },

  // Живот втянут и напряжён, ладони чувствуют его с боков; ничего не двигается, дышат только рёбра
  'n888': (fig, log) => {
    const L = onBack(fig, { legs: (b) => feet(b, { x: 0.11, z: 0.5 }), shapes: [{ seat: -4, loin: 7, ribs: 1 }] }, log), { b } = L;
    L.trunk();
    L.air([-0.35, 0.3]);
    const spot = onSkin(b, 'r', { up: 0.15, turn: 62, dir: [1, -0.25], thumb: { flexion: -6, abduction: 24 } }, log), put = restingArm(b, 'r', spot, { floor: 0 }, log);
    b.fingers.l = b.fingers.r;
    const arms = (iters) => { const r = put(iters); b.mirror('r', ['arm']); return r; };
    const air = tide([[0, -0.38, 0.05], [2.2, -0.33, 0.8], [5, -0.38, 0.05], [7.2, -0.33, 0.8], [8.4, 0.35, 0.5], [9, 0.3, 0.45], [10.6, -0.38, 0.05]]);
    for (const a of [[-0.38, 0.05], [-0.33, 0.8], [0.35, 0.5]]) { L.air(a); const r = arms(80); log(`воздух ${a}: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°`); skinReport(b, log, 'в теле', ['r']); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'hold', dur: 7 }, { id: 'down', dur: 1.4 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.6 }]),
      pose: (_, t) => { L.trunk(); const a = L.air(air(t)); arms(); return { tracks: { air: a } }; },
      levels: { transversus_abdominis: 1, rectus_abdominis: 0.8, internal_oblique: 0.6, external_oblique: 0.6 },
      gear: () => bed(),
    });
  },

  // Стопы шире таза, ладони на низу живота: на вдохе живот поднимается, на выдохе сам опускается
  'n1660': (fig, log) => {
    const L = onBack(fig, { legs: (b) => SIDES.map((s) => b.step(s, { y: F, x: 0.2, z: 0.46, yaw: 24, pole: V(s === 'r' ? -0.55 : 0.55, 1, 0) })), shapes: [{ seat: -4, loin: 8, ribs: 2 }] }, log), { b } = L;
    L.trunk();
    L.air([0.3, 0.1]);
    const spot = onSkin(b, 'r', { up: 0.085, turn: 45, dir: [1, -0.55], thumb: { flexion: -6, abduction: 20 } }, log), put = restingArm(b, 'r', spot, { floor: 0 }, log);
    b.fingers.l = b.fingers.r;
    const arms = (iters) => { const r = put(iters); b.mirror('r', ['arm']); return r; };
    const air = tide([[0, 1, 0.5], [0.5, 1, 0.5], [5.3, -0.15, 0], [6, -0.15, 0], [10, 1, 0.5]]);
    for (const a of [[1, 0.5], [0.4, 0.2], [-0.15, 0]]) { L.air(a); const r = arms(80); log(`воздух ${a}: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°`); skinReport(b, log, 'в теле', ['r']); handsReport(b, log); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 4.8 }, { id: 'top', dur: 0.7 }, { id: 'down', dur: 4 }]),
      pose: (_, t) => { L.trunk(); const a = L.air(air(t)); arms(); return { tracks: { air: a } }; },
      levels: { pelvic_floor: 1, transversus_abdominis: 0.4, internal_oblique: 0.4, external_oblique: 0.3, rectus_abdominis: 0.3 },
      gear: () => bed(),
    });
  },

  // Руки вверх, колени над тазом: на вдохе расходятся рёбра и поднимается живот, на выдохе рёбра опускаются, поясница прижата
  'n1724': (fig, log) => {
    const L = onBack(fig, { legs: (b) => SIDES.map((s) => legUp(b, s, { thigh: 90, shin: 0, x: 0.085, point: 20 })), shapes: [{ seat: -4, loin: 5, ribs: 1 }, { seat: -3, loin: -6, ribs: -2 }] }, log), { b } = L;
    const { soft } = twoHands(fig), span = armSpan(fig, 4), up = V(-0.05, 1, 0.03).normalize(), q = soft.turn(V(-1, 0, 0), up);
    for (const s of SIDES) { b.fingers[s] = soft.fingers; b.aim(s, { u: Y, m: V(0, 0, -1), bend: 4, twist: 0 }); }
    const arms = () => SIDES.map((s) => armTo(b, s, { p: (S) => S.clone().addScaledVector(side(s, up), span), q: sideQ(s, q), pole: side(s, V(-0.6, 0, 0.8)) }, { straight: -8 }));
    const air = tide([[0, 0.8, 1], [0.4, 0.8, 1], [5.6, -0.3, -0.25], [6.2, -0.3, -0.25], [10, 0.8, 1]]);
    for (const u of [0, 1]) { L.trunk(u); arms(); L.report(u); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 5.2 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 3.8 }]),
      pose: (u, t) => { L.trunk(u); arms(); return { tracks: { air: L.air(air(t)) } }; },
      levels: { transversus_abdominis: 1, internal_oblique: 0.8, external_oblique: 0.6, rectus_abdominis: 0.6, iliacus: 0.3, psoas_major: 0.3 },
      gear: () => bed(-0.16, 1.7),
    });
  },

  // Стопы на стене, таз и колени под прямым углом: рёбра расходятся под ладонями, на выдохе опускаются, таз чуть подкручивается
  'n1641': (fig, log) => {
    const wall = 0.48, L = onBack(fig, { legs: (b) => SIDES.map((s) => b.step(s, { x: 0.1, z: wall, y: 0.538, tip: 90, yaw: 4, pole: V(s === 'r' ? -0.08 : 0.08, 1, 0) })), shapes: [{ seat: -4, loin: 6, ribs: 1 }, { seat: 7, loin: -6, ribs: -2 }] }, log), { b } = L;
    L.trunk(0.5);
    L.air([0.3, 0.4]);
    const spot = onSkin(b, 'r', { up: 0.255, turn: 60, dir: [1, -0.3], thumb: { flexion: -6, abduction: 24 } }, log), put = restingArm(b, 'r', spot, { floor: F }, log);
    b.fingers.l = b.fingers.r;
    const arms = (iters) => { const r = put(iters); b.mirror('r', ['arm']); return r; };
    const air = tide([[0, 0.7, 1], [0.4, 0.7, 1], [5.6, -0.25, -0.2], [6.2, -0.25, -0.2], [10, 0.7, 1]]);
    for (const [u, a] of [[0, [0.7, 1]], [0.5, [0.2, 0.4]], [1, [-0.25, -0.2]]]) { const l = L.trunk(u); L.air(a); const r = arms(80); L.report(u); log(`колено ${l[0].knee.toFixed(0)}°, кисть: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°`); skinReport(b, log, 'в теле', ['r']); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 5.2 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 3.8 }]),
      pose: (u, t) => { L.trunk(u); const a = L.air(air(t)); arms(); return { tracks: { air: a } }; },
      levels: { transversus_abdominis: 1, internal_oblique: 0.8, external_oblique: 0.6, rectus_abdominis: 0.4, hamstring: 0.4 },
      gear: () => [...bed(wall - 0.76, 1.5), { kind: 'wall', z: wall, width: 1.15, height: 0.95 }],
    });
  },
};
