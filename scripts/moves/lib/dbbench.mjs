// Жим гантелей и гирь, варианты: одной рукой, ноги вверх, на полу с повёрнутым тазом, в мостике, одна гантель в двух ладонях, стоя на верх груди.
// Лёжа плечевые суставы — в z = 0, голова — к −z. Сам жим — lift из barbench.mjs.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { SIDES, X, Y, Z, along, at, cm, elbowTo, facing, spin, taking } from './body.mjs';
import { stand } from './base.mjs';
import { bend, onBlades } from './bridges-floor.mjs';
import { cycle } from './cycle.mjs';
import { cup, dress } from './hands.mjs';
import { lift } from './barbench.mjs';
import { root } from './solve.mjs';
import { loose as hanging } from './skulls.mjs';
import { loose } from './still-chest.mjs';
import { air } from './supine.mjs';
import { footTurn } from './yoga-floor.mjs';
import { bisect } from '../stretch2.mjs';
import { FLAT, LYING } from '../bench-press.mjs';

/** Работает только правая сторона. */
export const right = (levels, more = {}) => ({ ...Object.fromEntries(Object.entries(levels).map(([k, v]) => [`${k}@r`, v])), ...more });
/** Свободная левая рука отведена в сторону и держит равновесие, кисть расслаблена. */
export const aside = (b, { u = V(0.9, -0.2, 0.4), m = V(0.1, 0.35, 1), bend: k = 24, twist = -30 } = {}) => { loose(b, 'l', { u: u.clone().normalize(), m, bend: k, twist }); return b; };

/** Лечь на прямую скамью, прямые ноги подняты вверх: поясница прижата, упереться нечем. */
export function legsHigh(b, { thigh = 82, shin = 86, x = 0.07, point = 14, spine = [0, -2, -3, -3, -1] } = {}, log) {
  b.spine = { ...b.spine, flexion: spine };
  for (let i = 0; i < 4; i++) { b.lie({ top: FLAT.top, width: FLAT.width, sink: LYING.sink }); for (const s of SIDES) air(b, s, { thigh, shin, x, point, out: 0.04, yaw: 5 }); }
  log?.(`ноги вверх: голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, плечи ${cm(b.joint('upper_arm_r').y)} см`);
  return b;
}

// ---------- гиря ----------
/** Радиус шара и расстояние от рукояти до его середины, м — как в src/body/gear/squats2.ts. */
const KETTLE = { 12: [0.088, 0.156], 16: [0.096, 0.166], 20: [0.104, 0.175] };
const turnOf = (x, y) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
/** Гиря в кисти: рукоять лежит в ладони, шар — на предплечье с тыльной стороны. Семь чисел для приложения: середина рукояти и поворот. */
export function bellOn(b, s, kg, sink = 0.003) {
  const [R, D] = KETTLE[kg], h = b.hand(s), out = h.palm.clone().negate(), e = h.elbow.clone().sub(h.hold);
  for (const k of [h.dir, out]) e.addScaledVector(k, -e.dot(k));
  e.normalize();
  const P = b.surface(b.patch('рука с гирей ' + s, new RegExp(`^(hand|forearm|radius|upper_arm)(_ease\\d)?_${s}$`)), h.world), c = V(0, 0, 0);
  const ball = (a) => c.copy(h.hold).addScaledVector(out, D * Math.cos(a)).addScaledVector(e, D * Math.sin(a));
  const gap = (a) => { ball(a); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - R + sink; };
  let lo = -0.5;
  while (lo < 1.5 && gap(lo + 0.04) > 0) lo += 0.04;
  let hi = lo + 0.04;
  for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (gap(m) > 0) lo = m; else hi = m; }
  const q = turnOf(h.dir.clone().normalize(), h.hold.clone().sub(ball(lo)).normalize());
  bellOn.angle = deg(lo);
  return [...h.hold.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
}

/** Ритм, в котором руки жмут по очереди, а отдыхающая держит вес наверху. first — с какого отрезка первой стороны начинается цикл. */
export function turnsHigh(phases, how) {
  const r = taking(phases, how);
  return { ...r, u: (t, s = 'r') => { const x = ((t % r.total) + r.total) % r.total, p = r.phases.find((k) => x < k.to) ?? r.phases.at(-1); return p.side !== s ? 1 : r.u(t, s); } };
}
/** Жим по очереди: правая рука считается как в обычном жиме, левая повторяет её через полцикла; тело неподвижно. tracks() — числа для снарядов в позе этого кадра. */
export function turns(b, log, { rhythm, gear, levels, tracks, ...how }) {
  const arms = [], n = Math.round(rhythm.total * 15);
  lift(b, log, { ...how, rhythm, levels, gear: () => [], track: () => { arms.push(b.arm.r); return {}; } });
  const own = arms.slice(-n);
  return cycle(b, log, { rhythm, levels, warm: false, gear, pose: (_, t) => { const i = Math.round(t * 15) % n; b.arm.r = own[(i + n / 2) % n]; b.mirror('r', ['arm']); b.arm.r = own[i]; return { tracks: tracks() }; } });
}

