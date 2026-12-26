// Шея в движении: наклоны, повороты, круги, втягивание подбородка, борцовские мосты.
import { V, lerp, round, s5 } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { sit, stand } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { loose, onLap } from './lib/neck3.mjs';
import { allFoursOnHead, headBridge } from './lib/neck2.mjs';

const SEAT = { top: 0.43, width: 0.28, length: 1.1, thick: 0.08, from: -1.0 }, BENCH = { kind: 'bench', ...SEAT, alone: true };
const CHAIR = { kind: 'neckchair', top: 0.45, half: 0.21, from: -0.25, to: 0.17, thick: 0.034, back: 0.86 };
const chair = (fig, log) => { const b = sit(new Body(fig), { top: CHAIR.top, feet: { x: 0.16, z: 0.42, yaw: 10 }, seat: [CHAIR.from, CHAIR.to] }, log); return { b, arms: ['r', 'l'].map((s) => onLap(b, s, {}, log)), gear: [CHAIR] }; };
const bench = (fig, log) => { const b = sit(new Body(fig), { top: SEAT.top, feet: { x: 0.2, z: 0.42, yaw: 14 }, seat: [-0.2, 0.1] }, log); return { b, arms: ['r', 'l'].map((s) => onLap(b, s, {}, log)), gear: [BENCH] }; };
const standing = (fig, log) => { const b = stand(new Body(fig), { feet: { x: 0.11, z: 0, yaw: 9 }, hip: 0.872 }, log); return { b, arms: ['r', 'l'].map((s) => loose(b, s)), gear: [] }; };

/** Ритм из отрезков: id, side, dur и k — [откуда, куда]; value(t) — где движение сейчас, между концами — плавно. */
function track(list) {
  let from = 0;
  const spans = list.map((p) => ({ ...p, from: round(from), to: round(from += p.dur) })), total = round(from);
  return {
    total, u: () => 1, phases: spans.map(({ id, side, from: a, to }) => ({ id, ...(side ? { side } : {}), from: a, to })),
    value(t) { const x = ((t % total) + total) % total, p = spans.find((s) => x < s.to) ?? spans.at(-1), k = s5((x - p.from) / (p.to - p.from)); return Array.isArray(p.k[0]) ? p.k[0].map((v, i) => lerp(v, p.k[1][i], k)) : lerp(p.k[0], p.k[1], k); },
  };
}
/** В одну сторону, в центр, в другую, в центр: 1 — вправо, −1 — влево. */
const aside = (go, stay, rest) => track([['r', 1], ['l', -1]].flatMap(([side, k]) => [{ id: 'top', side, dur: stay, k: [k, k] }, { id: 'down', side, dur: go, k: [k, 0] }, { id: 'touch', side, dur: rest, k: [0, 0] }, { id: 'up', side: side === 'r' ? 'l' : 'r', dur: go, k: [0, -k] }]));

/** Двигается только голова: angles(t) → { neck, spine }; руки держатся за своё место. */
function head(log, { b, arms, gear }, { rhythm, angles, levels }) {
  const pose = (_, t) => {
    const { neck, spine = {} } = angles(t);
    b.neck = neck; b.spine = { flexion: [0, 0, 0, 0, 0], ...spine };
    for (const a of arms) a.put(1);
    return {};
  };
  b.neck = {};
  for (const a of arms) a.start(1);
  const res = cycle(b, log, { rhythm, pose, levels, gear: () => gear });
  log(`доворот кистей ${arms.map((a) => a.state.worst.toFixed(0)).join(' и ')}°`);
  return res;
}
const scaled = (a, k) => a.map((v) => v * k);
const ALL = { sternocleidomastoid: 1, splenius: 0.8, semispinalis_capitis: 0.7, scalenes: 0.6, trapezius_upper: 0.5, levator_scapulae: 0.4 };

/** Голова на круге: a — куда она наклонена, °: 0 — вперёд, 90 — к правому плечу, 180 — назад. */
const lean = (a) => {
  const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), f = 1.5 + 12.5 * c; // вперёд дальше, чем назад: +14 и −11 на сустав
  return { neck: { flexion: [f * 1.1, f, f * 0.9], side_bend: scaled([-12, -11, -9], s) }, spine: { flexion: [0, 0, 0, 0, 2 * c] } };
};

