// Растяжка задней поверхности бедра: удержание, которое углубляется на выдохе, наклоны с висящими руками, махи прямой ногой.
// Мир: y вверх, пол y = 0, лицом к +z; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { SIDES, X, Y, Z, cm, flip, flipQ, spin } from './body.mjs';
import { armTo } from './flow-limbs.mjs';
import { hipHeight, legSpan, lowest } from './stretch-pose.mjs';
import { Shell, glide, palmOn } from './stretch2-skin.mjs';
import { armText, bisect, handTo, swing as around, table } from './yoga4.mjs';

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
/** Плавно от 0 до 1, пока k идёт от a до b. */
export const part = (k, a, b) => s5(clamp01((k - a) / (b - a)));
/** Смесь двух поз: [начало, конец] — числа или списки. */
export const mix = (a, u) => (Array.isArray(a[0]) ? a[0].map((v, i) => lerp(v, a[1][i], u)) : lerp(a[0], a[1], u));
/** Меньшее из двух чисел, но без излома там, где они сравниваются: w — ширина перехода. */
export const softMin = (a, b, w) => { const m = Math.min(a, b); return m - w * Math.log(Math.exp((m - a) / w) + Math.exp((m - b) / w)); };
export const say = (p) => p.toArray().map(cm).join(' ');

/**
 * Растяжка с дыханием. t = 0 — самое сильное растяжение: вдох чуть отпускает, выдох возвращает; потом выход, пауза, вход почти до конца (near)
 * и ещё один выдох, на котором поза углубляется; ease — как идут вход и выход. u(t): 1 — глубже всего, 0 — исходное положение; breath(t) — вдох: 0 → 1 → 0.
 */
export function stay({ hold = 3, out = 2, rest = 0.4, back = 2.2, more = 1.6, near = 0.93, give = 0.05, ease = s5 } = {}) {
  let from = 0;
  const phases = [['hold', hold], ['down', out], ['touch', rest], ['up', back], ['hold', more]].map(([id, dur]) => ({ id, from: round(from), to: round(from += dur) })), total = round(from);
  const now = (t) => { const x = ((t % total) + total) % total, i = Math.max(0, phases.findIndex((p) => x < p.to)); return [i, (x - phases[i].from) / (phases[i].to - phases[i].from)]; };
  const air = (k) => (k < 0.45 ? s5(k / 0.45) : 1 - s5((k - 0.45) / 0.55));
  return {
    total, phases,
    u(t) { const [i, k] = now(t); return i === 0 ? 1 - give * air(k) : i === 1 ? 1 - ease(k) : i === 2 ? 0 : i === 3 ? near * ease(k) : lerp(near, 1, s5(k)); },
    breath(t) { const [i, k] = now(t); return i === 0 ? air(k) : 0; },
  };
}

/** Корпус: { pitch, spine, neck, … } — у каждого значения [начало, конец]; air — вдох: верх спины расправляется на полградуса. */
export function trunk(b, T, u, air = 0) {
  b.pitch = mix(T.pitch, u); b.yaw = mix(T.yaw ?? [0, 0], u); b.roll = mix(T.roll ?? [0, 0], u);
  b.pelvis = { flexion: mix(T.pelvis ?? [0, 0], u) };
  const flat = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]];
  b.spine = { flexion: mix(T.spine ?? flat, u).map((v, i) => v - (i > 1 ? 0.45 * air : 0)), rotation: mix(T.turn ?? flat, u), side_bend: mix(T.side ?? flat, u) };
  b.neck = { flexion: mix(T.neck ?? [[0, 0, 0], [0, 0, 0]], u), rotation: mix(T.look ?? [0, 0], u) };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: mix(T.protraction ?? [0, 0], u), elevation: mix(T.elevation ?? [0, 0], u) + 0.8 * air });
}

/**
 * Стоять на стопах feet (одна или обе; A — их голеностопы): колено ноги s согнуто на knee, центр тяжести — над x и z.
 * also() ставит то, что его заметно сдвигает: свободную ногу, руки.
 */
export function onFeet(b, feet, A, { s = 'r', knee, x = 0, z, times = 7, also }) {
  const put = () => { hipHeight(b, s, A[s], knee); const l = Object.fromEntries(SIDES.filter((k) => feet[k]).map((k) => [k, b.step(k, feet[k])])); also?.(); return l; };
  for (let i = 0; i < times; i++) { put(); const c = b.com(); b.shift.x += x - c.x; b.shift.z += z - c.z; }
  return put();
}