// ---------- на полу ----------
/**
 * Лечь на спину и повернуть таз влево на twist °, чтобы правая нога прошла через тело; chest — на сколько ° вслед за ним повёрнута грудь (правая лопатка приподнимается).
 * legs() ставит ноги. Плечо правой руки — в z = 0, грудь — над x = 0, лицо смотрит вверх.
 */
export function rolled(b, { floor, twist, chest, spine = [1, 1, 0, -1, -2], sink = 0.004 }, legs, log) {
  let tilt = -90, l;
  b.turn = () => spin(Z, -twist).multiply(spin(X, tilt)); // поворот вокруг длинной оси лежащего тела
  b.spine = { rotation: Array(5).fill(-(twist - chest) / 5), flexion: spine };
  const hips = b.patch('hips all', /^(pelvis|thigh|spine_01)/, (p) => p[1] > 0.8 && p[1] < 1.02), back = b.patch('back all', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.1 && p[1] > 1.08), skull = b.patch('head all', /^head/);
  for (let i = 0; i < 3; i++) {
    b.shift.set(0, 0, 0);
    tilt = bisect((p) => { tilt = p; return b.gap(hips, Y, 0) - b.gap(back, Y, 0); }, -112, -70);
    const y = floor - sink - b.gap(back, Y, 0);
    b.neck = { rotation: -chest / 3, flexion: bisect((f) => { b.neck = { rotation: -chest / 3, flexion: f }; return b.gap(skull, Y, 0) + y - floor + 0.003; }, -18, 16) };
    b.shift.set(-b.joint('spine_05').x, y, -b.joint('upper_arm_r').z);
    l = legs();
  }
  log?.(`на полу: таз повёрнут на ${twist}°, грудь на ${chest}°, наклон ${tilt.toFixed(1)}°, шея ${b.neck.flexion.toFixed(1)}°, таз ${b.hips().toArray().map(cm).join(' ')}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')} / ${b.joint('upper_arm_l').toArray().map(cm).join(' ')}, ноги ${JSON.stringify(l, (k, v) => (typeof v === 'number' ? round(v, 100) : v))}`);
  return b;
}

/**
 * Правая нога согнута и лежит через тело: голеностоп — в x (влево от середины) и на z дальше тазобедренных суставов, pole — куда смотрит колено, point — насколько вытянут носок, °.
 * Высота подбирается: стопа лежит на полу.
 */
export function legAcross(b, { x, z, floor, pole, point = 25, sink = 0.003 }) {
  const foot = b.patch('стопа лежит', /^(foot|toes)_r/), p = V(x, floor + 0.07, b.hips().z + z);
  let q = new THREE.Quaternion(), r;
  for (let i = 0; i < 6; i++) {
    r = b.legTo('r', { p, q, pole });
    const d = b.joint('foot_r').sub(b.joint('shin_r')).normalize(), f = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    // носок — туда, куда смотрит колено, и вытянут; подошва — от голени
    q = footTurn(b.fig, f.clone().multiplyScalar(Math.cos(rad(point))).addScaledVector(d, Math.sin(rad(point))), f.clone().multiplyScalar(Math.sin(rad(point))).addScaledVector(d, -Math.cos(rad(point))));
    b.legTo('r', { p, q, pole });
    p.y -= b.gap(foot, Y, floor) + sink;
  }
  return b.legTo('r', { p, q, pole });
}

/** Мостик: лопатки и затылок на полу, таз поднят до одной линии плечи — таз — колени. feet — стопы, как в steps. */
export function inBridge(b, { feet, spine = [0, 0, 0, 2, 3], girdle = { protraction: -10, elevation: -6 } }, log) {
  const lay = onBlades(b, { girdle }), put = (t) => { lay(t, spine, () => b.steps(feet)); return bend(b); }, tilt = root(put, 20, 22, 1e-3);
  put(tilt);
  log?.(`мостик: корпус ${tilt.toFixed(1)}°, таз ${b.hips().toArray().map(cm).join(' ')}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}, плечи ${cm(b.joint('upper_arm_r').y)} см`);
  return b;
}

