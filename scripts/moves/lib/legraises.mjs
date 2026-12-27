// Общее для подъёмов ног и обратных скручиваний: таз отрывается от опоры, ноги идут по заданному пути, пятки лежат на мяче.
import * as THREE from 'three';
import { V, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, along, at, cm, elbowTo, sign } from './body.mjs';
import { F, mix, sum } from './situps-floor.mjs';
import { air, backOf, lieDown } from './supine.mjs';
import { deep, legBy, say, turnOf } from './crunches.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { grab } from './still-abs.mjs';
import { root } from './solve.mjs';

/**
 * Лёжа на спине: грудь и голова лежат, таз подкручивается и отрывается от опоры снизу вверх. floor — высота опоры, legs(...) ставит ноги (сначала legs(0)),
 * top — сгибы позвоночника наверху снизу вверх, chest — наклон грудной клетки наверху, °; want и sink — как глубоко тело вдавлено в опору (PAD — для мягкой скамьи).
 * Возвращает { low, B, put(curl, ...ноги) }: curl — насколько таз подкручен, 0…1.
 */
export function hipCurl(b, { legs, floor = F, top = [15, 16, 15, 9, -3], chest = 1, want, sink = 0.004 }, log) {
  const B = backOf(b), low = lieDown(b, floor, () => legs(0), { want }, log), z0 = b.joint('spine_05').z, flat = low.pitch + 90 + sum(low.spine);
  const put = (curl, ...u) => {
    b.spine = { ...b.spine, flexion: mix(low.spine, top, curl) };
    b.pitch = -90 - sum(b.spine.flexion) + lerp(flat, chest, curl);
    legs(...u); b.rest(B.blades, Y, floor, sink);
    const j = b.joint('spine_05'); b.shift.x -= j.x; b.shift.z += z0 - j.z;
  };
  return { low, B, put };
}

/** Мягкая подушка скамьи: тело вдавлено в неё глубже, чем в коврик (для want и sink). */
export const PAD = { want: { seat: -12, loin: -4, ribs: -3, blades: -10, nape: -4 }, sink: 0.01 };
/**
 * Тело посчитано на ровной опоре высотой 0, тазобедренные суставы — у z = 0; здесь оно вместе со скамьёй встаёт на место:
 * tilt — ° головой вверх, top — высота подушки под тазом. Точка опоры в мире — onSlope(p, …).
 */
export function slope(b, { tilt, top }) { const h = onSlope(b.hips(), { tilt, top }); b.pitch += tilt; b.hipsAt(h); }
export const onSlope = (p, { tilt, top }) => p.clone().applyAxisAngle(X, rad(tilt)).add(V(0, top, 0));

/** Обе ноги на весу одинаково; части как в air из supine. */
export const pair = (b, leg) => SIDES.map((s) => air(b, s, leg));
/**
 * Обе ноги вместе, наклонённые в сторону: up — ° от пола (90 — вверх), side — ° вправо от человека (минус — влево), knee — сгиб коленей, close — на сколько ° бёдра и голени сведены,
 * toe — колени и носки чуть наружу, °.
 */
export function together(b, { up, side = 0, knee = 6, close = [4.6, 1.2], point = 44, toe = 7 }) {
  const dir = (a, out) => V(Math.sin(rad(out)), Math.cos(rad(out)) * Math.sin(rad(a)), Math.cos(rad(out)) * Math.cos(rad(a)));
  return SIDES.map((s) => { const k = sign(s), front = V(k * Math.sin(rad(toe)), Math.cos(rad(up)), -Math.sin(rad(up))); return legBy(b, s, { T: dir(up + knee * 0.5, -side - k * close[0]), S: dir(up - knee * 0.5, -side - k * close[1]), front, point }); });
}

