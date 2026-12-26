// Кожа к коже: рука обхватывает своё бедро, скользит по голени, лежит на затылке; лодыжка опирается на колено.
// Поверхность части тела вокруг оси описана радиусом: r(длина вдоль оси, угол вокруг неё). По ней быстро видно, на сколько точка не достаёт до кожи.
import * as THREE from 'three';
import { V, deg, rad } from './kit.mjs';
import { flip, flipQ, sign } from './body.mjs';
import { openHand } from './hands.mjs';
import { minimize } from './solve.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'];

/** Треугольники участка: все три вершины лежат в нём. */
function trianglesOf(fig, part) {
  if (part.tris) return part.tris;
  const at = new Map(part.ids.map((v, i) => [v, i])), out = [], I = fig.index;
  for (let i = 0; i < I.length; i += 3) { const a = at.get(I[i]), b = at.get(I[i + 1]), c = at.get(I[i + 2]); if (a !== undefined && b !== undefined && c !== undefined) out.push(a, b, c); }
  return (part.tris = out);
}

/** Поверхность вокруг оси: a — начало, d — вдоль неё, e — откуда считается угол; from…to — какой длины кусок нужен, м. */
export class Shell {
  constructor({ a, d, e, from, to, step = 0.004, turn = 3 }) {
    this.a = a.clone(); this.d = d.clone().normalize();
    this.e = e.clone().addScaledVector(this.d, -e.dot(this.d)).normalize();
    this.f = this.d.clone().cross(this.e);
    Object.assign(this, { from, step, turn, n: Math.ceil((to - from) / step) + 1, m: Math.round(360 / turn) });
    this.r = new Float32Array(this.n * this.m).fill(-1);
  }
  /** Длина вдоль оси, угол (радианы) и расстояние от неё. */
  polar(p) {
    const x = p.x - this.a.x, y = p.y - this.a.y, z = p.z - this.a.z, { d, e, f } = this, s = x * d.x + y * d.y + z * d.z, u = x * e.x + y * e.y + z * e.z, w = x * f.x + y * f.y + z * f.z;
    return [s, Math.atan2(w, u), Math.hypot(u, w)];
  }
  /** Добавить кусок тела: в каждой клетке остаётся самое дальнее от оси. */
  add(fig, part, world, keep = () => true) {
    const { P } = fig.surface(world, part), T = trianglesOf(fig, part), v = V(0, 0, 0), Q = new Float32Array(P.length), full = Math.PI * 2;
    for (let i = 0; i < P.length; i += 3) { const q = this.polar(v.set(P[i], P[i + 1], P[i + 2])); Q[i] = q[0]; Q[i + 1] = q[1]; Q[i + 2] = q[2]; }
    const put = (s, a, r) => { const i = Math.round((s - this.from) / this.step), k = ((Math.round(deg(a) / this.turn) % this.m) + this.m) % this.m; if (i >= 0 && i < this.n && r > this.r[i * this.m + k]) this.r[i * this.m + k] = r; };
    for (let t = 0; t < T.length; t += 3) {
      const [A, B, C] = [T[t] * 3, T[t + 1] * 3, T[t + 2] * 3], near = (x) => x + full * Math.round((Q[A + 1] - x) / full), b = near(Q[B + 1]), c = near(Q[C + 1]);
      if (!keep(P[A], P[A + 1], P[A + 2])) continue;
      const size = Math.max(Math.abs(Q[A] - Q[B]), Math.abs(Q[A] - Q[C]), Math.abs(Q[B] - Q[C])) / this.step, wide = deg(Math.max(Math.abs(Q[A + 1] - b), Math.abs(Q[A + 1] - c), Math.abs(b - c))) / this.turn, k = Math.min(12, Math.ceil(Math.max(size, wide) * 1.5) + 1);
      for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const x = i / k, y = j / k, z = 1 - x - y; put(Q[A] * z + Q[B] * x + Q[C] * y, Q[A + 1] * z + b * x + c * y, Q[A + 2] * z + Q[B + 2] * x + Q[C + 2] * y); }
    }
    return this;
  }
  /** Закрыть пустые клетки и чуть сгладить: складки между мышцами кисти не нужны. */
  done(blur = 1) {
    const { n, m } = this, at = (i, k) => Math.min(n - 1, Math.max(0, i)) * m + ((k % m) + m) % m;
    for (let g = 0; g < 60; g++) {
      const next = this.r.slice();
      let empty = 0;
      for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) if (this.r[i * m + k] < 0) {
        let s = 0, c = 0;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = this.r[at(i + a, k + b)]; if (v >= 0) { s += v; c++; } }
        if (c) next[i * m + k] = s / c; else empty++;
      }
      this.r = next;
      if (!empty) break;
    }
    for (let g = 0; g < blur; g++) this.r = this.r.map((v, j) => { const i = Math.floor(j / m), k = j % m; return (v * 4 + this.r[at(i + 1, k)] + this.r[at(i - 1, k)] + this.r[at(i, k + 1)] + this.r[at(i, k - 1)]) / 8; });
    return this;
  }
  copy() { return Object.assign(Object.create(Shell.prototype), this, { r: this.r.slice() }); }
  /** Радиус и его уклоны вдоль оси и вокруг неё. */
  look(s, a) {
    const { n, m, r } = this, x = Math.min(n - 1.001, Math.max(0, (s - this.from) / this.step)), y = ((deg(a) / this.turn) % m + m) % m, i = Math.floor(x), k = Math.floor(y), u = x - i, w = y - k, k1 = (k + 1) % m;
    const p = r[i * m + k], q = r[(i + 1) * m + k], g = r[i * m + k1], h = r[(i + 1) * m + k1];
    return [(p * (1 - u) + q * u) * (1 - w) + (g * (1 - u) + h * u) * w, ((q - p) * (1 - w) + (h - g) * w) / this.step, ((g - p) * (1 - u) + (h - q) * u) / rad(this.turn)];
  }
  /** На сколько точка не достаёт до кожи (минус — внутри), м. */
  gap(p) { const [s, a, l] = this.polar(p), [r, ds, da] = this.look(s, a); return (l - r) / Math.sqrt(1 + ds * ds + (da / r) ** 2); }
  /** Точка кожи и нормаль: s — вдоль оси, o — в какую сторону от неё; wide — по какому кругу усреднять нормаль, м. */
  spot(s, o, wide = 0.03) {
    const a = Math.atan2(o.dot(this.f), o.dot(this.e)), on = (s, a) => { const [r] = this.look(s, a); return this.a.clone().addScaledVector(this.d, s).addScaledVector(this.e, r * Math.cos(a)).addScaledVector(this.f, r * Math.sin(a)); };
    const p = on(s, a), h = wide / p.distanceTo(this.a.clone().addScaledVector(this.d, s)), n = on(s, a + h).sub(on(s, a - h)).cross(on(s + wide, a).sub(on(s - wide, a))).normalize();
    return { p, n, a };
  }
}

