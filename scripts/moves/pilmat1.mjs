// Пилатес на коврике, начальный и средний уровень: дыхание, таз, лопатки, «столик», подъём груди, тизеры, перекаты.
import { V, lerp, rad, s5, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, cm, other, sign, taking } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { BREATHING, breathe, lungs, tide } from './lib/breath-air.mjs';
import { bothWays } from './lib/breath-circles.mjs';
import { bed, feet, onBack, wideArms } from './lib/breath-floor.mjs';
import { handsReport, onSkin, restingArm, skinReport } from './lib/breath-hands.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { lowThigh, pair, soleOver } from './lib/legraises.mjs';
import { glide, step } from './lib/pilates-roll.mjs';
import { CLOSED, armTo, floorReport, lay, layText, leg, legDir, overlap, trunkOf, trunkTo } from './lib/pilates-supine.mjs';
import { air, alongside, backOf, behindEars, lieDown, liftsText, matGear } from './lib/supine.mjs';
import { foot, sit, trunk } from './lib/still-yogab.mjs';
import { armShape, armState, curling, lean, reachTo, rides, say, sitting, swingArm, turnOf, under } from './lib/crunches.mjs';
import { wristOf } from './lib/flow-limbs.mjs';
import { headClasp } from './lib/posterior2-prone.mjs';
import { fromTop, longHand } from './lib/situps-floor.mjs';
import { pace, stretch } from './lib/pilates2-mat.mjs';
import { minimize } from './lib/solve.mjs';
import { F, TABLE, TOGETHER, clock, fold, longArms, loop } from './lib/pilmat1-lying.mjs';
import { upToV } from './lib/pilmat1-rise.mjs';

/** Главные мышцы — живот, помогают косые и сгибатели бедра. */
const CORE = { rectus_abdominis: 1, transversus_abdominis: 0.9, external_oblique: 0.5, internal_oblique: 0.5, iliacus: 0.5, psoas_major: 0.5 };

