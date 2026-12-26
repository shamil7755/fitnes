// Растяжка одной позой: стойка на одной ноге, нога по направлениям, ладони на стене, на поясе, замок.
import * as THREE from 'three';
import { V, deg, rad } from './kit.mjs';
import { Body, SIDES, X, Y, Z, at, cm, elbowTo, facing, flip, flipQ, sign, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { ONE } from './still.mjs';
import { openHand, planted } from './hands.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { lay, touch } from './stretch-touch.mjs';
import { footTurn, inLine, legSpan } from './asana-pose.mjs';
import { ankles } from './stretch-pose.mjs';
import { minimize } from './solve.mjs';
import { into } from './stretch2-skin.mjs';

export { THREE, V, deg, rad, Body, SIDES, X, Y, Z, at, cm, elbowTo, facing, flip, flipQ, sign, xyz, openHand, planted, lay, touch, footTurn, inLine, legSpan, ankles, into, minimize };

/** Тело со свободными кистями: пальцы мягко согнуты. */
export function person(fig, Kind = Body) { const b = new Kind(fig), H = openHand(fig, LOOSE); for (const s of SIDES) b.fingers[s] = H.fingers; b.spine = { flexion: 0 }; b.neck = { flexion: 0 }; return b; }
/** Записать позу; more — tracks, grips. */
export const still = (b, log, { levels, gear = [], tracks, grips = '' }) => cycle(b, log, { rhythm: ONE, warm: false, pose: () => ({ tracks }), levels, gear: (_, all) => (typeof gear === 'function' ? gear(all) : gear), grips });

/** Опущенная свободная рука. */
export const hang = (b, s, a = {}) => b.setArm(s, { flexion: 2, abduction: 9, elbow: 14, supination: -75, ...a });

/** Нога по направлениям: u — бедро, v — голень (в мире), toe — куда смотрит носок, up — от подошвы к голеностопу. */
export function limb(b, s, u, v, toe, up = Y) {
  const h = b.joint('thigh_' + s), k = h.clone().addScaledVector(u.clone().normalize(), 0.4223), p = k.clone().addScaledVector(v.clone().normalize(), 0.3995);
  return b.legTo(s, { p, q: footTurn(b, s, up.clone().addScaledVector(toe, -up.dot(toe) / toe.lengthSq()), toe), pole: k.sub(h.add(p).multiplyScalar(0.5)) });
}

/** Стоять на ноге s: колено согнуто на knee, центр тяжести в x, z (null — не важно); more() ставит остальное тело. */
export function onLeg(b, s, foot, knee, more = () => {}, { x = sign(s) * foot.x, z = b.arch(foot) } = {}) {
  const long = legSpan(b, knee, s);
  b.hipsAt(V(sign(s) * foot.x, 0.6, foot.z)); b.step(s, foot);
  const a = b.joint('foot_' + s);
  b.hipsAt(V(sign(s) * foot.x * 0.6, 0.86, foot.z + 0.02));
  let leg;
  for (let i = 0; i < 9; i++) {
    leg = b.step(s, foot); more();
    const c = b.com();
    if (x !== null) b.shift.x += x - c.x;
    if (z !== null) b.shift.z += z - c.z;
    const h = b.joint('thigh_' + s);
    b.shift.y += a.y + Math.sqrt(Math.max(0.05, long * long - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y;
  }
  leg = b.step(s, foot); more();
  return leg;
}

/** Ладонь руки s на плоскости: at — точка запястья на ней, n — нормаль от плоскости к кисти, dir — куда пальцы (всё в мире). */
export function palmOn(b, s, H, { p, n, dir, pole, wrist = -60, iters = 150, twist = -60 }, log) {
  b.fingers[s] = H.fingers;
  const q = s === 'r' ? H.turn(n, dir) : flipQ(H.turn(flip(n), flip(dir))), w = p.clone().addScaledVector(n, H.lift);
  b.aimAt(s, w, pole, twist);
  const r = planted(b, s, { p: w, q, pole, wrist }, { iters });
  log?.(`ладонь ${s}: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, запястье мимо ${(b.joint('hand_' + s).distanceTo(w) * 1000).toFixed(1)} мм, ${b.text(s)}`);
  return r;
}

/** Кисть на поясе; hold — на чём держится, turn — куда повёрнут таз, °. Возвращает follow(). */
export function onWaist(b, s, { wrist = -45, yaw = 0 } = {}, log) {
  const k = -sign(s), h = b.joint('thigh_' + s), T = (v) => v.applyAxisAngle(Y, rad(yaw)), pole = T(V(-k, 0, -0.35));
  b.setArm(s, { flexion: 0, abduction: 30, elbow: 90, supination: -80 });
  const held = lay(b, s, { host: /^(pelvis|spine|thigh)/, hold: 'pelvis', to: h.add(T(V(-k * 0.065, 0.165, 0))), n: T(V(-k, 0.36, 0)), dir: T(V(k * 0.2, -0.35, 1)), thumb: [-10, 50, 5], flex: [12, 22], pole, wrist }, log);
  b.fingers[s] = held.fingers;
  return () => { const r = touch(b, s, held, { pole, iters: 60, wrist }); log?.(`пояс ${s}: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}, ${b.text(s)}`); return r; };
}

/** Кулак на рукояти: hold — точка, axis — от большого пальца к мизинцу. */
export function fist(b, s, { hold, axis, pole, wrist = 0, start }, log) {
  b.aimAt(s, start ?? hold, pole, -60);
  const r = b.reach(s, (h) => [at(h.hold, hold), axis ? [0, 0, 0].map((_, i) => (h.dir.toArray()[i] - axis.clone().normalize().toArray()[i]) * 40) : 0, elbowTo(h, pole, 100)], { iters: 200, wrist });
  log?.(`кулак ${s}: ошибка ${r.error.toFixed(1)}, мимо ${(b.hand(s).hold.distanceTo(hold) * 1000).toFixed(1)} мм, ${b.text(s)}`);
  return r;
}

const HAND = (s) => new RegExp(`^(hand|index|middle|ring|little|thumb)(_0\\d)?_${s}$`);
const PART = { кисть: HAND, предплечье: (s) => new RegExp(`^(forearm|radius)(_ease\\d)?_${s}$`), плечо: (s) => new RegExp(`^upper_arm(_ease\\d)?_${s}$`), бедро: (s) => new RegExp(`^thigh(_ease\\d)?_${s}$`), голень: (s) => new RegExp(`^shin(_ease\\d)?_${s}$`), стопа: (s) => new RegExp(`^(foot|toes)_${s}$`), корпус: () => /^(pelvis|spine|scapula|clavicle)/, голова: () => /^(head|neck)/ };
export const piece = (b, name) => { const [n, s = ''] = name.split(' '); return b.patch('piece ' + name, PART[n](s)); };
/** Самая низкая точка частей тела над высотой y, мм. */
export const lows = (b, names, y = 0) => names.map((n) => `${n} ${(b.gap(piece(b, n), Y, y) * 1000).toFixed(0)}`).join(', ');
/** Не заходят ли части тела друг в друга: «кисть r/голень l» → самое глубокое место, мм (минус — внутри). */
export const touches = (b, pairs) => pairs.map((p) => { const [a, c] = p.split('/'), r = into(b, piece(b, a), piece(b, c)); return `${p} ${r.mm.toFixed(0)}${r.mm < -3 ? ` (${r.count} точек у ${xyz(V(...r.where))})` : ''}`; }).join(', ');
const bisect = (f, a, c, n = 24) => { let fa = f(a); for (let i = 0; i < n; i++) { const m = (a + c) / 2, fm = f(m); if (fa * fm <= 0) c = m; else { a = m; fa = fm; } } return (a + c) / 2; };
/** Лечь на спину: таз, лопатки и затылок касаются пола на высоте floor; грудной отдел — в z. */
export function supine(b, floor, z, sink = { hips: 0.004, back: 0.004, head: 0.003 }) {
  const hips = b.patch('hips', /^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1.0), back = b.patch('back', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.08), head = b.patch('head', /^head/, (p, n) => n[2] < -0.1);
  b.shift.set(0, 0, 0);
  b.pitch = bisect((p) => { b.pitch = p; return b.gap(hips, Y, 0) + sink.hips - b.gap(back, Y, 0) - sink.back; }, -110, -75);
  const y = floor - sink.back - b.gap(back, Y, 0);
  b.neck = { flexion: bisect((f) => { b.neck.flexion = f; return b.gap(head, Y, 0) + y - floor + sink.head; }, -15, 12) };
  b.shift.set(0, y, z - b.joint('spine_04').z);
}
export { bisect };
/** Руки в замке G = clasp(): c — где он, basis — его оси x (к левому плечу), y (большие пальцы), z (от запястий к костяшкам) в мире. */
export function lockHands(b, G, { c, z, y, pole, wrist = 0 }, log) {
  const zz = z.clone().normalize(), yy = y.clone().addScaledVector(zz, -y.dot(zz)).normalize(), M = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(yy.clone().cross(zz), yy, zz));
  for (const s of SIDES) {
    const p = G[s].p.clone().applyQuaternion(M).add(c), q = M.clone().multiply(G[s].q), way = s === 'r' ? pole : flip(pole);
    b.fingers[s] = G[s].fingers;
    b.aimAt(s, p, way, -60);
    const r = planted(b, s, { p, q, pole: way, wrist, turnTo: 8 }, { iters: 250 });
    log?.(`замок ${s}: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, мимо ${(b.joint('hand_' + s).distanceTo(p) * 1000).toFixed(1)} мм, ${b.text(s)}`);
  }
}
/** Углы пальцев замка из absfloor-clasp.mjs; ease — то же, но пальцы согнуты слабее (доля k): для ладоней, вывернутых наружу. */
export const RIGHT = [[57, 39, 11, 22], [48, 51, 9, 4], [37, 49, 8, 4], [39, 51, 8, 13], [-20, 19, 24, 14]];
export const LEFT = [[47, 47, 8, 9], [41, 50, 8, -5], [35, 50, 8, 5], [47, 53, 9, 2], [19, -9, 0, -10]];
export const ease = (h, k) => h.map((v, i) => (i < 4 ? [v[0] * k, v[1] * k, v[2] * k, v[3]] : v));
