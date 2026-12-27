// Болгарский сплит-присед на петле TRX: задняя стопа лежит подъёмом в люльке, петля натянута и качается вокруг крепления.
import { V, lerp, rad, round, tempo } from './kit.mjs';
import { Y, cm, flip, flipQ, other, sign } from './body.mjs';
import { kneeling } from './base.mjs';
import { cycle } from './cycle.mjs';
import { halve, legLevels, onPath, reachOf } from './lunge-kit.mjs';
import { chest, kneeGap } from './lunges2-step.mjs';
import { thighTilt } from './lungesb-split.mjs';

const xyz = (p) => p.toArray().map(cm).join(' ');

/** Нижняя часть выпуклой оболочки точек [x, y] от самой левой до самой правой. */
function lower(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), h = [];
  for (const q of p) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); }
  return h;
}

/**
 * Стопа ноги s лежит подъёмом на дне люльки P: пальцы смотрят назад, подушечка на back позади дна; drop — на сколько ° пальцы ниже пятки, curl — наклон самих пальцев.
 * Высота подбирается, пока кожа над лентой (±half вдоль стопы) не коснётся дна.
 */
export function inLoop(b, s, P, { drop, curl, back = 0.06, half = 0.02, sink = 0.002, pole = V(0, -1, 0.35) }) {
  const { fig, rig } = b, side = (v) => (s === 'r' ? v : flip(v)), sideQ = (q) => (s === 'r' ? q : flipQ(q)), q = kneeling(fig, drop), toes = kneeling(fig, curl), ball = rig.joints[b.id('toes_r')].offset.clone().applyQuaternion(q), part = b.patch('loop_' + s, new RegExp(`^(foot|toes)_${s}`), undefined, 0.6);
  const x = s === 'r' ? P.x : -P.x;
  let y = P.y + 0.03, r;
  for (let i = 0; i < 6; i++) {
    r = b.legTo(s, { p: side(V(x, y, P.z - back).sub(ball)), q: sideQ(q), pole, toes: sideQ(toes) });
    const S = b.surface(part); let low = Infinity;
    for (let k = 0; k < S.length; k += 3) if (Math.abs(S[k + 2] - P.z) < half) low = Math.min(low, S[k + 1]);
    y += P.y - sink - low;
  }
  return r;
}

/**
 * F — передняя нога; foot — её стопа; loop: { height — дно люльки внизу, z: [внизу, стоя], x — от середины }, anchor — крепление [высота, z].
 * T — [внизу, стоя]: knee, lean, neck, drop, curl, share — доля веса на передней ноге; side — насколько таз сдвинут к передней ноге, gap — заднее колено до пола внизу. set() ставит руки.
 */
export function trxSplit(fig, log, { b, set, F = 'r', foot, loop, anchor, mast, base, half, T, rhythm, levels }) {
  const B = other(F), A = V(0, ...anchor), at = (k, u) => lerp(T[k][0], T[k][1], u), X = sign(B) * loop.x;
  const long = Math.hypot(X, A.y - loop.height, loop.z[0] - A.z), P = (u) => { const z = lerp(loop.z[0], loop.z[1], u); return V(X, A.y - Math.sqrt(long ** 2 - X * X - (z - A.z) ** 2), z); };
  b.hipsAt(V(0, 0.87, 0)); b.step(F, foot);
  const ankle = b.joint('foot_' + F), low = V(0, 0.43, -0.3), high = V(0, 0.872, -0.1), arch = b.arch(foot), h = V(0, 0, 0);
  const body = (u) => {
    b.pitch = at('lean', u); b.spine = { flexion: chest(-0.3) }; b.neck = { flexion: at('neck', u) };
    h.copy(onPath((t) => low.clone().lerp(high, t * 1.1 - 0.05), V(0, ankle.y, 0), reachOf(at('knee', u)))).setX(sign(F) * T.side);
    b.hipsAt(h);
    const r = { front: b.step(F, foot), rear: inLoop(b, B, P(u), { drop: at('drop', u), curl: at('curl', u) }) };
    set();
    return r;
  };
  const share = (u) => { const c = b.com(), p = P(u); return (c.z - p.z) / (arch - p.z); };
  body(1);
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) for (const [u, p] of [[0, low], [1, high]]) { body(u); p.z += (T.share[u] - share(u)) * (arch - P(u).z); }
    T.knee[0] = halve((k) => { T.knee[0] = k; body(0); return kneeGap(b, B) - T.gap; }, 85, 125);
  }
  let miss = 0;
  for (const u of [1, 0.75, 0.5, 0.25, 0]) {
    const r = body(u), k = b.joint('shin_' + F), p = P(u);
    log(`u ${u}: таз ${xyz(b.hips())}, колени ${r.front.knee.toFixed(0)} и ${r.rear.knee.toFixed(0)}°, переднее колено ${xyz(k)}, голень наклонена на ${(Math.atan2(k.z - ankle.z, k.y - ankle.y) * 180 / Math.PI).toFixed(0)}°, бедро ${thighTilt(b, F).toFixed(0)}°, заднее колено ${xyz(b.joint('shin_' + B))} до пола ${cm(kneeGap(b, B))}, голеностоп сзади сгиб ${b.leg[B].foot.dorsiflexion?.toFixed(0)}, петля ${xyz(p)}, отклонена на ${(Math.atan2(p.z - A.z, A.y - p.y) * 180 / Math.PI).toFixed(1)}°, не хватает ${r.rear.miss.toFixed(0)} мм, на передней ${(share(u) * 100).toFixed(0)}%, ц.т. вбок ${cm(b.com().x)}`);
  }
  // лента люльки: облегает стопу во всех положениях и идёт к концам рукояти
  const rise = 0.15, part = b.patch('loop_' + B, new RegExp(`^(foot|toes)_${B}`), undefined, 0.6), pts = [];
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    body(u);
    const p = P(u), y = A.clone().sub(p).normalize(), x = V(1, 0, 0).addScaledVector(y, -y.x).normalize(), z = x.clone().cross(y), S = b.surface(part), v = V(0, 0, 0);
    for (let i = 0; i < S.length; i += 3) { v.set(S[i], S[i + 1], S[i + 2]).sub(p); if (Math.abs(v.dot(z)) < 0.016) pts.push([v.dot(x), v.dot(y)]); }
  }
  const span = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
  log(`стопа в люльке: поперёк от ${cm(span[0])} до ${cm(span[1])} см, вверх до ${cm(Math.max(...pts.map((p) => p[1])))} см`);
  const path = lower([...pts, [-0.069, rise], [0.069, rise]]).filter((p, i, all) => !i || i === all.length - 1 || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 0.004).map((p) => p.map((v) => round(v, 1e4)));
  const res = cycle(b, log, {
    rhythm: tempo(rhythm), levels, pose: (u) => { const r = body(u); miss = Math.max(miss, r.rear.miss, r.front.miss); return { tracks: { loop: P(u).toArray().map((v) => round(v, 1e4)) } }; },
    gear: () => [{ kind: 'trxfoot', anchor, mast, base, half, long: round(long, 1e4), path, rise }],
  });
  if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
  return res;
}
export { Y, legLevels, rad };
