// Пакет matdead: лёжа на спине, поясница прижата, туловище неподвижно — двигаются только ноги и руки, живот и рёбра видно дышат.
// Голова — к −z, лицом вверх; верх коврика — F; тазобедренные суставы — в z = 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, X, Y, along, at, cm, elbowTo, facing, sign, spin, xyz } from './body.mjs';
import { armTo } from './flow-limbs.mjs';
import { side, sideQ, twoHands } from './deadbug-prone.mjs';
import { arc, armSpan, legSpan } from './yoga-floor.mjs';
import { gripFor } from './grip.mjs';
import { openHand } from './hands.mjs';
import { mixHands } from './plankwork.mjs';
import { into } from './stretch2-skin.mjs';
import { BREATHING, breathe, lungs, tide } from './breath-air.mjs';
import { F } from './situps-floor.mjs';
import { cycle } from './cycle.mjs';
import { floorReport } from './pilates-supine.mjs';
import { air, backOf, lieDown } from './supine.mjs';
import { ring, strap } from './bands-ring.mjs';
import { root } from './solve.mjs';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);
const HAND = (s) => new RegExp(`^(hand|thumb|index|middle|ring|little).*_${s}$`);

/** Согнутая нога, стопа целиком на коврике: место голеностопа. */
export const STAND = { x: 0.1, z: 0.47, yaw: 6 };
/** Колени над тазом, голени параллельны полу, стопы без напряжения. */
export const TABLE = { thigh: 90, shin: 0, x: 0.085, point: 20, out: 0.1 };
/** Живот и рёбра в конце выдоха и в конце вдоха, когда пресс напряжён и поясница прижата. */
export const OUT = [-0.22, -0.12], IN = [0.2, 0.32];

/**
 * Лечь и больше не двигать туловищем. legs(b) ставит ноги, как они стоят в начале; want — см. lieDown.
 * Возвращает { b, air([живот, рёбра]) }.
 */
export function still(fig, { legs, want = { loin: -4, ribs: -2 } }, log) {
  const own = lungs(fig), b = new Body(own);
  lieDown(b, F, () => legs(b), { want }, log);
  return { b, air: (a) => { breathe(own, a); return a; } };
}
/** Дыхание по отрезкам ритма: to[id] — [живот, рёбра] к концу отрезка с таким id. */
export const inTime = (rhythm, to) => { const keys = rhythm.phases.map((p) => [p.to, ...to[p.id]]); return tide([[0, ...keys.at(-1).slice(1)], ...keys]); };
/** Повтор: limbs(u, t) ставит руки и ноги, breath — дыхание по отрезкам (inTime) или своё, функцией от времени. В конце — отчёт, не висит ли тело и не проходит ли сквозь коврик. */
export function quiet(S, log, { rhythm, limbs, breath, levels, gear, ...more }) {
  const { b } = S, wave = typeof breath === 'function' ? breath : inTime(rhythm, breath);
  const out = cycle(b, log, { rhythm, pose: (u, t) => { const a = S.air(wave(t)), r = limbs(u, t) ?? {}; return { at: r.at, tracks: { ...r.tracks, air: a } }; }, levels, gear: (...a) => [...gear(...a), BREATHING], ...more });
  S.air([0, 0]);
  floorReport(b, out.frames, F, log);
  return out;
}

// ---------- руки ----------
/** Прямые руки: put(s, k) — k = 0 над плечом, 1 — за головой у самого пола; ладони смотрят друг на друга. out — кисти чуть шире плеч, low — на сколько ° рука уходит назад. */
export function overhead(b, { bend = 4, out = 0.05, low = 88, girdle = [[3, 0], [0, 9]] } = {}) {
  const { soft } = twoHands(b.fig), l = armSpan(b.fig, bend);
  for (const s of SIDES) { b.fingers[s] = soft.fingers; b.aim(s, { u: Y, m: V(0, 0, -1), bend, twist: 0 }); }
  return (s, k) => {
    Object.assign(b.arm[s], { protraction: lerp(...girdle[0], k), elevation: lerp(...girdle[1], k) });
    const turn = spin(X, -low * k), dir = V(-out, 1, 0).normalize().applyQuaternion(turn);
    return armTo(b, s, { p: (S) => S.clone().addScaledVector(side(s, dir), l), q: sideQ(s, soft.turn(V(-1, 0, 0).applyQuaternion(turn), dir)), pole: side(s, V(-0.6, 0, 0.8).applyQuaternion(turn)) }, { straight: -8 });
  };
}

