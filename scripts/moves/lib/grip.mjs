// Хват под рукоять любой толщины: пальцы сгибаются, пока каждая фаланга не ляжет на рукоять.
import { GRIP, V, rad } from './kit.mjs';
import { minimize } from './solve.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'];

/** Точки пальцев по фалангам: вершина относится к той фаланге, чей вес больше. */
function phalanges(fig) {
  const own = new Map(fig.rig.joints.map((j) => [j.i, /^(index|middle|ring|little|thumb)_0\d_r$/.test(j.name) ? j.name.slice(0, -2) : j.name === 'hand_r' ? 'palm' : null]));
  const ids = {};
  for (let v = 0; v < fig.count; v++) {
    let best = 0, name = null;
    for (let k = 0; k < 4; k++) if (fig.W[v * 4 + k] > best) { best = fig.W[v * 4 + k]; name = own.get(fig.J[v * 4 + k]); }
    if (name) (ids[name] ??= []).push(v);
  }
  const take = (list, a, n, C) => { const o = new C(list.length * n); list.forEach((v, i) => { for (let k = 0; k < n; k++) o[i * n + k] = a[v * n + k]; }); return o; };
  return Object.fromEntries(Object.entries(ids).map(([k, l]) => [k, { ids: l, P: take(l, fig.P, 3, Float32Array), N: take(l, fig.N, 3, Float32Array), J: take(l, fig.J, 4, Uint8Array), W: take(l, fig.W, 4, Float32Array) }]));
}

/** Расстояние от оси рукояти до фаланги, мм. */
const gap = (fig, world, part, c, d) => {
  const { P } = fig.surface(world, part), v = V(0, 0, 0);
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(c); v.addScaledVector(d, -v.dot(d)); m = Math.min(m, v.length()); }
  return m * 1000;
};

/**
 * Углы пальцев для рукояти радиуса r (м) и место её оси в ладони.
 * У грифа 28 мм остаётся проверенный хват GRIP, для других толщин он подгоняется.
 */
export function gripFor(fig, r, slant = 0, log) {
  const palm = fig.meta.anchors.palm_r, base = 0.014, out = V(...palm.back).negate().normalize();
  const offset = V(...palm.offset).addScaledVector(out, r - base);
  const along = V(...palm.along).applyAxisAngle(V(...palm.back).normalize(), rad(slant));
  const parts = (fig._phalanges ??= phalanges(fig));
  const at = (angles, shift = offset) => { const { world } = fig.pose(angles); return { world, c: shift.clone().applyMatrix4(world[fig.rig.index.get('hand_r')]), d: fig.dir(world, 'hand_r', along) }; };
  const was = at(GRIP, V(...palm.offset)), grip = structuredClone(GRIP), R = r * 1000;
  // как далеко от грифа лежала каждая фаланга в проверенном хвате (мягкие ткани чуть вдавлены) — так же и здесь
  const before = Object.fromEntries(Object.entries(parts).map(([k, p]) => [k, gap(fig, was.world, p, was.c, was.d) - base * 1000]));
  for (const f of FINGERS) {
    const names = [1, 2, 3].map((k) => `${f}_0${k}`), x0 = names.map((n) => GRIP[n].flexion);
    const set = (x) => { names.forEach((n, i) => { grip[n] = { ...GRIP[n], flexion: x[i] }; }); };
    const s = minimize(x0.map((v) => v * base / (0.6 * r + 0.4 * base)), (x) => {
      set(x);
      const p = at(grip);
      return names.map((n, i) => (gap(fig, p.world, parts[n], p.c, p.d) - R - Math.min(before[n], [1.5, 4, 1][i])) * [1, 0.6, 1][i]).concat(x.map((v, i) => (v - x0[i]) * 0.02));
    }, [[0, 95], [0, 105], [0, 70]], { h: 0.2 });
    set(s.x);
  }
  // большой палец обхватывает рукоять с другой стороны
  {
    const names = ['thumb_01', 'thumb_02', 'thumb_03'];
    const set = (x) => { grip.thumb_01 = { flexion: x[0], abduction: x[1], rotation: 11 }; grip.thumb_02 = { flexion: x[2] }; grip.thumb_03 = { flexion: x[3] }; };
    const x0 = [-13, 15, 9, 53];
    // расстояние до оси не различает стороны, поэтому несколько начал: от прижатого до отведённого большого пальца
    const s = [15, 30, 45].map((ab) => minimize([-13, ab, 9, 45], (x) => {
      set(x);
      const p = at(grip);
      return names.map((n, i) => (gap(fig, p.world, parts[n], p.c, p.d) - R - Math.min(before[n], [12, 3, 1.5][i])) * [0.3, 1, 1][i]).concat(x.map((v, i) => (v - x0[i]) * 0.03));
    }, [[-20, 40], [-5, 60], [-5, 60], [-5, 70]], { h: 0.2 })).sort((p, q) => p.cost - q.cost)[0];
    set(s.x);
  }
  if (log) {
    const p = at(grip);
    log(`хват ${(r * 2000).toFixed(0)} мм:`, Object.keys(parts).map((k) => `${k} ${(gap(fig, p.world, parts[k], p.c, p.d) - R).toFixed(1)}`).join(', '));
  }
  return { grip, offset: offset.toArray() };
}
