// Тяги верхнего блока: гриф сидя у тренажёра, скамья перед стойкой, одиночная рукоять на коленях и на полу, канат.
import { V, deg, lerp, rad, round, tempo } from './kit.mjs';
import { Body, Y, cm, toLine } from './body.mjs';
import { gripFor } from './grip.mjs';
import { kneeling, onBench, sit } from './base.mjs';
import { barEnd, shortest, vEnd, wheelOf } from './cable.mjs';
import { axisOf, curve, press, row, trunk } from './row.mjs';
import { lay, touch } from './stretch-touch.mjs';

export const R = 0.0145;
const WHEEL = 0.045, BEND = [0.35, 16];
/** Повтор начинается у корпуса: это кадр для картинки. up, top, down, touch — длительность отрезков, с. */
export const fromTop = ({ up = 1.3, top = 0.4, down = 2.0, touch: low = 0.35 } = {}) => tempo([{ id: 'top', dur: top }, { id: 'down', dur: down }, { id: 'touch', dur: low }, { id: 'up', dur: up }]);
export const LATS = { latissimus_dorsi: 1, teres_major: 0.85, rhomboids: 0.45, trapezius_middle: 0.45, trapezius_lower: 0.5, deltoid_posterior: 0.45, biceps_brachii_long: 0.45, biceps_brachii_short: 0.45, brachialis: 0.45 };
/** Главную работу делят широчайшие и бицепс. */
export const ARMS = { latissimus_dorsi: 0.85, teres_major: 0.7, biceps_brachii_long: 1, biceps_brachii_short: 1, brachialis: 0.85, brachioradialis: 0.35, rhomboids: 0.4, trapezius_middle: 0.4, trapezius_lower: 0.45, deltoid_posterior: 0.4 };
export const right = (levels) => Object.fromEntries(Object.entries(levels).map(([k, v]) => [`${k}@r`, v]));
export const held = (fig, log, r, slant) => ({ ...gripFor(fig, r, slant, log), slant });
export const toWheel = (w, p) => w.clone().sub(p).normalize();
/** Направление рукояти a поперёк троса d; tilt — насколько конец у мизинца отклонён от ролика. */
export const across = (a, d, tilt = 0) => a.clone().addScaledVector(d, -a.dot(d)).normalize().addScaledVector(d, -tilt).normalize();

/** Грудь поднимается навстречу рукояти: k — насколько, 1 — как у обычной тяги верхнего блока. */
export const chestUp = (k = 1, from = [1, 1, 1, 0, 0]) => (b, u) => { const to = [0, -1, -3, -3, -1]; b.spine.flexion = from.map((v, i) => lerp(v, v + (to[i] - [1, 1, 1, 0, 0][i]) * k, u)); };

/** Сесть у верхнего блока лицом к нему: бёдра под валиками, корпус отклонён на lean. */
export function atMachine(b, log, { lean, spine = [1, 1, 1, 0, 0], neck = [2, 2, 2], feet = { x: 0.17, z: 0.41, yaw: 10 }, pulley = 0.13, high = 2.02, knee = 'r' }) {
  const G = { kind: 'latpull', seat: 0.45, pulley: [high, pulley], roller: [0, 0], bend: BEND, r: R };
  sit(b, { top: G.seat, z: 0, lean, spine, neck, feet, seat: [-0.2, 0.11] }, log);
  const thigh = b.surface(knee === 'r' ? b.patch('thighs', /^(thigh|shin)/) : b.patch('thigh_' + knee, new RegExp(`^(thigh|shin)(_ease\\d)?_${knee}`))), zr = b.joint('shin_' + knee).z - 0.1;
  let yr = 0.9; for (let i = 0; i < 30; i++) yr -= toLine(thigh, V(-0.25, yr, zr), V(0.25, yr, zr)).gap - 0.05;
  G.roller = [round(yr), round(zr)];
  return G;
}

/** Ближе всего рукоять и трос подходят к голове, см. */
export const headroom = (b, log, ends) => ({ frames, extra }) => {
  const part = b.patch('skull', /^(head|neck)/);
  let bar = Infinity, rope = Infinity, when = 0;
  frames.forEach((f, i) => {
    const P = b.surface(part, f.world), { a, c, to } = ends(f, i, extra), g = toLine(P, a, c).gap - R;
    if (g < bar) { bar = g; when = f.t; }
    rope = Math.min(rope, toLine(P, a.clone().add(c).multiplyScalar(0.5), to).gap - 0.012);
  });
  log(`до головы: рукоять ${cm(bar)} см (${when.toFixed(2)} с), трос ${cm(rope)} см`);
};

