// Ползание и ходьба на четырёх опорах — лицом вниз («медведь», «леопард», «ящерица» …) и лицом вверх («краб»). Человек остаётся в кадре, под ним едет полоса с метками:
// опорные ладони, предплечья, колени и стопы стоят на ней и едут вместе с ней. Корпус задаётся плавными кривыми, а потом чуть подаётся так, чтобы стоящие опоры не сдвигались.
// Голова к +z — лицом вниз, к −z — лицом вверх (стопы к +z); правая сторона — x < 0. Углы — в градусах, длины — в метрах, f — доля цикла.
import { V, deg, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, Y, flip, flipQ, spin, xyz } from './body.mjs';
import { bones, footing, legBy } from './flow-limbs.mjs';
import { minimize, root } from './solve.mjs';
import { wayTrack } from './traps-walk.mjs';
import { MAT, SPINE, aloft, ease, elbow, film, mirrored, palm, placed } from './pushfloor.mjs';
import { Plank, both, onElbows } from './matplank.mjs';
import { footTurn } from './yoga-floor.mjs';

export const THIGH = 0.4223, UPPER = 0.2708;
export const mod1 = (x) => x - Math.floor(x);
/** Горка 0 → 1 → 0, у краёв скорости нет. */
export const hill = (k) => 16 * k * k * (1 - k) * (1 - k);
const TAU = Math.PI * 2, own = (s, v) => (s === 'r' ? v.clone() : flip(v)), ownQ = (s, q) => (s === 'r' ? q.clone() : flipQ(q));

/** Гладкая кривая по кругу через точки [доля цикла, значение]. */
export function ring(list) {
  const n = list.length, at = (i) => [list[((i % n) + n) % n][0] + Math.floor(i / n), list[((i % n) + n) % n][1]];
  const slope = (i) => { const [a, p] = at(i - 1), [b, q] = at(i), [c, r] = at(i + 1), h = b - a, k = c - b; return (((q - p) / h) * k + ((r - q) / k) * h) / (h + k); };
  return (f) => {
    let x = mod1(f), i = list.findLastIndex((p) => p[0] <= x);
    if (i < 0) { i = n - 1; x += 1; }
    const [a, p] = at(i), [b, q] = at(i + 1), h = b - a, u = (x - a) / h, u2 = u * u, u3 = u2 * u;
    return p * (2 * u3 - 3 * u2 + 1) + slope(i) * h * (u3 - 2 * u2 + u) + q * (3 * u2 - 2 * u3) + slope(i + 1) * h * (u3 - u2);
  };
}

/**
 * Ход одной опоры: duty — какую долю цикла она стоит, land — где встаёт (z), way — на сколько пол уходит назад за цикл, м (минус — вперёд).
 * at(f), где f = 0 — касание → { z, k — доля пути по воздуху (0 — стоит), u — доля стояния, hold — насколько тело обязано к ней приладиться: 1 на полу, в воздухе плавно до 0 и обратно }.
 */
export const tread = ({ duty, land, way }) => (f0) => {
  const f = mod1(f0), L = 1 - duty, v = -way * L, p0 = land - way * duty;
  if (f <= duty) return { f, z: land - way * f, k: 0, u: f / duty, hold: 1 };
  const x = (f - duty) / L, x3 = x ** 3, x4 = x3 * x, x5 = x4 * x;
  const z = p0 * (1 - 10 * x3 + 15 * x4 - 6 * x5) + v * (x - 6 * x3 + 8 * x4 - 3 * x5) + land * (10 * x3 - 15 * x4 + 6 * x5) + v * (-4 * x3 + 7 * x4 - 3 * x5);
  return { f, z, k: x, u: 1 - ease(x, 0, 1), hold: 1 - ease(x, 0, 0.45) + ease(x, 0.55, 1) };
};

