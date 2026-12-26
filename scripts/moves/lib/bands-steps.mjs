// Шаги: какая стопа когда в воздухе и как она летит, где в это время центр тяжести — всегда над опорой и без рывков.
import * as THREE from 'three';
import { V, deg, lerp, rad, s5 } from './kit.mjs';
import { SIDES, Y, flip, flipQ, spin } from './body.mjs';

const FPS = 15;

/** Подошва правой стопы: точки от голеностопа (в позе покоя), куда смотрит носок, подушечка и пятка. */
function soleOf(b) {
  const { fig } = b;
  if (fig._tread) return fig._tread;
  const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r').sub(a), part = b.patch('foot', /^(foot|toes)_r/), P = [];
  let low = Infinity, back = Infinity;
  for (const i of part.ids) { const v = V(0, 0, 0).fromArray(fig.rest.P, i * 3).sub(a); P.push(v); low = Math.min(low, v.y); }
  const near = P.filter((v) => v.y < low + 0.03), d = V(t.x, 0, t.z).normalize();
  for (const v of near) back = Math.min(back, v.dot(d));
  return (fig._tread = { near, lift: -low, yaw: deg(Math.atan2(-d.x, d.z)), ball: V(t.x, low, t.z), heel: d.multiplyScalar(back + 0.012).setY(low) });
}

/**
 * Правая стопа: x — голеностоп от середины наружу, z — вдоль, yaw — носок наружу; pitch — наклон, ° (плюс — пятка выше носка, минус — носок выше), up — просвет под самой низкой точкой.
 * Возвращает { p, q } для legTo; для левой — flipFoot.
 */
export function footAt(b, { x, z, yaw = 10, pitch = 0, up = 0, sink = 0.002 }) {
  const s = soleOf(b), q = spin(Y, s.yaw - yaw), p = V(-x, s.lift, z), v = V(0, 0, 0);
  if (pitch) {
    const dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), r = new THREE.Quaternion().setFromAxisAngle(Y.clone().cross(dir).normalize(), rad(pitch)), pivot = (pitch > 0 ? s.ball : s.heel).clone().applyQuaternion(q).add(p);
    p.sub(pivot).applyQuaternion(r).add(pivot);
    q.premultiply(r);
  }
  let low = Infinity;
  for (const e of s.near) low = Math.min(low, v.copy(e).applyQuaternion(q).y);
  p.y = up - sink - low;
  return { p, q };
}
export const flipFoot = ({ p, q }) => ({ p: flip(p), q: flipQ(q) });

/** Выпуклый контур точек [x, z]. */
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half([...p].reverse())];
}
/** Стороны контура: [nx, nz, d] — внутри nx·x + nz·z ≤ d. */
const edges = (h) => h.map((a, i) => { const c = h[(i + 1) % h.length], n = [c[1] - a[1], a[0] - c[0]], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, (n[0] * a[0] + n[1] * a[1]) / l]; });
/** Насколько точка внутри контура (минус — снаружи), м. */
export const inside = (list, [x, z]) => Math.min(...list.map(([a, c, d]) => d - a * x - c * z));

/** След стоящей стопы на полу. */
function print(b, side, { x, z, yaw }) {
  const s = soleOf(b), q = spin(Y, s.yaw - yaw), k = side === 'r' ? 1 : -1;
  return s.near.filter((v) => v.y < -s.lift + 0.008).map((v) => v.clone().applyQuaternion(q)).map((v) => [k * (v.x - x), v.z + z]);
}

/** Разложение Холецкого: решает A·x = b для симметричной положительной матрицы сколько угодно раз. */
function factor(A) {
  const n = A.length, L = A.map(() => new Float64Array(n));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j]; }
  return (b) => {
    const x = Float64Array.from(b);
    for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) x[i] -= L[i][k] * x[k]; x[i] /= L[i][i]; }
    for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) x[i] -= L[k][i] * x[k]; x[i] /= L[i][i]; }
    return x;
  };
}

const FALL = 0.76 / 9.81; // высота центра тяжести к ускорению свободного падения: насколько ускорение тела сдвигает давление на опору
/** Куда давит тело на пол, если оно движется с ускорением: по пути центра тяжести, кадр i. */
export const press = (c, i) => { const n = c.length, a = c[(i + n - 1) % n], b = c[(i + 1) % n]; return [0, 1].map((e) => c[i][e] - FALL * FPS * FPS * (a[e] - 2 * c[i][e] + b[e])); };

/**
 * Самый плавный замкнутый путь центра тяжести: в каждом кадре он внутри своей опоры с запасом margin, м, и давление на пол тоже не выходит за её край —
 * так человек и правда может двигаться. polys — стороны опоры по кадрам; rest — куда путь тянет сам по себе (к середине между стопами), pull — насколько сильно.
 */
