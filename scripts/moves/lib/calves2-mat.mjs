// Сидя на коврике: одна нога прямая и работает стопой, другая согнута; лента на передней части стопы.
import * as THREE from 'three';
import { V, deg, rad, round } from './kit.mjs';
import { X, Y, Z, flip, flipQ, spin } from './body.mjs';

export const MAT = { kind: 'mat', width: 0.7, length: 1.75, thick: 0.012 }, F = MAT.thick;

/**
 * Нога s лежит на коврике почти прямо: пятка чуть перекатывается вокруг z = heel, носок отклонён от отвеса на point ° (плюс — вперёд, минус — на себя).
 * Без heel место находится само — при колене, согнутом на bend °.
 */
export function longLeg(b, { s = 'r', x, point, roll = 5, bend = 6, heel, toes = 0 }) {
  const w = b.fig.pose({}).world, a = b.fig.joint(w, 'foot_r'), t = b.fig.joint(w, 'toes_r'), yaw = spin(Y, deg(Math.atan2(a.x - t.x, t.z - a.z)));
  const turn = (p) => spin(Z, roll).multiply(spin(X, -90 + p)).multiply(yaw), q = turn(point), v = V(0, 0, 0), low = V(0, Infinity, 0);
  // низшая точка стопы; её место вдоль коврика — среднее по точкам рядом с ней: пятка круглая и перекатывается плавно
  const ids = b.patch('foot_r', /^(foot|toes)_r/).ids, pts = [];
  for (const i of ids) { v.fromArray(b.fig.rest.P, i * 3).sub(a).applyQuaternion(q); pts.push(v.y, v.z); low.y = Math.min(low.y, v.y); }
  let sum = 0;
  low.z = 0;
  for (let i = 0; i < pts.length; i += 2) { const k = Math.exp((low.y - pts[i]) / 0.003); sum += k; low.z += k * pts[i + 1]; }
  low.z /= sum;
  const y = F - 0.004 - low.y;
  let z;
  if (heel === undefined) { const h = b.joint('thigh_' + s), L = Math.sqrt(0.4223 ** 2 + 0.3995 ** 2 + 2 * 0.4223 * 0.3995 * Math.cos(rad(bend))); z = h.z + Math.sqrt(L * L - (h.y - y) ** 2 - (Math.abs(h.x) - x) ** 2); } else z = heel - low.z * 0.3;
  const [v3, q4] = s === 'r' ? [(k) => k, (k) => k] : [flip, flipQ];
  return { ...b.legTo(s, { p: v3(V(-x, y, z)), q: q4(q), pole: v3(V(-Math.sin(rad(roll)), 1, 0)), toes: q4(turn(point + toes)) }), heel: z + low.z * 0.3 };
}

/** Сесть на коврик: таз в z = 0, корпус как задан. legs() ставит ноги. */
export function sitDown(b, legs, sink = 0.006) {
  const butt = b.patch('butt', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.68 && p[1] < 1.0 && p[2] < 0.08);
  let y = 0.11, r;
  for (let i = 0; i < 5; i++) { b.hipsAt(V(0, y, 0)); r = legs(); y += F - sink - b.gap(butt, Y, 0); }
  b.hipsAt(V(0, y, 0));
  return legs() ?? r;
}

/** Выпуклая оболочка точек [x, z] вокруг нуля: расстояние до неё под каждым из n углов. */
function outline(pts, n) {
  return Array.from({ length: n }, (_, i) => {
    // опорная функция оболочки, а по ней — сама оболочка: ближайшая из касательных
    const a = (i / n) * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a);
    let best = Infinity;
    for (let k = -30; k <= 30; k++) { const e = a + (k / 31) * (Math.PI / 2), ex = Math.sin(e), ez = Math.cos(e), c = dx * ex + dz * ez; if (c < 0.03) continue; let m = -Infinity; for (const [x, z] of pts) m = Math.max(m, x * ex + z * ez); best = Math.min(best, m / c); }
    return best;
  });
}
/**
 * Место для ленты на передней части стопы, как ring из bands-ring.mjs, только ось идёт вдоль стопы: above — от сустава пальцев к пятке, м.
 * front — с какого места в сторону пальцев сечение больше не меняется, м от середины ленты.
 * Возвращает { skin, pose(world), drift(world) } — для strap.
 */
export function footRing(b, side, { above, reach = 0.034, rows = 5, front = -1 }) {
  const { fig } = b, id = b.id('foot_' + side), step = (reach * 2) / (rows - 1), n = 24, w0 = b.world();
  const far = b.joint('toes_' + side, w0), y = b.joint('foot_' + side, w0).sub(far);
  const rest = fig.pose({}).world, up = Y.clone().transformDirection(rest[id].clone().invert()).transformDirection(w0[id]); // тыл стопы
  y.addScaledVector(up, -y.dot(up)).normalize(); // вдоль подошвы
  const part = b.patch('forefoot ' + side, new RegExp(`^(foot|toes)_${side}$`)), basis = new THREE.Matrix4().makeBasis(y.clone().cross(up), y, up).setPosition(far.addScaledVector(y, above));
  const slices = (world, frame) => {
    const { P } = fig.surface(world, part), inv = frame.clone().invert(), v = V(0, 0, 0), out = Array.from({ length: rows }, () => []);
    for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv); for (let k = 0; k < rows; k++) if (Math.abs(v.y - (k - (rows - 1) / 2) * step) < 0.013) out[k].push([v.x, v.z]); }
    return out;
  };
  const mid = slices(w0, basis)[(rows - 1) / 2], c = [0, 1].map((k) => (Math.min(...mid.map((p) => p[k])) + Math.max(...mid.map((p) => p[k]))) / 2);
  basis.multiply(new THREE.Matrix4().makeTranslation(c[0], 0, c[1]));
  const local = w0[id].clone().invert().multiply(basis), radii = (world, frame) => {
    const own = slices(world, frame).map((s) => outline(s, n)), first = own.findIndex((_, k) => (k - (rows - 1) / 2) * step >= front - 1e-6);
    // ближе к пальцам, чем front, лента не облегает каждый палец, а идёт как по ровной трубе
    return own.map((_, k) => own[Math.max(k, first)].map((v, i, all) => round((front > -1 ? (all[(i + n - 1) % n] + 2 * v + all[(i + 1) % n]) / 4 + 0.0008 : v) * 1000, 10)));
  }, r = radii(w0, basis), at = (world) => world[id].clone().multiply(local);
  return {
    skin: { r, step: round(step) },
    pose(world) { const p = V(0, 0, 0), q = new THREE.Quaternion(); at(world).decompose(p, q, V(0, 0, 0)); return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v))]; },
    drift(world) { const now = radii(world, at(world)), d = now.slice(1, -1).flatMap((row, i) => row.map((v, j) => v - r[i + 1][j])); return [Math.min(...d), Math.max(...d)]; },
  };
}