/** Обе кисти держатся за неподвижное место p (правая, левая — отражение): axis — от большого пальца к мизинцу, pole — куда смотрит локоть. Возвращает put(). */
export function holdAt(b, { p, axis, pole, wrist = 0, girdle }, log) {
  for (const s of SIDES) Object.assign(b.arm[s], girdle);
  grab(b, 'r', { p, axis, pole, wrist }, log); b.mirror('r', ['arm']);
  return (iters = 40) => { const r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, pole, 120)], { wrist, stiff: 2, iters, lim: { hand: [-45, 45] } }); b.mirror('r', ['arm']); return r; };
}
/**
 * Лёжа на скамье, кисти держат рукоять за головой. bar — [за краем подушки, над ней, от середины до кулака], end — край подушки от таза, м (опора ровная, высота 0).
 * Возвращает { p, put() }: p — место правого кулака.
 */
export function overheadHold(b, { bar, end, wrist = 0, girdle = { protraction: 6, elevation: 14 }, pole = V(-0.35, 1, -0.1) }, log) {
  const p = V(-bar[2], bar[1], -(end + bar[0]));
  return { p, put: holdAt(b, { p, axis: V(-1, 0, 0), pole, wrist, girdle }, log) };
}
/**
 * Подкосы машины Смита (smith и smithopen, гриф ходит в плоскости z, половина ширины half): где за правый взяться на высоте y → { p, axis }.
 * Их концы — как в src/body/gear/squat.ts; толщина 5 × 5,5 см.
 */
export function smithBrace({ z, half = 0.6, y }) {
  const a = V(-half, 0.66, z - 0.177), c = V(-half, 0.05, z - 0.48);
  return { p: a.clone().lerp(c, (0.66 - y) / 0.61), axis: c.sub(a).normalize() };
}

/** Пальцы держат подушку толщиной 6 см сбоку: четыре лежат под ней, большой — сверху, запястье на 3,6 см выше неё (как в lib/legmach-curls.mjs). */
const CLAMP = Object.fromEntries([['index', [30, 11, 5]], ['middle', [30, 11, 5]], ['ring', [20, 14, 7]], ['little', [-4, 54, 27]], ['thumb', [33, 12, 5]]].flatMap(([f, a]) => a.map((flexion, i) => [`${f}_0${i + 1}`, i ? { flexion } : f === 'thumb' ? { flexion, abduction: 64, rotation: 10 } : { flexion, spread: 0 }])));
/**
 * Лёжа на плоской скамье, кисти держат края подушки у головы: ладонь прижата к её боку, пальцы под ней, большой палец сверху, локти смотрят вверх. Подушка толщиной 6 см.
 * behind — запястья дальше сустава головы, м; dir — куда смотрят пальцы. Возвращает put().
 */
export function headEdges(b, { top, width, behind = 0.16, dir = V(0.08, -1, -0.45), pole = V(-0.35, 1, -0.1), girdle = { protraction: 6, elevation: 14 } }, log) {
  const H = { ...openHand(b.fig, { spread: 0 }), fingers: CLAMP }, q = H.turn(V(-1, 0, 0), dir), p = V(-width / 2 - H.lift + 0.002, top + 0.036, b.joint('head').z - behind);
  dress(b, H);
  for (const s of SIDES) Object.assign(b.arm[s], girdle);
  b.aimAt('r', p, pole, -80);
  const put = (iters = 40) => { const r = planted(b, 'r', { p, q, pole, wrist: 0 }, { iters }); b.mirror('r', ['arm']); return r; };
  let r;
  for (let i = 0; i < 3; i++) r = put(120);
  const h = b.hand('r');
  log?.(`руки держат края скамьи: плечо ${say(h.shoulder)}, локоть ${say(h.elbow)}, запястье ${say(h.wrist)}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`);
  return put;
}

// ---------- резина через плечо ----------
/**
 * Кулаки у ключиц: ладони к себе, локти опущены, рукояти поперёк тела. Рука ставится у стоящего человека и дальше не двигается относительно груди.
 * hold — как рука держит рукоять (gripFor); x и y — середина рукояти, у стоящего человека, м; axis — от большого пальца к мизинцу; gap — от кулака до груди, м.
 */
