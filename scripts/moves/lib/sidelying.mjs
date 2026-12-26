// Человек лежит на левом боку: таз и плечи стоят отвесно, нижняя рука — под головой или стоит на предплечье, верхняя ладонь — на коврике перед грудью.
// Голова — к +z, лицом к −x, правая сторона — сверху; тазобедренные суставы — около z = 0. floor — верх коврика.
import * as THREE from 'three';
import { V, deg, lerp, rad, tempo } from './kit.mjs';
import { SIDES, Y, at, cm, flipQ, spin, xyz } from './body.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { FIST, armPart, forearm, handPart, lowest } from './prone.mjs';
import { minimize, root } from './solve.mjs';
import { lay, touch } from './stretch-touch.mjs';

export const F = 0.012;
/** Таз сдвинут к заднему краю коврика: спереди стоит ладонь и ложатся согнутые колени. */
export const X0 = 0.1;
const UPPER = 0.2708, FORE = 0.2476;
/** Куда смотрят в мире: вперёд от тела, к голове, к ступням. */
export const FRONT = V(-1, 0, 0), HEAD = V(0, 0, 1), FEET = V(0, 0, -1), UP = Y;
export const matGear = (z = 0, length = 1.83) => ({ kind: 'mat', width: 0.7, length, thick: F, z });

/** Удержание → выход → пауза → вход. */
export const HOLD = tempo([{ id: 'hold', dur: 3 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }]);
/** Один вдох за время удержания: 0 → 1 → 0. */
export const breath = (t, dur = 3) => (t < dur ? (1 - Math.cos((2 * Math.PI * t) / dur)) / 2 : 0);

/** Направление ноги: ahead — на сколько ° она вынесена вперёд от линии тела, up — на сколько поднята над полом. */
export const ray = (ahead, up = 0) => V(-Math.sin(rad(ahead)) * Math.cos(rad(up)), Math.sin(rad(up)), -Math.cos(rad(ahead)) * Math.cos(rad(up)));

/** Нижняя сторона таза и нижние рёбра с плечом: на них лежат. */
const hipOf = (b) => b.patch('side hip', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.08 && p[1] > 0.5);
const ribsOf = (b) => b.patch('side ribs', /^(spine_0\d|scapula_l|clavicle_l|upper_arm(_ease\d)?_l)$/, (p, n) => p[0] > 0.06 && p[1] > 1.1);

/** Поставить ногу: голеностоп в p, колено смотрит в сторону pole; foot — стопа к голени (плюс — носок на себя), turn — носок внутрь (в покое он смотрит наружу), °. */
export function leg(b, s, { p, pole = FRONT, foot = -12, turn = 0, toes = 0 }) {
  const r = b.legTo(s, { p, q: new THREE.Quaternion(), pole });
  const q = b.rig.compose(b.id('foot_' + s), { dorsiflexion: foot });
  b.leg[s].foot = { quat: q.multiply(spin(Y, s === 'r' ? turn : -turn)) }; b.leg[s].toes = { extension: toes };
  return r;
}
/** Длина от тазобедренного сустава до голеностопа при таком сгибе колена, м. */
export const span = (bend) => Math.sqrt(0.4223 ** 2 + 0.3995 ** 2 + 2 * 0.4223 * 0.3995 * Math.cos(rad(bend)));
/** Нога на весу: куда смотрит линия «таз — голеностоп» (dir) и как согнуто колено. */
export const legAlong = (b, s, { dir, bend = 3, ...more }) => leg(b, s, { p: b.joint('thigh_' + s).addScaledVector(dir.clone().normalize(), span(bend)), ...more });