/** Где сейчас кисть: { p — запястье, q — её поворот, fingers, pole — куда смотрит локоть } — чтобы рука могла сюда вернуться (handWay). */
export const spotOf = (b, s, pole, w = b.world()) => ({ p: b.joint('hand_' + s, w), q: turnOf(w[b.id('hand_' + s)]), fingers: b.fingers[s], pole });
/**
 * Рука переходит из места a в место c (см. spotOf), k — доля пути. Запястье идёт по дуге вокруг плеча; на полпути рука короче на lift, уходит наружу на out и вверх на up, м.
 */
export function handWay(b, s, a, c, k, { lift = 0.06, out = 0, up = 0 } = {}) {
  const h = 4 * k * (1 - k), q = a.q.clone().slerp(c.q, k);
  b.fingers[s] = k <= 0 ? a.fingers : k >= 1 ? c.fingers : mixHands(a.fingers, c.fingers, k);
  const p = (S) => { const A = a.p.clone().sub(S), C = c.p.clone().sub(S), l = lerp(A.length(), C.length(), k) - lift * h; return arc(A, C, k).multiplyScalar(l).add(S).add(V(sign(s) * out * h, up * h, 0)); };
  return armTo(b, s, { p, q, pole: arc(a.pole, c.pole, k) }, { straight: -8 });
}

/** Кулаки над плечами держат концы ленты: put(s, to) — to точка, куда лента уходит из кулака (кисть поворачивается за ней). spot — кулак от плеча: [наружу, вверх, к стопам], м. */
export function fistsUp(b, { r = 0.009, spot = [0.055, 0.562, 0.03], pole = V(-0.8, 0, 0.5) } = {}, log) {
  const { grip, offset } = gripFor(b.fig, r, 0, log);
  b.grasp({ grip, offset });
  for (const s of SIDES) { Object.assign(b.arm[s], { protraction: 3, elevation: 0 }); b.aim(s, { u: V(sign(s) * 0.1, 1, 0.05), m: V(0, 0, -1), bend: 14, twist: 0 }); }
  const S = b.joint('upper_arm_r'), P = V(S.x - spot[0], S.y + spot[1], S.z + spot[2]);
  return (s, to, iters = 40) => {
    const p = side(s, P), dir = to.clone().sub(p).normalize(), e = b.reach(s, (h) => [at(h.hold, p, 2000), along(h.dir, dir, 8), elbowTo(h, side(s, pole), 40)], { iters, wrist: 0, stiff: 2, lim: { hand: [-32, 32], deviation: [-22, 26], supination: [-140, -20] } });
    return { p, ...e };
  };
}

/**
 * Лента обмотана вокруг обеих стоп, концы — в кулаках: от кулака к наружному краю подошвы, поперёк неё, от внутреннего края — ко второй стопе. Вокруг каждой стопы — виток (снаряд footwrap): без него лента соскочила бы.
 * above — от сустава пальцев к пятке, м. tracks(world) — места подошв, edge(s, world) — откуда лента уходит к кулаку, gear(tracks, log) — снаряды.
 */