export class Crawler extends Plank {
  /**
   * Поставить корпус: at — середина плечевого пояса, hip — высота тазобедренных суставов (наклон находится сам), yaw — голова влево, twist — правое плечо ниже,
   * side — изгиб вбок, turn — поворот груди относительно таза, look — поворот и наклон головы, blades — { r, l } лопатки вперёд, lift — вверх.
   */
  trunk({ at, hip, yaw = 0, twist = 0, spine = SPINE, neck = [-3, -3, -3], side = 0, turn = 0, look = {}, blades = 6, lift = -4 }) {
    Object.assign(this, { yaw, twist });
    this.spine = { flexion: spine, side_bend: side / 5, rotation: turn / 5 };
    this.neck = { flexion: neck, side_bend: (look.side ?? 0) / 3, rotation: (look.turn ?? 0) / 3 };
    this.blades(blades, lift);
    const put = (p) => { this.pitch = p; this.shift.add(at.clone().sub(this.chest())); return (this.hips().y - hip) * 100; };
    root(put, this.pitch, this.pitch + 0.4, 1e-5);
    this.info.legs ??= {};
    return this;
  }
}

const WEIGH = { x: [0.001, 0.05], y: [0.001, 0.05], hip: [0.001, 0.05], yaw: [1, 0.2], twist: [1, 0.15], turn: [1, 0.15], side: [1, 0.2], pr: [1, 0.13], pl: [1, 0.13] };
/**
 * Приладить корпус к опорам: base — как для Crawler.trunk; free — чем ему можно подаваться (ключи WEIGH); arms(s) — поставить руку этой стороны и вернуть [{ off — ошибка длины, мм, hold }];
 * legs(s) — то же для колена, стоящего на полу; soft < 1 — опоре разрешён зазор в доли миллиметра (для лежащих бёдер: иначе из-за одного миллиметра корпус уходит на сантиметры). Отклонения самые маленькие, при которых стоящие опоры не сдвигаются; пока опора в воздухе, они плавно пропадают.
 */
export function settle(b, base, { free = ['y', 'twist', 'pr', 'pl'], arms, legs, start }) {
  const errors = (x) => {
    adjust(b, base, free, x);
    const out = x.map((v, i) => v * WEIGH[free[i]][1]);
    for (const f of [arms, legs]) if (f) for (const s of SIDES) { const r = f(s); if (r) out.push(r.off * 0.1 * (r.soft ?? 1) * Math.sqrt(r.hold / (1.0004 - r.hold))); }
    return out;
  };
  const m = minimize(start ?? free.map(() => 0), errors, [], { iters: 25, h: 1e-2, tol: 1e-10 });
  errors(m.x);
  return m.x;
}
/** Корпус base с поправками x (ключи free). */
export function adjust(b, base, free, x) {
  const blades = typeof base.blades === 'object' ? base.blades : { r: base.blades ?? 6, l: base.blades ?? 6 }, d = Object.fromEntries(free.map((n, i) => [n, x[i] * WEIGH[n][0]]));
  return b.trunk({ ...base, at: base.at.clone().add(V(d.x ?? 0, d.y ?? 0, 0)), hip: base.hip + (d.hip ?? 0), yaw: (base.yaw ?? 0) + (d.yaw ?? 0), twist: (base.twist ?? 0) + (d.twist ?? 0), side: (base.side ?? 0) + (d.side ?? 0), turn: (base.turn ?? 0) + (d.turn ?? 0), blades: { r: blades.r + (d.pr ?? 0), l: blades.l + (d.pl ?? 0) } });
}

/**
 * Ладонь на полу: H — раскрытая ладонь, x — от середины, bend — сгиб локтя у стоящей руки (null — какой получится), tilt — на сколько ° пальцы опускаются в переносе.
 * Перенос: у прямой руки локоть плавно сгибается ещё на fold °, и кисть поднимается сама; у согнутой (bend = null) она поднимается на high. Возвращает (s, m) → { off, hold }.
 */
export function palms(b, H, { x, z = 0, how, bend = 8, fold = 34, high = 0.035, tilt = 12, floor = MAT, inward = 0 }) {
  const B = bones(b.fig, 'arm', 'r'), D = bend === null ? null : B.span(bend);
  return (s, m) => {
    const up = hill(m.k), base = placed(H, x + (m.x ?? 0) - inward * up, m.z ?? z, floor), at = (h) => (up > 0 ? aloft({ ...base, p: base.p.clone().add(V(0, h, 0)) }, { tilt: tilt * up }) : base);
    let r = b.prop(s, at(D === null ? high * up : 0), how);
    const off = D === null ? 0 : (r.S.distanceTo(own(s, base.p)) - D) * 1000;
    if (D !== null && m.k > 0) {
      const far = B.span(bend + fold * Math.sin(Math.PI * m.k) ** 1.5), sure = ease(m.k, 0, 0.2) * (1 - ease(m.k, 0.8, 1));
      let h = 0;
      for (let i = 0; i < 4; i++) { const S = own(s, r.S), q = at(h).p, d = Math.sqrt(Math.max(0, far * far - (S.x - q.x) ** 2 - (S.z - q.z) ** 2)); h += S.y - d - q.y; h = Math.max(0, h); r = b.prop(s, at(h * sure), how); }
    }
    return { off, hold: D === null ? 0 : m.hold };
  };
}

