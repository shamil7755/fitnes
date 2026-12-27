// Отжимания, в которых руки стоят выше пола: на рукоятях, гантелях, блоках, грифе, скамье, стене.
// Тело — та же прямая линия, что в pushfloor.mjs, но плечи ходят по дуге вокруг носков: их место вдоль пола находится само.
import * as THREE from 'three';
import { Body, SIDES } from './body.mjs';
import { bones, legBy } from './flow-limbs.mjs';
import { gripFor } from './grip.mjs';
import { round } from './kit.mjs';
import { root } from './solve.mjs';
import { V, clock, ease, film, lerp, newton, rad, spin } from './pushfloor.mjs';

const X = V(1, 0, 0), Y = V(0, 1, 0);
/** Радиус грифа, м — как в src/body/gear/free.ts. */
export const SHAFT = 0.014;

/**
 * Кисть, которая опирается на рукоять радиуса r: axis — вдоль рукояти от большого пальца к мизинцу (для правой руки), tilt — на сколько ° пясть отклонена от отвеса к тылу:
 * при отвесном предплечье это и есть разгиб запястья, и вес идёт через основание ладони прямо в рукоять. slant — насколько наискось рукоять лежит в ладони.
 * on(p) → место правой кисти, если середина ладони держит рукоять в точке p.
 */
export function handle(fig, log, { r, slant = 12, axis, tilt = 24 }) {
  const own = { ...gripFor(fig, r, slant, log), slant }, h = new Body(fig, own).holds.r, A = axis.clone().normalize();
  const n = A.clone().cross(Y).normalize().multiplyScalar(Math.cos(rad(tilt))).addScaledVector(Y, -Math.sin(rad(tilt)));
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(A, n, A.clone().cross(n))).multiply(h.frame.clone().invert()), to = h.at.clone().applyQuaternion(q);
  const ahead = V(to.x, 0, to.z);
  return { fingers: own.grip, q, to, own, ahead, on: (p) => ({ p: p.clone().sub(to), q, ahead }) };
}

/** Самая низкая точка груди и живота — относительно высоты y, м. */
export const over = (b, y, name = 'chest') => b.gapOf(name) + b.floor - y;

/** Сколько от перекладины с осью в [y, z] до кожи спереди, м; half — на какой ширине от середины тела искать. */
export function toBar(b, y, z, half = 0.22) {
  const P = b.surface(b.patch('перед тела', /^(spine|scapula|clavicle|pelvis)/)); let m = Infinity;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < half) m = Math.min(m, Math.hypot(P[i + 1] - y, P[i + 2] - z));
  return m;
}
/**
 * Где стоять грифу: он на высоте y, а внизу касается груди (от оси до кожи — near, м) на down м ниже плеч, если мерить вдоль корпуса. put(высота плеч) ставит тело в нижнюю точку.
 * Возвращает { z — место грифа, y — высоту плеч }.
 */
export function barUnder(b, put, { y, near, down }, from = 0.85) {
  let z = 0;
  // гриф подходит к груди спереди, перпендикулярно корпусу, пока не коснётся кожи
  const touch = (h) => {
    put(h);
    const S = b.chest(), a = rad(b.pitch), C = (t) => [S.y - down * Math.cos(a) - t * Math.sin(a), S.z - down * Math.sin(a) + t * Math.cos(a)];
    let t = 0.3;
    for (let i = 0; i < 40; i++) { const gap = toBar(b, ...C(t)) - near; t -= gap; if (Math.abs(gap) < 1e-5) break; }
    const [cy, cz] = C(t);
    z = cz;
    return (cy - y) * 100;
  };
  const h = root(touch, from, from + 0.01, 1e-5);
  touch(h);
  return { y: h, z };
}

/**
 * Блин лежит на верху спины: радиус r, толщина w, его середина — на down м ниже плеч вдоль корпуса. Наклон — такой, чтобы он опирался и верхним, и нижним краем (находится один раз, в первой позе),
 * а высоту каждый раз задаёт самое высокое место спины под ним; sink — насколько мышцы под ним мнутся. Возвращает функцию: семь чисел для снаряда — середина и поворот, ось блина — x.
 */
export function onBack(b, { r, w, down, sink = 0.006 }) {
  let slope = null;
  return () => {
    const W = b.world(), a = rad(b.pitch), head = V(0, Math.cos(a), Math.sin(a)), n = V(0, Math.sin(a), -Math.cos(a)), c = b.chest(W).addScaledVector(head, -down), P = b.surface(b.patch('верх спины', /^(spine|scapula|clavicle|neck|head|upper_arm)/), W), v = V(0, 0, 0), pts = [];
    for (let i = 0; i < P.length; i += 3) { const k = v.set(P[i], P[i + 1], P[i + 2]).sub(c).dot(n); if (v.lengthSq() - k * k < (r - 0.008) ** 2 && k > 0) pts.push([v.dot(head), k]); }
    const top = (m) => Math.max(...pts.map(([s, k]) => k - m * s));
    if (slope === null) { slope = 0; for (let m = -0.35; m <= 0.35; m += 0.005) if (top(m) < top(slope)) slope = m; } // ниже всего блин лежит там, где под его серединой нет пустоты
    const t = Math.atan(slope), up = head.clone().multiplyScalar(Math.cos(t)).addScaledVector(n, Math.sin(t)), out = n.clone().multiplyScalar(Math.cos(t)).addScaledVector(head, -Math.sin(t));
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(out, up, out.clone().cross(up)));
    return [...c.addScaledVector(n, top(slope)).addScaledVector(out, w / 2 - sink).toArray().map((x) => round(x)), ...q.toArray().map((x) => round(x, 1e5))];
  };
}

