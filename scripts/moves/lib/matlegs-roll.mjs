// Перекат «бревном»: из «лодочки» на спине через правый бок на живот в прогиб. Тело всё время — одна пологая дуга концами вверх; оно поворачивается вокруг своей длинной оси
// и катится по коврику без скольжения. Голова — к −z, верх коврика — F; катится к −x.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, Y, Z, cm, flip, flipQ, sign, spin } from './body.mjs';
import { twoHands } from './deadbug-prone.mjs';
import { armTo } from './flow-limbs.mjs';
import { cushion } from './pilates2-mat.mjs';
import { table } from './rollers.mjs';
import { F } from './situps-floor.mjs';
import { armSpan } from './yoga-floor.mjs';

const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);

/**
 * back и front — формы на спине и на животе, side — на боку: { spine, neck — сгибы снизу вверх, °; hip — сгиб бёдер, °; arms — на сколько ° руки впереди линии корпуса }; у side ещё bend — изгиб спины вбок по суставам, neckBend, lift — на сколько ° подняты вбок обе ноги, apart — на сколько ° каждая дальше от другой, чем на спине и животе, lean — руки, °.
 * out — руки в стороны, °; volume — вмятина в коврике, м³. a — поворот тела: 0 — на спине, 90 — на правом боку, 180 — на животе.
 * На каждом повороте наклон тела такой, чтобы центр тяжести был над местом опоры. Возвращает { b, pose(a, вдох), report(a), way — путь вбок, м }.
 */
export function logRoll(fig, { back, side, front, out = 4, elevation = 12, volume = 2e-5, steps = 180, knots = 36 }, log) {
  const b = new Body(fig), { soft } = twoHands(fig), reach = armSpan(fig, 4), chest = b.id('spine_05');
  let Q = new THREE.Quaternion();
  b.turn = () => Q;
  for (const s of SIDES) { b.fingers[s] = soft.fingers; b.arm[s].elevation = elevation; }
  const bed = cushion(b, { part: b.patch('тело кругом', /^(pelvis|spine|scapula|clavicle|thigh|neck|head|upper_arm)/, (p) => p[1] > 0.6), top: F, volume });
  // доли трёх форм: на спине, на боку и на животе; в сумме — единица, без изломов
  const parts = (a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return [(1 + c) ** 2 / 4, s * s, (1 - c) ** 2 / 4]; };
  const mid = (n, i) => { const v = (o) => (i === undefined ? o[n] : o[n][i]); return v(side) - (v(back) + v(front)) / 4; }; // так, чтобы на боку вышла ровно форма side
  const blend = (a, n, i) => { const [p, q, r] = parts(a), v = (o) => (i === undefined ? o[n] : o[n][i]); return p * v(back) + q * mid(n, i) + r * v(front); };
  const shape = (a, tilt, air = 0) => {
    const q = parts(a)[1], five = [0, 1, 2, 3, 4];
    b.spine = { flexion: five.map((i) => blend(a, 'spine', i) - [0, 0, 0.3, 0.4, 0.4][i] * air), side_bend: side.bend.map((v) => v * q) };
    b.neck = { flexion: [0, 1, 2].map((i) => blend(a, 'neck', i)), side_bend: side.neckBend * q };
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: blend(a, 'hip'), abduction: -2.6 + ((side.apart ?? 0) + sign(s) * side.lift) * q }, shin: { flexion: 3 }, foot: { dorsiflexion: -50 }, toes: { extension: -8 } };
    Q = spin(X, tilt).multiply(spin(Z, a)).multiply(spin(X, -90));
    const C = turnOf(b.world()[chest]), f = rad(blend(a, 'arms')), o = rad(out), l = spin(Z, -side.lean * q);
    const own = (v) => v.applyQuaternion(l).applyQuaternion(C);
    return SIDES.map((s) => {
      const k = sign(s), dir = own(V(k * Math.sin(o), Math.cos(o) * Math.cos(f), Math.cos(o) * Math.sin(f))), up = own(V(0, Math.sin(f), -Math.cos(f)));
      return armTo(b, s, { p: (S) => S.clone().addScaledVector(dir, reach), q: s === 'r' ? soft.turn(up, dir) : flipQ(soft.turn(flip(up), flip(dir))), pole: own(V(k, 0, -0.1)) }, { straight: -8 });
    });
  };
  // наклон тела на каждом повороте: центр тяжести — над серединой опоры
  const off = (a, tilt) => { b.shift.set(0, 0, 0); shape(a, tilt); bed.settle(); return b.com().z - bed.press().z; };
  const level = table(knots, (k) => { let lo = -40, hi = 30; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (off(k * 180, m) > 0) lo = m; else hi = m; } return [(lo + hi) / 2]; }, 3), tilt = (a) => level(a / 180)[0];
  // путь без скольжения: сдавленные точки кожи между соседними кадрами стоят на месте
  const list = [];
  for (let i = 0, was = null, x = 0, z = 0; i <= steps; i++) {
    const a = (i / steps) * 180;
    b.shift.set(0, 0, 0); shape(a, tilt(a));
    const now = bed.press();
    if (was) { let sum = 0, dx = 0, dz = 0; for (let v = 0; v < now.load.length; v++) { const w = was.load[v] + now.load[v]; if (w) { sum += w; dx += w * (now.P[v * 3] - was.P[v * 3]); dz += w * (now.P[v * 3 + 2] - was.P[v * 3 + 2]); } } x -= dx / sum; z -= dz / sum; }
    list.push([x, z]); was = now;
  }
  const path = (a) => { const u = Math.min(1, Math.max(0, a / 180)) * steps, i = Math.min(steps - 1, Math.floor(u)); return [0, 1].map((k) => lerp(list[i][k], list[i + 1][k], u - i)); };
  // середина пути — над серединой коврика
  const middle = (a) => { const [x, z] = path(a); b.shift.set(x, 0, z); shape(a, tilt(a)); return b.hips(); }, A = middle(0), E = middle(180), home = V((A.x + E.x) / 2, 0, (A.z + E.z) / 2);
  const pose = (a, air = 0) => { const [x, z] = path(a), r = shape(a, tilt(a), air); b.shift.set(x - home.x, 0, z - home.z); bed.settle(); return { r }; };
  const LIMBS = { 'руки': /^(forearm|radius|hand|index|middle|ring|little|thumb)/, 'плечи': /^upper_arm/, 'голова': /^head/, 'бёдра': /^thigh/, 'ноги': /^(shin|foot|toes)/ };
  const report = (a) => {
    pose(a); const w = b.world(), r = bed.press(w), low = Object.entries(LIMBS).map(([n, re]) => `${n} ${cm(b.gap(n === 'бёдра' ? b.patch('низ бёдер', re, (p) => p[1] < 0.7) : b.patch('низ ' + n, re), Y, F, w))}`).join(', ');
    log(`${a}°: наклон ${tilt(a).toFixed(1)}°, таз ${b.hips(w).toArray().map(cm).join(':')}, опора у ${cm(r.z)} см, вмятина ${(r.deep * 1000).toFixed(1)} мм, центр тяжести ${b.com([], w).toArray().map(cm).join(':')}; до коврика, см: ${low}`);
  };
  return { b, pose, report, way: E.x - A.x };
}
