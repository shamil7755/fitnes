// Пилатес на ролле: лёжа вдоль него (ноги по очереди, «мёртвый жук», ножницы, сотня), мостики со стопами на ролле, планка голенями на ролле, перекат спиной.
import { Body, SIDES, Y, cm, other, taking } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { armTo } from './lib/pilates-supine.mjs';
import { air, alongside } from './lib/supine.mjs';
import { bridge } from './lib/bridges-floor.mjs';
import { ROLL, rolled } from './lib/rollers.mjs';
import { F, LONG, V, balance, lerp, lieAlong, onBar, rad, shinPlank, skyArms, soleOn, spineRoll, tempo, touchText } from './lib/pilroll.mjs';
import { headClasp } from './lib/posterior2-prone.mjs';
import { palms } from './posterior.mjs';
import { BREATHING, air as air2 } from './lib/matplank.mjs';

const CORE = { rectus_abdominis: 1, transversus_abdominis: 0.9, external_oblique: 0.5, internal_oblique: 0.5, iliacus: 0.4, psoas_major: 0.4 };
const PLANK = { rectus_abdominis: 1, external_oblique: 0.55, internal_oblique: 0.55, transversus_abdominis: 0.8 };
/** «Столик»: бёдра отвесно, голени параллельны полу. */
const TABLE = { thigh: 90, shin: 0, x: 0.085, point: 42, out: 0.06 };
const mat = (from, to, width = 0.8) => ({ kind: 'mat', width, length: to - from, thick: F, z: (from + to) / 2 });
const mixLeg = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, lerp(a[n], b[n] ?? a[n], k)]));