export function soleBand(b, { above = 0.04, width = 0.042, thick = 0.0035, squeeze = 0.55, out = 0.003, tight = 1.06 } = {}, log) {
  const rest = b.fig.pose({}).world, own = Object.fromEntries(SIDES.map((s) => {
    const o = ring(b, s, 'foot', { above, reach: 0.034 }), row = o.skin.r[(o.skin.r.length - 1) / 2], pts = row.map((v, i) => { const a = (i / row.length) * 2 * Math.PI; return V(Math.sin(a) * v, 0, Math.cos(a) * v).multiplyScalar(1e-3); });
    // в осях витка: down — к подошве, x — к левому боку человека; края подошвы — самые дальние точки сечения наискось вниз
    const down = V(0, -1, 0).applyQuaternion(new THREE.Quaternion(...o.pose(rest).slice(3)).normalize().invert()).setY(0).normalize(), left = V(1, 0, 0).applyQuaternion(new THREE.Quaternion(...o.pose(rest).slice(3)).normalize().invert()).setY(0), wide = left.addScaledVector(down, -left.dot(down)).normalize();
    const corner = (k) => { const d = wide.clone().multiplyScalar(0.6 * k).addScaledVector(down, 0.8), top = Math.max(...pts.map((p) => p.dot(d))), near = pts.filter((p) => p.dot(d) > top - 0.002), c = near.reduce((p, q) => p.add(q), V(0, 0, 0)).divideScalar(near.length); return c.addScaledVector(d, top - c.dot(d)).addScaledVector(wide, k * out).addScaledVector(down, -0.002); };
    const [A, B] = [corner(-1), corner(1)], x = B.clone().sub(A), half = x.length() / 2, along = V(0, 1, 0); // ось z опоры — вдоль стопы: поперёк ленты
    const local = new THREE.Matrix4().makeBasis(x.normalize(), along.clone().cross(x), along).setPosition(A.add(B).multiplyScalar(0.5)), back = seven(local.clone().invert());
    log?.(`подошва ${s}: край до края ${cm(half * 2)} см`);
    return [s, { o, local, half, back }];
  }));
  const place = (s, world) => { const v = own[s].o.pose(world); return new THREE.Matrix4().compose(V(...v), new THREE.Quaternion(...v.slice(3)).normalize(), V(1, 1, 1)).multiply(own[s].local); };
  const track = { r: 'soleR', l: 'soleL' }, belt = strap('belt', [{ fist: 'r' }, ...SIDES.map((s) => ({ track: track[s], half: round(own[s].half), squeeze })), { fist: 'l' }], { width, thick, loop: false, tight });
  return {
    tracks: (world) => Object.fromEntries(SIDES.map((s) => [track[s], seven(place(s, world))])),
    edge: (s, world = b.world()) => V(sign(s) * own[s].half, 0, 0).applyMatrix4(place(s, world)),
    gear: (tracks, log) => [belt.gear(tracks, log), ...SIDES.map((s) => ({ kind: 'footwrap', track: track[s], at: own[s].back, skin: own[s].o.skin, width: round(width + 0.003), thick: 0.0045, lift: 0.003 }))],
  };
}
/** Место и поворот матрицы семью числами. */
const seven = (m) => { const p = V(0, 0, 0), q = new THREE.Quaternion(); m.decompose(p, q, V(0, 0, 0)); return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))]; };

/**
 * Ладонь лежит на теле (spot — из onSkin), локоть — на коврике, даже если кисть высоко на груди. Наклон плеча ищется делением пополам: у restingArm с floor он у высоко лежащей кисти теряется.
 * Возвращает put(iters): поставить руку, куда сейчас уехала ладонь; локоть остаётся на своей высоте.
 */
