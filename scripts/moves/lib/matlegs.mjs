// Пресс на коврике: «лодочка» (холлоу) и её варианты, прямые ноги на весу, перекаты, подтягивание коленей сидя.
// Голова — к −z, лицом вверх; верх коврика — F; правая сторона — x < 0.
import * as THREE from 'three';
import { V, lerp, rad, tempo } from './kit.mjs';
import { Body, SIDES, X, Y, Z, cm, sign, spin } from './body.mjs';
import { breathe, lungs } from './breath-air.mjs';
import { deep, lean, legBy } from './crunches.mjs';
import { propped } from './breath-floor.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { cushion } from './pilates2-mat.mjs';
import { F, mix } from './situps-floor.mjs';
import { armLine } from './pilates-roll.mjs';
import { fold } from './pilmat1-lying.mjs';
import { armTo } from './flow-limbs.mjs';
import { side, sideQ, twoHands } from './deadbug-prone.mjs';
import { armSpan } from './yoga-floor.mjs';
import { table } from './rollers.mjs';
import { root } from './solve.mjs';
import { air, backOf, lieDown, lifts, settle } from './supine.mjs';

/** Удержание → выход → отдых → вход: t = 0 — готовая поза. */
export const HOLD = ({ hold = 3.6, down = 1.8, touch = 0.5, up = 1.7 } = {}) => tempo([{ id: 'hold', dur: hold }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]);
/** Ровное дыхание в удержании: times вдохов за hold секунд, в начале и в конце — ноль. */
export const breathing = (t, hold, times = 2) => (t <= 0 || t >= hold ? 0 : Math.sin((Math.PI * t * times) / hold) ** 2);

/** Форма «лодочки»: сгибы спины и шеи снизу вверх, °. Шея продолжает спину. */
export const HOLLOW = { spine: [7, 9, 11, 12, 11], neck: [5, 5, 4] };
/** Между двумя формами спины. */
export const shape = (a, c, k) => ({ spine: mix(a.spine, c.spine, k), neck: mix(a.neck, c.neck, k) });
/** Между двумя положениями ноги для air из supine. */
export const blend = (a, c, k) => Object.fromEntries(Object.keys(a).map((n) => [n, lerp(a[n], c[n], k)]));
/**
 * «Лодочка» лёжа на спине: ягодицы и поясница на коврике, голова и лопатки подняты одной пологой дугой.
 * legs(u, …ещё) ставит ноги: u = 0 — отдых, 1 — «лодочка»; top — форма наверху: { spine, neck } или функция от «ещё»; want — как тело лежит внизу (см. lieDown).
 * Возвращает { low, trunk(u, вдох, …ещё) }: на вдохе грудь чуть расправляется.
 */
export function boat(b, { legs, top = HOLLOW, want }, log) {
  const B = backOf(b), low = lieDown(b, F, () => legs(0), { want }, log), own = lifts(b, F);
  const sink = (u) => [[B.seat, lerp(-own.seat, 4, u) / 1000], [B.loin, lerp(-own.loin, 2, u) / 1000]];
  const trunk = (u, breath = 0, ...more) => {
    const up = typeof top === 'function' ? top(...more) : top;
    b.spine = { flexion: low.spine.map((v, i) => lerp(v, up.spine[i], u) - [0, 0, 0.3, 0.5, 0.5][i] * breath) };
    b.neck = { flexion: mix(low.neck, up.neck, u).map((v) => v + 0.4 * breath) };
    legs(u, ...more);
    for (let i = 0; i < 2; i++) { settle(b, F, sink(u)); b.hipsAt(V(0, b.hips().y, 0)); legs(u, ...more); }
  };
  return { low, trunk };
}

const FORE = /^(forearm|radius)/, HAND = /^(hand|index|middle|ring|little|thumb)/;
/**
 * Прямые руки: put(a, out, wrist) ставит обе — a — от «вперёд, к стопам», ° (90 — вверх, 180 — за голову), out — в стороны, °, wrist — на сколько кисть повёрнута дальше руки, °.
 * Как они лежат на коврике, когда тело уже стоит на месте, → [a, wrist]: alongside(out) — вдоль тела, ладони плашмя вниз; behind(out) — за головой, на предплечьях и тыле кистей.
 */
