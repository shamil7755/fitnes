// Упражнения на бицепс. Плечо стоит на месте, работает только локоть: углы задаются числами, остальное подбирает расчёт.
import { V, lerp, rad, round, s5, tempo } from './lib/kit.mjs';
import { Body, X, Z, cm, taking, toLine } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { elbowOnly, ezAxis, ezBar, inclineGear, onBench, onThigh, sit, square, stand } from './lib/base.mjs';
import { barEnd, shortest } from './lib/cable.mjs';

/** Стойка: стопы на ширине таза, колени мягкие, корпус прямой. */
export const STANCE = { feet: { x: 0.125, z: 0, yaw: 10 }, hip: 0.872, lean: 1, spine: [0, 0, 0, 0, 0], neck: 0 };
const CURL = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.3 }];
const LEVELS = { biceps_brachii_long: 1, biceps_brachii_short: 1, brachialis: 0.7, brachioradialis: 0.4 };
const KNURL = 0.0165; // рукоять гантели, м
/** Плечо: насколько отведено в сторону и подано вперёд. */
const hang = (side, fore) => V(-side, -1, fore).normalize();

/**
 * Сгибания: arm(u) — положение правой руки (u = 1 — наверху), левая — отражение; в поочерёдных повторяет то же со сдвигом на полцикла.
 * only — работает одна правая рука, левая остаётся как стоит. track(рука, u) — числа для снаряда.
 */