export function laidArm(b, s, spot, { floor = F, sink = 0.003, from = 15, to = 85 } = {}, log) {
  const k = -sign(s), flesh = b.patch(`локоть ${s}`, new RegExp(`^(forearm|upper_arm_ease2).*_${s}$`), undefined, 0.5), lim = { hand: [-75, 60], deviation: [-30, 35] };
  const aside = (h, way) => { const d = h.wrist.clone().sub(h.shoulder).normalize(), e = h.elbow.clone().sub(h.shoulder), o = way.clone().addScaledVector(d, -way.dot(d)).normalize(); return [e.dot(d.clone().cross(o)) * 200, Math.min(0, e.dot(o)) * 200]; };
  const put = (elbow, iters) => { const { p, q } = spot(), r = b.reach(s, (h) => [at(h.wrist, p), facing(h.m, q, 14), elbow(h)], { iters, wrist: 0, stiff: 0.2, lim }); return { ...r, tilt: b.plant(s, q) }; };
  const lie = (a) => { const way = V(k * -Math.cos(rad(a)), -Math.sin(rad(a)), 0); b.aimAt(s, spot().p, way, -80); put((h) => aside(h, way), 120); return b.gap(flesh, Y, floor) + sink; };
  let [a, z] = [from, to];
  if (lie(a) < 0 || lie(z) > 0) log?.(`локоть ${s} до коврика не достаёт`);
  for (let i = 0; i < 12; i++) { const m = (a + z) / 2; if (lie(m) > 0) a = m; else z = m; }
  lie(a);
  const high = b.joint(`forearm_${s}`).y, rest = (iters = 40) => put((h) => (h.elbow.y - high) * 400, iters), r = rest(100);
  log?.(`локоть ${s} на коврике: плечо опущено на ${a.toFixed(0)}°, высота ${cm(high)} см; ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text(s)}`);
  return rest;
}

/**
 * Руки лежат на полу ладонями вверх и скользят к голове: from и to — [плечо от бокового направления к голове, сгиб локтя], °. Высота локтя и кисти подбирается по коже.
 * put(u) ставит обе руки: 0 — from, 1 — to.
 */
export function slideArms(b, { from, to, knots = 10, girdle = [-4, 7], sink = 0.003, soft = 0.009 }, log) {
  const H = openHand(b.fig, { spread: 1, curl: [[10, 12, 14, 16], [14, 16, 18, 20], [8, 10, 12, 12]], thumb: { thumb_01: { flexion: 4, abduction: 8, rotation: 4 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 12 } } });
  for (const s of SIDES) b.fingers[s] = H.fingers;
  const rest = b.fig.pose({}).world, near = (n, r) => { const J = b.fig.joint(rest, n); return (p) => Math.hypot(p[0] - J.x, p[1] - J.y, p[2] - J.z) < r; }, FOREARM = /^(forearm|radius)(_ease\d)?_r$/;
  const elbow = b.patch('локоть r', /^(forearm|upper_arm)(_ease\d)?_r$/, near('forearm_r', 0.055)), wrist = b.patch('запястье r', FOREARM, near('hand_r', 0.07)), whole = b.patch('предплечье r', FOREARM), hand = b.patch('кисть r', HAND('r')), L1 = 0.2708, L2 = 0.2476;
  const place = (u, he, hw, tip) => {
    const [a, e] = [0, 1].map((i) => lerp(from[i], to[i], u)), plan = (x) => V(-Math.cos(rad(x)), 0, -Math.sin(rad(x))), dir = plan(a + e), rise = (hw - he) / L2;
    Object.assign(b.arm.r, { elevation: lerp(...girdle, u), protraction: 0 });
    const E = (S) => { const y = (he - S.y) / L1; return plan(a).multiplyScalar(L1 * Math.sqrt(1 - y * y)).setY(he - S.y).add(S); };
    const r = armTo(b, 'r', { p: (S) => E(S).addScaledVector(dir, L2 * Math.sqrt(1 - rise * rise)).setY(hw), q: H.turn(V(0, -Math.cos(rad(tip)), 0).addScaledVector(dir, -Math.sin(rad(tip))), dir.clone().multiplyScalar(Math.cos(rad(tip))).setY(-Math.sin(rad(tip)))), pole: (S) => E(S).sub(S) }, { straight: -8 });
    b.mirror('r', ['arm']);
    return r;
  };
  b.aim('r', { u: V(-1, -0.2, 0), m: V(0, 0, -1), bend: 90, twist: 0 });
  const rows = Array.from({ length: knots + 1 }, (_, i) => {
    let he = F + 0.05, hw = F + 0.04, tip = 5, up = 0; // up — насколько мышцы предплечья приподнимают локоть и запястье: сами они приминаются не больше чем на soft
    for (let k = 0; k < 60; k++) { place(i / knots, he, hw, tip); const w = b.world(); up = Math.max(0, up - (b.gap(whole, Y, F, w) + soft) * 0.4); he -= (b.gap(elbow, Y, F, w) + sink - up) * 0.8; hw -= (b.gap(wrist, Y, F, w) + sink - up) * 0.8; tip += (b.gap(hand, Y, F, w) + sink) * 300; }
    return V(he, hw, tip / 100);
  }), curve = new THREE.CatmullRomCurve3(rows, false, 'catmullrom', 0.5);
  const put = (u) => { const h = curve.getPoint(clamp(u, 0, 1)); return place(u, h.x, h.y, h.z * 100); };
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { const r = put(u); log?.(`руки ${u}: локоть ${r.bend.toFixed(0)}° ${xyz(b.joint('forearm_r'))}, запястье ${xyz(b.joint('hand_r'))}, скрутка ${r.supination.toFixed(0)}°, над полом локоть ${cm(b.gap(elbow, Y, F))}, запястье ${cm(b.gap(wrist, Y, F))}, всё предплечье ${cm(b.gap(whole, Y, F))}, кисть ${cm(b.gap(hand, Y, F))} см, кисть наклонена на ${(curve.getPoint(u).z * 100).toFixed(0)}°`); }
  return put;
}