export function straightArms(b, { bend = 4 } = {}) {
  const { soft } = twoHands(b.fig), l = armSpan(b.fig, bend), fore = b.patch('низ предплечий', FORE), palm = b.patch('низ кистей', HAND);
  for (const s of SIDES) b.fingers[s] = soft.fingers;
  const put = (a, out, wrist = 0) => { const { dir, pole } = armLine(a, out), h = armLine(a + wrist, out), q = soft.turn(h.back, h.dir); return SIDES.map((s) => armTo(b, s, { p: (S) => S.clone().addScaledVector(side(s, dir), l), q: sideQ(s, q), pole: side(s, pole) }, { straight: -8 })); };
  const low = (part, sink) => (b.gap(part, Y, F) + sink) * 1000, find = (f, x) => root(f, x, x + 1, 1e-3, 30);
  return {
    put, over: () => Math.min(b.gap(fore, Y, F), b.gap(palm, Y, F)),
    alongside: (out, flat = -2) => { const a = find((x) => { put(x, out, flat - x); return low(palm, 0.002); }, -8); return [a, flat - a]; },
    behind: (out) => { const a = find((x) => { put(x, out); return low(fore, 0.002); }, 184), wrist = find((x) => { put(a, out, x); return low(palm, 0.001); }, 8); return [a, wrist]; },
  };
}

/** Обе прямые ноги на весу под углами up (° от коврика): одинаково или { r, l }. x — голеностоп от середины, knee — сгиб колена (часть его уходит на то, что стопы стоят уже таза). */
export const straight = (b, up, { x = 0.05, knee = 7, point = 48, out = 0.1 } = {}) => SIDES.map((s) => { const a = up[s] ?? up; return air(b, s, { thigh: a + knee / 2, shin: a - knee / 2, x, point, out }); });

/**
 * Прямые ноги вместе, отведённые в сторону, когда таз повёрнут туда же на turn °: lean — наклон ног от отвесного, ° (плюс — вправо от человека, минус — влево), up — ° от пола, если смотреть сбоку,
 * knee — сгиб колена, half — сколько от середины до колена и до голеностопа, м. Верхняя нога лежит на нижней и чуть отстаёт — на столько, на сколько таз не довернулся.
 */
export function wiper(b, { lean, turn, up = 88, knee = 5, half = [0.053, 0.046], point = 44, toe = 7 }) {
  const h = 0.087 * Math.cos(rad(lean - turn)), at = (v) => v.applyAxisAngle(Z, rad(lean)), long = [0.4223, 0.3995];
  const bone = (k, a, from, to, l) => { const x = (to - from) / l, c = Math.sqrt(1 - x * x); return at(V(k * x, c * Math.sin(rad(a)), c * Math.cos(rad(a)))); };
  return SIDES.map((s) => { const k = sign(s); return legBy(b, s, { T: bone(k, up + knee / 2, h, half[0], long[0]), S: bone(k, up - knee / 2, half[0], half[1], long[1]), front: at(V(k * Math.sin(rad(toe)), Math.cos(rad(up)), -Math.sin(rad(up)))), point }); });
}

const SHARE = [0.15, 0.19, 0.22, 0.23, 0.21], CHAIN = ['spine_01', 'spine_02', 'spine_03', 'spine_04', 'spine_05']; // сколько поворота таза приходится на каждый позвонок снизу вверх
/**
 * Лёжа на спине, руки раскинуты ладонями вниз: таз катится по коврику из стороны в сторону, грудь, плечи и руки лежат. s от −1 (до конца вправо) до 1 (влево), середина проходится без остановки.
 * turn — поворот таза в конце, °, chest — сколько из него достаётся груди; legs(b, s) ставит ноги; want — как тело лежит посередине (см. lieDown). Вмятина под тазом везде одного объёма, поэтому он переходит с ягодицы на ягодицу мягко.
 * Возвращает { b, pose(s), air([живот, рёбра]), report(s) }.
 */