export const moves = {
  // Ухо идёт к плечу, пауза в центре, потом в другую сторону; плечи и лицо на месте
  'neck-side-tilt': (fig, log) => {
    const rhythm = aside(1.5, 1, 0.5);
    return head(log, bench(fig, log), { rhythm, angles: (t) => ({ neck: { side_bend: scaled([-13, -12, -9], rhythm.value(t)) } }), levels: { sternocleidomastoid: 1, scalenes: 1, levator_scapulae: 0.6, trapezius_upper: 0.5, splenius: 0.5 } });
  },

  'neck-rotation': (fig, log) => {
    const rhythm = aside(1.6, 1.4, 0.4);
    return head(log, chair(fig, log), { rhythm, angles: (t) => { const k = rhythm.value(t); return { neck: { rotation: scaled([-21, -23, -22], k) }, spine: { rotation: scaled([0, 0, 0, 0, -1.5], k) } }; }, levels: { sternocleidomastoid: 1, splenius: 1, semispinalis_capitis: 0.5, levator_scapulae: 0.4, scalenes: 0.4 } });
  },

  // Полный круг: грудь — правое плечо — назад — левое плечо — грудь. Картинка — голова наклонена назад и вправо
  'neck-circles': (fig, log) => {
    const T = 8, at = 0.375 * T, r = (v) => round(v), rhythm = { total: T, u: () => 1, phases: [{ id: 'up', from: 0, to: r(T * 0.375) }, { id: 'down', from: r(T * 0.375), to: T }] };
    return head(log, chair(fig, log), { rhythm, angles: (t) => lean(((t + at) / T) * 360), levels: ALL });
  },

  // Полукруг: плечо — грудь — другое плечо и обратно, назад голова не уходит. Картинка — на полпути к груди
  'neck-half-circles': (fig, log) => {
    const S = 3.4, P = 0.5, half = S + P, T = half * 2, at = P + S * 0.36, r = (v) => round(v);
    const angle = (t) => { const x = ((t % T) + T) % T, k = x < half ? 1 : -1, y = x % half; return 88 * k * (y < P ? 1 : 1 - 2 * s5((y - P) / S)); };
    const cuts = [[P, P + S / 2, 'down', 'r'], [P + S / 2, half, 'up', 'l'], [half, half + P, 'top', 'l'], [half + P, half + P + S / 2, 'down', 'l'], [half + P + S / 2, T, 'up', 'r'], [T, T + P, 'top', 'r'], [T + P, T + at, 'down', 'r']];
    const rhythm = { total: r(T), u: () => 1, phases: cuts.map(([a, z, id, side]) => ({ id, side, from: r(Math.max(0, a - at)), to: r(z - at) })) };
    return head(log, standing(fig, log), { rhythm, angles: (t) => lean(angle(t + at)), levels: ALL });
  },

  // Кивок, поворот вправо, поворот влево: [кивок, поворот]
  'neck-turns-nods': (fig, log) => {
    const O = [0, 0], N = [1, 0], R = [0, 1], L = [0, -1];
    const rhythm = track([{ id: 'touch', dur: 0.6, k: [N, N] }, { id: 'down', dur: 1.4, k: [N, O] }, { id: 'up', side: 'r', dur: 1.5, k: [O, R] }, { id: 'top', side: 'r', dur: 0.5, k: [R, R] }, { id: 'up', side: 'l', dur: 2.6, k: [R, L] }, { id: 'top', side: 'l', dur: 0.5, k: [L, L] }, { id: 'up', side: 'r', dur: 1.5, k: [L, O] }, { id: 'down', dur: 1.4, k: [O, N] }]);
    return head(log, standing(fig, log), { rhythm, angles: (t) => { const [n, k] = rhythm.value(t); return { neck: { flexion: scaled([15, 14, 12], n), rotation: scaled([-19, -21, -20], k) }, spine: { flexion: [0, 0, 0, 0, 2 * n] } }; }, levels: ALL });
  },

  // Голова едет назад, как по полке: низ шеи выпрямляется, верх сгибается, взгляд остаётся на месте
  'chin-tuck': (fig, log) => {
    const rhythm = track([{ id: 'hold', dur: 2.4, k: [1, 1] }, { id: 'down', dur: 1.3, k: [1, 0] }, { id: 'touch', dur: 0.5, k: [0, 0] }, { id: 'up', dur: 1.3, k: [0, 1] }]);
    const OUT = [12, 3, -15], IN = [-12, -2, 17];
    return head(log, chair(fig, log), { rhythm, angles: (t) => { const k = rhythm.value(t); return { neck: { flexion: OUT.map((v, i) => lerp(v, IN[i], k)) }, spine: { flexion: [0, 0, 0, lerp(1, -1, k), lerp(3, -2, k)] } }; }, levels: { neck: 1, sternocleidomastoid: 0.6, splenius: 0.6, semispinalis_capitis: 0.6 } });
  },

  'front-bridge': headBridge,
  'quadruped-neck-bridge': allFoursOnHead,
};
