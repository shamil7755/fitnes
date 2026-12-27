// Дыхание, изометрия, повороты таза.
import { V, lerp, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, Z, cm, taking } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { air as legUp, alongside, matGear } from './lib/supine.mjs';
import { footTurn } from './lib/asana-pose.mjs';
import { armTo } from './lib/flow-limbs.mjs';
import { side, sideQ, twoHands } from './lib/deadbug-prone.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { drape, into, keep, legShell } from './lib/stretch2-skin.mjs';
import { armSpan, legSpan } from './lib/yoga-floor.mjs';
import { layLeg } from './stretch2.mjs';
import { BREATHING, breathe, lungs, tide } from './lib/breath-air.mjs';
import { ankleCircle, bothWays, footRoom, hipCircle, onHips, shinAcross } from './lib/breath-circles.mjs';
import { F, bed, feet, onBack, propped, wideArms } from './lib/breath-floor.mjs';
import { overToV } from './lib/breath-roll.mjs';
import { handsReport, onSkin, restingArm, skinReport } from './lib/breath-hands.mjs';
import { glide, kneesOver, legAcross, steady, twister } from './lib/breath-twist.mjs';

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

  // Стоя: одна ладонь на животе, другая на груди. На вдохе сначала поднимается живот, за ним расходятся рёбра; плечи на месте
  'n1389': (fig, log) => {
    const own = lungs(fig), b = new Body(own), soft = [0.2, 0.2, 0, -0.4, -0.6];
    stand(b, { feet: { x: 0.105, z: 0, yaw: 9 }, hip: 0.8795, spine: [0.5, 0.5, 0, 0, 0], neck: [0, 0, 0] }, log);
    breathe(own, [0.4, 0.4]);
    const hands = { r: onSkin(b, 'r', { up: 0.135, turn: 16, dir: [1, 0.06], thumb: { flexion: -4, abduction: 20 } }, log), l: onSkin(b, 'l', { up: 0.325, turn: 16, dir: [1, 0.3], curl: [4, 8], thumb: { flexion: -4, abduction: 16 }, first: [2, 6, 2, 6, 2, 6, 2, 6, -10, 14, 4, 8, 8, 3, 0, 0] }, log) };
    const put = { r: restingArm(b, 'r', hands.r, { pole: V(-1, -0.45, -0.5) }, log), l: restingArm(b, 'l', hands.l, { pole: V(1, -0.8, -0.1) }, log) }, arms = (iters) => SIDES.map((s) => put[s](iters));
    const air = tide([[0, 1, 0.95], [0.5, 1, 0.95], [5.9, -0.25, -0.15], [6.4, -0.25, -0.15], [8.2, 0.6, 0.25], [10.2, 1, 0.95]]);
    const pose = (_, t) => {
      const a = air(t); // грудь раскрывается чуть-чуть, взгляд остаётся на месте
      b.spine = { flexion: [0.5, 0.5, 0, 0, 0].map((v, i) => v + soft[i] * a[1] * 1.6) }; b.neck = { flexion: [0.3, 0.3, 0.3].map((v) => v * a[1]) };
      breathe(own, a);
      const r = arms();
      return { tracks: { air: a }, r };
    };
    for (const t of [0, 3, 6, 8.2, 0]) { const { r } = pose(0, t); log(`${t} с: ошибка ${r.map((x) => x.error.toFixed(1)).join(' и ')}, довёрнуты на ${r.map((x) => x.tilt.toFixed(0)).join(' и ')}°`); skinReport(b, log, 'в теле'); }
    handsReport(b, log);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 5.4 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 3.8 }]), pose,
      levels: { intercostals: 1, serratus_anterior: 0.4, rectus_abdominis: 0.4, external_oblique: 0.5, transversus_abdominis: 0.4 },
      gear: () => [BREATHING],
    });
  },

  // Лёжа, бёдра отвесно: ладони давят в бёдра над коленями, бёдра — в ладони. На усилии ничего не двигается, потом руки и ноги отдыхают
  'n1504': (fig, log) => {
    const angle = (u) => lerp(103, 90, u), legs = (b, u) => SIDES.map((s) => legUp(b, s, { thigh: angle(u), shin: lerp(-6, 0, u), x: 0.09, point: 14 }));
    let now = 1;
    const L = onBack(fig, { legs: (b) => legs(b, now), shapes: [{ seat: -4, loin: 3, ribs: 0 }, { seat: -3, loin: -6, ribs: -2 }] }, log), { b } = L;
    const body = (u) => { now = u; for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(2, 9, u), elevation: lerp(0, -3, u) }); return L.trunk(u); };
    body(1);
    // ладонь лежит на передней стороне бедра чуть выше колена, пальцы — к колену
    const face = V(0, 0, -1), shell = legShell(b, 'r', { face }), H = drape(b, 'r', shell, { at: { s: 0.315, out: V(-0.12, 0, -1) }, dir: V(0.12, 1, 0), press: [5, 2], thumb: { flexion: -4, abduction: 22 }, lean: 0 }, log), on = keep(b, 'thigh_r', H), pole = V(-0.35, -1, 0.3);
    b.fingers.r = b.fingers.l = H.fingers;
    const arms = (iters = 50) => { const r = planted(b, 'r', { ...on(), pole }, { iters }); b.mirror('r', ['arm']); return r; };
    b.aimAt('r', on().p, pole, -80); arms(200);
    for (const u of [1, 0.5, 0, 0.5, 1]) { body(u); const r = arms(100); L.report(u); log(`руки: ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}; кисть в бедре ${into(b, b.patch('вся кисть r', /^(hand|thumb|index|middle|ring|little).*_r$/), b.patch('всё бедро r', /^(thigh|shin)(_ease\d)?_r$/)).mm.toFixed(1)} мм`); }
    const air = tide([[0, 0.05, 0.15], [5, -0.55, -0.2], [7.6, 0.7, 0.7], [9, 0.05, 0.15]]);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'hold', dur: 5 }, { id: 'down', dur: 1.2 }, { id: 'touch', dur: 1.4 }, { id: 'up', dur: 1.4 }]),
      pose: (u, t) => { body(u); L.air(air(t)); arms(); return { tracks: { air: air(t) } }; },
      levels: { rectus_abdominis: 1, external_oblique: 0.5, transversus_abdominis: 0.5, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.4, triceps: 0.3 },
      gear: () => bed(-0.16, 1.7),
    });
  },

  // Сидя, под пятками свёрнутое полотенце: бёдра напрягаются, колени выпрямляются и уходят вниз, носки — на себя
  'n1646': (fig, log) => {
    const roll = { radius: 0.036, floor: F }, sink = 0.007, top = F + roll.radius * 2 - sink, x = 0.105;
    let spot = null, knee = 0;
    const legs = (b, u = 1) => {
      footTurn(b, 'r', Y, Z);
      const bend = lerp(9, 0.5, u), h = b.heelOn('r', { x, z: 0, y: top, yaw: lerp(12, 3, u), up: lerp(66, 88, u), sink: 0 }), H = b.joint('thigh_r'), l = legSpan(b.fig, bend), p = V(h.p.x, h.p.y, H.z + Math.sqrt(l * l - (h.p.x - H.x) ** 2 - (h.p.y - H.y) ** 2));
      spot = p.z - h.p.z;
      const r = b.legTo('r', { p, q: h.q, pole: V(lerp(-0.2, -0.04, u), 1, 0) });
      b.leg.r.toes = { extension: lerp(4, 14, u) };
      b.mirror('r', ['leg']);
      knee = b.gap(b.patch('под коленом', /^(thigh|shin)(_ease\d)?_r$/, (q, n) => n[2] < -0.3 && q[1] > 0.32 && q[1] < 0.46), Y, F);
      return r;
    };
    let now = 1;
    const P = propped(fig, { lean: 35, spine: [2, 2, 2, 2, 1], neck: [6, 7, 7], legs: (b) => legs(b, now), hands: { x: 0.03, back: 0.12 } }, log), { b } = P;
    for (const u of [1, 0.5, 0]) { const r = legs(b, u); log(`u ${u}: колено ${r.knee.toFixed(1)}°, не достаёт ${r.miss.toFixed(1)} мм, под коленом ${cm(knee)} см, пятка на z ${cm(spot)}`); }
    legs(b, 1);
    const z = spot - 0.012, air = tide([[0, 0.1, 0.1], [2, 0.25, 0.6], [4.4, 0, 0.05], [6.2, 0.45, 0.6], [8, 0.1, 0.1]]);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'hold', dur: 5 }, { id: 'down', dur: 1 }, { id: 'touch', dur: 0.9 }, { id: 'up', dur: 1.1 }]),
      pose: (u, t) => { legs(b, u); P.arms(); return { tracks: { air: P.air(air(t)) } }; },
      levels: { quadriceps: 1, tibialis_anterior: 0.3 },
      gear: () => [{ kind: 'mat', width: 0.72, length: 1.62, thick: F, z: 0.25 }, { kind: 'towelroll', ...roll, z, width: 0.42 }, BREATHING],
    });
  },

  // Колени и стопы вместе: ноги уходят к полу то в одну сторону, то в другую, таз катится за ними, плечи и руки лежат
  'n1534': (fig, log) => {
    const L = twister(fig, { turn: (w) => 60 * w, chest: 2.5, want: { seat: -4, loin: 6, ribs: 2 }, legs: kneesOver({ x: 0.041, z: 0.5, yaw: 3, tilt: 81.5, knees: 0.075 }) }, log), { b } = L;
    const rhythm = taking([{ id: 'up', dur: 2.3 }, { id: 'hold', dur: 1.5 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }], { first: 1 }), half = rhythm.total / 2;
    const wave = [[0, -0.3, 0], [1.5, -0.25, 0.1], [3.6, 0.6, 0.7]], air = tide([...wave, ...wave.map(([t, ...a]) => [t + half, ...a]), [rhythm.total, -0.3, 0]]);
    for (const w of [0, 0.5, 1]) L.report(w);
    // колени уходят влево — тянется и светится правая сторона
    return cycle(b, log, {
      rhythm, levels: { gluteus_maximus: 0.9, gluteus_medius: 0.9, erector_spinae: 0.9, external_oblique: 0.6, internal_oblique: 0.5, tensor_fasciae_latae: 0.5 },
      pose: (_, t) => { const r = rhythm.u(t, 'r'), l = rhythm.u(t, 'l'); L.pose(Math.max(r, l), l > r ? 'r' : 'l'); return { tracks: { air: L.air(air(t)) } }; },
      gear: () => bed(),
    });
  },

  // Одна нога сгибается и идёт через тело к полу у противоположной руки, вторая лежит прямо; потом — другая
  'n1591': (fig, log) => {
    const legs = legAcross({ bend: 7, keys: [[0, 0, 0, 0, 0], [0.25, 45, -30, 4, 4], [0.5, 84, -16, 30, 28], [0.75, 100, 6, 78, 72], [1, 104, 27, 116, 98.4]] }), turn = glide([[0, 0], [0.25, 1], [0.5, 13], [0.75, 39], [1, 66]]);
    const L = twister(fig, { turn, chest: 3, want: { seat: -4, loin: 8, ribs: 2 }, legs }, log), { b } = L, way = steady((w) => { L.pose(w, 'r', 1); return [b.joint('foot_l'), b.joint('shin_l')]; }, 40);
    const rhythm = taking([{ id: 'up', dur: 2.4 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.3 }], { first: 1 }), half = rhythm.total / 2;
    const wave = [[0, -0.3, 0], [0.6, -0.3, 0.05], [3.05, 0.5, 0.6]], air = tide([...wave, ...wave.map(([t, ...a]) => [t + half, ...a]), [rhythm.total, -0.3, 0]]);
    for (const w of [0, 0.25, 0.5, 0.75, 1]) L.report(w);
    // правая нога уходит через тело влево — таз поворачивается влево
    return cycle(b, log, {
      rhythm, levels: { gluteus_maximus: 0.9, gluteus_medius: 0.8, external_oblique: 0.8, internal_oblique: 0.6, erector_spinae: 0.6, tensor_fasciae_latae: 0.4, iliacus: 0.4, psoas_major: 0.4 },
      pose: (_, t) => { const r = rhythm.u(t, 'r'), l = rhythm.u(t, 'l'); L.pose(way(Math.max(r, l)), l > r ? 'r' : 'l'); return { tracks: { air: L.air(air(t)) } }; },
      gear: () => bed(0.04, 1.86),
    });
  },

  // Прямые ноги уходят за голову, вес на верхе спины; потом круглая спина катится вперёд, и корпус с ногами поднимаются в угол
  'n1592': (fig, log) => {
    const H = openHand(fig, { spread: -3, curl: [0, 1, 2] }), b = dress(new Body(fig), H);
    const R = overToV(b, H, {
      over: [17, 19, 18, 13, 6], round: [17, 18, 17, 14, 10], high: [9, 8, 6, 4, 2], pelvis: [-174, -41], hip: [100, 106, 95], neck: [9, 4],
      top: F, z: 0.458, arms: { x: 0.27, z: 0.485, from: 0.03, to: 0.5, up: 8 },
    }, log);
    for (const w of [0, 0.25, 0.5, 0.75, 1]) R.report(w);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.9 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.2 }]),
      pose: (u) => void R.pose(u),
      levels: { rectus_abdominis: 1, transversus_abdominis: 0.6, external_oblique: 0.5, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.5, hamstring: 0.4, erector_spinae: 0.4 },
      gear: () => [matGear(-0.28, { length: 1.85 })],
    });
  },

  // Сидя, правая голень лежит на левом бедре и не поворачивается, стопа рисует круги: два в одну сторону, два в другую
  'n1535': (fig, log) => {
    let S = null;
    const legs = (b) => { S ??= shinAcross(b, { along: 0.85, out: 0.1, pole: V(-0.95, 0.12, 0.2) }); return [layLeg(b, 'l', { x: 0.12, bend: 6, roll: 10, point: 20 }), S.put()]; };
    const P = propped(fig, { lean: 34, spine: [2, 2, 2, 2, 1], neck: [6, 7, 7], legs, hands: { x: 0.035, back: 0.12 } }, log), { b } = P;
    S.settle(log);
    const circle = ankleCircle(b, { size: 22 }), { rhythm, angle } = bothWays({ turns: 2, each: 2.5 });
    const air = tide([[0, 0, 0], [2.2, 0.45, 0.6], [5.3, 0, 0], [7.5, 0.45, 0.6], [10.6, 0, 0]]);
    for (const a of [0, 90, 180, 270]) { S.put(circle(a)); log(`${a}°: носок ${b.joint('toes_r').toArray().map(cm).join(':')}; до левой ноги, мм: ${footRoom(b)}`); }
    return cycle(b, log, {
      rhythm, pose: (_, t) => { S.put(circle(angle(t))); P.arms(); return { tracks: { air: P.air(air(t)) } }; },
      levels: { 'tibialis_anterior@r': 1, 'fibularis_longus@r': 0.8, 'soleus@r': 0.8, 'extensor_digitorum_longus@r': 0.6, 'gastrocnemius_medial@r': 0.5, 'gastrocnemius_lateral@r': 0.5 },
      gear: () => [{ kind: 'mat', width: 0.72, length: 1.62, thick: F, z: 0.25 }, BREATHING],
    });
  },

  // Таз обходит широкий круг над стоящими стопами, руки на поясе едут с ним, голова остаётся на месте: два круга туда, два обратно
  'n1533': (fig, log) => {
    const b = new Body(fig), put = hipCircle(b, { feet: { x: 0.15, z: 0, yaw: 9 }, hip: 0.867, wide: [0.1, 0.085], tip: [3, 4] }, log), { rhythm, angle } = bothWays({ turns: 2, each: 3 });
    put.rest();
    const hands = onHips(b, { up: 0.14, fore: 0.01, back: 0.6 }, log);
    for (let a = 0; a <= 360; a += 45) { put(a); const r = hands(80); log(`${a}°: ${r.map((v) => `кисть ${v.s} — ошибка ${v.error.toFixed(1)}, довёрнута на ${v.tilt.toFixed(0)}°`).join(', ')}`); }
    return cycle(b, log, {
      rhythm, pose: (_, t) => { put(angle(t)); hands(); },
      levels: { external_oblique: 1, erector_spinae: 0.8, gluteus_medius: 0.8, rectus_abdominis: 0.5, gluteus_maximus: 0.5, tensor_fasciae_latae: 0.4 },
      gear: () => [],
    });
  },
};
