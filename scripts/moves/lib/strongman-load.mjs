// Тяжёлое и неудобное: камень, бочонок, мешок, бревно. Груз поднимается по телу — от пола к бёдрам, на грудь, на платформу, — а тело держит равновесие вместе с ним.
// Поза задаётся числами по времени (высота таза, наклон, спина), место груза — касанием: он лежит на бёдрах, на животе, на груди и нигде не заходит в тело.
import { V, lerp, rad, round, s5, tempo } from './kit.mjs';
import { SIDES, at, cm, elbowTo, facing, flip, flipQ } from './body.mjs';
import { track } from './flow-keys.mjs';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Ход чисел по кругу: узлы [когда, v] — проходит не останавливаясь, [от, до, v] — стоит. v — число или список. */
export function course(nodes, total) {
  const many = Array.isArray(nodes[0].at(-1)), list = nodes.map((n) => ({ from: n[0], to: n.length > 2 ? n[1] : n[0], v: [].concat(n.at(-1)), via: n.length < 3 }));
  // узлы встык: между ними оставляется миг, иначе track примет нулевой промежуток за целый круг
  list.forEach((k, i) => { const gap = (list[(i + 1) % list.length].from - k.to) % total; if (list.length > 1 && Math.abs(gap) < 1e-6) { k.to -= 1e-4; k.from = Math.min(k.from, k.to); } });
  const f = track(list, total);
  return many ? f : (t) => f(t)[0];
}

/**
 * Форма груза. discs — круги в плоскости yz, из которых он состоит, [вверх, вперёд] от его середины при угле 0; rho(x) — радиус такого круга на расстоянии x вбок;
 * far(p) — от точки p (в осях груза) до поверхности; on({ n, x, h }) — точка поверхности под ладонью.
 */
export const ball = (r) => ({ r, discs: [[0, 0]], rho: (x) => (Math.abs(x) < r ? Math.sqrt(r * r - x * x) : 0), far: (p) => p.length() - r, on: ({ n }) => n.clone().multiplyScalar(r) });
export const roll = (r, half) => ({ r, discs: [[0, 0]], rho: (x) => (Math.abs(x) < half ? r : 0), far: (p) => (Math.abs(p.x) < half + 0.03 ? Math.hypot(p.y, p.z) - r : 0.2), on: ({ n, x = 0 }) => V(x, n.y * r, n.z * r) });
/** Бочонок на боку: как roll, но от торцов расстояние считается тоже — рука может пройти сбоку. */
export const barrel = (r, half) => ({ ...roll(r, half), far: (p) => { const a = Math.abs(p.x) - half, q = Math.hypot(p.y, p.z) - r; return Math.min(Math.max(a, q), 0) + Math.hypot(Math.max(a, 0), Math.max(q, 0)); } });
/** Мешок: стоит, скруглён сверху и снизу; high — от середины до середины верхнего скругления. */
export const sack = (r, high) => ({ r, discs: [-1, -0.5, 0, 0.5, 1].map((k) => [k * high, 0]), rho: (x) => (Math.abs(x) < r ? Math.sqrt(r * r - x * x) : 0), far: (p) => Math.hypot(p.x, p.y - clamp(p.y, -high, high), p.z) - r, on: ({ n, h = 0 }) => V(n.x * r, h + n.y * r, n.z * r) });

