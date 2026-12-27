// Несколько движений подряд одной рукой: правая рука проходит через позы, между ними — именованные отрезки. Лента идёт от кулака назад к стойке.
import * as THREE from 'three';
import { lay } from '../../../src/body/gear/bands.ts';
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { cm } from './body.mjs';
import { elbowOnly, square } from './base.mjs';
import { cycle } from './cycle.mjs';
import { number, through } from './rearcable.mjs';
import { Skin } from './stretch-touch.mjs';

/** Почти прямая рука: d — от плеча к кулаку, e — куда смотрит локоть, bend — его сгиб. */
export const straight = (d, e, bend = 15) => { const a = d.clone().normalize(), o = square(a, e), h = rad(bend / 2); return { u: a.clone().multiplyScalar(Math.cos(h)).addScaledVector(o, Math.sin(h)), f: a.clone().multiplyScalar(Math.cos(h)).addScaledVector(o, -Math.sin(h)) }; };

/**
 * poses — { имя: { u, f, axis, pull, lift, upward } }: направления плеча, предплечья и рукояти (от большого пальца к мизинцу), лопатка (как у Blades).
 * parts — отрезки [id, секунды, …позы, через которые идёт рука (одна — стоять)]. Рукоять всегда поперёк предплечья, поэтому кисть прямая. twist — разворот предплечья в начале подбора (см. handle). gear(frames, tracks) — снаряды.
 */
export function chain(b, log, { poses, parts, twist = -20, levels, gear }) {
  const total = parts.reduce((s, [, d]) => s + d, 0), phases = [], ways = parts.map(([, , ...names]) => names.map((n) => poses[n]));
  let from = 0;
  for (const [id, dur] of parts) phases.push({ id, from: round(from), to: round(from += dur) });
  const clock = (t) => { let x = ((t % total) + total) % total; for (let i = 0; i < parts.length; i++) { if (x < parts[i][1]) return i + s5(x / parts[i][1]) * 0.999999; x -= parts[i][1]; } return 0; };
  const pose = (c) => {
    const i = Math.min(parts.length - 1, Math.floor(c)), k = even(i, c - i), list = ways[i], keys = (n) => list.map((p, j) => [j / Math.max(1, list.length - 1), p[n]]);
    if (list.length === 1) return list[0];
    const dir = (n) => through(keys(n), k).normalize(), num = (n) => number(list.map((p, j) => [j / (list.length - 1), p[n] ?? 0]), k);
    return { u: dir('u'), f: dir('f'), axis: dir('axis'), pull: num('pull'), lift: num('lift'), upward: num('upward') };
  };
  // доля времени → доля пути, при которой кулак и локоть идут с ровной скоростью
  const tables = ways.map(() => null);
  function even(i, x) {
    if (ways[i].length === 1) return x;
    if (!tables[i]) {
      const list = ways[i], dir = (n, k) => through(list.map((p, j) => [j / (list.length - 1), p[n]]), k).normalize(), t = [[0, 0]];
      for (let j = 0, was = null; j <= 40; j++) { const u = dir('u', j / 40).multiplyScalar(0.2708), h = u.clone().addScaledVector(dir('f', j / 40), 0.3276); if (was) t.push([j / 40, t.at(-1)[1] + Math.hypot(h.distanceTo(was[0]), u.distanceTo(was[1])) + 1e-4]); was = [h, u]; }
      tables[i] = t;
    }
    const t = tables[i], want = x * t.at(-1)[1], j = Math.max(1, t.findIndex((e) => e[1] >= want - 1e-9)), [k0, d0] = t[j - 1], [k1, d1] = t[j];
    return lerp(k0, k1, Math.min(1, Math.max(0, (want - d0) / (d1 - d0))));
  }
  const way = (p) => ({ u: p.u.clone().normalize(), m: square(p.u, p.f), bend: deg(p.u.angleTo(p.f)), axis: square(p.f, p.axis), wrist: 0 });
  const place = (c, iters) => { const p = pose(c); Object.assign(b.arm.r, { pull: p.pull, lift: p.lift, upward: p.upward }); return elbowOnly(b, 'r', { ...way(p), iters }).error; };
  const p0 = pose(clock(0));
  Object.assign(b.arm.r, { pull: p0.pull, lift: p0.lift, upward: p0.upward });
  b.aim('r', { ...way(p0), twist });
  for (let i = 0; i < 4; i++) place(clock(0), 150);
  let worst = [0, 0];
  const res = cycle(b, log, { rhythm: { total: round(total), phases, u: clock, rising: () => true }, levels, grips: 'r', gear, pose: (c, t) => { const e = place(c); if (e > worst[0]) worst = [e, t]; } });
  log(`связка: ${round(total, 10)} с, ошибка подбора до ${worst[0].toFixed(1)} (${worst[1].toFixed(1)} с)`);
  return res;
}