function glide(polys, margin, rest, pull) {
  const n = polys.length, N = 2 * n, P = Array.from({ length: N }, () => new Float64Array(N)), at = (i, e) => ((i + n) % n) * 2 + e;
  // цена — ускорения и их скачки
  for (const [row, k] of [[[1, -2, 1], 1], [[-1, 3, -3, 1], 12]]) for (let i = 0; i < n; i++) row.forEach((a, p) => row.forEach((c, r) => { for (const e of [0, 1]) P[at(i + p, e)][at(i + r, e)] += a * c * k; }));
  const q = new Float64Array(N);
  for (let i = 0; i < N; i++) { P[i][i] += pull; q[i] = pull * rest[i >> 1][i % 2]; }
  // условия: [номера, множители, предел]
  const K = FALL * FPS * FPS, rows = [];
  polys.forEach((list, i) => { for (const [a, z, d] of list) {
    rows.push([[at(i, 0), at(i, 1)], [a, z], d - margin]);
    const w = [a * (1 + 2 * K), z * (1 + 2 * K), -a * K, -z * K, -a * K, -z * K], l = Math.hypot(...w);
    rows.push([[at(i, 0), at(i, 1), at(i - 1, 0), at(i - 1, 1), at(i + 1, 0), at(i + 1, 1)], w.map((v) => v / l), d / l]);
  } });
  // попеременные шаги: сначала путь без условий, потом поправка в сторону нарушенных
  const R = 40, M = P.map((r) => Float64Array.from(r));
  for (const [ix, w] of rows) ix.forEach((a, p) => ix.forEach((c, r) => { M[a][c] += R * w[p] * w[r]; }));
  const run = factor(M), z = new Float64Array(rows.length), y = new Float64Array(rows.length);
  let x = Float64Array.from({ length: N }, (_, i) => rest[i >> 1][i % 2]);
  rows.forEach(([ix, w, d], k) => { z[k] = Math.min(d, ix.reduce((s, a, p) => s + w[p] * x[a], 0)); });
  for (let it = 0; it < 3000; it++) {
    const b = Float64Array.from(q);
    rows.forEach(([ix, w], k) => { const v = R * z[k] - y[k]; for (let p = 0; p < ix.length; p++) b[ix[p]] += w[p] * v; });
    x = run(b);
    let worst = 0;
    rows.forEach(([ix, w, d], k) => {
      let v = 0;
      for (let p = 0; p < ix.length; p++) v += w[p] * x[ix[p]];
      worst = Math.max(worst, v - d);
      const u = 1.6 * v - 0.6 * z[k];
      z[k] = Math.min(d, u + y[k] / R);
      y[k] += R * (u - z[k]);
    });
    if (it > 50 && worst < 1e-5) break;
  }
  return polys.map((_, i) => [x[2 * i], x[2 * i + 1]]);
}

/**
 * Шаги по кругу. feet — где стопы стоят в начале: { r: [x, z], l: [x, z] }, x — голеностоп от середины наружу; moves — [{ side, to: [x, z], from, till }]: какая стопа, куда и когда переступает, с.
 * lift — высота шага, tilt — наклон стопы в полёте, ° (вперёд: сначала отрывается пятка, потом ставится пятка; назад — всё наоборот),
 * margin — запас до края опоры, pull — насколько тело держится середины между стопами, а не раскачивается.
 * Возвращает { feet(t), com[кадр], poly[кадр] }: стопы { r, l } для legTo, центр тяжести [x, z] и опора.
 */
export function walk(b, { total, feet, moves, yaw = 10, lift = 0.04, tilt = 7, margin = 0.01, pull = 1e-3 }) {
  const n = Math.round(total * FPS), t0 = 1e-6;
  const state = (side, t) => {
    let at = feet[side];
    for (const m of moves) if (m.side === side) {
      if (t >= m.till - t0) { at = m.to; continue; }
      if (t > m.from + t0) {
        const k = (t - m.from) / (m.till - m.from), u = s5(k), ahead = m.to[1] >= at[1], w = ahead ? k : 1 - k;
        // просвет растёт сразу, а вперёд стопа уходит чуть позже: по полу она не скользит
        return { x: lerp(at[0], m.to[0], u), z: lerp(at[1], m.to[1], u), yaw, up: lift * (4 * k * (1 - k)) ** 2, pitch: tilt * (Math.sin(Math.PI * Math.min(1, w / 0.62)) ** 2 - 0.55 * Math.sin(Math.PI * Math.max(0, (w - 0.45) / 0.55)) ** 2), air: true };
      }
      break;
    }
    return { x: at[0], z: at[1], yaw };
  };
  const place = (t) => Object.fromEntries(SIDES.map((s) => { const f = state(s, t), p = footAt(b, f); return [s, { ...f, ...(s === 'r' ? p : flipFoot(p)) }]; }));
  const rest = Array.from({ length: n }, (_, i) => [0, SIDES.reduce((z, s) => z + b.arch({ z: state(s, i / FPS).z, yaw }) / 2, 0)]);
  const poly = Array.from({ length: n }, (_, i) => { const st = Object.fromEntries(SIDES.map((s) => [s, state(s, i / FPS)])); return edges(hull(SIDES.flatMap((s) => (st[s].air ? [] : print(b, s, st[s]))))); });
  return { feet: place, com: glide(poly, margin, rest, pull), poly };
}
