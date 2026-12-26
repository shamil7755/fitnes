// Тело на коврике: мягкая опора с центром давления, перекат спины без скольжения.
import * as THREE from 'three';
import { V, lerp, round } from './kit.mjs';
import { minimize } from './solve.mjs';

/** Плавная кривая через точки [[u, значение], …] без выбросов между ними; в начале и в конце — без скорости. */
export function glide(list) {
  const n = list.length, d = list.slice(1).map(([x, y], i) => (y - list[i][1]) / (x - list[i][0]));
  const m = list.map((_, i) => (!i || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (u) => {
    if (u <= list[0][0]) return list[0][1];
    if (u >= list[n - 1][0]) return list[n - 1][1];
    const i = list.findIndex(([x]) => x > u) - 1, [x0, y0] = list[i], [x1, y1] = list[i + 1], h = x1 - x0, t = (u - x0) / h, t2 = t * t, t3 = t2 * t;
    return y0 * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + y1 * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2);
  };
}

/** Ритм, как tempo из kit.mjs, но со своим ходом: ease(доля отрезка) — доля пути; у каждого отрезка может быть свой. */
export function pace(phases, ease = (k) => k) {
  let from = 0;
  const list = phases.map((p) => ({ ...p, from: round(from), to: round(from += p.dur) })), total = round(from);
  return {
    total, phases: list.map(({ id, side, from: a, to }) => ({ id, ...(side ? { side } : {}), from: a, to })),
    /** Какой сейчас отрезок и доля его пути. */
    now(t) { const x = ((t % total) + total) % total, p = list.find((k) => x < k.to) ?? list.at(-1); return { ...p, k: (x - p.from) / (p.to - p.from) }; },
    u(t) { const { id, k, ease: own } = this.now(t), e = own ?? ease; return id === 'down' ? 1 - e(k) : id === 'touch' ? 0 : id === 'up' ? e(k) : 1; },
  };
}

/** Площадь кожи вокруг каждой вершины фигуры, м². */
function areas(fig) {
  if (fig._areas) return fig._areas;
  const out = new Float32Array(fig.count), { P } = fig.rest, I = fig.index, at = (i) => V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  for (let t = 0; t < I.length; t += 3) {
    const a = at(I[t]), s = at(I[t + 1]).sub(a).cross(at(I[t + 2]).sub(a)).length() / 6;
    out[I[t]] += s; out[I[t + 1]] += s; out[I[t + 2]] += s;
  }
  return (fig._areas = out);
}

/**
 * Мягкая опора: участок part вдавлен в коврик высотой top на volume кубических метров — лёжа неглубоко, на одной точке глубже.
 * press() ничего не двигает и возвращает { up — на сколько поднять тело, deep — самая глубокая вмятина, z — центр давления, load — нагрузка вершин, P }.
 */
export function cushion(b, { part, top, volume = 1.5e-5 }) {
  const own = Float32Array.from(part.ids, (v) => areas(b.fig)[v]);
  return {
    press(world) {
      const P = b.surface(part, world), n = own.length, load = new Float32Array(n);
      let low = Infinity;
      for (let i = 0; i < n; i++) low = Math.min(low, P[i * 3 + 1]);
      let lo = 0, hi = 0.03;
      for (let k = 0; k < 24; k++) {
        const deep = (lo + hi) / 2;
        let sum = 0;
        for (let i = 0; i < n; i++) sum += own[i] * Math.max(0, low + deep - P[i * 3 + 1]);
        if (sum < volume) lo = deep; else hi = deep;
      }
      const deep = (lo + hi) / 2;
      let sum = 0, z = 0;
      for (let i = 0; i < n; i++) { load[i] = own[i] * Math.max(0, low + deep - P[i * 3 + 1]); sum += load[i]; z += load[i] * P[i * 3 + 2]; }
      return { up: top - deep - low, deep, z: z / sum, load, P };
    },
    /** Опустить (поднять) тело на коврик. */
    settle() { const r = this.press(); b.shift.y += r.up; return r; },
  };
}

/** Куда уходит тело, если опора не скользит: set(k) ставит позу для k = 0…1, возвращается z(k), z(0) = 0. */
export function rolling(b, mat, set, n = 240) {
  const list = [];
  let was = null, z = 0;
  for (let i = 0; i <= n; i++) {
    set(i / n);
    const now = mat.press();
    if (was) {
      let sum = 0, move = 0;
      for (let v = 0; v < now.load.length; v++) { const w = was.load[v] + now.load[v]; if (w) { sum += w; move += w * (now.P[v * 3 + 2] - was.P[v * 3 + 2]); } }
      z -= move / sum;
    }
    list.push(z);
    was = now;
  }
  return (k) => { const x = Math.min(1, Math.max(0, k)) * n, i = Math.min(n - 1, Math.floor(x)); return list[i] + (list[i + 1] - list[i]) * (x - i); };
}

/** Прямая рука: от плечевого сустава до запястья точно вдоль line, сгиб локтя смотрит в сторону m. На вид локоть прямой около −5°. */
export function stretch(b, s, { line, m, bend = -4, twist = 0 }) {
  const want = line.clone().normalize(), u = want.clone();
  for (let i = 0; i < 3; i++) {
    b.aim(s, { u, m, bend, twist });
    const h = b.hand(s);
    u.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(h.wrist.sub(h.shoulder).normalize(), want));
  }
}

