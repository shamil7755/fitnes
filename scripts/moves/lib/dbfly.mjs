// Разводки, «вокруг света», пуловеры поперёк скамьи, жим Тейта и французский жим с гантелями — на прямой, наклонной и обратной скамье.
// Плечевые суставы — в z = 0, голова — к −z.
import { V, deg, lerp, rad } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo, facing } from './body.mjs';
import { square } from './base.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { cup, dress } from './hands.mjs';
import { blades } from './presses.mjs';
import { minimize, root } from './solve.mjs';
import { grab } from './still-chest.mjs';
import { lay } from './stretch-touch.mjs';
import { FLAT } from '../bench-press.mjs';

// ---------- разводки ----------
/**
 * Рука ходит вокруг плечевого сустава одним куском: сгиб локтя почти не меняется, гантель идёт по широкой дуге.
 * way(u) → { dir — от плечевого сустава к рукояти, move — сдвиг дуги, м, axis — куда смотрит рукоять от большого пальца к мизинцу, pole — куда смотрит локоть, bend — его сгиб, girdle — лопатка [сведение, подъём] }.
 * start — рука для начала подбора (в u = first); one — работает только правая рука, левую поза не трогает.
 */
export function swing(b, log, { way, start, first = 1, one = false, wrist = -6, stiff = 1, rhythm, levels, gear, grips = 'r' }) {
  const sides = one ? ['r'] : SIDES, base = b.joint('upper_arm_r');
  let far = 0.57, r, worst = 0, bent = [180, 0], tilt = 0;
  const solve = (u, iters = 50) => {
    const { dir, move = V(0, 0, 0), axis, pole, bend, girdle } = way(u), from = base.clone().add(move);
    for (const s of sides) Object.assign(b.arm[s], { protraction: girdle[0], elevation: girdle[1] });
    r = b.reach('r', (h, [d]) => [at(h.hold, from.clone().addScaledVector(dir, d)), along(h.dir, axis), (h.a.elbow - bend) * 3, elbowTo(h, pole, 60)], { extra: [[far, 0.35, 0.66]], wrist, stiff, iters });
    far = r.extra[0];
    if (!one) b.mirror('r', ['arm']);
    return b.hand('r');
  };
  b.aim('r', start);
  for (let i = 0; i < 3; i++) solve(first, 150);
  const say = (name, h) => log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')} (${cm(h.hold.distanceTo(h.shoulder))} от плеча), локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, ${b.text()}`);
  for (let i = 0; i <= 24; i++) { const h = solve(lerp(first, 1 - first, i / 24)); if (i % 12 === 0) say(`u = ${lerp(first, 1 - first, i / 24)}`, h); }
  for (let i = 0; i <= 24; i++) solve(lerp(1 - first, rhythm.u(0), i / 24));
  const res = cycle(b, log, { rhythm, levels, gear, grips, pose: (u) => {
    const h = solve(u, 40);
    worst = Math.max(worst, r.error); bent = [Math.min(bent[0], h.a.elbow), Math.max(bent[1], h.a.elbow)]; tilt = Math.max(tilt, Math.abs(h.a.deviation));
    return { at: { r: h.hold.clone() } };
  } });
  log(`самая большая ошибка подбора ${worst.toFixed(1)}, сгиб локтя ${bent.map((v) => v.toFixed(0)).join('…')}°, кисть набок до ${tilt.toFixed(0)}°`);
  return res;
}

/**
 * Дуга разводки для swing. open — рука от отвеса внизу, °; half — от середины тела до рукояти наверху, м; line — насколько рукоять ближе к ногам, чем плечевой сустав, внизу и наверху, м;
 * turn(u) — на сколько ° рукояти повёрнуты мизинцами друг к другу (0 — вдоль тела, ладони смотрят друг на друга).
 */
