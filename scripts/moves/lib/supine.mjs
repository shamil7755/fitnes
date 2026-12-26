// Человек на полу: лёжа на спине или сидя. Голова — к −z, ступни — к +z; floor — высота опоры (верх коврика).
import * as THREE from 'three';
import { V, rad } from './kit.mjs';
import { Body, SIDES, X, Y, along, at, cm, facing, flip, flipQ } from './body.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { span } from './hang.mjs';
import { minimize, root } from './solve.mjs';

const sum = (a) => a.reduce((s, v) => s + v, 0), turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);

/** Коврик для приложения: z — середина. */
export const matGear = (z, { width = 0.68, length = 1.8, thick = 0.012 } = {}) => ({ kind: 'mat', width, length, thick, z });

// ---------- опора ----------
/** Участки спины, которыми тело лежит на полу: ягодицы с крестцом, поясница, низ рёбер, лопатки, затылок. */
export function backOf(b) {
  const strip = (name, y0, y1, half) => b.patch(name, /^(pelvis|spine|scapula|clavicle|thigh)/, (p, n) => n[2] < -0.3 && p[1] > y0 && p[1] < y1 && Math.abs(p[0]) < half);
  return { seat: strip('seat', 0.74, 0.91, 0.13), loin: strip('loin', 0.94, 1.07, 0.1), ribs: strip('ribs', 1.08, 1.17, 0.13), blades: strip('blades', 1.18, 1.34, 0.13), nape: b.patch('nape', /^head/, (p, n) => n[2] < -0.3) };
}
/** Сколько от каждого участка спины до пола, мм (минус — вдавлен). */
export const lifts = (b, floor, world = b.world()) => Object.fromEntries(Object.entries(backOf(b)).map(([k, p]) => [k, b.gap(p, Y, floor, world) * 1000]));
export const liftsText = (b, floor) => { const l = lifts(b, floor); return `ягодицы ${l.seat.toFixed(0)}, поясница ${l.loin.toFixed(0)}, рёбра ${l.ribs.toFixed(0)}, лопатки ${l.blades.toFixed(0)}, затылок ${l.nape.toFixed(0)} мм от пола`; };

/**
 * Лечь на спину: ягодицы, поясница, лопатки и затылок касаются пола, лицо смотрит вверх, тазобедренные суставы — в z = 0.
 * legs() ставит ноги (от них зависит форма ягодиц). want — на сколько мм каждый участок над полом (минус — вдавлен).
 * Возвращает { pitch, spine, neck }: наклон таза и сгибы, из которых складывается движение.
 */
export function lieDown(b, floor, legs, { want = {} } = {}, log) {
  const goal = { seat: -4, loin: -2, ribs: 0, blades: -4, nape: -2, ...want }, soft = { ribs: 0.05 };
  const set = (x) => { b.pitch = -90 + x[0]; b.shift.y = x[1] / 100; b.spine = { flexion: x.slice(2, 7) }; b.neck = { flexion: [x[7], x[7], x[8]] }; };
  b.pitch = -100;
  b.hipsAt(V(0, floor + 0.11, 0));
  legs();
  for (let i = 0, x = null; i < 2; i++) {
    // грудь и голова лежат ровно (сумма сгибов гасит наклон таза), сгибы соседних позвонков близки
    x = minimize(x ?? [-8, b.shift.y * 100, 4, 4, 4, 0, 0, 0, 0], (v) => {
      set(v);
      const g = lifts(b, floor), s = v.slice(2, 7), chest = v[0] + sum(s);
      return [...Object.keys(goal).map((k) => (g[k] - goal[k]) * (soft[k] ?? 1)), ...s.map((a) => a * 0.12), ...s.slice(1).map((a, k) => (a - s[k]) * 0.12), v[7] * 0.1, v[8] * 0.1, chest * 0.4, (chest + 2 * v[7] + v[8]) * 0.4];
    }, [[-60, 60], [-100, 100], ...Array(5).fill([-12, 18]), [-15, 15], [-15, 15]], { h: 1e-2, iters: 40 }).x;
    set(x);
    b.hipsAt(V(0, b.hips().y, 0));
    legs();
  }
  log?.(`лёжа: таз ${(b.pitch + 90).toFixed(1)}°, спина ${b.spine.flexion.map((v) => v.toFixed(1)).join(' ')}, шея ${b.neck.flexion.map((v) => v.toFixed(1)).join(' ')}; ${liftsText(b, floor)}`);
  return { pitch: b.pitch, spine: b.spine.flexion, neck: b.neck.flexion };
}

/** Опустить тело на пол: touch — [[участок, на сколько вдавлен, м], …]. Два участка — подбирается и наклон таза, один — только высота. */
export function settle(b, floor, [[p1, s1], [p2, s2 = 0] = []]) {
  if (p2) b.pitch = root((p) => { b.pitch = p; const w = b.world(); return (b.gap(p1, Y, 0, w) + s1 - b.gap(p2, Y, 0, w) - s2) * 100; }, b.pitch, b.pitch + 1, 1e-4, 20);
  return b.rest(p1, Y, floor, s1);
}

