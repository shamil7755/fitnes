// Сани на привязи: упряжь или пояс — ленты по коже, от колец сзади идёт стропа или цепь до саней.
// Всё это считается по готовым кадрам: ходьба от него не зависит.
import * as THREE from 'three';
import { V, deg, round } from './kit.mjs';
import { cm } from './body.mjs';

const TAU = Math.PI * 2, COUNT = 56;

/** Выпуклая оболочка точек [u, v] против часовой стрелки. */
function convex(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half([...p].reverse())];
}
/** Сколько от точки c до края оболочки h в сторону угла a. */
function edgeOf(h, [cu, cv], a) {
  const du = Math.cos(a), dv = Math.sin(a);
  for (let i = 0; i < h.length; i++) {
    const [au, av] = h[i], [bu, bv] = h[(i + 1) % h.length], eu = bu - au, ev = bv - av, d = du * ev - dv * eu;
    if (Math.abs(d) < 1e-12) continue;
    const t = ((au - cu) * ev - (av - cv) * eu) / d, k = ((au - cu) * dv - (av - cv) * du) / d;
    if (t > 0 && k >= -1e-9 && k <= 1 + 1e-9) return t;
  }
  return 0;
}

/**
 * Лента на теле. Плоскость через p с нормалью n (обе — у стоящей фигуры) режет участок part; лента шириной wide натянута, поэтому лежит на выпуклой оболочке среза.
 * worlds — положения тела за всё движение: лента не заходит в кожу ни в одном из них. Возвращает числа для снаряда в осях кости bone:
 * c — середина среза, u и n — оси (третья — n × u), skin — ряды поперёк ленты через step: от середины до кожи, мм, по кругу от u.
 */
export function bandOn(b, bone, { part, p, n, u, wide, rows = 4, gap = 0.003 }, worlds) {
  const { fig } = b, id = b.id(bone), rest = fig.pose({}).world[id].clone().invert(), step = wide / (rows - 1), tol = Math.max(0.007, step * 0.6);
  const P = p.clone().applyMatrix4(rest), N = n.clone().transformDirection(rest).normalize(), U = u.clone().transformDirection(rest).addScaledVector(N, -u.clone().transformDirection(rest).dot(N)).normalize(), W = N.clone().cross(U);
  const flat = Array.from({ length: rows }, () => []), v = V(0, 0, 0);
  for (const world of worlds) {
    const own = world[id].clone().invert(), S = fig.surface(world, part).P;
    for (let i = 0; i < S.length; i += 3) {
      v.set(S[i], S[i + 1], S[i + 2]).applyMatrix4(own).sub(P);
      const d = v.dot(N);
      for (let k = 0; k < rows; k++) if (Math.abs(d - (k - (rows - 1) / 2) * step) < tol) flat[k].push([v.dot(U), v.dot(W)]);
    }
  }
  const hulls = flat.map(convex), all = hulls.flat(), mid = [0, 1].map((k) => (Math.min(...all.map((q) => q[k])) + Math.max(...all.map((q) => q[k]))) / 2);
  const raw = hulls.map((h) => Array.from({ length: COUNT }, (_, j) => edgeOf(h, mid, (j / COUNT) * TAU))), centre = (rows - 1) / 2, w2 = raw.reduce((q, _, i) => q + (i - centre) ** 2, 0);
  // лента жёсткая поперёк: по ширине — прямая полоса, вдоль — плавная; где тело выступает, она от него отходит
  const calm = (l, k = 3) => { let q = l; for (let t = 0; t < k; t++) q = q.map((x, j) => (q[(j + COUNT - 1) % COUNT] + 2 * x + q[(j + 1) % COUNT]) / 4); return q; };
  const base = calm(raw[0].map((_, j) => raw.reduce((q, r) => q + r[j], 0) / rows)), lean = calm(raw[0].map((_, j) => raw.reduce((q, r, i) => q + (i - centre) * r[j], 0) / w2), 6);
  const lack = base.map((q, j) => Math.max(0, ...raw.map((r, i) => r[j] - q - lean[j] * (i - centre)))), lift = calm(lack.map((_, j) => Math.max(...[-2, -1, 0, 1, 2].map((d) => lack[(j + d + COUNT) % COUNT]))), 2);
  const skin = raw.map((_, i) => base.map((q, j) => round((q + lean[j] * (i - centre) + lift[j] + gap) * 1000, 10)));
  const c = P.clone().addScaledVector(U, mid[0]).addScaledVector(W, mid[1]), list = (q, k) => q.toArray().map((x) => round(x, k));
  return { c: list(c, 1e4), u: list(U, 1e5), n: list(N, 1e5), step: round(step), skin };
}
/** Точка на ленте: ряд k (можно дробный), угол a от оси u, out — на сколько наружу от кожи; в осях кости. */
export function onBand({ c, u, n, step, skin }, k, a, out = 0) {
  const N = V(...n), U = V(...u), W = N.clone().cross(U), j = ((a / TAU) % 1 + 1) % 1 * COUNT, j0 = Math.floor(j), x = j - j0, r = (skin[k][j0 % COUNT] * (1 - x) + skin[k][(j0 + 1) % COUNT] * x) / 1000 + out;
  return V(...c).addScaledVector(N, (k - (skin.length - 1) / 2) * step).addScaledVector(U, Math.cos(a) * r).addScaledVector(W, Math.sin(a) * r);
}

