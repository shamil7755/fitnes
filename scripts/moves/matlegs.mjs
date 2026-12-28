// Пресс на коврике: «дворники», опускание ног, «лодочка» (холлоу) и её варианты, перекаты, подтягивание коленей сидя.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, cm, taking } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { air, alongside, backOf, lieDown, liftsText, matGear } from './lib/supine.mjs';
import { floorReport } from './lib/pilates-supine.mjs';
import { TABLE, fold } from './lib/pilmat1-lying.mjs';
import { THUMB, clearance, holdShin, mixHand, upTo } from './lib/pilates-hold.mjs';
import { armLine, glide } from './lib/pilates-roll.mjs';
import { between, fromShoulder, putArm } from './lib/pilates3-arms.mjs';
import { twoHands } from './lib/deadbug-prone.mjs';
import { armSpan } from './lib/yoga-floor.mjs';
import { fromTop, mix, share } from './lib/situps-floor.mjs';
import { root } from './lib/solve.mjs';
import { hull } from './lib/flow-keys.mjs';
import { cushion, pace, rolling } from './lib/pilates2-mat.mjs';
import { BREATHING, breathe, lungs, tide } from './lib/breath-air.mjs';
import { lean } from './lib/crunches.mjs';
import { logRoll } from './lib/matlegs-roll.mjs';
import { F, HOLD, HOLLOW, blend, boat, breathing, kneeBall, hipRoll, places, seated, shape, sign, straight, straightArms, wiper } from './lib/matlegs.mjs';

/** Главный — живот, помогают косые и сгибатели бедра. */
const CORE = { rectus_abdominis: 1, transversus_abdominis: 1, external_oblique: 0.5, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.45 };
const report = (b, res, log) => { floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log); return res; };
/** Коврик под вытянутым человеком (руки за головой) и под лежащим с руками вдоль тела. */
const LONG = () => [matGear(-0.16, { length: 2.3 })], SHORT = () => [matGear(-0.02, { length: 1.86 })];
/** «Лодочка», руки за головой: углы рук внизу подбираются, наверху они продолжают спину. */
const OVERHEAD = { high: 156, out: 5 };