/** Часы: какое сейчас время повтора. Нужны позе, которая зависит не только от доли пути (дыхание во время удержания). */
export function clock(rhythm) { const c = { ...rhythm, t: 0, u: (t, s) => { c.t = t; return rhythm.u(t, s); } }; return c; }

/**
 * Прямой гриф, тяга сидя у тренажёра. half — кисть от середины грифа (дальше 35 см гриф загнут вниз), axis — направление рукояти, lean — наклон корпуса.
 * place — где гриф останавливается: доля пути от плеч к тазу, gap — сколько от его оси до кожи; mid — [на какой доле высоты, на сколько вперёд] выгнут путь.
 * from — над каким местом (z) гриф в начале, plumb — он идёт строго по отвесу под роликом. body(b, u) — что делает корпус; rock — [вверху, внизу]: на сколько ° меняется наклон.
 */
export function barDown(fig, log, { slant = 14, half, axis, lean, spine, neck, feet, pulley, high, place = 0.08, gap = 0.02, mid = [0.6, 0.06], from = 0.1, plumb = false, twist = 0, wrist = [0, 0], pole, protraction = [5, -14], elevation = [8, -8], body = chestUp(), rock = null, straight, rhythm = fromTop(), levels = LATS, lim }) {
  const b = new Body(fig, held(fig, log, R, slant)), G = atMachine(b, log, { lean, spine, neck, feet, pulley, high }), hip = b.hips(), f = feet ?? { x: 0.17, z: 0.41, yaw: 10 };
  const pose = (u) => { body?.(b, u); if (rock) { const turn = lerp(rock[0], rock[1], u); b.pitch = lean + turn; b.hipsAt(hip.clone().setY(hip.y + turn * 0.0004)); b.steps(f); } };
  const slope = half > BEND[0] ? rad(BEND[1]) : 0, drop = Math.max(0, half - BEND[0]) * Math.tan(slope);
  // середина грифа c → кисть: концы широкого грифа загнуты вниз от ролика
  const grip = (c) => { const d = V(0, G.pulley[0] - c.y, G.pulley[1] - c.z).normalize(); return { p: V(-half, c.y, c.z).addScaledVector(d, -drop), axis: axis.clone().multiplyScalar(Math.cos(slope)).addScaledVector(d, -Math.sin(slope)), c }; };
  pose(1);
  const T = axisOf(b), end = press(b, trunk(b), T.point(place).addScaledVector(T.front, 0.3), T.front.clone().negate(), gap), near = V(0, end.y, plumb ? G.pulley[1] : end.z);
  log(`гриф внизу ${cm(near.y)} ${cm(near.z)} (вплотную к груди ${cm(end.z)}), плечи ${cm(T.s.y)} ${cm(T.s.z)}, валики ${G.roller.map(cm).join(' ')}`);
  pose(0);
  const start = V(0, 1.6, plumb ? near.z : from);
  return row(b, log, {
    far: start, out: Y, body: pose, straight, twist, wrist, pole, protraction, elevation, rhythm, levels, lim,
    path: (v, far) => grip(plumb ? far.clone().lerp(near, v) : curve(far, V(0, lerp(far.y, near.y, mid[0]), Math.max(far.z, near.z) + mid[1]), near, v)),
    track: (_, v, p, { c }) => ({ bar: [round(c.y), round(c.z)] }),
    gear: (_, tracks) => [{ ...G, rope: round(Math.min(...tracks.bar.map(([y, z]) => Math.hypot(G.pulley[0] - y, G.pulley[1] - z)))) }],
    near: headroom(b, log, (_, i, { bar }) => { const [y, z] = bar[i]; return { a: V(-0.3, y, z), c: V(0.3, y, z), to: V(0, ...G.pulley) }; }),
  });
}

/**
 * Скамья с наклонной спинкой перед блочной стойкой: сидят лицом к стойке, спина прижата. bench — размеры скамьи, C — стойка (z — от плеч), feet — стопы от сгиба скамьи.
 * Рукоять идёт от вытянутых рук к груди по кривой; axis(p, ролик) — её направление.
 */
