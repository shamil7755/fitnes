// Пилатес на ролле: лёжа вдоль него (ноги по очереди, «мёртвый жук», ножницы, сотня), мостики со стопами на ролле, планка голенями на ролле, перекат спиной.
import { Body, SIDES, Y, cm, other, taking } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { armTo } from './lib/pilates-supine.mjs';
import { air, alongside } from './lib/supine.mjs';
import { F, LONG, V, balance, lerp, lieAlong, rad, skyArms, tempo, touchText } from './lib/pilroll.mjs';

const CORE = { rectus_abdominis: 1, transversus_abdominis: 0.9, external_oblique: 0.5, internal_oblique: 0.5, iliacus: 0.4, psoas_major: 0.4 };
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
};