/** Оболочка ноги: часть from…to — от верхнего сустава до нижнего (в долях длины), угол считается от face. */
export function legShell(b, side, { bone = 'thigh', face, from = 0.02, to = 1.05, world = b.world() }) {
  const [top, low] = bone === 'thigh' ? ['thigh', 'shin'] : ['shin', 'foot'], a = b.joint(`${top}_${side}`, world), c = b.joint(`${low}_${side}`, world), d = c.clone().sub(a), l = d.length();
  // у согнутой ноги голень лежит над бедром, поэтому её здесь нет
  const re = bone === 'thigh' ? `^(pelvis|thigh(_ease\\d)?_${side}|shin_ease\\d_${side})$` : `^(shin(_ease\\d)?_${side}|foot_${side}|toes_${side})$`;
  const shell = new Shell({ a, d, e: face, from: from * l, to: to * l });
  return shell.add(b.fig, b.patch(`shell_${bone}_${side}`, new RegExp(re)), world).done();
}

/** Участки кисти, которыми она лежит на коже. */
export function handParts(b, s) {
  if (b[`_hand_${s}`]) return b[`_hand_${s}`];
  const { fig } = b, k = -sign(s), h = fig.joint(fig.pose({}).world, `hand_${s}`), out = {
    heel: fig.select(new RegExp(`^hand_${s}$`), (p) => p[1] > h.y - 0.035, 0.45),
    indexBase: fig.select(new RegExp(`^(hand|index_01)_${s}$`), (p) => p[1] < h.y - 0.065 && p[0] * k < h.x * k - 0.012, 0.45),
    littleBase: fig.select(new RegExp(`^(hand|little_01)_${s}$`), (p) => p[1] < h.y - 0.06 && p[0] * k > h.x * k + 0.004, 0.45),
    thumb1: fig.select(new RegExp(`^thumb_01_${s}$`)), thumb2: fig.select(new RegExp(`^thumb_02_${s}$`)), thumb3: fig.select(new RegExp(`^thumb_03_${s}$`)),
  };
  for (const f of FINGERS) for (const i of [1, 2, 3]) out[f + i] = fig.select(new RegExp(`^${f}_0${i}_${s}$`), undefined, 0.45);
  return (b[`_hand_${s}`] = out);
}