// ---------- ноги на весу ----------
/**
 * Нога на весу: thigh и shin — куда смотрят бедро и голень, ° от пола (0 — к ступням, 90 — вверх, больше 90 — к голове).
 * x — голеностоп от середины, м; point — насколько вытянут носок, ° (0 — стопа под прямым углом к голени); out — колено чуть наружу; yaw — носок наружу, °.
 */
export function air(b, s, { thigh, shin, x = 0.055, point = 45, out = 0.1, yaw = 4 }) {
  const { fig } = b, k = s === 'r' ? -1 : 1, long = (n) => b.rig.joints[b.id(n + '_' + s)].offset.length();
  const dir = (a) => V(0, Math.sin(rad(a)), Math.cos(rad(a))), front = (a) => V(0, Math.cos(rad(a)), -Math.sin(rad(a)));
  const p = b.joint('thigh_' + s).addScaledVector(dir(thigh), long('shin')).addScaledVector(dir(shin), long('foot')).setX(k * x);
  // в покое носок смотрит наружу: сначала стопа разворачивается прямо, потом носок вытягивается
  const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r'), own = Math.atan2(a.x - t.x, t.z - a.z) - rad(yaw);
  const f = front(shin).multiplyScalar(Math.cos(rad(point))).addScaledVector(dir(shin), Math.sin(rad(point)));
  const q = turnOf(new THREE.Matrix4().makeBasis(X, f.clone().cross(X), f)).multiply(new THREE.Quaternion().setFromAxisAngle(Y, own * -k));
  return b.legTo(s, { p, q, pole: front((thigh + shin) / 2).add(V(k * out, 0, 0)) });
}

// ---------- руки вдоль тела ----------
/**
 * Руки лежат вдоль тела ладонями вниз. out — на сколько кисть дальше от середины, чем плечо, м; bend — сгиб локтя, °; toe — пальцы наружу, °.
 * Место кистей выбирается один раз, дальше они стоят. Возвращает put() — поставить руки в этом кадре.
 */
export function alongside(b, floor, { out = 0.065, bend = 18, toe = 4, pole = V(-1, -0.25, 0), spread = 3, curl = [2, 3, 2] } = {}, log) {
  const H = openHand(b.fig, { spread, curl }), sh = b.joint('upper_arm_r'), y = floor + H.lift, dy = y - sh.y;
  dress(b, H);
  const p = V(sh.x - out, y, sh.z + Math.sqrt(span(bend) ** 2 - out * out - dy * dy)), q = H.turn(Y, V(-Math.sin(rad(toe)), 0, Math.cos(rad(toe))));
  b.aimAt('r', p, pole, -80);
  const put = (iters) => { const r = planted(b, 'r', { p, q, pole }, { iters }); b.mirror('r', ['arm']); return r; };
  const r = put(150), h = b.hand('r');
  log?.(`руки вдоль тела: ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, локоть ${cm(h.elbow.y - floor)} см от пола, ${b.text()}`);
  return put;
}

// ---------- кончики пальцев у головы ----------
const FINGERS = ['index', 'middle', 'ring', 'little'];
/** Привычный сгиб пальцев у головы: [у основания, в середине, у кончика]. */
const SOFT = [[6, 9, 5], [8, 10, 5], [10, 11, 5], [12, 12, 5]];
const fingersOf = (h) => {
  const f = { thumb_01: { flexion: 4, abduction: 14, rotation: 8 }, thumb_02: { flexion: 8 }, thumb_03: { flexion: 10 } };
  FINGERS.forEach((n, i) => { f[n + '_01'] = { flexion: h[i][0], spread: h[i][3] ?? 0 }; f[n + '_02'] = { flexion: h[i][1] }; f[n + '_03'] = { flexion: h[i][2] }; });
  return f;
};
/** Поверхность головы в осях её сустава: сколько до неё от точки p, м (минус — точка внутри). */
function skull(b) {
  if (b.fig._skull) return b.fig._skull;
  const { fig } = b, part = fig.select(/^(head|neck_02)/, undefined, 0.6), inv = fig.pose({}).world[b.id('head')].clone().invert(), n = part.ids.length;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), v = V(0, 0, 0);
  part.ids.forEach((id, i) => { v.fromArray(fig.rest.P, id * 3).applyMatrix4(inv).toArray(P, i * 3); v.fromArray(fig.rest.N, id * 3).transformDirection(inv).toArray(N, i * 3); });
  return (fig._skull = (p) => {
    let best = Infinity, k = 0;
    for (let i = 0; i < n; i++) { const x = p.x - P[i * 3], y = p.y - P[i * 3 + 1], z = p.z - P[i * 3 + 2], d = x * x + y * y + z * z; if (d < best) { best = d; k = i; } }
    return (p.x - P[k * 3]) * N[k * 3] + (p.y - P[k * 3 + 1]) * N[k * 3 + 1] + (p.z - P[k * 3 + 2]) * N[k * 3 + 2];
  });
}

