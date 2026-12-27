// Пресс на коврике: «дворники», опускание ног, «лодочка» (холлоу) и её варианты, перекаты, подтягивание коленей сидя.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, cm } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { liftsText, matGear, air } from './lib/supine.mjs';
import { floorReport } from './lib/pilates-supine.mjs';
import { TABLE, fold } from './lib/pilmat1-lying.mjs';
import { F, HOLD, boat, breathing, kneeBall, places, straight, straightArms } from './lib/matlegs.mjs';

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
    const b = new Body(fig), rhythm = HOLD(), legs = (u) => straight(b, lerp(-1.6, 18, u), { x: 0.05, knee: 7 }), B = boat(b, { legs }, log), arms = straightArms(b), OUT = [8, 8];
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
    const one = (s, k) => air(b, s, Object.fromEntries(Object.keys(BENT).map((n) => [n, lerp(LONGLEG[n], BENT[n], k)])));
    const legs = (u, r = 0, l = 0) => (u < 1 ? straight(b, lerp(-1.6, 15.5, u)) : [one('r', r), one('l', l)]), B = boat(b, { legs }, log), arms = straightArms(b);
    for (const s of SIDES) b.arm[s].elevation = 12;
    const phases = SIDES.flatMap((side) => [{ id: 'hold', dur: 3, side }, { id: 'down', dur: 1.4, side }, { id: 'touch', dur: 0.2, side }, { id: 'up', dur: 1.4, side: side === 'r' ? 'l' : 'r' }]), half = 6, one4 = tempo(phases.slice(0, 4));
    const bent = (t, s) => { const x = t % (2 * half), first = x < half, k = one4.u(x % half), rising = x % half > 4.5; return (first !== rising) === (s === 'r') ? k : 0; };
    const pose = (_, t) => { B.trunk(1, breathing(t % half, 3, 2), bent(t, 'r'), bent(t, 'l')); return { r: arms.put(OVERHEAD.high, OVERHEAD.out) }; };
    for (const t of [0, 3.7, 4.5, 5.3, 6]) { pose(0, t); log(`${t} с: согнуты ${bent(t, 'r').toFixed(2)} | ${bent(t, 'l').toFixed(2)}, ${liftsText(b, F)}; ${places(b)}`); }
    const list = []; let from = 0; for (const p of phases) { list.push({ id: p.id, from: round(from), to: round(from += p.dur) }); }
    return report(b, cycle(b, log, { rhythm: { total: 2 * half, phases: list, u: () => 1 }, pose, levels: CORE, gear: LONG }), log);
  },
};
