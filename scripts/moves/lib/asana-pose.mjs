// Общее для поз йоги: коврик, дыхание в неподвижной позе, почти прямые ноги, ладони вместе, стопа, прижатая к бедру.
import * as THREE from 'three';
import { V, deg, lerp, rad, s5 } from './kit.mjs';
import { SIDES, X, Y, Z, elbowTo, flip, flipQ, other, sign, spin } from './body.mjs';
import { openHand, planted } from './hands.mjs';

/** Коврик: настоящий размер 61 × 173 см; along — вдоль чего он лежит: z — вперёд, x — вбок. */
export const MAT = { width: 0.61, length: 1.73, thick: 0.01 };
export const yogaMat = (z = 0, along = 'z', long = MAT.length) => ({ kind: 'mat', width: along === 'z' ? MAT.width : long, length: along === 'z' ? long : MAT.width, thick: MAT.thick, z });

/** Удержание → выход → пауза → вход: t = 0 — готовая поза. */
export const holding = ({ hold = 3, out = 1.9, rest = 0.4, back = 1.9 } = {}) => [{ id: 'hold', dur: hold }, { id: 'down', dur: out }, { id: 'touch', dur: rest }, { id: 'up', dur: back }];
/** Плавное окно: 0 в начале и в конце удержания, без рывков. x — доля удержания. */
export const window01 = (x) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x) ** 2);
/** Доля отрезка от a до b, плавно: для движений, которые начинаются и кончаются в разное время. */
export const part = (k, a, b) => s5(Math.min(1, Math.max(0, (k - a) / (b - a))));

const FINGERS = ['index', 'middle', 'ring', 'little'];
/** Вытянутая живая кисть: пальцы вместе и чуть согнуты — одинаково хорошо смотрится и над головой, и у бедра. */
export const longHand = { fingers: {
  ...Object.fromEntries(FINGERS.flatMap((f, i) => [[f + '_01', { flexion: -14 + [0, 0, 1.5, 3][i], spread: [8, 1.2, -4.8, -11.2][i] }], [f + '_02', { flexion: 4 + i }], [f + '_03', { flexion: 3 + [0, 1, 1, 2][i] }]])),
  thumb_01: { flexion: -10, abduction: 0, rotation: 0 }, thumb_02: { flexion: 0 }, thumb_03: { flexion: 5 },
} };

/** Расстояние от тазобедренного сустава до голеностопа при таком сгибе колена, м. */
export function legSpan(b, knee, s = 'r') {
  const J = (n) => b.rig.joints[b.id(n + '_' + s)], e = J('shin').dof.find(([n]) => n === 'flexion')[1];
  return J('foot').offset.clone().applyAxisAngle(e, rad(knee)).add(J('shin').offset).length();
}

/**
 * Широкая стойка: стопы стоят на месте (feet — их описания для step), таз — там, где у ног заданная длина. along — вдоль чего стоят ноги.
 * Возвращает функцию (span, across) → [нога r, нога l]: span — расстояния от таза до голеностопов { r, l }, across — где таз поперёк стойки, м.
 */
export function stance(b, feet, along = Z) {
  const over = along.clone().cross(Y);
  b.hipsAt(V((feet.l.x - feet.r.x) / 2, 0.4, (feet.l.z + feet.r.z) / 2)); // низко посередине: отсюда ноги достают до обеих стоп
  SIDES.forEach((s) => b.step(s, feet[s]));
  const A = SIDES.map((s) => b.joint('foot_' + s)), set = () => SIDES.map((s) => b.step(s, feet[s]));
  if (set().some((l) => l.miss > 0.01)) throw new Error('стопы дальше, чем достают ноги');
  return (span, across = 0) => {
    const c = b.hips();
    b.shift.addScaledVector(over, across - c.dot(over));
    const world = b.world(), H = SIDES.map((s) => b.joint('thigh_' + s, world)), d = SIDES.map((s) => span[s]), move = V(0, 0, 0);
    for (let i = 0; i < 30; i++) { // две окружности: шаг Ньютона вдоль стойки и вверх
      const v = H.map((h, k) => h.clone().add(move).sub(A[k])), e = v.map((w, k) => w.length() - d[k]), [a, z] = v.map((w) => w.normalize());
      const m = [a.dot(along), a.y, z.dot(along), z.y], det = m[0] * m[3] - m[1] * m[2];
      move.addScaledVector(along, -(e[0] * m[3] - e[1] * m[1]) / det).addScaledVector(Y, -(e[1] * m[0] - e[0] * m[2]) / det);
      if (Math.abs(e[0]) + Math.abs(e[1]) < 1e-7) break;
    }
    b.shift.add(move);
    return set();
  };
}