/**
 * Кончики пальцев у головы за ушами, локти в стороны. Кисть один раз прикладывается к голове (касаются все пальцы) и дальше едет вместе с ней:
 * не отстаёт и не тянет голову. place — место среднего пальца на голове стоящего человека [высота, z], elbow — куда смотрит плечо в осях корпуса,
 * palm — куда смотрит ладонь в осях головы (для правой руки).
 * Возвращает { put(sides, { pole }) } — поставить руки в этом кадре; pole — куда сейчас смотрит плечо в осях корпуса (для правой руки).
 */
export function behindEars(b, { place = [1.56, 0], elbow = V(-1, 0.15, 0.1), palm = V(0.5, -0.2, 0.8), wrist = 0, stiff = 3 } = {}, log) {
  const { fig } = b, far = skull(b), head = b.id('head'), chest = b.id('spine_05'), v = V(0, 0, 0);
  // кисть прикладывается к голове у стоящего человека, шея чуть согнута: так она получается одинаковой во всех упражнениях
  const a = new Body(fig);
  a.neck = { flexion: 4 };
  const pads = FINGERS.map((f) => a.patch('pad_' + f, new RegExp(`^${f}_0[23]_r$`), undefined, 0.5)), spot = V(0, place[0], place[1]).applyMatrix4(fig.pose({}).world[head].clone().invert());
  /** Палец у головы: сколько до неё в самом близком месте, мм, и где его середина. */
  const near = (i, w = a.world(), inv = w[head].clone().invert()) => { const P = a.surface(pads[i], w), c = V(0, 0, 0); let m = Infinity; for (let k = 0; k < P.length; k += 3) { v.set(P[k], P[k + 1], P[k + 2]).applyMatrix4(inv); m = Math.min(m, far(v)); c.addScaledVector(v, 3 / P.length); } return { gap: m * 1000, c }; };
  const u = elbow.clone().normalize().applyQuaternion(turnOf(a.world()[chest])), to = palm.clone().normalize(), set = SOFT.map((s) => [...s, 0]);
  a.aim('r', { u, m: V(0.35, 0.9, 0), bend: 125, twist: 30 });
  // сначала вся рука: пальцы сгибаются только у основания
  const r = a.reach('r', (h, e) => {
    a.fingers.r = fingersOf(set.map((s, i) => [e[i], s[1], s[2], 0]));
    const w = a.world(), inv = w[head].clone().invert(), n = FINGERS.map((_, i) => near(i, w, inv));
    return [n.map((x, i) => x.gap * [1, 1, 1, 0.7][i]), (n[1].c.y - spot.y) * 400, (n[1].c.z - spot.z) * 400, along(h.elbow.clone().sub(h.shoulder).normalize(), u, 30), along(h.palm, to.clone().transformDirection(w[head]), 25), e.map((x, i) => (x - SOFT[i][0]) * 0.08), e.slice(1).map((x, i) => (x - e[i] - 2) * 0.08)];
  }, { wrist, stiff, iters: 80, lim: { hand: [-50, 60] }, extra: SOFT.map((s) => [s[0], -15, 40]) });
  // потом каждый палец сам доходит до головы
  r.extra.forEach((x, i) => { set[i][0] = x; });
  for (let i = 0; i < 4; i++) {
    const x0 = [...set[i]];
    set[i] = minimize(x0, (x) => { set[i] = x; a.fingers.r = fingersOf(set); return [near(i).gap + 0.3, (x[0] - x0[0]) * 0.05, (x[1] - x0[1]) * 0.04, (x[2] - x0[2]) * 0.06, x[3] * 0.12]; }, [[-22, 45], [0, 60], [0, 40], [-9, 9]], { h: 0.1, iters: 30 }).x;
  }
  const w = a.world(), own = w[head].clone().invert().multiply(w[b.id('hand_r')]), p = V(0, 0, 0).setFromMatrixPosition(own), q = turnOf(own);
  log?.(`пальцы у головы: до неё ${FINGERS.map((_, i) => near(i).gap.toFixed(1)).join(' ')} мм, сгибы ${set.map((s) => s.map((x) => x.toFixed(0)).join('/')).join(' ')}, ${a.text()}`);
  b.fingers.r = b.fingers.l = fingersOf(set);
  b.setArm('r', a.arm.r).mirror('r', ['arm']);
  return {
    put(sides = SIDES, { pole = elbow, iters = 40 } = {}) {
      const w = b.world(), hq = turnOf(w[head]), cq = turnOf(w[chest]);
      return sides.map((s) => {
        const t = (s === 'r' ? p.clone() : flip(p)).applyMatrix4(w[head]), n = hq.clone().multiply(s === 'r' ? q : flipQ(q)), o = (s === 'r' ? pole.clone() : flip(pole)).normalize().applyQuaternion(cq);
        const e = b.reach(s, (h) => [at(h.wrist, t), facing(h.m, n, 10), along(h.elbow.clone().sub(h.shoulder).normalize(), o, 8)], { iters, wrist, stiff: 0.2, lim: { hand: [-60, 60], deviation: [-30, 35] } });
        return { ...e, tilt: b.plant(s, n), off: b.joint('hand_' + s).distanceTo(t) * 1000 };
      });
    },
  };
}