/**
 * Предплечье на полу: A — из onElbows, x — локоть от середины, turn — на сколько ° кисть ближе к середине, чем локоть; high — перенос. В переносе локоть уходит вбок настолько,
 * насколько не помещается под плечом, а кисть — на долю follow от этого.
 */
export function forearms(b, A, { x, turn = 0, high = 0.03, tilt = 0, follow = 0.35 }) {
  return (s, m) => {
    const up = hill(m.k), o = A.at(m.z, x), R = spin(Y, turn).multiply(spin(X, -tilt * up)), E = o.E.clone().add(V(0, high * up, 0)), d = o.p.clone().sub(o.E).applyQuaternion(R), q = R.clone().multiply(o.q);
    const free = m.k > 0 ? ease(m.k, 0, 0.35) * (1 - ease(m.k, 0.65, 1)) : 0;
    let r = b.prop(s, { E, p: E.clone().add(d), q });
    const off = (r.S.distanceTo(own(s, E)) - UPPER) * 1000;
    for (let i = 0; i < 3 && free > 0; i++) {
      const S = own(s, r.S), go = Math.min(0, S.x - Math.sqrt(Math.max(0, UPPER ** 2 - (S.y - E.y) ** 2 - (S.z - E.z) ** 2)) + x) * free;
      const T = spin(Y, deg(Math.asin(Math.min(0.9, (-go * (1 - follow)) / Math.hypot(d.x, d.z))))), at = E.clone().add(V(go, 0, 0));
      r = b.prop(s, { E: at, p: at.clone().add(d.clone().applyQuaternion(T)), q: T.clone().multiply(q) });
    }
    return { off, hold: m.hold };
  };
}

/**
 * Стопа на подушечке: x — от середины, yaw — носок наружу, sole(f) — наклон подошвы, high — перенос, out — на сколько стопа в переносе уходит наружу.
 * knee — [место колена, когда нога впереди, направление, когда позади]; near(m) — насколько нога впереди (1 … 0). Или low — высота колена(f): колено выходит наружу настолько, чтобы идти на этой высоте.
 */
export function toes(b, { x, z = 0, yaw = 6, sole, high = 0.035, out = 0, knee, low, near = (m) => m.u }) {
  return (s, m) => {
    const up = hill(m.k), o = b.sole(s, { x: x + (m.x ?? 0) + out * up, z: m.z ?? z, yaw, up: high * up, loose: Math.min(1, up * 1.2) * 0.8 }, sole(m.f)), hip = b.joint('thigh_' + s);
    const pole = low ? kneeAt(b, s, hip, o.p, low(m.f)) : own(s, knee[1]).normalize().lerp(own(s, knee[0]).sub(hip).normalize(), near(m));
    return (b.info.legs[s] = b.legTo(s, { ...o, pole }));
  };
}
/** Куда повернуть колено, чтобы оно было на высоте y: из двух таких мест берётся наружное. H — тазобедренный сустав, A — голеностоп. */
export function kneeAt(b, s, H, A, y) {
  const w = A.clone().sub(H), d = w.length(), n = w.divideScalar(d), B = bones(b.fig, 'leg', s), a = B.a.length(), c = B.c.length(), along = (a * a - c * c + d * d) / (2 * d), r = Math.sqrt(Math.max(1e-6, a * a - along * along)), C = H.clone().addScaledVector(n, along);
  const e1 = Y.clone().addScaledVector(n, -n.y).normalize(), out = V(s === 'r' ? -1 : 1, 0, 0), e2 = e1.clone().cross(n); if (e2.dot(out) < 0) e2.negate();
  const cos = Math.min(0.999, Math.max(-0.999, (y - C.y) / (r * e1.y))), sin = Math.sqrt(1 - cos * cos);
  return e1.multiplyScalar(cos).addScaledVector(e2, sin);
}
/** Стопа на всей подошве — как Body.step (у планок step своё, на подушечке). */
export const flat = (b, s, o) => Body.prototype.step.call(b, s, o);
/** Стопа стоит целиком (для «краба»): x — от середины, yaw — носок наружу, high — перенос, heel — на сколько ° пятка поднята в переносе; pole — куда смотрит колено. */
export function flats(b, { x, z = 0, yaw = 5, high = 0.045, heel = 8, pole = V(-0.08, 1, 0.3) }) {
  return (s, m) => { const up = hill(m.k); return (b.info.legs[s] = flat(b, s, { x: x + (m.x ?? 0), z: m.z ?? z, y: MAT + high * up, yaw, heel: heel * up, pole: own(s, pole) })); };
}