// ---------- поперёк скамьи ----------
/**
 * Лечь поперёк скамьи: на подушке только верх спины, таз ниже неё, ноги согнуты, стопы на полу. Ближний к ногам край — в z = 0, подушка — от −deep до 0.
 * tilt — на сколько ° таз опущен относительно груди, spot — высота (у стоящего) того места спины, которое лежит на самом краю, м. Возвращает скамью для приложения.
 */
export function acrossBench(b, { top = 0.43, deep = 0.3, long = 1.16, thick = 0.075, r = 0.024, tilt = 24, share = [0.1, 0.2, 0.3, 0.28, 0.12], spot = 1.13, neck = 3, sink = 0.012, feet }, log) {
  const { fig } = b, back = b.patch('верх спины', /^(spine_0[2345]|scapula|clavicle|neck_01)/, (p, n) => n[2] < -0.1 && p[1] > 1.02 && Math.abs(p[0]) < 0.2), bone = b.id('spine_04'), own = V(0, spot, -0.1).applyMatrix4(fig.pose({}).world[bone].clone().invert());
  b.pitch = -90 + tilt; b.spine = { ...b.spine, flexion: share.map((k) => -k * tilt) }; b.neck = { flexion: neck };
  const gap = () => { const P = b.surface(back); let m = Infinity; for (let i = 0; i < P.length; i += 3) { const y = P[i + 1] - top + r, z = P[i + 2] + r, far = -deep + r - P[i + 2]; m = Math.min(m, y > 0 && z > 0 ? Math.hypot(y, z) - r : y > 0 && far > 0 ? Math.hypot(y, far) - r : y - r); } return m; };
  let legs;
  for (let i = 0; i < 4; i++) {
    b.shift.z -= own.clone().applyMatrix4(b.world()[bone]).z;
    b.shift.y -= gap() + sink;
    legs = b.steps(feet);
  }
  log?.(`поперёк скамьи: плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, таз ${b.hips().toArray().map(cm).join(' ')}, голова ${cm(b.joint('head').y)}, колени ${legs[0].knee.toFixed(0)}° ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}`);
  return { kind: 'bench', top, width: deep, length: long, thick, from: -long / 2, alone: true, at: [0, -deep / 2, 90] };
}

/** Большой палец согнут и лежит вдоль рукояти сбоку. */
const ALONG = { thumb_01: { flexion: -28, abduction: -8.5, rotation: 0 }, thumb_02: { flexion: 24 }, thumb_03: { flexion: 24 } };
/**
 * Жим одной гантели двумя руками: ладони подпирают её верхнюю голову, рукоять отвесна и проходит между большими пальцами: они прижаты к ней с двух сторон.
 * apart — на сколько ладони разведены шире, чем в cup, м: иначе большие пальцы прошли бы сквозь рукоять.
 * size — [половина рукояти, длина головы] гантели, low — внизу { z, gap }: насколько дальше плечевых суставов (к ногам) и сколько остаётся до груди; high — наверху { z }, straight — сгиб локтя наверху, pole(u) — куда смотрят локти.
 */
export function onPalms(b, log, { size: [half, len], low, high, straight = 17, tip = 0, apart = 0.016, pole, retract = [-6, 4], rhythm, levels, gear }) {
  const C = cup(b.fig, { spread: 0, curl: [0, 26, 18], thumb: ALONG }, log), a = rad(tip), w = V(0, Math.cos(a), -Math.sin(a)), { q, from } = C.place(w, V(0, -Math.sin(a), -Math.cos(a)));
  from.x -= apart;
  dress(b, C);
  const chest = b.surface(b.patch('под гантелью', /^(spine|scapula|clavicle|pelvis)/, (p, n) => n[2] > 0 && Math.abs(p[0]) < 0.07)), under = (z) => { let m = -Infinity; for (let i = 0; i < chest.length; i += 3) if (Math.abs(chest[i + 2] - z) < 0.06) m = Math.max(m, chest[i + 1]); return m; };
  const z0 = b.joint('upper_arm_r').z, y0 = under(z0 + low.z) + low.gap + half + len, long = Math.sqrt(0.267 ** 2 + 0.2475 ** 2 + 2 * 0.267 * 0.2475 * Math.cos(rad(straight)));
  let y1 = y0 + 0.15, worst = 0, turned = 0;
  const spot = (u) => V(0, lerp(y0, y1, u), z0 + lerp(low.z, high.z, u ** 1.4));
  const solve = (u, iters = 60) => {
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(retract[0], retract[1], u), elevation: -4 });
    const p = spot(u).add(from), r = b.reach('r', (h) => [at(h.wrist, p), facing(h.m, q, 10), elbowTo(h, pole(u), 30)], { iters, stiff: 0.1, lim: { hand: [-105, 60], supination: [-195, 10] } }), tilt = b.plant('r', q);
    b.mirror('r', ['arm']);
    return { r, tilt };
  };
  b.aimAt('r', spot(0).add(from), pole(0), -90);
  for (let i = 0; i < 3; i++) solve(0, 150);
  for (let k = 1; k <= 8; k++) solve(k / 8);
  // наверху локти почти прямые: высота — по длине руки, плечевой сустав сам чуть сдвигается
  for (let i = 0; i < 4; i++) { const s = b.joint('upper_arm_r'), p = spot(1).add(from); y1 += s.y + Math.sqrt(long ** 2 - (p.x - s.x) ** 2 - (p.z - s.z) ** 2) - p.y; solve(1, 80); }
  for (const u of [1, 0.5, 0]) { const { r, tilt } = solve(u, 120), h = b.hand('r'); log(`${u ? (u === 1 ? 'наверху' : 'на полпути') : 'у груди'}: середина гантели ${spot(u).toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${tilt.toFixed(0)}°, ${b.text()}`); }
  for (let k = 0; k <= 8; k++) solve(rhythm.u(0) * k / 8);
  const res = cycle(b, log, { rhythm, levels, gear, pose: (u) => { const { r, tilt } = solve(u, 40); worst = Math.max(worst, r.error); turned = Math.max(turned, tilt); return { tracks: { bell: C.track(b.hand('r').wrist.sub(from), w) } }; } });
  log(`самая большая ошибка подбора ${worst.toFixed(1)}, кисть довёрнута до ${turned.toFixed(0)}°`);
  return res;
}

