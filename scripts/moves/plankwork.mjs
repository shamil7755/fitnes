// Планки в движении, «паук», инчворм, колени на фитболе и ролл-ауты со штангой. Помощники — lib/plankwork*.mjs.
import { cycle } from './lib/cycle.mjs';
import { taking } from './lib/body.mjs';
import { mat } from './lib/deadbug-prone.mjs';
import { moves as PUSHUPS } from './pushups.mjs';
import { plankHop } from './lib/plankwork-hop.mjs';
import { widow } from './lib/plankwork-widow.mjs';
import { ring, spiderCrawl } from './lib/plankwork-crawl.mjs';
import { ballTap, ballTuck } from './lib/plankwork-ball.mjs';
import { rollKneel, rollPike } from './lib/plankwork-bar.mjs';
import { AHEAD, Body, F, SIDES, TALL, V, armTo, cm, fromTop, lerp, lowPlank, minimize, mixAll, onForearms, onToes, openHand, part, reverse, shape, sideDip, straight, tempo, turnOf, walkOut, weight, wristOf, xyz } from './lib/plankwork.mjs';

const CORE = { rectus_abdominis: 1, external_oblique: 0.55, internal_oblique: 0.55, transversus_abdominis: 0.55 };
const ROLL = { ...CORE, latissimus_dorsi: 0.5, serratus_anterior: 0.35, deltoid_anterior: 0.35, triceps_long: 0.3 };
/** Удержание с выходом: чуть заметное дыхание, пока поза держится. */
const breath = (t, dur) => (t < dur ? (1 - Math.cos((2 * Math.PI * t) / dur)) / 2 : 0);