/** Кожа участка в позе: как далеко от неё точка, м (минус — внутри тела). Дальше far не ищет и возвращает far. */
export function skinOf(b, part, world, far = 0.03) {
  const { P, N } = b.fig.surface(world ?? b.world(), part), cell = 0.01, grid = new Map(), key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, to = (v) => Math.floor(v / cell);
  for (let i = 0; i < P.length; i += 3) { const k = key(to(P[i]), to(P[i + 1]), to(P[i + 2])), list = grid.get(k); if (list) list.push(i); else grid.set(k, [i]); }
  const rings = Math.ceil(far / cell);
  return (x, y, z) => {
    const a = to(x), c = to(y), e = to(z);
    let best = far * far, at = -1;
    for (let r = 0; r <= rings; r++) {
      if (at >= 0 && (r - 1) * cell > Math.sqrt(best)) break;
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
        if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) !== r) continue;
        for (const v of grid.get(key(a + i, c + j, e + k)) ?? []) { const d = (P[v] - x) ** 2 + (P[v + 1] - y) ** 2 + (P[v + 2] - z) ** 2; if (d < best) { best = d; at = v; } }
      }
    }
    if (at < 0) return far;
    const out = (x - P[at]) * N[at] + (y - P[at + 1]) * N[at + 1] + (z - P[at + 2]) * N[at + 2], d = Math.sqrt(best);
    return Math.abs(out) > d * 0.5 ? out : Math.sign(out || 1) * d;
  };
}
/** Ближайшая к коже skin точка участка: зазор, м (минус — заходит внутрь). */
export function nearest(b, part, skin, world) {
  const P = b.surface(part, world ?? b.world());
  let m = Infinity, at = 0;
  for (let i = 0; i < P.length; i += 3) { const d = skin(P[i], P[i + 1], P[i + 2]); if (d < m) { m = d; at = i; } }
  return { gap: m, where: V(P[at], P[at + 1], P[at + 2]) };
}

const FINGERS = ['index', 'middle', 'ring', 'little'];
/** Пальцы рядом друг с другом: чем сильнее они согнуты, тем больше сводятся (крайние значения — раскрытая ладонь и хват GRIP). */
const fan = (f, flexion) => { const k = Math.min(1, Math.max(0, (flexion + 25) / 95)), i = FINGERS.indexOf(f); return lerp([4, 0.8, -2.4, -5.6][i], [-7, -12, -16, -20][i], k); };

/**
 * Правая ладонь обхватывает своё тело (голень, бедро): кисть уже рядом, а здесь она прижимается к коже skin, потом по одному ложатся пальцы.
 * rest(рука) — остальные условия: где ладонь, куда смотрят пальцы и локоть. deep — насколько мягкие ткани прижаты, мм. Возвращает зазоры, мм.
 */
export function clasp(b, skin, rest, { deep = 1, curl = [8, 14, 9], thumb = [-20, 0, 4], tip = [[-30, -12], [-14, 20], [-5, 30]], lim = {} } = {}) {
  const { fig } = b, y = fig.joint(fig.pose({}).world, 'hand_r'), pad = (n, ...how) => b.patch('pad_' + n, ...how);
  const heel = pad('heel', /^hand_r$/, (p) => p[1] > y.y - 0.035, 0.45), base = pad('base', /^(hand|index_01|little_01)_r$/, (p) => p[1] < y.y - 0.06, 0.45), palm = pad('palm', /^(hand|(index|middle|ring|little|thumb)_01)_r$/, undefined, 0.5);
  const mm = (p, w = b.world()) => nearest(b, p, skin, w).gap * 1000, f = b.fingers.r = {};
  const bend = (k, x) => { f[k + '_01'] = { flexion: x[0], spread: fan(k, x[0]) }; f[k + '_02'] = { flexion: x[1] }; f[k + '_03'] = { flexion: x[2] }; };
  const side = (x) => { f.thumb_01 = { flexion: x[0], abduction: x[1], rotation: 0 }; f.thumb_02 = { flexion: x[2] }; f.thumb_03 = { flexion: x[2] }; };
  FINGERS.forEach((k) => bend(k, curl)); side(thumb);
  const e = b.reach('r', (h, [up]) => { const all = mm(palm, h.world); return [(all + deep) * 2, (mm(heel, h.world) - mm(base, h.world)) * 0.3, rest(h, up)]; }, { stiff: 1.5, extra: [[0, -0.03, 0.03]], lim: { hand: [-60, 60], deviation: [-15, 28], ...lim } });
  const out = { error: e.error }, parts = (k, from = 1) => [1, 2, 3].filter((i) => i >= from).map((i) => pad(`${k}_0${i}`, new RegExp(`^${k}_0${i}_r$`), undefined, 0.34)), gaps = (list) => { const w = b.world(); return list.map((p) => mm(p, w)); };
  const press = (g, i) => (g + deep * 0.7) * (g < -deep ? 3 : 1) * [0.4, 0.8, 1][i];
  for (const k of FINGERS) {
    const own = parts(k), r = minimize(curl, (x) => { bend(k, x); return [...gaps(own).map(press), ...x.map((v, i) => (v - curl[i]) * 0.02), (x[2] - x[1] * 0.6) * 0.06]; }, [[-25, 85], [-8, 95], [-5, 60]], { h: 0.5, iters: 30 });
    bend(k, r.x);
    out[k] = gaps(own).map((g) => g.toFixed(1)).join('/');
  }
  const own = parts('thumb', 2), r = minimize(thumb, (x) => { side(x); return [...gaps(own).map((g, i) => press(g, i + 1)), ...x.map((v, i) => (v - thumb[i]) * 0.05)]; }, tip, { h: 0.5, iters: 30 });
  side(r.x);
  out.thumb = gaps(own).map((g) => g.toFixed(1)).join('/');
  out.palm = mm(palm).toFixed(1);
  return out;
}