/**
 * Рука вытянута в линию: от плечевого сустава до запястья — точно вдоль dir (в мире). m — куда смотрит сгиб локтя: небольшой естественный сгиб
 * делится поровну между плечом и предплечьем. bend и twist — как в aim(); straight — насколько выпрямлена кисть, чтобы и она продолжала линию (0…1).
 */
export function inLine(b, s, dir, m, { bend = 0, twist = 0, straight = 1 } = {}) {
  const d = dir.clone().normalize(), u = d.clone();
  Object.assign(b.arm[s], { hand: -8 * straight, deviation: 4 * straight });
  for (let i = 0; i < 4; i++) {
    b.aim(s, { u, m, bend, twist });
    const h = b.hand(s);
    u.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(h.wrist.sub(h.shoulder).normalize(), d));
  }
  return b;
}

/** Положение и поворот грудной клетки в мире: в её осях задаются руки, которые движутся вместе с корпусом. */
export function chest(b, world = b.world()) {
  const m = world[b.id('spine_05')], q = new THREE.Quaternion().setFromRotationMatrix(m), c = V(0, 0, 0).setFromMatrixPosition(m);
  return { c, q, point: (v) => v.clone().applyQuaternion(q).add(c), dir: (v) => v.clone().applyQuaternion(q) };
}

/**
 * Ладони вместе в средней плоскости груди: y, z — сустав кисти от нижнего шейного сустава spine_05 (вверх и вперёд), tilt — пальцы вперёд от вертикали, °,
 * pole — куда смотрит правый локоть (в осях груди). press — насколько ладони прижаты друг к другу.
 */
export function together(b, H, { y, z, tilt = 0, pole, wrist = 0, press = 0.001 }, opts = {}) {
  const C = chest(b), dir = V(0, Math.cos(rad(tilt)), Math.sin(rad(tilt)));
  const p = C.point(V(-H.lift + press, y, z)), q = C.q.clone().multiply(H.turn(X.clone().negate(), dir));
  const r = planted(b, 'r', { p, q, pole: C.dir(pole), wrist, lim: { hand: [-100, 60] }, ...opts });
  b.mirror('r', ['arm']);
  return r;
}
export { THREE, SIDES, X, Y, Z, V, deg, elbowTo, flip, flipQ, lerp, openHand, other, planted, rad, s5, sign, spin };

/** Насколько стопа в покое развёрнута наружу: «прямо» — поворот, при котором носок смотрит вперёд (для правой). */
const straight = (b) => { if (!b.fig._sole) b.step('r', { x: 0.1, z: 0 }); return spin(Y, b.fig._sole.yaw); };
/** Поворот стопы: up — от подошвы к голеностопу, toe — куда смотрит носок. */
export function footTurn(b, s, up, toe) {
  const y = up.clone().normalize(), z = toe.clone().addScaledVector(y, -toe.dot(y)).normalize(), q = straight(b);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)).multiply(s === 'r' ? q : flipQ(q));
}