export const moves = {
  // ---------- тихие, лёжа и сидя ----------
  // Поясница на выдохе мягко прижимается к коврику, на вдохе отпускается; таз не поднимается, ягодицы расслаблены
  'n100267': (fig, log) => {
    const L = onBack(fig, { legs: (b) => feet(b, { x: 0.115, z: 0.5 }), shapes: [{ seat: -4, loin: 12, ribs: 4 }, { seat: -4, loin: -7, ribs: -2 }] }, log), { b } = L;
    L.trunk(0.5);
    const arms = wideArms(b, log), rhythm = tempo([{ id: 'top', dur: 1.1 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.6 }]);
    const breath = tide([[0, -0.6, -0.1], [1.1, -0.55, -0.05], [3.3, 0.5, 0.7], [3.8, 0.5, 0.7], [6.4, -0.6, -0.1]]);
    for (const u of [0, 1]) { L.trunk(u); arms(); L.report(u); }
    return cycle(b, log, {
      rhythm, pose: (u, t) => { L.trunk(u); arms(); return { tracks: { air: L.air(breath(t)) } }; },
      levels: { transversus_abdominis: 1, rectus_abdominis: 0.8, external_oblique: 0.5, internal_oblique: 0.5 },
      gear: () => bed(),
    });
  },

  // Сидя со скрещёнными голенями, ладони на нижних рёбрах: на вдохе рёбра раздвигают ладони в стороны, на выдохе сходятся; плечи на месте
  'n100271': (fig, log) => {
    const own = lungs(fig), b = new Body(own);
    trunk(b, { spine: { flexion: [1, 0, -1, -1, -1] }, neck: { flexion: 0 } });
    sit(b, () => { foot(b, 'r', { p: V(0.06, 0, 0.32), toe: V(1, 0, -0.1), up: V(0, 0, 1), pole: V(-1, 0.32, 0.2) }); foot(b, 'l', { p: V(-0.05, 0, 0.21), toe: V(-1, 0, 0.1), up: V(0, 0.1, 1), pole: V(1, 0.32, 0.2) }); });
    breathe(own, [-0.2, 0.4]);
    const spot = onSkin(b, 'r', { up: 0.245, turn: 54, dir: [1, -0.1], thumb: { flexion: -6, abduction: 24 } }, log), put = restingArm(b, 'r', spot, { pole: V(-1, -0.4, -0.3) }, log);
    b.fingers.l = b.fingers.r;
    const arms = (iters) => { const r = put(iters); b.mirror('r', ['arm']); return r; }, breath = tide([[0, 0, 1.4], [0.5, 0, 1.4], [5.1, -0.45, -0.4], [5.7, -0.45, -0.4], [9.5, 0, 1.4]]);
    for (const a of [[0, 1.4], [-0.45, -0.4]]) { breathe(own, a); const r = arms(80); log(`воздух ${a}: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, запястье ${b.joint('hand_r').toArray().map(cm).join(':')}, локоть ${b.joint('forearm_r').toArray().map(cm).join(':')}`); skinReport(b, log, 'в теле', ['r']); handsReport(b, log); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 4.6 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 3.8 }]),
      pose: (_, t) => { const a = breath(t); breathe(own, a); arms(); return { tracks: { air: a } }; },
      levels: { intercostals: 1, transversus_abdominis: 0.6, internal_oblique: 0.4, external_oblique: 0.4 },
      gear: () => [{ kind: 'mat', width: 0.66, length: 1.2, thick: 0.01, z: 0.1 }, BREATHING],
    });
  },

  // Прямые руки над плечами: лопатки разъезжаются и сходятся, потом поднимаются к ушам и опускаются к тазу; локти не сгибаются
  'n100270': (fig, log) => {
    const b = new Body(fig), B = backOf(b), stand = () => feet(b, { x: 0.115, z: 0.5 });
    lieDown(b, F, stand, { want: { loin: 6, ribs: 2 } }, log); b.rest(B.blades, Y, F, 0.004); stand();
    const arms = longArms(b), up = V(-0.02, 1, 0.01);
    const way = tide([[0, 13, 0], [0.5, 13, 0], [2.2, -11, 0], [2.6, -11, 0], [3.5, 0, 0], [3.7, 0, 0], [4.9, 0, 11], [5.3, 0, 11], [6.8, 0, -9], [7.2, 0, -9], [8.1, 0, 0], [8.2, 0, 0], [9.5, 13, 0]]);
    const pose = (_, t) => { const [p, e] = way(t); for (const s of SIDES) Object.assign(b.arm[s], { protraction: p, elevation: e }); return { r: arms(up, V(-1, 0, 0), V(-0.6, 0, 0.8)) }; };
    const blade = b.patch('лопатка', /^scapula_r/), spine = b.patch('хребет', /^spine/, (p, n) => n[2] < -0.3);
    for (const t of [3.6, 0, 2.4, 5.1, 7]) { const { r } = pose(0, t); log(`${t} с ${way(t)}: плечо ${b.joint('upper_arm_r').toArray().map(cm).join(':')}, запястье ${b.joint('hand_r').toArray().map(cm).join(':')}, локоть ${r[0].bend.toFixed(1)}°, лопатка ${(b.gap(blade, Y, F) * 1000).toFixed(0)} мм от коврика, хребет ${(b.gap(spine, Y, F) * 1000).toFixed(0)}`); }
    const phases = [['wide', 0, 0.5], ['near', 0.5, 3.5], ['hold', 3.5, 3.7], ['high', 3.7, 5.3], ['low', 5.3, 8.1], ['wide', 8.1, 9.5]].map(([id, from, to]) => ({ id, from, to }));
    return cycle(b, log, {
      rhythm: { total: 9.5, u: () => 1, phases }, pose,
      levels: { serratus_anterior: 1, rhomboids: 0.9, trapezius_middle: 0.8, trapezius_lower: 0.6, trapezius_upper: 0.6 },
      gear: () => [matGear(-0.06, { length: 1.76 })],
    });
  },

  // Таз обходит циферблат: к пупку, на левый бок, к лобку, на правый — и обратно; колени и грудь почти неподвижны
  'n100266': (fig, log) => {
    const C = clock(fig, { legs: (b) => feet(b, { x: 0.115, z: 0.5 }), shapes: [{ seat: -3, loin: -8, ribs: -2 }, { seat: -6, loin: 20, ribs: 8 }], roll: 11 }, log), { b } = C;
    C.pose(0);
    const arms = wideArms(b, log), { rhythm, angle } = bothWays({ turns: 1, each: 5.6, rest: 0.4, ramp: 0.16 }), half = rhythm.total / 2;
    const breath = tide([[0, -0.2, 0.05], [2.9, 0.3, 0.45], [half, -0.2, 0.05], [half + 2.9, 0.3, 0.45], [rhythm.total, -0.2, 0.05]]);
    // подписи: по четверти круга на каждый час
    const phases = [], id = (a) => ['hold', 'left', 'low', 'right'][Math.round(a / 90) % 4];
    for (let i = 0; i < Math.round(rhythm.total * 15); i++) { const t = i / 15, n = id(angle(t)); if (phases.at(-1)?.id !== n) phases.push({ id: n, from: t, to: t }); phases.at(-1).to = (i + 1) / 15; }
    phases.at(-1).to = rhythm.total;
    return cycle(b, log, {
      rhythm: { ...rhythm, phases }, pose: (_, t) => { C.pose(angle(t)); arms(); return { tracks: { air: C.air(breath(t)) } }; },
      levels: { rectus_abdominis: 1, transversus_abdominis: 0.6, external_oblique: 0.8, internal_oblique: 0.8, erector_spinae: 0.6, quadratus_lumborum: 0.6 },
      gear: () => bed(),
    });
  },

  // Прямые руки: из положения над плечами в стороны, вниз вдоль тела и снова вверх — потом тот же круг обратно; рёбра и поясница лежат спокойно
  'n100268': (fig, log) => {
    const L = onBack(fig, { legs: (b) => feet(b, { x: 0.115, z: 0.5 }), shapes: [{ seat: -4, loin: 5, ribs: 1 }] }, log), { b } = L;
    L.trunk();
    for (const s of SIDES) Object.assign(b.arm[s], { elevation: -3 });
    // [направление руки, тыл кисти, локоть]: вверх, на полпути вбок, в стороны, на полпути вниз, вдоль тела, на полпути вверх
    const W = loop([
      [V(-0.02, 1, 0.02), V(-1, 0, 0), V(-0.55, 0, 0.85)], [V(-0.7, 0.71, 0.05), V(-0.72, -0.69, 0.05), V(-0.4, -0.45, 0.85)], [V(-1, -0.065, 0.05), V(-0.1, -1, 0.05), V(0, -0.75, 0.66)],
      [V(-0.72, -0.08, 0.7), V(-0.45, -0.88, -0.2), V(-0.25, -0.9, 0.3)], [V(-0.2, -0.07, 0.98), V(-1, -0.25, -0.2), V(-0.6, -0.8, 0)], [V(-0.09, 0.66, 0.75), V(-1, 0, 0), V(-0.55, -0.55, 0.6)],
    ]);
    const arms = longArms(b), go = 5.5, rest = 0.3, half = go + rest, total = half * 2, x = (t) => glide(Math.min(1, t / go), 0.22), at = (t) => { const s = ((t % total) + total) % total; return s < half ? x(s) : 1 - x(s - half); };
    const cross = (a, back = false) => { let t = 0; while (x(t) < (back ? 1 - a : a)) t += 1 / 60; return Math.round(t * 15) / 15; }, open = cross(2 / 6), down = cross(4 / 6, true);
    const breath = tide([[0, -0.25, 0], [open, 0.25, 0.55], [half, -0.25, 0], [half + down, 0.25, 0.55], [total, -0.25, 0]]);
    const low = b.patch('низ предплечий', /^(forearm|radius|hand|index|middle|ring|little|thumb)/), near = b.patch('низ плеч', /^upper_arm/), pose = (_, t) => { L.trunk(); const r = arms(...W(at(t))); return { tracks: { air: L.air(breath(t)) }, r }; };
    log(`в стороны — ${open.toFixed(2)} с, обратно до бёдер — ${down.toFixed(2)} с`);
    for (let k = 0; k < 6; k++) { const { r } = pose(0, cross(k / 6)); log(`точка ${k}: запястье ${b.joint('hand_r').toArray().map(cm).join(':')}, локоть ${r[0].bend.toFixed(0)}°, скрутка ${r[0].supination.toFixed(0)}°, над ковриком предплечья и кисти ${(b.gap(low, Y, F) * 1000).toFixed(0)}, плечи ${(b.gap(near, Y, F) * 1000).toFixed(0)} мм`); }
    return cycle(b, log, {
      rhythm: { total, u: () => 1, phases: [['open', 0, open], ['hold', open, half], ['dip', half, half + down], ['rise', half + down, total]].map(([id, from, to]) => ({ id, from, to })) }, pose,
      levels: { deltoid_anterior: 0.9, deltoid_lateral: 0.7, deltoid_posterior: 0.6, transversus_abdominis: 0.6, rectus_abdominis: 0.5, serratus_anterior: 0.5 },
      gear: () => bed(),
    });
  },

  // ---------- ноги двигаются, спина лежит ----------
  // Стопа отрывается от коврика, колено встаёт над тазом и так же возвращается; ноги чередуются, таз не качается
  'n100264': (fig, log) => {
    const b = new Body(fig), stand = { x: 0.1, z: 0.47 };
    lieDown(b, F, () => SIDES.forEach((s) => fold(b, s, 0, stand)), { want: { loin: 7, ribs: 2 } }, log);
    const arms = alongside(b, F, {}, log), rhythm = taking([{ id: 'up', dur: 1.6 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.3 }], { first: 1 });
    const pose = (_, t) => { for (const s of SIDES) fold(b, s, rhythm.u(t, s), stand); return { r: arms() }; };
    for (const k of [0, 0.25, 0.5, 0.75, 1]) { fold(b, 'r', k, stand); log(`${k}: колено ${b.leg.r.shin.flexion.toFixed(0)}°, ${b.joint('shin_r').toArray().map(cm).join(':')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(':')}, стопа над ковриком ${cm(b.gap(b.patch('foot_r', /^(foot|toes)_r/), Y, F))} см`); }
    return cycle(b, log, { rhythm, pose, levels: CORE, gear: () => [matGear(-0.06, { length: 1.76 })] });
  },

  // «Столик»: на выдохе одна нога опускается от таза, не разгибая колена, пока носок не коснётся коврика; поясница прижата
  'n100265': (fig, log) => {
    const b = new Body(fig), table = (a, k) => ({ thigh: a, shin: a - 90, x: 0.08, point: lerp(58, 42, k), out: 0.06 });
    lieDown(b, F, () => pair(b, table(90, 1)), { want: { loin: -5, ribs: -1 } }, log);
    const low = lowThigh(b, (a) => pair(b, table(a, 0)), -0.002, 42), rhythm = taking([{ id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.6 }, { id: 'top', dur: 0.35 }], { first: 1 });
    pair(b, table(90, 1));
    const arms = alongside(b, F, {}, log), now = (t) => rhythm.phases.find((p) => t % rhythm.total < p.to - 1e-9) ?? rhythm.phases.at(-1), u = (t, s) => (now(t).side === s ? rhythm.u(t, s) : 1);
    const pose = (_, t) => { for (const s of SIDES) { const k = u(t, s); air(b, s, table(lerp(low, 90, k), k)); } return { r: arms() }; };
    pose(0, 0); log(`бедро внизу под ${low.toFixed(1)}°, колено ${b.leg.r.shin.flexion.toFixed(0)}°, носок ${cm(soleOver(b))} см от коврика; ${liftsText(b, F)}`);
    return cycle(b, log, { rhythm, pose, levels: CORE, gear: () => [matGear(-0.12, { length: 1.72 })] });
  },

  // Прямые сомкнутые ноги опускаются до 42° — туда, где поясница ещё прижата, — и на выдохе возвращаются вверх
  'n100244': (fig, log) => {
    const b = new Body(fig), LOW = 42, HIGH = 90, out = Math.sin(rad(CLOSED.turnout));
    const legs = (u) => { const a = lerp(LOW, HIGH, u); leg(b, 'r', { dir: legDir('r', a, CLOSED.inward), bend: 3, pole: V(-out, Math.cos(rad(a)), -Math.sin(rad(a))) }); b.mirror('r', ['leg']); };
    lieDown(b, F, () => legs(0.5), { want: { loin: -6, ribs: -1 } }, log);
    const arms = alongside(b, F, {}, log), rhythm = tempo([{ id: 'touch', dur: 0.45 }, { id: 'up', dur: 2.1 }, { id: 'top', dur: 0.45 }, { id: 'down', dur: 2.8 }]);
    for (const u of [0, 1]) { legs(u); log(`ноги под ${lerp(LOW, HIGH, u)}°: за середину, мм ${JSON.stringify(overlap(b))}, ${liftsText(b, F)}`); }
    return cycle(b, log, { rhythm, pose: (u) => { legs(u); return { r: arms() }; }, levels: { ...CORE, rectus_femoris: 0.5 }, gear: () => [matGear(-0.02, { length: 1.86 })] });
  },

  // Голова и плечи подняты, ноги «столиком» вместе; прямые руки у бёдер пружинят вверх-вниз: пять раз на вдох, пять на выдох
  'n100259': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: -9, curl: [4, 5, 4] }), BEAT = 0.8, swing = 4.2, UP = { neck: [8, 8, 7], down: [1, 1, 1, 1, 1, 1, 1, 0.8, 0, 0, 0, 0, 0], top: F };
    dress(b, H);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: -6 });
    const inhale = (lay(b, { ...UP, spine: [2, 5, 9, 13, 15] }), trunkOf(b)), exhale = (lay(b, { ...UP, spine: [2, 5, 9, 14, 16] }), trunkOf(b)), legs = () => pair(b, TOGETHER);
    legs();
    log(`корпус: ${layText(b, F)}; ноги вместе, мм за середину: ${JSON.stringify(overlap(b))}`);
    const pose = (_, t) => {
      const total = 10 * BEAT, breath = (1 - Math.cos((t / total) * 2 * Math.PI)) / 2, press = Math.sin((t / BEAT) * 2 * Math.PI);
      trunkTo(b, exhale, inhale, breath); legs();
      const sh = b.joint('upper_arm_r'), a = rad(-5 + swing * press), l = 0.507, p = sh.clone().add(V(-Math.sin(rad(6)) * l, Math.sin(a) * l, Math.cos(a) * l));
      const r = armTo(b, 'r', { p, q: H.turn(V(0, Math.cos(a), -Math.sin(a)), V(-0.06, Math.sin(a), Math.cos(a))), pole: V(-1, 0.15, 0) });
      b.mirror('r', ['arm']);
      return { r };
    };
    b.aimAt('r', b.joint('upper_arm_r').add(V(-0.05, -0.04, 0.5)), V(-1, 0.15, 0), -80);
    const res = cycle(b, log, { rhythm: tempo([{ id: 'hold', dur: 5 * BEAT }, { id: 'up', dur: 5 * BEAT }]), pose, levels: CORE, gear: () => [matGear(-0.1, { length: 1.76 })] });
    floorReport(b, res.frames.filter((_, i) => i % 12 === 0), F, log);
    return res;
  },

  // ---------- подъём корпуса ----------
  // Пальцы в замке за головой, локти широко: поднимаются голова и лопатки, поясница и таз лежат
  'n100262': (fig, log) => {
    const b = new Body(fig), clasp = headClasp(b, { tip: 6 }, log);
    clasp(undefined, 200);
    const own = Object.fromEntries(SIDES.map((s) => [s, rides(b, s, 'head')])), lift = under(b);
    const C = curling(b, { legs: () => feet(b, { x: 0.115, z: 0.5 }), top: { spine: [5, 9, 15, 17, 14], neck: [4, 4, 4] }, want: { nape: lift + 1 } }, log);
    const pose = (u) => { C.put(u); return { r: SIDES.map((s) => reachTo(b, s, own[s](), V(-1, lerp(0.35, 0.2, u), lerp(0.05, 0.22, u)), 'spine_05')) }; };
    for (const u of [0, 0.5, 1]) { const { r } = pose(u); log(`u ${u}: корпус под ${lean(b).toFixed(0)}°, локти ${say(b.joint('forearm_r'))} | ${say(b.joint('forearm_l'))}, сгиб ${r.map((x) => x.bend.toFixed(0))}, запястья ${SIDES.map((s) => wristOf(b, s).map((v) => v.toFixed(0)).join('/')).join(' ')}, ${liftsText(b, F)}`); }
    return cycle(b, log, { rhythm: fromTop(0.7, 2, 0.3, 1.5), pose, levels: { rectus_abdominis: 1, transversus_abdominis: 0.6, external_oblique: 0.5, internal_oblique: 0.5 }, gear: () => [matGear(-0.1, { length: 1.72 })] });
  },

  // Сначала вверх, потом грудь поворачивается в сторону; назад — в центр и вниз. Стороны чередуются, таз и стопы неподвижны
  'n100263': (fig, log) => {
    const b = new Body(fig), clasp = headClasp(b, { tip: 6 }, log);
    clasp(undefined, 200);
    const own = Object.fromEntries(SIDES.map((s) => [s, rides(b, s, 'head')])), lift = under(b);
    const C = curling(b, { legs: () => feet(b, { x: 0.115, z: 0.5 }), top: { spine: [6, 10, 15, 17, 14], neck: [4, 4, 4] }, turn: [3, 6, 9, 11, 11], bend: [0, 1, 2, 2, 1], head: 2, want: { nape: lift + 1 } }, log);
    const rhythm = pace(['r', 'l'].flatMap((side) => [{ id: 'top', dur: 0.5, side }, { id: 'down', dur: 2, side }, { id: 'touch', dur: 0.3, side: side === 'r' ? 'l' : 'r' }, { id: 'up', dur: 1.9, side: side === 'r' ? 'l' : 'r' }]));
    const part = (k, a, c) => s5(Math.min(1, Math.max(0, (k - a) / (c - a))));
    const where = (t) => { const { id, k, side } = rhythm.now(t), m = side === 'r' ? 1 : -1; return id === 'top' ? [1, m] : id === 'touch' ? [0, 0] : id === 'up' ? [part(k, 0, 0.62), m * part(k, 0.36, 1)] : [1 - part(k, 0.36, 1), m * (1 - part(k, 0, 0.62))]; };
    const pose = (_, t) => { const [u, s] = where(t), k = (m) => Math.max(0, m * s); C.put(u, s); return { r: SIDES.map((h) => reachTo(b, h, own[h](), V(-1, lerp(0.35, 0.2, u), lerp(0.05, 0.22, u) + 0.12 * k(h === 'r' ? 1 : -1)), 'spine_05')) }; };
    for (const t of [0, 1.5, 2.6, 3.6, 4.7]) { const { r } = pose(0, t), [u, s] = where(t); log(`${t} с, подъём ${u.toFixed(2)}, поворот ${s.toFixed(2)}: корпус под ${lean(b).toFixed(0)}°, локти ${say(b.joint('forearm_r'))} | ${say(b.joint('forearm_l'))}, плечи ${say(b.joint('upper_arm_r'))} | ${say(b.joint('upper_arm_l'))}, сгиб ${r.map((x) => x.bend.toFixed(0))}, запястья ${SIDES.map((h) => wristOf(b, h).map((v) => v.toFixed(0)).join('/')).join(' ')}, ${liftsText(b, F)}`); }
    return cycle(b, log, { rhythm: { total: rhythm.total, phases: rhythm.phases.map(({ side, ...p }) => p), u: () => 0 }, pose, levels: { rectus_abdominis: 1, external_oblique: 1, internal_oblique: 0.9, transversus_abdominis: 0.6 }, gear: () => [matGear(-0.1, { length: 1.72 })] });
  },

  // Ноги «столиком» вместе: корпус с круглой спиной поднимается до равновесия на копчике, руки из-за головы вытягиваются вдоль голеней
  'n100260': (fig, log) => {
    const b = new Body(fig), H = longHand(fig), near = behindEars(b, {}, log), thigh = (u) => lerp(90, 65, step(u, 0.3, 1));
    b.neck = { flexion: 4 }; near.put(SIDES, { iters: 100 });
    const own = Object.fromEntries(SIDES.map((s) => [s, rides(b, s, 'head')])), legs = (u) => SIDES.forEach((s) => air(b, s, { ...TOGETHER, thigh: thigh(u) }));
    // руки: у головы, потом мимо ушей вперёд и вдоль голеней
    const arms = (u) => {
      const k = step(u, 0.02, 0.92);
      return SIDES.map((s) => {
        Object.assign(b.arm[s], { protraction: 0, elevation: 0 });
        const r = reachTo(b, s, own[s](), V(-1, 0.15, lerp(0.1, 0.4, k)), 'spine_05');
        if (k <= 0) return r;
        const A = armState(b, s), M = armShape(b, s, { u: V(-0.55, -0.3, 0.78), f: V(0.2, 0.72, 0.66), palm: V(0.9, -0.3, 0.1), H, girdle: { protraction: 6, elevation: 0 } });
        const B = armShape(b, s, { u: V(-0.04, -0.03, 1), f: V(0.03, 0.03, 1), palm: V(1, -0.35, 0), H, girdle: { protraction: 10, elevation: -4 }, bone: null });
        swingArm(b, s, A, M, B, k);
        return r;
      });
    };
    const T = upToV(b, { legs, arms, high: [12, 12, 10, 8, 6], neck: [[0, 0], [0.22, 10], [0.6, 9], [1, 4]], mid: [[0.2, -98], [0.36, -101], [0.5, -97], [0.68, -78], [0.84, -60]], start: [-97, -50], at: [0, -0.018] }, log), rhythm = pace([{ id: 'top', dur: 1.2 }, { id: 'down', dur: 3 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.6 }]);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { T.pose(u); log(`u ${u}: корпус под ${lean(b).toFixed(0)}°, запястья ${say(b.joint('hand_r'))}, колени ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, таз ${say(b.hips())}, кисть ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}`); }
    return cycle(b, log, { rhythm, pose: (x) => void T.pose(T.way(x)), warm: false, levels: CORE, gear: () => [matGear(-0.26)] });
  },

  // Одна прямая нога поднята под 45°, другая лежит: корпус скручивается вверх до равновесия на копчике, руки параллельны поднятой ноге; лёжа ноги меняются
  'n100261': (fig, log) => {
    const b = new Body(fig), H = longHand(fig), UP = 45, turn = 6, flat = { a: -2, bend: 5 };
    dress(b, H);
    const pole = (s, a) => V(sign(s) * Math.sin(rad(turn)), Math.cos(rad(a)), -Math.sin(rad(a))), one = (s, k) => { const a = lerp(flat.a, UP, k); return leg(b, s, { dir: legDir(s, a, 1.2), bend: lerp(flat.bend, 3, k), pole: pole(s, a) }); };
    // up — поднятая нога, k — насколько ноги уже поменялись местами; пока ноги не меняются, лежащая закреплена на коврике
    let up = 'r', k = 0, pin = null;
    const legs = () => {
      one(up, 1 - k);
      if (pin && !k) { const s = other(up), { toes, foot, p, q } = pin[s]; b.legTo(s, { p, q, pole: pole(s, flat.a) }); b.leg[s].toes = toes; void foot; } else one(other(up), k);
    };
    // лежащая нога: икра и пятка на коврике
    const calf = b.patch('икра', /^shin(_ease\d)?_l/), heel = b.patch('пятка', /^(foot|toes)_l/);
    const settled = () => {
      const r = minimize([flat.a, flat.bend], ([a, bend]) => { Object.assign(flat, { a, bend }); one('l', 0); const w = b.world(); return [b.gap(calf, Y, F, w) * 1000 + 4, b.gap(heel, Y, F, w) * 1000 + 3]; }, [[-15, 8], [1, 20]], { h: 0.02, iters: 30 });
      Object.assign(flat, { a: r.x[0], bend: r.x[1] }); one('l', 0); one('r', 0);
      const w = b.world(); pin = Object.fromEntries(SIDES.map((s) => [s, { p: b.joint('foot_' + s, w), q: turnOf(w[b.id('foot_' + s)]), toes: b.leg[s].toes }]));
      log(`нога лежит: линия ${flat.a.toFixed(1)}°, колено ${flat.bend.toFixed(1)}°, голеностоп ${say(pin.l.p)}`);
      legs();
    };
    const S = sitting(b, { legs, settled, want: { loin: -3 }, top: { pitch: -55, spine: [11, 11, 9, 7, 5], neck: [5, 4, 3] }, round: [4, 5, 6, 6, 5], pelvis: [0.2, 1], ease: 0.42 }, log);
    const rhythm = pace(SIDES.flatMap((side) => [{ id: 'top', dur: 0.6, side }, { id: 'down', dur: 2.3, side }, { id: 'side', dur: 1.1, side }, { id: 'up', dur: 2, side: other(side) }]));
    const dir = V(0, Math.sin(rad(UP)), Math.cos(rad(UP)));
    const pose = (_, t) => {
      const { id, side, k: x } = rhythm.now(t);
      up = side; k = id === 'side' ? s5(x) : 0;
      S.body(S.way(id === 'top' ? 1 : id === 'side' ? 0 : id === 'up' ? x : 1 - x));
      for (const s of SIDES) { Object.assign(b.arm[s], { protraction: 8, elevation: -4 }); stretch(b, s, { line: V(sign(s) * 0.02, dir.y, dir.z), m: V(-sign(s) * 0.4, dir.z, -dir.y), twist: -35 }); }
    };
    for (const t of [3.4, 5, 5.5, 0, 1.5]) { pose(0, t); const w = b.world(); log(`${t} с: корпус под ${lean(b, w).toFixed(0)}°, таз ${say(b.hips(w))}, голеностопы ${say(b.joint('foot_r', w))} | ${say(b.joint('foot_l', w))}, колено лежащей ноги ${b.leg[other(up)].shin.flexion.toFixed(1)}°, запястье ${say(b.joint('hand_r', w))}, центр тяжести z ${cm(b.com().z)}`); }
    return cycle(b, log, { rhythm: { total: rhythm.total, phases: rhythm.phases.map(({ side, ...p }) => p), u: () => 0 }, pose, levels: CORE, gear: () => [matGear(-0.02, { length: 1.92 })] });
  },
};