export const moves = {
  // ---------- планки на предплечьях ----------
  // Прямая рука тянется вперёд, вес заранее ушёл на другое предплечье; руки меняются
  'n1484': (fig, log) => {
    const P = lowPlank(fig, log, { foot: { x: 0.16, yaw: 6 }, half: 0.165 }), { b } = P;
    const rhythm = taking([{ id: 'up', dur: 1.1 }, { id: 'hold', dur: 0.9 }, { id: 'down', dur: 1.1 }, { id: 'touch', dur: 0.9 }], { first: 1 }), lean = weight(rhythm);
    const pose = (t) => {
      const k = { r: rhythm.u(t, 'r'), l: rhythm.u(t, 'l') }, w = lean(t);
      const e = P.set({ sx: 0.06 * w, hx: 0.045 * w, arms: { r: 1.0001 - k.r, l: 1.0001 - k.l } });
      return { e, ...Object.fromEntries(SIDES.flatMap((s) => [['рука ' + s, P.arm(s, k[s], AHEAD)], ['нога ' + s, P.leg(s)]])) };
    };
    for (const t of [0, 1.45, 2.4, 3.4, 4]) { const r = pose(t); log(`${t}: корпус ${r.e.toFixed(2)}, руки ${SIDES.map((s) => `${r['рука ' + s].bend.toFixed(0)}° (${r['рука ' + s].supination.toFixed(0)})${r['рука ' + s].miss > 0.05 ? ` мимо ${r['рука ' + s].miss.toFixed(1)}` : ''}`).join(' | ')}, ноги ${SIDES.map((s) => `${r['нога ' + s].knee.toFixed(1)}° подошва ${r['нога ' + s].sole.toFixed(1)}`).join(' | ')}, центр тяжести до линии опор ${t < 2.5 ? P.steady('r') : P.steady('l')} см, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, прямая ${JSON.stringify(straight(b))}`); }
    return cycle(b, log, { rhythm, pose: (u, t) => { pose(t); }, gear: () => [mat(-0.42, 2.0, 0.72)], levels: { ...CORE, deltoid_anterior: 0.55, deltoid_lateral: 0.4, serratus_anterior: 0.35, gluteus_maximus: 0.25 } });
  },

  // Прямая нога поднимается чуть выше линии тела, таз стоит ровно; ноги меняются
  'n1280': (fig, log) => {
    const P = lowPlank(fig, log, { foot: { x: 0.085, yaw: 4 } }), { b } = P, LEG = { thigh: V(-0.03, 0.115, -1), shin: V(0, 0.1, -1), point: 26 };
    const rhythm = taking([{ id: 'up', dur: 1.1 }, { id: 'hold', dur: 0.7 }, { id: 'down', dur: 1.1 }, { id: 'touch', dur: 0.7 }], { first: 1 }), lean = weight(rhythm);
    const pose = (t) => {
      const k = { r: rhythm.u(t, 'r'), l: rhythm.u(t, 'l') }, w = lean(t);
      const e = P.set({ sx: 0.012 * w, hx: 0.03 * w, z: 0.006 * Math.max(k.r, k.l) });
      return { e, ...Object.fromEntries(SIDES.flatMap((s) => [['рука ' + s, P.arm(s)], ['нога ' + s, P.leg(s, k[s], LEG)]])) };
    };
    for (const t of [0, 1.25, 2.15, 3.6]) { const r = pose(t); log(`${t}: корпус ${r.e.toFixed(2)}, ноги ${SIDES.map((s) => `${r['нога ' + s].knee.toFixed(1)}° подошва ${r['нога ' + s].sole.toFixed(1)}${r['нога ' + s].lift ? ` поднята на ${cm(r['нога ' + s].lift)}` : ''}`).join(' | ')}, стопы ${xyz(b.joint('foot_r'))} | ${xyz(b.joint('foot_l'))}, таз ${xyz(b.joint('thigh_r'))} | ${xyz(b.joint('thigh_l'))}, прямая ${JSON.stringify(straight(b))}`); }
    return cycle(b, log, { rhythm, pose: (u, t) => { pose(t); }, gear: () => [mat(-0.5, 1.95, 0.66)], levels: { gluteus_maximus: 1, gluteus_medius: 0.6, ...CORE, rectus_abdominis: 0.85, hamstring: 0.5, deltoid_anterior: 0.45, serratus_anterior: 0.3 } });
  },

  // Локти и носки стоят, таз уходит вверх «мостиком», рёбра подтягиваются к тазу
  'n107': (fig, log) => {
    const b = new Body(fig), LOW = { spine: [3, 4, 4, 3, 2], neck: [-3, -3, -3], protraction: 9, elevation: -4, thigh: 0, knee: 3, sole: 64 }, HIGH = { spine: [6, 8, 9, 8, 5], neck: [2, 3, 3], protraction: 10, elevation: 6, thigh: 43, knee: 5, sole: 60 };
    shape(b, LOW);
    const P = onForearms(b, { floor: F, foot: { x: 0.085 }, sole: LOW.sole, knee: LOW.knee }, log);
    P.pose({});
    const E = b.joint('forearm_r'), W = b.joint('hand_r'), Q = turnOf(b.world()[b.id('hand_r')]), U = b.joint('upper_arm_r').distanceTo(E);
    const pose = (u) => {
      const o = mixAll(LOW, HIGH, u), A = P.toe.on(o.sole);
      shape(b, o);
      for (const s of SIDES) b.leg[s] = { thigh: { flexion: o.thigh }, shin: { flexion: o.knee }, foot: {}, toes: {} };
      const put = ([p, y, z]) => { b.pitch = p; b.shift.y = y / 100; b.shift.z = z / 100; };
      const m = minimize([b.pitch, b.shift.y * 100, b.shift.z * 100], (v) => { put(v); const w = b.world(), a = b.joint('foot_r', w); return [(b.joint('upper_arm_r', w).distanceTo(E) - U) * 1000, (a.y - A.p.y) * 1000, (a.z - A.p.z) * 1000]; }, [], { iters: 25, h: 1e-3 });
      put(m.x);
      const leg = b.legTo('r', { ...A, pole: V(-0.02, -1, 0.2) }); b.mirror('r', ['leg']);
      const arm = armTo(b, 'r', { p: W, q: Q, pole: (S) => E.clone().sub(S) }, { straight: -4 }); b.mirror('r', ['arm']);
      return { e: Math.sqrt(m.cost), leg, arm };
    };
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const r = pose(u), S = b.joint('upper_arm_r'); log(`${u}: ошибка ${r.e.toFixed(2)}, корпус ${b.pitch.toFixed(0)}°, плечо от локтя назад ${cm(E.z - S.z)} см (${((Math.asin((E.z - S.z) / U) * 180) / Math.PI).toFixed(0)}°), локоть согнут ${r.arm.bend.toFixed(0)}°, таз ${xyz(b.hips())}, колено ${r.leg.knee.toFixed(1)}°, ${JSON.stringify(straight(b))}`); }
    return cycle(b, log, { rhythm: fromTop(0.7, 1.9, 0.4, 1.5), pose: (u) => { pose(u); }, gear: () => [mat(-0.52, 1.83, 0.66)], levels: { ...CORE, deltoid_anterior: 0.5, serratus_anterior: 0.35, hamstring: 0.2 } });
  },

  // Лицом вверх на ладонях и пятках; отдых — сесть на коврик
  'n1005': (fig, log) => {
    const b = new Body(fig), hand = openHand(fig, { spread: 5 }, log);
    const up = { spine: [-1, -1, 0, 0, 0], neck: [3, 3, 3], protraction: -14, elevation: -6, thigh: -1, sole: 54 }, sit = { spine: [3, 3, 2, 1, 1], neck: [4, 4, 4], protraction: -6, elevation: 2, thigh: 60, sole: 72 };
    const R = reverse(b, { up, sit, hand, lead: 0.05 }, log);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { R.pose(u); log(`${u}: ${R.text()}, корпус ${b.pitch.toFixed(0)}°`); }
    const rhythm = tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.7 }]);
    return cycle(b, log, { rhythm, pose: (u, t) => { R.pose(u, 0.4 * breath(t, 3)); }, gear: () => [mat(0.36, 1.95, 0.72)], levels: { gluteus_maximus: 1, hamstring: 0.85, lower_back: 0.5, triceps: 0.45, deltoid_posterior: 0.5, deltoid_lateral: 0.4 } });
  },

  // ---------- на четвереньках ----------
  // Колени всё время висят над полом: спина округляется, ладони толкают пол
  'n1563': (fig, log) => {
    const T = onToes(fig, log), { b } = T, FLAT = { line: { spine: [0, 0, 0, 0, 0], neck: [-3, -4, -4], protraction: 4, elevation: -2 }, knee: 0.045, lead: 0.01, sole: 74 }, CAT = { line: { spine: [13, 15, 15, 14, 12], neck: [12, 13, 12], protraction: 19, elevation: 2 }, knee: 0.055, lead: -0.035, sole: 71 };
    const pose = (u) => T.set({ line: mixAll(FLAT.line, CAT.line, u), knee: lerp(FLAT.knee, CAT.knee, u), lead: lerp(FLAT.lead, CAT.lead, u), sole: lerp(FLAT.sole, CAT.sole, u) });
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const r = pose(u); log(`${u}: ошибка ${r.error.toFixed(2)}, таз ${xyz(b.hips())}, плечо ${xyz(b.joint('upper_arm_r'))}, колено ${xyz(b.joint('shin_r'))} сгиб ${r.leg.knee.toFixed(0)}°, над ковриком ${cm(b.gap(b.patch('колено спереди'), { x: 0, y: 1, z: 0 }, F))} см, локоть ${r.arm.bend.toFixed(1)}°, предплечье ${r.arm.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}`); }
    return cycle(b, log, { rhythm: fromTop(0.8, 1.8, 0.5, 1.6), pose: (u) => { pose(u); }, gear: () => [mat(-0.2, 1.7, 0.7)], levels: { ...CORE, rectus_abdominis: 1, external_oblique: 0.45, internal_oblique: 0.45, transversus_abdominis: 0.6, deltoid_anterior: 0.5, quadriceps: 0.5, serratus_anterior: 0.35, trapezius_lower: 0.2 } });
  },

  // ---------- с перемещением рук и ног ----------
  // Стопы стоят, ладони шагами уходят вперёд до планки и возвращаются. Шаги — из пилатеса (pilates-push-up-prep), без отжимания и вставания
  'n1156': (fig, log) => walkOut(PUSHUPS['pilates-push-up-prep'](fig, () => {}), log, { fold: 0.4, plank: 0.8, from: 0.26, levels: { ...CORE, rectus_abdominis: 1, deltoid_anterior: 0.5, serratus_anterior: 0.35, triceps: 0.3, hamstring: 0.3 } }),

  // Колено идёт под животом к противоположной руке и скользит по предплечью к локтю, спина округляется; стороны меняются
  'n1323': (fig, log) => {
    const W = widow(fig, log, {
      near: { spine: [6, 6, 6, 6, 5], neck: [0, 0, 0], protraction: 13, elevation: -3, high: 0.378, lead: 0.02, turn: 38, side: 0.07 },
      end: { spine: [11, 12, 11, 9, 6], neck: [3, 3, 3], protraction: 17, elevation: -1, high: 0.402, lead: 0.022, turn: 40, side: 0.085 },
      from: 0.68, sole: 50,
    }), { b } = W;
    const rhythm = taking([{ id: 'up', dur: 1.2 }, { id: 'top', dur: 0.9 }, { id: 'down', dur: 1.2 }, { id: 'touch', dur: 0.5 }], { first: 1 }), lean = weight(rhythm);
    const pose = (t) => {
      const p = rhythm.phases.find((q) => t < q.to) ?? rhythm.phases.at(-1), s = p.side;
      return [s, W.pose(Math.min(1, rhythm.u(t, s)), p.id === 'top' ? part(t, p.from, p.from + 0.65) : p.id === 'down' ? 1 : 0, s, lean(t))];
    };
    for (const t of [2.7, 3.1, 3.4, 3.8, 4.1, 4.7, 5.0, 5.3]) { const [s, r] = pose(t); log(`${t}: ${W.text(s, r)}`); }
    return cycle(b, log, { rhythm, pose: (u, t) => { pose(t); }, gear: () => [mat(-0.5, 1.95, 0.72)], levels: { ...CORE, external_oblique: 0.7, internal_oblique: 0.7, deltoid_anterior: 0.5, quadriceps: 0.4, iliacus: 0.35, psoas_major: 0.35, serratus_anterior: 0.35 } });
  },

  // Низко над полом: правая нога и левая рука, потом наоборот; колено выходит наружу к локтю
  'n732': (fig, log) => spiderCrawl(fig, log, {
    way: 1.1, period: 4, chest: 0.33, hips: 0.33, mark: 0.275,
    hand: { x: 0.27, land: 0.385, yaw: -4, lift: 0.03 }, foot: { x: 0.35, land: -0.55, yaw: 22, lift: 0.03, out: 0.03 }, elbow: [V(-0.6, 0.1, -0.8), V(-0.1, 0.6, -0.8)],
    knee: [V(-0.51, 0.255, -0.29), V(-1, -0.15, 0.05)], sole: ring([[0, 50], [0.3, 52], [0.62, 70], [0.8, 60]]),
    levels: { ...CORE, chest: 0.5, deltoid_anterior: 0.5, triceps: 0.5, serratus_anterior: 0.35, quadriceps: 0.3 },
  }),

  // Ладони стоят, обе стопы разом прыгают к рукам и обратно
  'n1231': (fig, log) => plankHop(fig, log, { levels: { ...CORE, rectus_abdominis: 0.9, quadriceps: 0.6, iliacus: 0.35, psoas_major: 0.35, deltoid_anterior: 0.45, calves: 0.4, serratus_anterior: 0.3, gluteal: 0.3 }, gear: [mat(-0.5, 1.95, 0.72)] }),

  // ---------- ноги на фитболе ----------
  // Голени на мяче, колени тянутся к груди, мяч катится вперёд под голенями и по полу
  'n262': (fig, log) => {
    const T = ballTuck(fig, log, { line: TALL, tuck: { spine: [9, 10, 9, 8, 6], neck: [4, 4, 4], protraction: 15, elevation: 2 }, thigh: 95, tilt: 31, s0: 0.215, point: 68 }), { b, pose } = T, ball = { kind: 'ball', r: T.r, flat: 0.012 };
    for (const u of [0, 0.1, 0.25, 0.5, 0.75, 1]) log(`${u}: ${T.text(pose(u))}`);
    { const N = 40; let sum = 0, most = 0; for (let i = 0; i < N; i++) { const e = T.slip(i / N, (i + 1) / N); sum += e; most = Math.max(most, Math.abs(sum)); } log(`голень проскользнула по мячу: ${sum.toFixed(1)} мм, самое большее ${most.toFixed(1)} мм`); }
    return cycle(b, log, { rhythm: fromTop(1, 1.8, 0.4, 1.5), pose, gear: () => [ball, mat(-0.13, 0.95, 0.66)], levels: { ...CORE, deltoid_anterior: 0.5, serratus_anterior: 0.35, iliacus: 0.35, psoas_major: 0.35, rectus_femoris: 0.35 } });
  },

  // Одна прямая нога уходит с мяча вбок и касается пола, вторая голень лежит на мяче; ноги меняются
  'n960': (fig, log) => {
    const T = ballTap(fig, log, { line: TALL }), { b } = T, rhythm = taking([{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.4 }, { id: 'touch', dur: 0.7 }], { first: 1 }), lean = weight(rhythm);
    const pose = (t) => T.pose({ r: Math.min(1, rhythm.u(t, 'r')), l: Math.min(1, rhythm.u(t, 'l')) }, lean(t));
    for (const t of [0, 0.7, 0.9, 1.1, 1.3, 1.6, 2.1, 3]) log(`${t}: ${T.text(pose(t))}`);
    return cycle(b, log, { rhythm, pose: (u, t) => ({ tracks: pose(t).tracks }), gear: () => [{ kind: 'ball', r: T.r, flat: 0.012 }, mat(-0.13, 0.95, 0.66)], levels: { ...CORE, deltoid_anterior: 0.5, gluteus_medius: 0.5, gluteus_maximus: 0.45, serratus_anterior: 0.3 } });
  },

  // ---------- ролл-ауты со штангой ----------
  // Колени на коврике: штанга уходит далеко вперёд, таз едет вместе с плечами, поясница не провисает
  'n42': (fig, log) => {
    const R = rollKneel(fig, log, {
      plates: [5], half: 0.25,
      near: { thigh: 1, arms: 0, spine: [6, 7, 6, 5, 3], neck: [-5, -5, -5], protraction: 10, elevation: 0, wrist: 20 },
      far: { thigh: 71, arms: 74, spine: [3, 3, 2, 1, 0], neck: [-5, -5, -5], protraction: 2, elevation: 10, wrist: 10 },
    });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { R.pose(u); if (u === 1) R.from(R.P.z); log(`${u}: ${R.text()}`); }
    const rhythm = tempo([{ id: 'touch', dur: 1 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.2 }]);
    return cycle(R.b, log, { rhythm, pose: (u) => { R.pose(u); return { at: { r: R.P.clone() }, tracks: { bar: R.track() } }; }, gear: () => [{ kind: 'barbell', plates: [5] }, mat(-0.2, 0.84, 0.6)], levels: ROLL });
  },

  // Колени у края скамьи, штанга на полу перед ней: тело вытягивается в одну линию с руками
  'n56': (fig, log) => {
    const TOP = 0.43, EDGE = 0.03, R = rollKneel(fig, log, {
      plates: [20], half: 0.2, floor: TOP, knee: 0.08, sink: 0.012,
      near: { thigh: 1, arms: 0, spine: [6, 7, 6, 5, 3], neck: [-5, -5, -5], protraction: 10, elevation: 0, wrist: 20 },
      far: { thigh: 82, arms: 64, spine: [3, 3, 2, 1, 0], neck: [-5, -5, -5], protraction: 2, elevation: 12, wrist: 10 },
    }), { b } = R, legs = b.patch('ноги', /^(thigh|shin)(_ease\d)?_[rl]/);
    const pad = () => { const p = b.surface(legs); let m = Infinity, z = 0; for (let i = 0; i < p.length; i += 3) if (p[i + 2] < EDGE - 0.01 && p[i + 1] - TOP < m) { m = p[i + 1] - TOP; z = p[i + 2]; } return `ноги до подушки ${(m * 1000).toFixed(0)} мм (z ${cm(z)})`; };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { R.pose(u); if (u === 1) R.from(R.P.z); log(`${u}: ${R.text()}, ${pad()}`); }
    const rhythm = tempo([{ id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.8 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.3 }]);
    return cycle(b, log, { rhythm, pose: (u) => { R.pose(u); return { at: { r: R.P.clone() }, tracks: { bar: R.track() } }; }, gear: () => [{ kind: 'barbell', plates: [20] }, { kind: 'bench', top: TOP, width: 0.29, length: 1.2, thick: 0.075, from: EDGE - 1.2, alone: true }], levels: ROLL });
  },

  // Упор лёжа на грифе: таз уходит вверх, штанга катится к стопам и всё время стоит под плечами
  'n41': (fig, log) => {
    const R = rollPike(fig, log, {
      plates: [5], half: 0.24,
      plank: { thigh: 0, sole: 62, knee: 3, spine: [1, 1, 1, 1, 1], neck: [-3, -3, -3], protraction: 9, elevation: -4, wrist: 20 },
      pike: { thigh: 78, sole: 42, knee: 3, spine: [5, 5, 4, 3, 2], neck: [3, 3, 3], protraction: 6, elevation: 4, wrist: 20 },
    });
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { R.pose(u); if (u === 0) R.from(R.P.z); log(`${u}: ${R.text()}`); }
    return cycle(R.b, log, { rhythm: fromTop(1, 2, 0.4, 1.6), pose: (u) => { R.pose(u); return { at: { r: R.P.clone() }, tracks: { bar: R.track() } }; }, gear: () => [{ kind: 'barbell', plates: [5] }, mat(0.62, 1.8, 0.62)], levels: ROLL });
  },

  // ---------- на боку ----------
  // Таз опускается почти до коврика и поднимается чуть выше прямой линии
  'n1233': (fig, log) => {
    const S = sideDip(fig, log), { b, place } = S, way = [0.17, 1.18];
    for (const u of [1, ...way]) { const r = place(u, 60); log(`${u}: бедро над ковриком ${r.over.toFixed(0)} мм, наклон корпуса от линии ног ${r.tilt.toFixed(1)}°, плечо отклонено на ${r.lean.toFixed(1)}°, кисть довёрнута на ${r.hand.tilt.toFixed(0)}°, локоть согнут ${r.prop.bend.toFixed(0)}°, ошибка кисти ${r.hand.error.toFixed(2)}`); }
    return cycle(b, log, { rhythm: fromTop(0.5, 1.6, 0.3, 1.4), pose: (u) => { place(lerp(...way, u)); }, gear: () => [mat(-0.55, 1.83, 0.66)], levels: { rectus_abdominis: 0.8, 'external_oblique@l': 1, 'internal_oblique@l': 1, 'external_oblique@r': 0.5, 'internal_oblique@r': 0.5, 'gluteus_medius@l': 0.6, 'gluteus_maximus@l': 0.4, 'deltoid_lateral@l': 0.35 } });
  },
};