/** Поворот кисти стороны s: ладонь лежит на плоскости с нормалью n, пальцы — вдоль dir. */
export const palmOn = (hand, s, n, dir) => (s === 'r' ? hand.turn(n, dir) : flipQ(hand.turn(flip(n), flip(dir))));

/**
 * Положить кисть на оболочку и согнуть пальцы так, чтобы каждая фаланга легла на кожу.
 * at — { s, out }: где середина ладони (вдоль оси и в какую сторону от неё); dir — куда смотрят пальцы; press — насколько вдавлены ладонь и подушечки, мм;
 * thumb — привычное положение большого пальца { flexion, abduction, rotation, tip }; fan — насколько пальцы разведены, °; lean — привычный наклон кисти вперёд, °; first — с каких чисел начинать.
 * Возвращает кисть в мире: { p, q } и углы пальцев.
 */
export function drape(b, s, shell, { at, dir, press = [2, 0.8], fan = -3, curl = [6, 20], thumb = {}, lean = 0, first = null, name = `кисть ${s}` }, log) {
  const { fig } = b, hand = (b._open ??= openHand(fig, { spread: 0 })), parts = handParts(b, s), root = b.id(`hand_${s}`), k = -sign(s), T = { flexion: -12, abduction: 4, rotation: 0, tip: 8, ...thumb };
  const { p: P0, n } = shell.spot(at.s, at.out), y = n, z = dir.clone().addScaledVector(n, -dir.dot(n)).normalize(), x = y.clone().cross(z);
  const base = palmOn(hand, s, n, z), centre = V(-0.006 * k, 0, 0.055); // середина ладони от запястья
  const spreads = { index: -fan, middle: -fan * 0.2, ring: fan * 0.6, little: fan * 1.4 };
  const angles = (v) => {
    const out = {};
    FINGERS.forEach((f, i) => { out[`${f}_01`] = { flexion: v[i * 2], spread: spreads[f] }; out[`${f}_02`] = { flexion: v[i * 2 + 1] }; out[`${f}_03`] = { flexion: v[i * 2 + 1] * 0.55 }; });
    out.thumb_01 = { flexion: v[8], abduction: v[9], rotation: v[10] }; out.thumb_02 = { flexion: v[11] }; out.thumb_03 = { flexion: v[12] };
    return out;
  };
  const place = (v) => {
    const q = new THREE.Quaternion().setFromAxisAngle(x, rad(v[14])).multiply(new THREE.Quaternion().setFromAxisAngle(z, rad(v[15]))).multiply(base);
    return { q, p: P0.clone().addScaledVector(n, hand.lift + v[13] / 1000).addScaledVector(z, -centre.z).addScaledVector(x, -centre.x) };
  };
  const m = new THREE.Matrix4(), one = V(1, 1, 1), w = V(0, 0, 0);
  const gaps = (v) => {
    const { world } = fig.pose(Object.fromEntries(Object.entries(angles(v)).map(([j, o]) => [`${j}_${s}`, o]))), { p, q } = place(v);
    m.compose(p, q, one).multiply(world[root].clone().invert());
    return (part) => { const { P } = fig.surface(world, part); let g = Infinity; for (let i = 0; i < P.length; i += 3) g = Math.min(g, shell.gap(w.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m))); return g * 1000; };
  };
  const natural = [...FINGERS.flatMap(() => curl), T.flexion, T.abduction, T.rotation, T.tip, T.tip, 0, lean, 0], x0 = first ?? natural.map((v, i) => (i === 13 ? 6 : v));
  const lim = [...FINGERS.flatMap(() => [[-32, 85], [-8, 95]]), [-20, 50], [-10, 60], [-20, 45], [-10, 60], [-8, 60], [-25, 60], [-40, 40], [-40, 40]];
  const pull = [...FINGERS.flatMap(() => [0.05, 0.05]), 0.05, 0.05, 0.05, 0.08, 0.08, 0.002, 0.04, 0.04];
  // зазор стоит меньше, чем заход внутрь: через кожу пальцы не проходят, а лежать всеми фалангами на неровном бедре им необязательно
  const touch = (g, want, k, inside = 1.6) => { const d = g + want; return d > 0 ? d * k : d * inside; };
  const r = minimize(x0, (v) => {
    const g = gaps(v), e = [touch(g(parts.heel), press[0], 0.4), touch(g(parts.indexBase), press[0], 0.4), touch(g(parts.littleBase), press[0], 0.4)];
    for (const f of FINGERS) e.push(touch(g(parts[f + 1]), press[1], 0.1), touch(g(parts[f + 2]), press[1], 0.3), touch(g(parts[f + 3]), press[1], 0.6));
    e.push(touch(g(parts.thumb1), 2, 0), touch(g(parts.thumb2), press[1], 0.15), touch(g(parts.thumb3), press[1], 0.35));
    for (let i = 0; i < 3; i++) e.push((v[i * 2] - v[i * 2 + 2]) * 0.06, (v[i * 2 + 1] - v[i * 2 + 3]) * 0.06); // соседние пальцы согнуты похоже
    return e.concat(v.map((a, i) => (a - natural[i]) * pull[i]));
  }, lim, { h: 0.05, iters: 80 });
  const g = gaps(r.x), low = Object.fromEntries(Object.entries(parts).map(([j, p]) => [j, g(p)])), num = (a, c) => r.x.slice(a, c).map((v) => v.toFixed(0)).join(' ');
  log?.(`${name}, мм от кожи: ладонь ${['heel', 'indexBase', 'littleBase'].map((j) => low[j].toFixed(1)).join(' ')}; ${FINGERS.map((f) => [1, 2, 3].map((i) => low[f + i].toFixed(1)).join(' ')).join('; ')}; большой ${[1, 2, 3].map((i) => low['thumb' + i].toFixed(1)).join(' ')} | сгиб ${num(0, 8)}, большой ${num(8, 13)}, поправка ${num(13, 16)}, ошибка ${Math.sqrt(r.cost).toFixed(1)}`);
  return { ...place(r.x), fingers: angles(r.x), x: r.x, gaps: low };
}

