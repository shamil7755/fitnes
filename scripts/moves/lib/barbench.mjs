// Жим штанги лёжа, варианты: дуга пауэрлифтера, ноги на второй скамье, доски на груди, упоры, гриф у шеи, штанга в одной руке.
// Плечевые суставы — в z = 0, голова — к −z. Обычные жимы — в presses.mjs и lying.mjs.
import * as THREE from 'three';
import { V, lerp, rad, round, s5, tempo } from './kit.mjs';
import { Body, SIDES, X, Y, along, at, cm, toLine } from './body.mjs';
import { onBench } from './base.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { armsUp, blades, plumb } from './presses.mjs';
import { root } from './solve.mjs';
import { air } from './supine.mjs';
import { FLAT, LYING } from '../bench-press.mjs';

export const R = 0.014; // радиус грифа
const RACK = { width: 1.12, z: -0.3, below: 0.09 };
/** Дуга пауэрлифтера: таз и верх спины на скамье, между ними просвет; стопы подведены под себя и стоят широко, но целиком на полу. */
export const POWER = { arch: [-10, -13, -13, -9, -4], feet: { x: 0.38, z: 0.67, yaw: 38 } };

/** Человек с поднятыми руками: r — радиус рукояти, если это не гриф 28 мм. */
export const person = (fig, slant, { r, lim } = {}, log) => blades(armsUp(new Body(fig, { ...(r ? gripFor(fig, r, slant, log) : {}), slant, ...(lim ? { lim } : {}) })), [-10]);
/** Лечь на прямую скамью, стопы на полу. */
export const flat = (b, log, { arch = LYING.arch, feet = LYING.feet, bench = FLAT } = {}) => onBench(b, { bench, sink: LYING.sink, spine: arch, feet }, log);

/**
 * Лечь на прямую скамью, прямые ноги лежат на второй скамье, которая стоит поперёк: x — голеностоп от середины, far — её середина (z).
 * Ноги расслаблены: на подушке лежат пятки и низ голеней. Возвращает вторую скамью для приложения.
 */
export function legsUp(b, log, { x = 0.1, far = 1.27, shin = -1, sink = 0.004 } = {}) {
  b.spine = { ...b.spine, flexion: LYING.arch };
  const part = b.patch('calves', /^(shin|foot)/, (p) => p[1] < 0.42), w = FLAT.width / 2, legs = (thigh) => SIDES.forEach((s) => air(b, s, { thigh, shin, x, point: 24, out: 0.05, yaw: 9 }));
  // самое низкое место голеней и пяток над подушкой
  const over = () => { const P = b.surface(part); let m = Infinity; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2] - far) < w - 0.012) m = Math.min(m, P[i + 1]); return m - FLAT.top; };
  let thigh = -3;
  for (let i = 0; i < 4; i++) { b.lie({ top: FLAT.top, width: FLAT.width, sink: LYING.sink }); thigh = root((a) => { legs(a); return (over() + sink) * 100; }, thigh, thigh - 1, 1e-3, 12); legs(thigh); }
  log?.(`ноги на второй скамье: бедро ${thigh.toFixed(1)}°, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, плечи ${cm(b.joint('upper_arm_r').y)} см`);
  return { kind: 'bench', ...FLAT, from: -0.6, alone: true, at: [0, far, 90] };
}

// ---------- жим ----------
/**
 * Жим: low — внизу { x, z, y | until }, high — наверху { x, z }, высоту дают почти прямые локти (как press в presses.mjs, там же смысл axis, elbow, bow, back).
 * Чего там нет: body(u, t) ставит тело в каждом кадре (дыхание), one — работает только правая рука, левую поза не трогает.
 */