/** Поворот правой кисти: пальцы вдоль dir, тыл кисти — в сторону n; turn — поворот вокруг пальцев, °. */
const handTurn = (H, n, dir, turn = 0) => new THREE.Quaternion().setFromAxisAngle(dir, rad(turn)).multiply(H.turn(n, dir));
/** Пальцы между двумя положениями. */
export const fingers = (A, B, k) => Object.fromEntries([...new Set([...Object.keys(A), ...Object.keys(B)])].map((f) => { const p = A[f] ?? {}, q = B[f] ?? {}; return [f, Object.fromEntries([...new Set([...Object.keys(p), ...Object.keys(q)])].map((n) => [n, lerp(p[n] ?? 0, q[n] ?? 0, k)]))]; }));

/** Рука тянется к точке p, но дальше своей длины long не уходит: пока до места не достать, она прямая и смотрит на него. w — насколько мягко она упирается в свою длину. */
export function within(S, p, long, w = 0.008) { const d = p.clone().sub(S), l = d.length(); return S.clone().addScaledVector(d, softMin(l, long, w) / l); }
/** Кисть стоит на кончиках пальцев в точке at (на полу), a — на сколько ° ладонь поднята (0 — лежит целиком), yaw — пальцы наружу. Для правой руки: { p, q } запястья. */
export function onTips(H, at, yaw, a, long = 0.186) {
  const f = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), c = Math.cos(rad(a)), i = Math.sin(rad(a)), dir = f.clone().multiplyScalar(c).addScaledVector(Y, -i), n = Y.clone().multiplyScalar(c).addScaledVector(f, i);
  return { p: at.clone().addScaledVector(dir, -long).addScaledVector(n, H.lift), q: H.turn(n, dir) };
}

/**
 * Обе руки свисают от плеч отвесно, а у пола ложатся на него ладонями: сначала касаются кончики пальцев, потом кисть опускается целиком и сквозь пол не проходит.
 * H — раскрытая ладонь (openHand), loose — расслабленные пальцы. k — доля пути от свободного виса до места P (запястье правой руки на полу), yaw — пальцы наружу;
 * open — за сколько метров до пола кисть начинает раскрываться;
 * out, fore — на сколько запястье в стороне от плеча и впереди него, long — расстояние от плеча до запястья, turn — ладонь к бедру (90) или назад (0).
 */
export function hang(b, H, loose, { k = 0, P = null, yaw = 0, out = 0.02, fore = 0, long = 0.505, turn = 0, pole = V(-0.5, 0, -1), floor = 0, open = 0.36 }) {
  const flat = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), TIP = 0.186;
  let r;
  for (let i = 0; i < 4; i++) {
    const S = b.joint('upper_arm_r'), p = S.clone().add(V(-out, -Math.sqrt(long * long - out * out - fore * fore), fore));
    if (P) { const y = -softMin(-p.y, -P.y, 0.004); p.lerp(P, k); p.y = lerp(y, P.y, part(k, 0.97, 1)); p.copy(within(S, p, 0.512, 0.004)); } // высоту задаёт плечо: рука висит, пока ладонь не легла
    // насколько пальцы могут смотреть вниз, пока их кончики над полом
    const high = p.y - floor;
    let lo = 0, hi = 84;
    for (let j = 0; j < 18; j++) { const m = (lo + hi) / 2; if (TIP * Math.sin(rad(m)) + H.lift * Math.cos(rad(m)) > high) hi = m; else lo = m; }
    // кисть начинает разгибаться заранее, ещё над полом: иначе у самого пола пальцы перекидывались бы рывком
    const x = clamp01((high - H.lift) / open), a = rad(Math.max(0, softMin(lo, 86 * (x + x * x - x * x * x), 1.5))), dir = flat.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y, -Math.sin(a)), n = Y.clone().multiplyScalar(Math.cos(a)).addScaledVector(flat, Math.sin(a));
    r = { ...armTo(b, 'r', { p, q: handTurn(H, n, dir, turn * (1 - k)), pole }, { straight: 2 }), tilt: deg(a), wrist: p };
  }
  b.fingers.r = b.fingers.l = fingers(loose, H.fingers, k);
  b.mirror('r', ['arm']);
  return r;
}