// ---------- стоя ----------
/**
 * Одной правой рукой от плеча вверх и к середине: way(u) → { p — рукоять от плечевого сустава, turn — куда она смотрит от большого пальца к мизинцу (0° — к середине тела, 90° — вперёд), tilt — на сколько ° мизинец ниже большого пальца, pole }; lean — на сколько ° корпус отклоняется в сторону руки [внизу, наверху].
 * stance — как в stand (base.mjs), load — доля веса гантели от веса тела.
 */
export function upAndIn(b, log, { way, lean, stance, load, girdle: [low, high], wrist, rhythm, levels, gear }) {
  let hold = b.joint('upper_arm_r').add(V(0, 0.1, 0.2)), worst = 0;
  const body = (u) => {
    const k = lerp(lean[0], lean[1], u);
    b.spine = { ...b.spine, side_bend: [0.16, 0.2, 0.24, 0.24, 0.16].map((s) => -s * k) }; b.neck = { ...b.neck, side_bend: k * 0.2 };
    Object.assign(b.arm.l, { protraction: 0, elevation: 0, hand: 0, deviation: 0 }); hanging(b, 'l');
    stand(b, { ...stance, load: [[load, hold]] });
    Object.assign(b.arm.r, { protraction: lerp(low[0], high[0], u), elevation: lerp(low[1], high[1], u) });
  };
  const solve = (u, iters = 60) => {
    let r;
    for (let i = 0; i < 2; i++) {
      body(u);
      const w = way(u);
      r = b.reach('r', (h) => [at(h.hold, h.shoulder.clone().add(w.p)), deg(Math.atan2(h.dir.z, h.dir.x)) - w.turn, (deg(Math.asin(h.dir.y)) + w.tilt) * 0.5, elbowTo(h, w.pole, 120)], { wrist: lerp(wrist[0], wrist[1], u), iters });
      hold = b.hand('r').hold;
    }
    return r;
  };
  body(0);
  const w0 = way(0);
  b.aimAt('r', b.joint('upper_arm_r').add(w0.p).add(V(0, -0.08, 0)), w0.pole, 90);
  for (let i = 0; i < 3; i++) solve(0, 150);
  const say = (name, r) => { const h = b.hand('r'); log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')} (от плеча ${h.hold.clone().sub(h.shoulder).toArray().map(cm).join(' ')}), локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, ${b.text()}, центр тяжести ${b.com([[load, hold]]).toArray().map(cm).join(' ')}`); };
  for (let k = 0; k <= 12; k++) { const r = solve(k / 12, 80); if (k % 6 === 0) say(['внизу', 'на полпути', 'наверху'][k / 6], r); }
  for (let k = 0; k <= 12; k++) solve(lerp(1, rhythm.u(0), k / 12));
  const res = cycle(b, log, { rhythm, levels, gear, grips: 'r', pose: (u) => { worst = Math.max(worst, solve(u, 40).error); return { at: { r: b.hand('r').hold.clone() } }; } });
  log(`самая большая ошибка подбора ${worst.toFixed(1)}`);
  return res;
}
