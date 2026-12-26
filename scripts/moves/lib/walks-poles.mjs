// Скандинавская ходьба: обычный шаг, а руки держат палки. Наконечник втыкается сзади от кисти, стоит на земле и едет вместе с ней,
// пока рука отталкивается; потом палка волочится вперёд над самой землёй. Кисть сзади раскрывается: палка висит на темляке.
import * as THREE from 'three';
import { V, deg, lerp, round } from './kit.mjs';
import { SIDES, along, at, elbowTo, flip } from './body.mjs';
import { check, clamped } from './walks-drill.mjs';
import { gait, loop } from './gait.mjs';
import { gripFor } from './grip.mjs';

/** Палка: сколько от середины рукояти до наконечника, радиус рукояти, м. */
export const POLE = { length: 1.07, r: 0.0145 };
/** Палка стоит на земле с доли цикла ON до OFF: 0 — касание пяткой той же стороны, рука впереди около 0.5. */
const ON = 0.5, OFF = 1.08;

/** Путь правой рукояти и наконечника (x — наружу, ground — земля) в доле цикла f. */
function path({ speed, period }, ground) {
  const up = loop([[0, 0.862], [0.08, 0.862], [0.2, 0.895], [0.32, 0.945], [0.43, 1.0], [0.5, 1.008], [0.62, 0.968], [0.76, 0.902], [0.89, 0.873]]);
  const FRONT = 0.415, L = POLE.length, flat = (y) => Math.sqrt(L * L - y * y), tip0 = FRONT - flat(up(ON));
  const push = (g) => tip0 - speed * period * (g - ON) + flat(up(g)), d = 1e-4;
  const back = clamped([[OFF, push(OFF)], [OFF + 0.08, push(OFF) - 0.018], [1 + ON, FRONT]], (push(OFF) - push(OFF - d)) / d, (push(ON + d) - push(ON)) / d);
  return (f) => {
    const g = f < ON ? f + 1 : f, y = up(f), stands = g <= OFF, u = (g - OFF) / (1 + ON - OFF);
    const high = stands ? 0 : 0.07 * Math.sin(Math.PI * u) ** 1.5, z = stands ? push(g) : back(g), drop = y - high;
    const x = 0.245 + 0.015 * Math.cos(2 * Math.PI * f);
    return { hold: V(-x, y + ground, z), tip: V(-x - 0.02, high + ground, z - Math.sqrt(L * L - drop * drop - 4e-4)), stands, g };
  };
}

const mix = (a, b, k) => Object.fromEntries(Object.keys({ ...a, ...b }).map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n] ?? {}), ...Object.keys(b[n] ?? {})])].map((c) => [c, lerp(a[n]?.[c] ?? 0, b[n]?.[c] ?? 0, k)]))]));

/** Лента темляка на запястье: замкнутая линия по коже чуть выше сустава кисти, в осях кости предплечья. at — где эти оси в мире. */
function bracelet(fig, { up = 0.014, count = 28 } = {}) {
  const { world } = fig.pose({ radius_r: { supination: -82 } }), i = fig.rig.index.get('radius_r'), w = fig.joint(world, 'hand_r'), n = fig.joint(world, 'forearm_r').sub(w).normalize(), { P } = fig.surface(world, fig.select(/^(radius|forearm|hand)_r/)), near = [];
  const u = V(0, 0, 1).addScaledVector(n, -n.z).normalize(), v = n.clone().cross(u), o = w.clone().addScaledVector(n, up), inv = world[i].clone().invert();
  for (let k = 0; k < P.length; k += 3) { const p = V(P[k], P[k + 1], P[k + 2]).sub(o); if (Math.abs(p.dot(n)) < 0.012) near.push([p.dot(u), p.dot(v)]); }
  const c = [0, 1].map((e) => (Math.min(...near.map((p) => p[e])) + Math.max(...near.map((p) => p[e]))) / 2);
  // лента натянута: её точка в направлении a — опорная прямая вокруг всех точек кожи
  const reach = (a) => Math.max(...near.map((p) => (p[0] - c[0]) * Math.cos(a) + (p[1] - c[1]) * Math.sin(a)));
  const ring = Array.from({ length: count }, (_, k) => {
    const a = k / count * 2 * Math.PI, r = Math.min(...Array.from({ length: 41 }, (_, e) => { const d = (e - 20) * 0.06; return reach(a + d) / Math.cos(d); })) + 0.0025;
    return o.clone().addScaledVector(u, c[0] + r * Math.cos(a)).addScaledVector(v, c[1] + r * Math.sin(a)).applyMatrix4(inv).toArray().map((x) => round(x));
  });
  return { ring, at: (m, s) => { const p = V(0, 0, 0), q = new THREE.Quaternion(); m[fig.rig.index.get('radius_' + s)].decompose(p, q, V(1, 1, 1)); return { p, q }; } };
}

