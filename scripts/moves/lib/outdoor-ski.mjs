// Лыжи: классический попеременный ход и коньковый ход с толчком палками на каждый шаг.
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { Body, SIDES, Y, cm, flip, flipQ, spin } from './body.mjs';
import { curve } from './jumps-air.mjs';
import { boot, bootTracks, soleOf } from './outdoor-boot.mjs';
import { skate, wave } from './outdoor-glide.mjs';
import { holding, polePath } from './outdoor-poles.mjs';

const TAU = Math.PI * 2;
/** Снег: рисунок длиной около полутора метров укладывается в путь за повтор нацело. */
const snow = (loop, more) => ({ kind: 'field', of: 'snow', loop, step: round(loop / Math.round(loop / 1.5), 1e5), top: 0.01, ...more });
const TOP = 0.01, DROP = 0.034, PIN = 0.2;
const seven = (p, q) => [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];

/**
 * Классический ход. Правая лыжа за цикл: короткий толчок — она стоит на снегу и едет назад вместе с ним; потом отрывается пяткой вверх, проносится вперёд и скользит под согнутой ногой.
 * Носок ботинка закреплён в скобе, пятка свободна. Правая палка толкается, пока толкается левая нога.
 */
export function classic(fig, log, { levels }) {
  const T = 1.4, speed = 2.8, fps = 30, b = new Body(fig), sole = soleOf(fig), x0 = 0.105, ahead = 0.98;
  const z = curve([[0, 0.12, -speed], [0.12, 0.12 - 0.12 * speed, -speed], [0.27, -0.46, 0], [0.64, 0.13, 1.35], [0.84, 0.275, 0], [1.26, 0.235, -0.3]], T);
  const lift = curve([[0.12, 0], [0.28, 0.135], [0.45, 0.1], [0.66, 0], [1, 0]], T), heel = curve([[0, 1], [0.12, 27, 260], [0.26, 47, 0], [0.44, 27], [0.64, 1], [1, 0], [1.3, 0]], T);
  const height = curve([[0.0, 0.838], [0.22, 0.862]], T / 2), pitch = 22, spine = [3, 3, 3.5, 3.5, 2];
  const hands = holding(b, fig, { length: 1.28 }), at0 = 0.6, way = polePath({ period: T, speed, length: 1.28, high: 1.24, pull: [[0, 0.58], [0.1, 0.5], [0.2, 0.36], [0.3, 0.14], [0.42, -0.13]], back: [[0.5, -0.17, 0.965], [0.72, -0.07, 0.93], [0.97, 0.26, 1.04], [1.2, 0.56, 1.2]], x: 0.24, lift: 0.075 });
  const miss = { mm: 0, t: 0 }, q0 = spin(Y, sole.yaw), one = V(1, 0, 0), knees = [];
  const step = (t) => {
    const f = t / T, sway = -0.022 * Math.sin(TAU * (f - 0.42)); // таз над скользящей ногой: правая скользит около 1 с
    const turn = 6 * wave(f, 0.18); // таз: нога, ушедшая назад, ведёт свою сторону назад
    b.pitch = pitch; b.pelvis = { rotation: -turn * 0.8, side_bend: 0 };
    b.spine = { flexion: spine, rotation: (turn * 2.3) / 5 };
    b.neck = { flexion: (6 - pitch - 15) / 3, rotation: -(turn * 1.5) / 3 };
    b.hipsAt(V(-sway, height(((t % (T / 2)) + T / 2) % (T / 2)) + TOP + DROP, 0));
    const tracks = {}, info = {};
    for (const s of SIDES) {
      const u = t + (s === 'r' ? 0 : T / 2), side = (v) => (s === 'r' ? v : flip(v)), a = heel(u), up = Math.max(0, lift(u)), P = V(-x0, TOP + DROP + up, z(u));
      const R = new THREE.Quaternion().setFromAxisAngle(one, rad(a)), S = new THREE.Quaternion().setFromAxisAngle(one, Math.asin(Math.min(0.9, up / (ahead - PIN - 0.17))));
      const r = b.legTo(s, { p: side(V(0, sole.lift, -PIN).applyQuaternion(R).add(P)), q: s === 'r' ? R.clone().multiply(q0) : flipQ(R.clone().multiply(q0)), pole: side(V(-0.06, 0.1, 1)) });
      if (r.miss > miss.mm) Object.assign(miss, { mm: r.miss, t: ((u % T) + T) % T });
      info[s] = { knee: r.knee, z: P.z, up, a };
      tracks[s === 'r' ? 'skiR' : 'skiL'] = seven(side(V(0, 0, -PIN).applyQuaternion(S).add(P)), s === 'r' ? S : flipQ(S));
    }
    const where = {};
    for (const s of SIDES) {
      const g = t + (s === 'r' ? 0 : T / 2) - at0, h = (((g / T) % 1) + 1) % 1, w = way(g), d = Math.abs(((h - 0.4 + 1.5) % 1) - 0.5), k = Math.min(1, Math.max(0, (0.27 - d) / 0.14));
      w.hold.y += TOP; w.tip.y += TOP;
      const r = hands.put(s, w, k * k * (3 - 2 * k), { lift: { protraction: 9 * wave(h, 0.95), elevation: -1 } });
      where[s] = r.at; Object.assign(tracks, r.tracks);
    }
    return { at: where, tracks, info };
  };
  const n = Math.round(T * fps);
  for (let i = -n; i < 0; i++) step(from(i / fps));
  function from(t) { return t + 1.22; } // первый кадр: нога сзади после толчка, рука с палкой впереди
  const rhythm = { total: n / fps, phases: [{ id: 'hold', from: 0, to: round(n / fps) }], u: () => 1 };
  const { frames, tracks } = b.repeat(rhythm, (t, i) => { const { at, tracks: own } = step(from(t)), a = (TAU * i) / n; return { at, tracks: { belt: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)], ...bootTracks(fig, b.world()), ...own } }; }, { fps, log });
  for (let i = 0; i < 20; i++) { const t = (i / 20) * T, { info: { r } } = step(t), c = b.com(); knees.push(`${t.toFixed(2)} колено ${r.knee.toFixed(0)}, скоба ${cm(r.z)} выс ${cm(r.up)} пятка ${r.a.toFixed(0)}°, центр тяжести ${cm(-c.x)} ${cm(c.z)}, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, кисть ${b.hand('r').hold.toArray().map(cm).join(' ')}, ${b.text()}`); }
  if (process.env.TABLE) log(knees.join('\n'));
  if (miss.mm > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.mm.toFixed(1)} мм на ${miss.t.toFixed(2)} с`);
  log(hands.text());
  apart({ frames, extra: { tracks } }, fps, log);
  return { frames, tempo: rhythm, extra: { fps, tracks, levels, gear: [snow(round(speed * T), { length: 3.1, width: 1.1, z: -0.1, grooves: [-x0, x0] }), { kind: 'boots', on: 'ski', ...boot(fig, { top: 0.165 }), drop: 0.012 }, { kind: 'skis', length: 1.95, ahead, drop: DROP, pin: PIN }, hands.gear] } };
}

/** Не задевают ли палки лыжи и голени: самые близкие места. */
function apart({ frames, extra: { tracks } }, fps, log) {
  const pt = (a, l) => V(0, 0, l).applyQuaternion(new THREE.Quaternion(...a.slice(3))).add(V(a[0], a[1], a[2])), found = [];
  for (const p of 'RL') for (const s of 'RL') {
    let near = Infinity, when = 0, where = 0;
    frames.forEach((f, i) => { const P = tracks['pole' + p][i], K = tracks['ski' + s][i]; for (let a = 0; a <= 1; a += 0.02) { const u = V(P[0], P[1], P[2]).lerp(V(P[3], P[4], P[5]), a); for (let l = -0.95; l <= 0.95; l += 0.03) { const d = pt(K, l).distanceTo(u); if (d < near) { near = d; when = i / fps; where = l; } } } });
    found.push(`палка ${p} — лыжа ${s}: ${cm(near)} см (${when.toFixed(2)} с, ${where.toFixed(2)})`);
  }
  log(found.join('; '));
}

/** Коньковый ход: шаг конькобежца на лыжах, на каждый шаг — толчок обеими палками, пока лыжа скользит под согнутой ногой. */
export function skateSki(fig, log, { levels }) {
  const T = 2, speed = 3, half = T / 2, first = 0.41, L = 1.36, s3 = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  const bow = curve([[0, 22], [0.42, 36], [0.88, 20]], 1), beat = (t) => ((t / half - first) % 1 + 1) % 1, on = 0.38 / half;
  const way = polePath({ period: half, speed, length: L, high: 1.26, pull: [[0, 0.63], [0.1, 0.57], [0.2, 0.44], [0.3, 0.23], [0.38, 0.02]], back: [[0.49, -0.04, 0.895], [0.64, 0.1, 0.9], [0.8, 0.4, 1.02]], x: 0.31, wide: 0.23, lift: 0.12 });
  let hands;
  const r = skate(fig, log, {
    period: T, speed, off: 0.6, ground: TOP, drop: DROP, from: 0.42, fps: 30, edge: 0.85,
    start: [0.015, 0.1], yaw: [[0, 4.5], [0.45, 4.8], [0.8, 7.5], [1, 10]], along: [[0, 0.1], [0.5, 0.1], [1, -0.03]],
    swing: [[0.24, 0.34, -0.14, 0.1, 7, 3], [0.55, 0.19, -0.12, 0.1, 5, 3], [0.82, 0.09, 0.04, 0.06, 5, 1]],
    sway: [0.13, 0.05], height: [[0.16, 0.85], [0.62, 0.828]], levels,
    trunk: (f) => ({ pitch: bow(beat(f * T)), spine: 3.5, look: 10, roll: -3 * Math.sin(TAU * (f - 0.05)), side: -1.5 * Math.sin(TAU * (f - 0.05)), twist: 0, yaw: -5 * Math.sin(TAU * (f - 0.05)) }),
    after: (b, t, feet, hipsOf) => {
      hands ??= holding(b, fig, { length: L });
      const g = beat(t), t0 = t - g * half, x0 = 0.5 * hipsOf(t0).x, x1 = 0.5 * hipsOf(t0 + half).x, mid = (b.joint('upper_arm_r').x + b.joint('upper_arm_l').x) / 2, tipX = g <= on ? x0 : x0 + (x1 - x0) * s3((g - on) / (1 - on)), out = { at: {}, tracks: {} };
      for (const s of SIDES) {
        const w = way(g * half), side = s === 'r' ? 1 : -1, d = Math.abs(((g - 0.42 + 1.5) % 1) - 0.5), k = s3((0.27 - d) / 0.14);
        w.hold.y += TOP; w.tip.y += TOP;
        w.hold.x += mid * side; w.tip.x += tipX * side; // путь записан для правой руки, у левой он отражён
        w.hold.z = w.tip.z + Math.sqrt(L * L - (w.hold.y - w.tip.y) ** 2 - (w.hold.x - w.tip.x) ** 2);
        const h = hands.put(s, w, k, { pole: V(-0.4, -0.8, -0.5), lift: { protraction: 9 * wave(g, 0), elevation: -1 } });
        out.at[s] = h.at; Object.assign(out.tracks, h.tracks);
      }
      const own = bootTracks(fig, b.world());
      out.tracks.skiR = own.footR; out.tracks.skiL = own.footL;
      if (process.env.TABLE && t >= 0.3 && t < 1.31) { const a = b.hand('r'); const c = b.hand('l'); log(`${g.toFixed(2)} ЛЕВАЯ до плеча ${cm(c.shoulder.distanceTo(c.hold))} ${b.text('l')} | плечо ${a.shoulder.toArray().map(cm).join(' ')} кисть ${a.hold.toArray().map(cm).join(' ')} хотели ${way(g * half).hold.toArray().map(cm).join(' ')} до плеча ${cm(a.shoulder.distanceTo(a.hold))} ${b.text()}`); }
      return out;
    },
    gear: (loop) => [snow(loop, { length: 2.6, width: 1.9, z: 0.05 }), { kind: 'boots', on: 'ski', ...boot(fig, { top: 0.19 }), drop: 0.012 }, { kind: 'skis', length: 1.8, ahead: 0.93, drop: DROP, pin: PIN }],
  });
  r.extra.gear.push(hands.gear);
  log(hands.text());
  // лыжи не должны задевать друг друга: самое близкое расстояние между ними (вид сверху и по высоте)
  let near = Infinity, when = 0;
  const pt = (a, l) => V(0, 0, l).applyQuaternion(new THREE.Quaternion(...a.slice(3))).add(V(a[0], a[1], a[2]));
  r.extra.tracks.skiR.forEach((R, i) => { const K = r.extra.tracks.skiL[i]; for (let p = -0.87; p <= 0.93; p += 0.05) for (let q = -0.87; q <= 0.93; q += 0.05) { const d = pt(R, p).distanceTo(pt(K, q)); if (d < near) { near = d; when = i / 30; } } });
  log(`между лыжами не меньше ${cm(near)} см (${when.toFixed(2)} с)`);
  apart(r, 30, log);
  return r;
}
export { deg };
