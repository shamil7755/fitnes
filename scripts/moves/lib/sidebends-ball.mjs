// Боком на фитболе: левый бок лежит на мяче, прямые ноги стоят на полу ножницами. Голова — к +z, лицом к −x, правая сторона — сверху.
import { V, rad } from './kit.mjs';
import { SIDES, X, Y, Z, cm, spin, xyz } from './body.mjs';
import { minimize } from './solve.mjs';
import { BALL, ballAt, ballGear, ballTrack, toBall } from './absgear-ball.mjs';
import { glide } from './pilates2-mat.mjs';
import { spotOf } from './sidebends.mjs';
import { facing } from './sidebends-floor.mjs';
import { turnOf } from './crunches.mjs';
import { onHead } from './neck-plate.mjs';
import { layPalm } from './neck-hands.mjs';

const FRONT = V(-1, 0, 0), THIGH = 0.4223, SHIN = 0.3995;
/** Длина от тазобедренного сустава до голеностопа при таком сгибе колена, м. */
const span = (bend) => Math.sqrt(THIGH ** 2 + SHIN ** 2 + 2 * THIGH * SHIN * Math.cos(rad(bend)));

/**
 * tilt — насколько таз наклонён к полу (голова выше стоп), lift — на сколько он поднимается вместе с корпусом, °; bend(k, u) гнёт спину на k ° к мячу (u: 0 — внизу, 1 — наверху), high — сгиб наверху.
 * Нижний сгиб подбирается сам: бок лежит на мяче тазом, талией и плечом; press — насколько они вдавлены [таз, талия, плечо], м.
 * feet — { r, l }: x стопы в мире и edge — на сколько ° она завалена на ребро в сторону мяча; knee — сгиб колен внизу { r, l }.
 * Мяч катится по полу и под тазом без скольжения: таз поворачивается, длина ног при этом не меняется.
 * Возвращает { put(u) → { legs, c, turn }, gear, track, low }.
 */
export function sideOnBall(b, { tilt = 35, lift = 3.5, bend, high = -12, feet, knee = { r: 6, l: 12 }, press = [0.02, 0.004, 0.012] }, log) {
  const C = ballAt(0), hip = b.patch('бок таза', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.08 && p[1] > 0.5 && p[1] < 1), waist = b.patch('бок талии', /^(pelvis|spine_0\d)$/, (p) => p[0] > 0.06 && p[1] > 1 && p[1] < 1.12), side = b.patch('бок груди', /^(spine_0\d|scapula_l|clavicle_l|upper_arm(_ease\d)?_l)$/, (p) => p[0] > 0.06 && p[1] > 1.12);
  const soles = Object.fromEntries(SIDES.map((s) => [s, b.patch('подошва ' + s, new RegExp(`^(foot|toes)_${s}$`))]));
  let low = 24;
  const shape = (u) => { b.yaw = -90; b.pitch = 0; b.roll = 90 - (tilt + lift * u); bend(low + (high - low) * u, u); };
  // стопы: повёрнуты вперёд и завалены на ребро; высота — по самой низкой точке кожи
  const spot = Object.fromEntries(SIDES.map((s) => { const o = spotOf(b, s, { x: 0, z: 0, yaw: s === 'r' ? 90 : -90 }), e = spin(X, feet[s].edge); return [s, { p: V(feet[s].x, 0.09, -0.9), q: e.clone().multiply(o.q), toes: e.clone().multiply(o.toes) }]; }));
  const legs = () => Object.fromEntries(SIDES.map((s) => [s, b.legTo(s, { ...spot[s], pole: FRONT })]));
  const reach = (s) => { const H = b.joint('thigh_' + s), p = spot[s].p, L = span(knee[s]); p.z = H.z - Math.sqrt(Math.max(0, L * L - (H.x - p.x) ** 2 - (H.y - p.y) ** 2)); };
  shape(0);
  b.hipsAt(V(0, 0.7, -0.28));
  for (let i = 0; i < 4; i++) {
    for (const s of SIDES) { reach(s); legs(); spot[s].p.y -= b.gap(soles[s], Y, 0) + 0.002; reach(s); }
    legs();
    const x0 = b.hips(), r = minimize([x0.y * 100, x0.z * 100, low], ([y, z, k]) => { low = k; shape(0); b.hipsAt(V(0, y / 100, z / 100)); const w = b.world(); return [hip, waist, side].map((p, j) => (toBall(b, p, C, w) + press[j]) * 1000); }, [[40, 95], [-60, 20], [0, 50]], { h: 1e-2, iters: 40 });
    low = r.x[2]; shape(0); b.hipsAt(V(0, r.x[0] / 100, r.x[1] / 100));
    if (i === 3) log?.(`на мяче: таз ${xyz(b.hips())}, спина согнута вбок на ${low.toFixed(1)}°, ошибка ${Math.sqrt(r.cost).toFixed(2)} мм`);
  }
  // качение: шаг за шагом от нижнего положения к верхнему
  const N = 12, R1 = BALL.r - BALL.flat, long = () => { const w = b.world(); return SIDES.reduce((m, s) => m + b.joint('thigh_' + s, w).distanceTo(spot[s].p), 0) / 2; };
  /** Где бок прижат к мячу сильнее всего: середина самых глубоких точек. */
  const contact = (c) => { const P = b.surface(hip), m = toBall(b, hip, c), o = V(0, 0, 0); let n = 0; for (let i = 0; i < P.length; i += 3) if (Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z) - BALL.r < m + 0.004) { o.add(V(P[i], P[i + 1], P[i + 2])); n++; } return o.divideScalar(n).setX(0); };
  shape(0); legs();
  const L0 = long(), way = [{ y: b.hips().y, z: b.hips().z, c: 0 }], c = C.clone();
  for (let i = 1; i <= N; i++) {
    const { y, z } = way[i - 1], P = contact(c), H = V(0, y, z), r = P.clone().sub(c), g = P.clone().sub(H), a = rad(lift / N);
    const go = (dz) => { const t = dz / R1; return V(0, y - t * r.z - a * g.z, z + dz + t * r.y + a * g.y); };
    shape(i / N);
    const off = (dz) => { b.hipsAt(go(dz)); return long() - L0; }, e0 = off(0), e1 = off(0.001), dz = -0.001 * e0 / (e1 - e0);
    b.hipsAt(go(dz));
    c.z += dz;
    const n = r.normalize(), k = -toBall(b, hip, c) - press[0]; // прижат так же, как внизу
    b.hipsAt(b.hips().addScaledVector(n, k));
    way.push({ y: b.hips().y, z: b.hips().z, c: c.z });
  }
  const line = Object.fromEntries(['y', 'z', 'c'].map((k) => [k, glide(way.map((w, i) => [i / N, w[k]]))]));
  const put = (u) => { shape(u); C.z = line.c(u); b.hipsAt(V(0, line.y(u), line.z(u))); const l = legs(); return { legs: l, c: C, turn: C.z / R1 }; };
  const end = way[N];
  log?.(`качение: мяч ${(end.c * 1000).toFixed(1)} мм, таз ${((end.y - way[0].y) * 1000).toFixed(1)} мм вверх и ${((end.z - way[0].z) * 1000).toFixed(1)} мм к голове, стопы ${SIDES.map((s) => spot[s].p.toArray().map(cm).join(' ')).join(' | ')}`);
  return { put, gear: ballGear, track: (p) => ballTrack(p.c, p.turn), low, spot };
}
/**
 * Блин прижат ладонью к правой стороне головы: y, z — место его середины в осях головы, dir — на сколько ° пальцы повёрнуты от макушки назад, palm — середина ладони от середины блина [вперёд, вверх], м.
 * Возвращает { fingers, hand(world), plate(world) }: кисть и блин едут вместе с головой. Оси блина: z — вправо от человека, y — к макушке.
 */
