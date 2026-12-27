// Боевые канаты с большим махом: руки по очереди от бедра до уровня плеча, по каждому канату к креплению бегут высокие волны.
import { V, lerp, rad, round } from './kit.mjs';
import { Body, along, at, cm, elbowTo } from './body.mjs';
import { halves, pushing } from './cardio-cycle.mjs';
import { gripFor } from './grip.mjs';
import { hullOf } from './plyo-body.mjs';

const TURN = Math.PI * 2;

/** a — фаза правой руки: 90° — кисть у плеча, 270° — у бедра; левая — на пол-оборота позже. */
export function ropeWaves(fig, log, levels) {
  const slant = 4, r = 0.02, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), feet = { x: 0.185, z: 0, yaw: 13 }, X0 = 0.215, LEAN = 13;
  const spine = [1, 1.5, 2, 2, 1.5];
  let hips = V(0, 0.853, 0);
  const trunk = (a) => {
    const k = Math.sin(a - 0.25);
    b.pitch = LEAN; b.roll = 0; b.yaw = 2.5 * k;
    b.spine = { flexion: spine, rotation: 1.1 * k, side_bend: 0.7 * k }; b.neck = { flexion: -4, rotation: -2.2 * k, side_bend: -0.9 * k };
    b.hipsAt(V(0, hips.y + 0.008 * Math.cos(2 * a), hips.z));
  };
  // центр тяжести — над серединой стоп
  for (let i = 0; i < 12; i++) { trunk(0.25); const l = b.steps(feet); b.setArms({ flexion: 40, abduction: 5, elbow: 40, supination: -60 }); hips.z += b.arch(feet) - b.com().z; if (i === 11) log(`стойка: таз ${hips.toArray().map(cm).join(' ')}, колени ${l.map((e) => e.knee.toFixed(0)).join('/')}°, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`); }
  trunk(0.25);
  const S0 = b.joint('upper_arm_r'), swing = (k) => { const h = (k + 1) / 2, g = rad(lerp(19, 86, h)), R = lerp(0.555, 0.55, h); return V(-X0, S0.y - R * Math.cos(g), S0.z + R * Math.sin(g)); };
  let e;
  const arm = (a, iters) => {
    const k = Math.sin(a), h = (k + 1) / 2, p = swing(k), pole = V(lerp(-0.42, -0.85, h), lerp(-0.55, -0.5, h), lerp(-0.72, -0.15, h)), t = V(0.04, lerp(0.2, 0.62, h) + 0.14 * Math.cos(a), lerp(1, 0.85, h)).normalize(); // t — куда канат выходит из кулака
    b.arm.r = { ...b.arm.r, protraction: 1 + 5 * h, elevation: -2 + 5 * h };
    e = b.reach('r', (q) => [at(q.hold, p), along(q.dir.clone().negate(), t, 30), along(q.palm, V(1, 0, 0), 20), elbowTo(q, pole, 60)], { iters, stiff: 1.5, lim: { deviation: [-25, 40] } });
    return p;
  };
  b.aimAt('r', swing(0).add(V(0, 0, -0.06)), V(-0.42, -0.75, -0.5), 0);
  arm(0, 200);
  for (let i = 0; i < 40; i++) { const a = (i / 20) * TURN; trunk(a); const p = arm(a, 60); if (i > 19 && i % 2 === 0) log(`угол ${(i - 20) * 18}: кисть ${p.toArray().map(cm).join(' ')}, ошибка ${e.error.toFixed(1)}, ${b.text()}, большой палец ${b.hand('r').dir.negate().toArray().map((v) => v.toFixed(2)).join(' ')}`); }
  const low = swing(-1), top = swing(1), mid = V(-X0, (low.y + top.y) / 2, 0);
  const rhythm = pushing(0.8, 3, { ramp: 0.3, work: 0.6 }), G = { kind: 'bigropes', r, hand: [X0, round(mid.y), round(S0.z + 0.42)], swing: round((top.y - low.y) / 2), anchor: [0.055, 3.35], waves: 1.75, calm: 0.84 };
  log(`канат: ${JSON.stringify(G)}`);
  const res = halves(b, log, {
    rhythm, first: rad(90), trunk, side: (a) => { b.step('r', feet); arm(a, 40); return b.hand('r').hold; },
    tracks: (a) => {
      const w = b.world(), end = (s) => { const h = b.hand(s, w); return [...h.hold.toArray(), ...h.dir.clone().negate().toArray()].map((v) => round(v, 1e5)); };
      return { ropeR: end('r'), ropeL: end('l'), wave: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)] };
    },
    levels, gear: () => [G],
  });
  res.extra.hull = hullOf(b, res.frames);
  return res;
}