/**
 * Нога лежит на полу внутренней стороной: колено, голень и стопа носком наружу. x — колено от середины, out — на сколько голеностоп дальше от середины, чем колено, toe — носок вперёд.
 * Высоты суставов находятся по коже. Возвращает { put(s, m) — поставить ногу, need(s, m) → { off, hold } — насколько бедро не достаёт до колена }.
 */
export function shins(b, { x, out = 0.02, toe = 0.1, high = 0.02, sink = 0.005 }) {
  const L = b.joint('shin_r').distanceTo(b.joint('foot_r')), q = footTurn(b.fig, V(-1, 0, toe), V(0, 0, 1)), K = V(-x, MAT + 0.07, 0), A = V(-x - out, MAT + 0.045, 0);
  const lay = () => { A.z = -Math.sqrt(L * L - (A.y - K.y) ** 2 - out * out); };
  lay();
  const inner = b.patch('стопа внутри', /^(foot|toes)_r/), low = b.patch('колено внутри', /^(thigh|shin)(_ease\d)?_r/, (p) => p[1] > 0.12 && p[1] < 0.72);
  const put = (s, m) => {
    const up = hill(m.k), lift = V(0, high * up, 0), hip = b.joint('thigh_' + s), a = own(s, A.clone().add(V(0, 0, m.z)).add(lift));
    return (b.info.legs[s] = b.legTo(s, { p: a, q: ownQ(s, q), pole: kneeAt(b, s, hip, a, K.y + lift.y) }));
  };
  // корпус уже стоит: высота колена и голеностопа подбирается по коже ноги, колено — в z
  const fit = (z) => {
    for (let i = 0; i < 12; i++) { put('r', { z, k: 0 }); const w = b.world(); A.y -= (b.gap(inner, Y, MAT, w) + 0.003) * 0.8; K.y -= (b.gap(low, Y, MAT, w) + sink) * 0.7; lay(); }
    return { K: K.y, A: A.y };
  };
  const need = (s, m) => ({ off: (b.joint('thigh_' + s).distanceTo(own(s, K.clone().add(V(0, 0, m.z)))) - THIGH) * 1000, hold: m.hold, soft: 0.2 });
  return { put, need, fit, K, A };
}

/**
 * Стопа волочится на тыле пальцев, носок назад: phi — наклон подошвы (180 — стопа лежала бы плашмя), tau — наклон пальцев: они подвёрнуты и лежат на полу ногтями вниз.
 * x — голеностоп от середины. Возвращает { p, q, toes } правой стопы для Body.legTo.
 */
export const instep = (fig, { x, z = 0, yaw = 0, phi = 128, tau = 165, floor = MAT, sink = 0.003 }) => {
  const F = footing(fig), way = spin(Y, -yaw), foot = spin(X, phi), rest = F.place('r', { x: 0, z: 0 }).toes;
  const p = F.ankle.clone().applyQuaternion(foot).add(V(0, floor - sink - F.low(phi, tau)[0], 0)).applyQuaternion(way).add(V(-x, 0, z));
  return { p, q: way.clone().multiply(foot).multiply(rest), toes: way.clone().multiply(spin(X, tau)).multiply(rest) };
};

/**
 * Походка: way — на сколько тело проходит за цикл, м (минус — вперёд стопами или назад), period — цикл, с; hand и foot — { at — когда правая опора встаёт на пол, duty, land }, левая — на полцикла позже.
 * trunk(f) — корпус (как в Crawler.trunk), во второй половине цикла он должен быть отражением первой; arm(s, m) и leg(s, m) ставят конечности; phases(f) — id отрезка.
 * calm — на какую долю цикла в обе стороны сгладить поправки корпуса (если опоры сменяются быстро; стоящая опора при этом может сдвинуться на миллиметр).
 */
