// Резиновая лента на теле (снаряд band в src/body/gear/bands.ts): сечения кожи под ней, её места по кадрам, длина и растяжение.
//   const legs = strap('ankle', [ring(b, 'r', 'shin', { above: 0.065 }), ring(b, 'l', 'shin', { above: 0.065 })], { width: 0.045 });
//   cycle(…, { pose: () => ({ tracks: { ...legs.tracks(b.world()) } }), gear: (frames, tracks) => [legs.gear(tracks, log)] });
// Вместо ring(…) в список можно поставить неподвижную опору: { at: [x, y, z], r } — стойка, { fist: 'r' } — кулак (нужен путь grip), { at, half } — под стопой.
import * as THREE from 'three';
import { lay } from '../../../src/body/gear/bands.ts';
import { V, round } from './kit.mjs';

/** Конечность: чьей кости держится кожа, какой сустав на дальнем конце и какие части тела в неё входят. */
const LIMBS = { shin: ['shin', 'foot', 'shin|foot'], thigh: ['thigh', 'shin', 'thigh|shin'], foot: ['foot', 'toes', 'foot|toes'], wrist: ['radius', 'hand', 'forearm|radius|hand'], arm: ['upper_arm', 'forearm', 'upper_arm|forearm'] };
const ANGLES = 24;

/** Выпуклая оболочка точек [x, z], против часовой стрелки, если x — вправо, z — вверх. */
function hullOf(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
/** Расстояние от нуля до оболочки в сторону [dx, dz]. */
function toHull(h, dx, dz) {
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length], ex = b[0] - a[0], ez = b[1] - a[1], d = dx * ez - dz * ex;
    if (Math.abs(d) < 1e-12) continue;
    const t = (a[0] * ez - a[1] * ex) / d, u = (a[0] * dz - a[1] * dx) / d;
    if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9) return t;
  }
  return 0;
}

/** Треугольники участка: номера вершин внутри него. */
function facesOf(fig, part) {
  if (part.faces) return part.faces;
  const at = new Int32Array(fig.count).fill(-1), out = [];
  part.ids.forEach((v, i) => { at[v] = i; });
  for (let i = 0; i < fig.index.length; i += 3) { const a = at[fig.index[i]], b = at[fig.index[i + 1]], c = at[fig.index[i + 2]]; if (a >= 0 && b >= 0 && c >= 0) out.push(a, b, c); }
  return (part.faces = out);
}

/**
 * Место для ленты на конечности: side — 'r' или 'l', limb — shin, thigh, wrist, arm; above — от дальнего сустава (голеностопа, колена, запястья, локтя) до середины ленты, м;
 * reach — на сколько вверх и вниз от неё снята кожа (половина ширины ленты и запас на наклон), м. Кожа берётся в нынешней позе.
 */
