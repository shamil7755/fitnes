// Выпад с выпрыгиванием: толчок двумя ногами, в полёте ноги меняются местами, мягкое приземление снова в выпад.
import { V, lerp, s5, tempo } from './kit.mjs';
import { SIDES, cm } from './body.mjs';
import { FPS, balance, curve, leap, loop, rise } from './jumps-air.mjs';
import { footing, halve, legLevels } from './lunge-kit.mjs';
import { apart } from './squat-body.mjs';
import { chest, deep, floorOf, kneeGap, kneeRow, legsApart, pose, put, swing } from './lunges2-step.mjs';

/** frames — кадров на один прыжок, air — из них в воздухе; start — с какого кадра после отрыва начинается повтор. T — нижнее положение (см. deep), knee — самое прямое колено при отрыве. */
export function splitJump(fig, log, { b, set, frames, air, start, T, knee, lift, levels }) {
  const P = frames / FPS, AIR = air / FPS, half = AIR / 2, D = 2 * P, stay = { x: 0.1, z: 0, yaw: 6 }, mod = (x, m) => ((x % m) + m) % m;
  const lean = curve([[0, T.lean[0]], [P / 2, T.lean[1]]], P);
  const torso = (t) => { b.pitch = lean(t); b.spine = { flexion: chest(0) }; b.neck = { flexion: -2 }; };
  // рука вперёд — та, что напротив передней ноги; меняются вместе с ногами. w = 1 — впереди левая нога
  const swap = 0.3, w = (t) => { const x = mod(t + P / 2, D), k = (c) => s5(Math.min(1, Math.max(0, (x - c + swap) / (2 * swap)))); return x < P ? -1 + 2 * k(P / 2) : 1 - 2 * k(1.5 * P); };
  const arms = (t) => { const k = w(t), a = (v) => [lerp(-42, 42, (v + 1) / 2), lerp(68, 92, (v + 1) / 2)]; set({ r: a(k), l: a(-k) }); };
  // нижнее положение: левая впереди
  torso(P / 2); b.hipsAt(V(0, 0.6, 0));
  const { place, low, long } = deep(b, { stay, over: stay, T });
  place(); arms(P / 2);
  const c = b.com(), zc = c.z, back = { ...stay, z: -long };
  log(`внизу: таз ${cm(low)}, шаг ${cm(long)} см, центр тяжести ${cm(c.y)} ${cm(zc)}, заднее колено до пола ${cm(kneeGap(b, 'r'))}`);
  // пятка одной ноги за два прыжка: опора впереди, полёт, опора сзади, полёт. 0 — середина полёта перед опорой впереди
  const heel = curve([[0, 34], [half, 20], [half + 0.2, 0, 0], [P - half - 0.2, 0, 0], [P - half, 30], [P, 52], [P + half, 48], [P + P / 2, T.heel, 0], [D - half, 60]], D);
  const go = { lift, peak: 0.5, soft: 1, when: { z: [0, 1] } }, off = swing(fig, { ...go, from: stay, to: back, tilt: (k) => heel(k), air: [P - half, P + half] }), on = swing(fig, { ...go, from: back, to: stay, tilt: (k) => heel(k), air: [D - half, D + half] });
  const foot = (x) => { const t = mod(x, D); return t < half ? on(t + D) : t < P + P / 2 ? off(t) : on(t); };
  const legs = (t) => { const f = { l: foot(t), r: foot(t + P) }; return Object.fromEntries(SIDES.map((s) => [s, put(b, s, f[s])])); };
  const at = (t, y) => { torso(t); arms(t); return balance(b, V(0, y, zc), () => legs(t)); };
  // центр тяжести на отрыве и касании: выше всего, где обе ноги ещё чуть согнуты
  const top = (t) => halve((y) => { const l = at(t, y); return knee - Math.min(l.l.knee, l.r.knee); }, 0.7, 1.05), y0 = top(P - half - 1e-6), y1 = top(half + 1e-6) - 0.012;
  const height = curve([...leap(-half, AIR, y0, y1), [P / 2, c.y, 0, 8]], P);
  log(`отрыв ${cm(y0)}, касание ${cm(y1)} см, полёт ${AIR.toFixed(2)} с, прыжок на ${cm(rise(AIR))} см`);
  const rows = [], t0 = -half + start / FPS;
  let miss = 0;
  const phases = [{ id: 'hold', dur: D }];
  const res = loop(b, log, { rhythm: tempo(phases), levels: legLevels(levels), gear: () => [], pose: (time) => { const l = at(time + t0, height(time + t0)); miss = Math.max(miss, l.l.miss, l.r.miss); rows.push([l.r.knee, l.l.knee]); return {}; } });
  kneeRow(rows.slice(-res.frames.length), log, 2);
  if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
  footing(b, res.frames, 0, log, { fps: FPS, load: () => [] }); floorOf(b, res.frames, log); legsApart(b, res.frames, log, 2);
  const hand = b.patch('low_r', /^(forearm|radius|hand|index|thumb).*_r$/), trunk = b.patch('trunk', /^(spine|pelvis|thigh)/);
  log(`от предплечья и кисти до корпуса, мм: ${[0, 6, 12, 38, 44, 50, 56, 62, 68].map((i) => apart(b, hand, trunk, res.frames[i].world).gap.toFixed(0)).join(' ')}`);
  return res;
}