export function wide(b, { open, half, line, bend: [low, high], turn = () => 0, girdle = [[-14, -6], [-10, -6]] }) {
  const x = b.joint('upper_arm_r').x, top = -deg(Math.asin((-x - half) / 0.575));
  return (u) => {
    const a = rad(lerp(open, top, u)), bend = lerp(low, high, u), t = rad(turn(u)), f = a - rad(bend) * 0.44; // f — предплечье от отвеса: оно ближе к середине, чем вся рука
    return {
      dir: V(-Math.sin(a), Math.cos(a), 0), move: V(0, 0, lerp(line[0], line[1], u)), bend, girdle: [0, 1].map((i) => lerp(girdle[0][i], girdle[1][i], u)),
      // локоть смотрит в сторону, противоположную ладони
      pole: V(-Math.cos(t) * Math.cos(a), -Math.cos(t) * Math.sin(a), Math.sin(t)), axis: V(Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)),
    };
  };
}

/** Дуга в плоскости пола на высоте плеч, ладони смотрят в потолок: from — рука у бёдер (u = 1), to — за головой (u = 0), ° от направления к ногам; high — насколько рукояти выше плечевых суставов, м. */
export const round = ({ from, to, bend, high = 0, girdle }) => (u) => {
  const a = rad(lerp(to, from, u));
  return {
    dir: V(-Math.sin(a), 0, Math.cos(a)), move: V(0, high, 0), axis: V(Math.cos(a), 0, Math.sin(a)), pole: V(-0.25 * Math.cos(a), -1, -0.25 * Math.sin(a)), bend,
    girdle: [0, 1].map((i) => lerp(girdle[0][i], girdle[1][i], u)),
  };
};

// ---------- свободная рука ----------
/** Свободная левая рука держит край прямой скамьи у головы: локоть смотрит вверх, большой палец лежит сверху подушки, остальные — под ней. z — место вдоль скамьи. */
export function holdBench(b, { z = -0.24, r = 0.036, slant = 18, pole = V(0.4, 1, 0.1), girdle = { protraction: 0, elevation: 6 } } = {}, log) {
  Object.assign(b.arm.l, girdle);
  b.grasp({ ...gripFor(b.fig, r, slant, log), slant }, ['l']);
  grab(b, 'l', { p: V(FLAT.width / 2 - r + 0.006, FLAT.top - FLAT.thick / 2 - 0.004, z), axis: V(0, 0, -1), pole, wrist: 0, twists: [0, 40, -40], lim: { deviation: [-28, 32] } }, log);
  return onEdge(b, 'l', { x: FLAT.width / 2, top: FLAT.top, thick: FLAT.thick, board: [FLAT.width * 0.36, 0.012] }, log);
}