function curls(fig, log, { b, arm, rhythm = tempo(CURL), turns = false, only = false, track, gear, levels = LEVELS, grips = '', near }) {
  const n = Math.round(rhythm.total * 15), poses = [], start = arm(rhythm.u(0, 'r'));
  // сначала рука как есть, потом кисть плавно подводится к своему месту на грифе: иначе подбор может заломить запястье
  b.aim('r', start);
  elbowOnly(b, 'r', { ...start, half: null });
  if (start.half) { const free = -b.hand('r').hold.x; for (let k = 1; k <= 8; k++) elbowOnly(b, 'r', { ...start, half: lerp(free, start.half, k / 8) }); }
  // первый круг — разгон: повтор должен кончаться той же позой, с которой начался
  let worst = 0;
  for (let i = -n; i < n; i++) { const { error } = elbowOnly(b, 'r', arm(rhythm.u((i + n) / 15, 'r'))); if (i >= 0) { worst = Math.max(worst, error); poses.push(b.arm.r); } }
  const { frames, tracks } = b.repeat(rhythm, (t, i) => {
    if (!only) { b.arm.r = poses[turns ? (i + n / 2) % n : i]; b.mirror('r', ['arm']); }
    b.arm.r = poses[i];
    return { tracks: track?.(b.hand('r'), rhythm.u(t, 'r')) };
  }, { log, grips });
  const at = (k) => frames.reduce((p, f) => ((k ? rhythm.u(f.t, 'r') > rhythm.u(p.t, 'r') : rhythm.u(f.t, 'r') < rhythm.u(p.t, 'r')) ? f : p));
  for (const [k, name] of [[0, 'внизу'], [1, 'наверху']]) { const h = b.hand('r', at(k).world); log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}`); }
  log(`самая большая ошибка подбора ${worst.toFixed(1)}`);
  near?.(at);
  return { frames, tempo: rhythm, extra: { ...tracks, levels, gear: gear(b, frames, tracks) } };
}

/** Насколько гриф внизу не достаёт до бёдер. */
const toThighs = (b, log, half = 0.1) => (at) => {
  const { world } = at(0), h = b.hand('r', world), P = b.surface(b.patch('front', /^(thigh|pelvis|spine)/), world);
  log(`гриф внизу до бёдер: ${cm(toLine(P, V(-half, h.hold.y, h.hold.z), V(half, h.hold.y, h.hold.z)).gap - 0.014)} см`);
};
const dumbbells = (kg, more = {}) => (b, frames) => [{ kind: 'dumbbells', kg, r: KNURL, spin: b.upright('r', frames[0].world), ...more }];

export const moves = {
  'barbell-curl': (fig, log) => {
    const b = stand(new Body(fig, { slant: 14 }), STANCE, log), u = hang(0.15, 0.05), m = square(u, Z);
    return curls(fig, log, {
      b, arm: (k) => ({ u, m, bend: lerp(14, 128, k), twist: 90, axis: X, half: 0.215, wrist: 2 }),
      track: ({ hold }) => ({ bar: [round(hold.y), round(hold.z)] }),
      gear: () => [{ kind: 'barbell', plates: [10] }], near: toThighs(b, log),
    });
  },

  // Внизу ладони смотрят друг на друга, на подъёме разворачиваются вверх
  'alternate-dumbbell-curl': (fig, log) => {
    const b = stand(new Body(fig, { ...gripFor(fig, KNURL, 12, log), slant: 12 }), STANCE, log), u = hang(0.2, 0.02), m = square(u, Z);
    const rhythm = taking([{ id: 'up', dur: 1.3 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.15 }], { first: 1 });
    return curls(fig, log, {
      b, rhythm, turns: true, grips: 'rl',
      arm: (k) => { const bend = lerp(12, 130, k); return { u, m, bend, twist: lerp(2, 88, s5(Math.min(1, Math.max(0, (bend - 22) / 78)))), wrist: 2 }; },
      gear: (body, frames) => dumbbells(12, { spinL: body.upright('l', frames[0].world) })(body, frames),
    });
  },

  // «Молотки»: ладони всё время смотрят друг на друга
  'hammer-curl': (fig, log) => {
    const b = stand(new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), STANCE, log), u = hang(0.2, 0.03), m = square(u, Z);
    return curls(fig, log, {
      b, grips: 'r', arm: (k) => ({ u, m, bend: lerp(12, 126, k), twist: 4, wrist: 0 }), gear: dumbbells(12),
      levels: { biceps_brachii_long: 1, biceps_brachii_short: 0.8, brachialis: 1, brachioradialis: 0.85 },
    });
  },

  // Хват за внешние изгибы: ладони повёрнуты чуть внутрь
  'ez-curl': (fig, log) => {
    const b = stand(new Body(fig, { slant: 14 }), STANCE, log), u = hang(0.15, 0.05), m = square(u, Z), G = { x: 0.221, y: -0.026, slope: 0.4727 };
    const out = (bend) => V(0, Math.sin(rad(bend)), Math.cos(rad(bend)));
    const spec = (k) => { const bend = lerp(14, 128, k), o = out(bend + 3); return { u, m, bend, twist: 65, axis: ezAxis(o, G.slope), half: G.x, wrist: 2, o }; };
    return curls(fig, log, {
      b, arm: spec, track: ({ hold }, k) => ({ bar: ezBar(hold, spec(k).o, G.y).map((v) => round(v)) }),
      gear: () => [{ kind: 'ezbar', plates: [10] }], near: toThighs(b, log),
    });
  },

  // Плечи лежат на наклонной подушке, хват за внутренние изгибы
  'preacher-curl': (fig, log) => {
    const slope = 47, seat = 0.43, G = { x: 0.108, y: 0.026, slope: 0.4483 };
    const b = sit(new Body(fig, { slant: 14 }), { top: seat, z: 0, lean: 13, spine: [2, 2, 2, 2, 2], neck: [-3, -3, -3], feet: { x: 0.21, z: 0.31, yaw: 16 } }, log);
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 21, elevation: 3 });
    const u = V(0.02, -Math.sin(rad(slope)), Math.cos(rad(slope))).normalize(), m = square(u, V(0, 1, 0.35));
    const out = (bend) => { const a = rad(bend - slope); return V(0, Math.cos(a), -Math.sin(a)); };
    const spec = (k) => { const bend = lerp(16, 122, k), o = out(bend + 3); return { u, m, bend, twist: 65, axis: ezAxis(o, G.slope), half: G.x, wrist: 2, o }; };
    const res = curls(fig, log, {
      b, arm: spec, track: ({ hold }, k) => ({ bar: ezBar(hold, spec(k).o, G.y).map((v) => round(v)) }),
      gear: () => [], rhythm: tempo(CURL),
    });
    // подушка — под плечами: её плоскость касается рук снизу там, где она есть (от верхнего края edge вниз)
    const n = V(0, Math.cos(rad(slope)), Math.sin(rad(slope))), d = V(0, -Math.sin(rad(slope)), Math.cos(rad(slope))), part = b.patch('arm', /^(upper_arm|forearm|radius).*_r$/), S = b.joint('upper_arm_r', res.frames[0].world), edge = 0.168;
    let low = Infinity;
    for (let i = 0; i < res.frames.length; i += 5) {
      const P = b.surface(part, res.frames[i].world);
      for (let k = 0; k < P.length; k += 3) if (P[k + 1] * d.y + P[k + 2] * d.z > S.dot(d) + edge) low = Math.min(low, P[k + 1] * n.y + P[k + 2] * n.z);
    }
    low += 0.008;
    const top = S.clone().addScaledVector(d, edge).addScaledVector(n, low - S.dot(n));
    log(`подушка: верхний край ${cm(top.y)} см от пола, z ${top.z.toFixed(3)}, плечо над ней на ${cm(S.dot(n) - low)} см`);
    res.extra.gear = [{ kind: 'ezbar', plates: [5], flip: true }, { kind: 'preacher', seat: [seat, -0.02], pad: [round(top.y), round(top.z)], slope, width: 0.56, length: 0.38, thick: 0.045 }];
    return res;
  },

  // Локоть упирается во внутреннюю сторону бедра, работает одна рука
  'concentration-curl': (fig, log) => {
    const seat = 0.43, b = new Body(fig, { ...gripFor(fig, KNURL, 12, log), slant: 12 });
    const feet = { x: 0.37, z: 0.36, yaw: 34 }, pose = (lean) => sit(b, { top: seat, z: 0, lean, spine: [7, 8, 8, 8, 7], neck: [-7, -7, -7], feet, seat: [-0.2, 0.1] });
    b.spine = { side_bend: -1.6, rotation: 2 };
    Object.assign(b.arm.r, { protraction: 8 });
    const elbow = () => { // место на внутренней стороне правого бедра
      const h = b.joint('thigh_r'), k = b.joint('shin_r'), d = k.clone().sub(h).normalize(), inner = V(1, 0.25, 0).addScaledVector(d, -d.x - 0.25 * d.y).normalize();
      return h.lerp(k, 0.74).addScaledVector(inner, 0.103);
    };
    const L = b.joint('upper_arm_r').distanceTo(b.joint('forearm_r')), miss = (lean) => { pose(lean); return (b.joint('upper_arm_r').distanceTo(elbow()) - L) * 100; };
    let lo = 0, hi = 60;
    for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (miss(mid) > 0) lo = mid; else hi = mid; }
    sit(b, { top: seat, z: 0, lean: lo, spine: [7, 8, 8, 8, 7], neck: [-7, -7, -7], feet, seat: [-0.2, 0.1] }, log);
    const E = elbow(), u = E.clone().sub(b.joint('upper_arm_r')).normalize(), m = square(u, V(0.42, 0, 0.9));
    log(`наклон таза ${lo.toFixed(1)}°, локоть ${E.toArray().map(cm).join(' ')}, плечо смотрит ${u.toArray().map((v) => v.toFixed(2)).join(' ')}`);
    onThigh(b, 'l', { k: 0.78, up: V(0.15, 1, 0), pole: V(1, 0.1, -0.6), slant: 0 }, log);
    return curls(fig, log, {
      b, only: true, grips: 'r', arm: (k) => ({ u, m, bend: lerp(10, 128, k), twist: 88, wrist: 2 }),
      levels: Object.fromEntries(Object.entries(LEVELS).map(([k, v]) => [k + '@r', v])),
      gear: (body, frames) => [...dumbbells(12, { only: 'r' })(body, frames), { kind: 'bench', top: seat, width: 0.28, length: 1.1, thick: 0.08, from: -1.0, alone: true }],
    });
  },

  // Трос тянет от нижнего ролика: нагрузка есть и внизу, и наверху
  'cable-curl': (fig, log) => {
    const b = stand(new Body(fig, { slant: 14 }), { ...STANCE, lean: -1 }, log), u = hang(0.12, 0.05), m = square(u, Z), C = { kind: 'column', z: 0.7, pulley: 0.2, hold: 'bar', r: 0.0145, width: 0.52 };
    return curls(fig, log, {
      b, grips: 'r', arm: (k) => ({ u, m, bend: lerp(16, 128, k), twist: 90, axis: X, half: 0.195, wrist: 2 }), near: toThighs(b, log),
      gear: (body, frames) => [{ ...C, rope: shortest(C, frames.map((f) => barEnd(C, body.hand('r', f.world).hold))) }],
    });
  },

  // Руки висят отвесно позади корпуса: бицепс внизу растянут сильнее
  'incline-dumbbell-curl': (fig, log) => {
    const bench = { top: 0.41, width: 0.27, thick: 0.07, tilt: 56, back: 0.88, seat: 0.36, rise: 4 };
    const b = onBench(new Body(fig, { ...gripFor(fig, KNURL, 12, log), slant: 12 }), { bench, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.018 }, spine: [-1, -1, 0, 1, 1], head: 3, feet: { x: 0.24, z: 0.72, yaw: 18 } }, log);
    const u = hang(0.16, 0), m = square(u, V(-0.12, 0, 1));
    return curls(fig, log, {
      b, grips: 'r', arm: (k) => ({ u, m, bend: lerp(8, 126, k), twist: 88, wrist: 2 }),
      gear: (body, frames) => [...dumbbells(10)(body, frames), inclineGear(body, bench, { adjust: true })],
    });
  },
};