export function hipRoll(fig, { turn, chest = 3, legs, want, knots = 16 }, log) {
  const own = lungs(fig), b = new Body(own), B = backOf(b), flat = lieDown(b, F, () => legs(b, 0), { want }, log), lying = flat.pitch + flat.spine.reduce((v, x) => v + x, 0), P0 = b.joint('spine_05');
  const hips = b.patch('таз кругом', /^(pelvis|thigh|spine_01)/, (p) => p[1] > 0.77 && p[1] < 1.02), bed = (volume) => cushion(b, { part: hips, top: F, volume }), volume = root((v) => bed(v * 1e-5).press().up * 1000, 3, 4, 0.01, 30) * 1e-5, mat = bed(volume);
  let Q = spin(X, b.pitch);
  b.turn = () => Q;
  // грудь стоит на месте, а таз поворачивается под ней: его поворот складывается из поворотов позвонков
  const shape = (s, more) => {
    const t = -turn * s, c = -chest * s;
    b.spine = { flexion: flat.spine.map((v) => v + more), rotation: SHARE.map((k) => k * (t - c)) }; b.neck = { flexion: [...flat.neck], rotation: c / 3 };
    const chain = CHAIN.reduce((q, n, i) => q.multiply(b.rig.compose(b.id(n), { flexion: b.spine.flexion[i], rotation: b.spine.rotation[i] })), new THREE.Quaternion());
    Q = spin(Z, c).multiply(spin(X, lying)).multiply(chain.invert());
  };
  const place = (y) => { const p = b.joint('spine_05'); b.shift.x += P0.x - p.x; b.shift.z += P0.z - p.z; if (y === undefined) b.rest(B.blades, Y, F, 0.004); else b.shift.y = y; };
  const half = Array.from({ length: knots + 1 }, (_, i) => { const s = -i / knots, more = root((m) => { shape(s, m); place(); legs(b, s); return mat.press().up * 1000; }, 0, 1, 0.02, 24); return [more, b.shift.y]; }), lie = table(knots * 2, (x) => half[Math.round(Math.abs(x * 2 - 1) * knots)]);
  const body = (s) => { const [more, y] = lie((s + 1) / 2); shape(s, more); place(y); legs(b, s); };
  const H = openHand(fig, { spread: 3, curl: [2, 3, 2] });
  dress(b, H);
  body(0);
  b.setArm('r', { flexion: 0, abduction: 80, elbow: 10, supination: -80 });
  const sh = b.joint('upper_arm_r'), palm = { p: V(sh.x - 0.483, H.lift, sh.z + 0.06), q: H.turn(Y, V(-Math.sin(rad(70)), 0, Math.cos(rad(70)))), pole: V(-0.2, -0.3, -1) };
  b.aimAt('r', palm.p, palm.pole, -80);
  planted(b, 'r', palm, { iters: 200 }); b.mirror('r', ['arm']);
  const pose = (s, iters) => { body(s); return SIDES.map((k) => planted(b, k, { p: side(k, palm.p), q: sideQ(k, palm.q), pole: side(k, palm.pole) }, { iters })); };
  const report = (s) => { const r = pose(s, 60), w = b.world(), p = (n) => b.joint(n, w).toArray().map(cm).join(':'), low = (re) => (b.gap(b.patch('низ ' + re, re), Y, F, w) * 1000).toFixed(0); log(`${s}: добавлено сгиба ${lie((s + 1) / 2)[0].toFixed(1)}°, вмятина под тазом ${(mat.press().deep * 1000).toFixed(1)} мм; тазобедренные ${p('thigh_r')} | ${p('thigh_l')}, стопы ${p('foot_r')} | ${p('foot_l')}; над ковриком, мм: таз ${low(/^(pelvis|spine_01)/)}, бёдра ${low(/^thigh.*_r$/)} | ${low(/^thigh.*_l$/)}, голени ${low(/^shin.*_r$/)} | ${low(/^shin.*_l$/)}, стопы ${low(/^(foot|toes)_r$/)} | ${low(/^(foot|toes)_l$/)}, плечи ${low(/^upper_arm.*_r$/)} | ${low(/^upper_arm.*_l$/)}; руки: ошибка ${r.map((x) => x.error.toFixed(1))}`); };
  return { b, pose, report, air: (a) => { breathe(own, a); return a; } };
}