/** Пальцы, взявшиеся за край подушки, ложатся на неё: подушка — брусок вдоль z с закруглёнными краями (r), её бок — в x; board — [половина ширины, толщина] доски под подушкой, м; hook — с каких сгибов пальцев начинается подбор, °. */
export function onEdge(b, s, { x, top, thick, r = 0.024, board = null, hook = [42, 48, 8] }, log) {
  const { fig } = b, FINGERS = ['index', 'middle', 'ring', 'little'], base = structuredClone(b.fingers[s]), y = top - thick / 2;
  const names = [...FINGERS, 'thumb'].flatMap((f) => [1, 2, 3].map((k) => f + '_0' + k)), parts = names.map((n) => fig.select(new RegExp('^' + n + '_' + s + '$'), undefined, 0.4));
  /** Расстояние до поверхности бруска, м: внутри — отрицательное. */
  const slab = (px, py, half, mid, deep, k) => { const qx = Math.abs(px) - (half - k), qy = Math.abs(py - mid) - (deep / 2 - k); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - k; };
  const out = (px, py) => Math.min(slab(px, py, x, y, thick, r), board ? slab(px, py, board[0], top - (thick + board[1]) / 2, thick + board[1], 0.004) : Infinity); // доска — вместе с подушкой над ней: внутри пальцу есть куда выходить
  const gaps = () => { const w = b.world(); return parts.map((p) => { const { P } = fig.surface(w, p); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, out(P[i], P[i + 1])); return m * 1000; }); };
  const set = (v) => {
    const now = structuredClone(base);
    FINGERS.forEach((f, i) => [1, 2, 3].forEach((k) => { now[f + '_0' + k] = { ...base[f + '_0' + k], flexion: v[i * 3 + k - 1] }; }));
    Object.assign(now, { thumb_01: { ...base.thumb_01, flexion: v[12], abduction: v[13] }, thumb_02: { flexion: v[14] }, thumb_03: { flexion: v[15] } });
    b.fingers[s] = now;
  };
  const x0 = [...FINGERS.flatMap(() => hook), base.thumb_01.flexion, base.thumb_01.abduction ?? 0, base.thumb_02.flexion, base.thumb_03.flexion];
  const pull = (d, w) => (d > 0 ? (w * d) / (1 + d / 25) : d * 3), LIM = [...FINGERS.flatMap(() => [[0, 90], [0, 80], [0, 45]]), [-45, 55], [-10, 70], [-10, 60], [-10, 60]];
  /** Куда смотрит большой палец: поперёк подушки, к её середине. */
  const across = () => { const w = b.world(), { P } = fig.surface(w, parts[14]), c = V(0, 0, 0), from = b.joint('thumb_01_' + s, w); for (let i = 0; i < P.length; i += 3) c.add(V(P[i], P[i + 1], P[i + 2])); const d = c.multiplyScalar(3 / P.length).sub(from).normalize(); return [Math.max(0, Math.abs(d.z - 0.35) - 0.25) * 30, Math.min(0, -d.x * Math.sign(from.x) - 0.6) * 30]; };
  const res = minimize(x0, (v) => {
    set(v);
    return [...across(), ...gaps().map((d, i) => pull(d + 1.5, i >= 12 ? [0.05, 0.4, 0.8][i - 12] : [0.15, 0.6, 0.8][i % 3])), ...v.map((a, i) => (a - x0[i]) * 0.04), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (v[i] - v[i + 3]) * 0.12)];
  }, LIM, { h: 0.2, iters: 50 });
  set(res.x);
  log?.(`пальцы на краю подушки, мм до неё: ${gaps().map((g, i) => `${names[i]} ${g.toFixed(1)}`).join(', ')}; углы ${res.x.map((a) => a.toFixed(0)).join(' ')}`);
  return b;
}

/**
 * Левая ладонь лежит на бицепсе поднятой правой руки и поддерживает её: предплечье проходит над грудью, пальцы обхватывают плечо со стороны головы.
 * k — место от плечевого сустава (0) до локтя (1), side — с какой стороны плеча лежит ладонь, ° (0 — изнутри, 90 — со стороны головы). Правая рука уже должна стоять как в движении.
 */
export function onBiceps(b, { k = 0.52, side = 40, rise = 0.12, pole = V(0.1, 0.6, 1), flex = [30, 34], thumb = [0, 24, 10], girdle = { protraction: 8, elevation: 0 }, ...more } = {}, log) {
  const S = b.joint('upper_arm_r'), E = b.joint('forearm_r'), u = E.clone().sub(S).normalize(), a = rad(side);
  Object.assign(b.arm.l, girdle);
  const n = square(u, V(Math.cos(a), 0, -Math.sin(a))), dir = u.clone().cross(n).normalize().addScaledVector(u, rise).normalize(), axis = S.clone().lerp(E, k);
  const P = b.surface(b.patch('плечо правой', /^upper_arm(_ease\d)?_r/)), v = V(0, 0, 0);
  let r = 0;
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(axis); const h = v.dot(u); if (Math.abs(h) > 0.02) continue; v.addScaledVector(u, -h); r = Math.max(r, v.dot(n)); }
  return lay(b, 'l', { host: /^(upper_arm|forearm|radius)(_ease\d)?_r/, to: axis.clone().addScaledVector(n, r), n, dir, hold: 'upper_arm_r', pole, flex, thumb, ...more }, log);
}

