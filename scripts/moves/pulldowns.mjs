// Тяги на блоке: верхний блок (обратный хват, V-рукоять, за голову, одной рукой), нижний блок (широкий гриф, одна рука), канат прямыми руками, рычажная тяга.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, Y, cm, toLine } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { sit, square, stand } from './lib/base.mjs';
import { barEnd, shortest, wheelOf } from './lib/cable.mjs';
import { elbows } from './lib/elbow.mjs';
import { OVER, UNDER } from './lib/hang.mjs';
import { axisOf, curve, press, row, trunk } from './lib/row.mjs';
import { lay, touch } from './lib/stretch-touch.mjs';

const PULL = [{ id: 'up', dur: 1.3 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.35 }];
/** Цикл начинается у корпуса: это кадр для картинки. */
const FROM_TOP = [PULL[1], PULL[2], PULL[3], PULL[0]];
const LATS = { latissimus_dorsi: 1, teres_major: 0.85, rhomboids: 0.45, trapezius_middle: 0.45, trapezius_lower: 0.5, deltoid_posterior: 0.4, biceps_brachii_long: 0.45, biceps_brachii_short: 0.45, brachialis: 0.45 };
const ONE = Object.fromEntries(Object.entries(LATS).map(([k, v]) => [`${k}@r`, v]));
const R = 0.0145, WHEEL = 0.045;
/** Карабин одиночной рукояти: на столько дальше неё по тросу (gear/pulldowns.ts). */
const ONE_END = 0.253;

/** Сесть у верхнего блока: бёдра под валиками, корпус отклонён на lean. at — таз от середины сиденья (вбок). */
function seated(b, log, { lean, spine = [1, 1, 1, 0, 0], neck = [2, 2, 2], feet = { x: 0.17, z: 0.41, yaw: 10 }, pulley = 0.13, high = 2.02, side = 0 }) {
  const G = { kind: 'latpull', seat: 0.45, pulley: [high, pulley], roller: [0, 0], bend: [0.35, 16], r: R };
  sit(b, { top: G.seat, z: 0, lean, spine, neck, feet, seat: [-0.2, 0.11] }, log);
  if (side) { b.shift.x += side; b.steps(feet); }
  // валики лежат на бёдрах у самых коленей
  const thigh = b.surface(b.patch('thighs', /^(thigh|shin)/)), zr = b.joint('shin_r').z - 0.1;
  let yr = 0.9; for (let i = 0; i < 30; i++) yr -= toLine(thigh, V(-0.25, yr, zr), V(0.25, yr, zr)).gap - 0.05;
  G.roller = [round(yr), round(zr)];
  return G;
}
/** Грудь поднимается, когда рукоять подходит к ней. */
const lift = (b, u) => { b.spine.flexion = [lerp(1, 0, u), lerp(1, -1, u), lerp(1, -3, u), lerp(0, -3, u), lerp(0, -1, u)]; };
/** Куда тянет трос в точке p. */
const toWheel = (w, p) => w.clone().sub(p).normalize();
/** Направление рукояти a поперёк троса d; tilt — насколько конец у мизинца отклонён от ролика. */
const across = (a, d, tilt = 0) => a.clone().addScaledVector(d, -a.dot(d)).normalize().addScaledVector(d, -tilt).normalize();
/** Ближе всего рукоять подходит к голове: сколько см от грифа и от троса до кожи. */
const headroom = (b, log, G) => ({ frames, extra }) => {
  const part = b.patch('skull', /^(head|neck)/);
  let bar = Infinity, rope = Infinity;
  frames.forEach((f, i) => { const [y, z] = extra.bar[i], P = b.surface(part, f.world); bar = Math.min(bar, toLine(P, V(-0.3, y, z), V(0.3, y, z)).gap - R); rope = Math.min(rope, toLine(P, V(0, y, z), V(0, ...G.pulley)).gap - 0.012); });
  log(`до головы: гриф ${cm(bar)} см, трос ${cm(rope)} см`);
};
/** Длина троса верхнего блока до карабинов ends. */
const ropeTo = (G, ends) => { const w = V(0, G.pulley[0], G.pulley[1] + WHEEL); return round(Math.min(...ends.map((p) => Math.sqrt(p.distanceToSquared(w) - WHEEL ** 2)))); };
const barRope = (G, tracks) => round(Math.min(...tracks.bar.map(([y, z]) => Math.hypot(G.pulley[0] - y, G.pulley[1] - z))));

