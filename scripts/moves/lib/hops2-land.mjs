// Сойти с низкой опоры и приземлиться на одну ногу: перенос веса, короткое падение без толчка вверх, касание носком, мягкий подсед, неподвижная стойка — и шаг спиной вперёд обратно.
import { V, tempo } from './kit.mjs';
import { Body, cm } from './body.mjs';
import { G, curve, leap, loop } from './jumps-air.mjs';
import { LOOSE, ease, hullOf, mover, nearBox, swingArm, tracks, trunk, under } from './plyo-body.mjs';

/**
 * Высоты центра тяжести по сгибу коленей, когда тело стоит то на двух ногах, то на одной (level у mover считает только две), и путь таза под ними.
 * marks — [{ id, t, leg: 'r' | 'l' | 'both', knee, y — с чего начать }], height(h) — по найденным высотам строит y(t); x(t), z(t) — путь центра тяжести вбок и вперёд.
 * Где центр тяжести относительно таза, меряется по всему кругу и уточняется в несколько заходов: так можно и лететь с одной ноги на другую.
 * path(h, rel) → { y(t), z(t) } — вместо height и z, когда путь зависит от того, где центр тяжести относительно таза (например, человек сидит); half и head — как у mover;
 * warm — посчитать махи заранее (без этого первый кадр после отрыва неточен); hits — моменты касания после полёта: стопу останавливает пол, а не нога, поэтому перед касанием суставы знают только долю meet той скорости, с которой они согнутся после него.
 */
export function weigh(b, { T, plants: own, posture, x, z, marks, height, load, hits = [], meet = 0.15, rounds = 6, fps = 60, warm = false, half, head, path = (h) => ({ y: height(h), z }) }) {
  const E = 1 / 2000, slow = (t) => { const h = hits.find((e) => Math.abs(t - e - E) < 1e-6); return h === undefined ? t : h + E * meet; }; // так mover меряет скорость сразу после касания
  const plants = Object.fromEntries(Object.entries(own).map(([k, l]) => [k, l.map((p) => ({ ...p, heel: (t) => (typeof p.heel === 'function' ? p.heel(slow(t)) : p.heel ?? 0) }))]));
  const mod = (t) => ((t % T) + T) % T, n = Math.round(T * fps);
  let rel = () => V(0, 0.05, 0.03), h = Object.fromEntries(marks.map((m) => [m.id, m.y])), way = path(h, rel), now = null, M;
  const com = (t) => V(x(t), now !== null && Math.abs(t - now[0]) < 1e-7 ? now[1] : way.y(t), way.z(t)), fresh = () => {
    const r = rel, m = mover(b, { period: T, plants, half, head, hips: (t) => com(mod(slow(t))).sub(r(mod(slow(t)))), posture: (t) => posture(slow(t)) });
    if (warm) for (const l of Object.values(plants)) for (const p of l) m.solve(mod(p.off + 1e-4)); // первый кадр маха mover считает заодно с его началом и концом, и тело остаётся не на месте: пусть это случится здесь, а не в замере
    return m;
  };
  for (let i = 0; i < rounds; i++) {
    const next = {};
    M = fresh();
    for (const m of marks) {
      let lo = h[m.id] - 0.35, hi = h[m.id] + 0.35;
      for (let k = 0; k < 20; k++) { const mid = (lo + hi) / 2; now = [m.t, mid]; const f = M.solve(m.t, m.leg === 'both' ? ['r', 'l'] : [m.leg]); if ((m.leg === 'both' ? (f.r.knee + f.l.knee) / 2 : f[m.leg].knee) > m.knee) lo = mid; else hi = mid; }
      now = null; next[m.id] = (lo + hi) / 2;
    }
    h = next; way = path(h, rel); M = fresh();
    const seen = Array.from({ length: n }, (_, k) => { M.solve(k / fps); return b.com(load?.(k / fps)).sub(b.hips()); }), round = (v, c) => (c === 'y' ? v[c] : -v[c]); // через полкруга тело развёрнуто: вперёд и вбок — в другую сторону
    const line = ['x', 'y', 'z'].map((c) => (half ? curve(Array.from({ length: n + 6 }, (_, i) => { const k = i - 3; return [k / fps, k < 0 ? round(seen[k + n], c) : k < n ? seen[k][c] : round(seen[k - n], c)]; })) : curve(seen.map((v, k) => [k / fps, v[c]]), T)));
    rel = (t) => V(...line.map((f) => f(t)));
    way = path(h, rel);
  }
  return { M: fresh(), h, y: way.y, com };
}