/** Карта высот участка P вдоль направления n: самая дальняя точка в каждой клетке плоскости (u, w). */
function relief(P, n, u, w, cell = 0.006) {
  const map = new Map(), key = (i, j) => i * 100003 + j;
  for (let k = 0; k < P.length; k += 3) {
    const v = V(P[k], P[k + 1], P[k + 2]), i = Math.round(v.dot(u) / cell), j = Math.round(v.dot(w) / cell), h = v.dot(n);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const c = key(i + di, j + dj); if (h > (map.get(c) ?? -Infinity)) map.set(c, h); }
  }
  return (v) => map.get(key(Math.round(v.dot(u) / cell), Math.round(v.dot(w) / cell)));
}

/**
 * Подошва поднятой ноги s прижата к внутренней стороне другого бедра. y — высота голеностопа, z — вперёд от оси бедра, turn — куда смотрит нажим (° вперёд от прямой «внутрь»),
 * slant — носок вперёд от отвесной линии, °; sink — насколько мягкие ткани вдавлены, м. Возвращает { p, q } голеностопа и поворот стопы.
 */
export function soleOnThigh(b, s, { y, z = 0, turn = 10, slant = 15, sink = 0.004 }, log) {
  const o = other(s), k = sign(s), { fig } = b, world = b.world();
  const leg = b.surface(b.patch('inner_' + o, new RegExp(`^(thigh|shin)(_ease\\d)?_${o}`)), world), hip = b.joint('thigh_' + o, world), knee = b.joint('shin_' + o, world);
  const axis = (h) => hip.clone().lerp(knee, (hip.y - h) / (hip.y - knee.y));
  const n = V(k * Math.cos(rad(turn)), 0, Math.sin(rad(turn))), side = Y.clone().cross(n).normalize(), top = relief(leg, n, Y, side);
  // подошва в покое, в осях стопы
  const rest = fig.pose({}).world, a = fig.joint(rest, 'foot_' + s), sole = fig.select(new RegExp(`^(foot|toes)_${s}`), (p, m) => m[1] < -0.35), pts = [];
  for (const i of sole.ids) pts.push(V(...fig.rest.P.subarray(i * 3, i * 3 + 3)).sub(a));
  const dir = V(0, 0, 1).applyQuaternion((s === 'r' ? straight(b) : flipQ(straight(b))).invert()), heel = pts.filter((p) => p.dot(dir) < 0.01), ball = pts.filter((p) => p.dot(dir) > 0.06);
  const pose = (x, tilt) => {
    const toe = V(0, -Math.cos(rad(slant)), Math.sin(rad(slant))).multiplyScalar(Math.cos(rad(tilt))).addScaledVector(n, Math.sin(rad(tilt)));
    const c = axis(y), q = footTurn(b, s, n.clone().addScaledVector(toe, -n.dot(toe)), toe), p = V(c.x, y, c.z + z);
    return { p: p.addScaledVector(n, x), q };
  };
  const gap = (list, { p, q }) => { let m = Infinity; for (const v of list) { const w = v.clone().applyQuaternion(q).add(p), h = top(w); if (h !== undefined) m = Math.min(m, w.dot(n) - h); } return m; };
  let x = 0.15, tilt = 0;
  for (let i = 0; i < 40; i++) {
    const at = pose(x, tilt), g0 = gap(heel, at), g1 = gap(ball, at);
    if (!Number.isFinite(g0) || !Number.isFinite(g1)) throw new Error('стопа не попадает на бедро');
    x -= (Math.min(g0, g1) + sink) * 0.8;
    tilt -= deg(Math.atan2(g1 - g0, 0.13)) * 0.6;
    if (Math.abs(g0 + sink) + Math.abs(g1 + sink) < 2e-4) break;
  }
  const at = pose(x, tilt);
  log?.(`стопа на бедре: зазор пятки ${(gap(heel, at) * 1000).toFixed(1)} мм, подушечки ${(gap(ball, at) * 1000).toFixed(1)} мм, наклон подошвы ${tilt.toFixed(1)}°, голеностоп ${at.p.toArray().map((v) => (v * 100).toFixed(1)).join(' ')}`);
  return at;
}