export function onIncline(fig, log, { hold, bench, C, feet, spine, head, half, axis, place, gap, mid = [0.55, 0.03], aim = 0.42, twist, wrist = [0, 0], pole, protraction = [4, -8], elevation = [8, -6], straight, rhythm, levels, lim }) {
  const b = onBench(new Body(fig, hold), { bench, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.018 }, spine, head, feet }, log), wheel = wheelOf(C), T = axisOf(b);
  const end = press(b, trunk(b), T.point(place).addScaledVector(T.front, 0.3), T.front.clone().negate(), gap), near = V(-half, end.y, end.z), sh = b.joint('upper_arm_r'), out = toWheel(wheel, V(0, sh.y, sh.z));
  const far = V(-half, sh.y, sh.z).addScaledVector(out, aim);
  log(`рукоять у груди ${cm(near.y)} ${cm(near.z)}, трос от отвеса ${deg(Math.atan2(wheel.z - near.z, wheel.y - near.y)).toFixed(0)}°, сгиб скамьи ${cm(b.hinge)}`);
  const last = C.hold === 'v' ? vEnd : (c, h) => barEnd(c, h.hold);
  return row(b, log, {
    far, out, twist, wrist, pole, protraction, elevation, straight, rhythm, levels, lim, grips: 'r',
    path: (v, from) => { const p = curve(from, V(-half, lerp(from.y, near.y, mid[0]), lerp(from.z, near.z, mid[0]) + mid[1]), near, v); return { p, axis: axis(p, wheel) }; },
    gear: (frames) => [{ ...C, rope: shortest(C, frames.map((f) => last(C, b.hand('r', f.world)))) }, { ...bench, kind: 'curlincline', z: round(b.hinge) }],
    near: headroom(b, log, (f) => { const { hold: p } = b.hand('r', f.world); return { a: V(-half, p.y, p.z), c: V(half, p.y, p.z), to: wheel }; }),
  });
}

// ---------- параллельные ручки и одиночная рукоять ----------
/** Длина троса верхнего блока до карабинов ends. */
export const ropeTo = (G, ends) => { const w = V(0, G.pulley[0], G.pulley[1] + WHEEL); return round(Math.min(...ends.map((p) => Math.sqrt(p.distanceToSquared(w) - WHEEL ** 2)))); };
/** Карабин рукояти с двумя параллельными ручками: в 20 см от них, поперёк ручек к ролику. */
const barTop = (G, { hold, dir }) => { const c = V(0, hold.y, hold.z), n = dir.clone().setX(0).normalize(), d = V(0, ...G.pulley).sub(c).setX(0); return c.addScaledVector(d.addScaledVector(n, -d.dot(n)).normalize(), 0.2); };

/** Сидя у верхнего блока, две параллельные ручки на грифе: half — от середины до ручки, tilt — конец у мизинца опущен, gap — от середины ручки до груди. */
export function neutralDown(fig, log, { half, lean, tilt, place = 0.1, gap = 0.1, pulley = 0.24, pole = [V(-0.7, 0, 1), V(-0.4, -1, 0.15)], protraction = [6, -14], elevation = [8, -8], rhythm = fromTop(), levels = LATS }) {
  const b = new Body(fig, held(fig, log, R, 6)), { bend, ...G } = atMachine(b, log, { lean, pulley }), wheel = V(0, ...G.pulley), chest = chestUp(), body = (u) => chest(b, u);
  body(1);
  const T = axisOf(b), end = press(b, trunk(b), T.point(place).addScaledVector(T.front, 0.3), T.front.clone().negate(), gap), near = V(-half, end.y, end.z);
  body(0);
  const axis = (p) => { const d = toWheel(wheel, V(0, p.y, p.z)); return V(0, -d.z, d.y).addScaledVector(d, -tilt).normalize(); };
  return row(b, log, {
    far: V(-half, 1.6, 0.16), out: Y, body, twist: 0, pole, protraction, elevation, rhythm, levels, grips: 'r',
    path: (v, far) => { const p = curve(far, V(-half, lerp(far.y, near.y, 0.6), Math.max(far.z, near.z) + 0.06), near, v); return { p, axis: axis(p) }; },
    gear: (frames) => [{ ...G, kind: 'cabneutral', half, rope: ropeTo(G, frames.map((f) => barTop(G, b.hand('r', f.world)))) }],
    near: headroom(b, log, (f) => { const h = b.hand('r', f.world), top = barTop(G, h), c = V(0, h.hold.y, h.hold.z).lerp(top, 0.43); return { a: V(-half - 0.05, c.y, c.z), c: V(half + 0.05, c.y, c.z), to: wheel }; }),
  });
}

