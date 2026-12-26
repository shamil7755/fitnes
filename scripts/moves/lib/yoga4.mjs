// Йога сидя и лёжа: таз и ноги на коврике, ладони на своих ногах и стопах. Голова лежащего — к −z, сидящий смотрит в +z.
import * as THREE from 'three';
import { V, deg, rad, tempo } from './kit.mjs';
import { SIDES, X, Y, Z, at, cm, elbowTo, facing, flip, flipQ } from './body.mjs';
import { openHand } from './hands.mjs';
import { Shell, into } from './stretch2-skin.mjs';
import { footTurn, legSpan } from './yoga-floor.mjs';
import { cushion, rolling } from './pilates2-mat.mjs';
import { leg, legDir } from './pilates-supine.mjs';

export const TOP = 0.012;
export const mat = (z, length = 1.8, width = 0.7) => ({ kind: 'mat', width, length, thick: TOP, z });
export const HOLD = [{ id: 'hold', dur: 3 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }];
export const rhythm = (out = 1.8, back = out) => tempo(HOLD.map((p) => (p.id === 'down' ? { ...p, dur: out } : p.id === 'up' ? { ...p, dur: back } : p)));
/** Один вдох и выдох за удержание: 0 в начале и в конце. */
export const breath = (t) => (t < 3 ? 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 3) : 0);
export const say = (p) => p.toArray().map(cm).join(' ');
/** Корень функции между a и c: делением пополам. */
export const bisect = (f, a, c, n = 20) => { const fa = f(a); for (let i = 0; i < n; i++) { const m = (a + c) / 2; if (fa * f(m) <= 0) c = m; else a = m; } return (a + c) / 2; };
/** Числа, посчитанные в n + 1 местах, — плавная кривая через них. */
export function table(n, f) {
  const T = Array.from({ length: n + 1 }, (_, i) => f(i / n));
  return (u) => { const x = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(x), t = x - i, [a, b, c, d] = [T[Math.max(0, i - 1)], T[i], T[i + 1], T[Math.min(n, i + 2)]]; return b.map((q, k) => q + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * q + 4 * c[k] - d[k] + t * (3 * (q - c[k]) + d[k] - a[k])))); };
}

/** Самая низкая точка стопы s под голеностопом, если она повёрнута как q. */
export function lowOf(b, s, q) {
  const a = b.fig.joint(b.fig.pose({}).world, 'foot_' + s), v = V(0, 0, 0);
  let m = Infinity;
  for (const i of b.patch('foot ' + s, new RegExp(`^(foot|toes)_${s}$`)).ids) m = Math.min(m, v.fromArray(b.fig.rest.P, i * 3).sub(a).applyQuaternion(q).y);
  return m;
}
/**
 * Прямая нога сидящего лежит на коврике: пятка и икра касаются его, носок на себя. open — нога в сторону от прямого «вперёд», °; toe — носок от отвеса вперёд, °; roll — носок наружу, °.
 * Возвращает { put } — поставить ногу на то же место, когда таз наклонился.
 */