/** Левый голеностоп стоящей фигуры. */
const fig0 = (b) => (b._ankle ??= b.fig.joint(b.fig.pose({}).world, 'foot_l'));
const lowLeg = (b, s) => b.patch('low leg ' + s, new RegExp(`^(shin(_ease\\d)?|foot|toes|thigh_ease2)_${s}$`));
/** Нижняя нога лежит на коврике: ahead — куда смотрит бедро с голенью (линия таз — голеностоп), bend — колено. */
export function legDown(b, { ahead = 0, bend = 6, sink = 0.004, up = 0.1, ...more }) {
  const h = b.joint('thigh_l'), L = span(bend), knee = b.patch('low knee', /^(shin(_ease\d)?|thigh_ease2)_l$/, (p) => p[1] > 0.3);
  const heel = b.patch('heel l', /^foot_l$/, (p) => p[2] < fig0(b).z + 0.01), tip = b.patch('tip l', /^(foot|toes)_l$/, (p) => p[2] > fig0(b).z + 0.1);
  let y = F + 0.05, dip = up, turn = 20; // turn — насколько стопа повёрнута, чтобы лечь на коврик наружным краем от пятки до мизинца // dip — насколько колено опущено, чтобы лечь на коврик
  const set = () => { const d = y - h.y, flat = Math.sqrt(L * L - d * d); return leg(b, 'l', { p: V(h.x - flat * Math.sin(rad(ahead)), y, h.z - flat * Math.cos(rad(ahead))), pole: V(-Math.cos(rad(ahead)), dip, Math.sin(rad(ahead))), turn, ...more }); };
  for (let i = 0; i < 9; i++) {
    set();
    turn = Math.max(0, Math.min(42, turn - deg(Math.asin(Math.max(-0.3, Math.min(0.3, (lowest(b, tip) - lowest(b, heel)) / 0.16))))));
    set();
    y -= lowest(b, lowLeg(b, 'l')) - F + sink; set();
    if (bend > 25) dip -= (lowest(b, knee) - F + sink) / (0.42 * Math.sin(rad(bend / 2)));
  }
  return set();
}

/**
 * Лечь на бок, нижняя рука вытянута за голову и лежит на коврике, голова — на плече этой руки. legs() ставит ноги (от них зависит форма бедра).
 * reach — на сколько ° рука отведена вперёд от линии тела, bend — локоть. lean — на сколько ° таз отклонён от отвеса (минус — назад).
 */