/**
 * Рука s, которая сначала свободно свисает от плеча, а потом тянется пальцами к месту { p, q } (запястье и поворот кисти в мире): k — доля пути.
 * out, long, turn, pole — как у hang(), для правой стороны.
 */
export function dangle(b, s, H, loose, { k = 0, to, out = 0.02, long = 0.505, turn = 0, pole = V(-0.5, 0, -1), curl = H.fingers }) {
  const m = s === 'r' ? 1 : -1, free = palmOn({ turn: (n, dir) => handTurn(H, n, dir, turn) }, s, Z, Y.clone().negate());
  let r;
  for (let i = 0; i < 4; i++) {
    const S = b.joint('upper_arm_' + s), p = within(S, S.clone().add(V(-m * out, -Math.sqrt(long * long - out * out), 0)).lerp(to.p, k), 0.507, 0.012);
    r = { ...armTo(b, s, { p, q: free.clone().slerp(to.q, k), pole: V(m * pole.x, pole.y, pole.z) }, { straight: 2 }), wrist: p };
  }
  b.fingers[s] = fingers(loose, curl, k);
  return r;
}

const s3 = (t) => { const k = clamp01(t); return k * k * (3 - 2 * k); };
/**
 * Обе ладони скользят по прямой ноге leg от бедра к стопе: сначала лежат на ней сверху, потом обхватывают с боков.
 * body(u) ставит тело (u = 1 — глубже всего). road — { r, l }: from, to — середина ладони от тазобедренного сустава, м; top, side — на сколько ° ладонь сбоку от верха ноги
 * (в свою сторону) в начале и в конце; tilt — наклон пальцев поперёк ноги в начале и в конце. elbow — { r, l }: куда смотрит локоть (0 — вниз, плюс — наружу), [начало, конец].
 * Возвращает place(u) — поставить обе руки, когда тело уже стоит.
 */
export function alongLeg(b, leg, { body, road, elbow = { r: [0, -20], l: [-30, -10] }, power = 1.3, n = 12 }, log) {
  const skin = b.patch('leg shell ' + leg, new RegExp(`^(thigh(_ease\\d)?|shin(_ease\\d)?|foot|toes)_${leg}$`));
  const knot = (s) => (u) => {
    body(u);
    const w = b.world(), hip = b.joint('thigh_' + leg, w), d = b.joint('foot_' + leg, w).sub(hip), L = d.length(), R = road[s];
    d.normalize();
    const up = Y.clone().addScaledVector(d, -d.y).normalize(), side = X.clone().multiplyScalar(s === 'r' ? -1 : 1);
    side.addScaledVector(d, -side.dot(d)).normalize();
    const a = rad(lerp(R.top, R.side, 0.35 * u + 0.65 * s3((u - 0.6) / 0.4))), t = rad(lerp(...R.tilt, u));
    const out = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)), round = up.clone().multiplyScalar(-Math.sin(a)).addScaledVector(side, Math.cos(a));
    return { shell: new Shell({ a: hip, d, e: up, from: 0.08, to: L + 0.09 }).add(b.fig, skin, w).done(), at: { s: lerp(R.from, R.to, u ** power), out }, dir: d.clone().multiplyScalar(Math.cos(t)).addScaledVector(round, Math.sin(t)) };
  };
  const slide = Object.fromEntries(SIDES.map((s) => [s, glide(b, s, n, knot(s), table, log)]));
  let started = false;
  return (u, iters = 40) => SIDES.map((s) => {
    const h = slide[s](u), pole = around(b, s, h.p, mix(elbow[s], u));
    b.fingers[s] = h.fingers;
    if (!started) b.aimAt(s, h.p, pole, -60);
    if (s === 'l') started = true;
    return handTo(b, s, h, pole, { iters, lim: { hand: [-60, 50] } });
  });
}

/** Ладонь s на отвесной или любой другой плоскости: at — точка плоскости под запястьем, n — от плоскости к кисти, dir — куда пальцы. Возвращает { p, q } для armTo. */
export const flatOn = (H, s, at, n, dir) => ({ p: at.clone().addScaledVector(n, H.lift), q: palmOn(H, s, n, dir) });

