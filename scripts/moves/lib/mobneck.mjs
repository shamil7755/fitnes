// Шея и запястья: ритм из отрезков, круги головой, пальцы на подбородке.
import * as THREE from 'three';
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { minimize } from './solve.mjs';
import { fingersOf, handSkin, nearest, packFingers, wristOf } from './neck-hands.mjs';
import { cycle } from './cycle.mjs';

/** Ритм из отрезков: id, side, dur и k — [откуда, куда]; value(t) — где движение сейчас, между концами — плавно. */
export function track(list) {
  let from = 0;
  const spans = list.map((p) => ({ ...p, from: round(from), to: round(from += p.dur) })), total = round(from);
  return {
    total, u: () => 1, phases: spans.map(({ id, side, from: a, to }) => ({ id, ...(side ? { side } : {}), from: a, to })),
    value(t) { const x = ((t % total) + total) % total, p = spans.find((s) => x < s.to) ?? spans.at(-1); return lerp(p.k[0], p.k[1], s5((x - p.from) / (p.to - p.from))); },
  };
}

/** Двигается только голова: angles(t) → { neck, spine }; руки держатся за своё место. */
export function head(b, log, { arms = [], rhythm, angles, levels, gear = [] }) {
  const pose = (_, t) => {
    const { neck, spine = {} } = angles(t);
    b.neck = neck; b.spine = { flexion: [0, 0, 0, 0, 0], ...spine };
    for (const a of arms) a.put(1);
    return {};
  };
  pose(1, 0);
  for (const a of arms) a.start(1);
  for (const a of arms) Object.assign(a.state, { worst: 0, miss: 0 });
  const res = cycle(b, log, { rhythm, pose, levels, gear: () => gear });
  for (const a of arms) log(`кисть ${a.s}: доворот ${a.state.worst.toFixed(0)}°, ошибка ${(a.state.miss ?? 0).toFixed(1)}, ${b.text(a.s)}, запястье ${wristOf(b, a.s).map((v) => v.toFixed(0)).join('/')}`);
  return res;
}
export const scaled = (a, k) => a.map((v) => v * k);

/** Голова наклонена в сторону a, °: 0 — вперёд, 90 — к правому плечу, 180 — назад, −90 — к левому. fwd, back, side — насколько, ° на сустав. */
export const lean = (a, { fwd = 15, back = 9, side = 12 } = {}) => {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a)), f = (fwd - back) / 2 + (fwd + back) / 2 * c;
  return { neck: { flexion: [f * 1.1, f, f * 0.9], side_bend: scaled([-1, -0.92, -0.75], side * s) }, spine: { flexion: [0, 0, 0, 0, 2 * c] } };
};

/** Полный круг с поворотом: подбородок у груди (0) — у правого плеча (90) — лицо вверх (180) — у левого плеча (270). Корпус стоит. */
export const orbit = (a, { fwd = 16, back = 12, turn = 20, side = 6 } = {}) => {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a)), f = (fwd - back) / 2 + (fwd + back) / 2 * c, w = s * (1.3 - 0.3 * s * s);
  return { neck: { flexion: [f * 1.05, f, f * 0.95], rotation: scaled([-0.95, -1.05, -1], turn * w), side_bend: scaled([-1, -1, -1], side * s) } };
};

/** Путь 0 → 1 с ровной скоростью посередине: разгон и торможение занимают долю e. */
export const glide = (x, e = 0.2) => {
  const v = 1 / (1 - e), up = (k) => e * (k ** 3 - k ** 4 / 2);
  return x < e ? v * up(x / e) : x > 1 - e ? 1 - v * up((1 - x) / e) : v * (x - e / 2);
};

/**
 * Подушечки двух пальцев на коже головы: at — место { p, n }, dir — куда смотрят пальцы. Остальные пальцы согнуты.
 * Возвращает { p, q, fingers } в осях головы — как layPalm, поэтому подходит для onHead({ held }).
 */