export function lieOnArm(b, { legs = () => {}, reach = 14, bend = 24, lean = 0, spine = 2, neck = 2, top = 0 } = {}, log) {
  const H = openHand(b.fig, { spread: 0, curl: [16, 20, 14] });
  dress(b, H);
  b.yaw = -90; b.roll = 90; b.pitch = lean;
  b.spine = { flexion: spine }; b.neck = { flexion: neck };
  Object.assign(b.arm.l, { protraction: 10, elevation: 14 }); Object.assign(b.arm.r, { protraction: 12, elevation: 0 });
  const hip = hipOf(b), ribs = ribsOf(b), arm = b.patch('arm under', /^(upper_arm|forearm|radius)(_ease\d)?_l$/), fore = b.patch('fore under', /^(forearm|radius)(_ease\d)?_l$/), hand = handPart(b, 'l');
  const face = b.patch('cheek', /^(head)/, (p) => p[0] > 0.03);
  b.hipsAt(V(X0, F + 0.17, 0));
  b.setArm('l', { flexion: 170, abduction: 0, rotation: 0, elbow: bend, supination: -70 });
  const dir = (a, up) => V(-Math.sin(rad(a)) * Math.cos(rad(up)), Math.sin(rad(up)), Math.cos(rad(a)) * Math.cos(rad(up)));
  let ey = F + 0.045, wy = F + 0.035;
  const under = (iters) => { // локоть и кисть лежат на коврике, предплечье согнуто в сторону макушки
    const s = b.joint('upper_arm_l'), d = Math.asin(Math.max(-0.9, Math.min(0.9, (ey - s.y) / UPPER))), E = s.clone().addScaledVector(dir(reach, deg(d)), UPPER), g = Math.asin((wy - ey) / FORE), W = E.clone().addScaledVector(dir(reach - bend, deg(g)), FORE);
    return { E, W, ...b.reach('l', (h) => [at(h.elbow, E, 700), at(h.wrist, W, 700), (h.palm.y - 0.85) * 12, h.palm.z * 4], { iters, stiff: 1.5, wrist: 6 }) };
  };
  let r, n;
  for (let i = 0; i < 6; i++) {
    legs();
    const s = minimize([b.roll, b.shift.y * 100, b.spine.side_bend?.[0] ?? 0], ([roll, y, k]) => {
      b.roll = roll; b.shift.y = y / 100; b.spine = { flexion: spine, side_bend: [k, k, k, k, k * 0.6] };
      const w = b.world();
      return [(b.gap(hip, Y, F, w) + 0.02) * 1000, (b.gap(ribs, Y, F, w) + 0.01) * 1000, (roll - 90 - top) * 1.5, k * 1.5];
    }, [[70, 110], [-100, 100], [-8, 8]], { h: 1e-2, iters: 25 });
    b.roll = s.x[0]; b.shift.y = s.x[1] / 100;
    b.hipsAt(b.hips().setX(X0).setZ(0));
    r = under(120);
    const w = b.world();
    ey -= b.gap(fore, Y, F, w) + 0.005; wy -= b.gap(hand, Y, F, w) + 0.002;
    // голова ложится на руку
    const A = b.surface(arm, w), over = (k) => { // самое малое расстояние по высоте между щекой и рукой
      b.neck = { flexion: neck, side_bend: k };
      const P = b.surface(face), cell = 0.012, top = new Map(), key = (x, z) => Math.round(x / cell) * 4096 + Math.round(z / cell);
      for (let j = 0; j < A.length; j += 3) { const q = key(A[j], A[j + 2]); if (!(top.get(q) > A[j + 1])) top.set(q, A[j + 1]); }
      let g = 1;
      for (let j = 0; j < P.length; j += 3) { const h = top.get(key(P[j], P[j + 2])); if (h !== undefined) g = Math.min(g, P[j + 1] - h); }
      return g;
    };
    let lo = -14, hi = 16; // плюс — голова клонится вниз, к руке
    for (let j = 0; j < 14; j++) { const m = (lo + hi) / 2; if (over(m) > -0.006) lo = m; else hi = m; }
    n = lo; over(n);
  }
  legs();
  log?.(`на боку: крен ${b.roll.toFixed(1)}°, спина вбок ${b.spine.side_bend[0].toFixed(1)}°, шея вбок ${n.toFixed(1)}° на сустав, таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_l'))} | ${xyz(b.joint('upper_arm_r'))}, рука: ошибка ${r.error.toFixed(1)}, ${b.text('l')}`);
  log?.('   ' + floorText(b));
  return r;
}

/**
 * Лечь на бок и опереться на левое предплечье: локоть под плечом, предплечье смотрит вперёд, таз на коврике, корпус приподнят.
 */
export function lieOnElbow(b, { legs = () => {}, lean = 0, tilt = 8, spine = 1, neck = 1, out = 15 } = {}, log) {
  dress(b, { fingers: FIST }, ['l']);
  b.yaw = -90; b.roll = 80; b.pitch = lean;
  b.neck = { flexion: neck };
  Object.assign(b.arm.l, { protraction: 2, elevation: -2 }); Object.assign(b.arm.r, { protraction: 0, elevation: 0 });
  const hip = hipOf(b), dir = V(-Math.cos(rad(out)), 0, Math.sin(rad(out))), E = V(0, F + 0.043, 0.4), W = V(0, F + 0.036, 0);
  b.hipsAt(V(X0, F + 0.17, 0));
  let r;
  for (let i = 0; i < 7; i++) {
    legs();
    const s = minimize([b.roll, b.shift.y * 100, b.spine.side_bend?.[0] ?? -5], ([roll, y, k]) => {
      b.roll = roll; b.shift.y = y / 100; b.spine = { flexion: spine, side_bend: [k, k, k * 0.9, k * 0.7, k * 0.4] };
      const w = b.world();
      return [(b.gap(hip, Y, F, w) + 0.02) * 1000, (b.joint('upper_arm_l', w).y - E.y - UPPER * 0.995) * 1000, (roll - 90 + tilt) * 0.8, (k + 5) * 1.2];
    }, [[55, 100], [-100, 100], [-14, 4]], { h: 1e-2, iters: 25 });
    b.roll = s.x[0]; b.shift.y = s.x[1] / 100;
    b.neck = { flexion: neck, side_bend: -s.x[2] * 0.35 };
    b.hipsAt(b.hips().setX(X0).setZ(0));
    const sh = b.joint('upper_arm_l');
    E.x = sh.x; E.z = sh.z + UPPER * 0.0999;
    const y = W.y; W.copy(E).addScaledVector(dir, Math.sqrt(FORE ** 2 - (E.y - y) ** 2)).setY(y);
    if (!i) b.aimAt('l', W, V(1, -1, 0), -10);
    r = forearm(b, 'l', { elbow: E, wrist: W, turn: -100 }, { iters: 120 });
    const w = b.world();
    E.y -= lowest(b, armPart(b, 'l'), w) - F + 0.005; W.y -= lowest(b, handPart(b, 'l'), w) - F + 0.002;
  }
  legs();
  log?.(`на предплечье: крен таза ${b.roll.toFixed(1)}°, спина вбок ${b.spine.side_bend.map((v) => v.toFixed(1)).join(' ')}°, таз ${xyz(b.hips())}, плечи ${xyz(b.joint('upper_arm_l'))} | ${xyz(b.joint('upper_arm_r'))}, локоть ${xyz(E)}, рука: ошибка ${r.error.toFixed(1)}, ${b.text('l')}`);
  log?.('   ' + floorText(b));
  return { ...r, E, W };
}