export function ring(b, side, limb, { above, reach = 0.05, rows = 7 }) {
  const { fig } = b, [bone, end, parts] = LIMBS[limb], id = b.id(`${bone}_${side}`), step = (reach * 2) / (rows - 1);
  // только кожа рядом с лентой: согнутая стопа или голень иначе тоже попали бы в сечение
  const rest = fig.pose({}).world, foot = fig.joint(rest, `${end}_${side}`), up = fig.joint(rest, `${bone}_${side}`).sub(foot).normalize();
  const part = b.patch(`ring ${limb} ${side} ${above} ${reach}`, new RegExp(`^(${parts})(_ease\\d)?_${side}$`), (p) => Math.abs((p[0] - foot.x) * up.x + (p[1] - foot.y) * up.y + (p[2] - foot.z) * up.z - above) < reach + 0.02), faces = facesOf(fig, part);
  const w0 = b.world(), far = b.joint(`${end}_${side}`, w0), y = b.joint(`${bone}_${side}`, w0).sub(far).normalize(), z = V(0, 0, 1).transformDirection(w0[id]);
  z.addScaledVector(y, -z.dot(y)).normalize();
  // сечения поперёк оси: оболочка точек, где рёбра сетки пересекают плоскость
  const cut = (world, frame) => {
    const { P } = fig.surface(world, part), inv = frame.clone().invert(), q = new Float32Array(P.length), v = V(0, 0, 0);
    for (let i = 0; i < P.length; i += 3) v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).toArray(q, i);
    return Array.from({ length: rows }, (_, k) => {
      const h = (k - (rows - 1) / 2) * step, pts = [];
      for (let i = 0; i < faces.length; i += 3) for (let e = 0; e < 3; e++) {
        const a = faces[i + e] * 3, c = faces[i + ((e + 1) % 3)] * 3, ya = q[a + 1] - h, yc = q[c + 1] - h;
        if (ya < 0 === yc < 0) continue;
        const t = ya / (ya - yc);
        pts.push([q[a] + (q[c] - q[a]) * t, q[a + 2] + (q[c + 2] - q[a + 2]) * t]);
      }
      return hullOf(pts);
    });
  };
  const radii = (hulls) => hulls.map((h) => Array.from({ length: ANGLES }, (_, i) => { const a = (i / ANGLES) * Math.PI * 2; return toHull(h, Math.sin(a), Math.cos(a)) * 1000; }));
  const basis = new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(far.addScaledVector(y, above));
  // ось — по середине среднего сечения
  const mid = cut(w0, basis)[(rows - 1) / 2], box = (k) => (Math.min(...mid.map((p) => p[k])) + Math.max(...mid.map((p) => p[k]))) / 2;
  basis.multiply(new THREE.Matrix4().makeTranslation(box(0), 0, box(1)));
  const local = w0[id].clone().invert().multiply(basis), r = radii(cut(w0, basis)).map((row) => row.map((v) => round(v, 10)));
  const at = (world) => world[id].clone().multiply(local);
  return {
    skin: { r, step: round(step) },
    /** Место и поворот в этой позе — для tracks. */
    pose(world) { const p = V(0, 0, 0), q = new THREE.Quaternion(); at(world).decompose(p, q, V(0, 0, 0)); return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v))]; },
    /** Насколько настоящая кожа в этой позе отличается от снятой, мм: [внутрь, наружу]. */
    drift(world) { const now = radii(cut(world, at(world))), d = now.slice(1, -1).flatMap((row, i) => row.map((v, j) => v - r[i + 1][j])); return [Math.min(...d), Math.max(...d)]; },
  };
}

/**
 * Лента через места over по порядку: tracks(world) — её места в кадре, gear(tracks) — снаряд. loop — петля.
 * width и thick — в покое; tight — растяжение в самый свободный момент: лента всегда натянута.
 */
export function strap(name, over, { width, thick = 0.0045, loop = true, tight = 1.2 }) {
  const key = (i) => name + 'ABCDEF'[i], stops = over.map((o, i) => (o.pose ? { track: key(i), skin: o.skin } : o));
  return {
    tracks: (world) => Object.fromEntries(over.flatMap((o, i) => (o.pose ? [[key(i), o.pose(world)]] : []))),
    gear(tracks, log) {
      const n = Math.max(...Object.values(tracks).map((l) => l.length)), hand = (g) => g && { p: V(...g), q: new THREE.Quaternion(...g.slice(3)) }, set = { over: stops, loop, width, thick, rest: 1e9 };
      const long = Array.from({ length: n }, (_, i) => lay(set, { at: Object.fromEntries(Object.entries(tracks).map(([k, l]) => [k, l[i]])), grip: hand(tracks.grip?.[i]), gripL: hand(tracks.gripL?.[i]) }).length);
      const min = Math.min(...long), max = Math.max(...long), rest = round(min / tight), wide = (l) => (width / Math.sqrt(l / rest) * 100).toFixed(1);
      log?.(`лента ${name}: в покое ${(rest * 100).toFixed(0)} см, натянута в ${(min / rest).toFixed(2)}–${(max / rest).toFixed(2)} раза, ширина ${wide(max)}–${wide(min)} см`);
      return { kind: 'band', over: stops, ...(loop ? { loop } : {}), width, thick, rest };
    },
    /** Проверка: насколько кожа под лентой меняется за повтор, мм. */
    drift(frames, log) { const d = over.flatMap((o) => (o.pose ? frames.filter((_, i) => i % 5 === 0).map((f) => o.drift(f.world)) : [])); log(`кожа под лентой ${name}: от ${Math.min(...d.map((v) => v[0])).toFixed(1)} до +${Math.max(...d.map((v) => v[1])).toFixed(1)} мм за повтор`); },
  };
}
