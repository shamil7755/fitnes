// Одна поза в танце, прыжке или броске: ноги, руки и корпус описываются направлениями, центр тяжести ставится над опорой.
// Правая сторона — x < 0. Все направления — в мире; у левой руки и ноги они задаются как для правой и отражаются (см. side).
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo, facing, flip, flipQ, spin } from './body.mjs';
import { cycle } from './cycle.mjs';
import { ONE } from './still.mjs';
import { foot, legLength } from './jumps-air.mjs';
import { gripFor } from './grip.mjs';
import { minimize } from './solve.mjs';
import { FIST, SOFT } from './gait.mjs';
import { LOOSE } from './squats2.mjs';

export { Body, FIST, LOOSE, SIDES, SOFT, THREE, V, X, Y, Z, along, at, cm, deg, elbowTo, facing, flip, flipQ, gripFor, rad, round, spin };
export const side = (s, v) => (s === 'r' ? v : flip(v));
const sole = (b, s) => b.patch('низ ' + s, new RegExp(`^(foot|toes)_${s}`));

/** Направление: up — ° от отвеса вниз (0 — вниз, 90 — горизонтально, 180 — вверх), out — куда: 0 — вперёд, 90 — наружу (вправо), 180 — назад. */
export const dir = (up, out = 0) => V(-Math.sin(rad(up)) * Math.sin(rad(out)), -Math.cos(rad(up)), Math.sin(rad(up)) * Math.cos(rad(out)));

/**
 * Нога s. На опоре: { x, z, y, yaw, heel, pole } — как у foot из jumps-air (heel — поднятая пятка), up — стопа поднята над этим местом.
 * На весу: { to, bend, pole, point, touch } — to — куда от таза голеностоп, bend — сгиб колена, pole — куда смотрит колено, point — носок вытянут, °;
 * touch — высота опоры, которой касается носок (нога опускается или поднимается вокруг таза до касания).
 */
export function leg(b, s, f) {
  if (!f.to && !f.toe) { const { y = 0, pole, ...o } = f; return foot(b, s, { heel: 0, ...o, floor: y, ...(pole ? { pole } : {}) }); }
  if (f.toe) { // носок (основание пальцев) — в точке toe()
    const want = side(s, f.toe()), h0 = b.joint('thigh_' + s), p = want.clone().add(V(0, 0.12, 0));
    let r;
    for (let i = 0; i < 12; i++) {
      r = b.legTo(s, { p, q: new THREE.Quaternion(), pole: side(s, f.pole) });
      b.leg[s].foot = { dorsiflexion: -(f.point ?? 40) }; b.leg[s].toes = { extension: f.toes ?? -8 };
      p.add(want).sub(b.joint('toes_' + s));
    }
    return { ...r, miss: r.miss + b.joint('toes_' + s).distanceTo(want) * 1000, h0 };
  }
  const { bend = 4, pole, point = 40, touch = null, turn = 0, toes = -8 } = f, long = legLength(b, bend), h = b.joint('thigh_' + s);
  const set = (a) => {
    const d = f.to.clone().normalize(), ax = d.clone().cross(Y).normalize(), v = side(s, d.applyAxisAngle(ax, rad(a)));
    const r = b.legTo(s, { p: h.clone().addScaledVector(v, long), q: new THREE.Quaternion(), pole: side(s, pole) });
    b.leg[s].foot = { dorsiflexion: -point, inversion: turn }; b.leg[s].toes = { extension: toes };
    return r;
  };
  if (touch === null) return set(0);
  let lo = -45, hi = 45;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; set(m); if (b.gap(sole(b, s), Y, touch) > -0.002) hi = m; else lo = m; }
  return set((lo + hi) / 2);
}

/**
 * Поставить тело: body — { pitch, yaw, roll, pelvis, spine, neck }; legs — { r, l }.
 * Либо hips — где таз (полёт), либо on — опорная нога, knee — её сгиб, over — [x, z] центра тяжести.
 */
