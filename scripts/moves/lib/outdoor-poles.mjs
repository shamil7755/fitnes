// Лыжные палки: наконечник втыкается позади кисти, стоит на снегу и едет вместе с ним, пока рука отталкивается; потом палка волочится вперёд над снегом.
// Кисть сзади раскрывается: палка висит на темляке. Устроено как в скандинавской ходьбе (walks-poles.mjs), но палки длиннее и могут идти обе сразу.
import * as THREE from 'three';
import fs from 'node:fs';
import path from 'node:path';
import { V, deg, lerp, round } from './kit.mjs';
import { along, at, elbowTo, flip } from './body.mjs';
import { ROOT } from './figure.mjs';
import { clamped } from './walks-drill.mjs';
import { gripFor } from './grip.mjs';
import { FIST, SOFT } from './gait.mjs';

const mix = (a, b, k) => Object.fromEntries(Object.keys({ ...a, ...b }).map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n] ?? {}), ...Object.keys(b[n] ?? {})])].map((c) => [c, lerp(a[n]?.[c] ?? 0, b[n]?.[c] ?? 0, k)]))]));
/** Лента темляка по запястью — та же, что у палок скандинавской ходьбы: фигура одна и та же. */
const band = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'src/body/moves/nordic-walking.json'), 'utf8')).gear.find((g) => g.kind === 'poles').band;

/**
 * Путь правой кисти и наконечника, t — секунды от укола: period — секунд на цикл, speed — скорость снега, length — от середины рукояти до наконечника;
 * high — высота кисти при уколе, pull — [[t, где кисть вдоль], …] от укола до отрыва: высоту кисти решает сама палка, потому что наконечник стоит на снегу;
 * back — [[t, вдоль, высота], …] — кисть после отрыва; x — кисть от середины наружу, wide — насколько наконечник дальше кисти, lift — как высоко он проносится.
 */
export function polePath({ period, speed, length: L, high, pull, back, x, wide = 0.05, lift = 0.09 }) {
  const off = pull.at(-1)[0], z = clamped(pull, ...[1, -1].map((e) => { const [a, b] = e > 0 ? pull : pull.slice(-2); return (b[1] - a[1]) / (b[0] - a[0]) * (e > 0 ? 0.6 : 1); })), tip0 = pull[0][1] - Math.sqrt(L * L - high * high - wide * wide);
  const tip = (t) => tip0 - speed * t, y = (t) => Math.sqrt(L * L - wide * wide - (z(t) - tip(t)) ** 2), d = 1e-4, v = (f, t, e) => (f(t + e) - f(t)) / e;
  const zb = clamped([[off, z(off)], ...back.map((k) => [k[0], k[1]]), [period, z(0)]], v(z, off, -d), v(z, 0, d)), yb = clamped([[off, y(off)], ...back.map((k) => [k[0], k[2]]), [period, y(0)]], v(y, off, -d), v(y, 0, d));
  return (t0) => {
    const t = ((t0 % period) + period) % period, stands = t <= off, u = (t - off) / (period - off), rise = stands ? 0 : lift * Math.sin(Math.PI * u) ** 1.5, h = stands ? y(t) : yb(t), at = stands ? z(t) : zb(t);
    return { hold: V(-x, h, at), tip: V(-x - wide, rise, at - Math.sqrt(L * L - (h - rise) ** 2 - wide * wide)), stands };
  };
}

/** Руки с палками на теле b. put(s, путь, loose) ставит руку и возвращает { at, tracks }; loose — насколько раскрыта кисть; gear — снаряд. */
export function holding(b, fig, { length, r = 0.0145 }) {
  b.grasp({ ...gripFor(fig, r, 6), slant: 6 });
  const fist = b.fingers.r, last = {}, worst = { off: 0, wrist: 0, side: 0, swing: 0, elbow: 180 };
  return {
    worst, gear: { kind: 'skipoles', length, r, band: band() }, text: () => `руки: рукоять до ${worst.off.toFixed(2)} мм, запястье до ${worst.wrist.toFixed(0)}°, вбок до ${worst.side.toFixed(0)}°, палка в кисти до ${worst.swing.toFixed(0)}°, локоть от ${worst.elbow.toFixed(0)}°, от плеча до рукояти до ${(worst.far * 100).toFixed(0)} см (рука — 60)`,
    put(s, w, k, { pole = V(-0.3, -0.7, -0.9), lift = {} } = {}) {
      const side = (v) => (s === 'r' ? v : flip(v)), H = side(w.hold), T = side(w.tip), dir = T.clone().sub(H).normalize();
      if (last[s]) b.arm[s] = last[s]; else b.setArm(s, { flexion: 25, abduction: 14, rotation: -10, elbow: 80, supination: -85 });
      Object.assign(b.arm[s], { protraction: 0, elevation: 0, ...lift });
      b.fingers[s] = mix(fist, SOFT, 0.6 * k);
      const inward = side(V(1, 0, 0));
      for (let n = 0; n < 4 && (!n || b.hand(s).hold.distanceTo(H) > 5e-4); n++) b.reach(s, (a) => [at(a.hold, H, 4000), along(a.dir, dir, lerp(16, 2, k)), (1 - a.palm.dot(inward)) * 14, (a.a.supination + 78) * 0.12, elbowTo(a, side(pole), 6)].flat(3), { lim: { elbow: [8, 150], deviation: [-20, 20], hand: [-32, 26], supination: [-135, -20] }, calm: 0.02, stiff: 0.6, iters: 160 });
      last[s] = b.arm[s];
      const a = b.hand(s), far = a.shoulder.distanceTo(side(w.hold)); worst.far = Math.max(worst.far ?? 0, far);
      const name = s === 'r' ? 'R' : 'L', p = V(0, 0, 0), q = new THREE.Quaternion();
      H.copy(T).addScaledVector(a.hold.clone().sub(T).normalize(), length); // палка жёсткая: наконечник на месте, верх — там, где ладонь
      worst.off = Math.max(worst.off, a.hold.distanceTo(H) * 1000); worst.wrist = Math.max(worst.wrist, Math.abs(b.arm[s].hand)); worst.side = Math.max(worst.side, Math.abs(b.arm[s].deviation)); worst.swing = Math.max(worst.swing, deg(a.dir.angleTo(dir))); worst.elbow = Math.min(worst.elbow, b.arm[s].elbow);
      a.world[fig.rig.index.get('radius_' + s)].decompose(p, q, V(1, 1, 1));
      return { at: H, tracks: { ['pole' + name]: [...H.toArray(), ...T.toArray()].map((v) => round(v)), ['cuff' + name]: [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))] } };
    },
  };
}
export { FIST };
