// Упражнения на трицепс: разгибания (плечо стоит, работает локоть), жим узким хватом, отжимания.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, X, Y, Z, along, cm, facing, toLine } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { ezAxis, ezBar, onBench, sit, square, stand } from './lib/base.mjs';
import { barEnd, shortest, wheelOf } from './lib/cable.mjs';
import { cycle, edge } from './lib/cycle.mjs';
import { KNURL, dumbbells, elbows, toThighs } from './lib/elbow.mjs';
import { cup, dress, openHand, planted } from './lib/hands.mjs';
import { edgeFingers } from './lib/pushrings-bench.mjs';
import { barbellPress } from './lib/lying.mjs';
import { root } from './lib/solve.mjs';
import { STANCE } from './biceps.mjs';
import { FLAT, LYING } from './bench-press.mjs';
import { BARS, TECH as DIP, dips } from './dips.mjs';

const LEVELS = { triceps: 1 };
/** Разгибание: усилие, пауза с прямыми руками, медленное возвращение. */
const PRESS = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.2 }, { id: 'up', dur: 1.2 }];
const OVER = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }]; // начинается с согнутых рук
const hang = (side, fore) => V(-side, -1, fore).normalize();
const curls = (fig, log, set) => elbows(fig, log, { rhythm: tempo(PRESS), levels: LEVELS, ...set });
/** У верхнего блока: корпус чуть наклонён к стойке. */
const AT_CABLE = { ...STANCE, hip: 0.865, lean: 9, spine: [1, 1, 1, 1, 0], neck: [-3, -3, -3] };