/** Карабин одиночной рукояти: на столько дальше неё по тросу (gear/pulldowns.ts). */
export const ONE_END = 0.253;
export const MAT = { kind: 'mat', width: 0.66, length: 1.2, thick: 0.012, z: -0.1 };
const hooks = (b, wheel, frames) => frames.map((f) => { const { hold } = b.hand('r', f.world); return hold.addScaledVector(toWheel(wheel, hold), ONE_END); });
/** Блочная стойка с одиночной рукоятью: C — { z, pulley, r }. */
export const onColumn = (C) => { const wheel = wheelOf(C); return { wheel, gear: (b, frames) => ({ ...C, kind: 'lowrow', rope: shortest(C, hooks(b, wheel, frames)) }) }; };
/** Верхний блок с одиночной рукоятью: G — от atMachine. */
export const onMachine = ({ bend, ...G }) => { const wheel = V(0, ...G.pulley); return { wheel, gear: (b, frames) => ({ ...G, kind: 'pulldown', hold: 'one', rope: ropeTo(G, hooks(b, wheel, frames)) }) }; };

/**
 * Тяга одной правой рукой. S — откуда идёт трос (onColumn, onMachine); near — рукоять у корпуса от плечевого сустава [вбок, вверх, вперёд], м: вбок — минус наружу. В начале рука вытянута вдоль троса.
 * turn — разворот ладони [вытянута, у корпуса]: 0 — вперёд, 90 — к середине тела, 180 — к себе. bow — на сколько путь выгнут [вбок, вперёд]. Направления — в осях человека: если он повёрнут (b.yaw), они повёрнуты вместе с ним.
 */
export function oneArm(b, log, { S, near: n, turn, tilt = 0.1, bow = [0, 0.02], half = 0.55, body, straight = 13, twist = 0, wrist = [0, 0], pole, protraction = [6, -12], elevation = [10, -8], rhythm = fromTop(), levels = right(LATS), gear = [], lim }) {
  const { wheel } = S, own = (v) => v.clone().applyAxisAngle(Y, rad(b.yaw));
  body?.(1);
  const near = b.joint('upper_arm_r').add(own(V(...n)));
  body?.(0);
  const sh = b.joint('upper_arm_r'), out = toWheel(wheel, sh), far = sh.clone().addScaledVector(out, 0.56);
  log(`трос на вытянутой руке ${deg(Math.acos(out.y)).toFixed(0)}° от отвеса, у корпуса ${deg(Math.acos(toWheel(wheel, near).y)).toFixed(0)}°`);
  return row(b, log, {
    one: true, grips: 'r', straight, far, out, body, twist, wrist, pole: pole.map(own), protraction, elevation, rhythm, levels, lim,
    path: (v, from) => { const m = from.clone().lerp(near, half).add(own(V(bow[0], 0, bow[1]))), p = curve(from, m, near, v), a = rad(lerp(turn[0], turn[1], v)); return { p, axis: across(own(V(-Math.cos(a), 0, Math.sin(a))), toWheel(wheel, p), tilt * v) }; },
    gear: (frames) => [S.gear(b, frames), ...gear],
    near: headroom(b, log, (f) => { const { hold } = b.hand('r', f.world), end = hold.clone().addScaledVector(toWheel(wheel, hold), ONE_END); return { a: hold, c: end, to: wheel }; }),
  });
}

/** Боком под углом turn к верхнему блоку: под валиком только левое бедро, правая нога в стороне; тянет правая рука, и трос идёт поперёк тела. */
export function crossBody(fig, log, { turn = 42, lean = -8, feet = { r: { x: 0.47, z: 0.1, yaw: 74 }, l: { x: 0.17, z: 0.41, yaw: 4 } } } = {}) {
  const b = new Body(fig, held(fig, log, R, 10));
  b.yaw = -turn;
  const G = atMachine(b, log, { lean, spine: [1, 1, 0, 0, 0], neck: [1, 1, 1], feet, pulley: 0.26, high: 2.2, knee: 'l' });
  // вверху грудь чуть развёрнута к блоку, внизу — от него
  const pose = (u) => { b.spine.flexion = [1, 1, 0, 0, 0].map((v, i) => lerp(v, [1, 0, -2, -2, -1][i], u)); b.spine.rotation = lerp(2.4, -1, u); b.neck.rotation = lerp(1, 5, u); };
  pose(0.5);
  const hand = onLeg(b, 0.32, log);
  return oneArm(b, log, { S: onMachine(G), near: [-0.06, 0, 0.1], turn: [15, 70], tilt: 0.3, body: (u) => { pose(u); hand(30); }, pole: [V(-1, 0, 0.05), V(-0.45, -1, 0.1)], protraction: [10, -14], elevation: [14, -8], rhythm: fromTop({ up: 1.7, down: 2.2 }) });
}