/** Верхняя ладонь стоит на коврике перед грудью: ahead — на сколько м впереди плеча, low — на сколько ниже его, к тазу. Возвращает put(). */
export function palmAhead(b, { ahead = 0.27, low = 0.1, dir = V(-0.75, 0, 0.7), pole = V(0.3, 0.6, -1), wrist = -46, spread = 4 } = {}, log) {
  const H = openHand(b.fig, { spread }), s = b.joint('upper_arm_r'), p = V(s.x - ahead, F + H.lift - 0.002, s.z - low), q = H.turn(Y, dir);
  dress(b, H, ['r']);
  b.aimAt('r', p, pole, -100);
  b.arm.r.hand = wrist;
  const put = (iters = 30) => planted(b, 'r', { p, q, pole, wrist }, { iters }), r = put(200);
  log?.(`верхняя ладонь: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text('r')}, локоть ${xyz(b.joint('forearm_r'))}`);
  return put;
}

const PARTS = { таз: /^pelvis/, рёбра: /^(spine|scapula|clavicle)/, голова: /^(head|neck)/, ...Object.fromEntries(SIDES.flatMap((s) => [['бедро', 'thigh'], ['голень', 'shin'], ['стопа', 'foot|toes'], ['плечо', 'upper_arm'], ['предплечье', 'forearm|radius'], ['кисть', 'hand|index_0\\d|middle_0\\d|ring_0\\d|little_0\\d|thumb_0\\d']].map(([n, j]) => [`${n} ${s}`, new RegExp(`^(${j})(_ease\\d)?_${s}$`)]))) };
/** Самая низкая точка каждой части тела, мм от верха коврика. */
export const floorText = (b, w = b.world()) => Object.entries(PARTS).map(([n, re]) => [n, b.gap(b.patch('side ' + n, re), Y, F, w) * 1000]).filter(([, v]) => v < 60).map(([n, v]) => `${n} ${v.toFixed(0)}`).join(', ');
export const partOf = (b, n) => b.patch('side ' + n, PARTS[n]);
export { Y, SIDES, V, cm, deg, lerp, rad, root, spin, xyz, lowest };

/** Самый малый зазор по высоте между участком сверху и участком под ним, м (минус — один вошёл в другой). */
export function stacked(b, top, low, w = b.world(), cell = 0.01) {
  const A = b.surface(low, w), P = b.surface(top, w), map = new Map(), key = (x, z) => Math.round(x / cell) * 4096 + Math.round(z / cell);
  for (let j = 0; j < A.length; j += 3) { const q = key(A[j], A[j + 2]); if (!(map.get(q) > A[j + 1])) map.set(q, A[j + 1]); }
  let g = Infinity;
  for (let j = 0; j < P.length; j += 3) { const h = map.get(key(P[j], P[j + 2])); if (h !== undefined) g = Math.min(g, P[j + 1] - h); }
  return g;
}

