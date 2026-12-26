// Челночный бег: полкруга — от касания одной линии до касания другой, дальше то же самое, развёрнутое на 180°.
// Человек остаётся в середине кадра, под ним едет дорожка: где он на ней — в tracks.lane.
import { V, lerp, round, tempo } from './kit.mjs';
import { Body, at, cm, elbowTo } from './body.mjs';
import { curve, loop } from './jumps-air.mjs';
import { LOOSE, ease, hullOf, mover, swingArm, tracks, trunk, under } from './plyo-body.mjs';

const TOP = 0.014, HALF = 5, H = 3.2, TURN = 4.55; // TURN — где середина стойки при касании линии
/** Касания на бегу: левая, правая, левая, … — когда стопа встаёт и сколько стоит. */
const RUN = [[0.4, 0.25], [0.7, 0.2], [0.97, 0.155], [1.23, 0.155], [1.485, 0.15], [1.74, 0.15], [2.0, 0.165], [2.285, 0.2]];
const LAST = { l: H - 0.58, r: H - 0.27 }, GONE = { l: 0.13, r: 0.36 };

export function shuttle(fig, log, levels) {
  const b = new Body(fig, { grip: LOOSE });
  // скорость: разгон, бег, торможение; самая большая подбирается под расстояние
  const pace = curve([[0, 0, 0], [0.2, 0.15], [0.75, 0.66], [1.35, 1, 0], [1.75, 1, 0], [2.35, 0.66], [H - 0.3, 0.17], [H, 0, 0]]), N = 3200, sum = [0];
  for (let i = 1; i <= N; i++) sum.push(sum[i - 1] + ((pace((H * (i - 1)) / N) + pace((H * i) / N)) / 2) * (H / N));
  const NEAR = TURN - 0.07, fast = (2 * NEAR) / sum[N], way = (t) => { const k = Math.min(N, Math.max(0, (t / H) * N)), i = Math.min(N - 1, Math.floor(k)); return -NEAR + fast * lerp(sum[i], sum[i + 1], k - i); };
  const speed = (t) => fast * pace(t), gain = (t) => (speed(t + 0.02) - speed(t - 0.02)) / 0.04;
  log(`бег до ${fast.toFixed(1)} м/с`);
  const head = curve([[0, -80, 0], [0.14, -68], [0.44, -20], [0.72, 0, 0], [H - 0.8, 0, 0], [H - 0.55, 20], [H - 0.25, 72], [H, 100, 0]]);
  const mid = RUN.map(([on, d]) => on + d / 2), phase = curve([[0, 0.28, 0], [0.2, 0.32], ...mid.map((t, i) => [t, 0.5 + i * 0.5]), [H - 0.4, 4.45], [H, 4.6, 0]]); // целые — правая нога на опоре
  const bob = (t) => Math.min(1, pace(t) * 1.6) * -0.017 * Math.cos(4 * Math.PI * phase(t));
  const tall = curve([[0, 0.47, 0], [0.18, 0.54], [0.44, 0.7], [0.8, 0.79], [1.25, 0.835, 0], [1.8, 0.835, 0], [2.3, 0.79], [H - 0.55, 0.7], [H - 0.27, 0.58], [H, 0.47, 0]]), aside = curve([[0, 0.1, 0], [0.5, 0, 0], [H - 0.7, 0, 0], [H, -0.1, 0]]);
  const hips = (t) => V(aside(t), TOP + tall(t) + bob(t), way(t));

  // ---------- стопы ----------
  const keys = (t) => { const k = Math.min(1, speed(t) / 4.5), mix = (a, c) => a.map((p, i) => p.map((v, j) => lerp(v, c[i][j], k))); return { keys: mix([[0.3, 4, 62, -46], [0.6, 40, 78, -14], [0.85, 42, 48, 2]], [[0.28, -10, 82, -72], [0.56, 44, 102, -26], [0.82, 50, 50, -4]]) }; };
  const roll = (on, off, land, leave, down = 0.09, rise = 0.12) => (t) => land * (1 - ease((t - on) / down)) + leave * Math.max(0, Math.min(1.2, (t - off + rise) / rise)) ** 1.8;
  const plants = { r: [], l: [] };
  RUN.forEach(([on, d], i) => {
    const off = on + d, t = on + d / 2, z = way(t) - Math.max(-0.17, Math.min(0.13, gain(t) * 0.035)) - (i === 6 ? 0.14 : i > 4 ? 0.1 : 0.06);
    plants[i % 2 ? 'r' : 'l'].push({ x: 0.055, yaw: 5, turn: i ? 0 : -12, at: [0, z], z: 0, floor: TOP, on, off, heel: roll(on, off, 14, 52, Math.min(0.08, d / 2), Math.min(0.12, d * 0.7)), swing: keys(off + 0.1) });
  });
  const stance = { at: [0.1, TURN], turn: 90, z: 0, floor: TOP };
  // последние две стопы: левая встаёт под корпус и доворачивается на подушечке, правая упирается дальше неё, у самой линии
  plants.l.push({ ...stance, x: 0.27, yaw: -42, on: LAST.l, off: H + GONE.l, heel: (t) => roll(LAST.l, H + GONE.l, 14, 40)(t) + 9 * Math.sin(Math.PI * ease((t - LAST.l - 0.1) / 0.4)) ** 2, pivot: (t) => 62 * ease((t - LAST.l - 0.08) / 0.44), swing: { up: 0.1, heel: 34 } });
  plants.r.push({ ...stance, x: 0.3, yaw: 14, on: LAST.r, off: H + GONE.r, heel: roll(LAST.r, H + GONE.r, 10, 54, 0.1, 0.26), pivot: (t) => 58 * ease((t - H - 0.04) / 0.34), swing: keys(0.5) });
  plants.l.at(-2).swing = { keys: [[0.28, -2, 82, -62], [0.58, 42, 98, -22], [0.84, 50, 76, -8]] };
  plants.r.at(-2).swing = { up: 0.17, heel: 50, wide: 0.17 };

  // ---------- корпус и руки ----------
  const body = tracks({
    pitch: [[0, 56, 0], [0.4, 46], [0.8, 32], [1.4, 13], [1.9, 7], [2.35, 1, 0], [H - 0.5, 14], [H - 0.2, 42], [H, 56, 0]],
    spine: [[0, 30, 0], [0.5, 10], [1.3, 5], [2.3, 4], [H - 0.4, 14], [H, 30, 0]],
    neck: [[0, -30, 0], [0.5, -28], [1.3, -10], [2.3, 0], [H - 0.4, -12], [H, -30, 0]],
    roll: [[0, -27, 0], [0.4, 0], [0.7, 0, 0], [2.1, 0, 0], [H - 0.45, 5], [H, -27, 0]],
    look: [[0, 12, 0], [0.35, 24, 0], [0.8, 0, 0], [H - 0.8, 0, 0], [H - 0.35, 18, 0], [H, 12, 0]],
  });
  const LINE = V(0.33, TOP + 0.176, HALF - 0.035), reachOut = (t) => (t < H / 2 ? 1 - ease((t - 0.03) / 0.24) : ease((t - H + 0.27) / 0.24));
  const posture = (t) => {
    const f = phase(t), live = Math.min(1, pace(t) * 1.7), low = reachOut(t), wave = (d) => Math.cos(2 * Math.PI * (f - d));
    trunk(b, { ...body(t), turn: head(t), twist: 9 * live * wave(0.22) });
    for (const s of ['l', 'r']) {
      const w = wave(s === 'r' ? 0.22 : 0.72);
      swingArm(b, s, s === 'r' ? { a: lerp(-12 + 38 * live * w, 30, low), out: lerp(12, 24, low), bend: lerp(88 + 12 * w * live, 20, low), inward: 0.2 } : { a: lerp(-12 + 38 * live * w, -34, low), out: lerp(12, 26, low), bend: lerp(88 + 12 * w * live, 42, low), inward: 0.2 });
    }
  };
  const M = mover(b, { period: H, plants, hips, posture, half: true, head });
  /** Правая кисть тянется к линии: корпус уже стоит, рука довершает. */
  const touch = (t, n) => {
    const low = reachOut(t);
    if (low < 1e-3) return 0;
    const line = t < H / 2 ? V(-LINE.x, LINE.y, -LINE.z) : LINE, p = n % 2 ? V(-line.x, line.y, -line.z) : line, w = b.joint('hand_r'), goal = w.clone().lerp(p, low), out = b.joint('forearm_r').sub(b.joint('upper_arm_r').add(w).multiplyScalar(0.5)).normalize();
    b.reach('r', (h) => [at(h.wrist, goal), elbowTo(h, out, 60), (h.a.hand + 6 * low) * 0.5, h.a.deviation * 0.5, (h.a.supination + 95) * 0.05], { calm: 0.02 });
    return b.joint('hand_r').distanceTo(goal) * 1000;
  };
  // кончики пальцев должны лечь на саму линию: запястье ставится по самой низкой точке кисти
  const skin = b.patch('hand', /^(hand|index|middle|ring|little|thumb).*_r$/), low = () => { const P = b.surface(skin); let k = 0; for (let i = 3; i < P.length; i += 3) if (P[i + 1] < P[k + 1]) k = i; return V(P[k], P[k + 1], P[k + 2]); };
  for (let i = 0; i < 8; i++) { M.solve(0); touch(0, 0); const q = low(); LINE.y += TOP + 0.001 - q.y; LINE.z += (HALF + q.z) * 0.8; }
  log(`кончики пальцев: ${low().toArray().map(cm).join(' ')}, запястье ${LINE.toArray().map(cm).join(' ')}`);
  const rows = [], one = [{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.7 }, { id: 'down', dur: H - 2.4 }, { id: 'touch', dur: 0.3 }];
  const res = loop(b, log, {
    rhythm: tempo([...one, ...one]), levels, gear: () => [{ kind: 'shuttle', half: HALF, length: 2.9, width: 1.44, top: TOP, cone: 0.6 }],
    pose: (time) => {
      const n = Math.floor(time / H + 1e-9), t = time - n * H;
      M.solve(time);
      const off = touch(t, n), z = (n % 2 ? -1 : 1) * way(t), text = M.text(time), P = b.surface(skin);
      let deep = Infinity;
      for (let i = 1; i < P.length; i += 3) deep = Math.min(deep, P[i]);
      if (!n) rows.push(`${text} | пол ${under(b, TOP).toFixed(0)} мм, кисть над полом ${cm(deep - TOP)}, мимо ${off.toFixed(0)} мм, запястье ${b.joint('hand_r').toArray().map(cm).join(' ')}`);
      b.shift.z -= z;
      return { tracks: { lane: [round(z, 1e4)] } };
    },
  });
  rows.slice(-Math.round(H * 30)).forEach((r) => log(r));
  res.extra.hull = hullOf(b, res.frames);
  return res;
}