// ---------- голова ----------
/**
 * Затылок всё время лежит на коврике, подбородок втягивается: put(k) — 0 шея расслаблена, подбородок чуть вверх, 1 — подбородок ближе к горлу, шея сзади вытянута и ближе к полу.
 * face — наклон лица [в покое, втянут], ° (плюс — подбородок к груди); arch — сгиб среднего сустава шеи.
 */
export function chinIn(b, { face = [-8, 2.5], arch = [-18, 10], knots = 8, sink = 0.003 } = {}, log) {
  const B = backOf(b), chest = b.pitch + 90 + b.spine.flexion.reduce((s, v) => s + v, 0), rest = b.fig.pose({}).world, C = b.fig.joint(rest, 'neck_02'), neck = b.patch('шея сзади', /^neck/, (p, n) => n[2] < -0.5 && Math.abs(p[1] - C.y) < 0.02 && Math.abs(p[0]) < 0.03);
  const face0 = b.patch('лицо', /^head/, (p) => Math.abs(p[0]) < 0.02), R = b.surface(face0, rest), mark = (score) => { let k = 0; for (let i = 0; i < R.length; i += 3) if (score(R[i + 1], R[i + 2]) > score(R[k + 1], R[k + 2])) k = i; return () => { const P = b.surface(face0); return V(P[k], P[k + 1], P[k + 2]); }; };
  const chin = mark((y, z) => z - 1.2 * y), back = mark((y, z) => -z - 0.2 * Math.abs(y - b.fig.joint(rest, 'head').y - 0.06));
  const set = (k, n1) => { const n2 = lerp(...arch, k); b.neck = { flexion: [n1, n2, lerp(...face, k) - chest - n1 - n2] }; };
  const rows = Array.from({ length: knots + 1 }, (_, i) => root((v) => { set(i / knots, v); return (b.gap(B.nape, Y, F) + sink) * 1000; }, -4, -3, 1e-3));
  const put = (k) => { const x = clamp(k, 0, 1) * knots, i = Math.min(knots - 1, Math.floor(x)), [p, q, r, s] = [-1, 0, 1, 2].map((d) => rows[clamp(i + d, 0, knots)]), f = x - i; set(k, q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)))); };
  put(0); const T0 = chin(), H0 = b.joint('head'), O0 = back();
  for (const k of [0, 0.5, 1]) { put(k); const T = chin(), w = b.world(); log?.(`подбородок ${k}: шея ${b.neck.flexion.map((v) => v.toFixed(1)).join(' ')}, затылок над ковриком ${cm(b.gap(B.nape, Y, F, w))}, шея сзади ${cm(b.gap(neck, Y, F, w))} см; подбородок ${xyz(T)} ушёл на ${cm(T.distanceTo(T0))} см (${T.clone().sub(T0).toArray().slice(1).map(cm).join(' ')}), затылок ${xyz(O0)} — на ${back().sub(O0).toArray().slice(1).map(cm).join(' ')}, сустав головы — на ${b.joint('head', w).sub(H0).toArray().slice(1).map(cm).join(' ')}; суставы ${['neck_01', 'neck_02', 'head'].map((n) => b.joint(n, w).toArray().slice(1).map(cm).join(':')).join(' ')}`); }
  return put;
}