/** Поворот стопы: подошва наклонена на up ° (плюс — носок вверх), носок наружу на yaw. */
export function footQ(b, s, up, yaw = 5) {
  if (!b.fig._sole) b.step('r', { x: 0.1, z: 0 });
  const q = spin(X, -up).multiply(spin(Y, b.fig._sole.yaw - yaw));
  return s === 'r' ? q : flipQ(q);
}
/**
 * Прямая нога в махе от бедра: a — угол линии «таз — голеностоп» от отвеса вперёд, °; x — голеностоп от середины (в мире), up — наклон стопы.
 * Колено согнуто на knee, а у отвеса — ровно настолько сильнее, чтобы стопа прошла на clear над полом.
 */
export function sweep(b, s, { a, x, up, yaw = 5, knee = 5, clear = 0.015, soft = 0.004, out = 0.06 }) {
  const h = b.joint('thigh_' + s), q = footQ(b, s, up, yaw), low = lowest(b.fig, s === 'r' ? q : flipQ(q)), c = Math.cos(rad(a)), full = legSpan(b.fig, knee), dx = x - h.x;
  const side = (r) => Math.sqrt(Math.max(1e-6, r * r - dx * dx)), need = c > 0.12 ? (h.y - clear + low) / c : 9, r = need > 3 ? side(full) : softMin(side(full), need, soft);
  const p = V(x, h.y - r * c, h.z + r * Math.sin(rad(a))), pole = V((s === 'r' ? -1 : 1) * out, Math.sin(rad(a)), c);
  return { p, q, pole, r };
}
/** Насколько самая низкая точка стопы над полом, м. */
export const footLow = (b, s) => { const P = b.surface(b.patch('foot_' + s, new RegExp(`^(foot|toes)_${s}`))); let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]); return m; };

/**
 * Плавная кривая по кругу, которая нигде не ниже нужного: need(t) — сколько требуется в этот момент (например, на сколько ° подогнуть колено, чтобы стопа не задела пол);
 * wide — за сколько секунд до этого места кривая начинает расти.
 */
export function envelope(total, need, { n = 120, wide = 0.35 } = {}) {
  const raw = Array.from({ length: n }, (_, i) => need((i / n) * total)), r = Math.max(1, Math.round((wide * n) / total)), near = Array.from({ length: 2 * r + 1 }, (_, i) => i - r), at = (list, i) => list[((i % n) + n) % n];
  const top = raw.map((_, i) => Math.max(...near.map((d) => at(raw, i + d)))), w = near.map((d) => 0.5 + 0.5 * Math.cos((Math.PI * d) / (r + 1))), sum = w.reduce((a, v) => a + v, 0), soft = top.map((_, i) => near.reduce((a, d, j) => a + w[j] * at(top, i + d), 0) / sum);
  return (t) => { const x = ((((t / total) % 1) + 1) % 1) * n, i = Math.floor(x), k = x - i, [a, b, c, d] = [-1, 0, 1, 2].map((e) => at(soft, i + e)); return b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a))); };
}

/** Свободная кисть: пальцы мягко согнуты. */
export const LOOSE = {
  ...Object.fromEntries([['index', 12, 20], ['middle', 16, 24], ['ring', 20, 26], ['little', 23, 26]].flatMap(([f, a, c], i) => [[f + '_01', { flexion: a, spread: -1 - i }], [f + '_02', { flexion: c }], [f + '_03', { flexion: c / 2 }]])),
  thumb_01: { flexion: 4, abduction: 10, rotation: 8 }, thumb_02: { flexion: 12 }, thumb_03: { flexion: 14 },
};
/** Прямая кисть: пальцы вместе и почти ровные. */
export const LONG = {
  ...Object.fromEntries(['index', 'middle', 'ring', 'little'].flatMap((f, i) => [[f + '_01', { flexion: 4 + i, spread: -1 - i }], [f + '_02', { flexion: 6 + i }], [f + '_03', { flexion: 4 }]])),
  thumb_01: { flexion: -2, abduction: 8, rotation: 4 }, thumb_02: { flexion: 6 }, thumb_03: { flexion: 6 },
};
/** Медленный ровный ход от 0 до 1: разгон и торможение по r доли пути, между ними скорость постоянная. */
export const steady = (k, r = 0.3) => { const I = (y) => y ** 3 - y ** 4 / 2, x = clamp01(k), w = 1 - r; return (x < r ? r * I(x / r) : x > 1 - r ? w - r * I((1 - x) / r) : x - r / 2) / w; };
export { SIDES, THREE, V, X, Y, Z, armText, bisect, cm, deg, flip, flipQ, handTo, lerp, rad, round, s5, spin, table };