/**
 * «Ракушка»: стопы лежат одна на другой, верхнее колено поднимается вокруг линии «таз — голеностоп».
 * open(φ) — поставить верхнюю ногу с коленом, поднятым на φ °; нижняя (legDown) уже лежит. roll — какую долю поворота голени повторяет стопа.
 */
export function shellLeg(b, { roll = 0.4, foot = 0, press = 0.003 } = {}) {
  const feet = [partOf(b, 'стопа r'), partOf(b, 'стопа l')], q = (m) => new THREE.Quaternion().setFromRotationMatrix(m);
  const at0 = b.joint('foot_l').add(V(0.004, 0.08, 0)), way = [];
  // сомкнутые стопы — отражение друг друга: подошвы рядом, внутренние края вместе
  const side = spin(Y, b.yaw).multiply(spin(V(0, 0, 1), -90)), flat = side.clone().multiply(flipQ(side.clone().invert().multiply(q(b.world()[b.id('foot_l')]))));
  let shift = null; // насколько голень сама повернула бы стопу в сомкнутом положении
  const set = (phi, y) => {
    const h = b.joint('thigh_r'), p = at0.clone().setY(y), d = p.clone().sub(h).normalize(), pole = FRONT.clone().addScaledVector(d, d.x).normalize().applyAxisAngle(d, rad(phi));
    if (pole.y < 0 && phi > 0) pole.copy(FRONT).addScaledVector(d, d.x).normalize().applyAxisAngle(d, -rad(phi));
    const r = leg(b, 'r', { p, pole, foot }), w = b.world(), own = q(w[b.id('foot_r')]);
    shift ??= own.clone().invert().multiply(flat);
    own.multiply(shift);
    b.leg.r.foot = { quat: q(w[b.id('shin_r')]).invert().multiply(flat.clone().slerp(own, roll)) };
    return r;
  };
  const rest = (phi) => { let y = at0.y; for (let i = 0; i < 5; i++) { set(phi, y); y -= stacked(b, ...feet) + press; } return y; };
  set(0, at0.y);
  const N = 6, max = 60;
  for (let i = 0; i <= N; i++) way.push(rest((i / N) * max));
  return (phi) => { const x = Math.min(N - 1e-6, (phi / max) * N), i = Math.floor(x), t = x - i, [a, c, d, e] = [way[Math.max(0, i - 1)], way[i], way[i + 1], way[Math.min(N, i + 2)]]; return set(phi, c + 0.5 * t * (d - a + t * (2 * a - 5 * c + 4 * d - e + t * (3 * (c - d) + e - a)))); };
}

/** Верхняя ладонь лежит на боку таза, большой палец сзади. Возвращает put(). */
export function palmOnHip(b, { up = 0.08, pole = V(-0.5, 0.2, -1), wrist = -30 } = {}, log) {
  const m = b.world()[b.id('pelvis')], stand = b.fig.pose({}).world, h = b.fig.joint(stand, 'thigh_r'), inv = stand[b.id('pelvis')].clone().invert();
  const p = V(h.x - 0.065, h.y + up, h.z).applyMatrix4(inv).applyMatrix4(m), dir = (x, y, z) => V(x, y, z).transformDirection(inv).transformDirection(m), side = pole.clone().transformDirection(inv).transformDirection(m);
  b.setArm('r', { flexion: 0, abduction: 40, rotation: 0, elbow: 80, supination: -80 });
  const held = lay(b, 'r', { host: /^(pelvis|spine|thigh(_ease\d)?_r)/, hold: 'pelvis', to: p, n: dir(-1, 0.25, 0), dir: dir(0.1, -0.6, 0.8), thumb: [-5, 35, 5], flex: [12, 18], pole: side, wrist }, log);
  return (iters = 30) => touch(b, 'r', held, { pole: side, iters, wrist });
}