/**
 * Кисть скользит по коже: в n + 1 местах пути она кладётся на неё заново, между ними переходит плавно.
 * knot(h) ставит тело, как оно стоит на доле пути h (0…1), и возвращает { shell, …что нужно для drape }. smooth(n, f) — таблица чисел с плавным переходом.
 * Возвращает at(h) → { p, q, fingers }.
 */
export function glide(b, s, n, knot, smooth, log) {
  let first = null, last = null, shape = null;
  const rows = [];
  for (let i = n; i >= 0; i--) {
    const { shell, ...how } = knot(i / n), H = drape(b, s, shell, { first, name: `кисть ${s}, ${i} из ${n}`, ...how }, log);
    first = H.x;
    if (last && last.dot(H.q) < 0) H.q.set(-H.q.x, -H.q.y, -H.q.z, -H.q.w);
    last = H.q;
    shape = Object.entries(H.fingers).map(([j, o]) => [j, Object.keys(o)]);
    rows[i] = [...H.p.toArray(), ...H.q.toArray(), ...shape.flatMap(([j, keys]) => keys.map((k) => H.fingers[j][k]))];
  }
  // соседние места усредняются: каждая посадка чуть своя, а ход должен быть ровным
  const calm = (R) => R.map((r, i) => (i && i < n ? r.map((v, k) => v / 2 + (R[i - 1][k] + R[i + 1][k]) / 4) : r)), once = calm(calm(rows)), more = calm(calm(calm(once)));
  const even = once.map((r, i) => r.map((v, k) => (k < 7 ? v : more[i][k]))), T = smooth(n, (h) => even[Math.round(h * n)]); // пальцы — сильнее: они легче всего дрожат
  return (h) => {
    const v = T(h), fingers = {};
    let i = 7;
    for (const [j, keys] of shape) fingers[j] = Object.fromEntries(keys.map((k) => [k, v[i++]]));
    return { p: V(v[0], v[1], v[2]), q: new THREE.Quaternion(v[3], v[4], v[5], v[6]).normalize(), fingers };
  };
}