export function lift(b, log, { from, low, high, axis = () => X.clone().negate(), elbow = plumb, lockout = 8, bow = 1.7, back = 1, retract = [-14, -10], raise = -6, wrist = -16, stiff = 1, rhythm, levels, gear, grips = '', track, body, one = false }) {
  const sides = one ? ['r'] : SIDES, set = (u, t = 0) => { for (const s of sides) Object.assign(b.arm[s], { protraction: lerp(retract[0], retract[1], u), elevation: raise }); body?.(u, t); }, both = () => { if (!one) b.mirror('r', ['arm']); };
  const solve = (p, u, { extra = [], more = () => [], iters = 40 } = {}) => b.reach('r', (h, e) => [at(h.hold, p(e)), along(h.dir, axis(u)), elbow(h, u), more(h, e)], { extra, wrist, stiff, iters });
  set(0);
  b.aim('r', from);
  let y = low.y ?? from.y, x = low.x ?? 0.36, r;
  const settle = () => {
    r = low.x == null ? solve(([h]) => V(-h, y, low.z), 0, { extra: [[x, 0.2, 0.5]], more: (h) => (h.elbow.x - h.wrist.x) * 300, iters: 150 }) : solve(() => V(-x, y, low.z), 0, { iters: 150 });
    if (low.x == null) x = r.extra[0];
    both();
  };
  settle();
  if (low.until) for (let i = 0; i < 8; i++) { y -= low.until(b, V(-x, y, low.z)); settle(); }
  const say = (name) => {
    const h = b.hand('r'), d = h.elbow.clone().sub(h.shoulder), trunk = b.hips().sub(b.joint('upper_arm_r').setX(0)).normalize();
    log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо к корпусу ${(Math.acos(d.clone().normalize().dot(trunk)) * 180 / Math.PI).toFixed(0)}°, ниже горизонтали ${(Math.asin(-d.y / d.length()) * 180 / Math.PI).toFixed(0)}°, ошибка ${r.error.toFixed(2)}, ${b.text()}`);
  };
  say('низ');
  const X0 = x, y0 = y, spot = (u, top) => V(-lerp(X0, high.x ?? X0, Math.max(0, u) ** bow), lerp(y0, top, u), lerp(low.z, high.z, typeof back === 'function' ? back(u) : Math.max(0, u) ** back));
  const guess = b.joint('upper_arm_r').y + 0.56;
  for (let k = 1; k <= 10; k++) { set(k / 10); solve(() => spot(k / 10, guess), k / 10); }
  r = solve(([h]) => spot(1, h), 1, { extra: [[guess, y0 + 0.05, guess + 0.2]], more: (h) => (h.a.elbow - lockout) * 0.5, iters: 150 });
  const top = r.extra[0];
  both();
  say('верх');
  for (let k = 1; k <= 10; k++) { const u = lerp(1, rhythm.u(0), k / 10); set(u); solve(() => spot(u, top), u); }
  let worst = 0;
  const res = cycle(b, log, {
    rhythm, levels, grips,
    pose: (u, t) => { set(u, t); const p = spot(u, top); worst = Math.max(worst, solve(() => p, u).error); both(); return { at: { r: p }, tracks: track?.(b.hand('r'), u, p) ?? {} }; },
    gear: (frames, tracks) => gear({ top, half: X0, low: y0, frames, tracks }),
  });
  log(`ход ${cm(top - y0)} см, самая большая ошибка подбора ${worst.toFixed(1)}`);
  return res;
}
/** Гриф для приложения: [высота, z]. */
export const barTrack = (h, u, p) => ({ bar: [round(p.y), round(p.z)] });
/** Скамья, стойки с крюками и штанга. */
export const bench = (top, plates) => [{ kind: 'bench', ...FLAT }, { kind: 'rack', width: RACK.width, z: RACK.z, hook: round(top - RACK.below) }, { kind: 'barbell', plates }];
/** Скамья, рама со страховочными упорами и штанга; pin — центр грифа, когда он лежит на упорах. */
export const pins = (top, pin, plates) => [{ kind: 'bench', ...FLAT }, { kind: 'pinrack', width: RACK.width, z: RACK.z, hook: round(top - RACK.below), pin: round(pin - R), reach: 0.66 }, { kind: 'barbell', plates }];

/** Ритм, в котором штангу держат на доле пути u0: удержание (гриф чуть дрожит), дожать вверх, пауза, снова вниз. */
export function holding(u0, { hold = 3.4, up = 1.4, top = 0.5, down = 1.9 } = {}) {
  const r = tempo([{ id: 'hold', dur: hold }, { id: 'up', dur: up }, { id: 'top', dur: top }, { id: 'down', dur: down }]);
  const shake = (t) => 0.005 * Math.sin((t / hold) * Math.PI) * Math.sin((t / hold) * Math.PI * 9);
  return { ...r, u: (t) => { const x = ((t % r.total) + r.total) % r.total; return x < hold ? u0 + shake(x) : x < hold + up ? lerp(u0, 1, s5((x - hold) / up)) : x < hold + up + top ? 1 : lerp(1, u0, s5((x - hold - up - top) / down)); } };
}

// ---------- гриф у тела ----------
/** Сколько ещё опускать гриф, чтобы между ним и кожей осталось gap, м: шея, подбородок, ключицы и грудь — всё, что под ним. */
export const above = (gap) => (b, p) => {
  const P = b.surface(b.patch('neck and chest', /^(head|neck|spine|scapula|clavicle)/)), d = (y) => toLine(P, V(-0.12, y, p.z), V(0.12, y, p.z)).gap - R - gap;
  let lo = p.y - 0.2, hi = p.y + 0.2; // ниже — ближе к телу
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (d(m) > 0) hi = m; else lo = m; }
  return p.y - (lo + hi) / 2;
};

/** Волна EZ-грифа (src/body/gear/free.ts): [от середины, отклонение], м; кисти стоят на отклонении EZ.y. */
const WAVE = [[0, 0], [0.05, 0], [0.166, -0.052], [0.276, 0], [0.4, 0]];
/** Изогнутый гриф касается груди: сколько ещё можно опустить. p — середина рукояти, out — куда смотрит волна, hold — отклонение там, где кисть. */
export const ezToChest = (out, hold, gap = 0.003) => (b, p) => {
  const P = b.surface(b.patch('front', /^(spine|scapula|clavicle|upper_arm)/, (q, n) => n[2] > 0 && q[1] > 0.95 && q[1] < 1.36 && Math.abs(q[0]) < 0.24));
  let m = -Infinity;
  for (let i = 0; i < P.length; i += 3) {
    const x = Math.abs(P[i]), k = Math.max(1, WAVE.findIndex(([e]) => e >= x)), [x0, y0] = WAVE[k - 1], [x1, y1] = WAVE[k], off = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) - hold, d = P[i + 2] - p.z - out.z * off;
    if (Math.abs(d) < R) m = Math.max(m, P[i + 1] + Math.sqrt(R * R - d * d) - p.y - out.y * off);
  }
  return -m - gap;
};

// ---------- доски на груди ----------
export const PLANK = [0.14, 0.038]; // брус 2×6: ширина и толщина, м
/** Сечение корпуса плоскостью z: выпуклая оболочка точек [x, y]. */
function slice(b, part, z) {
  const { fig } = b, P = b.surface(part), pts = [];
  if (!part.faces) {
    const at = new Int32Array(fig.count).fill(-1);
    part.ids.forEach((v, i) => { at[v] = i; });
    part.faces = [];
    for (let i = 0; i < fig.index.length; i += 3) { const f = [0, 1, 2].map((e) => at[fig.index[i + e]]); if (f.every((v) => v >= 0)) part.faces.push(...f); }
  }
  for (let i = 0; i < part.faces.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = part.faces[i + e] * 3, c = part.faces[i + ((e + 1) % 3)] * 3, za = P[a + 2] - z, zc = P[c + 2] - z;
    if (za < 0 === zc < 0) continue;
    const t = za / (za - zc);
    pts.push([P[a] + (P[c] - P[a]) * t, P[a + 1] + (P[c + 1] - P[a + 1]) * t]);
  }
  return pts;
}
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
/** Расстояние от точки c до оболочки под углом a. */
function ray(h, [cx, cy], a) {
  const dx = Math.sin(a), dy = Math.cos(a);
  for (let i = 0; i < h.length; i++) {
    const p = h[i], q = h[(i + 1) % h.length], ex = q[0] - p[0], ey = q[1] - p[1], d = dx * ey - dy * ex;
    if (Math.abs(d) < 1e-12) continue;
    const t = ((p[0] - cx) * ey - (p[1] - cy) * ex) / d, u = ((p[0] - cx) * dy - (p[1] - cy) * dx) / d;
    if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9) return t;
  }
  return 0;
}
/**
 * Доски лежат на груди вдоль тела, их держит широкая резинка вокруг корпуса. planks — [от, до] по z, снизу вверх; band — [середина резинки z, ширина].
 * Руки должны стоять внизу: от них зависит форма груди. Возвращает { gear, top(z) } — доски для приложения и верх стопки под грифом.
 */
export function onChest(b, { planks, band: [bz, wide], most = 3.5, sink = 0.007, thick = 0.004 }, log) {
  const [w, h] = PLANK, [z0, z1] = planks[0], part = b.patch('trunk', /^(spine|scapula|clavicle|pelvis|thigh)/), P = b.surface(part);
  // доска касается груди в двух местах: наклон такой, чтобы вдавлена она была одинаково в верхней и нижней половине; но край у живота тянет вниз резинка, поэтому не больше most °
  const mid = (z0 + z1) / 2, high = (tilt, from, to) => { let m = -Infinity; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < w / 2 && P[i + 2] > from && P[i + 2] < to) m = Math.max(m, P[i + 1] - (P[i + 2] - mid) * Math.tan(tilt)); return m; };
  const tilt = Math.min(rad(most), root((a) => (high(a, z0, mid - 0.03) - high(a, mid + 0.03, z1)) * 100, 0, 0.02, 1e-3, 20)), y = high(tilt, z0, z1) - sink;
  const base = (z) => y + (z - mid) * Math.tan(tilt), top = (z) => base(z) + (h * planks.length) / Math.cos(tilt);
  // резинка: оболочка корпуса и нижней доски в пяти сечениях, поперечины — прямые
  const lane = [-1, -0.5, 0, 0.5, 1].map((k) => { const z = bz + (k * wide) / 2, up = base(z) + h / Math.cos(tilt); return { z, h: hull([...slice(b, part, z), [-w / 2, up], [w / 2, up]]) }; });
  const ys = lane[2].h.map((p) => p[1]), c = [0, (Math.min(...ys) + Math.max(...ys)) / 2], n = 96, spot = (l, a, d = ray(l.h, c, a) + 0.0008) => V(c[0] + Math.sin(a) * d, c[1] + Math.cos(a) * d, l.z);
  const mm = (v, k = 1000) => v.toArray().map((e) => round(e * k, 10)), ribs = Array.from({ length: n + 1 }, (_, i) => {
    // лента натянута между своими краями: над талией она висит, а выпуклое место приподнимает её целиком
    const a = (i / n) * Math.PI * 2, d = lane.map((l) => ray(l.h, c, a) + 0.0008), up = Math.max(...d.map((v, k) => v - lerp(d[0], d[4], k / 4))), P1 = spot(lane[0], a, d[0] + up), Q = spot(lane[4], a, d[4] + up);
    const t = spot(lane[2], a + 0.03).sub(spot(lane[2], a - 0.03)), e = Q.clone().sub(P1).multiplyScalar(0.5);
    return [...mm(P1.add(Q).multiplyScalar(0.5)), ...mm(e), ...mm(e.clone().cross(t).normalize())];
  });
  log?.(`доски: наклон ${(tilt * 180 / Math.PI).toFixed(1)}°, низ ${cm(y)} см, верх под грифом ${cm(top(0.2))} см; резинка z ${bz}, вокруг ${(ribs.reduce((s, r, i) => s + (i ? Math.hypot(...[0, 1, 2].map((k) => r[k] - ribs[i - 1][k])) : 0), 0) / 10).toFixed(0)} см`);
  return { top, tilt, gear: { kind: 'pressboards', at: [round(y), round(mid), round(tilt)], size: PLANK, planks: planks.map(([a, d]) => [round(a - mid), round(d - mid)]), ribs, thick } };
}

// ---------- штанга в одной руке ----------
/** Штанга в правой руке: середина — в ладони, ось — вдоль dir. Для tracks.rod (ось снаряда — x). */
export function rodTrack(h, dir) {
  const x = dir.clone().normalize(), y = Y.clone().addScaledVector(x, -x.y).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  return { rod: [...h.hold.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))] };
}
export const tiltOf = (h) => Math.asin(h.dir.y) / rad(1);
