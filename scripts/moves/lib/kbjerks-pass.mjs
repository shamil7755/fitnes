// Одна гиря ходит из руки в руку вокруг ног: восьмёрка, передача буквой W, передача под бедром в выпаде.
// Путь гири, корпуса и рук задан узлами половины повтора, вторая половина — её отражение. Потом путь правится сам: руки не проходят сквозь ноги, шар их не задевает,
// обе руки дотягиваются до рукояти, тяжесть остаётся над стопами — и при этом каждая точка пути держится рядом с соседними, поэтому рывков нет.
import * as THREE from 'three';
import { gripFor } from './grip.mjs';
import { openHand } from './hands.mjs';
import { minimize } from './solve.mjs';
import { fast, shifted, toBall } from './swings.mjs';
import { Doll, V, Y, along, at, cm, deg, elbowTo, flip, lerp, rad, ride, round, s5 } from './dbpress-rig.mjs';

/** Гиря с широкой дужкой: радиус шара, его середина и дно под рукоятью — как SWINGBELLS в src/body/gear/swings.ts. */
export const BELL = { 12: { ball: 0.09, drop: 0.162, low: 0.243 }, 16: { ball: 0.099, drop: 0.172, low: 0.261 } };
const UPPER = 0.2708, FORE = 0.327; // плечо и предплечье до рукояти, м
const p3 = (v) => v.toArray().map(cm).join(' '), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/**
 * Числа одного момента. Корпус: hx, hy, hz — середина между тазобедренными суставами, yaw — таз повёрнут влево, lean, side, turn, flex — наклон и изгибы спины, nod, tilt, face — шея.
 * over — насколько тяжесть впереди середины опоры, м. Гиря: px, py, pz — середина рукояти, ux, uz — куда рукоять смотрит. Рука (r, l): x, y, z — где ладонь, пока рукояти в ней нет,
 * e — куда смотрит локоть: 0 — в сторону от тела, −90 — назад (рука висит) или вниз (рука протянута вперёд), 90 — вперёд или вверх, °. Стопа (R, L): x, y, z — насколько ушла со своего места наружу, вверх и вперёд, h — пятка поднята, w — носок наружу, °.
 */
const TRUNK = ['hx', 'hy', 'hz', 'yaw', 'lean', 'side', 'turn', 'flex', 'nod', 'tilt', 'face', 'over', 'px', 'py', 'pz', 'ux', 'uz'], ARM = ['x', 'y', 'z', 'e'], FOOT = ['x', 'y', 'z', 'h', 'w'];
export const NAMES = [...TRUNK, ...['r', 'l'].flatMap((s) => ARM.map((n) => s + n)), ...['R', 'L'].flatMap((s) => FOOT.map((n) => s + n))], ID = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const ODD = ['hx', 'yaw', 'side', 'turn', 'tilt', 'face', 'px', 'ux'];
/** То же другой стороной; back — рукоять при этом смотрит другим концом (гиря за половину повтора повернулась на пол-оборота). */
export const mirrored = (v, back = false) => {
  const o = [...v];
  for (const n of ODD) o[ID[n]] = -v[ID[n]];
  for (const n of ARM) { const m = n === 'x' ? -1 : 1; o[ID['r' + n]] = m * v[ID['l' + n]]; o[ID['l' + n]] = m * v[ID['r' + n]]; }
  for (const n of FOOT) { o[ID['R' + n]] = v[ID['L' + n]]; o[ID['L' + n]] = v[ID['R' + n]]; }
  if (back) { o[ID.ux] *= -1; o[ID.uz] *= -1; }
  return o;
};
/** Кратчайшее расстояние между отрезками ab и cd и доли на них. */
function apart(a, b, c, d) {
  const u = b.clone().sub(a), v = d.clone().sub(c), w = a.clone().sub(c), A = u.dot(u), B = u.dot(v), C = v.dot(v), D = u.dot(w), E = v.dot(w), den = A * C - B * B;
  let s = den > 1e-9 ? clamp((B * E - C * D) / den) : 0, t = (B * s + E) / C;
  if (t < 0) { t = 0; s = clamp(-D / A); } else if (t > 1) { t = 1; s = clamp((B - D) / A); }
  return [w.addScaledVector(u, s).addScaledVector(v, -t).length(), s, t];
}

