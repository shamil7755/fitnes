// Подтягивания, где у каждой руки своё дело: свой хват и свой путь локтя, тело уходит к одной руке или наклоняется. Кисти стоят на месте.
import { GRIP, V, lerp, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo, flip, sign, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { reflect } from './calves3-skater.mjs';
import { gripFor } from './grip.mjs';
import { byElbow } from './hang.mjs';
import { openHand } from './hands.mjs';
import { minimize } from './solve.mjs';

const side = (s, v) => (s === 'r' ? v : flip(v));
/** Число из пары [внизу, наверху]. */
export const mix = (a, k) => (Array.isArray(a) ? lerp(a[0], a[1], k) : a);
/** Плавно от 0 до 1, пока t идёт от a до b. */
export const soft = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * x * (x * (6 * x - 15) + 10); };

/**
 * Человек держится за неподвижные рукояти. Состояние s — любые числа упражнения; из них известны: y — высота середины между плечевыми суставами, x — где она вбок (или over — где вбок центр тяжести),
 * far — сгиб левого локтя: если задан, тело отходит вбок ровно настолько, чтобы левая рука осталась прямой.
 * hands — { r, l }: p — середина рукояти, axis — её направление у этой руки (от большого пальца к мизинцу) или функция от s, pole(s) — куда смотрит локоть, face(s) — куда смотрит ладонь, tight, firm и stiff — насколько твёрдо держатся направление рукояти, локоть и запястье; без l левая рука — отражение правой.
 * hold — хват (или { r, l } — у каждой руки свой); posture(b, s) — корпус и ноги; feet(b, s) — ноги, которые зависят от места тела (стопа на опоре): ставятся после каждого сдвига; keep(b, s) — что должно стоять под перекладиной (z = 0); loose — кисть, которая раскрывается (rolling).
 */
export class Climber {
  constructor(fig, { hold, hands, posture, feet = null, keep = (b) => b.com().z, wrist = 0, lim = [-40, 40], loose = null }) {
    Object.assign(this, { fig, hands, posture, feet, keep, wrist, lim, loose, b: new Body(fig, hold.r ?? hold), turned: false });
    if (hold.l) this.b.grasp(hold.l, ['l']);
    this.sides = hands.l ? SIDES : ['r'];
  }
  mid(world) { const { b } = this; return b.joint('upper_arm_r', world).add(b.joint('upper_arm_l', world)).multiplyScalar(0.5); }
  /** Поставить кисть. free(h, extra) — добавочные условия, move(p, extra) — куда сдвинуть рукоять. */
  hand(sd, s, { iters = 30, extra = [], free, move } = {}) {
    const { b } = this, g = this.hands[sd], pole = g.pole(s), axis = typeof g.axis === 'function' ? g.axis(s, b) : g.axis, q = g.p.clone();
    this.loose?.(b, sd, g, s);
    return b.reach(sd, (h, x) => [at(h.hold, move ? move(q.copy(g.p), x) : g.p), along(h.dir, axis, g.tight ?? 57), elbowTo(h, pole, typeof g.firm === 'function' ? g.firm(s) : g.firm ?? 160), g.face ? along(h.palm, g.face(s), g.look ?? 6) : 0, free ? free(h, x) : 0], { extra, iters, wrist: g.wrist ?? this.wrist, stiff: g.stiff ?? 1, lim: { hand: this.lim } });
  }
  arms(s, iters) {
    let error = 0;
    for (const sd of this.sides) error = Math.max(error, this.hand(sd, s, { iters }).error);
    if (!this.hands.l) this.b.mirror('r', ['arm']);
    return error;
  }
  /** Начальное положение рук: почти прямые, вверх. */
  begin(s, height) {
    const { b } = this;
    this.posture(b, s);
    for (const sd of this.sides) {
      const g = this.hands[sd], axis = typeof g.axis === 'function' ? g.axis(s, b) : g.axis;
      b.aim(sd, { u: side(sd, V(-0.25, 1, 0.05).normalize()), m: g.pole(s).clone().negate().setY(0), bend: 8, twist: sign(sd) * axis.x < -0.5 ? 85 : 0 });
    }
    if (!this.hands.l) b.mirror('r', ['arm']);
    b.shift.y += height - 0.59 - this.mid().y;
  }
  /** Вис: тело опускается, пока локти не согнуты лишь на straight °. Возвращает высоту плеч. */
  hang(s, straight = 5, times = 8) {
    const { b } = this;
    for (let i = 0; i < times; i++) {
      this.posture(b, s);
      let d = 0;
      for (const sd of this.sides) d += this.hand(sd, s, { iters: 150, extra: [[0, -0.4, 0.4]], free: (h) => (h.a.elbow - straight) * 3, move: (p, [e]) => p.setY(p.y + e) }).extra[0] / this.sides.length;
      if (!this.hands.l) b.mirror('r', ['arm']);
      b.shift.y -= d;
      b.shift.z -= this.keep(b, s);
      this.across(s);
    }
    this.arms(s, 100);
    return this.mid().y;
  }
  /** Место вбок: середина плеч в x или центр тяжести в over. */
  across(s, m = this.mid()) {
    if (s.x !== undefined) this.b.shift.x += s.x - m.x;
    else if (s.over !== undefined) this.b.shift.x += s.over - this.b.com().x;
  }
  /** Поставить всё тело в состояние s. */
  put(s, times = 2, iters = 30) {
    const { b } = this;
    this.posture(b, s);
    for (let i = 0; i < times; i++) {
      const m = this.mid();
      if (s.y !== undefined) b.shift.y += s.y - m.y;
      this.across(s, m);
      this.feet?.(b, s);
      if (s.far !== undefined) b.shift.x -= this.hand('l', s, { iters, extra: [[0, -0.5, 0.5]], free: (h) => (h.a.elbow - s.far) * 3, move: (p, [e]) => p.setX(p.x + e) }).extra[0];
      this.arms(s, iters);
      b.shift.z -= this.keep(b, s);
    }
    this.feet?.(b, s);
    return this.arms(s, iters);
  }
  at() { return { r: this.hands.r.p, l: this.hands.l ? this.hands.l.p : flip(this.hands.r.p) }; }
  /** То же положение другой стороной (правая рука делает то, что делала левая). Перед следующим расчётом тело само возвращается обратно. */
  other(turn) {
    if (turn === this.turned) return;
    const { b } = this, h = b.holds, q = (o) => ({ at: flip(o.at), along: flip(o.along), palm: flip(o.palm), frame: o.frame.clone().set(o.frame.x, -o.frame.y, -o.frame.z, o.frame.w) });
    reflect(b);
    b.holds = { r: q(h.l), l: q(h.r) };
    this.turned = turn;
  }
  text(s) {
    const { b } = this, m = this.mid(), c = b.com();
    return `плечи ${xyz(m)}, центр тяжести ${cm(c.x)} ${cm(c.z)}, таз ${xyz(b.hips())}, стопы ${xyz(b.joint('foot_r'))}, голова ${xyz(b.joint('head'))}, ${b.text('r')}${this.hands.l ? ` | ${b.text('l')}` : ''}`;
  }
}