export function tipsOn(fig, S, { at, dir, press = 0.8, bend = [16, 14], fold = [66, 88] }, log) {
  const base = fingersOf(packFingers({
    index_01: { flexion: bend[0], spread: 0 }, index_02: { flexion: bend[1] }, middle_01: { flexion: bend[0] + 3, spread: 0 }, middle_02: { flexion: bend[1] + 3 },
    ring_01: { flexion: fold[0], spread: 0 }, ring_02: { flexion: fold[1] }, little_01: { flexion: fold[0] + 4, spread: 0 }, little_02: { flexion: fold[1] },
    thumb_01: { flexion: 6, abduction: 6, rotation: 8 }, thumb_02: { flexion: 26 }, thumb_03: { flexion: 34 },
  }));
  const n = at.n.clone(), d = dir.clone().normalize(), palm = n.clone().negate(), z = palm.addScaledVector(d, -palm.dot(d)).normalize(), y = d.clone().negate();
  const q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)), TIPS = ['index3', 'middle3'], MORE = ['index2', 'middle2', 'ring2', 'little2', 'thumb3'];
  const mid = (P) => { const c = V(0, 0, 0); for (let i = 0; i < P.length; i += 3) c.add(V(P[i], P[i + 1], P[i + 2])); return c.multiplyScalar(3 / P.length); };
  const with2 = (a, m) => ({ ...base, index_01: { ...base.index_01, flexion: base.index_01.flexion + a }, middle_01: { ...base.middle_01, flexion: base.middle_01.flexion + m } });
  const skin0 = handSkin(fig, base, TIPS), c0 = mid(skin0.index3).add(mid(skin0.middle3)).multiplyScalar(0.5), p0 = at.p.clone().addScaledVector(n, 0.008).sub(c0.applyQuaternion(q0));
  const put = (x) => { const w = V(x[3], x[4], x[5]), a = w.length(); return { p: p0.clone().add(V(x[0], x[1], x[2]).multiplyScalar(0.001)), q: (a > 1e-9 ? new THREE.Quaternion().setFromAxisAngle(w.divideScalar(a), rad(a)) : new THREE.Quaternion()).multiply(q0), fingers: with2(x[6], x[7]) }; };
  const side = d.clone().cross(n).normalize(), up = n.clone().cross(side);
  const look = (x) => { const s = put(x), P = handSkin(fig, s.fingers, [...TIPS, ...MORE]); return { ...s, gap: Object.fromEntries(Object.entries(P).map(([k, v]) => [k, nearest(v, s.p, s.q, S.sd)])), c: mid(P.index3).add(mid(P.middle3)).multiplyScalar(0.5).applyQuaternion(s.q).add(s.p) }; };
  const r = minimize([0, 0, 0, 0, 0, 0, 0, 0], (x) => {
    const { gap, c, q } = look(x), aim = V(0, -1, 0).applyQuaternion(q), o = c.sub(at.p);
    return [gap.index3 + press, gap.middle3 + press, ...MORE.map((k) => Math.min(0, gap[k] - 1)), o.dot(side) * 150, o.dot(up) * 150, aim.x * 12 - d.x * 12, aim.y * 12 - d.y * 12, aim.z * 12 - d.z * 12, x[6] * 0.08, x[7] * 0.08, (x[6] - x[7]) * 0.08];
  }, [...Array(3).fill([-60, 60]), ...Array(3).fill([-40, 40]), [-14, 40], [-14, 40]], { h: 0.05, iters: 80 }), out = look(r.x);
  log?.(`пальцы на голове: ошибка ${Math.sqrt(r.cost).toFixed(1)}, мм до кожи: ${Object.entries(out.gap).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}, довёрнуто ${r.x.slice(3).map((v) => v.toFixed(0)).join(' ')}`);
  return { p: out.p, q: out.q, fingers: out.fingers };
}