/** Кисть, которая держит часть тела: запомнить её место относительно кости и возвращать в любой позе. */
export function keep(b, bone, hold, world = b.world()) {
  const own = world[b.id(bone)].clone().invert().multiply(new THREE.Matrix4().compose(hold.p, hold.q, V(1, 1, 1)));
  return (w = b.world()) => { const m = w[b.id(bone)].clone().multiply(own), p = V(0, 0, 0), q = new THREE.Quaternion(); m.decompose(p, q, V(0, 0, 0)); return { p, q }; };
}

/** Точки одной части тела внутри другой: ближайшая точка второй и её нормаль. Возвращает самое глубокое место, мм (минус — внутри). */
export function into(b, A, B, world = b.world(), reach = 0.03) {
  const a = b.fig.surface(world, A), c = b.fig.surface(world, B), size = reach, grid = new Map(), key = (x, y, z) => `${Math.floor(x / size)},${Math.floor(y / size)},${Math.floor(z / size)}`;
  for (let i = 0; i < c.P.length; i += 3) { const k = key(c.P[i], c.P[i + 1], c.P[i + 2]); (grid.get(k) ?? grid.set(k, []).get(k)).push(i); }
  let worst = Infinity, where = null, count = 0;
  for (let i = 0; i < a.P.length; i += 3) {
    const [x, y, z] = [a.P[i], a.P[i + 1], a.P[i + 2]];
    let best = reach * reach, j = -1;
    for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (let w = -1; w < 2; w++) for (const o of grid.get(key(x + u * size, y + v * size, z + w * size)) ?? []) { const l = (c.P[o] - x) ** 2 + (c.P[o + 1] - y) ** 2 + (c.P[o + 2] - z) ** 2; if (l < best) { best = l; j = o; } }
    if (j < 0) continue;
    const g = (x - c.P[j]) * c.N[j] + (y - c.P[j + 1]) * c.N[j + 1] + (z - c.P[j + 2]) * c.N[j + 2];
    if (g < -0.002) count++;
    if (g < worst) { worst = g; where = [x, y, z]; }
  }
  return { mm: worst === Infinity ? 99 : worst * 1000, where, count };
}