// ---------- пуловер ----------
/** Большой палец согнут и лежит вдоль рукояти сбоку. */
const ALONG = { thumb_01: { flexion: -28, abduction: -8.5, rotation: 0 }, thumb_02: { flexion: 24 }, thumb_03: { flexion: 24 } };
/**
 * Пуловер с одной гантелью: ладони лежат под её верхней головой, большие пальцы — вдоль рукояти, прямые или чуть согнутые руки ходят по дуге из-за головы и встают над грудью.
 * arc — куда смотрит плечо за головой и над грудью: 0° — к голове, 90° — вверх; bend — сгиб локтя там и там; tip — наклон гантели там и там, ° от отвеса;
 * crease — куда смотрит сгиб локтя там и там: 0° — внутрь, 90° — к голове и вниз (локоть смотрит в обратную сторону); girdle — лопатка [сведение, подъём].
 * apart — на сколько ладони разведены шире, чем в cup: иначе большие пальцы прошли бы сквозь рукоять. roll — привычный разворот предплечья.
 */
export function pullover(b, log, { arc, bend, tip, crease = [45, 40], roll = -140, girdle = [[2, 8], [-4, -4]], apart = 0.016, rhythm, levels, gear }) {
  const C = cup(b.fig, { spread: 0, curl: [0, 26, 18], thumb: ALONG }, log), mix = (p, k) => lerp(p[0], p[1], k);
  dress(b, C);
  const own = b.id('upper_arm_r'), hinge = b.rig.joints[b.id('forearm_r')].dof[0][1];
  let worst = 0, turned = 0, side = 0;
  /** Плечо в стороны от отвесной плоскости — на x; сгиб локтя — поперёк него. */
  const arm = (k, x = side) => { const a = rad(mix(arc, k)), c = rad(mix(crease, k)), u = V(x, Math.sin(a), -Math.cos(a)).normalize(); return { u, m: square(u, V(Math.cos(c), -Math.sin(c) * Math.cos(a), -Math.sin(c) * Math.sin(a))), bend: mix(bend, k), tip: rad(mix(tip, k)) }; };
  const solve = (k, iters = 60) => {
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(girdle[0][0], girdle[1][0], k), elevation: lerp(girdle[0][1], girdle[1][1], k) });
    const { m, bend: e, tip: t } = arm(k), w = V(0, Math.cos(t), -Math.sin(t)), { q, from } = C.place(w, V(0, -Math.sin(t), -Math.cos(t)));
    from.x -= apart;
    // у почти прямой руки сторону сгиба задаёт ось локтя: запястье и без сгиба стоит чуть в стороне от линии плеча
    const fold = (h, up) => hinge.clone().transformDirection(h.world[own]).cross(up);
    const r = b.reach('r', (h, [x]) => { const up = h.elbow.clone().sub(h.shoulder).normalize(); return [along(up, arm(k, x).u, 40), h.a.elbow - e, (h.wrist.x - from.x) * 1000, along(fold(h, up), m, 20), facing(h.m, q, 10), (h.a.supination - roll) * 0.02, h.a.deviation * 0.1]; }, { extra: [[side, -0.4, 0.3]], iters, stiff: 0.1, lim: { hand: [-120, 60], deviation: [-70, 70], supination: [-230, 10] } }), tilt = b.plant('r', q);
    side = r.extra[0];
    b.mirror('r', ['arm']);
    return { r, tilt, bell: C.track(b.hand('r').wrist.sub(from), w) };
  };
  const s = arm(1);
  b.aim('r', { u: s.u, m: s.m, bend: s.bend, twist: roll + 90 });
  for (let i = 0; i < 3; i++) solve(1, 150);
  for (let i = 0; i <= 24; i++) solve(1 - i / 24);
  for (let i = 0; i <= 24; i++) solve(lerp(0, rhythm.u(0), i / 24));
  const seen = {}, say = (name, { r, tilt, bell }) => { const h = b.hand('r'); seen[name] = `${name}: гантель ${bell.slice(0, 3).map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${tilt.toFixed(0)}°, ${b.text()}`; };
  const res = cycle(b, log, { rhythm, levels, gear, pose: (k) => {
    const now = solve(k, 60);
    worst = Math.max(worst, now.r.error); turned = Math.max(turned, now.tilt);
    if (k === 0 || k === 1) say(k ? 'над грудью' : 'за головой', now); else if (Math.abs(k - 0.5) < 0.06) say('на полпути', now);
    return { tracks: { bell: now.bell } };
  } });
  Object.values(seen).forEach((t) => log(t));
  log(`самая большая ошибка подбора ${worst.toFixed(1)}, кисть довёрнута до ${turned.toFixed(0)}°`);
  return res;
}