export function atCollarbones(b, hold, { x = 0.16, y = 1.4, axis = V(0.9, -0.38, 0.05), elbow = V(-0.5, -1, -0.4), gap = 0.008, girdle = { protraction: 2, elevation: 2 } } = {}, log) {
  const a = new Body(b.fig, hold), dir = axis.clone().normalize(), p = V(-x, y, 0.16), fist = /^(hand|(index|middle|ring|little|thumb)_0\d)_r$/, chest = /^(spine_0\d|clavicle_r|scapula_r|upper_arm(_ease\d)?_r)$/;
  for (const s of SIDES) Object.assign(a.arm[s], girdle);
  let first = true;
  const far = (z) => { p.z = z; if (first) { grab(a, 'r', { p, axis: dir, pole: elbow }); first = false; } a.reach('r', (h) => [at(h.hold, p), along(h.dir, dir), elbowTo(h, elbow, 120)], { stiff: 1, iters: 120, lim: { hand: [-40, 40] } }); return deep(a, fist, chest) - gap * 1000; };
  let z = 0.18;
  while (far(z) > 12 && z > 0.08) z -= 0.006; // дальше поиска into промежуток не измеряется
  root(far, z, z - 0.003, 0.2, 14);
  const h = a.hand('r');
  log?.(`кулаки у ключиц: плечо ${say(h.shoulder)}, рукоять ${say(h.hold)}, запястье ${say(h.wrist)}, локоть ${say(h.elbow)}, до груди ${deep(a, fist, chest).toFixed(1)} мм, ${a.text()}`);
  b.setArm('r', a.arm.r); b.mirror('r', ['arm']);
}
/** Выпуклая оболочка точек [z, y], против часовой стрелки. */
function hull(pts) {
  const p = [...pts].sort((a, c) => a[0] - c[0] || a[1] - c[1]), turn = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
/**
 * Резина от правого кулака через плечо к точке foot [y, z] в той же вертикальной плоскости: натянута, лежит на коже. r — её радиус, m.
 * Возвращает функцию (world) → { way: [[y, z], …] — count точек от кулака до опоры, len: длина, м, x, tracks — путь для снаряда benchtube }: по три точки в tube0, tube1, … (длинные записи приложение считает поворотом).
 */
export function overShoulder(b, { foot, r, count = 12 }) {
  const part = b.patch('shoulder slice', /^(spine_0[2345]|scapula_r|clavicle_r|upper_arm(_ease\d)?_r|neck_0\d)$/, (p) => p[0] < -0.1 && p[0] > -0.24 && p[1] > 1.15);
  return (w = b.world()) => {
    const h = b.hand('r', w).hold, P = b.surface(part, w), slice = [], a = [h.z, h.y], c = [foot[1], foot[0]];
    for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i] - h.x) < 0.012) slice.push([P[i + 2], P[i + 1]]);
    // спереди, через верх плеча, назад — это обход оболочки против часовой стрелки; если плечо не мешает, резина прямая
    const H = hull([...slice, a, c]), n = H.length, i = H.indexOf(a), k = H.indexOf(c), l = [];
    if (i < 0 || k < 0) throw new Error('резина проходит сквозь тело');
    for (let j = i; ; j = (j + 1) % n) { l.push(H[j]); if (j === k) break; }
    // отступ от кожи на радиус: наружу от середины плеча
    const mid = slice.reduce((s, q) => [s[0] + q[0] / slice.length, s[1] + q[1] / slice.length], [0, 0]);
    const line = l.map((q, j) => { if (!j || j === l.length - 1) return q; const [u, v] = [l[j + 1][0] - l[j - 1][0], l[j + 1][1] - l[j - 1][1]], m = Math.hypot(u, v) || 1; let e = [-v / m, u / m]; if (e[0] * (q[0] - mid[0]) + e[1] * (q[1] - mid[1]) < 0) e = [-e[0], -e[1]]; return [q[0] + e[0] * (r + 0.001), q[1] + e[1] * (r + 0.001)]; });
    // точки на изгибе — через равные доли, первая и последняя — кулак и опора
    const bend = line.slice(1, -1), at2 = [0];
    for (let j = 1; j < bend.length; j++) at2.push(at2.at(-1) + Math.hypot(bend[j][0] - bend[j - 1][0], bend[j][1] - bend[j - 1][1]));
    const pick = (s) => { let j = 1; while (j < bend.length - 1 && at2[j] < s) j++; if (bend.length < 2) return bend[0]; const t = Math.min(1, Math.max(0, (s - at2[j - 1]) / (at2[j] - at2[j - 1] || 1))); return [lerp(bend[j - 1][0], bend[j][0], t), lerp(bend[j - 1][1], bend[j][1], t)]; };
    const pts = [a, ...(bend.length ? Array.from({ length: count - 2 }, (_, j) => pick((at2.at(-1) * j) / (count - 3))) : Array.from({ length: count - 2 }, (_, j) => [lerp(a[0], c[0], (j + 1) / (count - 1)), lerp(a[1], c[1], (j + 1) / (count - 1))])), c];
    const len = pts.slice(1).reduce((s, q, j) => s + Math.hypot(q[0] - pts[j][0], q[1] - pts[j][1]), 0);
    const way = pts.map(([z, y]) => [round(y), round(z)]);
    return { way, len, x: h.x, tracks: Object.fromEntries(Array.from({ length: count / 3 }, (_, j) => ['tube' + j, way.slice(j * 3, j * 3 + 3).flat()])) };
  };
}