/**
 * Вес на согнутой руке, другая прямая уходит почти вдоль перекладины: такая кисть не может держать её кулаком. Она перекатывается через перекладину — та ложится наискось ближе к пальцам, — и раскрывается.
 * Возвращает { hold, give(a) }: give(a) — кисть, у которой перекладина лежит под углом a к складке ладони (от slant до most; до loosen[0] кулак сжат, с loosen[1] раскрыт). roll — на сколько перекладина перекатывается к пальцам, м; relax — сгиб раскрытых пальцев.
 */
export function rolling(fig, { r, slant = 6, most = 60, open: loosen = [30, 56], steps = 13, roll = 0.02, relax = [34, 42, 24] }, log) {
  const shut = gripFor(fig, r, slant), parts = fig._phalanges, meta = fig.meta.anchors.palm_r, back = V(...meta.back).normalize(), out = back.clone().negate(), id = fig.rig.index.get('hand_r');
  const axis = (a) => V(...meta.along).applyAxisAngle(back, rad(a)), tip = V(...meta.along).normalize().cross(back).multiplyScalar(V(...meta.along).normalize().cross(back).dot(fig.rig.joints[fig.rig.index.get('middle_01_r')].offset) > 0 ? 1 : -1);
  const open = openHand(fig, { spread: 2, curl: relax, thumb: { thumb_01: { flexion: 2, abduction: 30, rotation: 4 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 14 } } }).fingers, NAMES = ['index', 'middle', 'ring', 'little', 'thumb'].map((f) => [1, 2, 3].map((k) => `${f}_0${k}`));
  const gap = (angles, names, a, offset) => { // от оси перекладины до кожи, мм
    const { world } = fig.pose(angles), c = offset.clone().applyMatrix4(world[id]), d = fig.dir(world, 'hand_r', axis(a)), v = V(0, 0, 0);
    return names.map((n) => { const { P } = fig.surface(world, parts[n]); let m = Infinity; for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(c); v.addScaledVector(d, -v.dot(d)); m = Math.min(m, v.length()); } return m * 1000; });
  };
  const base = gap(shut.grip, ['palm'], slant, V(...shut.offset))[0];
  /** Согнуть пальцы как aim: от прямых понемногу, пока каждая фаланга не ляжет на перекладину, — иначе палец оказывается по другую её сторону. */
  const clear = (hand, names, a, offset, aim) => {
    const thumb = names[0].startsWith('thumb'), lim = thumb ? [[-25, 45], [-10, 70], [-10, 75]] : [[-10, 95], [0, 105], [0, 70]], set = (x) => names.forEach((n, k) => { hand[n] = { ...hand[n], flexion: x[k] }; });
    let x = names.map(() => 0);
    for (let q = 1; q <= 10; q++) {
      const goal = aim.map((v) => (v * q) / 10);
      x = minimize(x, (y) => { set(y); return [...gap({ ...shut.grip, ...hand }, names, a, offset).map((g, k) => Math.min(0, g - r * 1000 + [3, 3, 2][k])), ...y.map((v, k) => (v - goal[k]) * 0.04)]; }, lim, { h: 0.2, iters: 25 }).x;
    }
    set(x);
  };
  let table = Array.from({ length: steps }, (_, i) => {
    const a = lerp(slant, most, i / (steps - 1)), w = soft(a, ...loosen), offset = V(...shut.offset).addScaledVector(tip, roll * soft(a, loosen[0] - 6, loosen[1] + 6)), hand = {};
    // ладонь лежит на перекладине так же плотно, как в обычном хвате; мягкое основание большого пальца чуть вдавлено
    const thumb = Object.fromEntries(NAMES[4].map((k) => [k, { flexion: lerp(shut.grip[k]?.flexion ?? 0, open[k]?.flexion ?? 0, w), abduction: lerp(shut.grip[k]?.abduction ?? 0, open[k]?.abduction ?? 0, w), rotation: lerp(shut.grip[k]?.rotation ?? 0, open[k]?.rotation ?? 0, w) }]));
    if (i) for (let n = 0; n < 6; n++) { const [p, t] = gap({ ...shut.grip, ...thumb }, ['palm', 'thumb_01'], a, offset); offset.addScaledVector(out, Math.max(0, base - p, r * 1000 - 9 - t) / 1000); }
    for (const names of NAMES) {
      const from = names.map((n) => shut.grip[n] ?? GRIP[n] ?? {}), to = names.map((n) => open[n] ?? {}), aim = names.map((_, k) => lerp(from[k].flexion ?? 0, to[k].flexion ?? 0, w));
      names.forEach((n, k) => { hand[n] = { ...from[k], ...(i ? Object.fromEntries(Object.entries(to[k]).map(([d, v]) => [d, lerp(from[k][d] ?? 0, v, w)])) : {}) }; });
      if (i) clear(hand, names, a, offset, aim);
    }
    return { a, offset, hand };
  });
  const between = (p, q, k) => ({ a: lerp(p.a, q.a, k), offset: p.offset.clone().lerp(q.offset, k), hand: Object.fromEntries(Object.entries(p.hand).map(([n, v]) => [n, Object.fromEntries([...new Set([...Object.keys(v), ...Object.keys(q.hand[n])])].map((d) => [d, lerp(v[d] ?? 0, q.hand[n][d] ?? 0, k)]))])) });
  for (let n = 0; n < 4; n++) { // без рывков, и каждый раз снова наружу из перекладины
    table = table.map((p, i) => (i && i < steps - 1 ? between(between(table[i - 1], table[i + 1], 0.5), p, 0.5) : p));
    if (n < 3) table.forEach((p, i) => { if (i) for (const names of NAMES) clear(p.hand, names, p.a, p.offset, names.map((k) => p.hand[k].flexion)); });
  }
  if (log) for (const { a, offset, hand } of table.filter((_, i) => i % 2 === 0)) log(`кисть, перекладина под углом ${a.toFixed(0)}°: ось отошла на ${(offset.distanceTo(V(...shut.offset)) * 1000).toFixed(1)} мм, зазоры: ладонь ${(gap({ ...shut.grip, ...hand }, ['palm'], a, offset)[0] - r * 1000).toFixed(1)}, ${NAMES.map((names) => `${names[0].slice(0, -3)} ${gap({ ...shut.grip, ...hand }, names, a, offset).map((g) => (g - r * 1000).toFixed(1)).join('/')}`).join(', ')}`);
  const give = (a) => {
    const x = Math.min(1, Math.max(0, (a - slant) / (most - slant))) * (steps - 1), i = Math.min(steps - 2, Math.floor(x)), v = between(table[i], table[i + 1], x - i);
    return { slant: v.a, offset: v.offset.toArray(), grip: v.hand };
  };
  return { hold: { ...shut, slant }, give };
}