export function nordic(fig, log, { walk, ground, cycles, from, open, levels, gear }) {
  const r = gait(fig, () => {}, { ...walk, ground, cycles, from, levels, gear }), b = r.body, way = path(walk, ground), g = gripFor(fig, POLE.r, 6);
  const { frames: { length: N }, extra: { fps } } = r, n = N / cycles;
  b.grasp({ ...g, slant: 6 });
  const band = bracelet(fig), fist = b.fingers.r, frac = (f) => ((f % 1) + 1) % 1, TAU = Math.PI * 2;
  /** Насколько раскрыта кисть: 1 — рука сзади. */
  const loose = (f) => { const d = Math.abs(frac(f - 1.05 + 0.5) - 0.5), u = Math.min(1, Math.max(0, (0.27 - d) / 0.17)); return u * u * (3 - 2 * u); };
  let last = {}, worst = { off: 0, wrist: 0, side: 0, swing: 0 };
  const step = (i) => {
    const f = from + i / n, tracks = {}, hold = {};
    const was = { r: b.arm.r, l: b.arm.l };
    r.pose(f);
    for (const s of SIDES) {
      const h = frac(f + (s === 'r' ? 0 : 0.5)), side = (v) => (s === 'r' ? v : flip(v)), w = way(h), H = side(w.hold), T = side(w.tip), dir = T.clone().sub(H).normalize(), k = loose(h);
      if (last[s]) b.arm[s] = was[s];
      else b.setArm(s, { flexion: 10, abduction: 14, rotation: -10, elbow: 50, supination: -85, hand: 0, deviation: 0, protraction: 0, elevation: -2 });
      b.fingers[s] = mix(fist, open, 0.62 * k);
      const inward = side(V(1, 0, 0));
      b.reach(s, (a) => [at(a.hold, H, 4000), along(a.dir, dir, lerp(16, 2, k)), (1 - a.palm.dot(inward)) * 14, elbowTo(a, side(V(-0.35, -0.2, -1)), 6)].flat(3), { lim: { elbow: [12, 150], deviation: [-20, 0], hand: [-35, 30] }, calm: 0.02, stiff: 0.6, iters: 200 });
      last[s] = true;
      const a = b.hand(s);
// палка жёсткая: наконечник на месте, а верх лежит там, где на самом деле ладонь
      H.copy(T).addScaledVector(a.hold.clone().sub(T).normalize(), POLE.length);
      hold[s] = H;
      worst.off = Math.max(worst.off, a.hold.distanceTo(H) * 1000); worst.wrist = Math.max(worst.wrist, Math.abs(b.arm[s].hand)); worst.side = Math.max(worst.side, Math.abs(b.arm[s].deviation)); worst.swing = Math.max(worst.swing, deg(a.dir.angleTo(dir)));
      tracks['pole' + (s === 'r' ? 'R' : 'L')] = [...H.toArray(), ...T.toArray()].map((v) => round(v));
      const c = band.at(a.world, s);
      tracks['cuff' + (s === 'r' ? 'R' : 'L')] = [...c.p.toArray().map((v) => round(v)), ...c.q.toArray().map((v) => round(v, 1e5))];
    }
    const A = TAU * i / N;
    return { at: hold, tracks: { belt: [round(Math.cos(A), 1e5), round(Math.sin(A), 1e5)], ...tracks } };
  };
  for (let i = -n; i < 0; i++) step(i);
  const { frames, tracks } = b.repeat(r.tempo, (_, i) => step(i), { fps, log });
  log(`руки: рукоять до ${worst.off.toFixed(2)} мм, запястье до ${worst.wrist.toFixed(0)}°, вбок до ${worst.side.toFixed(0)}°, палка в кисти поворачивается до ${worst.swing.toFixed(0)}°`);
  check(fig, frames, { fps, ground, speed: walk.speed, n }, log);
  return { ...r, frames, extra: { ...r.extra, tracks, gear: [...r.extra.gear, { kind: 'poles', length: POLE.length, r: POLE.r, band: band.ring }] } };
}
