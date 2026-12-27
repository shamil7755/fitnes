// Тяги гантелей и гирь: наклон стоя, по очереди с пола, локти в стороны, упор грудью в край скамьи, одна рука с опорой на другую.
import { V, deg, lerp, rad, round } from './kit.mjs';
import { SIDES, X, along, at, cm, elbowTo, flip, flipQ } from './body.mjs';
import { square, stand } from './base.mjs';
import { cycle } from './cycle.mjs';
import { elbows } from './elbow.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { OVER } from './hang.mjs';
import { axisOf, curve, row } from './row.mjs';
import { LATS, fromTop } from './cablats1.mjs';

export const DOWN = V(0, -1, 0), BACK = V(0, 0, -1);
/** Корпус в наклоне держит поясница. */
export const BENT = { ...LATS, lower_back: 0.4 };
const near0 = (T, { x, k, up = 0, fwd = 0.04 }) => T.point(k).add(V(0, up, fwd)).setX(x);

/**
 * Наклон стоя, обе руки (или одна — one) тянут снаряды из-под плеч к корпусу. x и k — где рукоять у корпуса: от середины, м, и место от плеч (0) до таза (1); up, fwd — поправка вверх и вперёд.
 * low — рукоять внизу [от середины, вперёд от плеча], mid — изгиб пути [доля высоты, вперёд от плеча, доля пути вбок], axis — рукоять [внизу, у корпуса].
 */
export function bentRow(b, log, { x, k, up, fwd, low = [x, 0], mid = [0.5, -0.03], axis = [V(0.06, 0, -1), V(0.06, 0, -1)], ...how }) {
  const sh = b.joint('upper_arm_r'), near = near0(axisOf(b), { x, k, up, fwd });
  return row(b, log, {
    grips: 'r', far: V(low[0], 0.45, sh.z + low[1]), out: DOWN, twist: 0, pole: [V(-0.2, 0, -1), V(-0.25, 1, -0.4)], protraction: [10, -14], rhythm: fromTop(), levels: BENT,
    path: (v, far) => ({ p: curve(far, V(lerp(low[0], x, mid[2] ?? 0.6), lerp(far.y, near.y, mid[0]), sh.z + mid[1]), near, v), axis: axis[0].clone().lerp(axis[1], v).normalize() }), ...how,
  });
}

/** Насколько снаряд рядом с телом: самое маленькое расстояние от отрезка вдоль рукояти (half — его половина, down — на сколько он ниже рукояти) до участка re, см. */
export function clear(b, frames, s, re, { half = 0.14, down = 0 } = {}) {
  const part = b.patch('near' + re.source, re);
  let best = Infinity, when = 0;
  for (const f of frames) {
    const h = b.hand(s, f.world), c = h.hold.clone().add(V(0, -down, 0)), P = b.surface(part, f.world), d = h.dir, v = V(0, 0, 0);
    for (let i = 0; i < P.length; i += 3) {
      v.set(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z);
      const k = v.dot(d), m = Math.sqrt(Math.max(0, v.lengthSq() - k * k) + Math.max(0, Math.abs(k) - half) ** 2);
      if (m < best) { best = m; when = f.t; }
    }
  }
  return `${cm(best)} см (${when.toFixed(1)} с)`;
}

/**
 * Тяга по очереди: одна рука тянет, другая держит свой снаряд. path(v) → { p, axis } правой руки (v: 0 — снаряд внизу, 1 — у корпуса), у левой — отражение.
 * body(r, l) — поза тела по долям пути обеих рук. rhythm — из taking. Цикл ровный: доля пути считается так же, как в row.
 */