export const moves = {
  // Внизу концы каната расходятся в стороны
  'rope-pushdown': (fig, log) => {
    const slant = 6, r = 0.0145, b = stand(new Body(fig, { ...gripFor(fig, r, slant, log), slant }), AT_CABLE, log), C = { kind: 'column', z: 0.66, pulley: 1.92, hold: 'rope', r };
    const u = hang(0.12, 0.12), m = square(u, Z), long = 0.26;
    const knot = ({ hold, dir }) => { // карабин: на линии троса, прядь — long
      const out = hold.clone().addScaledVector(dir, -0.05), mid = V(0, out.y, out.z), d = wheelOf(C).sub(mid).normalize();
      return mid.addScaledVector(d, Math.sqrt(Math.max(0.0009, long * long - out.x * out.x)) + 0.09);
    };
    return curls(fig, log, {
      b, grips: 'r', near: toThighs(b, log, 0.1, 1),
      arm: (k) => ({ u, m: square(u, V(lerp(0.36, -0.12, k), 0, 1)), bend: lerp(112, 7, k), twist: lerp(6, -34, k ** 2), wrist: 0 }),
      gear: (body, frames) => [{ ...C, rope: shortest(C, frames.map((f) => knot(body.hand('r', f.world)))) }],
    });
  },

  'bar-pushdown': (fig, log) => {
    const b = stand(new Body(fig, { slant: 12 }), AT_CABLE, log), C = { kind: 'column', z: 0.66, pulley: 1.92, hold: 'bar', r: 0.0145, width: 0.5 };
    const u = hang(0.12, 0.12), m = square(u, Z);
    return curls(fig, log, {
      b, grips: 'r', near: toThighs(b, log, 0.1, 1),
      arm: (k) => ({ u, m, bend: lerp(108, 8, k), twist: -90, axis: X.clone().negate(), half: 0.185, wrist: -6 }),
      gear: (body, frames) => [{ ...C, rope: shortest(C, frames.map((f) => barEnd(C, body.hand('r', f.world).hold))) }],
    });
  },

  // Гриф опускается ко лбу, плечи чуть отклонены к голове
  'lying-triceps-extension': (fig, log) => {
    const b = onBench(new Body(fig, { slant: 14 }), { bench: FLAT, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log), G = { x: 0.108, y: -0.026, slope: -0.4483 };
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: -4, elevation: -4 });
    const lean = 9, u = V(-0.02, Math.cos(rad(lean)), -Math.sin(rad(lean))).normalize(), m = square(u, Z.clone().negate());
    const out = (bend) => m.clone().multiplyScalar(Math.cos(rad(bend))).addScaledVector(u, -Math.sin(rad(bend))).setX(0).normalize();
    const spec = (bend) => { const o = out(bend - 4); return { u, m, bend, twist: -65, axis: ezAxis(o, G.slope).multiplyScalar(-1).setX(-Math.abs(ezAxis(o, G.slope).x)), half: G.x, wrist: -8, o }; };
    const head = b.patch('skull', /^(head|neck)/);
    const low = 112;
    return curls(fig, log, {
      b, rhythm: tempo(OVER),
      arm: (k) => spec(lerp(low, 6, k)), track: ({ hold }, k) => ({ bar: ezBar(hold, spec(lerp(low, 6, k)).o, G.y).map((v) => round(v)) }),
      near: (at) => { const { world } = at(0), h = b.hand('r', world); log(`гриф до головы внизу: ${cm(toLine(b.surface(head, world), V(-0.1, h.hold.y, h.hold.z), V(0.1, h.hold.y, h.hold.z)).gap - 0.014)} см`); },
      gear: () => [{ kind: 'bench', ...FLAT, alone: true }, { kind: 'ezbar', plates: [10] }],
    });
  },

  // Хват на ширине плеч, локти близко к корпусу
  'close-grip-bench-press': (fig, log) => barbellPress(fig, log, {
    bench: FLAT, plates: [20], rack: { width: 1.12, z: -0.3, below: 0.09 }, free: true,
    tech: {
      ...LYING, half: 0.23, touch: 0.24, over: 0.02, curve: 4, lockout: 8, wrist: -16, slant: 12,
      pole: V(-0.6, -1, 0.7), start: { flexion: -45, abduction: 12, rotation: 0, elbow: 100, supination: -165 },
    },
    rhythm: tempo([{ id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.35 }, { id: 'top', dur: 0.6 }]),
    levels: { triceps: 1, chest: 0.5, deltoid_anterior: 0.45 },
  }),

  // Корпус почти прямой, локти назад: работает трицепс, а не грудь
  'triceps-dips': (fig, log) => dips(fig, log, {
    tech: { ...DIP, lean: [25, 9], flare: 18, depth: -0.03, thigh: [0, -4], knee: 92, neck: -4, spine: [1, 1, 1, 0, 0], slant: 11 }, bars: { ...BARS, width: 0.54 },
    levels: { triceps: 1, pectoralis_major_abdominal: 0.45, pectoralis_major_sternocostal: 0.45, deltoid_anterior: 0.45 },
  }),

  // Гантель лежит верхней головой на ладонях; плечи стоят почти отвесно, двигаются только предплечья
  'overhead-dumbbell-extension': (fig, log) => {
    const seat = 0.43, b = new Body(fig), C = cup(fig, { spread: 0, curl: [0, 26, 18] }, log), back = Z.clone().negate();
    dress(b, C);
    sit(b, { top: seat, z: 0, lean: -2, spine: [1, 1, 1, 0, 0], neck: [3, 3, 3], feet: { x: 0.2, z: 0.42, yaw: 14 }, seat: [-0.2, 0.1] }, log);
    const arm = (k) => ({ u: V(lerp(-0.1, -0.04, k), 1, lerp(0.25, 0.17, k)).normalize(), bend: lerp(118, 16, k), tip: rad(lerp(4, 12, k)) });
    const pose = (k) => {
      const { u, bend, tip } = arm(k), w = V(0, Math.cos(tip), Math.sin(tip)), { q, from } = C.place(w, back);
      const r = b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), u, 40), h.a.elbow - bend, (h.wrist.x - from.x) * 1000, facing(h.m, q, 10)], { stiff: 0.1, lim: { hand: [-105, 60] } });
      const tilt = b.plant('r', q);
      b.mirror('r', ['arm']);
      return { tracks: { bell: C.track(b.hand('r').wrist.sub(from), w) }, r, tilt };
    };
    const s = arm(1);
    b.aim('r', { u: s.u, m: square(s.u, V(0.25, 0, -1)), bend: s.bend, twist: -80 });
    const res = cycle(b, log, {
      rhythm: tempo([...OVER.slice(3), ...OVER.slice(0, 3)]), pose, levels: LEVELS,
      gear: () => [{ kind: 'dumbbell', kg: 16, r: KNURL }, { kind: 'bench', top: seat, width: 0.28, length: 1.1, thick: 0.08, from: -1.0, alone: true }],
    });
    for (const k of [1, 0]) { const { r, tilt } = pose(k), h = b.hand('r'); log(`${k ? 'наверху' : 'внизу'}: локоть ${h.elbow.toArray().map(cm).join(' ')}, кисть ${h.wrist.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${tilt.toFixed(0)}°, ${b.text()}`); }
    return res;
  },

  // Скамья поперёк за спиной, ноги прямые, пятки на полу: таз ходит по дуге вокруг них
  'bench-dips': (fig, log) => {
    const seat = 0.43, b = new Body(fig), H = openHand(fig, { spread: 1 }, log);
    // основание ладони лежит на скруглённом крае подушки (радиус 0.024), кисть наклонена вперёд, пальцы держат край спереди
    const tip = rad(24), n = V(0, Math.cos(tip), Math.sin(tip)), ahead = V(0, -Math.sin(tip), Math.cos(tip)), q = H.turn(n, ahead.clone().add(V(-0.1, 0, 0)));
    const p = V(-0.2, seat - 0.024, -0.024).addScaledVector(n, 0.024 - 0.004 + H.lift).addScaledVector(ahead, -0.045), pole = V(-0.12, 0.1, -1), long = 0.8192;
    dress(b, { fingers: edgeFingers(fig, H.fingers, { p, q }, { seat, edge: 0.024, thick: 0.075, curl: [42, 28] }, log) });
    b.spine = { flexion: [1, 1, 1, 0, 0] }; b.neck = { flexion: 0 };
    const heel = b.heelOn('r', { x: 0.1, z: 0.96, yaw: 6, up: 50 });
    const body = (y, k) => { // таз на высоте y, корпус у самой скамьи, взгляд прямо
      b.pitch = lerp(0, -12, k); b.neck.flexion = lerp(-1, 4, k);
      for (const s of ['r', 'l']) b.arm[s].elevation = lerp(5, -8, k);
      const dx = 0.1 - 0.087;
      b.hipsAt(V(0, y, heel.p.z - Math.sqrt(long ** 2 - (heel.p.y - y) ** 2 - dx * dx)));
      const leg = b.legTo('r', { ...heel, pole: Y });
      const r = planted(b, 'r', { p, q, pole, lim: { deviation: [-20, 20] } });
      b.mirror('r');
      return { ...r, leg };
    };
    const reachAt = (want, k, y0) => { let y = y0; b.aimAt('r', p, pole, -76); for (let i = 0; i < 3; i++) y = root((v) => { body(v, k); return b.joint('upper_arm_r').distanceTo(p) - want; }, y, y + 0.01, 1e-4, 8); return y; };
    const far = (bend) => Math.sqrt(0.267 ** 2 + 0.2475 ** 2 + 2 * 0.267 * 0.2475 * Math.cos(rad(bend)));
    const high = reachAt(far(9), 1, 0.43), low = reachAt(far(92), 0, 0.24);
    log(`таз: ${cm(high)} → ${cm(low)} см от пола`);
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.5 }]),
      pose: (k) => { body(lerp(low, high, k), k); }, levels: { triceps: 1, pectoralis_major_sternocostal: 0.35, pectoralis_major_abdominal: 0.35, deltoid_anterior: 0.45 },
      gear: () => [{ kind: 'bench', top: seat, width: 0.29, length: 1.2, thick: 0.075, from: -0.6, alone: true, at: [0, -0.145, 90] }],
    });
    for (const [k, y] of [[1, high], [0, low]]) { const r = body(y, k), h = b.hand('r'); log(`${k ? 'наверху' : 'внизу'}: плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, колено ${r.leg.knee.toFixed(0)}°, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`); }
    return res;
  },

  // Корпус почти параллелен полу, плечи вдоль него
  'dumbbell-kickback': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 });
    stand(b, { feet: { x: 0.095, z: 0, yaw: 5 }, hip: 0.8, lean: 60, spine: [2, 2, 1, 0, 0], neck: [-9, -9, -9], load: [[0.2, V(0, 0.7, 0.1)]] }, log);
    const d = b.joint('thigh_r').sub(b.joint('upper_arm_r')).setX(0).normalize(), u = d.clone().add(V(-0.24, 0.12, 0)).normalize(), m = square(u, V(-0.16, -1, 0)); // руки чуть в стороны: гантели проходят мимо бёдер
    log(`корпус: таз ниже плеч на ${cm(b.joint('upper_arm_r').y - b.joint('thigh_r').y)} см, плечо смотрит ${u.toArray().map((v) => v.toFixed(2)).join(' ')}`);
    return curls(fig, log, { b, grips: 'r', arm: (k) => ({ u, m, bend: lerp(88, 6, k), twist: 4, wrist: 0 }), gear: dumbbells(8) });
  },
};