const thin = (part, k) => { const ids = part.ids.filter((_, i) => i % k === 0), take = (a, n) => { const o = new a.constructor(ids.length * n); part.ids.forEach((_, i) => { if (i % k === 0) for (let e = 0; e < n; e++) o[(i / k) * n + e] = a[i * n + e]; }); return o; }; return { ids, P: take(part.P, 3), N: take(part.N, 3), J: take(part.J, 4), W: take(part.W, 4) }; };
/** Участок тела → точки, к которым груз не подходит ближе q: [y, z, q, …]. */
function spots(P, x0, rho) { const o = []; for (let i = 0; i < P.length; i += 3) { const q = rho(P[i] - x0); if (q > 0.01) o.push(P[i + 1], P[i + 2], q); } return Float64Array.from(o); }
const turned = (discs, a) => { const c = Math.cos(a), s = Math.sin(a); return discs.map(([y, z]) => [y * c - z * s, y * s + z * c]); };
/** Насколько близко груз на высоте y подходит спереди: z его середины. */
const front = (D, y, discs) => { let z = -Infinity; for (const [oy, oz] of discs) for (let i = 0; i < D.length; i += 3) { const h = y + oy - D[i], q = D[i + 2]; if (Math.abs(h) < q) z = Math.max(z, D[i + 1] + Math.sqrt(q * q - h * h) - oz); } return z; };
/** На какой высоте он ляжет сверху, если его середина на z. */
const above = (D, z, discs) => { let y = -Infinity; for (const [oy, oz] of discs) for (let i = 0; i < D.length; i += 3) { const h = z + oz - D[i + 1], q = D[i + 2]; if (Math.abs(h) < q) y = Math.max(y, D[i] + Math.sqrt(q * q - h * h) - oy); } return y; };
/** Сдвиг, который выводит груз из тела: по очереди от самой глубокой точки. */
function out(D, y, z, discs, soft) {
  let sy = 0, sz = 0;
  for (let k = 0; k < 24; k++) {
    let deep = soft + 1e-5, uy = 0, uz = 0;
    for (const [oy, oz] of discs) for (let i = 0; i < D.length; i += 3) { const a = y + sy + oy - D[i], c = z + sz + oz - D[i + 1], d = Math.hypot(a, c), g = D[i + 2] - d; if (g > deep) { deep = g; uy = a / d; uz = c / d; } }
    if (deep <= soft + 1e-5) break;
    sy += uy * (deep - soft); sz += uz * (deep - soft);
  }
  return [sy, sz];
}
const blur = (a, times) => { let r = a; const n = a.length; for (let k = 0; k < times; k++) r = r.map((v, i) => v.map((x, c) => (r[(i + n - 1) % n][c] + 2 * x + r[(i + 1) % n][c]) / 4)); return r; };

/**
 * Шаги на месте событий: home — { r, l } со стопами { x, z, yaw }; moves — [чья, от, до, что меняется, { up, off, lead }] по порядку: стопа перекатывается на носок, переносится и встаёт целиком.
 */
export const paces = (home, moves) => (t) => Object.fromEntries(SIDES.map((s) => {
  let f = { heel: 0, y: 0, ...home[s] };
  for (const [who, from, to, next, { up = 0.05, off = 26, lead = 0.16 } = {}] of moves) {
    if (who !== s) continue;
    const goal = { ...f, ...next };
    if (t >= to) { f = goal; continue; }
    if (t < from - lead) break;
    const x = clamp((t - from) / (to - from), 0, 1), e = s5(x), rise = s5(clamp((t - from + lead) / lead, 0, 1)), hill = 16 * (x * (1 - x)) ** 2;
    f = { ...f, x: lerp(f.x, goal.x, e), z: lerp(f.z, goal.z, e), yaw: lerp(f.yaw, goal.yaw, e), y: (f.y ?? 0) + up * hill, heel: off * rise * (1 - s5(clamp(x / 0.85, 0, 1))) };
    break;
  }
  return [s, f];
}));

/**
 * Обнять груз раскрытыми ладонями. grips — узлы [от, до, хват] или [когда, хват]; хват (для правой руки, в осях мира от середины груза):
 *   n — с какой стороны груза ладонь, d — куда смотрят пальцы, pole — куда локоть, x, h — место вдоль груза (см. on), wrist — привычный сгиб кисти.
 * Возвращает (b, s, o, t, iters) → { tilt, deep }: сколько не хватило запястья, ° и насколько рука заходит в груз, м.
 */