export function alternate(b, log, { path, pole, twist = 0, wrist = [0, 0], stiff = 1, protraction = [12, -14], elevation = [2, -4], body, rhythm, levels, gear, lim, near, tracks }) {
  const own = (s, v) => (s === 'r' ? v.clone() : flip(v)), limits = { hand: [-40, 40], ...lim };
  const arm = (s, v, iters) => {
    const { p, axis } = path(v), P = own(s, p), D = own(s, axis), q = own(s, pole[0].clone().lerp(pole[1], v));
    return { ...b.reach(s, (h) => [at(h.hold, P), along(h.dir, D), elbowTo(h, q, 160)], { wrist: lerp(wrist[0], wrist[1], v), stiff, iters, lim: limits }), P };
  };
  const place = (r, l, iters = 40) => {
    for (const [s, v] of [['r', r], ['l', l]]) Object.assign(b.arm[s], { protraction: lerp(protraction[0], protraction[1], v), elevation: lerp(elevation[0], elevation[1], v) });
    body?.(r, l);
    const [a, c] = [arm('r', r, iters), arm('l', l, iters)];
    return { at: { r: a.P, l: c.P }, error: Math.max(a.error, c.error) };
  };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: protraction[0], elevation: elevation[0] });
  body?.(0, 0);
  for (const s of SIDES) { const p = own(s, path(0).p), sh = b.joint('upper_arm_' + s); b.aimAt(s, p.clone().addScaledVector(sh.sub(p).normalize(), 0.09), own(s, pole[0]), twist); }
  let r;
  for (let i = 0; i < 4; i++) r = place(0, 0, 150);
  const say = (name) => { const h = b.hand('r'); log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, ${b.text()} | левая ${b.text('l')}`); };
  say('обе внизу');
  const N = 32, table = [[0, 0]], first = { r: b.arm.r, l: b.arm.l };
  for (let i = 1, was = [path(0).p, b.arm.r.elbow]; i <= N; i++) {
    r = place(i / N, 0, i < N ? 60 : 200);
    const now = [r.at.r, b.arm.r.elbow];
    table.push([i / N, table.at(-1)[1] + Math.hypot(now[0].distanceTo(was[0]) / 0.3, (now[1] - was[1]) / 60)]);
    was = now;
  }
  say('правая у корпуса');
  if (rhythm.u(0, 'r') < 0.5) Object.assign(b.arm, first);
  const share = (w) => { const want = w * table[N][1], i = Math.max(1, table.findIndex(([, c]) => c >= want - 1e-9)), [v0, c0] = table[i - 1], [v1, c1] = table[i]; return v0 + (v1 - v0) * Math.min(1, Math.max(0, (want - c0) / (c1 - c0))); };
  let worst = 0;
  const res = cycle(b, log, { rhythm, levels, gear, grips: 'rl', pose: (_, t) => { const p = place(share(rhythm.u(t, 'r')), share(rhythm.u(t, 'l'))); worst = Math.max(worst, p.error); return { at: p.at, tracks: tracks?.(b) }; } });
  log(`по очереди: самая большая ошибка ${worst.toFixed(1)}`);
  near?.(res);
  return res;
}

/**
 * Локти в стороны, предплечья висят: k = 0 — руки опущены, 1 — плечи на уровне плечевых суставов, предплечья отвесно. spin — на сколько ° предплечье потом повёрнуто вперёд-вверх вокруг плеча.
 * from — на сколько ° плечо отведено внизу, to — вверху; bend — сгиб локтя [внизу, вверху].
 */
export function flared(k, { from = 14, to = 90, bend = [18, 90], spin = 0, wrist = 0 } = {}) {
  const a = rad(lerp(from, to, k)), u = V(-Math.sin(a), -Math.cos(a), 0), m = square(u, DOWN);
  if (spin) m.applyAxisAngle(u, rad(spin));
  return { u, m, bend: lerp(bend[0], bend[1], k), twist: 0, axis: OVER.clone(), wrist };
}

/** Прямые руки с гантелями идут назад вдоль тела: a — угол рук от отвеса назад [внизу, у бёдер], °, side — насколько они разведены, bend — сгиб локтя (меньше 17° сустав не разгибается). */
export function sweepBack(b, log, { a: [from, to], side, bend = [20, 18], twist = 0, wrist = 0, protraction = [8, -12], elevation = [0, -6], rhythm, levels, gear, near }) {
  return elbows(b.fig, log, {
    b, rhythm, levels, grips: 'r', gear, near,
    arm: (k) => {
      const a = rad(lerp(from, to, k)), u = V(-lerp(side[0], side[1], k), -Math.cos(a), -Math.sin(a)).normalize();
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(protraction[0], protraction[1], k), elevation: lerp(elevation[0], elevation[1], k) });
      return { u, m: square(u, V(0, -Math.sin(a), Math.cos(a))), bend: lerp(bend[0], bend[1], k), twist, wrist };
    },
  });
}

/**
 * Стоя за спинкой наклонной скамьи, грудь лежит на её верхнем крае: bench — размеры (как у incline), k — где край касается груди: от плеч (0) до таза (1), towel — толщина полотенца на крае,
 * sink — насколько грудь вдавлена. Высота таза подбирается, чтобы грудь легла ровно на край. Возвращает bench.z и край.
 */
export function overEdge(b, log, bench, { feet, lean, spine = [0, 0, -1, -1, -1], neck = [-7, -7, -7], k = 0.3, towel = 0.012, sink = 0.012, over = 0.05 }) {
  const a = rad(bench.tilt), want = bench.top + bench.back * Math.sin(a) + towel - sink, part = b.patch('chest', /^(spine|clavicle|scapula|pelvis)/, (p, n) => n[2] > 0.2 && Math.abs(p[0]) < bench.width / 2 - 0.01);
  let hip = 0.83, c;
  for (let i = 0; i < 6; i++) {
    stand(b, { feet, hip, lean, spine, neck, over: b.arch(feet) + over }, i > 4 ? log : null);
    const T = axisOf(b), o = T.point(k), P = b.surface(part);
    let g = 0;
    for (let j = 0; j < P.length; j += 3) { const y = P[j + 1] - o.y, z = P[j + 2] - o.z; if (Math.abs(y * T.down.y + z * T.down.z) < 0.012) g = Math.max(g, y * T.front.y + z * T.front.z); }
    c = o.addScaledVector(T.front, g);
    if (i < 5) hip += want - c.y;
  }
  const z = c.z + bench.back * Math.cos(a);
  log(`грудь на краю спинки: таз ${cm(hip)} см, край ${cm(c.y)} (нужно ${cm(want)}) z ${cm(c.z)}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, сгиб скамьи z ${cm(z)}`);
  return { z: round(z), edge: V(0, bench.top + bench.back * Math.sin(a), c.z) };
}

/** Свободная левая ладонь стоит на подушке с наклоном slope (спуск — вперёд): p — запястье; возвращает hold(): довести руку до места, когда корпус двигается. */
export function handOn(b, log, { p, slope = 0, into = 0.25, pole = V(0.7, 0.1, -0.5), wrist = -60, spread = 5 }) {
  const a = rad(slope), n = V(0, Math.cos(a), Math.sin(a)), d = V(0, -Math.sin(a), Math.cos(a)), H = openHand(b.fig, { spread }, log), at0 = p.clone().addScaledVector(n, H.lift - 0.003), q = flipQ(H.turn(n, d.clone().add(V(into, 0, 0)).normalize()));
  dress(b, H, ['l']);
  b.aimAt('l', at0, pole, -80);
  const hold = (iters = 40) => planted(b, 'l', { p: at0, q, pole, wrist }, { iters });
  let r;
  for (let i = 0; i < 4; i++) r = hold(150);
  log(`опорная ладонь: ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, локоть ${b.joint('forearm_l').toArray().map(cm).join(' ')}, ${b.text('l')}`);
  return hold;
}
export { X, axisOf, deg };