/** Расстояние от точек до кожи участка part (минус — точка внутри); дальше 6 см не ищет. */
function skinOf(b, part, world) {
  const { P, N } = b.fig.surface(world, part), C = 0.02, grid = new Map(), key = (i, j, k) => (i + 500) * 1e6 + (j + 500) * 1e3 + k + 500, cell = (v) => Math.floor(v / C);
  for (let i = 0; i < P.length; i += 3) { const k = key(cell(P[i]), cell(P[i + 1]), cell(P[i + 2])); (grid.get(k) ?? grid.set(k, []).get(k)).push(i); }
  return (list) => {
    let low = Infinity;
    for (const v of list) {
      const [x, y, z] = v.toArray().map(cell);
      let best = Infinity, at = -1;
      for (let r = 1; r <= 3 && best > ((r - 1) * C) ** 2; r++) // соседние клетки, потом дальше
        for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) for (const u of grid.get(key(x + i, y + j, z + k)) ?? []) { const d = (v.x - P[u]) ** 2 + (v.y - P[u + 1]) ** 2 + (v.z - P[u + 2]) ** 2; if (d < best) { best = d; at = u; } }
      if (at < 0) continue;
      const inside = (v.x - P[at]) * N[at] + (v.y - P[at + 1]) * N[at + 1] + (v.z - P[at + 2]) * N[at + 2] < 0;
      low = Math.min(low, inside ? -Math.sqrt(best) : Math.sqrt(best));
    }
    return low;
  };
}

/**
 * Ладонь руки s лежит на голени той же ноги, пальцы вниз. up — запястье над голеностопом вдоль голени, м; round — насколько ладонь зашла с передней стороны на наружную, °;
 * turn — пальцы к наружной стороне, °; side — сдвиг к наружной стороне, м; sink — насколько прижата ладонь, м.
 * Возвращает { p, q, wrap }: сустав кисти, её поворот и wrap() — пальцы, согнутые каждый до касания голени.
 */
