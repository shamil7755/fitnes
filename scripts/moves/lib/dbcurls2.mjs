// Сгибания с гантелями и гирей, часть вторая: ритм из нескольких ступеней, сгибание с жимом над головой, рывок корпусом, гиря, которая висит под рукой.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { Y, cm, spin } from './body.mjs';
import { elbowOnly, square } from './base.mjs';
import { overhead } from './delts-press.mjs';
import { axes } from './grips-fingers.mjs';
import { GRIP_LEN, SIZE, ease, hang } from './dbcurls1.mjs';
import { intoHead } from './squats2.mjs';

/**
 * Ритм из своих отрезков: [{ id, dur, to }] — u плавно идёт от того, чем кончился прошлый отрезок, к to.
 * at — с какой секунды начинается цикл: этот кадр виден на картинке; отрезок, в котором он начинается, разрезан надвое.
 */
export function stages(list, at = 0) {
  const total = round(list.reduce((s, p) => s + p.dur, 0)), spans = [];
  let from = 0, was = list.at(-1).to;
  for (const p of list) { spans.push({ id: p.id, from, to: from + p.dur, a: was, b: p.to }); from += p.dur; was = p.to; }
  const clock = (t) => (((t + at) % total) + total) % total, cut = spans.flatMap((p) => (at > p.from && at < p.to ? [{ ...p, from: at }, { ...p, to: at, late: true }] : [{ ...p, late: p.to <= at }]));
  const put = (late, by) => cut.filter((p) => Boolean(p.late) === late).map((p) => ({ id: p.id, from: round(p.from - at + by), to: round(p.to - at + by) }));
  return { total, clock, phases: [...put(false, 0), ...put(true, total)], u(t) { const x = clock(t), p = spans.find((k) => x < k.to) ?? spans.at(-1); return lerp(p.a, p.b, s5((x - p.from) / (p.to - p.from))); } };
}

/** Разворот кисти вместе с подъёмом: основная часть — в первой половине, без рывка в начале. */
export const turnIn = (k) => Math.sin(k * Math.PI / 2);

/** Самый быстрый поворот за кадр, °: плечо, предплечье и кисть правой руки в мире. */
export function turning(b, frames) {
  const q = (f, n) => new THREE.Quaternion().setFromRotationMatrix(f.world[b.id(n)]), out = [];
  for (const [n, name] of [['upper_arm_r', 'плечо'], ['forearm_r', 'предплечье'], ['hand_r', 'кисть']]) {
    let m = 0, when = 0;
    frames.forEach((f, i) => { const a = deg(q(f, n).angleTo(q(frames[(i + 1) % frames.length], n))); if (a > m) { m = a; when = f.t; } });
    out.push(`${name} ${m.toFixed(0)}° (${when.toFixed(1)} с)`);
  }
  return `поворот за кадр: ${out.join(', ')}`;
}

/** Сколько от голов правой гантели до туловища, головы и бёдер за весь повтор, см (минус — внутри). */
export function clearance(b, frames, kg) {
  const [r, len] = SIZE[kg], R = r / Math.cos(Math.PI / 6), part = b.patch('middle', /^(spine|clavicle|scapula|pelvis|neck|head|thigh)/), seen = { gap: Infinity };
  frames.forEach((f, i) => {
    if (i % 2) return;
    const { hold, dir } = b.hand('r', f.world), P = b.surface(part, f.world);
    for (const s of [-1, 1]) { const { gap, where } = intoHead(P, hold.clone().addScaledVector(dir, s * GRIP_LEN / 2), hold.clone().addScaledVector(dir, s * (GRIP_LEN / 2 + len)), R); if (gap < seen.gap) Object.assign(seen, { gap, where, t: f.t }); }
  });
  return `гантель до тела не меньше ${cm(seen.gap)} см (${seen.t.toFixed(1)} с, ${seen.where.toArray().map(cm).join(' ')})`;
}

/**
 * Внутренний бицепс: внизу ладони смотрят друг на друга, на подъёме плечо поворачивается наружу, кисть — ладонью вверх,
 * и предплечье встаёт вровень с боком плеча. out — насколько предплечье развёрнуто в сторону наверху, °.
 */
export const outward = ({ out = 66, side = [0.2, 0.28], fore = 0.02, range = [10, 122] } = {}) => (k) => {
  const bend = lerp(range[0], range[1], k), a = rad(lerp(4, out, turnIn(k))), u = hang(lerp(side[0], side[1], k), fore);
  return { u, m: square(u, V(-Math.sin(a), 0, Math.cos(a))), bend, twist: lerp(2, 88, turnIn(k)), wrist: 2 };
};