/**
 * Ход упражнения по отрезкам: start — числа в начале круга, to у отрезка — какими они станут к его концу (плавно). Возвращает ритм для cycle; at(t) — числа в момент t.
 * k — доля пути вверх (0 — вис, 1 — наверху), x — насколько тело ушло к правой (плюс) или к левой руке (минус).
 */
export function course(start, list) {
  let t = 0, v = { ...start };
  const spans = list.map(({ id, dur, to = {} }) => ({ id, a: v, b: (v = { ...v, ...to }), from: round(t), to: round(t += dur) })), total = round(t);
  const at = (time) => { const x = ((time % total) + total) % total, p = spans.find((q) => x < q.to) ?? spans.at(-1), k = s5((x - p.from) / (p.to - p.from)); return Object.fromEntries(Object.keys(start).map((n) => [n, lerp(p.a[n], p.b[n], k)])); };
  return { total, phases: spans.map(({ id, from, to }) => ({ id, from, to })), at, u: (time) => at(time).k ?? Math.abs(at(time).x) };
}

/**
 * Весь повтор. state(v) — состояние для чисел v (см. course): k уже пересчитано так, что локоть сгибается ровно; при x < 0 состояние считается для −x, а тело отражается.
 * top — на сколько середина плеч наверху ниже рукоятей; высота на пути получается сама. ends — крайние положения, которые нужно пройти до начала, чтобы подбор не сорвался. after(b, s) → { tracks }.
 */
