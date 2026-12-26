// Позы бега, прыжков и метаний одним кадром: ноги — углами к отвесу или стопой на опоре, корпус и руки — углами.
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { Body, SIDES, Y, cm, flip, flipQ, spin } from './body.mjs';
import { FIST, SOFT } from './gait.mjs';
import { footAt } from './bands-steps.mjs';
import { shot } from './still-press.mjs';

export { FIST, SOFT };
/** Дорожка под бегуном. */
export const ROAD = { kind: 'road', length: 1.9, width: 0.86, top: 0.014, loop: 1.8, marks: 6 };
export const BELT = { belt: [1, 0] };
export const FAST = { quadriceps: 1, calves: 1, soleus: 1, hamstring: 0.8, gluteal: 0.8, tibialis_anterior: 0.4, iliacus: 0.5, psoas_major: 0.5 };

/** Локоть согнут, как у бегуна; f — плечо вперёд (минус — назад), °. */
export const swing = (f, elbow = 92, more = {}) => ({ flexion: f, abduction: 12, rotation: -18, elbow, supination: -86, hand: 0, deviation: 0, protraction: f / 8, elevation: -2, ...more });
/** Нога в воздухе: t — бедро вперёд от отвеса, knee — сгиб колена, foot — носок на себя с плюсом. */
const free = (b, s, { t, knee, foot = -10, out = 0, turn = 0, toes = 0 }) => { b.leg[s] = { thigh: { flexion: t + b.pitch + (b.pelvis.flexion ?? 0), abduction: out, rotation: turn }, shin: { flexion: knee }, foot: { dorsiflexion: foot }, toes: { extension: toes } }; };
const sole = (b, s) => b.patch('sole' + s, new RegExp(`^(foot|toes)(_ease\\d)?_${s}`));
/** Самая низкая точка стопы. */
export const under = (b, s) => b.gap(sole(b, s), Y, 0);

/** Сколько от кисти и предплечья до туловища и бёдер (минус — внутри), м. */
function handGap(b, s) {
  const w = b.world(), own = (n, re) => b.patch(n + s, re), H = b.surface(own('fore', new RegExp(`^(hand|index|middle|ring|little|thumb|radius)(_.*)?_${s}$`)), w), { P, N } = b.fig.surface(w, b.patch('flank', /^(pelvis|spine|thigh)/));
  let m = Infinity;
  for (let i = 0; i < H.length; i += 6) {
    let d = Infinity, k = 0;
    for (let v = 0; v < P.length; v += 3) { const q = (P[v] - H[i]) ** 2 + (P[v + 1] - H[i + 1]) ** 2 + (P[v + 2] - H[i + 2]) ** 2; if (q < d) { d = q; k = v; } }
    const side = (H[i] - P[k]) * N[k] + (H[i + 1] - P[k + 1]) * N[k + 1] + (H[i + 2] - P[k + 2]) * N[k + 2];
    m = Math.min(m, side < 0 ? -Math.sqrt(d) : Math.sqrt(d));
  }
  return m;
}

/**
 * Поза целиком. pitch, yaw, roll, pelvis, spine, neck — корпус; legs: { r, l } — либо { t, knee, foot } (в воздухе), либо { x, z, y, yaw, heel } (стоит; heel < 0 — на пятке);
 * arms: { r, l } — углы; hips — где таз [x, y, z]; knee — тогда высота таза подбирается, чтобы у ноги on колено было согнуто на столько;
 * low — высота самой низкой точки стоп над полом (полёт).
 */