/** Свободная левая ладонь лежит на своём бедре: k — место от таза (0) до колена (1). */
function rests(b, k, log) {
  const pole = V(0.7, -0.1, -1), h = b.joint('thigh_l'), to = h.lerp(b.joint('shin_l'), k).add(V(0.01, 0.07, 0));
  touch(b, 'l', lay(b, 'l', { host: /^(thigh|shin|pelvis)(_ease\d)?_?(l|$)/, hold: 'thigh_l', to, n: V(0.1, 1, 0), dir: V(-0.3, 0, 1), thumb: [0, 30, 8], flex: [14, 20], pole, wrist: -30 }, log), { pole, wrist: -30, iters: 60 });
}

/** Нижний блок: те же стойка и скамья, что у обычной тяги сидя. */
const LOW = { kind: 'column', z: 1.38, pulley: 0.62, r: R }, SEAT = { kind: 'rowbench', top: 0.42, z: 0, plate: [0.215, 0.8, 62], to: LOW.z };
const PEDAL = { x: 0.13, z: SEAT.plate[1], y: SEAT.plate[0], yaw: 6, tip: SEAT.plate[2] };
/** Корпус у нижнего блока: в начале наклонён вперёд на lean[0], в конце — на lean[1]. */
function rower(b, log, lean, last = [0, 0, -2, -3, 0]) {
  sit(b, { top: SEAT.top, z: 0, lean: 0, spine: [1, 1, 0, 0, 0], neck: 0, feet: PEDAL, seat: [-0.25, 0.2] }, log);
  const hip = b.hips();
  return (u) => { b.pitch = lerp(lean[0], lean[1], u); b.spine.flexion = [1, 2, 2, 1, 0].map((v, i) => lerp(v, last[i], u)); b.neck.flexion = lerp(-2, 1, u); b.hipsAt(hip); b.steps(PEDAL); };
}