export function longLeg(b, s, { open = 0, toe = 8, roll = 4, top = TOP } = {}, log) {
  const side = (v) => (s === 'r' ? v : flip(v)), a = rad(open), d = V(-Math.sin(a), 0, Math.cos(a)), out = V(-Math.cos(a), 0, -Math.sin(a));
  const up = Y.clone().multiplyScalar(Math.cos(rad(toe))).addScaledVector(d, Math.sin(rad(toe))).addScaledVector(out, Math.sin(rad(roll))), right = footTurn(b.fig, up, d.clone().negate()), q = s === 'r' ? right : flipQ(right);
  const y = top - 0.003 - lowOf(b, s, q), pole = side(Y.clone().addScaledVector(out, Math.sin(rad(roll)))), calf = b.patch('calf ' + s, new RegExp(`^shin(_ease\\d)?_${s}$`));
  let p;
  const put = () => b.legTo(s, { p, q, pole });
  const reach = (bend) => { const h = b.joint('thigh_' + s), r = Math.sqrt(legSpan(b.fig, bend) ** 2 - (h.y - y) ** 2); p = V(h.x, y, h.z).addScaledVector(side(d), r); return put(); };
  const bend = bisect((k) => { reach(k); return b.gap(calf, Y, top) + 0.004; }, 0.5, 14), l = reach(bend);
  log?.(`нога ${s}: колено согнуто на ${l.knee.toFixed(1)}°, голеностоп ${say(p)}`);
  return { put, p, q };
}
/** Чем сидят: ягодицы и бёдра снизу. */
export const seatPart = (b) => b.patch('butt', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.68 && p[1] < 1.0 && p[2] < 0.08);
/** Высота таза над точкой (0, z), при которой ягодицы чуть вдавлены в коврик; legs() ставит ноги. */
export function sitDown(b, legs, { z = 0, top = TOP, sink = 0.004, from = 0.11 } = {}) {
  let y = from;
  for (let i = 0; i < 4; i++) { b.hipsAt(V(0, y, z)); legs(); y += top - sink - b.gap(seatPart(b), Y, 0); }
  b.hipsAt(V(0, y, z)); legs();
  return y;
}

/** Поставить кисть s в место { p, q }, локоть — в сторону pole. */
export function handTo(b, s, { p, q }, pole, { iters = 40, turn = 14, k = 60, wrist = 0, lim, rest } = {}) {
  const r = b.reach(s, (h) => [at(h.wrist, p), facing(h.m, q, turn), elbowTo(h, pole, k), rest?.(h) ?? 0], { iters, wrist, stiff: 0.3, lim: { hand: [-70, 58], ...lim } }), { hand, deviation, elbow, supination } = b.arm[s];
  const tilt = b.plant(s, q);
  return { s, error: r.error, tilt, hand, deviation, elbow, supination, miss: b.joint('hand_' + s).distanceTo(p) * 1000 };
}
export const armText = (r) => `${r.s}: мимо ${r.miss.toFixed(1)} мм, довёрнута ${r.tilt.toFixed(0)}°, запястье ${r.hand.toFixed(0)}/${r.deviation.toFixed(0)}, локоть ${r.elbow.toFixed(0)}, супинация ${r.supination.toFixed(0)}`;
/** Куда смотрит локоть: угол вокруг линии «плечо — кисть», 0 — вниз, плюс — наружу, °. */
export function swing(b, s, p, a) {
  const d = p.clone().sub(b.joint('upper_arm_' + s)).normalize(), down = Y.clone().negate().addScaledVector(d, d.y).normalize(), out = d.clone().cross(down).normalize();
  if (out.x * (s === 'r' ? -1 : 1) < 0) out.negate();
  return down.multiplyScalar(Math.cos(rad(a))).addScaledVector(out, Math.sin(rad(a)));
}

/** Оболочка стопы вокруг её длинной оси (от пятки к носку): на неё ложится ладонь. e — откуда считается угол. */
export function footShell(b, s, e = Y, w = b.world()) {
  const part = b.patch('foot ' + s, new RegExp(`^(foot|toes)_${s}$`)), P = b.surface(part, w), A = b.joint('foot_' + s, w), t = b.joint('toes_' + s, w).sub(A).normalize(), list = [];
  for (let i = 0; i < P.length; i += 3) { const v = V(P[i], P[i + 1], P[i + 2]); list.push([v, v.clone().sub(A).dot(t)]); }
  const lo = Math.min(...list.map((x) => x[1])), hi = Math.max(...list.map((x) => x[1])), mid = (a, c) => { const m = V(0, 0, 0); let n = 0; for (const [v, k] of list) { const x = (k - lo) / (hi - lo); if (x > a && x < c) { m.add(v); n++; } } return m.divideScalar(n); };
  const a = mid(0, 0.3), c = mid(0.55, 0.85), long = hi - lo;
  const shell = new Shell({ a, d: c.clone().sub(a), e, from: -0.08, to: long }).add(b.fig, b.patch('foot+shin ' + s, new RegExp(`^(shin|foot|toes)_${s}$`), (p) => p[1] < 0.2), w).done();
  return Object.assign(shell, { long });
}