export function posture(fig, spec, log, b = new Body(fig)) {
  const { pitch = 0, yaw = 0, roll = 0, pelvis = {}, spine = {}, neck = {}, legs, arms = {}, hips = [0, 0.88, 0], hand = FIST } = spec;
  Object.assign(b, { pitch, yaw, roll, pelvis, spine, neck });
  if (hand) for (const s of SIDES) b.fingers[s] = hand[s] ?? hand;
  for (const s of SIDES) if (arms[s]) b.setArm(s, arms[s]);
  const place = () => SIDES.map((s) => {
    const l = legs[s];
    if (l.t !== undefined) { free(b, s, l); return `${s} в воздухе`; }
    const f = footAt(b, { x: l.x, z: l.z, yaw: l.yaw ?? 6, pitch: l.heel ?? 0, up: l.y ?? 0 }), left = s === 'l', side = (v) => (left ? flip(v) : v), a = rad(l.knee ?? l.yaw ?? 6);
    // на носке пальцы лежат на опоре
    const flat = l.heel > 0 && !l.point ? spin(Y, b.fig._tread.yaw - (l.yaw ?? 6)) : null;
    const r = b.legTo(s, { p: side(f.p), q: left ? flipQ(f.q) : f.q, pole: side(V(-Math.sin(a), 0, Math.cos(a))), toes: flat && (left ? flipQ(flat) : flat) });
    if (flat) { // пятка поднята вокруг основания пальцев: опустить стопу так, чтобы пальцы легли на пол
      let up = 0;
      for (let i = 0; i < 4; i++) { up += (l.y ?? 0) - 0.002 - under(b, s); const p = f.p.clone(); p.y += up; Object.assign(r, b.legTo(s, { p: side(p), q: left ? flipQ(f.q) : f.q, pole: side(V(-Math.sin(a), 0, Math.cos(a))), toes: left ? flipQ(flat) : flat })); }
    }
    return `${s} колено ${r.knee.toFixed(0)}${r.miss > 0.5 ? ` НОГА НЕ ДОСТАЁТ ${r.miss.toFixed(0)} мм` : ''}`;
  });
  b.hipsAt(V(...hips));
  let text = place();
  if (spec.bend) { // высота таза по сгибу колена опорной ноги
    const [s, k] = spec.bend;
    let lo = 0.4, hi = 1.05;
    for (let i = 0; i < 22; i++) { const y = (lo + hi) / 2; b.hipsAt(V(hips[0], y, hips[2])); place(); if (b.leg[s].shin.flexion > k) lo = y; else hi = y; }
    text = place();
  }
  if (spec.low !== undefined) b.shift.y += spec.low - Math.min(...SIDES.map((s) => under(b, s)));
  // кулак и предплечье бегуна не касаются бока и бедра: если касаются, рука отводится чуть дальше
  const clear = [];
  for (const s of SIDES) if (arms[s] && spec.clear !== false) {
    let out = arms[s].abduction ?? 0, g = handGap(b, s);
    while (g < (spec.clear ?? 0.008) && out < 34) { out += 2; b.setArm(s, { ...arms[s], abduction: out }); g = handGap(b, s); }
    clear.push(`${s} ${cm(g)} см при ${out}°`);
  }
  if (clear.length) log(`кисть до бока: ${clear.join(', ')}`);
  const h = b.hips(), c = b.com();
  log(`таз ${h.toArray().map(cm).join(' ')}, центр тяжести ${c.toArray().map(cm).join(' ')}; ${text.join(', ')}; низ стоп ${SIDES.map((s) => cm(under(b, s))).join(' / ')}`);
  return b;
}

/** Поза на дорожке. */
export const onRoad = (fig, spec, log, levels = FAST, more = {}) => shot(posture(fig, spec, log), log, { levels, tracks: BELT, gear: () => [{ ...ROAD, ...more }] });

/** Поворот груди от положения стоя. */
export function chest(b) {
  const i = b.id('spine_05'), q = (w) => new THREE.Quaternion().setFromRotationMatrix(w[i]);
  return q(b.world()).multiply(q(b.fig.pose({}).world).invert());
}
/** Пояс по коже: y — высота в положении стоя. Кольца точек [x, y, z] снизу вверх. */
export function waist(b, y = 1.0, wide = 0.055, gap = 0.004) {
  const at = b.id('spine_01'), rest = b.fig.pose({}).world, move = b.world()[at].clone().multiply(rest[at].clone().invert()), back = move.clone().invert();
  const P = b.surface(b.patch('waist', /^(pelvis|spine|thigh)/)), N = 48, v = V(0, 0, 0), rows = [], pts = [];
  for (let i = 0; i < P.length; i += 3) pts.push(v.set(P[i], P[i + 1], P[i + 2]).clone().applyMatrix4(back));
  const cz = pts.filter((p) => Math.abs(p.y - y) < 0.03), z0 = (Math.min(...cz.map((p) => p.z)) + Math.max(...cz.map((p) => p.z))) / 2;
  for (const k of [-0.5, 0, 0.5]) {
    const near = pts.filter((p) => Math.abs(p.y - y - k * wide) < 0.016);
    let r = Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * Math.PI, d = [Math.sin(a), Math.cos(a)]; return Math.max(...near.map((p) => p.x * d[0] + (p.z - z0) * d[1])); }); // опорная функция: пояс не заходит во впадины
    rows.push(r);
  }
  const hull = (h, i) => { const a = (i / N) * 2 * Math.PI, e = (h[(i + 1) % N] - h[(i + N - 1) % N]) / (4 * Math.PI / N); return [h[i] * Math.sin(a) + e * Math.cos(a), h[i] * Math.cos(a) - e * Math.sin(a)]; };
  const wideAll = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i])) + gap);
  return [-0.5, 0.5].map((k) => wideAll.map((_, i) => { const [x, z] = hull(wideAll, i); return V(x, y + k * wide, z + z0).applyMatrix4(move).toArray().map((q) => round(q)); }));
}
/** Самая близкая к точке c кожа участка: расстояние. */
export function nearest(b, part, c) { const P = b.surface(part); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m; }
