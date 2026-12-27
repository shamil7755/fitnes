// Лицом вниз на фитболе: живот на мяче, руки шагают по полу вперёд, мяч катится под телом без скольжения, прямые ноги поднимаются в линию с корпусом.
import { V, rad, round, tempo } from './kit.mjs';
import { Body, SIDES, X, cm, flip, flipQ, spin } from './body.mjs';
import { curve, loop } from './jumps-air.mjs';
import { ease, hullOf, mover, tracks, under } from './plyo-body.mjs';
import { dress, openHand } from './hands.mjs';
import { armTo } from './flow-limbs.mjs';

const BALL = { r: 0.235, flat: 0.018 }, PRESS = 0.018; // мяч 47 см: плечи над ладонями, а корпус при этом почти ровный; на сколько живот вдавлен в него, м
const UP = V(0, 1, 0);

/**
 * Мяч под животом. pose(t) ставит корпус (наклон, спина), rel(t) — тазобедренные суставы впереди середины мяча, м (минус — позади).
 * Высота тела — чтобы живот лежал на мяче; мяч катится так, чтобы точка касания не скользила. Возвращает { ball(t) → { z, turn }, hips(t) }.
 */
export function rolling(b, { T, pose, rel, fps = 60 }) {
  const front = b.patch('belly', /^(pelvis|spine|thigh)/, (p, n) => n[2] > 0.1 && p[1] > 0.55 && p[1] < 1.4 && Math.abs(p[0]) < 0.2), h = BALL.r - BALL.flat, n = Math.round(T * fps);
  let y = 0.62;
  /** Поставить тело на мяч, стоящий в z = 0; k — какая точка касается глубже всех. */
  const lay = (t) => {
    pose(t);
    b.hipsAt(V(0, y, rel(t)));
    let k = 0;
    for (let i = 0; i < 30; i++) {
      const P = b.surface(front);
      let m = Infinity;
      for (let j = 0; j < P.length; j += 3) { const d = Math.hypot(P[j], P[j + 1] - h, P[j + 2]); if (d < m) { m = d; k = j; } }
      const off = BALL.r - PRESS - m, slope = Math.max(0.4, (P[k + 1] - h) / m);
      b.shift.y += off / slope;
      if (Math.abs(off) < 1e-6 || i === 29) { y = b.hips().y; return { at: [P[k + 1], P[k + 2]], k }; }
    }
  };
  const zs = [0], turns = [0], ys = [], spots = [];
  let was = lay(0);
  ys.push(y); spots.push(was.at);
  for (let i = 1; i <= n; i++) {
    const now = lay(i / fps), P = b.surface(front), slip = P[was.k + 2] - was.at[1], turn = slip / (was.at[0] - h);
    turns.push(turns[i - 1] + turn); zs.push(zs[i - 1] + h * turn); ys.push(y); spots.push(now.at);
    was = now;
  }
  // за круг мяч возвращается на место: остаток (доли миллиметра) разложен по всему кругу
  const fix = (l) => l.map((v, i) => v - (l[n] - l[0]) * (i / n)), Z = fix(zs), A = fix(turns), line = (l) => curve(l.slice(0, n).map((v, i) => [i / fps, v]), T), zf = line(Z), af = line(A), yf = line(ys);
  return { ball: (t) => ({ y: h, z: zf(t), turn: af(t) }), hips: (t) => V(0, yf(t), zf(t) + rel(t)), drift: zs[n], spots };
}