export function hug(hand, shape, grips, total, { gap = 0.004, soft = 60, limb = [0.047, 0.043, 0.036, 0.03], turnTo = 10 } = {}) {
  const f = course(grips.map((g) => { const k = g.at(-1); return [...g.slice(0, -1), [...k.n, ...k.d, ...k.pole, k.x ?? 0, k.h ?? 0, k.wrist ?? 0, k.sink ?? 0]]; }), total), p = V();
  return (b, s, o, t, iters = 40) => {
    const v = f(t), n = V(v[0], v[1], v[2]).normalize(), d = V(v[3], v[4], v[5]); d.addScaledVector(n, -d.dot(n)).normalize();
    const spin = (q) => q.applyAxisAngle(V(1, 0, 0), o.a ?? 0), back = (q) => q.applyAxisAngle(V(1, 0, 0), -(o.a ?? 0));
    const c = V(o.x ?? 0, o.y, o.z), place = spin(shape.on({ n: back(n.clone()), x: v[9], h: v[10] })).addScaledVector(n, hand.lift - v[12]).addScaledVector(d, -0.068), q = hand.turn(n, d), pole = V(v[6], v[7], v[8]);
    const right = s === 'r', goal = (right ? place : flip(place)).add(c), Q = right ? q : flipQ(q), P = right ? pole : flip(pole);
    const far = (a, k, e, r) => shape.far(back(p.copy(a).lerp(e, k).sub(c))) - r - gap, limbs = (h) => [far(h.elbow, 0.12, h.wrist, limb[1]), far(h.elbow, 0.45, h.wrist, limb[2]), far(h.elbow, 0.8, h.wrist, limb[3]), far(h.shoulder, 0.6, h.elbow, limb[0]), far(h.shoulder, 0.88, h.elbow, limb[0])];
    const r = b.reach(s, (h) => [at(h.wrist, goal), facing(h.m, Q, turnTo), elbowTo(h, P, soft), limbs(h).map((g) => Math.min(0, g) * 600)], { iters, wrist: v[11], stiff: 0.2, lim: { hand: [-80, 66] } });
    const h = b.hand(s), miss = h.wrist.distanceTo(goal) * 1000;
    return { tilt: b.plant(s, Q), deep: -Math.min(0, ...limbs(h).map((g) => g + gap)), miss, cost: r.error };
  };
}

/**
 * Повтор с грузом. Все пути — узлы course():
 *   body — { hip: высота таза, lean, spine [5], neck, girdle [вперёд, вверх], mid: над чем центр тяжести, sway; z вместо mid — где сам таз (бросок: равновесия нет) }; feet(t) — стопы { r, l } для Body.steps;
 *   load — доля веса груза (от веса тела), которую держит человек; shape — форма груза; angle — его поворот вокруг x, рад;
 *   way — где груз: [{ from, to, held, on, … }]: held 0 — стоит на полу или платформе, 1 — едет вместе с телом; on: 'floor' — на полу вплотную к голеням или на z, 'front' — вплотную спереди на высоте y,
 *         'lap' — на бёдрах у живота, 'chest' — на теле спереди на высоте y (ноги не в счёт), 'at' — в точке [y, z]; gap — просвет, минус — насколько вдавлен; via — проходит не останавливаясь;
 *   arms(b, s, o, t, iters) — руки (см. hug); both — руки разные; starts — позы рук, с которых пробуется первый кадр: остаётся лучшая;
 *   phases — [{ id, dur }], tracks(o, t) — числа для снарядов; exact(t, плечо) — путь груза [y, z] известен заранее, касание не ищется.
 */