const HAND = (s) => new RegExp(`^(hand|index|middle|ring|little|thumb)(_0\\d)?_${s}$`);
const PART = {
  кисть: HAND, предплечье: (s) => new RegExp(`^(forearm|radius)(_ease\\d)?_${s}$`), плечо: (s) => new RegExp(`^upper_arm(_ease\\d)?_${s}$`), бедро: (s) => new RegExp(`^thigh(_ease\\d)?_${s}$`),
  голень: (s) => new RegExp(`^shin(_ease\\d)?_${s}$`), стопа: (s) => new RegExp(`^(foot|toes)_${s}$`), корпус: () => /^(pelvis|spine|scapula|clavicle)/, голова: () => /^(head|neck)/,
};
export const piece = (b, name) => { const [n, s = ''] = name.split(' '); return b.patch('part ' + name, PART[n](s)); };
/** Как глубоко одна часть тела заходит в другую, мм (минус — внутри; 99 — далеко): пары «кисть r/голень r». */
export const inside = (b, pairs, w = b.world()) => pairs.map((p) => { const [a, c] = p.split('/'), r = into(b, piece(b, a), piece(b, c), w); return `${p} ${r.mm.toFixed(0)}${r.mm < -3 ? ` (${r.count} т., ${r.where.map((v) => v.toFixed(2)).join(' ')})` : ''}`; }).join(', ');
/** Самая низкая точка каждой части тела над ковриком, мм. */
export const floors = (b, top = TOP, w = b.world()) => ['корпус', 'голова', ...['бедро', 'голень', 'стопа', 'плечо', 'предплечье', 'кисть'].flatMap((n) => [n + ' r', n + ' l'])].map((n) => `${n} ${(b.gap(piece(b, n), Y, top, w) * 1000).toFixed(0)}`).join(', ');
export { SIDES, THREE, V, X, Y, Z, at, cm, deg, flip, flipQ, rad };

/**
 * Перекат на плечи: спина отрывается от коврика позвонок за позвонком и не скользит по нему, затылок лежит.
 * shape(w) → { spine: [5 сгибов], chest: наклон грудной клетки, ° (−90 — лёжа, −180 — вниз головой) }, legs(w) ставит ноги, base — на чём лежат плечи (сложенный плед), top — на чём голова.
 * Возвращает put(w).
 */
export function overhead(b, { shape, legs, top = TOP, base = top, volume = 2.2e-5, knots = 40, nape = [-12, 38] }, log) {
  const bed = cushion(b, { part: b.patch('torso', /^(pelvis|spine|scapula|clavicle|thigh)/, (p, n) => n[2] < 0.6 && p[1] > 0.7 && p[1] < 1.45), top: base, volume }), head = b.patch('nape head', /^head/, (p, n) => n[2] < -0.05), nape0 = b.patch('neck low', /^(neck|spine_05|clavicle|scapula)/), T = [];
  const set = (w) => { const g = shape(w); b.spine = { flexion: g.spine }; b.pitch = g.chest - g.spine.reduce((a, v) => a + v, 0); b.neck = { flexion: 0 }; b.shift.set(0, 0, 0); legs(w); };
  const z = rolling(b, bed, set, 120);
  for (let i = 0; i <= knots; i++) {
    set(i / knots);
    const r = bed.settle(), fit = () => bisect((k) => { b.neck = { flexion: k }; return b.gap(head, Y, top) + 0.003; }, ...nape);
    let neck = fit();
    for (let j = 0; j < 3; j++) { const deep = -0.009 - b.gap(nape0, Y, top); if (deep > 2e-4) { b.shift.y += deep; neck = fit(); } } // основание шеи не уходит глубоко в коврик
    T.push([b.shift.y, z(i / knots), neck]);
    if (i % (knots / 4) === 0) { b.shift.z = z(i / knots); log?.(`  ${i / knots}: таз ${b.pitch.toFixed(0)}°, шея ${neck.toFixed(1)}° на сустав, вдавлено ${(r.deep * 1000).toFixed(1)} мм, бёдра ${say(b.hips())}, плечо ${say(b.joint('upper_arm_r'))}, стопа ${say(b.joint('foot_r'))}, центр тяжести ${cm(b.com().z)}, опора ${cm(r.z + z(i / knots))}`); }
  }
  const at = table(knots, (w) => T[Math.round(w * knots)]);
  return (w) => { set(w); const [y, zz, n] = at(w); b.shift.set(0, y, zz); b.neck = { flexion: n }; };
}
/** Ноги вместе, поднятые или закинутые за голову: angle — от пола, ° (90 — вверх, больше — за голову); foot и toes — углы стопы. */
export function legsUp(b, angle, { foot, toes, bend = 4, inward = 2.8, turnin = 0.1 } = {}) {
  for (const s of SIDES) leg(b, s, { dir: legDir(s, angle, inward), bend, foot, toes, pole: V((s === 'r' ? 1 : -1) * turnin, Math.cos(rad(angle)), -Math.sin(rad(angle))) });
}