export function reps(C, log, { state, top, rhythm, levels, gear, straight = 5, after, grips = '', ends = [], ready }) {
  const { b } = C, H = C.hands.r.p.y, high = H - top, start = rhythm.at(0), zero = Object.fromEntries(Object.keys(start).map((n) => [n, 0]));
  C.begin(state(zero), H);
  const low = C.hang(state(zero), straight), S = (v) => ({ y: lerp(low, high, v.k ?? v.x), ...state(v) });
  log(`вис: ${C.text()}`);
  const walk = (from, to, name, n = 12) => { let e = 0; for (let i = 1; i <= n; i++) { const v = Object.fromEntries(Object.keys(from).map((k) => [k, lerp(from[k], to[k], i / n)])); e = C.put(S(v), 3, 40); if (i % 4 === 0 && i < n) log(`${name} ${(i / n).toFixed(2)}: ошибка ${e.toFixed(1)}, ${C.text()}`); } e = C.put(S(to), 6, 60); log(`${name}: ошибка ${e.toFixed(1)}, ${C.text()}`); };
  const up = { ...zero, ...('k' in start ? { k: 1 } : { x: 1 }) };
  walk(zero, up, 'вверх');
  const bent = b.arm.r.elbow, even = (k) => byElbow(k, straight, bent);
  ready?.(b, S);
  let last = up;
  for (const [name, v] of ends) { walk(last, { ...last, ...v }, name); last = { ...last, ...v }; }
  const v0 = { ...start, ...('x' in start ? { x: Math.abs(start.x) } : {}) };
  if (Object.keys(v0).some((n) => v0[n] !== last[n])) walk(last, v0, 'начало');
  return cycle(b, log, {
    rhythm, levels, gear, grips,
    pose: (_, t) => {
      const v = rhythm.at(t), left = v.x < 0;
      if ('x' in v) v.x = Math.abs(v.x);
      if ('k' in v) v.k = even(v.k); else v.x = even(v.x);
      const s = S(v);
      C.other(false);
      C.put(s);
      const more = after?.(b, s) ?? {}, P = C.at();
      C.other(left);
      return { at: left ? { r: flip(P.l), l: flip(P.r) } : P, ...more };
    },
  });
}

/**
 * Повтор, расписанный по времени: state(t) — состояние целиком (y обязательно). Для подтягиваний с опоры и с прыжком: ноги ставит feet у Climber. fps — 30, если есть быстрый толчок.
 * walk — моменты, которые нужно пройти до начала, чтобы подбор не сорвался (первый — из него тело уже стоит).
 */
export function timed(C, log, { rhythm, state, levels, gear, fps = 15, walk = [], note = () => '' }) {
  const { b } = C, n = Math.round(rhythm.total * fps);
  for (const t of walk) { const e = C.put(state(t), 4, 60); log(`${t.toFixed(2)} с: ошибка ${e.toFixed(1)}, ${C.text()} ${note(b, t)}`); }
  const pose = (t) => { C.put(state(t)); return { at: C.at() }; };
  for (let i = 0; i < n; i++) pose(i / fps);
  const { frames } = b.repeat(rhythm, pose, { log, fps });
  return { frames, tempo: rhythm, extra: { ...(fps === 15 ? {} : { fps }), levels, gear: gear(frames) } };
}