export const moves = {
  // ---------- лёжа вдоль ролла ----------
  // Ладони легко касаются коврика; из «столика» одна нога вытягивается вперёд и возвращается, потом другая
  'n100320': (fig, log) => {
    const b = new Body(fig), LONGLEG = { thigh: 20, shin: 17, x: 0.075, point: 48, out: 0.05 };
    lieAlong(b, () => SIDES.forEach((s) => air(b, s, TABLE)), {}, log);
    const arms = alongside(b, F, { out: 0.09, bend: 20, toe: 6, curl: [0, 0, 0] }, log);
    const rhythm = taking([{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.4 }, { id: 'touch', dur: 0.3 }], { first: 1 }), B = balance(rhythm.total);
    const pose = (_, t) => { B.put(b, t); for (const s of SIDES) air(b, s, mixLeg(TABLE, LONGLEG, rhythm.u(t, s))); const r = arms(); return { tracks: B.track(t), r }; };
    pose(0, 0); log(`${touchText(b)}; стопа ${b.joint('foot_r').toArray().map(cm).join(':')}, ${b.text()}`);
    return cycle(b, log, { rhythm, pose, levels: { ...CORE, rectus_femoris: 0.3 }, gear: () => [LONG, mat(-1, 0.8)] });
  },

  // Руки вверху, ноги «столиком»: рука уходит за голову, противоположная нога вытягивается вперёд — и обратно
  'n100314': (fig, log) => {
    const b = new Body(fig), LONGLEG = { thigh: 9, shin: 6, x: 0.075, point: 34, out: 0.05 };
    lieAlong(b, () => SIDES.forEach((s) => air(b, s, { ...TABLE, point: 20 })), {}, log);
    const arm = skyArms(b), rhythm = taking([{ id: 'up', dur: 1.7 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.3 }], { sides: ['l', 'r'], first: 1 }), B = balance(rhythm.total, { size: 0.002 });
    const pose = (_, t) => { B.put(b, t); for (const s of SIDES) { const k = rhythm.u(t, s); arm(s, k); air(b, other(s), mixLeg({ ...TABLE, point: 20 }, LONGLEG, k)); } return { tracks: B.track(t) }; };
    pose(0, 0); log(`${touchText(b)}; кисть за головой ${b.joint('hand_l').toArray().map(cm).join(':')}, стопа ${b.joint('foot_r').toArray().map(cm).join(':')}, ${b.text('l')}`);
    return cycle(b, log, { rhythm, pose, levels: { ...CORE, rectus_femoris: 0.35, deltoid_anterior: 0.2 }, gear: () => [LONG, mat(-1.05, 0.95)] });
  },

  // Прямые руки над грудью, прямые ноги меняются, как ножницы: одна опускается к полу, другая смотрит вверх
  'n100321': (fig, log) => {
    const b = new Body(fig), leg = (a) => ({ thigh: a + 1.5, shin: a - 1.5, x: 0.07, point: 45, out: 0.05 }), HIGH = 90, LOW = 7;
    lieAlong(b, () => SIDES.forEach((s) => air(b, s, leg(HIGH))), {}, log);
    const arm = skyArms(b), rhythm = tempo([{ id: 'top', dur: 0.35 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.5 }]), B = balance(rhythm.total, { size: 0.002, waves: [1, 3] });
    const pose = (u, t) => { B.put(b, t); for (const s of SIDES) { arm(s, 0); air(b, s, leg(lerp(HIGH, LOW, s === 'r' ? u : 1 - u))); } return { tracks: B.track(t) }; };
    pose(1, 0); log(`${touchText(b)}; опущенная стопа ${b.joint('foot_r').toArray().map(cm).join(':')}, поднятая ${b.joint('foot_l').toArray().map(cm).join(':')}`);
    return cycle(b, log, { rhythm, pose, levels: { ...CORE, rectus_femoris: 0.35 }, gear: () => [LONG, mat(-1, 0.95)] });
  },

  // Голова и плечи приподняты, ноги «столиком»; прямые руки вдоль тела коротко пружинят: пять раз на вдох, пять на выдох
  'n100317': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: -9, curl: [4, 5, 4] }, log), BEAT = 0.7, total = 10 * BEAT, legs = () => SIDES.forEach((s) => air(b, s, { ...TABLE, thigh: 93, x: 0.07 }));
    dress(b, H);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: -6 });
    const lie = (spine, neck) => { lieAlong(b, legs, { spine, neck, stiff: 1.2, want: { blades: null, nape: null, ribs: -6 } }, log); return { pitch: b.pitch, y: b.shift.y, z: b.shift.z, spine: [...b.spine.flexion], neck }; };
    const out = lie([6, 7, 10, 14, 15], [8, 8, 7]), inn = lie([6, 7, 9, 12, 13], [8, 8, 7]), B = balance(total, { waves: [2, 3] });
    const pose = (_, t) => {
      const breath = (1 - Math.cos((t / total) * 2 * Math.PI)) / 2, press = Math.sin((t / BEAT) * 2 * Math.PI);
      b.pitch = lerp(out.pitch, inn.pitch, breath); b.shift.set(0, lerp(out.y, inn.y, breath), lerp(out.z, inn.z, breath)); b.spine = { flexion: out.spine.map((v, i) => lerp(v, inn.spine[i], breath)) }; b.neck = { flexion: out.neck };
      B.put(b, t); legs();
      const a = rad(-9 + 4.4 * press), l = 0.507, side = rad(7), S = b.joint('upper_arm_r'), p = S.clone().add(V(-Math.sin(side) * l, Math.sin(a) * l, Math.cos(a) * Math.cos(side) * l));
      const r = armTo(b, 'r', { p, q: H.turn(V(0, Math.cos(a), -Math.sin(a)), V(-0.06, Math.sin(a), Math.cos(a))), pole: V(-1, 0.15, 0) });
      b.mirror('r', ['arm']);
      return { tracks: B.track(t), r };
    };
    b.aimAt('r', b.joint('upper_arm_r').add(V(-0.05, -0.04, 0.5)), V(-1, 0.15, 0), -80);
    pose(0, 0); log(`${touchText(b)}; плечо ${b.joint('upper_arm_r').toArray().map(cm).join(':')}, голова ${b.joint('head').toArray().map(cm).join(':')}`);
    return cycle(b, log, { rhythm: tempo([{ id: 'hold', dur: 5 * BEAT }, { id: 'up', dur: 5 * BEAT }]), pose, levels: { ...CORE, rectus_femoris: 0.3 }, gear: () => [LONG, mat(-1, 0.6)] });
  },

  // ---------- мостики, ролл поперёк под стопами ----------
  // Обе стопы на ролле: таз поднимается до прямой линии плечи — колени и опускается позвонок за позвонком; ролл стоит на месте
  'n100313': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }), S = soleOn(b, { x: 0.1, z: 0.88 });
    dress(b, H);
    const res = bridge(fig, log, b, {
      legs: () => { const r = b.step('r', { ...S.foot, pole: V(-0.06, 1, 0.6) }); b.mirror('r', ['leg']); return r; }, hands: palms(b, H, { x: 0.3, z: 0.482, pole: V(-1, -0.2, 0) }),
      roll: [8, 7, 5, 3, 0], steep: true, after: () => ({ tracks: rolled(S.z, S.z) }),
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.9 }]),
      levels: { gluteal: 1, hamstring: 0.9, lower_back: 0.35, abs: 0.35, calves: 0.25 }, gear: () => [ROLL, mat(-0.45, 1.38, 0.7)],
    });
    log(`ролл в z ${cm(S.z)}, до подошвы ${(onBar(b, b.patch('стопа r'), S.z) * 1000).toFixed(1)} мм`);
    return res;
  },

  // Правая стопа на ролле, левая нога вытянута вверх и остаётся такой: таз поднимает одна нога
  'n100469': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }), S = soleOn(b, { x: 0.07, z: 0.87 });
    dress(b, H);
    return bridge(fig, log, b, {
      legs: () => { air(b, 'l', { thigh: 90, shin: 88, x: 0.075, point: 42, out: 0.04 }); return b.step('r', { ...S.foot, pole: V(-0.05, 1, 0.6) }); }, hands: palms(b, H, { x: 0.3, z: 0.482, pole: V(-1, -0.2, 0) }),
      roll: [2, 2, 1.5, 1, 0], steep: true, after: () => ({ tracks: rolled(S.z, S.z) }),
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.5 }]),
      levels: { 'gluteal@r': 1, 'gluteus_medius@r': 0.7, 'hamstring@r': 0.9, lower_back: 0.35, abs: 0.35, 'calves@r': 0.25, 'rectus_femoris@l': 0.3 }, gear: () => [ROLL, mat(-0.45, 1.38, 0.7)],
    });
  },

  // ---------- ролл поперёк, под голенями ----------
  // Предплечья на коврике, голени на ролле, тело прямое; отдых — опустить колени, ролл чуть перекатывается под голенями
  'n100318': (fig, log) => {
    const P = shinPlank(fig, log), { b } = P, time = { hold: 3.6, down: 1.4, touch: 0.5, up: 1.5 }, rhythm = tempo(Object.entries(time).map(([id, dur]) => ({ id, dur }))), wind = air2({ hold: time.hold, total: rhythm.total });
    for (const u of [1, 0.75, 0.5, 0.25, 0, 0.5, 1]) { const t = P.pose(u); log(`${u}: наклон ${b.pitch.toFixed(1)}°, таз ${b.hips().toArray().map(cm).join(':')}, колено ${b.joint('shin_r').toArray().map(cm).join(':')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(':')}, ролл ${cm(t.roll[2])}, колени над ковриком ${(b.under() * 1000).toFixed(0)}`); }
    return cycle(b, log, {
      rhythm, pose: (u, t) => { const a = wind(t); return { tracks: { ...P.pose(u, u === 1 ? a[1] : 0), air: a } }; },
      levels: { ...PLANK, deltoid_anterior: 0.5, serratus_anterior: 0.35, gluteus_maximus: 0.35, quadriceps: 0.3 }, gear: () => [ROLL, mat(-1.4, 0.43, 0.7), BREATHING],
    });
  },

  // Из седа с роллом за поясницей — назад, позвонок за позвонком, пока ролл не окажется под лопатками; таз чуть над ковриком, стопы ведут тело, руки держат голову
  'n100319': (fig, log) => {
    const b = new Body(fig), hands = headClasp(b, { tip: 6 }, log), arms = (w, iters) => hands(V(-1, 0, lerp(0.3, -0.05, w)), iters);
    const S = spineRoll(b, { ahead: [0.245, 0.4], spine: [[8, 8, 7, 6, 4], [0, -1, -4, -6, -6]], neck: [[8, 8, 7], [3, 3, 2]], foot: { x: 0.12, z: 0.8, yaw: 7, y: F, pole: V(-0.1, 1, 0.5) }, arms }, log);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const { legs, arms: r, roll } = S.pose(1 - u); log(`u ${u}: ${S.text(1 - u)}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(':')}, голова ${b.joint('head').toArray().map(cm).join(':')}, таз ${b.hips().toArray().map(cm).join(':')}, колено ${legs[0].knee.toFixed(0)}°, не достаёт ${legs[0].miss.toFixed(1)}, ролл ${cm(roll[2])}; руки ${r.map((x) => `${x.error.toFixed(1)}/${x.tilt.toFixed(0)}°/${x.off.toFixed(1)} мм`).join(' ')}, ${b.text()}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.3 }, { id: 'down', dur: 2.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2.5 }]), pose: (u) => ({ tracks: { roll: S.pose(1 - u).roll } }),
      levels: { erector_spinae: 1, rhomboids: 0.6, trapezius_middle: 0.6, trapezius_lower: 0.6, rectus_abdominis: 0.4, transversus_abdominis: 0.4 }, gear: () => [ROLL, mat(-0.85, 0.98, 0.7)],
    });
  },
};