// ---------- жим Тейта ----------
/**
 * Гантели всё время касаются друг друга внутренними концами: рукоять наклонена, и её место следует из касания. Локти уходят в стороны, внутренние концы опускаются к середине груди.
 * size — [половина гантели «под ключ», длина головы], edge — скругление её граней, z — насколько рукояти ближе к ногам, чем плечевые суставы, внизу и наверху, м; straight — сгиб локтя наверху, press — сколько мм остаётся до груди.
 */
export function tate(b, log, { size: [r, len], edge = Math.min(0.013, r * 0.2), z: [near, far], straight = 14, start = 95, press = 2, girdle = [-14, -10], half = 0.064, rhythm, levels, gear }) {
  const L = half + len, chest = b.surface(b.patch('под гантелями', /^(spine|scapula|clavicle|pelvis|upper_arm)/, (p, n) => n[2] > 0 && p[1] > 1.0)), out = (f) => Math.max(...[0, 30, 60, 90].map((d) => (L - edge) * Math.cos(f) + (r - edge) * Math.sin(f) + edge * Math.cos(rad(d) - f)), (L + 0.0006) * Math.cos(f) + r * 0.8 * Math.sin(f)); // край головы со скруглением и её надпись
  const way = (f) => ({ x: -out(f) - 0.0004, axis: V(-Math.cos(f), Math.sin(f), 0) });
  let lean = 8, high = 1.05, low = start, e, worst = 0;
  const solve = (u, iters = 60) => {
    blades(b, [lerp(girdle[0], girdle[1], u)]);
    e = b.reach('r', (h, [f, y]) => { const w = way(rad(f)); return [at(h.hold, V(w.x, y, lerp(near, far, u))), along(h.dir, w.axis), (h.a.elbow - lerp(low, straight, u)) * 2, h.a.deviation * 0.6, (h.elbow.z - (h.shoulder.z + h.wrist.z) / 2) * 60]; }, { extra: [[lean, -10, 88], [high, 0.55, 1.25]], wrist: 0, stiff: 4, iters });
    [lean, high] = e.extra;
    b.mirror('r', ['arm']);
    return b.hand('r');
  };
  /** Сколько мм от внутренней головы гантели до груди: голова — цилиндр вдоль рукояти. */
  const gap = (h) => {
    const c = h.hold, a = h.dir.clone().negate(), v = V(0, 0, 0);
    let m = Infinity;
    for (let i = 0; i < chest.length; i += 3) {
      const s = v.set(chest[i], chest[i + 1], chest[i + 2]).sub(c).dot(a), q = v.addScaledVector(a, -s).length(), d = s < half ? half - s : s - L, k = q - r;
      m = Math.min(m, d > 0 || k > 0 ? Math.hypot(Math.max(d, 0), Math.max(k, 0)) : Math.max(d, k));
    }
    return m * 1000;
  };
  b.aim('r', { u: V(-0.2, 1, 0.1).normalize(), m: V(1, 0, 0), bend: straight, twist: 0 });
  for (let i = 0; i < 3; i++) solve(1, 150);
  const say = (name, h) => log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, наклон ${lean.toFixed(0)}°, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, до груди ${gap(h).toFixed(0)} мм, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
  say('наверху', b.hand('r'));
  for (let i = 1; i <= 16; i++) solve(1 - i / 16);
  low = root((k) => { low = k; return gap(solve(0, 80)) - press; }, low, low + 4, 0.05, 14);
  say('внизу', solve(0, 100));
  for (let i = 0; i <= 16; i++) { const h = solve(i / 16); if (i === 8) say('на полпути', h); }
  for (let i = 0; i <= 16; i++) solve(lerp(1, rhythm.u(0), i / 16));
  const res = cycle(b, log, { rhythm, levels, gear, grips: 'r', pose: (u) => { const h = solve(u, 40); worst = Math.max(worst, e.error); return { at: { r: h.hold.clone() } }; } });
  log(`самая большая ошибка подбора ${worst.toFixed(1)}, сгиб внизу ${low.toFixed(0)}°`);
  return res;
}