/** Расстояние от точки до отрезка a–z. */
const toBone = (p, a, z) => { const d = z.clone().sub(a), k = Math.min(1, Math.max(0, p.clone().sub(a).dot(d) / d.lengthSq())); return p.distanceTo(d.multiplyScalar(k).add(a)); };
/** Внутри ли точка: вдали от кожи нормаль ближайшей вершины врёт, поэтому считаем, сколько кожи над точкой и под ней. */
function inside({ P }, p) {
  let up = 0, down = 0;
  for (let i = 0; i < P.length; i += 3) if (Math.hypot(P[i] - p.x, P[i + 2] - p.z) < 0.012) { if (P[i + 1] > p.y) up++; else down++; }
  return up > 0 && down > 0;
}
/** Сколько от ленты до тела (без кисти, которая её держит), см: по самому узкому месту каждого отрезка; и сколько от полос ленты до оси «костяшки — локоть»: полосы должны обходить кисть и запястье с двух сторон (не ближе 2,5–3 см). */
export function bandClear(b, { frames, tempo, extra }, log, { gear = extra.gear, every = 2 } = {}) {
  const G = gear.find((g) => g.kind === 'band'), part = b.patch('тело без правой кисти', /^(?!(hand|thumb|index|middle|ring|little)\w*_r$).*$/), out = new Map(), axis = new Map();
  const least = (map, id, e) => { if (!(map.get(id)?.[0] < e[0])) map.set(id, e); };
  frames.forEach((f, i) => {
    if (i % every) return;
    const g = extra.grip[i], grip = { p: V(...g), q: new THREE.Quaternion(...g.slice(3)) }, { ribs } = lay(G, { at: {}, grip }), skin = new Skin(b.fig.surface(f.world, part)), id = tempo.phases.find((p) => f.t < p.to - 1e-6)?.id;
    const [shoulder, elbow, wrist, fist] = ['upper_arm_r', 'forearm_r', 'hand_r', 'middle_01_r'].map((n) => b.joint(n, f.world));
    for (const r of ribs) {
      // от середины полосы до середины кисти и предплечья; первые сантиметры лента охватывает кулак
      const mid = r[2], far = Math.min(toBone(mid, wrist, elbow), mid.distanceTo(grip.p) < 0.055 ? 1 : toBone(mid, wrist, fist));
      least(axis, id, [far, f.t]);
      for (const p of [r[0], r[4]]) {
        if (p.distanceTo(grip.p) < 0.07) continue;
        let d = skin.gap(p.x, p.y, p.z);
        if (d < -0.02 && skin.near(p.x, p.y, p.z).d > 0.03) d = toBone(p, wrist, elbow) < 0.035 || toBone(p, elbow, shoulder) < 0.045 || inside(skin, p) ? d : -d;
        least(out, id, [d, f.t, p]);
      }
    }
  });
  log(`лента до тела: ${[...out].map(([id, [d, t, p]]) => `${id} ${cm(d)} см (${t.toFixed(1)} с, ${p.toArray().map(cm).join(' ')})`).join('; ')}`);
  log(`лента до оси кисти и предплечья: ${[...axis].map(([id, [d, t]]) => `${id} ${cm(d)} см (${t.toFixed(1)} с)`).join('; ')}`);
  return Math.min(...[...out.values()].map((e) => e[0]));
}