export function put(b, { pitch = 0, yaw = 0, roll = 0, pelvis = {}, spine = 0, neck = 0, legs, hips, on = 'r', knee = 4, over, load }, log, name = '') {
  const o = (v) => (typeof v === 'number' || Array.isArray(v) ? { flexion: v } : v);
  Object.assign(b, { pitch, yaw, roll, pelvis: o(pelvis), spine: o(spine), neck: o(neck) });
  const both = () => SIDES.map((s) => leg(b, s, legs[s] ?? legs));
  b.hipsAt(hips ?? V(over[0], 0.86, over[1]));
  let r = both();
  if (!hips) for (let i = 0; i < 14; i++) {
    const c = b.com(load?.()); b.shift.x += over[0] - c.x; b.shift.z += over[1] - c.z;
    const h = b.joint('thigh_' + on), a = b.joint('foot_' + on), l = legLength(b, knee);
    b.shift.y += a.y + Math.sqrt(Math.max(0, l * l - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)) - h.y;
    r = both();
  }
  b.leg_ = r;
  const low = SIDES.map((s) => (b.gap(sole(b, s), Y, 0) * 100).toFixed(1));
  log?.(`${name} таз ${b.hips().toArray().map(cm).join(' ')}, колени ${r.map((l) => l.knee.toFixed(0)).join(' и ')}°${r.some((l) => l.miss > 0.5) ? ` НОГА НЕ ДОСТАЁТ ${r.map((l) => l.miss.toFixed(0))}` : ''}, центр тяжести ${b.com(load?.()).toArray().map(cm).join(' ')}, низ стоп ${low.join(' и ')} см`);
  return b;
}

/** Рука направлениями: u — плечо, m — куда сгибается предплечье, bend, twist (90 — ладонь туда же, куда сгиб; 0 — к середине; −90 — наружу), hand и deviation — кисть. */
export function arm(b, s, { u, m, bend = 10, twist = 0, hand = 0, deviation = 0, protraction = 0, elevation = 0, fingers = LOOSE }) {
  Object.assign(b.arm[s], { protraction, elevation, fixed: undefined });
  b.aim(s, { u: side(s, u.clone()), m: side(s, m.clone()), bend, twist });
  Object.assign(b.arm[s], { hand, deviation });
  b.fingers[s] = fingers;
}
export const arms = (b, a) => { for (const s of SIDES) if (a[s] ?? a.u) arm(b, s, a[s] ?? a); };

/** Кулак на рукояти: ось проходит через p вдоль axis (от большого пальца к мизинцу), ладонь смотрит примерно в palm. */
export function hold(b, s, { p, axis, palm = null, pole, r = 0.016, slant = 8, twist = 0, wrist = 0, firm = 57, facing: fp = 8, free = 0 }, log) {
  let best = null;
  // наискось в ладони рукоять ложится так, как удобнее запястью
  for (const k of [slant].flat()) {
    b.grasp({ ...gripFor(b.fig, r, k), slant: k }, [s]);
    b.arm[s].fixed = undefined;
    b.aimAt(s, p.clone().add(V(0, 0.05, -0.04)), pole, twist);
    let e;
    for (let i = 0; i < 3; i++) e = b.reach(s, (h) => [at(h.hold, p), along(h.dir, axis, firm), palm ? along(h.palm, palm, fp) : 0, elbowTo(h, pole, 40)], { wrist, stiff: 1 + free, lim: { hand: [-50, 40] } });
    if (!best || e.error < best.e.error - 0.3) best = { e, k, arm: { ...b.arm[s], quat: b.arm[s].quat.clone() } };
  }
  b.grasp({ ...gripFor(b.fig, r, best.k), slant: best.k }, [s]);
  b.arm[s] = best.arm;
  const h = b.hand(s), e = best.e;
  log?.(`рука ${s}: наискось ${best.k}°, мимо ${(h.hold.distanceTo(p) * 1000).toFixed(1)} мм, ось ${deg(h.dir.angleTo(axis)).toFixed(0)}°, кисть ${b.arm[s].hand.toFixed(0)}/${b.arm[s].deviation.toFixed(0)}, ${b.text(s)}`);
  return e;
}