export function gait(b, log, { way, period, hand, foot, trunk, arm, leg, first = 0, mark, belt = {}, free = ['y', 'twist', 'pr', 'pl'], kneel, levels, phases, fps, extra, calm = 0 }) {
  const half = period / 2, H = tread({ ...hand, way }), F = tread({ ...foot, way }), FPS = fps ?? 15, seen = { off: 0 };
  let x;
  const state = (f) => ({ arm: { r: H(f - hand.at), l: H(f - hand.at + 0.5) }, leg: { r: F(f - foot.at), l: F(f - foot.at + 0.5) } });
  const solve = (f, m) => settle(b, trunk(f, m), { free, start: x, arms: (s) => arm(s, m.arm[s], f), legs: kneel && ((s) => kneel(s, m.leg[s], f)) });
  // поправки по всему циклу, сглаженные по кругу
  const N = 48, W = Math.round(calm * N), raw = W ? Array.from({ length: N }, (_, i) => (x = solve(i / N, state(i / N)))) : [], even = raw.map((_, i) => free.map((_, k) => { let sum = 0, all = 0; for (let j = -W; j <= W; j++) { const w = 1 + Math.cos((Math.PI * j) / (W + 1)); sum += w * raw[(i + j + N) % N][k]; all += w; } return sum / all; }));
  const pose = (t) => {
    const f = first + t / period, m = state(f);
    if (W) {
      const u = mod1(f) * N, i = Math.floor(u), a = even[i % N], c = even[(i + 1) % N];
      x = a.map((v, k) => lerp(v, c[k], u - i)); adjust(b, trunk(f, m), free, x);
      for (const s of SIDES) { const r = arm(s, m.arm[s], f), k = kneel?.(s, m.leg[s], f); if (!m.arm[s].k) seen.off = Math.max(seen.off, Math.abs(r.off)); if (k && !m.leg[s].k) seen.off = Math.max(seen.off, Math.abs(k.off)); }
    } else x = solve(f, m);
    return { f, m, legs: SIDES.map((s) => leg(s, m.leg[s], f)) };
  };
  pose(0);
  const cell = (v, n = 0) => v.toFixed(n);
  for (let i = 0; i < 8; i++) {
    const { f, legs } = pose((i / 8) * period), W = b.world();
    log(`${cell(f, 2)}: плечи ${xyz(b.chest(W))}, таз ${xyz(b.hips(W))}, наклон ${cell(b.pitch)}°, поворот ${cell(b.yaw, 1)}°, крен ${cell(b.twist, 1)}°, подача ${x.map((v) => cell(v, 1)).join(' ')}; локти ${SIDES.map((s) => cell(b.info[s].bend) + (b.info[s].miss > 0.5 ? ` НЕ ДОСТАЁТ ${cell(b.info[s].miss)}` : '')).join(' ')}, колени ${legs.map((l) => cell(l.knee) + (l.miss > 0.5 ? ` НЕ ДОСТАЁТ ${cell(l.miss)}` : '')).join(' ')}, колени над полом ${SIDES.map((s) => cell(b.under(s) * 100, 1)).join(' ')}, живот ${cell(b.gapOf() * 100, 1)}`);
  }
  x = undefined;
  const list = [];
  for (let i = 0; i < Math.round(period * FPS); i++) { const id = phases ? phases(mod1(first + i / FPS / period)) : 'up'; if (list.at(-1)?.id === id) list.at(-1).dur += 1 / FPS; else list.push({ id, dur: 1 / FPS }); }
  if (W) log(`поправки корпуса сглажены: стоящие опоры сдвигаются не больше чем на ${seen.off.toFixed(1)} мм`);
  return film(b, log, {
    dur: half, fps: FPS, levels, rest: both(b.fig), phases: list, extra,
    pose: (t) => { pose(t); }, tracks: (t) => ({ way: wayTrack((way * t) / period, mark) }),
    gear: () => [{ kind: 'walkway', length: belt.length ?? 2.15, width: belt.width ?? 0.94, step: mark, top: MAT, z: belt.z ?? -0.4 }],
  });
}