/**
 * feet — стойка (stance), T — длина половины повтора, keys — узлы половины: { t, …числа из NAMES }; чего нет, остаётся из прошлого узла, а в первом узле всё, чего нет, — 0.
 * holds — когда ладони на рукояти: [{ s: 'r' | 'l', from, to, way: 1 | −1 — как рукоять лежит в ладони, side: [в начале, в конце] — на какой половине рукояти ладонь, пока гирю держат обе }], в пределах половины (может начинаться раньше 0 и кончаться позже T).
 * free — какие числа путь может поменять сам, и насколько охотно: { имя: шаг }. turned — за половину повтора гиря поворачивается другим концом рукояти.
 * soft — колени не прямее этого, °; both — сколько секунд гирю держат обе руки; ease — за сколько секунд ладонь подходит к рукояти и уходит от неё, early — во сколько раз раньше начинает поворачиваться предплечье; girdle — лопатки вперёд и вверх, °; skew — насколько рукоять может лежать в ладони наискось (синус угла).
 * around — когда рука обходит свою ногу снаружи и сзади: [{ s, from, to, thigh, shin }], thigh и shin — с какой стороны от бедра и от голени она в это время должна быть (для правой руки зеркально).
 * Возвращает путь по узлам, позу, просветы и цену каждого положения — всё, что нужно правке пути в passes.
 */