export const moves = {
  // ---------- «лодочка»: удержания ----------
  // Облегчённый вариант: прямые руки тянутся вдоль тела к стопам
  'n100359': (fig, log) => {
    const b = new Body(fig), rhythm = HOLD(), legs = (u) => straight(b, lerp(-1.6, 18, u), { x: 0.05, knee: 7 }), B = boat(b, { legs }, log), arms = straightArms(b), OUT = [14, 9];
    B.trunk(0); const low = arms.alongside(OUT[0]);
    const pose = (u, t = 0) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(0, 8, u), elevation: lerp(0, -6, u) }); B.trunk(u, breathing(t, 3.6)); return { r: arms.put(lerp(low[0], 1, u), lerp(...OUT, u), lerp(low[1], 0, u)) }; };
    for (const u of [0, 0.5, 1]) { pose(u); log(`u ${u}: ${liftsText(b, F)}; руки над ковриком ${cm(arms.over())} см; ${places(b)}`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: CORE, gear: SHORT }), log);
  },

  // Колени над тазом, голени параллельны полу: поднимаются только голова, лопатки и руки
  'n100360': (fig, log) => {
    const b = new Body(fig), rhythm = HOLD(), foot = { x: 0.09, z: 0.46 }, legs = (u) => SIDES.forEach((s) => fold(b, s, u, foot, { ...TABLE, x: 0.08 })), B = boat(b, { legs, want: { loin: 2 } }, log), arms = straightArms(b), OUT = [8, 11];
    B.trunk(0); const low = arms.alongside(OUT[0]);
    const pose = (u, t = 0) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(0, 10, u), elevation: lerp(0, -4, u) }); B.trunk(u, breathing(t, 3.6)); return { r: arms.put(lerp(low[0], 8, u), lerp(...OUT, u), lerp(low[1], 0, u)) }; };
    for (const u of [0, 0.5, 1]) { pose(u); log(`u ${u}: ${liftsText(b, F)}; руки над ковриком ${cm(arms.over())} см; ${places(b)}`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: CORE, gear: () => [matGear(-0.06, { length: 1.76 })] }), log);
  },

  // Тело держит «лодочку», прямые ноги мелко бьют по очереди: два удара в секунду
  'n100364': (fig, log) => {
    const T = 4, b = new Body(fig), MID = 15, SWING = 6.5, wave = (t) => Math.cos(2 * Math.PI * t), bend = (t) => 7.5 - 3 * Math.sin(2 * Math.PI * t);
    const legs = (u, t = 0) => SIDES.map((s) => { const k = s === 'r' ? 1 : -1, a = lerp(-1.6, MID + SWING * k * wave(t), u), n = bend(s === 'r' ? t : t + 0.5); return air(b, s, { thigh: a + n / 2, shin: a - n / 2, x: 0.062, point: 48 }); });
    const B = boat(b, { legs }, log), arms = straightArms(b);
    for (const s of SIDES) b.arm[s].elevation = 12;
    const pose = (_, t) => { B.trunk(1, breathing(t, T), t); return { r: arms.put(OVERHEAD.high, OVERHEAD.out) }; };
    for (const t of [0, 0.25, 0.5]) { pose(0, t); log(`${t} с: ${liftsText(b, F)}; ${places(b)}`); }
    return report(b, cycle(b, log, { rhythm: { total: T, phases: [{ id: 'hold', from: 0, to: T }], u: () => 1 }, pose, levels: { ...CORE, iliacus: 0.6, psoas_major: 0.6, rectus_femoris: 0.55 }, gear: LONG }), log);
  },

  // Маленький мяч зажат между коленями: стопы отрываются от коврика, ноги вытягиваются, мяч не выпадает
  'n100475': (fig, log) => {
    const R = 0.085, b = new Body(fig), K = kneeBall(b, { r: R, foot: { z: 0.5, yaw: 4 }, up: { thigh: 31, shin: 8, point: 44, out: 0.12, yaw: 5 } });
    b.pitch = -96; b.hipsAt(V(0, F + 0.1, 0));
    const rhythm = HOLD({ up: 1.9, down: 2 }), B = boat(b, { legs: (u) => K.put(u), want: { loin: 2 } }, log), arms = straightArms(b);
    for (const s of SIDES) b.arm[s].elevation = 12;
    B.trunk(0); const low = arms.behind(OVERHEAD.out);
    const pose = (u, t = 0) => { B.trunk(u, breathing(t, 3.6)); return { r: arms.put(lerp(low[0], OVERHEAD.high, u), OVERHEAD.out, lerp(low[1], 0, u)), tracks: { ball: K.ball().toArray().map((v) => round(v)) } }; };
    for (const u of [0, 0.5, 1]) { pose(u); log(`u ${u}: ${liftsText(b, F)}; ${places(b)}; мяч ${K.ball().toArray().map(cm).join(':')}`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: { ...CORE, abductors: 0.6 }, gear: () => [...LONG(), { kind: 'kneeball', r: R, flat: 0.95 }] }), log);
  },

  // Из «лодочки» одно колено подтягивается к груди, вторая нога висит прямой над полом; потом ноги меняются
  'n100362': (fig, log) => {
    const b = new Body(fig), LONGLEG = { thigh: 19, shin: 12, x: 0.055, point: 48, out: 0.1 }, BENT = { thigh: 116, shin: 6, x: 0.06, point: 40, out: 0.08 };
    const one = (s, k) => air(b, s, blend(LONGLEG, BENT, k));
    const legs = (u, r = 0, l = 0) => (u < 1 ? straight(b, lerp(-1.6, 15.5, u)) : [one('r', r), one('l', l)]), B = boat(b, { legs }, log), arms = straightArms(b);
    for (const s of SIDES) b.arm[s].elevation = 12;
    const phases = SIDES.flatMap((side) => [{ id: 'hold', dur: 3, side }, { id: 'down', dur: 1.4, side }, { id: 'touch', dur: 0.2, side }, { id: 'up', dur: 1.4, side: side === 'r' ? 'l' : 'r' }]), half = 6, one4 = tempo(phases.slice(0, 4));
    const bent = (t, s) => { const x = t % (2 * half), first = x < half, k = one4.u(x % half), rising = x % half > 4.5; return (first !== rising) === (s === 'r') ? k : 0; };
    const pose = (_, t) => { B.trunk(1, breathing(t % half, 3, 2), bent(t, 'r'), bent(t, 'l')); return { r: arms.put(OVERHEAD.high, OVERHEAD.out) }; };
    for (const t of [0, 3.7, 4.5, 5.3, 6]) { pose(0, t); log(`${t} с: согнуты ${bent(t, 'r').toFixed(2)} | ${bent(t, 'l').toFixed(2)}, ${liftsText(b, F)}; ${places(b)}`); }
    const list = []; let from = 0; for (const p of phases) { list.push({ id: p.id, from: round(from), to: round(from += p.dur) }); }
    return report(b, cycle(b, log, { rhythm: { total: 2 * half, phases: list, u: () => 1 }, pose, levels: CORE, gear: LONG }), log);
  },

  // Из «лодочки» колени подтягиваются к груди, ладони ложатся на голени — и тело снова вытягивается; поясница всё время на коврике
  'n100361': (fig, log) => {
    const b = new Body(fig), { soft: H } = twoHands(fig), open = { ...H.fingers, ...THUMB }, rhythm = fromTop(0.6, 2.3, 0.6, 2.1);
    const LONGLEG = { thigh: 19, shin: 12, x: 0.05, point: 48, out: 0.1 }, TUCK = { thigh: 126, shin: 2, x: 0.07, point: 46, out: 0.08 }, ROUND = { spine: [8, 10, 12, 13, 12], neck: [6, 6, 5] };
    const legs = (u, e = 0) => (u < 1 ? straight(b, lerp(-1.6, 15.5, u)) : SIDES.map((s) => air(b, s, blend(LONGLEG, TUCK, e)))), B = boat(b, { legs, top: (e = 0) => shape(HOLLOW, ROUND, e) }, log);
    const girdle = (h) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(0, 14, h), elevation: lerp(12, -2, h) }); };
    girdle(1); B.trunk(1, 0, 1);
    const G = holdShin(b, { leg: 'r', s: 0.2, out: V(-0.6, 0.8, 0), pole: V(-1, 0.1, -0.2), turn: 0.4, slant: 20, tilt: 0.4, press: 1, seat: [0.3, 0.6, 0.6, 0.6, 0.6], starts: [60] }, log);
    const free = (a, out, l) => { const { dir, back, pole } = armLine(a, out); return { d: dir.normalize(), l, q: H.turn(back, dir), pole }; }, away = free(OVERHEAD.high, OVERHEAD.out, armSpan(fig, 4)), front = free(72, 16, 0.47);
    let worst = 0;
    const arm = (h, e, iters) => { // h: 1 — ладони на голенях, 0 — руки за головой; e: 1 — колени у груди
      girdle(h); B.trunk(1, 0, e); legs(1, 1 - upTo(1 - e, 0.04));
      const a = fromShoulder(b.joint('upper_arm_r'), { ...G.place(b.world()), pole: V(-1, 0.1, -0.2) });
      legs(1, e);
      b.fingers.r = b.fingers.l = mixHand(G.fingers, open, Math.min(1, (1 - h) * 5));
      const r = putArm(b, between(b.joint('upper_arm_r'), a, front, away, 1 - h), { iters });
      b.mirror('r', ['arm']);
      worst = Math.max(worst, r.miss, r.tilt / 10);
      return r;
    };
    const pose = (_, t) => { const w = share(rhythm, t), up = rhythm.rising(t); return { r: arm(glide(w, 0.36), glide(up ? Math.min(1, w / 0.86) : w, 0.42)) }; };
    b.arm.r = G.arm; arm(1, 1, 80);
    for (let k = 0.9; k > 0; k -= 0.1) arm(k, k);
    for (const t of [0, 1.6, 2.6, 4]) { pose(0, t); log(`${t} с: ${liftsText(b, F)}; ${places(b)}`); }
    arm(1, 1, 80); worst = 0;
    const res = report(b, cycle(b, log, { rhythm, pose, levels: CORE, gear: LONG }), log);
    log(`запястье от пути или доворот/10: до ${worst.toFixed(1)}`);
    clearance(b, res.frames, log);
    return res;
  },

  // ---------- скручивание ----------
  // Прямые руки описывают дугу из-за головы вперёд, вслед за ними поднимаются голова и лопатки; стопы стоят, поясница на коврике
  'n100470': (fig, log) => {
    const b = new Body(fig), rhythm = fromTop(0.6, 2.3, 0.4, 2), legs = () => SIDES.map((s) => b.step(s, { x: 0.12, y: F, z: 0.42, yaw: 8, pole: V(sign(s) * 0.1, 1, 0) }));
    const B = boat(b, { legs, top: { spine: [6, 8, 12, 13, 11], neck: [5, 5, 4] } }, log), arms = straightArms(b), OUT = [6, 3];
    const body = (u) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(0, 16, u), elevation: lerp(12, -4, u) }); B.trunk(u); };
    body(0); const low = arms.behind(OUT[0]);
    const pose = (_, t) => { const u = glide(share(rhythm, t), 0.38); body(u); return { r: arms.put(lerp(low[0], 26, u), lerp(...OUT, u), lerp(low[1], 0, Math.min(1, u * 2))) }; };
    for (const t of [0, 1, 1.75, 2.9]) { pose(0, t); log(`${t} с: корпус под ${lean(b).toFixed(0)}°, ${liftsText(b, F)}; руки над ковриком ${cm(arms.over())} см; ${places(b)}`); }
    const res = report(b, cycle(b, log, { rhythm, pose, levels: { rectus_abdominis: 1, external_oblique: 0.45 }, gear: () => [matGear(-0.32, { length: 1.96 })] }), log);
    res.extra.hull = hull(fig, res.frames, 2); // руки проходят через верх быстро: восьми кадров из bake мало
    return res;
  },

  // ---------- ноги на весу, плечи лежат ----------
  // Голова, плечи и руки лежат, поясница прижата: прямые ноги стоят под 45°, потом медленно опускаются на коврик
  'n100386': (fig, log) => {
    const own = lungs(fig), b = new Body(own), B = backOf(b), rhythm = HOLD({ hold: 4, down: 2.2, up: 1.9 }), legs = (u) => straight(b, lerp(-1.6, 45, u));
    const lying = (u, want) => { const { pitch, spine, neck } = lieDown(b, F, () => legs(u), { want }, log); return { pitch, spine: [...spine], neck: [...neck] }; }, low = lying(0), top = lying(1, { loin: -5, ribs: -1 });
    const body = (u) => { b.pitch = lerp(low.pitch, top.pitch, u); b.spine = { flexion: mix(low.spine, top.spine, u) }; b.neck = { flexion: mix(low.neck, top.neck, u) }; legs(u); b.rest(B.blades, Y, F, 0.004); b.shift.z += Z0 - b.joint('spine_05').z; legs(u); };
    let Z0 = b.joint('spine_05').z;
    body(0);
    const arms = alongside(b, F, {}, log), air = tide([[0, -0.2, 0], [1, 0.4, 0.45], [2, -0.2, 0], [3, 0.4, 0.45], [4, -0.2, 0], [6.2, 0.4, 0.4], [rhythm.total, -0.2, 0]]);
    const pose = (u, t = 0) => { const a = air(t); breathe(own, a); body(u); return { r: arms(), tracks: { air: a } }; };
    for (const u of [0, 0.5, 1]) { pose(u); log(`u ${u}: ${liftsText(b, F)}; ${places(b)}`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: CORE, gear: () => [...SHORT(), BREATHING] }), log);
  },

  // Обе прямые ноги стоят отвесно; одна опускается почти до коврика и возвращается, вторая стоит, потом они меняются
  'n100390': (fig, log) => {
    const b = new Body(fig), HIGH = 88, legs = (r, l) => straight(b, { r, l }), rhythm = taking([{ id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }, { id: 'top', dur: 0.4 }], { first: 1 });
    lieDown(b, F, () => legs(HIGH, HIGH), { want: { loin: -4 } }, log);
    const heel = b.patch('низ ноги', /^(shin|foot|toes)(_ease\d)?_r/), low = root((a) => { legs(a, HIGH); return (b.gap(heel, Y, F) - 0.045) * 1000; }, 4, 5, 0.01, 20);
    legs(HIGH, HIGH);
    const arms = alongside(b, F, {}, log), angle = (t, s) => { const x = t % rhythm.total, p = rhythm.phases.find((k) => x < k.to - 1e-6) ?? rhythm.phases.at(-1); return lerp(low, HIGH, p.side === s ? rhythm.u(Math.max(x, p.from + 1e-6), s) : 1); };
    const pose = (_, t) => { legs(angle(t, 'r'), angle(t, 'l')); return { r: arms() }; };
    for (const t of [0, 1.3, 2.4]) { pose(0, t); log(`${t} с: нога внизу под ${low.toFixed(1)}°; ${liftsText(b, F)}; ${places(b)}`); }
    return report(b, cycle(b, log, { rhythm, pose, levels: CORE, gear: SHORT }), log);
  },

  // Прямые ноги вместе ходят из стороны в сторону, как дворники: таз поворачивается за ними, плечи и раскинутые руки лежат
  'n100385': (fig, log) => {
    const HALF = 4.4, LEAN = 89, TURN = 64, L = hipRoll(fig, { turn: TURN, want: { loin: 0, ribs: 1 }, legs: (b, s) => { const k = Math.abs(s); return wiper(b, { lean: -LEAN * s, turn: -TURN * s, half: [0.053 + 0.014 * k, 0.046 + 0.018 * k] }); } }, log), { b } = L;
    const at = (t) => { const x = t / HALF, a = Math.PI * (x - (0.25 * Math.sin(2 * Math.PI * x)) / (2 * Math.PI)); return -Math.cos(a); }; // −1 — ноги справа, 0 — отвесно, 1 — слева; у пола ход медленнее
    const phases = [0, HALF].flatMap((o) => [['touch', 0, 0.3], ['up', 0.3, HALF / 2], ['down', HALF / 2, HALF]].map(([id, from, to]) => ({ id, from: round(o + from), to: round(o + to) })));
    const air = tide([0, 1, 2, 3, 4].map((i) => [(i * HALF) / 2, ...(i % 2 ? [-0.25, 0] : [0.35, 0.45])]));
    for (const s of [0, -0.1, -0.5, -1, 1]) L.report(s);
    const pose = (_, t) => { L.pose(at(t)); return { tracks: { air: L.air(air(t)) } }; };
    return report(b, cycle(b, log, { rhythm: { total: 2 * HALF, phases, u: () => 0 }, pose, levels: { ...CORE, external_oblique: 1, internal_oblique: 1 }, gear: () => [matGear(-0.3, { length: 1.5 }), BREATHING] }), log);
  },

  // ---------- перекаты ----------
  // Ни один сустав не двигается: «лодочка» целиком качается на круглой спине, место опоры катится по коврику от таза к рёбрам и обратно
  'n100363': (fig, log) => {
    const b = new Body(fig), SWING = 10.5, HALF = 1.15, B = boat(b, { legs: (u) => straight(b, lerp(-1.6, 16, u)), top: { spine: [18, 16, 12, 8, 5], neck: [5, 5, 4] } }, log), arms = straightArms(b);
    for (const s of SIDES) b.arm[s].elevation = 12;
    B.trunk(1); arms.put(OVERHEAD.high, OVERHEAD.out);
    const bed = cushion(b, { part: b.patch('спина', /^(pelvis|spine|scapula|clavicle|thigh|neck|head|upper_arm)/, (p, n) => n[2] < 0.5 && p[1] > 0.6), top: F, volume: 2.5e-5 });
    const even = root((p) => { b.pitch = p; bed.settle(); return (b.com().z - bed.press().z) * 100; }, b.pitch - 3, b.pitch - 2, 0.01, 20), at = b.shift.z, set = (k) => { b.pitch = even + SWING * (1 - 2 * k); }, z = rolling(b, bed, set, 160), mid = z(0.5); // k = 0 — корпус выше всего, 1 — ноги выше всего
    const limb = b.patch('руки, голова и ноги', /^(shin|foot|toes|forearm|radius|hand|index|middle|ring|little|thumb|head)/), pose = (u) => { set(1 - u); bed.settle(); b.shift.z = at + z(1 - u) - mid; return {}; };
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { pose(u); const r = bed.press(); log(`${(SWING * (2 * u - 1)).toFixed(0)}°: место опоры ${cm(r.z)} см, вмятина ${(r.deep * 1000).toFixed(1)} мм, центр тяжести ${cm(b.com().z)}; руки, голова и ноги не ниже ${cm(b.gap(limb, Y, F))} см; ${places(b)}`); }
    const rhythm = pace([{ id: 'down', dur: HALF }, { id: 'up', dur: HALF }], (k) => (1 - Math.cos(Math.PI * k)) / 2);
    return report(b, cycle(b, log, { rhythm, warm: false, pose, levels: CORE, gear: LONG }), log);
  },

  // Из «лодочки» на спине — через правый бок — на живот в прогиб и обратно: дуга концами вверх сохраняется, меняется только то, какой стороной тело к коврику
  'n100367': (fig, log) => {
    const L = logRoll(fig, {
      back: { spine: [12, 12, 12, 10, 8], neck: [5, 5, 4], hip: 3, arms: -14 },
      side: { spine: [1, 1, 1, 1, 1], neck: [1, 1, 1], hip: 0, arms: 4, bend: [4, 5, 6, 7, 6], neckBend: 2, lift: 11, apart: 1.1, lean: 4 },
      front: { spine: [-5, -6, -6, -5, -3], neck: [-1, -1, -1], hip: -14, arms: 18 },
    }, log), { b } = L, rhythm = pace([{ id: 'hold', dur: 1 }, { id: 'up', dur: 2.5 }, { id: 'top', dur: 1 }, { id: 'down', dur: 2.5 }]);
    for (let a = 0; a <= 180; a += 30) L.report(a);
    const pose = (_, t) => { const { id, k } = rhythm.now(t), a = id === 'hold' ? 0 : id === 'top' ? 180 : 180 * glide(id === 'up' ? k : 1 - k, 0.4); return L.pose(a, id === 'hold' || id === 'top' ? Math.sin(Math.PI * k) ** 2 : 0); };
    const res = report(b, cycle(b, log, { rhythm, warm: false, pose, levels: { rectus_abdominis: 1, transversus_abdominis: 0.8, lower_back: 0.9, gluteal: 0.6, external_oblique: 0.6 }, gear: () => [matGear(-0.12, { length: 2.4, width: 1.4 })] }), log);
    res.extra.hull = hull(fig, res.frames, 3);
    return res;
  },

  // ---------- сидя с опорой на руки ----------
  // Колени подтягиваются к груди и снова уходят вперёд: стопы всё время на весу, корпус и руки стоят
  'n100388': (fig, log) => {
    const LONG_LEGS = { thigh: 12, shin: 2, x: 0.066, point: 44, out: 0.1 }, TUCK = { thigh: 65.5, shin: -20, x: 0.072, point: 36, out: 0.06 }, legs = (b, u) => SIDES.map((s) => air(b, s, blend(LONG_LEGS, TUCK, u)));
    const S = seated(fig, { lean: 30, rise: 0.003, spine: [1, 1, 0, 0, 0], neck: [6, 6, 6], legs, hands: { x: 0.04, back: 0.14 } }, log), rhythm = fromTop(0.5, 2, 0.3, 1.5), T = rhythm.total;
    const wind = tide([[0, -0.15, 0], [0.5, -0.15, 0], [2.7, 0.35, 0.5], [T, -0.15, 0]]);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { S.pose(u); S.report(u); }
    return report(S.b, cycle(S.b, log, { rhythm, pose: (u, t) => { S.pose(u); return { tracks: { air: S.air(wind(t)) } }; }, levels: CORE, gear: () => [matGear(0.2, { length: 1.7, width: 0.72 }), BREATHING] }), log);
  },

  // Ноги согнуты, стопы на коврике: колени по очереди поднимаются к груди, стопа каждый раз возвращается на место; корпус и руки стоят
  'n100376': (fig, log) => {
    const foot = { x: 0.1, z: 0.6 }, HIGH = { thigh: 66.5, shin: -40, x: 0.092, point: 22, out: 0.08 }, S = seated(fig, { lean: 27, spine: [0, 0, 0, 0, 0], neck: [5, 5, 5], legs: (b, r, l = 0) => [fold(b, 'r', r, foot, HIGH), fold(b, 'l', l, foot, HIGH)], hands: { x: 0.045, back: 0.075 } }, log);
    const rhythm = taking([{ id: 'up', dur: 1.2 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.3 }], { first: 1 }), half = rhythm.total / 2, wave = [[0, -0.15, 0], [0.4, -0.15, 0], [2, 0.35, 0.45]];
    const wind = tide([...wave, ...wave.map(([t, ...a]) => [t + half, ...a]), [rhythm.total, -0.15, 0]]);
    for (const k of [0, 0.5, 1]) { S.pose(k, 0); S.report(k, 0); }
    return report(S.b, cycle(S.b, log, { rhythm, pose: (_, t) => { S.pose(rhythm.u(t, 'r'), rhythm.u(t, 'l')); return { tracks: { air: S.air(wind(t)) } }; }, levels: CORE, gear: () => [matGear(0.14, { length: 1.6, width: 0.72 }), BREATHING] }), log);
  },
};
