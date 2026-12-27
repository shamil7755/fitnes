// Лёгкая палка вдоль спины: касается крестца, лопаток и затылка, правая кисть держит её за шеей, левая — за поясницей. Дальше она едет вместе с корпусом.
import * as THREE from 'three';
import { V, elbowTo, rad, round } from './kit.mjs';
import { SIDES, along, at, cm } from './body.mjs';

const say = (p) => p.toArray().map(cm).join(' ');

/**
 * r — радиус палки; ends — [низ, верх] от точки между лопатками, м; hold — на сколько выше (плюс) или ниже неё держат { r: за шеей, l: за поясницей }.
 * Сгиб шеи подбирается так, чтобы затылок лёг на палку. Возвращает { neck, track() }: track — середина палки и её поворот (ось — y) для снаряда spinestick.
 */
export function alongSpine(b, { r, ends = [-0.62, 0.5], hold = { r: 0.13, l: -0.3 } }, log) {
  b.pitch = 0; b.shift.set(0, 0, 0);
  const line = () => { const P = b.surface(), out = []; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < r) out.push([P[i + 1], P[i + 2]]); return out; };
  const S = b.joint('upper_arm_r').y, all = line(), back = (lo, hi, k) => all.filter(([y]) => y > S + lo && y < S + hi).reduce((m, p) => (p[1] - k * p[0] < m[1] - k * m[0] ? p : m));
  let k = 0, low, top;
  for (let i = 0; i < 6; i++) { low = back(-0.47, -0.28, k); top = back(-0.1, 0.08, k); k = (top[1] - low[1]) / (top[0] - low[0]); }
  const front = (y) => top[1] + k * (y - top[0]);
  // затылок — на той же прямой
  let lo = -12, hi = 12;
  for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; b.neck = { flexion: m }; const g = Math.min(...line().filter(([y]) => y > S + 0.17).map(([y, z]) => z - front(y))); if (g > -0.001) hi = m; else lo = m; }
  const neck = round((lo + hi) / 2, 100), d = V(0, 1, k).normalize(), axis = (y) => V(0, y, front(y) - (r + 0.001) * Math.hypot(1, k));
  b.neck = { flexion: neck };
  log(`палка: у крестца ${low.map(cm).join(' ')}, у лопаток ${top.map(cm).join(' ')}, наклон к корпусу ${(-(Math.atan(k) * 180) / Math.PI).toFixed(1)}°, шея ${neck}°`);
  const grab = (s, { up, dir, palm, wrist, pole }) => {
    const p = axis(top[0] + up);
    let best;
    for (const twist of [-170, -120, -70, -20]) {
      b.aimAt(s, p.clone().add(wrist), pole, twist);
      const e = b.reach(s, (h) => [at(h.hold, p), along(h.dir, dir), along(h.palm, palm, 20), elbowTo(h, pole, 30)], { iters: 250, calm: 0, lim: { hand: [-60, 50] } });
      if (!best || e.error < best.error - 0.05) best = { error: e.error, twist, arm: { ...b.arm[s] } };
    }
    b.arm[s] = best.arm;
    const h = b.hand(s);
    log(`кисть ${s}: на палке ${say(h.hold)} (мимо на ${(h.hold.distanceTo(p) * 1000).toFixed(1)} мм), ошибка ${best.error.toFixed(1)}, начало ${best.twist}, локоть ${say(h.elbow)}, запястье ${say(h.wrist)}, ладонь ${h.palm.toArray().map((v) => v.toFixed(2)).join(' ')}, ${b.text(s)}`);
  };
  grab('r', { up: hold.r, dir: d, palm: V(0.25, 0, 1).normalize(), wrist: V(-0.08, 0.01, -0.03), pole: V(-1, 0.55, 0) });
  grab('l', { up: hold.l, dir: d.clone().negate(), palm: V(0.2, 0, -1).normalize(), wrist: V(0.08, 0, 0.02), pole: V(1, -0.9, -0.3) });
  const mid = axis(top[0] + (ends[0] + ends[1]) / 2), chest = b.id('spine_05'), own = b.world()[chest].clone().invert().multiply(new THREE.Matrix4().compose(mid, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), V(1, 1, 1)));
  const track = () => { const m = b.world()[chest].clone().multiply(own), p = V(0, 0, 0), q = new THREE.Quaternion(); m.decompose(p, q, V(0, 0, 0)); return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))]; };
  return { neck, long: round(ends[1] - ends[0]), track };
}
export { SIDES, rad };