/** Хват сдвинут вдоль рукояти: by — на сколько середина гантели ближе к мизинцу, чем ладонь, м. */
export function offCentre(fig, hold, by) {
  const { along } = axes(fig, hold.slant);
  return { ...hold, offset: V(...(hold.offset ?? fig.meta.anchors.palm_r.offset)).addScaledVector(along, by).toArray() };
}

/**
 * Сгибание, а потом жим: rhythm.u — 0 внизу, 1 у плеч, 2 над головой. low — рука внизу (как в elbowOnly), way, begin, protraction, elevation — жим, как в overhead (delts-press.mjs).
 * Между низом и плечами суставы идут каждый своим ровным ходом: локоть, плечо и разворот кисти.
 */
export function curlPress(b, log, { low, rhythm, way, begin, protraction, elevation, levels, gear }) {
  const n = Math.round(rhythm.total * 15), arms = [];
  overhead(b, log, { way, begin, protraction, elevation, levels, body: () => {}, rhythm: { ...rhythm, u: (t) => Math.max(0, rhythm.u(t) - 1) }, gear: () => [], track: () => { arms.push(b.arm.r); return {}; } });
  const own = arms.slice(-n), rack = own.find((_, i) => rhythm.u(i / 15) <= 1);
  b.arm.r = { ...rack, protraction: 0, elevation: 0 };
  b.aim('r', low);
  for (let i = 0; i < 3; i++) elbowOnly(b, 'r', low);
  const down = b.arm.r, mixed = (k) => ({ ...rack, quat: down.quat.clone().slerp(rack.quat, k), ...Object.fromEntries(['elbow', 'hand', 'deviation', 'protraction', 'elevation'].map((j) => [j, lerp(down[j], rack[j], k)])), supination: lerp(down.supination, rack.supination, turnIn(k)) });
  const { frames, tracks } = b.repeat(rhythm, (t, i) => { const w = rhythm.u(t); b.arm.r = w < 1 ? mixed(w) : own[i]; b.mirror('r', ['arm']); }, { log, grips: 'r' });
  log(turning(b, frames));
  return { frames, tempo: rhythm, extra: { ...tracks, levels, gear: gear(frames) } };
}

/** Корпус в сгибании с рывком: x — секунды от начала подъёма. Наклон вперёд → таз толкает вверх, корпус чуть откинут → прямо → в конце опускания снова вперёд. */
export function swinging({ dip, back, total, push = 0.7, settle = 1.5, from = total - 1.2 }) {
  const part = (x, a, z) => s5(Math.min(1, Math.max(0, (x - a) / (z - a))));
  return (x) => (x < push ? lerp(dip, back, part(x, 0, push)) : x < settle ? lerp(back, 0, part(x, push, settle)) : lerp(0, dip, part(x, from, total)));
}
/** Плечо едет вместе с корпусом: направление вдоль опущенной руки, наклонённое вместе с ним на долю share. */
export const withTrunk = (u, lean, share = 1) => u.clone().applyQuaternion(spin(V(1, 0, 0), lean * share));

/** Гиря: p — середина дужки, x — вдоль дужки, up — от шара к дужке. */
export function bellAt(p, x, up) {
  const y = up.clone().addScaledVector(x, -up.dot(x)).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
}

/**
 * Гиря висит под рукой отвесно, а наверху шар ложится на предплечье и отходит вперёд. part — участок тела, которого он может коснуться, bell — её размеры.
 * Сколько нужно отойти, находится в первом кадре (цикл начинается наверху), дальше наклон идёт плавно вместе с подъёмом. Возвращает track для curling и запись о просвете.
 */
export function hanging(b, part, bell, log) {
  let most = null, least = Infinity, when = 0;
  const track = ({ hold, dir, world }, k) => {
    const x = dir.clone().setY(0).normalize(), P = b.surface(part, world), c = V(0, 0, 0), v = V(0, 0, 0);
    const down = (a) => Y.clone().negate().applyQuaternion(new THREE.Quaternion().setFromAxisAngle(x, rad(a)));
    const gap = (a) => { c.copy(hold).addScaledVector(down(a), bell.drop); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, v.set(P[i], P[i + 1], P[i + 2]).distanceToSquared(c)); return Math.sqrt(m) - bell.ball; };
    if (most === null) {
      const s = gap(3) >= gap(-3) ? 1 : -1; // в ту сторону, где шар дальше от тела
      let lo = 0, hi = gap(0) < 0.001 ? 70 : 0;
      for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (gap(s * m) < 0.001) lo = m; else hi = m; }
      most = s * hi;
    }
    const a = most * ease(k, 0.4, 1), g = gap(a);
    if (g < least) { least = g; when = k; }
    return { bell: bellAt(hold, x, down(a).negate()) };
  };
  return { track, tell: () => log(`гиря наверху отходит от отвеса на ${Math.abs(most).toFixed(0)}°, шар до тела не меньше ${cm(least)} см (подъём ${when.toFixed(2)})`) };
}