/**
 * Кисть s стоит на кончиках пальцев, как шатёр: x — запястье от середины, z — вдоль, slope — наклон кисти к полу, ° (90 — отвесно), out — пальцы наружу, °.
 * Пальцы смотрят назад; каждый согнут так, чтобы его кончик касался коврика. Возвращает { p, q }.
 */
export function fingertips(b, s, { x, z, slope, out, roll = 12, top = TOP }, log) {
  const { fig } = b, H = openHand(fig, { spread: 9, curl: [4, 16, 10], thumb: { thumb_01: { flexion: -4, abduction: 26, rotation: 0 }, thumb_02: { flexion: 4 }, thumb_03: { flexion: 8 } } }), a = rad(slope), o = rad(out), flat = V(-Math.sin(o), 0, -Math.cos(o));
  const dir = flat.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y, -Math.sin(a)), n = Y.clone().multiplyScalar(Math.cos(a)).addScaledVector(flat, Math.sin(a)), q = new THREE.Quaternion().setFromAxisAngle(dir, rad(roll)).multiply(H.turn(n, dir)), fingers = structuredClone(H.fingers);
  const low = (names) => {
    const { world } = fig.pose(Object.fromEntries(Object.entries(fingers).map(([k, v]) => [k + '_r', v]))), P = fig.surface(world, b.patch('tip ' + names, new RegExp(`^(${names})_0[23]_r$`))).P, m = new THREE.Matrix4().compose(V(0, 0, 0), q, V(1, 1, 1)).multiply(world[b.id('hand_r')].clone().invert()), v = V(0, 0, 0);
    let k = Infinity;
    for (let i = 0; i < P.length; i += 3) k = Math.min(k, v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m).y);
    return k;
  };
  // высота — по мизинцу, он короче всех и стоит почти отвесно; остальные разгибаются в основании, пока их кончики не окажутся на той же высоте
  fingers.little_02 = { flexion: 8 }; fingers.little_03 = { flexion: 4 };
  const bent = (f, v) => { fingers[f + '_01'] = { ...fingers[f + '_01'], flexion: v }; return low(f); }, plane = bent('little', 66 - slope), text = [];
  for (const f of ['ring', 'middle', 'index']) { const v = bisect((k) => bent(f, k) - plane, -42, 66 - slope); text.push(`${f} ${v.toFixed(0)}° (${((bent(f, v) - plane) * 1000).toFixed(1)})`); }
  const turn = (k) => { fingers.thumb_01 = { ...fingers.thumb_01, flexion: k }; return low('thumb') - plane; }, k = turn(-25) * turn(50) < 0 ? bisect(turn, -25, 50) : [-25, -4, 20, 50].sort((c, d) => Math.abs(turn(c)) - Math.abs(turn(d)))[0]; turn(k); text.push(`большой ${k.toFixed(0)}°`);
  const p = V(-x, top - 0.002 - plane, z);
  log?.(`кисть на кончиках пальцев: запястье ${say(p)}, ${text.join(', ')}, большой над ковриком ${((low('thumb') - plane) * 1000).toFixed(0)} мм`);
  b.fingers[s] = fingers;
  return { p, q };
}