/** Ладонь на мяче радиуса R: углы пальцев и середина мяча в осях правой кисти. */
export function onBallHand(fig, R, log) {
  if (fig['_мяч' + R]) return fig['_мяч' + R];
  const F = ['index', 'middle', 'ring', 'little'], fan = { index: -7, middle: -2, ring: 4, little: 10 }, w0 = fig.pose({}).world, id = fig.rig.index.get('hand_r'), hr = fig.joint(w0, 'hand_r');
  const parts = { palm: fig.select(/^hand_r$/, (p) => p[1] < hr.y - 0.03, 0.45) };
  for (const f of F) for (const k of [1, 2, 3]) parts[f + k] = fig.select(new RegExp(`^${f}_0${k}_r$`), undefined, 0.34);
  parts.thumb2 = fig.select(/^thumb_02_r$/, undefined, 0.45); parts.thumb3 = fig.select(/^thumb_03_r$/, undefined, 0.45);
  const angles = (x) => {
    const o = {};
    F.forEach((f, i) => { o[f + '_01'] = { flexion: x[i * 2], spread: fan[f] }; o[f + '_02'] = { flexion: x[i * 2 + 1] }; o[f + '_03'] = { flexion: x[i * 2 + 1] * 0.6 }; });
    o.thumb_01 = { flexion: x[8], abduction: x[9], rotation: 0 }; o.thumb_02 = { flexion: x[10] }; o.thumb_03 = { flexion: x[10] };
    return o;
  };
  const palm = V(...fig.meta.anchors.palm_r.back).negate().normalize(), at0 = V(...fig.meta.anchors.palm_r.offset), start = at0.clone().addScaledVector(palm, R);
  const gaps = (x) => {
    const { world } = fig.pose(angles(x)), c = V(x[11], x[12], x[13]).applyMatrix4(world[id]);
    return Object.fromEntries(Object.entries(parts).map(([k, p]) => { const { P } = fig.surface(world, p); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return [k, (m - R) * 1000]; }));
  };
  const x0 = [18, 14, 18, 16, 18, 16, 18, 14, 5, 30, 8, ...start.toArray()];
  const s = minimize(x0, (x) => { const g = gaps(x); return [...Object.entries(g).map(([k, v]) => (v + 1.5) * (/3|palm/.test(k) ? 1 : 0.5)), ...x.slice(0, 11).map((v, i) => (v - x0[i]) * 0.05), (x[13] - start.z) * 100, (x[12] - start.y) * 200, (x[11] - start.x) * 60]; },
    [...Array(4).fill([[-5, 60], [2, 50]]).flat(), [-15, 45], [0, 60], [0, 35], [-1, 1], [-1, 1], [-1, 1]], { h: 1e-3, iters: 60 });
  log?.('кисть на мяче, мм до него:', Object.entries(gaps(s.x)).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '));
  const c = V(s.x[11], s.x[12], s.x[13]), tip = fig.joint(w0, 'middle_01_r').applyMatrix4(w0[id].clone().invert()), f = tip.normalize(), n = c.clone().addScaledVector(f, -c.dot(f)).normalize();
  return (fig['_мяч' + R] = { fingers: angles(s.x), c, own: new THREE.Matrix4().makeBasis(f, n, f.clone().cross(n)) });
}
/**
 * Обе руки на мяче с серединой C. n — куда правая ладонь давит (к середине мяча), f — куда смотрят пальцы; turn — на сколько ° можно повернуть кисть вокруг n, чтобы запястью было удобно.
 */
export function onBall(b, C, R, { n, f, pole, turns = [-40, 40], twist = 0, only = SIDES }, log) {
  const H = onBallHand(b.fig, R, log), state = structuredClone;
  for (const s of only) {
    b.fingers[s] = H.fingers;
    let best = null;
    for (let a = turns[0]; a <= turns[1]; a += 10) {
      const N = n.clone().normalize(), F0 = f.clone().addScaledVector(N, -f.dot(N)).normalize().applyAxisAngle(N, rad(a));
      const Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F0, N, F0.clone().cross(N)).multiply(H.own.clone().invert())), p = side(s, H.c.clone().applyQuaternion(Q).negate()).add(C), q = s === 'r' ? Q : flipQ(Q);
      b.arm[s].fixed = undefined;
      b.aimAt(s, p, side(s, pole.clone()), twist);
      const r = b.reach(s, (h) => [at(h.wrist, p), facing(h.m, q, 14), elbowTo(h, side(s, pole.clone()), 40)], { stiff: 0.6, lim: { hand: [-85, 60] } });
      const was = { ...b.arm[s], quat: b.arm[s].quat.clone() }, tilt = b.plant(s, q), bad = r.error + tilt * 2 + Math.abs(a) * 0.05 + Math.max(0, Math.abs(was.hand) - 50) * 0.5;
      if (!best || bad < best.bad) best = { bad, a, tilt, arm: { ...b.arm[s], quat: b.arm[s].quat.clone(), fixed: b.arm[s].fixed.clone() }, was, p };
    }
    b.arm[s] = best.arm;
    log?.(`мяч ${s}: поворот ${best.a}°, запястье мимо ${(b.joint('hand_' + s).distanceTo(best.p) * 1000).toFixed(1)} мм, довёрнуто ${best.tilt.toFixed(0)}°, кисть ${best.was.hand.toFixed(0)}/${best.was.deviation.toFixed(0)}, локоть ${best.was.elbow.toFixed(0)}`);
  }
}

/** Готовая поза. */
export const still = (b, log, levels, gear = [], tracks = {}) => cycle(b, () => {}, { rhythm: ONE, warm: false, pose: () => ({ tracks }), levels, gear: () => gear });