export const moves = {
  // Ладони к себе, хват уже плеч: локти идут вперёд и вниз, близко к бокам
  'reverse-pulldown': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, R, 18, log), slant: 18 }), half = 0.175, G = seated(b, log, { lean: -18 }), body = (u) => lift(b, u);
    body(1);
    const T = axisOf(b), end = press(b, trunk(b), T.point(0.08).addScaledVector(T.front, 0.3), T.front.clone().negate(), 0.02), near = V(-half, end.y, end.z);
    body(0);
    return row(b, log, {
      far: V(-half, 1.6, 0.1), out: Y, body, path: (v, far) => ({ p: curve(far, V(-half, lerp(far.y, near.y, 0.6), Math.max(far.z, near.z) + 0.06), near, v), axis: UNDER }), twist: 85, wrist: [0, 0],
      pole: [V(-0.15, 0, 1), V(-0.2, -1, 0.1)], protraction: [5, -14], elevation: [8, -8], rhythm: tempo(FROM_TOP), levels: { ...LATS, biceps_brachii_long: 0.65, biceps_brachii_short: 0.65 },
      track: (_, v, p) => ({ bar: [round(p.y), round(p.z)] }), gear: (_, tracks) => [{ ...G, rope: barRope(G, tracks) }], near: headroom(b, log, G),
    });
  },

  // Ладони друг к другу на узкой V-рукояти: она идёт перед лицом к верху груди
  'v-bar-pulldown': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, R, 6, log), slant: 6 }), half = 0.062, { bend, ...G } = seated(b, log, { lean: -15, pulley: 0.24 }), body = (u) => lift(b, u), wheel = V(0, ...G.pulley);
    body(1);
    // ручки стоят вдоль груди: ближний конец не доходит до неё на 2 см
    const T = axisOf(b), end = press(b, trunk(b), T.point(0.12).addScaledVector(T.front, 0.3), T.front.clone().negate(), 0.095), near = V(-half, end.y, end.z);
    body(0);
    const axis = (p) => { const d = toWheel(wheel, V(0, p.y, p.z)); return V(0, -d.z, d.y).addScaledVector(d, -0.2).normalize(); };
    return row(b, log, {
      far: V(-half, 1.6, 0.16), out: Y, body, path: (v, far) => { const p = curve(far, V(-half, lerp(far.y, near.y, 0.6), Math.max(far.z, near.z) + 0.06), near, v); return { p, axis: axis(p) }; }, twist: 0, wrist: [0, 0],
      pole: [V(-0.5, 0, 1), V(-0.45, -1, 0)], protraction: [6, -14], elevation: [8, -8], rhythm: tempo(FROM_TOP), levels: LATS, grips: 'r',
      gear: (frames) => [{ ...G, kind: 'pulldown', hold: 'v', half, rope: ropeTo(G, frames.map((f) => { const { hold } = b.hand('r', f.world), c = V(0, hold.y, hold.z); return c.addScaledVector(toWheel(wheel, c), 0.2); })) }],
    });
  },

  // Корпус и голова чуть наклонены вперёд: гриф опускается за головой только до уровня ушей
  'behind-neck-pulldown': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, R, 14, log), slant: 14 }), half = 0.47, G = seated(b, log, { lean: 9, spine: [0, -1, -1, 0, 0], neck: [8, 8, 6], pulley: -0.06 });
    const body = (u) => { b.spine.flexion = [0, lerp(-1, -2, u), lerp(-1, -2, u), lerp(0, -1, u), 0]; };
    const slope = rad(G.bend[1]), drop = (half - G.bend[0]) * Math.tan(slope), grip = (c) => { const d = V(0, G.pulley[0] - c.y, G.pulley[1] - c.z).normalize(); return { p: V(-half, c.y, c.z).addScaledVector(d, -drop), axis: V(-Math.cos(slope), 0, 0).addScaledVector(d, -Math.sin(slope)), c }; };
    body(1);
    // внизу гриф не доходит до затылка на 2 см
    const s = axisOf(b).s, end = press(b, b.patch('skull', /^(head|neck)/), V(0, s.y + 0.16, s.z - 0.3), V(0, 0, 1), R + 0.02, 0.08), near = V(0, end.y, end.z);
    log(`гриф внизу ${cm(end.y)} ${cm(end.z)}, плечи ${cm(s.y)} ${cm(s.z)}`);
    body(0);
    return row(b, log, {
      far: V(0, 1.6, near.z + 0.02), out: Y, body, path: (v, far) => grip(curve(far, V(0, lerp(far.y, near.y, 0.5), near.z), near, v)), twist: 0, wrist: [0, -4],
      pole: [V(-1, 0, 0), V(-0.6, -1, -0.12)], protraction: [0, -14], elevation: [8, -6], rhythm: tempo(FROM_TOP), levels: LATS,
      track: (_, v, p, { c }) => ({ bar: [round(c.y), round(c.z)] }), gear: (_, tracks) => [{ ...G, rope: barRope(G, tracks) }], near: headroom(b, log, G),
    });
  },

  // Работает правая рука: вверху ладонь смотрит вперёд, внизу локоть прижат к боку, а ладонь повёрнута к голове. Левая лежит на бедре
  'one-arm-pulldown': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, R, 10, log), slant: 10 }), side = 0.03, { bend, ...G } = seated(b, log, { lean: -8, side, pulley: 0.2, high: 2.2, feet: { r: { x: 0.19, z: 0.41, yaw: 12 }, l: { x: 0.2, z: 0.41, yaw: 10 } } }), wheel = V(0, ...G.pulley);
    rests(b, 0.3, log);
    const sh = b.joint('upper_arm_r'), near = V(sh.x - 0.05, sh.y + 0.0, sh.z + 0.12);
    return row(b, log, {
      one: true, grips: 'r', straight: 13, far: V(sh.x + 0.04, 1.6, 0.1), out: Y, twist: 0, wrist: [0, 0],
      path: (v, far) => { const p = curve(far, V(lerp(far.x, near.x, 0.7), lerp(far.y, near.y, 0.55), Math.max(far.z, near.z) + 0.03), near, v), a = rad(lerp(8, 45, v)); return { p, axis: across(V(-Math.cos(a), 0, Math.sin(a)), toWheel(wheel, p), 0.22 * v) }; },
      pole: [V(-1, 0, 0.05), V(-0.5, -1, 0.12)], protraction: [4, -12], elevation: [10, -8], rhythm: tempo(FROM_TOP), levels: ONE,
      gear: (frames) => [{ ...G, kind: 'pulldown', hold: 'one', rope: ropeTo(G, frames.map((f) => { const { hold } = b.hand('r', f.world); return hold.addScaledVector(toWheel(wheel, hold), ONE_END); })) }],
    });
  },

  // Почти прямые руки ведут канат по дуге к бёдрам, внизу его концы расходятся
  'rope-straight-arm-pulldown': (fig, log) => {
    const slant = 6, b = stand(new Body(fig, { ...gripFor(fig, R, slant, log), slant }), { feet: { x: 0.125, z: 0, yaw: 8 }, hip: 0.86, lean: 26, spine: [0, 0, -1, -1, 0], neck: [-5, -5, -5] }, log);
    const C = { kind: 'column', z: 1.12, pulley: 1.98, hold: 'rope', r: R }, long = 0.26;
    const knot = ({ hold, dir }) => { const out = hold.clone().addScaledVector(dir, -0.05), mid = V(0, out.y, out.z), d = wheelOf(C).sub(mid).normalize(); return mid.addScaledVector(d, Math.sqrt(Math.max(0.0009, long * long - out.x * out.x)) + 0.09); };
    return elbows(fig, log, {
      b, grips: 'r', rhythm: tempo([PULL[3], { id: 'up', dur: 1.6 }, PULL[1], { id: 'down', dur: 2.2 }]), levels: { ...LATS, biceps_brachii_long: 0, biceps_brachii_short: 0, brachialis: 0, triceps_long: 0.4 },
      arm: (k) => { const a = rad(lerp(104, -10, k)), u = V(lerp(0.13, -0.14, k), -Math.cos(a), Math.sin(a)).normalize(); return { u, m: square(u, V(0, Math.sin(a), Math.cos(a))), bend: lerp(15, 11, k), twist: lerp(-8, -20, k), wrist: 0 }; },
      gear: (body, frames) => [{ ...C, rope: shortest(C, frames.map((f) => knot(body.hand('r', f.world)))) }],
    });
  },

  // Широкий гриф сверху: локти идут в стороны и назад, гриф — к верху живота
  'wide-cable-row': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, R, 12, log), slant: 12 }), C = { ...LOW, hold: 'bar', width: 0.98 }, half = 0.37, body = rower(b, log, [12, -5]);
    body(1);
    const T = axisOf(b), end = press(b, trunk(b), T.point(0.52).addScaledVector(T.front, 0.3), T.front.clone().negate(), 0.02), near = V(-half, end.y, end.z);
    body(0);
    const sh = b.joint('upper_arm_r');
    return row(b, log, {
      far: V(-half, sh.y - 0.18, sh.z + 0.5), out: V(0, -0.35, 1).normalize(), body, path: (v, far) => ({ p: curve(far, far.clone().lerp(near, 0.5).add(V(0, 0.01, 0)), near, v), axis: OVER }), twist: -90, wrist: [0, 0],
      pole: [V(-1, -0.3, 0), V(-0.8, -0.25, -1)], protraction: [14, -16], elevation: [2, -4], rhythm: tempo(FROM_TOP), levels: { ...LATS, rhomboids: 0.65, trapezius_middle: 0.65, deltoid_posterior: 0.6 }, grips: 'r',
      gear: (frames) => [{ ...C, rope: shortest(C, frames.map((f) => barEnd(C, b.hand('r', f.world).hold))) }, SEAT],
    });
  },

  // Работает правая рука: в начале ладонь вниз, у живота — к корпусу. Корпус не двигается, левая рука на бедре
  'one-arm-cable-row': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, R, 8, log), slant: 8 }), C = { ...LOW }, wheel = wheelOf(C);
    rower(b, log, [2, 2], [1, 0, -1, -2, 0])(1);
    rests(b, 0.55, log);
    const T = axisOf(b), sh = b.joint('upper_arm_r'), c = T.point(0.6), near = V(sh.x - 0.02, c.y, c.z + 0.1);
    return row(b, log, {
      one: true, grips: 'r', far: V(sh.x + 0.05, sh.y - 0.2, sh.z + 0.54), out: V(0, -0.35, 1).normalize(), twist: -70, wrist: [0, 0],
      path: (v, far) => { const p = curve(far, far.clone().lerp(near, 0.5), near, v), a = rad(lerp(12, 84, v)); return { p, axis: across(V(-Math.cos(a), -Math.sin(a), 0), toWheel(wheel, p), 0.16 * v) }; },
      pole: [V(-0.6, -1, 0), V(-0.25, -1, -1)], protraction: [16, -16], elevation: [2, -4], rhythm: tempo(FROM_TOP), levels: ONE,
      gear: (frames) => [{ ...C, kind: 'lowrow', rope: shortest(C, frames.map((f) => { const { hold } = b.hand('r', f.world); return hold.addScaledVector(toWheel(wheel, hold), ONE_END); })) }, SEAT],
    });
  },

  // Грудь упирается в подушку, каждая рукоять на своём рычаге: блины впереди поднимаются, когда рукояти идут к поясу
  'lever-row': (fig, log) => {
    const G = { kind: 'leverrow', seat: 0.47, axle: [0.27, 0.33], arm: 0.75, half: 0.215, tip: 13, r: 0.016, plates: [15, 10], pad: [0, 0, 0], from: 0 };
    const b = new Body(fig, { ...gripFor(fig, G.r, 6, log), slant: 6 });
    sit(b, { top: G.seat, z: 0, lean: 4, spine: [0, 0, 0, -1, -1], neck: [-1, -1, -1], feet: { x: 0.21, z: 0.27, yaw: 14 }, seat: [-0.2, 0.12] }, log);
    // подушка прижата к груди: нижний край выше живота, верхний ниже ключиц
    const T = axisOf(b), yp = T.s.y - 0.16, chest = b.patch('chest', /^(spine|clavicle|pelvis)/, (p, n) => n[2] > 0.3 && Math.abs(p[0]) < 0.11), P = b.surface(chest);
    let front = -Infinity; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - yp) < 0.12) front = Math.max(front, P[i + 2]);
    G.pad = [round(yp), round(front - 0.012), 0.26];
    const on = (a) => V(-G.half, G.axle[0] + G.arm * Math.cos(a), G.axle[1] + G.arm * Math.sin(a)), dir = (a) => { const t = a + rad(G.tip); return V(0, -Math.cos(t), -Math.sin(t)); };
    let a0 = rad(12); const a1 = rad(-17), angle = (v) => lerp(a0, a1, v);
    log(`подушка ${G.pad.map(cm).join(' ')}, рукояти у корпуса ${on(a1).toArray().map(cm).join(' ')}`);
    const res = row(b, log, {
      straight: 13, further: (d) => { a0 += d / G.arm; }, out: V(0, 0, 1), path: (v) => ({ p: on(angle(v)), axis: dir(angle(v)) }), twist: 0, wrist: [0, 0],
      pole: [V(-0.8, -1, 0), V(-0.6, -0.5, -1)], protraction: [12, -16], elevation: [2, -4], rhythm: tempo(FROM_TOP), levels: { ...LATS, rhomboids: 0.6, trapezius_middle: 0.6 },
      track: (_, v) => ({ lever: round(angle(v), 1e5) }), gear: () => [Object.assign(G, { from: round(a0, 1e5) })],
    });
    log(`рычаги: от ${deg(a0).toFixed(1)}° до ${deg(a1).toFixed(1)}°`);
    return res;
  },
};