// ---------- ноги ----------
/**
 * Пятка скользит по коврику: put(s, u) — u = 0 стопа стоит целиком, колено согнуто; 1 — нога прямая, носок вверх. Угол в голеностопе почти не меняется:
 * голень опускается — носок сам поднимается, пятка всё время на коврике. far: bend — сгиб колена у прямой ноги, up — наклон подошвы к полу в конце.
 */
export function slider(b, { stand = STAND, far = {} } = {}, log) {
  const end = { x: 0.095, yaw: 9, bend: 6, up: 67, ...far };
  let shin = null, ends = null;
  const place = (s, u, z) => {
    const m = sign(s), x = lerp(stand.x, end.x, u), yaw = lerp(stand.yaw, end.yaw, u), h = b.joint('thigh_' + s), pole = V(m * lerp(0.1, 0.06, u), 1, 0);
    let up = u >= 1 ? end.up : shin ? end.up * u : 0, r, p, now;
    for (let i = 0; i < 12; i++) {
      const o = b.heelOn(s, { x, z: 0, y: F, yaw, up });
      p = V(o.p.x, o.p.y, z ?? h.z + Math.sqrt(legSpan(b.fig, end.bend) ** 2 - (o.p.x - h.x) ** 2 - (o.p.y - h.y) ** 2));
      r = b.legTo(s, { p, q: o.q, pole });
      const k = b.joint('shin_' + s);
      now = deg(Math.atan2(k.y - p.y, p.z - k.z));
      if (!shin || u >= 1) break;
      const next = clamp((end.up * (shin[0] - now)) / (shin[0] - shin[1]), 0, end.up);
      if (Math.abs(next - up) < 1e-4) break;
      up = next;
    }
    return { ...r, z: p.z, up, shin: now };
  };
  const near = place('r', 0, stand.z), away = place('r', 1);
  shin = [near.shin, away.shin]; ends = [stand.z, away.z];
  const put = (s, u) => place(s, u, lerp(...ends, u));
  const calf = b.patch('икра', /^(shin|thigh)(_ease\d)?_r$/), heel = b.patch('стопа r', /^(foot|toes)_r/);
  for (const u of [0, 0.02, 0.25, 0.5, 0.75, 1]) { const r = put('r', u); log?.(`скольжение ${u}: колено ${r.knee.toFixed(0)}°, подошва ${r.up.toFixed(0)}°, голеностоп ${xyz(b.joint('foot_r'))}, пятка над ковриком ${cm(b.gap(heel, Y, F))}, нога ${cm(b.gap(calf, Y, F))} см`); }
  return put;
}

/**
 * Согнутое колено раскрывается в сторону: стопа перекатывается на наружный край и не скользит, голень и бедро поворачиваются вокруг линии таз — голеностоп.
 * put(s, a) — a ° от отвесного положения; share — какую долю этого поворота повторяет стопа.
 */