/** Нога на весу по направлениям бедра и голени (длины — как у фигуры). */
export function bent(thigh, shin, more = {}) {
  const t = thigh.clone().normalize(), h = shin.clone().normalize();
  return { to: t.clone().multiplyScalar(0.4223).addScaledVector(h, 0.3995), bend: deg(t.angleTo(h)), pole: t.clone().sub(h), ...more };
}

/**
 * Кисть опирается о пол кончиками пальцев: ладонь наклонена к полу на tilt °, пальцы мягко выгнуты. Возвращает углы пальцев, высоту сустава кисти над полом
 * и turn(yaw) — поворот правой кисти, пальцы вперёд (yaw — наружу, °); ahead — насколько кончики впереди сустава.
 */
export function onTips(fig, { tilt = 52, out = 0 } = {}, log) {
  const F = ['index', 'middle', 'ring', 'little'], fan = { index: -9, middle: -2, ring: 6, little: 14 }, w0 = fig.pose({}).world, id = fig.rig.index.get('hand_r'), inv0 = w0[id].clone().invert();
  const palm = V(...fig.meta.anchors.palm_r.back).negate().normalize(), f = fig.joint(w0, 'middle_01_r').applyMatrix4(inv0).normalize(); // куда смотрит ладонь и куда пальцы, в осях кисти
  palm.addScaledVector(f, -palm.dot(f)).normalize();
  const parts = Object.fromEntries([...F.map((n) => [n, fig.select(new RegExp(`^${n}_03_r$`), undefined, 0.5)]), ['thumb', fig.select(/^thumb_03_r$/, undefined, 0.5)]]);
  const angles = (x) => {
    const o = {};
    F.forEach((n, i) => { o[n + '_01'] = { flexion: x[i * 2], spread: fan[n] }; o[n + '_02'] = { flexion: x[i * 2 + 1] }; o[n + '_03'] = { flexion: x[i * 2 + 1] * 0.45 }; });
    o.thumb_01 = { flexion: x[8], abduction: x[9], rotation: 0 }; o.thumb_02 = { flexion: x[10] }; o.thumb_03 = { flexion: x[10] };
    return o;
  };
  const down = f.clone().multiplyScalar(Math.sin(rad(tilt))).addScaledVector(palm, Math.cos(rad(tilt))); // к полу, в осях кисти
  const lows = (x) => {
    const { world } = fig.pose(angles(x)), inv = world[id].clone().invert(), side = f.clone().cross(palm), d = down.clone().addScaledVector(side, Math.tan(rad(x[12]))).normalize();
    return Object.entries(parts).map(([n, p]) => { const { P } = fig.surface(world, p), v = V(0, 0, 0); let m = -Infinity; for (let i = 0; i < P.length; i += 3) m = Math.max(m, v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).dot(d)); return [n, (x[11] - m) * 1000]; });
  };
  const x0 = [2, 20, 2, 20, 2, 20, 8, 20, 14, 40, 6, 0.13, out];
  const s = minimize(x0, (x) => [...lows(x).map(([n, v]) => (v + 1) * (n === 'thumb' ? 1.2 : 1)), ...x.slice(0, 11).map((v, i) => (v - x0[i]) * (i < 8 && i % 2 ? 0.4 : 0.06)), x[12] * 0.05], [...Array(4).fill([[-20, 60], [5, 60]]).flat(), [-15, 50], [0, 60], [0, 40], [0.02, 0.2], [-25, 25]], { h: 1e-3, iters: 60 });
  log?.(`кончики пальцев до пола, мм: ${lows(s.x).map(([n, v]) => `${n} ${v.toFixed(1)}`).join(', ')}; пальцы ${s.x.slice(0, 11).map((v) => v.toFixed(0)).join(' ')}, сустав кисти на ${cm(s.x[11])} см, наклон ${s.x[12].toFixed(0)}°`);
  const d = down.clone().addScaledVector(f.clone().cross(palm), Math.tan(rad(s.x[12]))).normalize(), ahead = f.clone().addScaledVector(d, -f.dot(d)).normalize();
  const own = new THREE.Matrix4().makeBasis(d.clone().negate().cross(ahead), d.clone().negate(), ahead).invert();
  const w = fig.pose(angles(s.x)).world, tip = fig.joint(w, 'middle_03_r').applyMatrix4(w[id].clone().invert());
  return { fingers: angles(s.x), lift: s.x[11], ahead: tip.dot(ahead) + 0.02, turn: (yaw) => spin(Y, -yaw).multiply(new THREE.Quaternion().setFromRotationMatrix(own)) };
}