/**
 * Наклониться вперёд прямой линией, стоя на полу: плечи — на z впереди подушечек стоп, подошвы под углом phi к полу (0 — стоит вся стопа). Высота плеч и наклон тела находятся сами.
 */
export function leanOver(b, { z, phi, line = 1, knee = 2 }) {
  const L = bones(b.fig, 'leg', 'r').span(knee), A = {};
  for (const s of SIDES) { b.phi[s] = phi; A[s] = b.sole(s, b.feet[s], phi, 0); }
  Object.assign(b, { yaw: 0, twist: 0 });
  const f = ([pitch, y]) => {
    b.pitch = pitch;
    b.shift.add(V(0, y, z).sub(b.chest()));
    const H = b.joint('thigh_r'), g = V(0, H.y - A.r.p.y, H.z - A.r.p.z).applyQuaternion(spin(X, -pitch));
    return [(H.distanceTo(A.r.p) - L) * 200, ((Math.atan2(g.z, g.y) * 180) / Math.PI + line) * 0.5];
  };
  const r = newton([(Math.asin(Math.min(0.9, z / 1.4)) * 180) / Math.PI, Math.sqrt(1.4 ** 2 - z * z)], f, [0.01, 1e-4], 1e-5), hip = b.world()[b.id('pelvis')];
  b.info = { off: r.size, legs: {} };
  for (const s of SIDES) b.info.legs[s] = legBy(b, s, { ...A[s], axis: X }, hip);
  return b;
}

/**
 * Прямое тело, сдвинутое вбок: стопы стоят на месте, а подошвы — каждая под своим углом, поэтому обе ноги достают до пола точно. x и y — середина плеч,
 * phi — угол подошв, когда тело не сдвинуто. Остальное — как в Prone.lay.
 */
export function sideways(b, { x, y, phi, twist = 0, ...how }) {
  b.lay({ at: V(0, y, 1.27), phi, ...how });
  return b.lay({ at: V(x, y, Math.sqrt(b.chest().z ** 2 - x * x)), twist, ...how, phi: null });
}

export const TEMPO = [['touch', 0.3], ['up', 1.4], ['top', 0.4], ['down', 2.1]];
/**
 * Отжимание от опоры. spot — место кистей, soles — угол подошв к полу внизу и вверху, low(b) — сколько ещё до нижней точки, м (0 — она), или сама высота плеч внизу, bend — сгиб локтя вверху, how — куда смотрят локти,
 * blades — лопатки внизу и вверху, lay(u) — остальное для Prone.lay, from — между какими высотами плеч искать, more(t, u) — остальное в кадре. time — отрезки повтора, показ начинается с первого.
 */
export function dip(b, log, { spot, soles = [56, 67], low, bend = 7, how, blades = [-13, 8], lay = () => ({}), from = [0.26, 0.58], time = TEMPO, more, tracks, watch = () => '', ...rest }) {
  const span = bones(b.fig, 'arm', 'r').span(bend), body = (y, u) => { b.blades(lerp(...blades, u)); b.lay({ at: V(0, y, 1.27), phi: lerp(...soles, u), ...lay(u) }); };
  const top = root((y) => { body(y, 1); b.prop('r', spot, how); return (b.info.r.S.distanceTo(spot.p) - span) * 100; }, from[1], from[1] - 0.01, 1e-5);
  const deep = typeof low === 'number' ? low : root((y) => { body(y, 0); return low(b) * 100; }, from[0], from[0] + 0.01, 1e-5);
  const pose = (u) => { body(lerp(deep, top, u), u); b.props(spot, how); more?.(u); };
  for (const u of [0, 0.5, 1]) { pose(u); log(`${u}: ${b.text()} ${watch(b)}`); }
  const c = clock(time), at = (t) => { const k = c.k(t); return k.id === 'touch' ? 0 : k.id === 'top' ? 1 : k.id === 'up' ? ease(k.x, 0, 1) : 1 - ease(k.x, 0, 1); };
  return film(b, log, { dur: c.total, phases: c.phases, pose: (t) => pose(at(t)), tracks: tracks && ((t) => { pose(at(t)); return tracks(b, at(t)); }), ...rest, gear: () => { pose(1); return rest.gear(b); } });
}
