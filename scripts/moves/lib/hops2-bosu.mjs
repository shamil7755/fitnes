// Стойка на одной ноге на полусфере BOSU: шаг вверх с пола, колено свободной ноги поднято, купол чуть ходит под стопой, а тело это гасит, потом шаг назад на пол.
import * as THREE from 'three';
import { V, deg, rad, round, tempo } from './kit.mjs';
import { Body, X, Z, cm, spin } from './body.mjs';
import { curve, loop, onBall } from './jumps-air.mjs';
import { LOOSE, ease, hullOf, swingArm, tracks, trunk, under } from './plyo-body.mjs';
import { weigh } from './hops2-land.mjs';

/** Полусфера стоит серединой в начале координат; подошва (22 см) — ровно посередине купола. */
const BOSU = { kind: 'bosu', at: [0, 0], r: 0.31, base: 0.045, dome: 0.175 };
const DOWN = 0.196; // подошва над полом, когда на куполе весь вес, м
const ANKLE = V(0.005, 0, -0.061), YAW = 5; // голеностоп от середины подошвы

export function bosuStand(fig, log, levels) {
  // время в узлах — от начала удержания; у mover свой отсчёт: 0 — левая стопа коснулась пола, поэтому её мах не переходит через конец круга
  const T = 8.4, HOLD = 4.6, on = 5.95, off = 6.95, S = T - on, b = new Body(fig, { grip: LOOSE }), W = (2 * Math.PI) / HOLD;
  const wrap = (t) => ((t % T) + T) % T, late = (g) => (t) => g(wrap(t - S));
  /** Покачивание: сразу после шага сильнее, потом тело успокаивается; на двух ногах его нет. */
  const live = curve([[-0.75, 0, 0], [0.7, 1.15, 0], [2.4, 0.8], [HOLD, 0.45], [HOLD + 0.7, 0, 0], [T - 0.75, 0, 0]], T);
  const sway = (t) => { const k = live(t); return { x: k * (Math.sin(3 * W * t + 0.5) + 0.45 * Math.sin(5 * W * t + 1.4)), z: k * (Math.sin(2 * W * t + 0.9) + 0.4 * Math.sin(6 * W * t)) }; };
  const body = tracks({
    pitch: [[0, 4, -3], [0.6, 3, 0], [HOLD, 3, 0], [5.4, 16], [on + 0.15, 21, 0], [6.6, 20, 0], [7.35, 17], [8.1, 6]], spine: [[0, 0, 0], [HOLD, 0, 0], [on, 6, 0], [6.6, 6, 0], [7.9, 1]],
    neck: [[0, 1, 0], [HOLD, 1, 0], [on, -6, 0], [6.7, -4, 0], [7.9, 1]], roll: [[0, -1.5, 0], [HOLD, -1.5, 0], [on, 0, 0], [6.7, 0, 0], [7.5, -1.8]],
  }, T);
  const arm = tracks({
    a: [[0, 14, 0], [HOLD, 14, 0], [on, 4, 0], [6.5, 4, 0], [7.4, 16]], out: [[0, 62, 0], [HOLD, 62, 0], [on + 0.2, 26, 0], [6.6, 26, 0], [7.8, 58]],
    bend: [[0, 20, 0], [HOLD, 20, 0], [on, 16, 0], [6.6, 16, 0], [7.4, 24, 0]], inward: 0.15, twist: [[0, -12, 0], [HOLD, -12, 0], [on + 0.2, 0, 0], [6.6, 0, 0]],
  }, T);
  const posture = (t) => {
    const { x, z } = sway(t), p = body(t), a = arm(t);
    trunk(b, { ...p, pitch: p.pitch + 0.9 * z, roll: p.roll + 1.5 * x });
    b.spine.side_bend = [-0.3 * x, -0.5 * x, -0.5 * x, -0.3 * x, -0.2 * x]; b.neck.side_bend = -0.4 * x;
    swingArm(b, 'l', { ...a, a: a.a + 3 * z, out: a.out + 5 * x });
    swingArm(b, 'r', { ...a, a: a.a + 2 * z, out: a.out - 6 * x });
  };
  // левая: у пола — на подушечке позади полусферы, потом мимо неё вперёд, колено поднято; на куполе стопа не стоит
  const key = (t, ...a) => [(wrap(t + S) - (off + S - T)) / (T - (off + S - T)), ...a], toe = (t) => 34 + 6 * ease((t - (off - 0.3 + S - T)) / 0.3) - 4 * ease(t / 0.3);
  const plants = {
    r: [{ x: -ANKLE.x, z: ANKLE.z, yaw: YAW, floor: DOWN, on: 0, off: T }],
    l: [{ x: 0.15, z: -0.545, yaw: 5, floor: 0, on: 0, off: off + S - T, heel: toe, swing: { keys: [key(7.2, -9, 58, -50), key(7.5, 15, 90, -34), key(7.95, 47, 90, -14), key(0.35, 58, 84, -8), key(1.6, 56, 84, -8), key(3, 57, 84, -8), key(4.3, 56, 85, -8), key(4.75, 47, 92, -12), key(5.15, 25, 88, -26), key(5.5, 8, 64, -36), key(5.75, 2, 42, -36)] } }],
  };
  const x = curve([[0, 0.002, 0], [HOLD, 0.002, 0], [on, 0.062, 0], [6.55, 0.062, 0], [7.35, 0.006]], T), z = curve([[0, -0.006, 0], [HOLD, -0.006, 0], [on, -0.2], [6.35, -0.235, 0], [7.3, -0.03]], T);
  const marks = [{ id: 'top', t: 2.3, leg: 'r', knee: 20, y: 1.15 }, { id: 'touch', t: on + 0.02, leg: 'l', knee: 27, y: 0.98 }, { id: 'low', t: 6.4, leg: 'l', knee: 22, y: 0.96 }, { id: 'push', t: off - 0.02, leg: 'l', knee: 9, y: 1.02 }];
  const height = (h) => curve([[0, h.top, 0], [HOLD, h.top, 0], [on, h.touch], [6.4, h.low, 0], [off, h.push], [T - 0.55, h.top - 0.012]], T);
  b.hipsAt(V(0, 1, 0));
  const { M, h } = weigh(b, { T, plants, posture: late(posture), x: (t) => late(x)(t) + 0.005 * sway(wrap(t - S)).x, z: (t) => late(z)(t) + 0.004 * sway(wrap(t - S)).z, marks: marks.map((m) => ({ ...m, t: wrap(m.t + S) })), height: (e) => late(height(e)), rounds: 5, fps: 30 });
  log(`центр тяжести: ${Object.entries(h).map(([k, e]) => `${k} ${cm(e)}`).join(', ')}`);
  // купол под стопой: вес уходит — поднимается, качнуло — наклоняется вместе с подошвой вокруг её середины
  const load = curve([[0, 1, 0], [HOLD, 1, 0], [on + 0.25, 0.45, 0], [6.5, 0.45, 0], [off + 0.05, 1, 0]], T);
  const dome = (t) => { const { x: a, z: c } = sway(t); return { y: DOWN + 0.012 * (1 - load(t)), roll: 1.9 * a, pitch: 1.5 * c + 3 * (1 - load(t)) }; };
  const base = onBall(b, { x: 0, z: 0, yaw: YAW, floor: 0 }), rows = [];
  const foot = { q: base.q, p: base.p.clone().add(ANKLE), dir: base.dir };
  const res = loop(b, log, {
    fps: 15, rhythm: tempo([{ id: 'hold', dur: HOLD }, { id: 'down', dur: on - HOLD + 0.1 }, { id: 'touch', dur: off - on - 0.4 }, { id: 'up', dur: T - off + 0.3 }]), levels,
    gear: () => [{ ...BOSU, foot: [[-0.001, -0.088, 0.024], [-0.0055, 0.06, 0.05]] }],
    pose: (time) => {
      const t = wrap(time), f = M.solve(wrap(t + S)), d = dome(t), Q = spin(Z, d.roll).multiply(spin(X, d.pitch)), n = V(0, 1, 0).applyQuaternion(Q), C = V(0, d.y, 0);
      const r = b.legTo('r', { p: foot.p.clone().applyQuaternion(Q).add(C), q: Q.clone().multiply(foot.q), toes: Q.clone().multiply(foot.q), pole: foot.dir });
      rows.push(`${time.toFixed(2)} ${M.text(wrap(t + S)).slice(5)} | купол ${cm(d.y)} ${d.roll.toFixed(1)}° ${d.pitch.toFixed(1)}°, правое колено ${r.knee.toFixed(0)}${r.miss > 0.5 ? ' НОГА НЕ ДОСТАЁТ' : ''}, пол ${under(b).toFixed(0)} мм`);
      return { tracks: { bosu: [round(d.y), round(-n.x / n.y), round(-n.z / n.y)] } };
    },
  });
  rows.slice(-res.frames.length).forEach((r, i) => { if (i % 4 === 0 || /НЕ ДОСТ/.test(r)) log(r); });
  res.extra.hull = hullOf(b, res.frames);
  return res;
}