export function palmOnShin(b, s, H, { up, round = 0, turn = 0, side = 0, sink = 0.004 }, log) {
  const { fig } = b, right = s === 'r', world = b.world(), A = b.joint('foot_' + s, world), a = A.clone().sub(b.joint('shin_' + s, world)).normalize();
  const front = b.joint('toes_' + s, world).sub(A); front.addScaledVector(a, -front.dot(a)).normalize();
  const outer = front.clone().cross(a).multiplyScalar(right ? -1 : 1), c = Math.cos(rad(round)), k = Math.sin(rad(round));
  const n = front.clone().multiplyScalar(c).addScaledVector(outer, k), out = outer.clone().multiplyScalar(c).addScaledVector(front, -k);
  const top = relief(b.surface(b.patch('leg_' + s, new RegExp(`^(shin|foot|toes)(_ease\\d)?_${s}`)), world), n, a, out, 0.005);
  const pose = (x, tilt) => {
    const d = a.clone().multiplyScalar(Math.cos(rad(turn))).addScaledVector(out, Math.sin(rad(turn))), r = new THREE.Quaternion().setFromAxisAngle(n.clone().cross(d).normalize(), rad(tilt)), m = n.clone().applyQuaternion(r);
    d.applyQuaternion(r);
    return { p: A.clone().addScaledVector(a, -up).addScaledVector(out, side).addScaledVector(n, x), q: right ? H.turn(m, d) : flipQ(H.turn(flip(m), flip(d))), d };
  };
  // кожа кисти в осях её сустава
  const skin = (name, re) => { const w = b.world(), back = w[b.id('hand_' + s)].clone().invert(), P = b.surface(b.patch(name + s, re), w), list = []; for (let i = 0; i < P.length; i += 3) list.push(V(P[i], P[i + 1], P[i + 2]).applyMatrix4(back)); return list; };
  const palm = skin('palm', new RegExp(`^hand_${s}`)), first = pose(0, 0), far = first.d.clone().applyQuaternion(first.q.clone().invert());
  const heel = palm.filter((v) => v.dot(far) < 0.035), base = palm.filter((v) => v.dot(far) > 0.055);
  const gap = (list, { p, q }) => { let m = Infinity; for (const v of list) { const w = v.clone().applyQuaternion(q).add(p), h = top(w); if (h !== undefined) m = Math.min(m, w.dot(n) - h); } return m; };
  let x = 0.12, tilt = 0;
  for (let i = 0; i < 60; i++) {
    const at = pose(x, tilt), g0 = gap(heel, at), g1 = gap(base, at), g = gap(palm, at);
    if (!Number.isFinite(g0) || !Number.isFinite(g1)) throw new Error('ладонь не попадает на голень');
    x -= (g + sink) * 0.8;
    tilt += deg(Math.atan2(g1 - g0, 0.06)) * 0.4;
    if (Math.abs(g + sink) + Math.abs(g1 - g0) < 2e-4) break;
  }
  const at = pose(x, tilt), text = [`основание ладони ${(gap(heel, at) * 1000).toFixed(1)} мм`, `под пальцами ${(gap(base, at) * 1000).toFixed(1)} мм`, `глубже всего ${(gap(palm, at) * 1000).toFixed(1)} мм`];
  /** Каждый палец сгибается, пока не ляжет на голень (или пока ближе уже не подойти): soft — насколько вдавлен, м; to — предел сгиба, °; thumb — сгиб основания большого. */
  const wrap = ({ soft = 0.001, to = 45, from = -12, share = [0.5, 1, 0.6], thumb = 2 } = {}) => {
    const was = b.fingers[s], own = structuredClone(H.fingers), leg = skinOf(b, b.patch('leg_' + s), world), place = (v) => v.applyQuaternion(at.q).add(at.p);
    const reach = (f, g) => { b.fingers[s] = g; return leg(skin(f, new RegExp(`^${f}_0[123]_${s}`)).map(place)) + soft; };
    /** Наименьшее v, при котором палец касается кожи; если не достаёт — то, где он ближе всего. */
    const touch = (f, bent, lo, hi, n = 24) => {
      let best = [Infinity, lo], last = lo;
      for (let i = 0; i <= n; i++) {
        const v = lerp(lo, hi, i / n), m = reach(f, bent(v));
        if (m <= 0) { let a = last, z = v; if (i) for (let k = 0; k < 10; k++) { const c = (a + z) / 2; if (reach(f, bent(c)) > 0) a = c; else z = c; } best = [reach(f, bent(z)), z]; break; }
        if (m < best[0] - 1e-5) best = [m, v];
        last = v;
      }
      Object.assign(own, bent(best[1])); text.push(`${f} ${best[1].toFixed(0)}°, зазор ${((best[0] - soft) * 1000).toFixed(1)} мм`);
    };
    for (const f of FINGERS) touch(f, (v) => ({ ...own, ...Object.fromEntries(share.map((m, i) => { const j = `${f}_0${i + 1}`; return [j, { ...own[j], flexion: (H.fingers[j].flexion ?? 0) + v * m }]; })) }), from, to);
    // большой палец обходит голень с другой стороны
    touch('thumb', (v) => ({ ...own, thumb_01: { flexion: thumb, abduction: v, rotation: 0 }, thumb_02: { flexion: 6 }, thumb_03: { flexion: 10 } }), -10, 50);
    b.fingers[s] = was;
    log?.('ладонь на голени: ' + text.join(', '));
    return own;
  };
  return { p: at.p, q: at.q, tilt, wrap };
}

