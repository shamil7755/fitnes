// Тело на неподвижных кистях: вис и упор на прямых руках, выход силой по опорным позам.
import { V, lerp } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo } from './body.mjs';

/** Плавная кривая через точки xs → ys: без выбросов между ними (Фритч — Карлсон). На концах скорость нулевая не нужна: её даёт ритм. */
export function smooth(xs, ys) {
  const n = xs.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  for (let i = 0; i < n; i++) {
    if (i === 0) m.push(d[0]); else if (i === n - 1) m.push(d[n - 2]);
    else if (d[i - 1] * d[i] <= 0) m.push(0);
    else { const a = xs[i] - xs[i - 1], b = xs[i + 1] - xs[i], w1 = 2 * b + a, w2 = b + 2 * a; m.push((w1 + w2) / (w1 / d[i - 1] + w2 / d[i])); }
  }
  return (x) => {
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = Math.min(1, Math.max(0, (x - xs[i]) / h)), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

/** Опорные позы → поза в любой доле пути. Поля — числа, списки чисел или векторы; k — доля пути. */
export function track(keys) {
  const ks = keys.map((p) => p.k), curves = {};
  for (const f of Object.keys(keys[0])) {
    if (f === 'k') continue;
    const list = keys.map((p) => (p[f].isVector3 ? p[f].toArray() : [p[f]].flat()));
    curves[f] = { one: typeof keys[0][f] === 'number', vec: keys[0][f].isVector3, c: list[0].map((_, i) => smooth(ks, list.map((v) => v[i]))) };
  }
  return (k) => Object.fromEntries(Object.entries(curves).map(([f, { one, vec, c }]) => { const v = c.map((g) => g(k)); return [f, one ? v[0] : vec ? V(...v) : v]; }));
}

/** Поставить корпус, лопатки и ноги по описанию позы. */
export function posture(b, p) {
  b.pitch = p.pitch; b.spine = { flexion: p.spine }; b.neck = { flexion: p.neck };
  for (const s of SIDES) {
    Object.assign(b.arm[s], { protraction: p.pro, elevation: p.up });
    b.leg[s] = { thigh: { flexion: p.thigh, abduction: p.spread ?? 1.5, rotation: p.turn ?? 0 }, shin: { flexion: p.knee }, foot: { dorsiflexion: p.foot ?? -32 }, toes: { extension: -10 } };
  }
}

/**
 * Прямые руки на неподвижных рукоятях (P — правая, axis — её направление): высоту тела задаёт сгиб локтя straight, °,
 * а вдоль z тело стоит так, чтобы центр тяжести был над опорой или под ней (z = over).
 */
export function straightArms(b, { P, axis, pole, straight = 6, wrist = 0, over = 0, lim = [-75, 45] }, { times = 3, iters = 30 } = {}) {
  let r;
  const q = P.clone(), arm = () => {
    r = b.reach('r', (h, [d]) => [at(h.hold, q.setY(P.y + d)), along(h.dir, axis), elbowTo(h, pole, 160), (h.a.elbow - straight) * 3], { extra: [[0, -0.4, 0.4]], wrist, iters, lim: { hand: lim } });
    b.mirror('r', ['arm']);
    b.shift.y -= r.extra[0];
  };
  for (let i = 0; i < times; i++) { arm(); b.shift.z += over - b.com().z; }
  arm();
  return r;
}

/**
 * Движение без толчков: ways — пройденный путь на равных отрезках k. Тело идёт по нему ровно, а изломы между опорными позами сглажены
 * (soft — на какой доле пути). pose — поза в доле пути k. Возвращает позу по доле хода u.
 */
export function flowing(pose, ways, soft = 0.07) {
  const n = ways.length - 1, share = smooth(ways.map((w) => w / ways[n]), ways.map((_, i) => i / n)), N = 200;
  const flat = (p) => Object.values(p).flatMap((v) => (v.isVector3 ? v.toArray() : v)), at = (u) => flat(pose(share(Math.min(1, Math.max(0, u)))));
  const like = pose(0), first = at(0), last = at(1);
  // за концами пути кривая продолжается отражением: крайние позы остаются на месте
  const wide = (i) => (i < 0 ? at(-i / N).map((v, j) => 2 * first[j] - v) : i > N ? at(2 - i / N).map((v, j) => 2 * last[j] - v) : at(i / N));
  const R = Math.round(soft * N * 3), raw = Array.from({ length: N + 2 * R + 1 }, (_, i) => wide(i - R)), w = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-(((i - R) / (soft * N)) ** 2) / 2)), sum = w.reduce((t, v) => t + v, 0);
  const table = Array.from({ length: N + 1 }, (_, i) => first.map((_, j) => w.reduce((t, v, k) => t + v * raw[i + k][j], 0) / sum));
  return (u) => {
    const x = Math.min(1, Math.max(0, u)) * N, i = Math.min(N - 1, Math.floor(x)), v = table[i].map((a, j) => lerp(a, table[i + 1][j], x - i));
    let c = 0;
    return Object.fromEntries(Object.entries(like).map(([f, o]) => { const m = o.isVector3 ? 3 : Array.isArray(o) ? o.length : 1, p = v.slice(c, (c += m)); return [f, o.isVector3 ? V(...p) : Array.isArray(o) ? p : p[0]]; }));
  };
}

/** Насколько тело не доходит до перекладины (высота y, z = 0) спереди, м; минус — заходит в неё. Считается, пока тело позади неё. */
export function clear(b, y, r) {
  const P = b.surface(b.patch('front', /^(pelvis|spine|scapula|clavicle|thigh|neck|head)/, (p) => Math.abs(p[0]) < 0.2));
  let m = -Infinity;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - y) < r + 0.004) m = Math.max(m, P[i + 2]);
  return -r - m;
}

/** Рука тянется к рукояти, тело стоит там, где велено: плечевые суставы — в [y, z]. */
export function shouldersAt(b, y, z) { const s = b.joint('upper_arm_r'); b.shift.y += y - s.y; b.shift.z += z - s.z; }
export const say = (b) => { const h = b.hand('r'); return `плечи ${cm(h.shoulder.y)} ${cm(h.shoulder.z)}, локоть ${h.elbow.toArray().map(cm).join(' ')}, таз ${cm(b.hips().y)} ${cm(b.hips().z)}, стопа ${cm(b.joint('foot_r').y)} ${cm(b.joint('foot_r').z)}, тяжесть z ${cm(b.com().z)}, ${b.text()}`; };
export { lerp };