export function opener(b, { stand = STAND, share = 1, max = 70 } = {}, log) {
  b.step('r', { y: F, ...stand, pole: V(-0.1, 1, 0) });
  const w = b.world(), A = b.joint('foot_r', w), Q = new THREE.Quaternion().setFromRotationMatrix(w[b.id('foot_r')]), T = b.joint('toes_r', w).sub(A).setY(0).normalize();
  const part = b.patch('стопа r', /^(foot|toes)_r/), P = b.surface(part, w), v = [], out = T.clone().cross(Y); // out — в сторону от середины тела
  for (let i = 0; i < P.length; i += 3) v.push([(P[i] - A.x) * out.x + (P[i + 2] - A.z) * out.z, P[i + 1] - A.y]);
  // перекат: у точки касания нет скорости вдоль пола, поэтому голеностоп уходит наружу на свою высоту над ней за каждый радиан
  const rows = [], STEP = 0.5, low = (a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); let m = Infinity; for (const [x, y] of v) m = Math.min(m, y * c - x * s); return -m; };
  for (let a = 0, x = 0; a <= max + STEP; a += STEP) { const h = low(a); rows.push([x, h]); x += h * rad(STEP); }
  const at = (a) => { const x = clamp(a / STEP, 0, rows.length - 1.001), i = Math.floor(x); return [0, 1].map((k) => lerp(rows[i][k], rows[i + 1][k], x - i)); };
  const put = (s, a) => {
    const roll = a * share, [x, h] = at(roll), p = A.clone().addScaledVector(out, x).setY(F - 0.002 + h), H = side(s, b.joint('thigh_' + s)), way = p.clone().sub(H).normalize();
    // колено: в плоскости, повёрнутой на a вокруг линии таз — голеностоп; в начале оно смотрит чуть наружу, как у стоящей стопы
    const up = V(-0.1, 1, 0).addScaledVector(way, -V(-0.1, 1, 0).dot(way)).normalize(), aside = V(-1, 0, 0).addScaledVector(way, way.x).normalize();
    const flat = aside.addScaledVector(up, -aside.dot(up)).normalize(), pole = up.multiplyScalar(Math.cos(rad(a))).addScaledVector(flat, Math.sin(rad(a)));
    const turn = Q.clone().premultiply(spin(T, roll));
    return { ...b.legTo(s, { p: side(s, p), q: sideQ(s, turn), pole: side(s, pole) }), x };
  };
  for (const a of [0, max * 0.4, max * 0.8]) { const r = put('r', a); log?.(`раскрыто на ${a.toFixed(0)}°: колено ${xyz(b.joint('shin_r'))}, сгиб ${r.knee.toFixed(0)}°, голеностоп ${xyz(b.joint('foot_r'))}, стопа над ковриком ${cm(b.gap(part, Y, F))} см`); }
  put('r', 0);
  return put;
}

/**
 * Прямая нога: put(s, u) — u = 0 лежит пяткой на коврике, 1 — поднята так, что колено на высоте high. bend — сгиб колена [лёжа, на весу]: сначала напрягается бедро и колено выпрямляется.
 * point — носок от себя (0 — на себя, под прямым углом).
 */
export function straightLeg(b, { high, bend = [8, 3], point = 6, x = 0.095, yaw = 6 } = {}, log) {
  const heel = b.patch('стопа r', /^(foot|toes)_r/), to = (a, k) => ({ thigh: a + bend[k] / 2, shin: a - bend[k] / 2, x, point, yaw, out: 0.05 });
  const low = root((a) => { air(b, 'r', to(a, 0)); return (b.gap(heel, Y, F) + 0.003) * 1000; }, -3, -2, 1e-3), top = root((a) => { air(b, 'r', to(a, 1)); return (b.joint('shin_r').y - high) * 100; }, 45, 46, 1e-3);
  const put = (s, u) => { const a = lerp(low, top, u), k = s5(Math.min(1, u / 0.12)), [p, q] = [0, 1].map((i) => to(a, i)); return { ...air(b, s, { ...p, thigh: lerp(p.thigh, q.thigh, k), shin: lerp(p.shin, q.shin, k) }), a }; };
  log?.(`прямая нога: от ${low.toFixed(1)}° до ${top.toFixed(1)}° к полу`);
  put('r', 0);
  return Object.assign(put, { low, top });
}
/** Насколько кисть заходит в тело, мм: части — туловище, своё бедро. */
export const handIn = (b, s, re) => into(b, b.patch(`вся кисть ${s}`, HAND(s)), b.patch(`тело ${re.source}`, re)).mm;
export { F, air };