/** Расстояние от плечевого сустава до запястья при таком сгибе локтя, м. */
export function armSpan(b, bend, s = 'r') {
  const J = (n) => b.rig.joints[b.id(n + '_' + s)];
  return J('radius').offset.clone().add(J('hand').offset).applyAxisAngle(J('forearm').dof[0][1], rad(bend)).add(J('forearm').offset).length();
}

/** Рука s между двумя положениями (снимки b.arm[s] и пальцев): k = 0 — A, 1 — B. */
export const armState = (b, s) => { const a = b.rebase(s); return { ...a, quat: a.quat.clone(), fixed: a.fixed?.clone() ?? b.rig.compose(b.id('hand_' + s), { flexion: a.hand, deviation: a.deviation }).clone(), fingers: b.fingers[s] }; };
export function between(b, s, A, B, k) {
  const mix = (n) => lerp(A[n], B[n], k), num = (p = {}, q = {}) => Object.fromEntries([...new Set([...Object.keys(p), ...Object.keys(q)])].map((n) => [n, lerp(p[n] ?? 0, q[n] ?? 0, k)]));
  b.arm[s] = { ...b.arm[s], flexion: 0, abduction: 0, rotation: 0, quat: A.quat.clone().slerp(B.quat, k), fixed: A.fixed.clone().slerp(B.fixed, k), ...Object.fromEntries(['elbow', 'supination', 'hand', 'deviation', 'protraction', 'elevation'].map((n) => [n, mix(n)])) };
  b.fingers[s] = Object.fromEntries([...new Set([...Object.keys(A.fingers), ...Object.keys(B.fingers)])].map((f) => [f, num(A.fingers[f], B.fingers[f])]));
  return b;
}

/** Точка на кубической кривой: c — четыре точки. */
export const bezier = (c, t) => { const m = 1 - t, k = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t]; return c.reduce((s, p, i) => s.addScaledVector(p, k[i]), V(0, 0, 0)); };
/** Кривая, которая начинается в a, посередине проходит через b и кончается в c. */
export const through = (a, b, c, t) => a.clone().multiplyScalar((1 - t) ** 2 - t * (1 - t)).addScaledVector(b, 4 * t * (1 - t)).addScaledVector(c, t * t - t * (1 - t));
/** Направление между a и b по дуге. */
export const arc = (a, b, k) => { const u = a.clone().normalize(), v = b.clone().normalize(), w = u.angleTo(v); return w < 1e-5 ? v : u.multiplyScalar(Math.sin((1 - k) * w)).addScaledVector(v, Math.sin(k * w)).normalize(); };
/** Сустав j в мире: положение и поворот. pin(p, q) запоминает место в его осях, чтобы потом двигаться вместе с ним. */
export function joint(b, name, world = b.world()) {
  const m = world[b.id(name)], q = new THREE.Quaternion().setFromRotationMatrix(m), c = V(0, 0, 0).setFromMatrixPosition(m), back = q.clone().invert();
  return { c, q, pin: ({ p, q: r }) => ({ p: p.clone().sub(c).applyQuaternion(back), q: back.clone().multiply(r) }), place: ({ p, q: r }) => ({ p: p.clone().applyQuaternion(q).add(c), q: q.clone().multiply(r) }) };
}
/**
 * Доля выхода из позы: 0 — поза, 1 — исходное положение; идёт ровно по времени, плавность задаёт part(). Вход — то же самое назад.
 * breath — вдох-выдох за время удержания (0 в начале и в конце), x — доля удержания.
 */
export function leaving(rhythm) {
  return (t) => {
    const x = ((t % rhythm.total) + rhythm.total) % rhythm.total, p = rhythm.phases.find((f) => x < f.to) ?? rhythm.phases.at(-1), k = (x - p.from) / (p.to - p.from);
    return p.id === 'hold' ? { out: 0, breath: window01(k), x: k } : { out: p.id === 'down' ? k : p.id === 'touch' ? 1 : 1 - k, breath: 0, x: 0 };
  };
}