/**
 * Мяч радиуса r зажат между коленями: k = 0 — стопы стоят на коврике (foot — как у Body.step), 1 — ноги на весу (up — как у air из supine).
 * Колени вдавлены в мяч на press, м: для каждой доли пути подбирается, насколько разведены стопы. Возвращает { put(k), ball() }.
 */
export function kneeBall(b, { r, press = 0.005, foot, up, knots = 16 }, log) {
  const inner = b.patch('колено внутри', /^(thigh|shin)(_ease\d)?_r/, (p) => p[1] < 0.72 && p[1] > 0.25);
  const ball = () => { const k = b.joint('shin_r'); return k.lerp(b.joint('thigh_r'), 0.05).setX(0); };
  const gap = () => { const c = ball(), P = b.surface(inner); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - r + press; };
  const legs = (k, x) => { fold(b, 'r', k, { ...foot, x }, { ...up, x }); b.mirror('r', ['leg']); };
  let wide = null;
  const put = (k) => { wide ??= table(knots, (n) => [root((x) => { legs(n, x); return gap() * 1000; }, lerp(0.11, 0.16, n), lerp(0.11, 0.16, n) + 0.005, 1e-3, 30)]); legs(k, wide(k)[0]); };
  log?.(`мяч: стопы от середины ${[0, 0.5, 1].map((k) => { put(k); return `${cm(wide(k)[0])} (колено ${b.leg.r.shin.flexion.toFixed(0)}°, до мяча ${(gap() * 1000).toFixed(1)} мм)`; }).join(', ')} см`);
  return { put, ball };
}

/**
 * Сидя на коврике с опорой на прямые руки сзади: корпус и ладони стоят, двигаются только ноги. legs(b, u, …ещё) ставит ноги, rise — на сколько таз выше, чем его посадит propped, м; остальное — как у propped из breath-floor.
 * Возвращает { b, pose(u, …ещё), report(u, …ещё), air([живот, рёбра]) }.
 */
export function seated(fig, { legs, rise = 0, ...rest }, log) {
  const P = propped(fig, { ...rest, legs: (b) => legs(b, 1) }, log), { b } = P;
  b.shift.y += rise;
  const mm = (re, keep) => (b.gap(b.patch('низ ' + re + (keep ? ' сверху' : ''), re, keep), Y, F) * 1000).toFixed(0);
  const pose = (u, ...more) => { legs(b, u, ...more); return P.arms(); };
  const report = (u, ...more) => {
    const r = pose(u, ...more), w = b.world(), trunk = /^(pelvis|spine_0\d|scapula|clavicle)/;
    log(`${[u, ...more].join(', ')}: корпус под ${lean(b, w).toFixed(0)}°, ${places(b, w)}; локоть ${(b.arm.r.elbow ?? 0).toFixed(0)}°, ошибка кисти ${r.error.toFixed(1)}; над ковриком, мм: таз ${mm(/^pelvis/)}, бёдра ${mm(/^thigh.*_r$/)} | ${mm(/^thigh.*_l$/)}, стопы ${mm(/^(foot|toes)_r$/)} | ${mm(/^(foot|toes)_l$/)}; бёдра в корпусе ${SIDES.map((s) => deep(b, new RegExp(`^thigh(_ease\\d)?_${s}$`), /^spine_0[1-5]/, w).toFixed(0)).join(' | ')} мм, голени в бёдрах ${SIDES.map((s) => deep(b, new RegExp(`^shin(_ease\\d)?_${s}$`), new RegExp(`^thigh_${s}$`), w).toFixed(0)).join(' | ')} мм`);
  };
  return { b, pose, report, air: P.air };
}

/** Что получилось: где стопы, колени, кисти и голова, см. */
export function places(b, w = b.world()) {
  const p = (n) => b.joint(n, w).toArray().map(cm).join(':');
  return `стопы ${p('foot_r')} | ${p('foot_l')}, колени ${p('shin_r')} | ${p('shin_l')} (${SIDES.map((s) => b.leg[s].shin.flexion.toFixed(0)).join('/')}°), кисть ${p('hand_r')}, плечо ${p('upper_arm_r')}, голова ${p('head')}`;
}
export { F, V, rad, sign };
