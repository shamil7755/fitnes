// Неподвижные картинки: тяги в наклоне и на блоках, пуловеры, повороты грудного отдела.
import { V, deg, lerp, rad, round } from './lib/kit.mjs';
import { SITTING } from './pec-deck.mjs';
import { Body, SIDES, Y, Z, along, at, cm, elbowTo, facing, flip, flipQ } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { kneeling, onBench, sit, square, stand } from './lib/base.mjs';
import { barEnd, shortest, wheelOf } from './lib/cable.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL, dumbbells, elbows } from './lib/elbow.mjs';
import { cup, dress, openHand, planted } from './lib/hands.mjs';
import { OVER } from './lib/hang.mjs';
import { axisOf, curve, press, row, trunk } from './lib/row.mjs';
import { onToes } from './lib/pushups.mjs';
import { onKnees, tiptoe } from './lib/prone.mjs';
import { root } from './lib/solve.mjs';
import { allFours, elbowBack, kneel, palmDown, shape, shinDown, touches } from './lib/yoga-floor.mjs';
import { behindEars } from './lib/supine.mjs';
import { lowest } from './lib/stretch-pose.mjs';
import { lay, touch } from './lib/stretch-touch.mjs';
import { ONE } from './lib/still.mjs';
import { FLAT, LYING } from './bench-press.mjs';
import { LATS, R, WHEEL, across, bent, chestOn, grab, lift, only, rests, seated, toWheel } from './lib/still-rows.mjs';

const held = (fig, log, r, slant) => ({ ...gripFor(fig, r, slant, log), slant });
const BELL = 0.0165;
const BACK = V(0, 0, -1), DOWN = Y.clone().negate();
/** Правая рука тянет снаряд из-под плеча к поясу: x — где рукоять, k — место вдоль корпуса (0 — плечи, 1 — таз). */
function toHip(b, log, { x, k = 0.72, up = 0, fwd = 0.05, ...how }) {
  const T = axisOf(b), c = T.point(k), sh = b.joint('upper_arm_r'), near = V(x, c.y + up, c.z + fwd), low = V(x, 0.42, sh.z);
  return row(b, log, {
    far: low, out: DOWN, path: (v, far) => ({ p: curve(far, V(x, lerp(far.y, near.y, 0.55), sh.z - 0.02), near, v), axis: V(0.08, 0.24 * v, -1).normalize() }), twist: 0, wrist: [0, 0],
    pole: [V(-0.15, 0, -1), V(-0.2, 1, -0.3)], protraction: [10, -14], rhythm: ONE, grips: 'r', ...how,
  });
}

/** Планка на двух снарядах высотой y: левая рука стоит на своём, правая подтянула второй к боку. */
function renegade(fig, log, { r, y, kg, gear }) {
  const b = new Body(fig, held(fig, log, r, 6)), legs = onToes(b, { floor: 0, x: 0.2, sole: [62, 62] });
  b.spine = { flexion: [-1, -2, -1, 0, 1] }; b.neck = { flexion: -5 };
  Object.assign(b.arm.l, { protraction: 8, elevation: -4 });
  const high = root((v) => { legs.put(1, v); return (b.joint('upper_arm_l').y - y - 0.567) * 100; }, 72, 70, 1e-4);
  legs.put(1, high);
  // ноги шире таза: тело чуть подаётся к стопам, чтобы они остались на полу
  const toe = tiptoe(fig, { x: 0.2 }), a = b.joint('foot_r').sub(b.joint('thigh_r')).setX(0).normalize();
  b.shift.addScaledVector(a, 0.0085);
  const leg = b.legTo('r', { ...toe.on(62), pole: DOWN });
  b.mirror('r', ['leg']);
  const s = b.joint('upper_arm_l');
  log(`планка: наклон ${high.toFixed(1)}°, плечо ${s.toArray().map(cm).join(' ')}, не достаёт ${leg.miss.toFixed(0)} мм`);
  grab(b, 'l', V(s.x - 0.005, y, s.z), BACK, V(0.35, 0, -1), { lim: { elbow: [-4, 150] } }, log);
  return toHip(b, log, { one: true, grips: 'rl', x: -0.25, k: 0.56, fwd: 0.02, up: 0.02, levels: { ...only({ ...LATS, trapezius_middle: 0.6 }), abs: 0.5, obliques: 0.45, 'triceps@l': 0.35 }, gear: (frames) => gear(b, frames) });
}