export function plateAtHead(b, { kg = 5, y = 0.095, z = 0.012, dir = 45, palm = [0.01, -0.02] } = {}, log) {
  const disc = onHead({ at: () => ({ p: V(0, 0, 0), n: Z.clone() }) }, { kg, az: 0, y: 0, soft: 0 }), half = disc.w / 2, w = b.world(), id = b.id('head'), inv = w[id].clone().invert(), v = V(0, 0, 0), P = b.surface(b.patch('голова', /^(head|neck)/), w);
  let far = 0; // голова сбоку выпуклая: блин лежит на её самом широком месте
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv); if (Math.hypot(v.y - y, v.z - z) < disc.R) far = Math.max(far, -v.x); }
  const c = V(-(far + half - 0.001), y, z), q = facing(Z, Y), out = (a, d, e) => disc.outer(a, d, e + half);
  const h = layPalm(b.fig, out, { at: { p: V(palm[0], palm[1], half), n: Z.clone() }, dir: V(-Math.sin(rad(dir)), Math.cos(rad(dir)), 0), relax: [6, 10], thumb: [4, 30, 0, 6, 10], name: 'на блине' }, log);
  const plate = (m = b.world()) => ({ c: c.clone().applyMatrix4(m[id]), q: turnOf(m[id]).multiply(q) });
  return { fingers: h.fingers, plate, hand: (m) => { const o = plate(m); return { p: h.p.clone().applyQuaternion(o.q).add(o.c), q: o.q.multiply(h.q), fingers: h.fingers }; } };
}
/** Сколько от мяча до разных мест левого бока, мм — для отчёта. */
export function ballParts(b, c) {
  const w = b.world(), at = [['таз', /^(pelvis|thigh)(_ease\d)?(_l)?$/, 0.7, 1], ['талия', /^(pelvis|spine_0\d)$/, 1, 1.1], ['рёбра', /^(spine_0\d|scapula_l|clavicle_l)$/, 1.1, 1.3], ['плечо', /^(upper_arm|scapula|clavicle)(_ease\d)?_l$/, 1.25, 1.5]];
  return at.map(([n, re, lo, hi]) => `${n} ${(toBall(b, b.patch('мяч: ' + n, re, (p) => p[0] > 0.05 && p[1] > lo && p[1] < hi), c, w) * 1000).toFixed(0)}`).join(', ') + ' мм';
}