const TORSO = /^(spine|scapula|clavicle|neck)/;
/** Какие кадры смотреть, чтобы лента не зашла в кожу. */
const some = (frames, n = 10) => Array.from({ length: n }, (_, i) => frames[Math.floor((i * frames.length) / n)].world);

/** Упряжь: широкая лента вокруг груди под мышками и две лямки через плечи; кольцо — сзади на ленте. y — высота ленты у стоящей фигуры. */
export function harness(b, frames, { y = 1.225 } = {}) {
  const worlds = some(frames), bone = 'spine_04', chest = b.patch('грудная клетка', TORSO, (p) => p[1] > 1.1 && p[1] < 1.36), top = b.patch('плечи у шеи', TORSO, (p) => p[1] > y - 0.03 && p[1] < 1.56 && Math.abs(p[0]) < 0.16);
  const belt = bandOn(b, bone, { part: chest, p: V(0, y, 0), n: V(0, 1, 0), u: V(0, 0, 1), wide: 0.06, rows: 4 }, worlds);
  const straps = [-1, 1].map((s) => bandOn(b, bone, { part: top, p: V(s * 0.088, 1.35, 0), n: V(1, 0, s * -0.2), u: V(0, 0, 1), wide: 0.044, rows: 3, gap: 0.004 }, worlds));
  // лямки видны только над лентой: концы заправлены под неё
  const rest = b.fig.pose({}).world[b.id(bone)];
  for (const s of straps) {
    const high = (j) => onBand(s, 1, (j / COUNT) * TAU).applyMatrix4(rest).y > y - 0.012, up = COUNT * 0.75;
    let from = up, to = up;
    while (high(from - 1) && up - from < COUNT / 2) from--;
    while (high(to + 1) && to - up < COUNT / 2) to++;
    s.arc = [from, to];
  }
  return { bone, belt, straps, rings: [onBand(belt, 1, Math.PI, 0.02).lerp(onBand(belt, 2, Math.PI, 0.02), 0.5)] };
}
/**
 * Пояс на тазе и короткая стропа от него назад: она лежит на крестце и ягодицах и кончается кольцом там, где привязь отходит от тела.
 * eye — [высота, z] проушины саней: от неё зависит, где это место. Возвращает ещё tail — точки стропы (она шириной вдоль x).
 */