export function model(fig, log, { kg = 12, feet, T, keys, holds, free, slant = 6, step = 0.1, turned = false, soft = 14, both = 0.24, ease = 0.34, early: ahead = 1.7, gap = 0.018, thick = [0.09, 0.064, 0.048], girdle = [8, -4], mass = 72, around = [], skew = 0.3 }) {
  const K = BELL[kg], G = gripFor(fig, 0.0165, slant, log), b = new Doll(fig, { ...G, slant }), J = (n, w) => b.joint(n, w), total = 2 * T, share = kg / mass;
  const legsOf = ['r', 'l'];

  // ---------- путь по узлам ----------
  let was = Object.fromEntries(NAMES.map((n) => [n, 0]));
  const half = keys.map((k) => { was = { ...was, ...k }; return [k.t, NAMES.map((n) => was[n]), ...(k.stop ? [NAMES.map(() => 0)] : [])]; });
  const cycleOf = (rows) => { // узлы целого повтора с запасом по краям
    const own = rows.filter(([t]) => t < T - 1e-6), all = [...own, ...own.map(([t, v, z]) => [t + T, mirrored(v, turned), ...(z ? [z] : [])])];
    return ride([...all.map(([t, ...r]) => [t - total, ...r]), ...all, ...all.map(([t, ...r]) => [t + total, ...r])]);
  };
  const nominal = cycleOf(half), wrap = (t) => ((t % total) + total) % total;

  // ---------- кто держит гирю ----------
  const grips = { r: [], l: [] };
  for (const h of holds) { const o = h.s === 'r' ? 'l' : 'r'; for (const k of [-1, 0, 1]) { grips[h.s].push({ ...h, from: h.from + k * total, to: h.to + k * total }); grips[o].push({ ...h, s: o, way: turned ? -h.way : h.way, from: h.from + T + k * total, to: h.to + T + k * total }); } }
  for (const l of Object.values(grips)) { // сколько ладонь идёт к рукояти и от неё: между двумя хватами успевает и то и другое
    l.sort((p, q) => p.from - q.from);
    l.forEach((h, i) => { h.before = Math.min(ease, i ? (h.from - l[i - 1].to) / (2 * ahead) : ease); h.after = Math.min(ease, i < l.length - 1 ? (l[i + 1].from - h.to) / (2 * ahead) : ease); });
  }
  const SLIDE = 0.28, SPREAD = 0.045;
  /** Рука a в это время обходит свою ногу снаружи и сзади: куда от ноги она должна быть. */
  const passing = (a, leg, t) => {
    if (a !== leg) return null;
    for (const h of around) for (const k of [-1, 0, 1]) { const from = h.from + k * total + (a === h.s ? 0 : T), to = h.to + k * total + (a === h.s ? 0 : T); if (t >= from && t <= to) return [h.thigh ?? [0.8, 0, -0.6], h.shin ?? [0.8, 0, -0.6]].map(([x, y, z]) => V(a === 'l' ? x : -x, y, z)); }
    return null;
  };
  /** Рука s в момент t: on — ладонь на рукояти (0…1, между — подходит к ней), face — кисть повёрнута под рукоять (начинает раньше), shut — пальцы сжаты, off — где ладонь на рукояти от середины, м, way — как лежит рукоять. */
  const state = (s, t) => {
    for (const h of grips[s]) {
      const early = t < h.from ? h.from - t : t > h.to ? t - h.to : 0, IN = t < h.from ? h.before : h.after; // сколько до хвата или после него
      if (early > ahead * IN) continue;
      const on = s5(clamp(1 - early / IN)), face = s5(clamp((ahead - early / IN) / (ahead - 0.7))), stay = h.to - h.from < 1.6 && h.side[0] === h.side[1]; // за короткое время ладонь по рукояти не съезжает
      const a = stay ? 1 : 1 - s5(clamp((t - h.from - both) / SLIDE)), z = stay ? 0 : s5(clamp((t - (h.to - both - SLIDE)) / SLIDE));
      return { on, face, shut: s5(clamp(t < h.from + 0.1 ? (t - h.from + 0.28) / 0.38 : t > h.to - 0.1 ? (h.to + 0.28 - t) / 0.38 : 1)), near: (t - h.from < h.to - t ? h.start : h.end) ?? -80, off: SPREAD * (h.side[0] * a + h.side[1] * z), way: h.way, held: t >= h.from && t <= h.to };
    }
    return { on: 0, face: 0, shut: 0, off: 0, way: 1, held: false, near: -80 };
  };

  // ---------- поза корпуса и ног ----------
  let legs = null;
  const foot = (s, v) => { const g = feet[s], S = s === 'r' ? 'R' : 'L', w = v[ID[S + 'w']], sign = s === 'r' ? -1 : 1; return { ...g, x: g.x + v[ID[S + 'x']], z: g.z + v[ID[S + 'z']], y: v[ID[S + 'y']], heel: v[ID[S + 'h']], yaw: g.yaw + w, pole: w ? g.pole.clone().applyAxisAngle(Y, rad(sign * w)) : g.pole }; };
  const body = (v) => {
    const g = (n) => v[ID[n]];
    b.q = null; b.pitch = g('lean'); b.yaw = g('yaw'); b.shift.set(0, 0, 0);
    for (const s of legsOf) Object.assign(b.arm[s], { protraction: girdle[0], elevation: girdle[1] });
    b.trunk({ spine: [g('flex'), g('side'), g('turn')], neck: [g('nod'), g('tilt'), g('face')], hips: V(g('hx'), g('hy'), g('hz')) });
    const f = { r: foot('r', v), l: foot('l', v) };
    legs = b.steps({ ...feet, ...f });
    return f;
  };
  /** Рукоять: середина, направление; ладонь руки s: место и направление от большого пальца к мизинцу. */
  const bar = (v) => ({ P: V(v[ID.px], v[ID.py], v[ID.pz]), u: V(v[ID.ux], 0, v[ID.uz]).normalize() });
  const spot = (s, v, t) => {
    const { P, u } = bar(v), h = state(s, t), away = V(v[ID[s + 'x']], v[ID[s + 'y']], v[ID[s + 'z']]);
    const d = u.clone().multiplyScalar(h.way);
    if (!h.on) return { ...h, p: away, d };
    const n = s === 'r' ? V(-d.z, 0, d.x) : V(d.z, 0, -d.x), near = 1 - (1 - clamp((1 - h.on) * 1.2)) ** 2; // к рукояти ладонь подходит со стороны тыла кисти
    const p = P.clone().addScaledVector(d, h.off).addScaledVector(n, -0.07 * near).add(V(0, 0.035 * near, 0));
    return { ...h, p: away.lerp(p, h.on), d };
  };
  /** Рука как две палки: локоть и сколько не хватает длины, м. e — куда смотрит локоть. */
  const sticks = (s, S, p, e) => {
    const m = s === 'r' ? -1 : 1, w = p.clone().sub(S), D = w.length(), d = w.clone().divideScalar(D), l = Math.min(D, UPPER + FORE - 1e-4), a = (UPPER ** 2 - FORE ** 2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, UPPER ** 2 - a * a));
    const out = V(m, 0, 0).addScaledVector(d, -m * d.x).normalize(), up = d.clone().cross(out).multiplyScalar(m), n = out.multiplyScalar(Math.cos(rad(e))).addScaledVector(up, Math.sin(rad(e)));
    const E = S.clone().addScaledVector(d, a).addScaledVector(n, h), F = S.clone().addScaledVector(d, l).sub(E).normalize();
    return { E, n, F, far: D };
  };
  /** Рука целиком: где ладонь, где локоть, куда смотрит линия от большого пальца к мизинцу (свободная кисть висит свободно, большим пальцем вперёд) и насколько предплечье повёрнуто: 0 — ладонь вперёд, −90 — к телу, −180 — назад, °. */
  const limb = (s, S, v, t) => {
    const g = spot(s, v, t), a = sticks(s, S, g.p, v[ID[s + 'e']]), flat = (x) => x.clone().addScaledVector(a.F, -x.dot(a.F)).normalize(), back = flat(a.n), out = a.F.clone().cross(back).multiplyScalar(s === 'r' ? -1 : 1);
    const thumb = flat(g.d).negate(), full = deg(Math.atan2(thumb.dot(back), thumb.dot(out))), need = g.near + ((full - g.near + 540) % 360) - 180; // столько предплечье повёрнуто под рукоятью
    const turn = rad(lerp(-90, clamp(need, -172, 9), g.face)), c = g.d.dot(a.F) * g.face, dir = back.multiplyScalar(-Math.sin(turn)).addScaledVector(out, -Math.cos(turn)).multiplyScalar(Math.sqrt(1 - c * c)).addScaledVector(a.F, c);
    return { ...g, ...a, dir, sup: need, W: a.E.clone().addScaledVector(a.F, FORE - 0.08) };
  };
  const reachMax = UPPER + FORE - 0.026; // чуть согнутый локоть: у вытянутой до упора руки он прыгает из стороны в сторону

  /** Всё, что мешает в этом положении: список [что, просвет, м]. */
  const hits = (v, t, w = b.world()) => {
    const out = [], { P } = bar(v), C = P.clone().add(V(0, -K.drop, 0)), arms = {};
    for (const s of legsOf) { const S = J('upper_arm_' + s, w); arms[s] = { ...limb(s, S, v, t), S }; }
    for (const s of legsOf) {
      const H = J('thigh_' + s, w), N = J('shin_' + s, w), A = J('foot_' + s, w), Z = J('toes_' + s, w);
      for (const q of legsOf) {
        const a = arms[q];
        for (const [name, p1, p2, r1, r2] of [['плечо', a.S, a.E, 0.05, 0.043], ['предплечье', a.E, a.W, 0.045, 0.03], ['кисть', a.W, a.p, 0.04, 0.045]]) {
          const side = passing(q, s, t), signed = (k, g, x, y, a, b2) => (side && p1.clone().lerp(p2, x).sub(a.clone().lerp(b2, y)).dot(side[k]) < 0 ? -g : g);
          const [g, x, y] = apart(p1, p2, H, N); if (name !== 'плечо' || y > 0.25) out.push([`${name} ${q} — бедро ${s}`, signed(0, g, x, y, H, N) - lerp(r1, r2, x) - lerp(thick[0], thick[1], y)]);
          const [g2, x2, y2] = apart(p1, p2, N, A); out.push([`${name} ${q} — голень ${s}`, signed(1, g2, x2, y2, N, A) - lerp(r1, r2, x2) - lerp(thick[1], thick[2], y2)]);
        }
      }
      for (const [name, p1, p2, r1, r2] of [['бедро', H, N, thick[0], thick[1]], ['голень', N, A, thick[1], thick[2]], ['стопа', A, Z, 0.05, 0.04]]) { const [g, , y] = apart(C, C.clone().add(V(0, 1e-4, 0)), p1, p2); out.push([`шар — ${name} ${s}`, g - K.ball - lerp(r1, r2, y)]); }
    }
    return { out, arms, C };
  };

  // ---------- правка пути ----------
  const opened = Object.keys(free).map((n) => ID[n]), scale = Object.values(free), N = Math.round(T / step), h = T / N, X = Array.from({ length: N }, (_, i) => nominal(i * h));
  const get = (i) => { let k = i % (2 * N); if (k < 0) k += 2 * N; return k < N ? X[k] : mirrored(X[k - N], turned); };
  const mids = (v) => [(-(feet.r.x + v[ID.Rx]) + feet.l.x + v[ID.Lx]) / 2, (b.arch(foot('r', v)) + b.arch(foot('l', v))) / 2];
  const costs = (v, t) => {
    body(v);
    const w = b.world(), { out, arms } = hits(v, t, w), c = b.com([[share, V(v[ID.px], v[ID.py] - 0.8 * K.drop, v[ID.pz])]], w), [mx, mz] = mids(v), e = [(c.z - mz - v[ID.over]) * 120, Math.max(0, Math.abs(c.x - mx) - 0.09) * 100];
    for (const [, g] of out) e.push(Math.max(0, gap - g) * 260);
    for (const s of legsOf) { e.push(Math.max(0, arms[s].far - reachMax) * 900, Math.max(0, Math.abs(arms[s].F.dot(arms[s].dir)) - skew) * 14 * arms[s].on, Math.max(0, arms[s].sup - 4, -164 - arms[s].sup) * 0.12 * arms[s].on); }
    for (const l of legs) e.push(l.miss * 0.5, Math.max(0, soft - l.knee) * 0.3);
    return e;
  };
  return { K, b, J, grips, total, share, legsOf, nominal, cycleOf, wrap, state, body, bar, limb, reachMax, hits, opened, scale, N, h, X, get, mids, costs, legs: () => legs };
}
/**
 * Правка пути и кадры. Кроме чисел из model: phases, first, levels — как у bells; sweeps — сколько раз пройти путь, smooth — насколько сильно держать его ровным,
 * swing — насколько шар отстаёт от руки, как маятник (0…1), low — ближе к полу шар не опускать, м;
 * still — насколько сильно рука держится прошлого кадра (0.03–0.05; у прямой руки локоть тогда не перескакивает из стороны в сторону). Возвращает то же, что cycle.
 */