/**
 * Ходьба вбок по широкому коврику: сначала count шагов вправо, потом столько же влево (вторая половина — отражение первой). Повтор шагов order — [[опора, начало, конец], …] в долях шага:
 * 'arm r', 'leg l' …; step — длина шага, one — его время, rest — пауза перед поворотом. trunk(m) — корпус, если он стоит над серединой опор; lean — на сколько он заранее уходит к стоящим опорам, м;
 * calm — на сколько секунд в обе стороны сгладить поправки корпуса.
 */
export function sideways(b, log, { step, one, count = 2, rest = 0.4, order, lean = 0.02, trunk, arm, leg, free = ['y', 'twist', 'pr', 'pl'], levels, mat, start = 0, calm = 0, id = 'up' }) {
  const T = one * count + rest, far = (step * count) / 2, seen = {};
  const list = order.flatMap(([limb, a, c]) => Array.from({ length: count }, (_, n) => ({ limb, a: rest / 2 + (n + a) * one, c: rest / 2 + (n + c) * one })));
  /** Опора: сколько шагов сделала, доля пути по воздуху, насколько к ней прилажено тело. */
  const at = (limb, t) => { let sum = 0, k = 0; for (const w of list) if (w.limb === limb) { const v = Math.min(1, Math.max(0, (t - w.a) / (w.c - w.a))); sum += ease(v, 0.08, 0.92); if (v > 0 && v < 1) k = v; } return { sum, k, hold: k ? 1 - ease(k, 0, 0.45) + ease(k, 0.55, 1) : 1 }; };
  const LIMBS = ['arm r', 'arm l', 'leg r', 'leg l'], all = (t) => { const c = Math.min(T, Math.max(0, t)); return LIMBS.reduce((v, l) => v + at(l, c).sum, 0) / 4; };
  // тело идёт ровно: среднее по опорам, сглаженное по времени, и чуть в сторону тех, что стоят
  const smooth = (f, t, w = 0.22) => { let sum = 0; for (let i = -4; i <= 4; i++) sum += f(t + (w * i) / 4); return sum / 9; };
  const away = (t) => LIMBS.reduce((v, l) => { const c = Math.min(T, Math.max(0, t)); return v + (l.endsWith('r') ? 1 : -1) * hill(at(l, c).k); }, 0) / 2;
  let x;
  const state = (t) => { const go = smooth(all, t), side = lean * smooth(away, t, 0.12), m = (limb) => { const o = at(limb, t), d = step * (o.sum - go); return { ...o, x: limb.endsWith('r') ? d + side : -d - side }; }, M = Object.fromEntries(LIMBS.map((l) => [l, m(l)])); return { go, side, M, base: trunk({ t, away: smooth(away, t, 0.12), m: M }) }; };
  const solve = ({ base, M }) => settle(b, base, { free, start: x, arms: (s) => arm(s, M['arm ' + s]) });
  const RATE = 30, W = Math.round(calm * RATE), N = Math.round(T * RATE), raw = W ? Array.from({ length: N + 1 }, (_, i) => (x = solve(state(i / RATE)))) : [], even = raw.map((_, i) => free.map((_, k) => { let sum = 0, all = 0; for (let j = -W; j <= W; j++) { const w = 1 + Math.cos((Math.PI * j) / (W + 1)); sum += w * raw[Math.min(N, Math.max(0, i + j))][k]; all += w; } return sum / all; }));
  const pose = (t) => {
    const o = state(t), { go, side, M, base } = o;
    if (W) {
      const u = Math.min(N, Math.max(0, t * RATE)), i = Math.min(N - 1, Math.floor(u)); x = even[i].map((v, k) => lerp(v, even[i + 1][k], u - i)); adjust(b, base, free, x);
      for (const s of SIDES) { const r = arm(s, M['arm ' + s]); if (!M['arm ' + s].k) seen.off = Math.max(seen.off ?? 0, Math.abs(r.off)); }
    } else x = solve(o);
    const legs = SIDES.map((s) => leg(s, M['leg ' + s]));
    b.shift.x += far - step * go + side;
    seen.legs = legs;
    return M;
  };
  pose(0);
  for (let i = 0; i <= 8; i++) { const t = (i / 8) * T; pose(t); const W = b.world(); log(`${t.toFixed(2)}: плечи ${xyz(b.chest(W))}, таз ${xyz(b.hips(W))}, крен ${b.twist.toFixed(1)}°; кисти ${SIDES.map((s) => b.joint('hand_' + s, W).x.toFixed(2))}, стопы ${SIDES.map((s) => b.joint('foot_' + s, W).x.toFixed(2))}, локти ${SIDES.map((s) => b.info[s].bend.toFixed(0) + (b.info[s].miss > 0.5 ? ` НЕ ДОСТАЁТ ${b.info[s].miss.toFixed(0)}` : ''))}, колени ${seen.legs.map((l) => l.knee.toFixed(0) + (l.miss > 0.5 ? ` НЕ ДОСТАЁТ ${l.miss.toFixed(0)}` : ''))}`); }
  if (W) log(`поправки корпуса сглажены: длина стоящей руки меняется не больше чем на ${seen.off.toFixed(1)} мм`);
  x = undefined;
  // показ начинается посреди пути: сначала хвост дороги, потом она же в другую сторону
  const n0 = Math.round(start * 15), count15 = Math.round(T * 15), first = n0 / 15;
  return film(b, log, {
    dur: count15 / 15, levels, phases: [{ id, dur: (2 * count15) / 15 }], pose: (t) => { const u = t + first; pose(u < T ? u : u - T); },
    rest: (l) => { const a = l.slice(0, count15 - n0), z = l.slice(count15 - n0), turn = (m) => m.map((f) => mirrored(b.fig, f)); return [...a, ...turn(z), ...turn(a), ...z]; },
    gear: () => [{ kind: 'mat', width: mat.width, length: mat.length, thick: MAT, z: mat.z }],
  });
}