/** Сидя на коврике, колени согнуты, левая ладонь на колене: вверху плечо поднято и корпус тянется за рукоятью, пауза там дольше. */
export function floorPull(fig, log) {
  const b = new Body(fig, held(fig, log, R, 10)), feet = { x: 0.2, z: 0.57, y: MAT.thick, yaw: 12 }, bow = [[4, 3], [3, 1], [2, -1], [1, -3], [0, -1]];
  sit(b, { top: MAT.thick, z: -0.02, lean: -11, spine: bow.map(([a]) => a), neck: [1, 1, 1], feet, seat: [-0.25, 0.25], sink: 0.01 }, log);
  const pose = (u) => { b.spine.flexion = bow.map(([a, z]) => lerp(a, z, u)); b.spine.side_bend = lerp(2.2, -0.4, u); b.neck.side_bend = lerp(-2, 0, u); };
  pose(0.5);
  const hand = onLeg(b, 0.97, log, { n: V(0.1, 1, 0.1), dir: V(-0.15, -0.25, 1), up: 0.06, wrist: -20 });
  return oneArm(b, log, { S: onColumn({ z: 0.98, pulley: 1.98, r: R }), near: [-0.04, -0.05, 0.14], turn: [15, 75], tilt: 0.2, body: (u) => { pose(u); hand(30); }, pole: [V(-1, 0, 0.05), V(-0.4, -1, -0.1)], protraction: [8, -14], elevation: [18, -8], rhythm: fromTop({ up: 1.5, down: 2.2, touch: 1.1 }), gear: [{ ...MAT, length: 1.5, z: 0.16 }] });
}

/** Правое колено на коврике, левая стопа впереди. knee — где колено [от середины, z], step — левая стопа [от середины, z], thigh — опорное бедро от отвеса, °. */
export function halfKneel(b, log, { lean = 0, thigh = 4, knee = [0.09, -0.22], step = [0.12, 0.27], spine = [0, -1, -1, 0, 0], neck = -1, floor = MAT.thick } = {}) {
  const { fig } = b, foot = kneeling(fig, 27), K = V(-knee[0], floor + 0.05, knee[1]), P = fig.surface(fig.pose({}).world, fig.select(/^(foot|toes)_r/)).P, o = fig.joint(fig.pose({}).world, 'foot_r');
  let low = Infinity; const v = V(0, 0, 0);
  for (let i = 0; i < P.length; i += 3) low = Math.min(low, v.set(P[i], P[i + 1], P[i + 2]).sub(o).applyQuaternion(foot).y);
  const ankle = V(-knee[0] - 0.005, floor - 0.002 - low, K.z - 0.3985), a = rad(thigh);
  b.spine = { ...b.spine, flexion: spine }; b.neck = { ...b.neck, flexion: neck };
  const place = (tilt = lean) => {
    b.pitch = tilt;
    for (let i = 0; i < 3; i++) b.shift.add(V(K.x + 0.004, K.y + 0.4223 * Math.cos(a), K.z + 0.4223 * Math.sin(a)).sub(b.joint('thigh_r')));
    return [b.legTo('r', { p: ankle, q: foot, pole: V(0, -1, 0.3) }), b.step('l', { x: step[0], z: step[1], y: floor, yaw: 4 })];
  };
  const l = place();
  log(`на колене: колени ${l.map((k) => k.knee.toFixed(0)).join(' и ')}°, не достаёт ${l.map((k) => k.miss.toFixed(0)).join(' ')} мм, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
  return place;
}

/** Левая ладонь лежит на своём бедре: k — место от таза (0) до колена (1), up — на сколько кожа выше кости. */
export function onLeg(b, k, log, { n = V(0.1, 1, 0), dir = V(-0.35, 0, 1), pole = V(0.8, 0.1, -0.7), up = 0.07, wrist = -30, thumb = [0, 30, 8] } = {}) {
  const u = n.clone().normalize(), to = b.joint('thigh_l').lerp(b.joint('shin_l'), k).addScaledVector(u, up);
  const put = lay(b, 'l', { host: /^(thigh|shin|pelvis)(_ease\d)?_?(l|$)/, hold: 'thigh_l', to, n: u, dir, thumb, flex: [14, 20], pole, wrist }, log);
  const again = (iters = 60) => touch(b, 'l', put, { pole, iters, wrist });
  again();
  return again;
}