/** Правое колено на коврике, левая стопа впереди: корпус стоит прямо. lean — наклон корпуса, thigh — опорное бедро от отвеса, °. */
const MAT = { kind: 'mat', width: 0.66, length: 1.5, thick: 0.012, z: 0 };
function halfKneel(b, log, { lean = 0, thigh = 4, spine = [0, -1, -1, 0, 0], neck = -1 } = {}) {
  const { fig } = b, foot = kneeling(fig, 27), knee = V(-0.09, MAT.thick + 0.05, -0.22), ankle = V(-0.095, MAT.thick - 0.002 - lowest(fig, foot), knee.z - 0.3985), a = rad(thigh);
  b.pitch = lean; b.spine = { ...b.spine, flexion: spine }; b.neck = { ...b.neck, flexion: neck };
  for (let i = 0; i < 3; i++) b.shift.add(V(knee.x + 0.004, knee.y + 0.4223 * Math.cos(a), knee.z + 0.4223 * Math.sin(a)).sub(b.joint('thigh_r')));
  const l = [b.legTo('r', { p: ankle, q: foot, pole: V(0, -1, 0.3) }), b.step('l', { x: 0.12, z: 0.27, y: MAT.thick, yaw: 4 })];
  log(`на колене: колени ${l.map((k) => k.knee.toFixed(0)).join(' и ')}°, не достаёт ${l.map((k) => k.miss.toFixed(0)).join(' ')} мм, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
}
/** Левая ладонь лежит на своём бедре, поднятом вперёд. */
function onKneeUp(b, log) {
  const to = b.joint('thigh_l').lerp(b.joint('shin_l'), 0.55).add(V(0, 0.07, 0)), pole = V(0.8, 0.1, -0.7);
  touch(b, 'l', lay(b, 'l', { host: /^(thigh|shin|pelvis)(_ease\d)?_?(l|$)/, hold: 'thigh_l', to, n: V(0.1, 1, 0), dir: V(-0.35, 0, 1), thumb: [0, 30, 8], flex: [14, 20], pole, wrist: -30 }, log), { pole, iters: 60, wrist: -30 });
}

/** Наклонная скамья, на которую ложатся грудью; носки упираются в пол по бокам от сиденья. */
function prone(b, log, bench, { over, spine = [0, -1, -1, -1, 0], neck = [-6, -6, -6], half = 0.33 }) {
  const a = rad(bench.tilt), edge = V(0, bench.top, 0).add(V(0, Math.sin(a), Math.cos(a)).multiplyScalar(bench.back)), C = chestOn(b, { edge, slope: bench.tilt, width: bench.width, length: bench.back }, { over, spine, neck }, log);
  const toes = (z) => b.steps({ x: half, z, yaw: 8, heel: 42 })[0], h = b.hips().z;
  let far = h - 0.8, z = h - 0.1;
  for (let i = 0; i < 24; i++) { const m = (far + z) / 2, l = toes(m); if (l.miss < 0.01 && l.knee > 5) z = m; else far = m; }
  const leg = toes(z);
  log(`носки z ${cm(z)}, колени ${leg.knee.toFixed(0)}°, не достаёт ${leg.miss.toFixed(0)} мм`);
  return { ...C, edge };
}
const BENCH = { top: 0.41, width: 0.26, thick: 0.07, tilt: 46, back: 0.78, seat: 0.32, rise: 4 };

export const moves = {
  // Две гири: правая у пояса, левая висит на прямой руке
  's18': (fig, log) => {
    const b = bent(new Body(fig, held(fig, log, BELL, 6)), log, { feet: { x: 0.15, z: 0, yaw: 12 }, hip: 0.77, lean: 62 });
    Object.assign(b.arm.l, { protraction: 8, elevation: 2 });
    const s = b.joint('upper_arm_l');
    grab(b, 'l', V(s.x + 0.015, s.y - 0.572, s.z), BACK, V(0.3, 0, -1), {}, log);
    return toHip(b, log, { one: true, grips: 'rl', x: -0.31, k: 0.62, up: 0.02, levels: only({ ...LATS, erector_spinae: 0.4 }), gear: () => [{ kind: 'rowbells' }] });
  },

  // Широкий гриф, почти прямые руки: середина пути, гриф на уровне груди
  's801': (fig, log) => {
    const b = stand(new Body(fig, { slant: 10 }), { feet: { x: 0.125, z: 0, yaw: 8 }, hip: 0.855, lean: 30, spine: [0, 0, -1, -1, 0], neck: [-6, -6, -6] }, log), C = { kind: 'column', z: 1.02, pulley: 1.98, hold: 'bar', r: R, width: 1.06 };
    const a = rad(72), u = V(-0.42, -Math.cos(a), Math.sin(a)).normalize();
    return elbows(fig, log, {
      b, rhythm: ONE, levels: { ...LATS, biceps_brachii_long: 0, biceps_brachii_short: 0, brachialis: 0, triceps_long: 0.4 }, grips: 'r',
      arm: () => ({ u, m: square(u, V(0, Math.sin(a), Math.cos(a))), bend: 15, twist: -90, axis: OVER, half: 0.43, wrist: -4 }),
      gear: (body, frames) => [{ ...C, rope: shortest(C, frames.map((f) => barEnd(C, body.hand('r', f.world).hold))) }],
    });
  },

  // Поперёк скамьи, руки чуть согнуты: гантель на полпути над лицом
  's912': (fig, log) => {
    const top = 0.43, b = new Body(fig), C = cup(fig, { spread: 0, curl: [0, 26, 18] }, log);
    dress(b, C);
    onBench(b, { bench: { top, width: 0.29 }, sink: { hips: 0.03, back: 0.012, head: 0, foot: 0.002 }, spine: [-2, -3, -3, -2, 0], feet: { x: 0.17, z: 0.83, yaw: 12 } }, log);
    b.neck.flexion = -6;
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 0, elevation: 6 });
    const up = rad(52), u = V(-0.04, Math.sin(up), -Math.cos(up)).normalize(), bend = 24, tip = rad(30), w = V(0, Math.cos(tip), -Math.sin(tip)), back = V(0, -Math.sin(tip), -Math.cos(tip));
    b.aim('r', { u, m: square(u, V(0.35, 0, -1)), bend, twist: -80 });
    const pose = () => {
      const { q, from } = C.place(w, back);
      const r = b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), u, 40), h.a.elbow - bend, (h.wrist.x - from.x) * 1000, facing(h.m, q, 10)], { stiff: 0.1, lim: { hand: [-105, 60] } });
      const tilt = b.plant('r', q);
      b.mirror('r', ['arm']);
      return { tracks: { bell: C.track(b.hand('r').wrist.sub(from), w) }, r, tilt };
    };
    const { r, tilt } = pose();
    log(`ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${tilt.toFixed(0)}°, ${b.text()}`);
    return cycle(b, log, {
      rhythm: ONE, pose, levels: { latissimus_dorsi: 1, teres_major: 0.8, pectoralis_major_sternocostal: 0.6, pectoralis_major_abdominal: 0.6, triceps_long: 0.45 },
      gear: () => [{ kind: 'dumbbell', kg: 16, r: KNURL }, { kind: 'bench', top, width: 0.29, length: 1.2, thick: 0.075, from: -0.6, alone: true, at: [0, 0.03, 90] }],
    });
  },

  // Штанга за головой: плечи почти вдоль скамьи, локти согнуты, предплечья опущены
  's76': (fig, log) => {
    const b = new Body(fig, held(fig, log, 0.014, 12)), bench = { ...FLAT, from: -0.29 };
    onBench(b, { bench, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log);
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 0, elevation: 10 });
    const up = rad(22), u = V(-0.1, Math.sin(up), -Math.cos(up)).normalize(), half = 0.2;
    return elbows(fig, log, {
      b, rhythm: ONE, arm: () => ({ u, m: square(u, V(0, -1, -0.2)), bend: 62, twist: -90, axis: OVER, half, wrist: -10 }),
      track: ({ hold }) => ({ bar: [round(hold.y), round(hold.z)] }),
      levels: { latissimus_dorsi: 1, teres_major: 0.8, pectoralis_major_sternocostal: 0.6, pectoralis_major_abdominal: 0.6, triceps_long: 0.5 },
      gear: () => [{ kind: 'barbell', plates: [10] }, { kind: 'bench', ...bench, alone: true }],
    });
  },

  // Стоя рядом с грифом, закреплённым на полу: правая рука тянет его за конец к боку
  's504': (fig, log) => {
    const b = bent(new Body(fig, held(fig, log, R, 6)), log, { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.8, lean: 54, share: 0.2 });
    rests(b, log);
    const T = axisOf(b), c = T.point(0.62), x = -0.275, hold = 1.58, y0 = 0.055, a1 = Math.asin((c.y - y0) / hold), z0 = c.z + 0.22 - hold * Math.cos(a1);
    let a0 = rad(13);
    const on = (a) => V(x, y0 + hold * Math.sin(a), z0 + hold * Math.cos(a)), angle = (v) => lerp(a0, a1, v);
    return row(b, log, {
      one: true, grips: 'r', further: (d) => { a0 -= d / hold; }, out: DOWN, path: (v) => ({ p: on(angle(v)), axis: V(0, -Math.sin(angle(v)), -Math.cos(angle(v))) }), twist: 0, wrist: [0, 0],
      pole: [V(-0.3, 0, -1), V(-0.3, 1, -1)], protraction: [10, -14], rhythm: ONE, levels: only({ ...LATS, erector_spinae: 0.4 }),
      track: (_, v) => ({ lever: round(angle(v), 1e5) }), gear: () => [{ kind: 'rowmine', x, y: y0, z: round(z0), plates: [15, 10] }],
    });
  },

  // Ладони друг к другу на широкой рукояти с параллельными хватами
  's1349': (fig, log) => {
    const b = new Body(fig, held(fig, log, R, 6)), half = 0.27, { bend, ...G } = seated(b, log, { lean: -14, pulley: 0.22 }), body = (u) => lift(b, u), wheel = V(0, ...G.pulley);
    body(1);
    const T = axisOf(b), end = press(b, trunk(b), T.point(0.1).addScaledVector(T.front, 0.3), T.front.clone().negate(), 0.1), near = V(-half, end.y, end.z);
    body(0);
    const axis = (p) => { const d = toWheel(wheel, V(0, p.y, p.z)); return V(0, -d.z, d.y).addScaledVector(d, -0.62).normalize(); };
    return row(b, log, {
      far: V(-half, 1.6, 0.16), out: Y, body, path: (v, far) => { const p = curve(far, V(-half, lerp(far.y, near.y, 0.6), Math.max(far.z, near.z) + 0.06), near, v); return { p, axis: axis(p) }; }, twist: 0, wrist: [0, 0],
      pole: [V(-0.8, 0, 1), V(-0.5, -1, 0.1)], protraction: [6, -14], elevation: [8, -8], rhythm: ONE, levels: LATS, grips: 'r',
      gear: (frames) => [{ ...G, kind: 'rowneutral', half, rope: round(Math.min(...frames.map((f) => { const { hold } = b.hand('r', f.world); return Math.hypot(wheel.y - hold.y, wheel.z + WHEEL - hold.z) - 0.2; }))) }],
    });
  },

  // Прямой хват уже плеч: локти идут вниз вдоль боков, гриф у верха груди
  's911': (fig, log) => {
    const b = new Body(fig, held(fig, log, R, 16)), half = 0.17, G = seated(b, log, { lean: -20 }), body = (u) => lift(b, u);
    body(1);
    const T = axisOf(b), end = press(b, trunk(b), T.point(0.12).addScaledVector(T.front, 0.3), T.front.clone().negate(), 0.02), near = V(-half, end.y, end.z);
    body(0);
    return row(b, log, {
      far: V(-half, 1.6, 0.1), out: Y, body, path: (v, far) => ({ p: curve(far, V(-half, lerp(far.y, near.y, 0.6), Math.max(far.z, near.z) + 0.06), near, v), axis: OVER }), twist: 0, wrist: [0, -6],
      pole: [V(-0.7, 0, 0.7), V(-0.6, -1, 0.1)], protraction: [5, -12], elevation: [8, -8], rhythm: ONE, levels: LATS,
      track: (_, v, p) => ({ bar: [round(p.y), round(p.z)] }), gear: (_, tracks) => [{ ...G, rope: round(Math.min(...tracks.bar.map(([y, z]) => Math.hypot(G.pulley[0] - y, G.pulley[1] - z)))) }],
    });
  },

  // Глубокий наклон в широкой стойке: левая рука опирается на гантель на полу, правая тянет вторую к поясу
  's1343': (fig, log) => {
    const b = bent(new Body(fig, held(fig, log, KNURL, 6)), log, { feet: { x: 0.27, z: 0, yaw: 28 }, hip: 0.535, lean: 74, neck: [-12, -12, -12], share: 0.2, high: 0.4, spine: [1, 1, 0, -1, -1] });
    Object.assign(b.arm.l, { protraction: 12, elevation: 2 });
    const s = b.joint('upper_arm_l'), y = 0.072;
    log(`плечо над полом ${cm(s.y)}, руке нужно ${cm(s.y - y)}`);
    grab(b, 'l', V(0.1, y, s.z + 0.02), BACK, V(0.5, 0, -1), { lim: { elbow: [-4, 150] } }, log);
    return toHip(b, log, { one: true, grips: 'rl', x: -0.295, k: 0.44, up: 0.03, levels: only({ ...LATS, erector_spinae: 0.4 }), gear: (frames) => dumbbells(20, { spinL: b.upright('l', frames[0].world) })(b, frames) });
  },

  // Одна гиря у пояса, свободная рука опирается на бедро
  's499': (fig, log) => {
    const b = bent(new Body(fig, held(fig, log, BELL, 6)), log, { feet: { x: 0.15, z: 0, yaw: 12 }, hip: 0.79, lean: 54, share: 0.2 });
    rests(b, log);
    return toHip(b, log, { one: true, x: -0.3, k: 0.63, up: 0.01, levels: only({ ...LATS, erector_spinae: 0.4 }), gear: () => [{ kind: 'rowbells', only: 'r' }] });
  },

  // Корпус почти параллелен полу, обе гантели у боков, ладони друг к другу
  's85': (fig, log) => {
    const b = bent(new Body(fig, held(fig, log, KNURL, 6)), log, { feet: { x: 0.14, z: 0, yaw: 10 }, hip: 0.78, lean: 66, neck: [-10, -10, -10] });
    return toHip(b, log, { x: -0.27, k: 0.62, levels: { ...LATS, erector_spinae: 0.4 }, gear: (frames) => dumbbells(16)(b, frames) });
  },

  // Планка на гирях, правая подтянута к боку
  's19': (fig, log) => renegade(fig, log, { r: BELL, y: 0.246, gear: () => [{ kind: 'rowbells' }] }),
  // То же на гантелях: руки ниже, корпус ближе к полу
  's1001': (fig, log) => renegade(fig, log, { r: KNURL, y: 0.066, gear: (b, frames) => dumbbells(16, { spinL: b.upright('l', frames[0].world) })(b, frames) }),

  // Грудью на наклонной скамье лицом к блоку: гриф подтянут к верху груди, локти в стороны
  's1174': (fig, log) => {
    const b = new Body(fig, held(fig, log, R, 12)), bench = { ...BENCH, tilt: 44 }, { n, d, edge } = prone(b, log, bench, { over: 0.11 });
    const sh = b.joint('upper_arm_r'), half = 0.27, C = { kind: 'column', z: edge.z + 1.05, pulley: 0.35, hold: 'bar', r: R, width: 0.74 }, c = edge.clone().addScaledVector(d, 0.075).addScaledVector(n, -0.16), p = V(-half, c.y, c.z);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -12, elevation: -2 });
    log(`плечо ${sh.toArray().map(cm).join(' ')}, гриф ${c.toArray().map(cm).join(' ')}`);
    grab(b, 'r', p, OVER, V(-1, 0.5, -0.5), { twist: -80 }, log);
    b.mirror('r', ['arm']);
    return cycle(b, log, { rhythm: ONE, grips: 'r', pose: () => ({ at: { r: p } }), levels: { ...LATS, rhomboids: 0.65, trapezius_middle: 0.65, deltoid_posterior: 0.6 }, gear: (frames) => [{ ...C, rope: shortest(C, frames.map((f) => barEnd(C, b.hand('r', f.world).hold))) }, { ...bench, kind: 'curlincline', z: 0, turned: true }] });
  },

  // Грудью на наклонной скамье: гантели у пояса, ладони друг к другу
  's959': (fig, log) => {
    const b = new Body(fig, held(fig, log, KNURL, 6));
    prone(b, log, BENCH, { over: 0.02 });
    return toHip(b, log, { x: -0.255, k: 0.58, fwd: 0.06, levels: LATS, gear: (frames) => [...dumbbells(12)(b, frames), { ...BENCH, kind: 'curlincline', z: 0, turned: true }] });
  },

  // На коленях у верхнего блока: канат подтянут к верху груди, локти разведены
  's401': (fig, log) => {
    const F = 0.012, slant = 12, C = { kind: 'column', z: 0.98, pulley: 1.98, hold: 'rope', r: R }, b = new Body(fig, held(fig, log, R, slant)), long = 0.26, K = onKnees(b, { floor: F });
    b.pitch = -8; b.spine = { flexion: [0, -1, -2, -2, -1] }; b.neck = { flexion: 0 };
    K.set(0);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -14, elevation: -4 });
    const strand = ({ hold, dir }) => { const from = hold.clone().addScaledVector(dir, -0.05), mid = V(0, from.y, from.z), d = wheelOf(C).sub(mid).normalize(), knot = mid.addScaledVector(d, Math.sqrt(Math.max(0.0009, long * long - from.x * from.x))); return { from, knot, end: knot.clone().addScaledVector(d, 0.09), d: knot.clone().sub(from).normalize() }; };
    const kink = (h) => deg(Math.acos(Math.max(-1, Math.min(1, -strand(h).d.dot(h.dir)))));
    const s = b.joint('upper_arm_r'), P = V(-0.17, s.y - 0.03, s.z + 0.2), pole = V(-1, -0.95, -0.3);
    b.aimAt('r', P.clone().add(V(-0.05, -0.05, -0.04)), pole, 0);
    let e;
    for (let i = 0; i < 4; i++) e = b.reach('r', (h) => [at(h.hold, P, 2000), kink(h) * 0.5, elbowTo(h, pole, 160)], { iters: 150, stiff: 2, lim: { hand: [-35, 35] } });
    b.mirror('r', ['arm']);
    log(`излом каната ${kink(b.hand('r')).toFixed(0)}°, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
    return cycle(b, log, { rhythm: ONE, grips: 'r', pose: () => ({ at: { r: P } }), levels: { ...LATS, deltoid_posterior: 0.6, rhomboids: 0.6 }, gear: (frames) => [{ ...C, rope: shortest(C, frames.map((f) => strand(b.hand('r', f.world)).end)) }, { kind: 'mat', width: 0.6, length: 0.84, thick: F, z: -0.2 }] });
  },

  // На правом колене у верхнего блока: одиночная рукоять у плеча, ладонь развёрнута к себе
  's404': (fig, log) => {
    const b = new Body(fig, held(fig, log, R, 10)), C = { z: 0.95, pulley: 1.98, r: R }, wheel = wheelOf(C);
    halfKneel(b, log, { lean: -4 });
    onKneeUp(b, log);
    const sh = b.joint('upper_arm_r'), near = V(sh.x - 0.03, sh.y - 0.05, sh.z + 0.15);
    return row(b, log, {
      one: true, grips: 'r', straight: 13, far: V(sh.x + 0.03, sh.y + 0.45, sh.z + 0.35), out: V(0, 0.75, 0.6).normalize(), twist: 0, wrist: [0, 0],
      path: (v, far) => { const p = curve(far, V(lerp(far.x, near.x, 0.6), lerp(far.y, near.y, 0.55), Math.max(far.z, near.z) - 0.02), near, v), a = rad(lerp(10, 105, v)); return { p, axis: across(V(-Math.cos(a), 0, Math.sin(a)), toWheel(wheel, p), 0.1 * v) }; },
      pole: [V(-1, -0.6, 0.05), V(-0.35, -1, -0.1)], protraction: [6, -12], elevation: [10, -8], rhythm: ONE, levels: only(LATS),
      gear: (frames) => [{ ...C, kind: 'lowrow', rope: shortest(C, frames.map((f) => { const { hold } = b.hand('r', f.world); return hold.addScaledVector(toWheel(wheel, hold), 0.253); })) }, { ...MAT, length: 1.2, z: -0.08 }],
    });
  },

  // Сидя на полу: лента огибает стопы, кулаки у нижних рёбер
  's1655': (fig, log) => {
    const b = new Body(fig, held(fig, log, 0.012, 6)), M = { ...MAT, z: 0.36, length: 1.6 }, tip = 78, feet = { x: 0.1, z: 0.865, y: 0.06, yaw: 4, tip }, foot = b.patch('foot', /^(foot|toes)_r/);
    for (let i = 0; i < 4; i++) { sit(b, { top: M.thick, z: 0, lean: -4, spine: [2, 1, -1, -2, 0], neck: 1, feet, seat: [-0.25, 0.25], sink: 0.008 }, i > 2 ? log : null); feet.y -= b.gap(foot, Y, M.thick - 0.003); }
    b.steps(feet);
    const t = rad(tip), n = V(0, -Math.cos(t), Math.sin(t)), len = V(0, Math.sin(t), Math.cos(t)), A = b.joint('foot_r'), P = b.surface(foot);
    let sole = -Infinity; for (let i = 0; i < P.length; i += 3) sole = Math.max(sole, V(P[i], P[i + 1], P[i + 2]).sub(A).dot(n));
    const mid = A.clone().addScaledVector(len, 0.075).addScaledVector(n, sole + 0.004), stop = (x) => ({ at: [x, round(mid.y), round(mid.z)], half: 0.052 });
    const T = axisOf(b), c = T.point(0.62), near = V(-0.215, c.y, c.z + 0.1), sh = b.joint('upper_arm_r');
    const over = [{ fist: 'r' }, stop(A.x), stop(-A.x), { fist: 'l' }];
    return row(b, log, {
      far: V(-0.19, sh.y - 0.2, sh.z + 0.54), out: V(0, -0.35, 1).normalize(), path: (v, far) => ({ p: curve(far, far.clone().lerp(near, 0.5), near, v), axis: V(0, -1, -0.36).normalize() }), twist: 0, wrist: [0, 0],
      pole: [V(-0.4, -1, 0), V(-0.3, -0.5, -1)], protraction: [14, -16], elevation: [2, -4], rhythm: ONE, levels: LATS, grips: 'r',
      gear: () => [M, { kind: 'band', over, width: 0.045, thick: 0.0045, rest: 1.35 }],
    });
  },

  // На четвереньках: правая рука за головой, локоть и грудь повёрнуты к потолку
  's1136': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), base = 0.485, flat = { spine: [1, 1, 0, -1, -1], neck: [-3, -3, -3], protraction: 4, elevation: -2 };
    dress(b, H);
    const palm = palmDown(H, { x: 0.15, z: base / 2, yaw: 4 }), spot = shinDown(fig, { x: 0.1, z: -base / 2 });
    shape(b, flat); b.pitch = 90; b.hipsAt(V(0, 0.47, -base / 2)); b.aimAt('r', palm.p, elbowBack(90), -80);
    allFours(b, { palm, spot, bend: 3, times: 4 });
    b.pitch -= 10;
    b.spine.rotation = [-4, -7, -10, -11, -9]; b.neck.rotation = [-8, -8, -8];
    b.hipsAt(V(0, spot.K.y + 0.4215, spot.K.z + 0.01));
    const l = SIDES.map((s) => kneel(b, s, spot));
    Object.assign(b.arm.r, { protraction: -14, elevation: 0 }); Object.assign(b.arm.l, { protraction: 12, elevation: -2 });
    const ears = behindEars(b, {}, log), [r] = ears.put(['r'], { pole: V(-1, 0.25, -0.15), iters: 150 });
    b.fingers.l = H.fingers;
    b.aimAt('l', flip(palm.p), flip(elbowBack(90)), -80);
    const held2 = planted(b, 'l', { p: flip(palm.p), q: flipQ(palm.q), pole: V(0.4, 0, -1), lim: { elbow: [-6, 150] } }, { iters: 150 });
    log(`колени мимо ${l.map((k) => k.off.toFixed(1)).join(' ')} мм; рука у головы: мимо ${r.off.toFixed(1)} мм, довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}; опора: ошибка ${held2.error.toFixed(1)}, довёрнута ${held2.tilt.toFixed(0)}°, ${b.text('l')}`);
    touches(b, log, 'итог');
    return cycle(b, log, { rhythm: ONE, pose: () => ({}), levels: { obliques: 0.8, erector_spinae: 0.7, rhomboids: 0.6, trapezius_middle: 0.6, latissimus_dorsi: 0.4 }, gear: () => [{ kind: 'mat', width: 0.64, length: 1.73, thick: 0.01, z: -0.12 }] });
  },

  // На правом колене боком к стене: левая рука раскрыта в сторону и назад, грудь и взгляд идут за ней
  's1499': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 2, curl: [8, 10, 8] });
    dress(b, H);
    b.spine = { rotation: [4, 7, 9, 10, 8] }; b.neck = { rotation: [7, 8, 9] };
    halfKneel(b, log, { lean: 0, thigh: 2 });
    Object.assign(b.arm.l, { protraction: -16, elevation: 0 }); Object.assign(b.arm.r, { protraction: 8, elevation: 0 });
    b.aim('r', { u: V(0.03, 0.02, 1), m: V(-0.15, 1, 0), bend: 10, twist: 8 });
    b.aim('l', { u: V(0.8, 0.06, -0.6), m: V(-0.3, 0.6, 0.3), bend: 14, twist: 60 });
    log(`${b.text()}; ${b.text('l')}; кисть ${b.joint('hand_l').toArray().map(cm).join(' ')}`);
    return cycle(b, log, { rhythm: ONE, pose: () => ({}), levels: { 'pectoralis_major_sternocostal@l': 1, 'pectoralis_major_clavicular@l': 0.8, 'deltoid_anterior@l': 0.6, obliques: 0.6, erector_spinae: 0.5, rhomboids: 0.5 }, gear: () => [MAT, { kind: 'wall', x: -0.4, z: 0.05, turn: 90, width: 1.7, height: 1.75 }] });
  },

  // Сидя грудью к подушке: рукояти на рычагах, подвешенных сверху, груз — стопка плиток
  's1459': (fig, log) => {
    const G = { kind: 'rowseat', seat: 0.47, pad: [0, 0, 0], half: 0.25, hand: [0, 0], axle: [1.62, 0.6], r: 0.016 }, b = new Body(fig, held(fig, log, G.r, 6));
    sit(b, { top: G.seat, z: 0, lean: 4, spine: [0, 0, -1, -2, -1], neck: [-1, -1, -1], feet: { x: 0.21, z: 0.3, yaw: 14 }, seat: [-0.2, 0.12] }, log);
    const T = axisOf(b), yp = T.s.y - 0.16, P = b.surface(b.patch('chest', /^(spine|clavicle|pelvis)/, (p, n) => n[2] > 0.3 && Math.abs(p[0]) < 0.11));
    let front = -Infinity; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - yp) < 0.12) front = Math.max(front, P[i + 2]);
    G.pad = [round(yp), round(front - 0.012), 0.26];
    const c = T.point(0.52), sh = b.joint('upper_arm_r'), near = V(-G.half, c.y, c.z + 0.11);
    G.hand = [round(near.y), round(near.z)];
    return row(b, log, {
      far: V(-G.half, sh.y - 0.12, sh.z + 0.54), out: Z, path: (v, far) => ({ p: curve(far, far.clone().lerp(near, 0.5), near, v), axis: V(0, -1, -0.36).normalize() }), twist: 0, wrist: [0, 0],
      pole: [V(-0.8, -1, 0), V(-0.55, -0.5, -1)], protraction: [12, -16], elevation: [2, -4], rhythm: ONE, levels: { ...LATS, rhomboids: 0.6, trapezius_middle: 0.6 }, gear: () => [G],
    });
  },

  // Сидя, бёдра под валиками: рукояти рычагов опущены к верху груди, блины с другой стороны осей поднялись
  's1652': (fig, log) => {
    const G = { kind: 'rowlever', seat: 0.45, roller: [0, 0], half: 0.35, tilt: 12, hand: [0, 0], axle: [1.42, 0.92], r: 0.016, plates: [15, 10] }, b = new Body(fig, held(fig, log, G.r, 14));
    G.roller = seated(b, log, { lean: -10 }).roller;
    lift(b, 1);
    const T = axisOf(b), end = press(b, trunk(b), T.point(0.04).addScaledVector(T.front, 0.3), T.front.clone().negate(), 0.05), near = V(-G.half, end.y, end.z), t = rad(G.tilt), axis = V(-Math.cos(t), -Math.sin(t), 0);
    G.hand = [round(near.y), round(near.z)];
    return row(b, log, {
      far: V(-G.half, 1.6, 0.12), out: Y, body: (u) => lift(b, u), path: (v, far) => ({ p: curve(far, V(-G.half, lerp(far.y, near.y, 0.6), Math.max(far.z, near.z) + 0.04), near, v), axis }), twist: 0, wrist: [0, -6],
      pole: [V(-1, 0, 0.2), V(-0.5, -1, -0.15)], protraction: [4, -14], elevation: [8, -8], rhythm: ONE, levels: LATS, gear: () => [G],
    });
  },

  // Сидя в тренажёре: локти на подушках рычага, кисти на перекладине, руки идут сверху вперёд и вниз
  's1263': (fig, log) => {
    const seat = { top: 0.45, width: 0.3, thick: 0.07, tilt: 84, back: 0.72, seat: 0.34, rise: 0 }, b = new Body(fig, held(fig, log, 0.0145, 14));
    onBench(b, { bench: seat, sink: SITTING.sink, spine: SITTING.spine, head: -3, feet: { x: 0.17, z: 0.47, yaw: 9 } }, log);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: 4 });
    const a = rad(28), u = V(-0.02, Math.sin(a), Math.cos(a)).normalize(), half = 0.125;
    return elbows(fig, log, {
      b, rhythm: ONE, arm: () => ({ u, m: square(u, V(0, 1, -0.2)), bend: 78, twist: -90, axis: OVER, half, wrist: -6 }), levels: { latissimus_dorsi: 1, teres_major: 0.85, pectoralis_major_abdominal: 0.5, pectoralis_major_sternocostal: 0.4, triceps_long: 0.45 },
      gear: (body, frames) => { const w = frames[0].world, h = body.hand('r', w), e = h.elbow, s = h.shoulder, up = e.clone().sub(s).setX(0).normalize(); return [{ kind: 'rowpullover', seat: { ...seat, top: seat.top - 0.009, z: round(body.hinge) }, axle: [round(s.y), round(s.z)], elbow: [round(-e.x), round(e.y), round(e.z)], dir: [round(up.y), round(up.z)], hand: [round(h.hold.y), round(h.hold.z)], r: 0.0145 }]; },
    });
  },
};