/**
 * Перемещение прыжком, одинаково для обеих сторон: опоры — { hand, foot } как у gait, но обе руки и обе ноги идут вместе. trunk(f), arm(s, m, f) и leg(s, m, f) — для правой стороны, левая отражается.
 */
export function bound(b, log, { way, period, hand, foot, trunk, arm, leg, first = 0, mark, belt, free, levels, phases, fps = 15, count = 1 }) {
  const H = tread({ ...hand, way }), F = tread({ ...foot, way });
  let x;
  const pose = (t) => {
    const f = first + t / period, h = H(f - hand.at), g = F(f - foot.at);
    x = settle(b, trunk(f), { free, start: x, arms: (s) => arm(s, h, f) });
    const l = SIDES.map((s) => leg(s, g, f));
    return { f, h, g, l };
  };
  pose(0);
  for (let i = 0; i < 12; i++) { const { f, h, g, l } = pose((i / 12) * period), W = b.world(); log(`${mod1(f).toFixed(2)}: плечи ${xyz(b.chest(W))}, таз ${xyz(b.hips(W))}, наклон ${b.pitch.toFixed(0)}°; кисти z ${h.z.toFixed(2)}${h.k ? ' (в воздухе)' : ''}, стопы z ${g.z.toFixed(2)}${g.k ? ' (в воздухе)' : ''}, локоть ${b.info.r.bend.toFixed(0)}${b.info.r.miss > 0.5 ? ` НЕ ДОСТАЁТ ${b.info.r.miss.toFixed(0)}` : ''}, колено ${l[0].knee.toFixed(0)}${l[0].miss > 0.5 ? ` НЕ ДОСТАЁТ ${l[0].miss.toFixed(0)}` : ''}, центр тяжести z ${b.com().z.toFixed(2)}`); }
  x = undefined;
  const list = [];
  for (let i = 0; i < Math.round(period * count * fps); i++) { const id = phases(mod1(first + i / fps / period)); if (list.at(-1)?.id === id) list.at(-1).dur += 1 / fps; else list.push({ id, dur: 1 / fps }); }
  return film(b, log, { dur: period * count, fps, levels, phases: list, pose: (t) => { pose(t); }, tracks: (t) => ({ way: wayTrack((way * t) / period, mark) }), gear: () => [{ kind: 'walkway', step: mark, top: MAT, ...belt }] });
}

export { MAT, SPINE, V, X, Y, SIDES, TAU, aloft, bones, deg, ease, elbow, film, flip, flipQ, footing, legBy, lerp, onElbows, own, ownQ, palm, placed, rad, root, spin, xyz };