const STARTS = [[40, 90, -130], [40, 90, -60], [80, 40, -80], [80, 40, -20], [80, 70, -140], [20, 60, -160], [100, 20, -40]].map(([flexion, elbow, supination]) => ({ flexion, abduction: 20, elbow, supination }));
export function haul(b, log, { phases, fps = 15, body, feet, load, shape, angle = [[0, 0, 0]], way, arms, both = false, starts = STARTS, soft = 0.003, levels, gear, tracks, floor = 0, rounds = 3, exact }) {
  const rhythm = tempo(phases), total = rhythm.total, N = Math.round(total * fps), T = Array.from({ length: N }, (_, i) => i / fps), of = (v) => (typeof v === 'function' ? v : course(v, total)), c = Object.fromEntries(Object.entries(body).map(([k, v]) => [k, of(v)]));
  const share = of(load), turn = of(angle), stands = typeof feet === 'function' ? feet : () => feet, near = (t) => Math.round(t * fps) % N;
  const trunk = thin(b.patch('haulTrunk', /^(pelvis|spine|neck|head|scapula|clavicle)/, (p, n) => n[2] > -0.25), 3), legs = thin(b.patch('haulLegs', /^(thigh|shin|foot|toes)/, (p, n) => n[2] > -0.5), 3);
  const hz = new Array(N).fill(-0.12), obj = T.map(() => null), kept = T.map(() => null), miss = { mm: 0, t: 0 };
  const held = way.length > 1 ? course(way.map((k) => [k.from, k.to ?? k.from, k.held ?? 1]), total) : () => way[0].held ?? 1;
  const keep = (a) => ({ ...a, quat: a.quat.clone(), fixed: a.fixed?.clone() });
  const put = (i, z) => {
    const t = T[i], g = c.girdle(t);
    b.pitch = c.lean(t); b.spine = { flexion: c.spine(t) }; b.neck = { flexion: c.neck(t) };
    for (const s of SIDES) b.arm[s] = { ...(kept[i]?.[s] ?? b.arm[s]), protraction: g[0], elevation: g[1] };
    b.hipsAt(V(c.sway?.(t) ?? 0, c.hip(t), z));
    const r = b.steps(stands(t));
    r.forEach((k) => { if (k.miss > miss.mm) Object.assign(miss, { mm: k.miss, t }); });
    return r;
  };
  /** Таз — туда, где общий центр тяжести встаёт над опорой. */
  const balance = (i) => {
    const t = T[i], k = held(t), from = hz[i], w = share(t);
    if (c.z) { put(i, (hz[i] = c.z(t))); return; }
    let z = from;
    for (let j = 0; j < 7; j++) { put(i, z); const o = obj[i] ?? { y: 0.6, z: z + 0.35 }; z += (c.mid(t) - b.com([[w, V(0, o.y, o.z + k * (z - from))]]).z) * 0.95; }
    hz[i] = z;
    put(i, z);
  };
  const skins = (i) => { const w = b.world(), x = c.sway?.(T[i]) ?? 0; return [spots(b.surface(trunk, w), x, shape.rho), spots(b.surface(legs, w), x, shape.rho)]; };
  const find = (k, i) => {
    const [Dt, Dl] = skins(i), d = turned(shape.discs, turn(T[i])), gap = k.gap ?? 0, all = (y) => Math.max(front(Dt, y, d), front(Dl, y, d)) + gap;
    if (k.on === 'at') return k.at;
    if (k.on === 'floor') { const y = floor + (k.y ?? shape.r); return [y, k.z ?? front(Dl, y, d) + gap]; }
    if (k.on === 'front') return [k.y, all(k.y)];
    if (k.on === 'chest') return [k.y, front(Dt, k.y, d) + gap];
    let y = c.hip(T[i]) + shape.r + 0.1, z = 0;
    for (let j = 0; j < 40; j++) { z = front(Dt, y, d) + gap; const lies = above(Dl, z, d); if (Number.isFinite(lies)) y += (lies + (k.rise ?? gap) - y) * 0.6; }
    return [y, z];
  };
  const path = (last) => {
    if (exact) { T.forEach((t, i) => { put(i, hz[i]); const [y, z] = exact(t, b.joint('upper_arm_r')); obj[i] = { y, z, a: turn(t), x: 0 }; }); return; }
    const D = T.map((_, i) => { put(i, hz[i]); return skins(i); }), hips = T.map((t, i) => [c.hip(t), hz[i]]);
    const nodes = way.map((k) => { const i = near(k.from); put(i, hz[i]); const p = find(k, i); return { from: k.from, to: k.to ?? k.from, via: k.to === undefined || k.via, p, rel: [p[0] - hips[i][0], p[1] - hips[i][1]] }; });
    const W = track(nodes.map((n) => ({ ...n, v: n.p })), total), B = track(nodes.map((n) => ({ ...n, v: n.rel })), total);
    let line = T.map((t, i) => { const w = W(t), r = B(t), k = held(t); return [0, 1].map((e) => lerp(w[e], r[e] + hips[i][e], k)); });
    const free = T.map((t) => Math.min(1, held(t) * 4)), discs = T.map((t) => turned(shape.discs, turn(t)));
    let deep = 0;
    for (let j = 0; j < 12; j++) {
      const push = line.map(([y, z], i) => { const a = out(D[i][0], y, z, discs[i], soft), e = out(D[i][1], y + a[0], z + a[1], discs[i], soft); return [a[0] + e[0], a[1] + e[1]]; });
      deep = Math.max(...push.map((p, i) => Math.hypot(...p) * (free[i] > 0 ? 1 : 0)));
      if (deep < 0.002) break;
      const q = blur(push, 2);
      line = line.map(([y, z], i) => [y + q[i][0] * free[i] * 1.2, z + q[i][1] * free[i] * 1.2]);
    }
    T.forEach((t, i) => { obj[i] = { y: Math.max(floor + shape.r, line[i][0]), z: line[i][1], a: turn(t), x: c.sway?.(t) ?? 0 }; });
    if (last) { log(`груз по узлам: ${nodes.map((n) => `${n.from.toFixed(1)} с ${cm(n.p[0])} ${cm(n.p[1])}`).join(' | ')}; в теле не глубже ${(deep * 1000 + soft * 1000).toFixed(1)} мм`); }
    return nodes;
  };
  // ---------- таз и груз зависят друг от друга, руки — от обоих, центр тяжести — и от рук ----------
  const bad = { tilt: 0, deep: 0, miss: 0 };
  for (let r = 0; r < rounds; r++) {
    for (let k = 0; k < (r ? 2 : 4); k++) { T.forEach((_, i) => balance(i)); path(r === rounds - 1 && k === 1); }
    const last = r === rounds - 1;
    if (last) Object.assign(miss, { mm: 0, t: 0 });
    for (let lap = r ? 1 : 0; lap < 2; lap++) T.forEach((t, i) => {
      const was = i || lap || r ? { ...(kept[(i + N - 1) % N] ?? kept[i]) } : null;
      kept[i] = null;
      if (was?.r) for (const s of SIDES) b.arm[s] = keep(was[s]);
      put(i, hz[i]);
      for (const s of both ? SIDES : ['r']) {
        const first = !(i || lap || r), g = c.girdle(t);
        if (first) { // первый кадр: из нескольких начальных поз — та, из которой рука легла точнее
          let best = null;
          for (const a of starts) { b.setArm(s, { ...a, protraction: g[0], elevation: g[1] }); const e = arms(b, s, obj[i], t, 200), cost = e.tilt + e.miss * 2 + e.deep * 2000 + (e.cost ?? 0); if (!best || cost < best.cost) best = { cost, arm: keep(b.arm[s]) }; }
          b.arm[s] = best.arm;
        }
        const e = arms(b, s, obj[i], t, 40);
        if (last && lap) for (const n of Object.keys(bad)) if ((e[n] ?? 0) > bad[n]) { bad[n] = e[n]; bad[n + 'At'] = `${t.toFixed(1)} с`; }
      }
      if (!both) b.mirror('r', ['arm']);
      kept[i] = { r: keep(b.arm.r), l: keep(b.arm.l) };
    });
  }
  log(`запястью не хватило ${bad.tilt.toFixed(0)}° (${bad.tiltAt}), рука заходит в груз на ${(bad.deep * 1000).toFixed(1)} мм (${bad.deepAt}), ладонь не на месте ${bad.miss.toFixed(1)} мм (${bad.missAt})${miss.mm > 0.5 ? `, НОГА НЕ ДОСТАЁТ ${miss.mm.toFixed(0)} мм на ${miss.t.toFixed(2)} с` : ''}`);
  for (const p of rhythm.phases) { const i = near(p.from); put(i, hz[i]); const H = b.hips(), S = b.joint('upper_arm_r'), K = b.joint('shin_r'), k = b.steps(stands(T[i])); log(`${p.from.toFixed(1)} ${p.id}: таз ${cm(H.y)} ${cm(H.z)}, плечи ${cm(S.y)} ${cm(S.z)}, колено ${k[0].knee.toFixed(0)}° на ${cm(K.z)}, груз ${cm(obj[i].y)} ${cm(obj[i].z)}, ${b.text()}`); }
  const { frames, tracks: own } = b.repeat(rhythm, (t, i) => { put(i, hz[i]); return { tracks: tracks(obj[i], t) }; }, { log, fps });
  return { frames, tempo: rhythm, extra: { tracks: own, levels, gear: gear(obj) } };
}