export function stepDown(fig, log, levels) {
  // время в узлах — от касания пола правой стопой; у mover свой отсчёт, S назад: мах, начатый в конце круга, не должен через него переходить
  const T = 6.2, S = 1.6, air = 4 / 30, GO = T - air, HOLD = 2.35, from = 1.2, BOX = { top: 0.22, width: 0.56, depth: 0.42, at: [0, -0.08] }, on = { x: 0.1, z: 0.03, yaw: 7, floor: BOX.top }, FOOT = 0.43, b = new Body(fig, { grip: LOOSE });
  const body = tracks({
    pitch: [[0, 9, 60], [0.3, 27, 0], [0.75, 22, 0], [HOLD, 22, 0], [3, 31], [3.45, 30], [4.15, 6], [4.45, 2, 0], [4.8, 2, 0], [5.45, 8], [GO, 11]],
    spine: [[0, 0], [0.3, 6, 0], [0.75, 3, 0], [HOLD, 3, 0], [3.3, 10, 0], [4.45, 0, 0], [4.8, 0, 0], [GO, 2]],
    neck: [[0, 8], [0.3, -10, 0], [0.75, -14, 0], [HOLD, -14, 0], [3.2, 2, 0], [4.45, 2, 0], [4.8, 2, 0], [5.5, 14, 0], [GO, 14]],
    roll: [[0.1, 0, 0], [0.7, -1.5, 0], [HOLD, -1.5, 0], [2.95, 0, 0]],
  }, T);
  const arm = tracks({
    a: [[0, 40], [0.3, 34, 0], [0.75, 38, 0], [HOLD, 38, 0], [3.3, 24], [4.4, -2, 0], [4.8, -2, 0], [5.5, 16], [GO, 38]],
    out: [[0, 34], [0.35, 36, 0], [HOLD, 36, 0], [3.3, 30], [4.4, 9, 0], [4.8, 9, 0], [5.5, 24], [GO, 32]],
    bend: [[0, 30], [0.35, 40, 0], [HOLD, 40, 0], [3.3, 34], [4.4, 13, 0], [4.8, 13, 0], [5.5, 26], [GO, 28]], inward: 0.25, twist: [[0.3, -24, 0], [HOLD, -24, 0], [4.4, 0, 0], [4.8, 0, 0], [GO, -22]],
  }, T);
  const posture = (t) => { trunk(b, body(t)); swingArm(b, 'r', arm(t)); b.mirror('r', ['arm']); };
  // стопы: правая приземляется носком, пятка сразу опускается; левая сгибается и всю стойку висит позади над опорой, потом опускается на неё
  const land = curve([[0, 30, -430], [0.08, 4, -45], [0.15, 0, 0]]), touch = (t, t0, a, len = 0.2) => a * (1 - ease((t - t0) / len)), rise = (t, t1, a, len) => a * ease((t - t1 + len) / len);
  const back = { heel: 40, along: (k) => ease((k - 0.16) / 0.78), height: curve([[0, 0, 0.3], [0.42, 0.29], [0.62, 0.31, 0], [1, BOX.top, -0.25]]) };
  const key = (t, ...a) => [(t + air) / (2.95 + air), ...a], plant = (p) => ({ ...p, on: p.on + S, off: p.off + S, heel: (t) => p.heel(t - S) });
  const plants = {
    r: [plant({ ...on, on: 4.1 - T, off: 5.1 - T, heel: (t) => touch(t, 4.1 - T, 20) + rise(t, 5.1 - T, 14, 0.2), swing: { keys: [[0.16, 24, 44, -14], [0.32, 38, 48, -10], [0.56, 38, 31, -20], [0.8, 30, 20, -32], [0.94, 21, 15, -32]] } }), plant({ x: 0.075, z: FOOT, yaw: 6, floor: 0, on: 0, off: 3.3, heel: (t) => (t < 0.15 ? land(t) : rise(t, 3.3, 46, 0.42)), swing: back })],
    l: [plant({ ...on, on: 2.95 - T, off: -air, heel: (t) => touch(t, 2.95 - T, 30, 0.35) + rise(t, -air, 24, 0.26), swing: { keys: [key(-0.067, 15, 76, -44), key(0, -4, 90, -74), key(0.1, -8, 100, -88), key(0.22, -3, 110, -92), key(0.5, 0, 104, -92), key(0.85, -2, 98, -88), key(1.6, -2, 98, -88), key(HOLD, -2, 98, -88), key(2.6, 1, 96, -76), key(2.8, 11, 103, -50)] } })],
  };
  // центр тяжести: над правой стопой — над серединой опоры — над левой — вперёд за край
  const foot = V(-0.083, 0, FOOT - 0.05), v = 0.7, z0 = foot.z - 0.11 - v * air;
  const x = curve([[0, -0.045, -0.3, 0], [0.32, foot.x, 0], [HOLD, foot.x, 0], [2.95, -0.055], [3.35, 0.07], [3.7, 0.09, 0], [4.35, 0, 0], [4.7, 0, 0], [5.1, 0.088, 0], [5.65, 0.088, 0], [GO, -0.045 + 0.3 * air, -0.3, 0]], T);
  const z = curve([[0, foot.z - 0.11, v, 0], [0.34, foot.z - 0.004, 0], [0.75, foot.z, 0], [HOLD, foot.z, 0], [2.95, 0.33], [3.3, 0.2], [3.85, 0.005, -0.1], [4.35, -0.024, 0], [4.8, -0.022, 0], [5.45, 0.025], [GO, z0, v, 0]], T);
  const marks = [{ id: 'land', t: 0, leg: 'r', knee: 17, y: 1 }, { id: 'low', t: 0.23, leg: 'r', knee: 60, y: 0.86 }, { id: 'keep', t: 1.4, leg: 'r', knee: 41, y: 0.92 }, { id: 'back', t: 2.95, leg: 'r', knee: 34, y: 0.93 }, { id: 'push', t: 3.3, leg: 'r', knee: 11, y: 0.85 }, { id: 'up', t: 3.75, leg: 'l', knee: 64, y: 1.0 }, { id: 'stand', t: 4.5, leg: 'both', knee: 7, y: 1.22 }, { id: 'lean', t: 4.92, leg: 'l', knee: 10, y: 1.22 }, { id: 'one', t: 5.2, leg: 'l', knee: 18, y: 1.22 }, { id: 'sink', t: 5.7, leg: 'l', knee: 31, y: 1.16 }, { id: 'go', t: GO, leg: 'l', knee: 63, y: 1.1 }];
  const height = (h) => curve([...leap(-air, air, h.go, h.land).map(([t, ...r]) => [t < 0 ? GO : 0, ...r]), [0.23, h.low, 0, 6], [0.72, h.keep, 0], [HOLD, h.keep, 0], [2.95, h.back], [3.3, h.push], [3.75, h.up], [4.35, h.stand, 0], [4.7, h.stand, 0], [4.92, h.lean], [5.2, h.one], [5.7, h.sink]], T);
  b.hipsAt(V(0, 0.9, 0));
  const late = (g) => (t) => g(t - S), { M, h } = weigh(b, { T, plants, posture: late(posture), x: late(x), z: late(z), marks: marks.map((m) => ({ ...m, t: (m.t + S) % T })), height: (e) => late(height(e)), hits: [S] }), v0 = (h.land - h.go) / air + (G * air) / 2;
  log(`центр тяжести: ${Object.entries(h).map(([k, e]) => `${k} ${cm(e)}`).join(', ')}; сошёл со скоростью ${v0.toFixed(2)} м/с, касание ${(v0 - G * air).toFixed(2)} м/с`);
  const legs = b.patch('legs', /^(thigh|shin|foot|toes)/), box = { x: [-0.28, 0.28], y: [0, BOX.top], z: [BOX.at[1] - 0.21, BOX.at[1] + 0.21] }, rows = [];
  const res = loop(b, log, {
    rhythm: tempo([{ id: 'hold', dur: HOLD - from }, { id: 'back', dur: 4.7 - HOLD }, { id: 'down', dur: T - 4.7 + 0.6 }, { id: 'hold', dur: from - 0.6 }]), levels, gear: () => [{ kind: 'stepbox', ...BOX }],
    pose: (time) => { const t = (time + from) % T; M.solve((t + S) % T); const n = nearBox(b.surface(legs), box); rows.push(`${time.toFixed(2)} (${t.toFixed(2)}) ${M.text((t + S) % T).slice(5)} | до опоры ${cm(n.m)}, пол ${under(b).toFixed(0)} мм`); return {}; },
  });
  rows.slice(-res.frames.length).forEach((r, i) => { if (i % 3 === 0 || /НЕ ДОСТ/.test(r)) log(r); });
  res.extra.hull = hullOf(b, res.frames);
  return res;
}