export function ballBalance(fig, log, levels) {
  const T = 8.4, HOLD = 2.6, S = T - 5.05, b = new Body(fig), palm = openHand(fig, { spread: 4 }), turn = palm.turn(UP, V(0.06, 0, 1)), wrap = (t) => ((t % T) + T) % T;
  dress(b, palm);
  const body = tracks({
    pitch: [[0, 95, 0], [1.3, 95.8, 0], [HOLD, 95, 0], [3.4, 91], [4.7, 83], [5.2, 81, 0], [5.8, 81, 0], [6.5, 85], [7.5, 93]],
    spine: [[0, -4, 0], [HOLD, -4, 0], [3.4, 2], [5.2, 21, 0], [5.8, 21, 0], [7.6, -1]],
    neck: [[0, -16, 0], [HOLD, -16, 0], [5.2, -20, 0], [5.8, -20, 0], [7.6, -16]],
    rel: [[0, -0.045, 0], [0.7, -0.039, 0], [1.6, -0.052, 0], [HOLD, -0.045, 0], [3.1, -0.052], [4.6, -0.172], [5.2, -0.185, 0], [5.9, -0.185, 0], [7.4, -0.056]],
  }, T);
  const pose = (t) => { const p = body(t); b.pitch = p.pitch; b.spine = { flexion: [0.3, 0.26, 0.2, 0.14, 0.1].map((k) => k * p.spine) }; b.neck = { flexion: p.neck / 3 }; };
  const R = rolling(b, { T, pose, rel: (t) => body(t).rel });
  log(`мяч за круг ушёл на ${(R.drift * 1000).toFixed(2)} мм; катится от ${cm(R.ball(5.5).z)} до ${cm(R.ball(1).z)}`);
  // ладони: шаги вперёд — правая, левая, правая; назад — в том же порядке
  const far = { r: 0.5, l: 0.5 }, BACK = 0.24, steps = {
    r: [[3, 3.45, 0, -BACK / 2], [4.2, 4.6, -BACK / 2, -BACK], [5.9, 6.35, -BACK, -BACK / 2], [7.1, 7.5, -BACK / 2, 0]],
    l: [[3.55, 4.1, 0, -BACK], [6.45, 7, -BACK, 0]],
  };
  const hand = (s, t) => {
    let z = 0, up = 0;
    for (const [a, c, from, to] of steps[s]) { if (t >= c) z = to; else if (t > a) { const k = (t - a) / (c - a); z = from + (to - from) * ease(k); up = Math.sin(Math.PI * k) ** 2 * 0.045; } }
    return { z: far[s] + z, up };
  };
  const z0 = R.ball(1).z, late = (g) => (t) => g(wrap(t - S)), on = 0, off = 6.25 - 5.05;
  const arms = (t) => SIDES.map((s) => {
    const { z, up } = hand(s, t), q = spin(X, up * 420).multiply(turn), p = V(-0.17, palm.lift - 0.001 + up, z0 + z);
    return { s, ...armTo(b, s, { p: s === 'r' ? p : flip(p), q: s === 'r' ? q : flipQ(q), pole: V(s === 'r' ? -0.5 : 0.5, 0, -0.87) }, { straight: -8 }), up };
  });
  const key = (t, ...a) => [(wrap(t + S) - off) / (T - off), ...a];
  const M = mover(b, {
    period: T, hips: late(R.hips), posture: late(pose),
    plants: [{ x: 0.085, z: z0 - 1.13, yaw: 4, floor: 0, on, off, heel: (t) => 66 - 4 * ease(t / 0.4) + 10 * ease((t - off + 0.4) / 0.4), swing: { wide: -0.012, keys: [key(6.9, -66, 14, -100), key(7.6, -88, 6, -134), key(8.2, -94, 5, -142), key(1.3, -95, 5, -143), key(HOLD, -94, 5, -142), key(3.3, -84, 6, -128), key(4.2, -62, 14, -92)] } }],
  });
  const rows = [], legs = b.patch('legs', /^(thigh|shin|foot|toes)/);
  const res = loop(b, log, {
    fps: 15, rhythm: tempo([{ id: 'hold', dur: HOLD }, { id: 'down', dur: 5.15 - HOLD }, { id: 'touch', dur: 0.7 }, { id: 'up', dur: T - 5.85 }]), levels, gear: () => [{ kind: 'ball', ...BALL }],
    pose: (time) => {
      const t = wrap(time); M.solve(wrap(t + S)); const a = arms(t), o = R.ball(t);
      rows.push(`${time.toFixed(2)} ${M.text(wrap(t + S)).slice(5)} | мяч ${cm(o.z)} ${(o.turn * 57.3).toFixed(0)}°, локти ${a.map((e) => `${e.bend.toFixed(0)}${e.miss > 0.5 ? ` НЕ ДОСТАЁТ ${e.miss.toFixed(0)}` : ''}`).join('/')}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, пол ${under(b).toFixed(0)} мм, ноги ${cm(b.gap(legs, UP, 0))}`);
      return { tracks: { ball: [0, round(o.y), round(o.z), round(o.turn, 1e5)] } };
    },
  });
  rows.slice(-res.frames.length).forEach((r, i) => { if (i % 6 === 0 || (/НЕ ДОСТ/.test(r) && i % 6 === 3)) log(r); });
  res.extra.hull = hullOf(b, res.frames);
  return res;
}