export function passes(fig, log, o) {
  const { T, phases, first = 0, levels, sweeps = 6, smooth = 3, gap = 0.018, fit = null, note = 4, wrist = 0, swing = 0.6, low = 0.03, turned = false, still = 0 } = o, M = model(fig, log, o);
  const { K, b, J, total, share, legsOf, nominal, cycleOf, wrap, body, bar, limb, reachMax, hits, opened, scale, N, h, X, get, mids, costs } = M, kg = o.kg ?? 12, closed = b.fingers.r, loose = openHand(fig, { spread: 2, curl: [30, 34, 20] }).fingers;
  for (let k = 0; k < sweeps; k++) {
    const order = Array.from({ length: N }, (_, i) => (k % 2 ? N - 1 - i : i)); let worst = 0;
    for (const i of order) {
      const t = i * h, n0 = nominal(t), p = get(i - 1), q = get(i + 1), start = [...X[i]];
      const set = (x) => { const v = [...start]; opened.forEach((id, j) => { v[id] = x[j]; }); return v; };
      const r = minimize(opened.map((id) => start[id]), (x) => {
        const v = set(x), e = costs(v, t);
        opened.forEach((id, j) => { e.push((v[id] - n0[id]) / scale[j], (smooth * (v[id] - (p[id] + q[id]) / 2)) / scale[j]); });
        return e;
      }, [], { iters: k ? 5 : 9, h: 1e-3 });
      X[i] = set(r.x); worst = Math.max(worst, r.cost);
    }
    log(`правка пути ${k + 1}: наибольшая невязка ${worst.toFixed(1)}`);
  }
  const path = cycleOf(X.map((v, i) => [i * h, v]));
  for (const s of legsOf) for (const h of M.grips[s]) for (const [k, t] of [['start', h.from], ['end', h.to]]) { // как повёрнуто предплечье, когда ладонь берётся за рукоять и отпускает её: туда же оно поворачивается заранее
    const v = path(wrap(t)); body(v);
    h[k] = clamp(limb(s, J('upper_arm_' + s), v, wrap(t)).sup, -172, 9);
  }
  { // что получилось: по всей половине, раз в 1/30 с
    const bad = {}; let line = [];
    for (let t = 0; t < T; t += 1 / 30) {
      const v = path(t); body(v);
      const { out, arms, C } = hits(v, t);
      for (const [k, g] of out) if (g < gap - 0.006 && (!bad[k] || g < bad[k][0])) bad[k] = [g, t];
      for (const s of legsOf) if (arms[s].far > reachMax + 0.004) { const k = `рука ${s} не достаёт`; if (!bad[k] || reachMax - arms[s].far < bad[k][0]) bad[k] = [reachMax - arms[s].far, t]; }
      if (C.y - K.ball < low) bad.пол ??= [C.y - K.ball, t];
      if (Math.round(t * 30) % 6 === 0) { const g = (n) => v[ID[n]], c = b.com([[share, C]]), [mx, mz] = mids(v); line.push(`${t.toFixed(2)} таз ${cm(g('hx'))} ${cm(g('hy'))} ${cm(g('hz'))} разв ${g('yaw').toFixed(0)} накл ${g('lean').toFixed(0)} бок ${g('side').toFixed(0)} пов ${g('turn').toFixed(0)} к ${M.legs().map((l) => l.knee.toFixed(0)).join('/')} тяжесть ${cm(c.x - mx)} ${cm(c.z - mz)} | рукоять ${cm(g('px'))} ${cm(g('py'))} ${cm(g('pz'))} | п ${arms.r.on.toFixed(1)} ${p3(arms.r.p)} до ${cm(arms.r.far)} лок ${g('re').toFixed(0)} пр ${arms.r.sup.toFixed(0)} | л ${arms.l.on.toFixed(1)} ${p3(arms.l.p)} до ${cm(arms.l.far)} лок ${g('le').toFixed(0)} пр ${arms.l.sup.toFixed(0)}`); }
    }
    log('путь: ' + line.join('\n      '));
    log('мешает: ' + (Object.entries(bad).sort((p, q) => p[1][0] - q[1][0]).map(([k, [g, t]]) => `${k} ${(g * 1000).toFixed(0)} мм (${t.toFixed(2)} с)`).join(', ') || 'ничего'));
  }

  // ---------- кадры ----------
  const blend = (o) => Object.fromEntries(Object.keys(closed).map((n) => [n, Object.fromEntries([...new Set([...Object.keys(closed[n]), ...Object.keys(loose[n] ?? {})])].map((k) => [k, lerp(loose[n]?.[k] ?? 0, closed[n][k] ?? 0, o)]))]));
  let now = null;
  const settle = (t, iters = 40) => {
    const v = path(t); let err = {};
    for (let k = 0; k < 2; k++) {
      body(v);
      const w = b.world();
      for (const s of legsOf) {
        const S = J('upper_arm_' + s, w), g = limb(s, S, v, t), to = g.p.clone().sub(S), D = to.length(), p = S.clone().addScaledVector(to, (D < reachMax - 0.03 ? D : reachMax + 0.003 - 0.002 * Math.log(1 + Math.exp((reachMax + 0.003 - D) / 0.002))) / D); // свободная рука не вытягивается до упора
        b.fingers[s] = blend(g.shut);
        const r = b.reach(s, (q) => [at(q.hold, g.held ? g.p : p, 2500), along(q.dir, g.dir, lerp(12, 57, g.on)), elbowTo(q, g.n, still ? 40 * clamp(q.a.elbow / 30, 0.1) : 40)], { iters, wrist, ...(still ? { calm: still } : {}), lim: { hand: [-48, 40], elbow: [6, 150] } });
        err[s] = { p: g.p, on: g.held, e: r.error };
      }
    }
    now = t;
    return { v, err };
  };
  const hang = (t) => { // гиря чуть отстаёт от руки, как маятник: на сколько ° шар откинут вокруг рукояти
    const d = 0.08, P = (x) => bar(path(wrap(x))).P, a = P(t + d).add(P(t - d)).addScaledVector(P(t), -2).divideScalar(d * d), { u } = bar(path(t)), side = V(-u.z, 0, u.x);
    return Math.atan2(-swing * a.dot(side), 9.81 + a.y);
  };
  body(path(0));
  { // начало: руки ставятся к рукояти с разными разворотами предплечья, остаётся лучший
    const v = path(wrap(first)); body(v);
    for (const s of legsOf) {
      const g = limb(s, J('upper_arm_' + s), v, wrap(first)); let best = null;
      for (const twist of [-100, -60, -20, 20, 60, 100]) {
        b.aimAt(s, g.p.clone().add(V(0, 0.075, 0)), g.n, twist);
        const r = b.reach(s, (q) => [at(q.hold, g.p, 2500), along(q.dir, g.dir, 57), elbowTo(q, g.n, 40)], { iters: 200, wrist, lim: { hand: [-48, 40], elbow: [6, 150] } });
        if (!best || r.error < best.e) best = { e: r.error, a: { ...b.arm[s], quat: b.arm[s].quat.clone() } };
      }
      b.arm[s] = best.a; log(`рука ${s} в начале: ошибка ${best.e.toFixed(1)}, ${b.text(s)}`);
    }
  }
  const to = (t) => { if (now !== null) { let way = wrap(t - now); if (way < total - 0.1) while (way > 0.05) { way -= 1 / 30; settle(wrap(t - way), 25); } } return settle(t); };
  now = wrap(first);
  const rows = [], seen = [], track = []; let far = [0, 0];
  const legPart = b.patch('ноги', /^(pelvis|thigh|shin|foot|toes)/);
  const res = fast(b, log, {
    rhythm: shifted({ total, phases, u: () => 0 }, first), levels, gear: () => [{ kind: 'swingbell', kg }],
    pose: (_, t0) => {
      const t = wrap(t0 + first), { v, err } = to(t), { P, u } = bar(v), psi = hang(t), side = V(-u.z, 0, u.x), y = Y.clone().multiplyScalar(Math.cos(psi)).addScaledVector(side, -Math.sin(psi)), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, y, u.clone().cross(y))), at2 = {};
      const list = [...P.toArray().map((x) => round(x)), ...q.toArray().map((x) => round(x, 1e5))], past = track.at(-1);
      if (past && list.slice(3).reduce((n, x, i) => n + x * past[3 + i], 0) < 0) for (let i = 3; i < 7; i++) list[i] = -list[i];
      track.push(list);
      for (const s of legsOf) if (err[s].on) { at2[s] = err[s].p; const d = b.hand(s).hold.distanceTo(err[s].p); if (d > far[0]) far = [d, t]; }
      const C = P.clone().addScaledVector(y, -K.drop);
      seen.push([t, toBall(b.surface(legPart), C, K.ball), C.y - K.ball]);
      rows.push(`${t.toFixed(2)} ${legsOf.map((s) => `${s} ${err[s].on ? 'держит' : 'своб.'} лок ${b.arm[s].elbow.toFixed(0)} суп ${b.arm[s].supination.toFixed(0)} кисть ${b.arm[s].hand.toFixed(0)}/${b.arm[s].deviation.toFixed(0)} ош ${err[s].e.toFixed(1)}`).join(' | ')} шар ${p3(C)}, откинут ${deg(psi).toFixed(0)}°`);
      return { tracks: { bell: list }, at: at2 };
    },
  });
  const n = res.frames.length, cut = seen.slice(-n), low1 = cut.reduce((m, x) => (x[1] < m[1] ? x : m)), low2 = cut.reduce((m, x) => (x[2] < m[2] ? x : m));
  log(`дальше всего ладонь от рукояти: ${(far[0] * 1000).toFixed(2)} мм на ${far[1].toFixed(2)} с; шар до ног ${(low1[1] * 1000).toFixed(0)} мм (${low1[0].toFixed(2)} с), до пола ${(low2[2] * 1000).toFixed(0)} мм`);
  log('руки: ' + rows.slice(-n).filter((_, i) => i % note === 0).join('\n      '));
  if (fit) res.extra.fit = fit;
  return res;
}
export { V, flip };