export function belt(b, frames, { eye, y = 0.985, wide = 0.075, half = 0.022, gap = 0.004, off = 0.03 } = {}) {
  const worlds = some(frames), bone = 'spine_01', id = b.id(bone), part = b.patch('поясница и таз', /^(pelvis|spine_0[1-3]|thigh)/, (p) => p[1] > y - 0.1 && p[1] < y + 0.1), own = bandOn(b, bone, { part, p: V(0, y, 0), n: V(0, 1, 0), u: V(0, 0, 1), wide, rows: 5 }, worlds);
  const back = b.patch('крестец и ягодицы', /^(pelvis|spine_0[1-3]|thigh)/, (p, n) => p[1] > 0.72 && p[1] < y + 0.02 && Math.abs(p[0]) < half && p[2] < 0.03), v = V(0, 0, 0), inv = worlds.map((w) => w[id].clone().invert()), pts = [];
  worlds.forEach((w, i) => { const S = b.surface(back, w); for (let k = 0; k < S.length; k += 3) { v.set(S[k], S[k + 1], S[k + 2]).applyMatrix4(inv[i]); pts.push([v.z, v.y]); } });
  const from = onBand(own, 2, Math.PI, 0.009), mean = inv.map((m) => V(0, ...eye).applyMatrix4(m)).reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(inv.length), start = [from.z, from.y], end = [mean.z, mean.y];
  // самый короткий путь от пояса к саням в обход тела: выпуклая оболочка кожи вместе с обоими концами
  const h = convex([...pts, start, end]), n = h.length, at = (q) => h.findIndex((p) => p[0] === q[0] && p[1] === q[1]), a = at(start), z = at(end), walk = (d) => { const out = []; for (let i = a; ; i = (i + d + n) % n) { out.push(h[i]); if (i === z) return out; } };
  const long = (l) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0), way = [walk(1), walk(-1)].sort((p, q) => long(p) - long(q))[0], last = way.at(-2), d = [end[0] - last[0], end[1] - last[1]], l = Math.hypot(...d);
  const skin = [...way.slice(0, -1).filter((p, i, l) => !i || i === l.length - 1 || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.009), [last[0] + (d[0] / l) * off, last[1] + (d[1] / l) * off]], mid = [0, 1].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
  const tail = skin.map((p, i) => { const q = [skin[Math.max(0, i - 1)], skin[Math.min(skin.length - 1, i + 1)]], t = [q[1][0] - q[0][0], q[1][1] - q[0][1]], m = Math.hypot(...t) || 1; let o = [t[1] / m, -t[0] / m]; if (o[0] * (p[0] - mid[0]) + o[1] * (p[1] - mid[1]) < 0) o = o.map((x) => -x); return [0, p[1] + o[1] * gap, p[0] + o[0] * gap].map((x) => round(x)); });
  return { bone, belt: own, straps: [], tail, rings: [V(...tail.at(-1))] };
}

/**
 * Сани на привязи к упряжи или поясу. long — от середины колец до проушины саней, eye — высота проушины, yoke — на каком расстоянии от колец сходятся две ветви (0 — кольцо одно), front — где впереди кончается полоса.
 * Возвращает пути { harness, sled } и снаряд towsled.
 */
export function tow(b, frames, { on, long, eye = 0.115, yoke = 0, line = 'strap', plates = [25, 25], front = 0.62, road }, log) {
  const id = b.id(on.bone), mid = on.rings.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(on.rings.length), o = V(0, 0, 0), q = new THREE.Quaternion(), k = V(0, 0, 0), harnessAt = [], sled = [], tilt = [];
  for (const { world } of frames) {
    world[id].decompose(o, q, k);
    const was = harnessAt.at(-1), s = was && q.x * was[3] + q.y * was[4] + q.z * was[5] + q.w * was[6] < 0 ? -1 : 1, m = mid.clone().applyMatrix4(world[id]);
    harnessAt.push([...o.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v * s, 1e5))]);
    sled.push([round(m.z - Math.sqrt(long * long - (m.y - eye) ** 2 - m.x * m.x))]);
    tilt.push(deg(Math.asin((m.y - eye) / long)));
  }
  const z = sled.map(([v]) => v), far = Math.min(...z), back = far - 0.9;
  log(`привязь ${cm(long)} см: проушина ${cm(far)}…${cm(Math.max(...z))}, наклон ${Math.min(...tilt).toFixed(0)}…${Math.max(...tilt).toFixed(0)}°, полоса от ${cm(back)} до ${cm(front)}`);
  const gear = { kind: 'towsled', eye, long, yoke, line, plates, belt: on.belt, straps: on.straps, ...(on.tail ? { tail: on.tail } : {}), rings: on.rings.map((p) => p.toArray().map((v) => round(v))), road: { length: round(front - back), width: 0.86, z: round((front + back) / 2), ...road } };
  return { tracks: { harness: harnessAt, sled }, gear };
}
