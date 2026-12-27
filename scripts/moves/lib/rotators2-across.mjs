// Тяга грифа поперёк корпуса: гриф закреплён одним концом в шарнире справа от человека, правая рука тянет другой конец, локоть уходит в сторону.
import { V, deg, lerp, round } from './kit.mjs';
import { along, at, cm, elbowTo, toLine, xyz } from './body.mjs';
import { stand } from './base.mjs';
import { cycle, edge } from './cycle.mjs';

/** Плавная кривая через три места: k — доля пути. */
const bow = (a, m, c, k) => { const q = m.clone().multiplyScalar(2).addScaledVector(a, -0.5).addScaledVector(c, -0.5); return a.clone().multiplyScalar((1 - k) ** 2).addScaledVector(q, 2 * k * (1 - k)).addScaledVector(c, k * k); };

/**
 * mine — снаряд landmine без места шарнира (y, hold, plates): шарнир встаёт так, чтобы внизу гриф лежал поперёк тела. body — поза для stand.
 * low — рукоять внизу от плеча [вбок, вперёд], reach — сколько до неё от плеча по отвесу; high — рукоять наверху от плеча [вниз, вперёд]; mid — изгиб пути на полдороге [доля высоты, вперёд от плеча].
 * poles — куда смотрит локоть внизу, на полпути и наверху. support(b) — свободная рука. Возвращает готовый повтор.
 */
export function rowAcross(b, log, { body, mine, r = 0.025, low, reach = 0.58, high, mid = [0.5, 0], poles, support, protraction = [12, -16], elevation = [0, -4], rhythm, levels, gear = [] }) {
  const load = V(-0.2, 0.6, 0.3);
  const pose = (say) => stand(b, { ...body, load: [[0.14, load]] }, say);
  Object.assign(b.arm.r, { protraction: protraction[0], elevation: elevation[0] });
  for (let i = 0; i < 3; i++) { pose(i > 1 ? log : null); const S = b.joint('upper_arm_r'); load.set(S.x + low[0], S.y - reach, S.z + low[1]); }
  support?.(b);
  const S = b.joint('upper_arm_r'), A = load.clone(), G = { kind: 'landmine', ...mine }, across = (y) => Math.sqrt(G.hold ** 2 - (y - G.y) ** 2);
  G.z = round(A.z); G.x = round(A.x - across(A.y));
  const on = (y, z) => V(G.x + Math.sqrt(G.hold ** 2 - (y - G.y) ** 2 - (z - G.z) ** 2), y, z), P = V(G.x, G.y, G.z);
  const C = V(0, S.y - high[0], S.z + high[1]), M = V(0, lerp(A.y, C.y, mid[0]), S.z + mid[1]), way = (k) => { const p = bow(A, M, C, k); return on(p.y, p.z); };
  const solve = (k, iters = 50) => {
    Object.assign(b.arm.r, { protraction: lerp(protraction[0], protraction[1], k), elevation: lerp(elevation[0], elevation[1], k) });
    const p = way(k), axis = P.clone().sub(p).normalize(), pole = bow(poles[0], poles[1], poles[2], k).normalize();
    const e = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, pole, 160)], { wrist: 0, stiff: 1, iters, lim: { hand: [-32, 32] } });
    return { p, error: e.error };
  };
  b.aimAt('r', A.clone().add(V(0, 0.09, 0)), poles[0], -90);
  let q;
  for (let i = 0; i < 4; i++) q = solve(0, 150);
  log(`тяга поперёк: плечо ${xyz(S)}, рукоять внизу ${xyz(A)}, наверху ${xyz(way(1))}, шарнир ${xyz(P)}, ошибка внизу ${q.error.toFixed(1)}, ${b.text()}`);
  // доля времени → доля пути, при которой рука и локоть двигаются ровно
  const N = 30, table = [[0, 0]];
  let was = null;
  for (let i = 0; i <= N; i++) { q = solve(i / N, 60); const h = b.hand('r'), now = [h.hold, h.elbow, h.a.elbow]; if (was) table.push([i / N, table.at(-1)[1] + Math.hypot(now[0].distanceTo(was[0]) / 0.3, now[1].distanceTo(was[1]) / 0.3, (now[2] - was[2]) / 70)]); was = now; }
  log(`у груди: ошибка ${q.error.toFixed(1)}, ${b.text()}`);
  const share = (w) => { const want = w * table[N][1], i = Math.max(1, table.findIndex(([, c]) => c >= want - 1e-9)), [v0, c0] = table[i - 1], [v1, c1] = table[i]; return lerp(v0, v1, Math.min(1, Math.max(0, (want - c0) / (c1 - c0)))); };
  let worst = 0;
  const res = cycle(b, log, { rhythm, levels, grips: 'r', gear: () => [G, ...gear], pose: (k) => { const s = solve(share(k)); worst = Math.max(worst, s.error); return { at: { r: s.p }, tracks: { mine: s.p.toArray().map((v) => round(v)) } }; } });
  log(`ошибка подбора до ${worst.toFixed(1)}`);
  // гриф до тела: от кулака до свободного конца и от кулака до блина
  const trunk = b.patch('тело без рабочей руки', /^(?!(upper_arm|forearm|radius|hand|thumb|index|middle|ring|little)\w*_r$).*$/), END = 2.2;
  let near = [9, 0], disc = [9, 0];
  res.frames.forEach((f, i) => {
    if (i % 3) return;
    const p = V(...res.extra.tracks.mine[i]), d = p.clone().sub(P).normalize(), skin = b.surface(trunk, f.world), g = toLine(skin, P.clone().addScaledVector(d, 1.88), P.clone().addScaledVector(d, END)).gap - r;
    if (g < near[0]) near = [g, f.t];
    const c = P.clone().addScaledVector(d, 1.815), all = b.surface(b.patch('всё тело', /.*/), f.world), v = V(0, 0, 0);
    for (let k = 0; k < all.length; k += 3) { v.set(all[k], all[k + 1], all[k + 2]).sub(c); const a = Math.abs(v.dot(d)), h = Math.sqrt(Math.max(0, v.lengthSq() - a * a)), m = Math.hypot(Math.max(0, a - 0.05), Math.max(0, h - 0.225)); if (m < disc[0]) disc = [m, f.t]; }
  });
  for (const [k, name] of [[0, 'внизу'], [1, 'наверху']]) {
    const h = b.hand('r', edge(res, k).world), u = h.elbow.clone().sub(h.shoulder).normalize(), w = h.wrist.clone().sub(h.elbow).normalize();
    log(`${name}: плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, рукоять ${h.hold.toArray().map(cm).join(' ')}, плечо к полу ${deg(Math.asin(u.y)).toFixed(0)}°, вбок ${deg(Math.atan2(-u.x, -u.z)).toFixed(0)}°, предплечье от отвеса ${deg(Math.acos(-w.y)).toFixed(0)}°`);
  }
  log(`гриф до тела ${cm(near[0])} см (${near[1].toFixed(1)} с), блин до тела ${cm(disc[0])} см (${disc[1].toFixed(1)} с)`);
  return res;
}