/** Насколько бёдра и колени не достают до груди, мм (минус — вдавлены). */
export const kneesToChest = (b) => deep(b, /^(thigh|shin)(_ease\d)?_r$/, /^(spine_0[2345]|clavicle_r|scapula_r)$/);

/** Самая низкая точка стоп над опорой floor, м. */
export const soleOver = (b, floor = F, w = b.world()) => Math.min(...SIDES.map((s) => b.gap(b.patch('foot_' + s, new RegExp(`^(foot|toes)_${s}`)), Y, floor, w)));
/** Угол бедра, при котором стопы на высоте over над опорой: leg(угол) ставит ноги. */
export const lowThigh = (b, leg, over, from = 20, floor = F) => root((a) => { leg(a); return (soleOver(b, floor) - over) * 1000; }, from, from + 1, 1e-3, 40);

/**
 * Пятки и низ голеней лежат на мяче (r, flat — как у снаряда ball). leg — нога для air без угла голени; ahead — середина мяча дальше голеностопа, м; sink — вмятина, м.
 * put() ставит ноги: до pin() угол голени подбирается под мяч, после — стопы стоят на месте. Возвращает { put, pin }, pin() → середина мяча.
 */
export function onBall(b, { r, flat, leg, ahead = 0.02, sink = 0.004, from = 6 }, log) {
  let feet = null, c = null, shin = from;
  const part = b.patch('shank', /^(shin|foot|toes)(_ease\d)?_[rl]$/), far = () => { const P = b.surface(part); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - r; };
  const free = () => {
    shin = root((a) => { SIDES.forEach((s) => air(b, s, { ...leg, shin: a })); c = V(0, r - flat, b.joint('foot_r').z + ahead); return (far() + sink) * 1000; }, shin, shin + 1, 1e-3, 30);
  };
  return {
    put() { if (!feet) return free(); SIDES.forEach((s) => b.legTo(s, feet[s])); },
    pin() {
      const w = b.world();
      feet = Object.fromEntries(SIDES.map((s) => [s, { p: b.joint('foot_' + s, w), q: turnOf(w[b.id('foot_' + s)]), pole: V(sign(s) * 0.06, 0.3, -1) }]));
      log?.(`ноги на мяче: голень под ${shin.toFixed(1)}° к полу, колено ${b.leg.r.shin.flexion.toFixed(0)}°, голеностоп ${b.joint('foot_r', w).toArray().map((v) => (v * 100).toFixed(1)).join(' ')}, мяч z ${(c.z * 100).toFixed(1)}, до мяча ${(far() * 1000).toFixed(1)} мм`);
      return c;
    },
  };
}
export { THREE };
