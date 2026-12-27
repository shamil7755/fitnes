// Висы, удержания и леверы на перекладине: кисти стоят на месте, позу тела задают опорные положения, а его место — сгиб локтя и центр тяжести под перекладиной.
import * as THREE from 'three';
import { V, lerp, tempo } from './kit.mjs';
import { Body, SIDES, X, along, at, cm, elbowTo, toLine } from './body.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { OVER, byElbow, pullUp } from './hang.mjs';
import { breath } from './handwork.mjs';
import { onBall } from './jumps-air.mjs';
import { clear, flowing, posture, say, straightArms, track } from './muscleup.mjs';
import { Climber, soft } from './pullups2.mjs';

/** Удержание: hold — держим, down — выход, touch — отдых, up — вход. */
export const HOLD = ({ hold = 4.5, down = 2, touch = 0.5, up = 1.7 } = {}) => tempo([{ id: 'hold', dur: hold }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]);
const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(m));
const holdTime = (rhythm) => rhythm.phases.find((p) => p.id === 'hold')?.to ?? 0;

/** Вдох в позе p: грудная клетка раскрывается, плечи чуть поднимаются, голова остаётся на месте. */
export const inhale = (p, k) => ({ ...p, spine: p.spine.map((v, i) => v - (i > 1 ? k : 0)), neck: p.neck.map((v) => v + k), up: p.up + 1.5 * k });

/** Где подбородок относительно перекладины (выше, впереди) и сколько до неё от шеи, груди и лица, м. */
export function chin(b, y, r = 0.0155) {
  const P = b.surface(b.patch('chin', /^(head|neck)/, (p) => Math.abs(p[0]) < 0.012 && p[1] > 1.415 && p[1] < 1.43 && p[2] > 0.175)), n = P.length / 3, c = V(0, 0, 0);
  for (let i = 0; i < P.length; i += 3) c.add(V(P[i] / n, P[i + 1] / n, P[i + 2] / n));
  const near = toLine(b.surface(b.patch('front', /^(pelvis|spine|scapula|clavicle|neck|head)/, (p) => Math.abs(p[0]) < 0.2)), V(-0.2, y, 0), V(0.2, y, 0));
  return { up: c.y - y, z: c.z, gap: near.gap - r };
}

/** Самое тесное место за весь повтор: add(b, t) — в каждом кадре, text() — строка для журнала. */
export function closest(y, r) {
  let best = { gap: Infinity };
  return { add: (b, t) => { const c = near(b, y, r); if (c.gap < best.gap) best = { ...c, t }; }, text: () => `ближе всего к перекладине: ${cm(best.gap)} см на ${best.t.toFixed(2)} с, место ${best.where.toArray().map((v) => v.toFixed(2)).join(' ')}` };
}

/**
 * Подтягивание, в котором верхнее (или любое другое) положение держат: то же, что pullUp, но всё это время тело дышит. depth — глубина вдоха, °.
 * dodge — на сколько ° грудь отклоняется назад, пока лицо проходит мимо перекладины (поровну таз и спина, ноги почти стоят); наверху подбородок снова идёт над неё.
 */
export function holdUp(fig, log, { rhythm, leg, after, depth = 1, times = 2, dodge = 0, ...o }) {
  let now = 0, seen = null;
  const tight = closest(o.bar);
  const dur = holdTime(rhythm), clock = { ...rhythm, u: (t, s) => { now = t; return rhythm.u(t, s); } };
  const res = pullUp(fig, log, {
    ...o, rhythm: clock,
    leg: (b, k) => {
      leg(b, k);
      const a = k > 0.999 ? depth * breath(now, dur, times) : 0, w = dodge * soft(k, 0, 0.6) * (1 - soft(k, 0.72, 1));
      b.pitch -= w / 2;
      for (const s of SIDES) b.leg[s].thigh.flexion -= w / 4;
      b.spine.flexion = b.spine.flexion.map((v, i) => v - w / 8 - (i > 1 ? a : 0)); b.neck.flexion = b.neck.flexion.map((v) => v + a);
      for (const s of SIDES) b.arm[s].elevation += 1.5 * a;
    },
    after: (b, k) => { if (k > 0.999 && !seen) seen = chin(b, o.bar); tight.add(b, now); return after?.(b, k) ?? {}; },
  });
  log(`держим: подбородок выше перекладины на ${cm(seen.up)} см, вдоль z ${cm(seen.z)}, от тела до перекладины ${cm(seen.gap)}; ${tight.text()}`);
  return res;
}

/**
 * Тело проходит опорные позы keys от k = 0 до k = 1 и обратно (в ритме k = 1 — удержание или усилие). Поля позы — как у posture из lib/muscleup.mjs, и ещё elbow — сгиб локтя, °, pole — куда он смотрит,
 * hand — наклон кисти, over — где вдоль z центр тяжести. P — правая рукоять, axis — её направление. depth — глубина вдоха, пока поза стоит, °.
 * y — плечевые суставы ниже перекладины, м, вместо elbow: у согнутой руки высота от сгиба локтя почти не зависит; null — взять то, что вышло при elbow.
 * lead — позы от обычного виса до keys[0]: их тело проходит до начала, чтобы подбор не сорвался. note(b) — что ещё написать в журнал.
 */
export function throughKeys(fig, log, { hold, P, axis = OVER, lead = [], keys, rhythm, depth = 0.9, times = 2, levels, gear, lim, soft, n = 24, r = 0.0155, note = () => '', fit, grips = '' }) {
  const b = new Body(fig, hold), dur = holdTime(rhythm);
  const put = (p, o) => {
    posture(b, p);
    if (p.y !== undefined && p.y !== null) return byHeight(b, { P, axis, ...p, lim }, o);
    return straightArms(b, { P, axis, pole: p.pole, straight: p.elbow, wrist: p.hand ?? 0, over: p.over ?? 0, ...(lim ? { lim } : {}) }, o);
  };
  const tell = (k, e) => { const { gap } = near(b, P.y, r); log(`${k}: ошибка ${e.error.toFixed(1)}, ладонь мимо на ${(1000 * b.hand('r').hold.distanceTo(P)).toFixed(2)} мм, ${say(b)}, от тела до перекладины ${cm(gap)}${note(b)}`); };
  const first = lead[0] ?? keys[0];
  posture(b, first);
  b.aim('r', { u: V(-0.25, 1, 0.05).normalize(), m: X, bend: 8, twist: 0 });
  b.mirror('r', ['arm']);
  b.shift.y = P.y - 0.59 - b.joint('upper_arm_r').y;
  put(first, { times: 8, iters: 150 });
  if (lead.length) {
    const { y, ...end } = keys[0], way = track([...lead.map((p, i) => ({ ...p, k: i / lead.length })), { ...end, k: 1 }]), m = 10 * lead.length;
    for (let i = 1; i <= m; i++) put(way(i / m), { times: i < m ? 3 : 8, iters: 60 });
  }
  const raw = track(keys.map((p) => (p.y === null ? { ...p, y: b.joint('upper_arm_r').y - P.y } : p)));
  const ways = [0], spots = [];
  for (let i = 0; i <= n; i++) {
    const e = put(raw(i / n), { times: i ? 5 : 8, iters: i ? 60 : 150 });
    const now = ['upper_arm_r', 'thigh_r', 'foot_r', 'forearm_r'].map((j) => b.joint(j));
    if (i) ways.push(ways.at(-1) + now.reduce((t, q, j) => t + q.distanceTo(spots[j]) * [1, 1, 0.6, 1][j], 0));
    spots.splice(0, 4, ...now);
    if (i % Math.ceil(n / 8) === 0 || i === n) tell((i / n).toFixed(2), e);
  }
  const flow = flowing(raw, ways, soft);
  if (rhythm.u(0) < 0.5) for (let i = 1; i <= 12; i++) put(flow(1 - i / 12), { times: 4, iters: 60 });
  let close = { gap: Infinity }, floor = { y: Infinity };
  const res = cycle(b, log, {
    rhythm, levels, grips, gear: () => gear,
    pose: (u, t) => {
      const p = flow(u), a = u > 0.999 ? depth * breath(t, dur, times) : 0;
      put(a ? inhale(p, a) : p, { times: 3, iters: 25 });
      const c = near(b, P.y, r);
      if (c.gap < close.gap) close = { ...c, t };
      const y = lowest(b);
      if (y < floor.y) floor = { y, t };
      return { at: { r: P } };
    },
  });
  log(`ближе всего к перекладине: ${cm(close.gap)} см на ${close.t.toFixed(2)} с, место ${close.where.toArray().map((v) => v.toFixed(2)).join(' ')}; над полом ${cm(floor.y)} см на ${floor.t.toFixed(2)} с`);
  if (fit) res.extra.fit = fit;
  return res;
}
/** Плечевые суставы — на y от перекладины, центр тяжести — под ней, руки сгибаются сколько нужно. */
function byHeight(b, { P, axis, pole, y, hand = 0, over = 0, lim }, { times = 3, iters = 30 } = {}) {
  let r;
  const arm = () => { b.shift.y += P.y + y - b.joint('upper_arm_r').y; r = b.reach('r', (h) => [at(h.hold, P), along(h.dir, axis), elbowTo(h, pole, 160)], { wrist: hand, iters, lim: { hand: [-40, 40], ...lim } }); b.mirror('r', ['arm']); };
  for (let i = 0; i < times; i++) { arm(); b.shift.z += over - b.com().z; }
  arm();
  return r;
}
/** Самая низкая точка ног и таза, м. */
function lowest(b) { const P = b.surface(b.patch('legs', /^(pelvis|thigh|shin|foot|toes)/)); let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]); return m; }
/** Сколько от тела (без рук) до поверхности перекладины, м, и где это место. */
export function near(b, y, r = 0.0155) {
  const { gap, where } = toLine(b.surface(b.patch('all', /^(pelvis|spine|scapula|clavicle|neck|head|thigh|shin|foot|toes)/, (p) => Math.abs(p[0]) < 0.24)), V(-0.2, y, 0), V(0.2, y, 0));
  return { gap: gap - r, where };
}

/**
 * Нога, которая сходит с опоры и повисает согнутой. stand — где стоит стопа: { x, z, yaw, floor }; free — свободная нога: { thigh, spread, knee, foot } (бедро — от отвеса).
 * Возвращает put(k): 0 — стопа стоит, 1 — висит; сначала поднимается пятка, потом носок отрывается и голень уходит назад. low — насколько стопа сейчас выше опоры, м.
 */
export function legOff(b, { stand, free, heel = 50, leave = [0.08, 1] }) {
  const { rig } = b, PARTS = ['thigh', 'shin', 'foot', 'toes'], part = b.patch('sole', /^(foot|toes)_r/);
  const quats = (l) => PARTS.map((n) => rig.compose(b.id(n + '_r'), l[n]));
  const put = (k) => {
    const h = heel * soft(k, 0, 0.55), g = onBall(b, { ...stand, heel: h }), w = soft(k, ...leave);
    const { miss } = b.legTo('r', { p: g.p, q: g.q, pole: g.dir, toes: g.tip(Math.max(0, h * 0.25 * w)) }), a = quats(b.leg.r);
    put.miss = miss; put.knee = b.leg.r.shin.flexion;
    if (w > 0) {
      const c = quats({ thigh: { flexion: free.thigh + b.pitch, abduction: free.spread ?? 1.5 }, shin: { flexion: free.knee }, foot: { dorsiflexion: free.foot ?? -25 }, toes: { extension: -8 } });
      b.leg.r = Object.fromEntries(PARTS.map((n, i) => [n, { quat: a[i].slerp(c[i], w) }]));
      // носок, который ещё у самой опоры, в неё не заходит
      const under = -0.002 - put.low();
      if (under > 0) { const m = b.world(), q = turnOf(m[b.id('foot_r')]), toes = turnOf(m[b.id('toes_r')]); b.legTo('r', { p: b.joint('foot_r', m).add(V(0, under, 0)), q, pole: g.dir, toes }); }
    }
    b.mirror('r', ['leg']);
  };
  put.low = () => { const P = b.surface(part); let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]); return m - stand.floor; };
  return put;
}

/**
 * Удержание с опорой под ногами: u = 1 — человек висит на руках, ноги согнуты, 0 — стоит на опоре и отдыхает. hand — рукоять правой руки (см. Climber),
 * posture(b, s) — корпус, y(u) — высота плеч или null: тогда в висе руки прямые, а стоя тело выше на rise; back — на сколько центр тяжести стоящего позади перекладины, м.
 */
export function offFeet(fig, log, { hold, hand, posture: shape, y = null, rise = 0.02, back = 0, bar, stand, free, rhythm, depth = 1, times = 2, levels, gear, grips = '' }) {
  let legs;
  const C = new Climber(fig, { hold, hands: { r: hand }, posture: shape, feet: (b, { u }) => legs(u), keep: (b, { u }) => b.com().z + back * (1 - u) }), { b } = C, dur = holdTime(rhythm);
  legs = legOff(b, { stand, free });
  const rest = { u: 1, a: 0 };
  C.begin(rest, hand.p.y);
  let low = null;
  if (!y) low = C.hang(rest, 4);
  const S = (u, a = 0) => ({ u, a, y: y ? y(u) : lerp(low + rise, low, u) });
  let least = Infinity;
  const tight = bar ? closest(bar) : null;
  for (let i = 0; i <= 10; i++) {
    const u = 1 - i / 10, e = C.put(S(u), i ? 4 : 8, 60);
    if (i % 2 === 0) log(`${u.toFixed(1)}: ошибка ${e.toFixed(1)}, ${C.text()}, колено ${legs.knee.toFixed(0)}°${legs.miss > 0.5 ? `, НОГА НЕ ДОСТАЁТ ${legs.miss.toFixed(0)} мм` : ''}, стопа над опорой ${(legs.low() * 1000).toFixed(1)} мм`);
  }
  for (let i = 0; i <= 10; i++) C.put(S(i / 10), 3, 60);
  const res = cycle(b, log, {
    rhythm, levels, gear: () => gear, grips,
    pose: (u, t) => { C.put(S(u, u > 0.999 ? depth * breath(t, dur, times) : 0)); least = Math.min(least, legs.low()); tight?.add(b, t); return { at: C.at() }; },
  });
  log(`ниже всего стопа относительно опоры: ${(least * 1000).toFixed(1)} мм`);
  if (bar) { C.put(S(1), 3, 40); const c = chin(b, bar); log(`держим: подбородок выше перекладины на ${cm(c.up)} см, вдоль z ${cm(c.z)}, от тела до перекладины ${cm(c.gap)}; ${tight.text()}`); }
  return res;
}

/** Подтягивание на одной руке: высоту виса задаёт правая рука, левая уже согнута — она держится ниже. */
export class OneArm extends Climber {
  begin(s, height) {
    super.begin(s, height);
    this.b.aim('l', { u: V(0.35, -0.5, 0.75).normalize(), m: V(0, 0, -1), bend: 110, twist: 0 });
  }
  hang(s, straight, times) {
    this.sides = ['r'];
    super.hang(s, straight, times);
    this.sides = SIDES;
    // левая кисть сначала только поворачивается ладонью куда нужно, потом берётся за рукоять по направлению: иначе предплечье выкручивается
    const l = this.hands.l;
    for (const q of [0, 0.02, 0.1, 0.3, 1]) { this.hands.l = { ...l, tight: (l.tight ?? 57) * q, look: lerp(40, l.look ?? 6, q) }; this.arms(s, 200); }
    this.hands.l = l;
    return this.mid().y;
  }
  /** Левая кисть внизу у предела поворота: подбору нужно больше шагов. */
  put(s, times = 3, iters = 90) { return super.put(s, times, iters); }
}
/** Куда поставить тело вдоль z: центр тяжести под перекладиной, а если верх груди упёрся в неё — ровно до касания. room — на каком расстоянии касание начинает сказываться, м. */
export function toChest(b, y, { r = 0.0155, room = 0.012 } = {}) {
  const P = b.surface(b.patch('chest', /^(spine|clavicle)/, (p, n) => n[2] > 0 && Math.abs(p[0]) < 0.14)), R = r + 0.001, c = b.com().z;
  let z = -Infinity;
  for (let i = 0; i < P.length; i += 3) { const d = P[i + 1] - y; if (Math.abs(d) < R) z = Math.max(z, P[i + 2] + Math.sqrt(R * R - d * d)); }
  const d = Math.max(-1, Math.min(1, (z - c) / room));
  return z === -Infinity ? c : z > c + room ? z : c + (room * (d + 1) ** 2) / 4;
}

/** Кулак на мягком: полотенце ложится в нём то вдоль предплечья, то поперёк. Возвращает хват для любого наклона рукояти в ладони между крайними из slants, °. */
export function softFist(fig, r, slants) {
  const list = slants.map((slant) => ({ ...gripFor(fig, r, slant), slant }));
  return (a) => {
    const i = Math.max(0, Math.min(list.length - 2, list.findIndex((g, n) => n && a <= g.slant) - 1)), p = list[i], q = list[i + 1], k = Math.min(1, Math.max(0, (a - p.slant) / (q.slant - p.slant)));
    const grip = Object.fromEntries(Object.keys(p.grip).map((n) => [n, Object.fromEntries([...new Set([...Object.keys(p.grip[n]), ...Object.keys(q.grip[n] ?? {})])].map((d) => [d, lerp(p.grip[n][d] ?? 0, q.grip[n]?.[d] ?? 0, k)]))]));
    return { slant: lerp(p.slant, q.slant, k), offset: p.offset.map((v, j) => lerp(v, q.offset[j], k)), grip };
  };
}

/**
 * Подтягивания, где кисти стоят несимметрично, а тело поднимается то справа, то слева от них: x от −1 до 1, k = |x| — доля пути вверх. От reps (lib/pullups2.mjs) отличается тем, что тело не отражается: руки остаются на своих местах.
 * state(x) — состояние для Climber; top — на сколько середина плеч наверху ниже рукоятей; check(b) — что написать в журнал о крайних положениях. rhythm — course({ x: 1 }, …).
 */
export function eachSide(C, log, { state, top, rhythm, levels, gear, straight = 5, grips = '', check = () => '' }) {
  const { b } = C, H = C.hands.r.p.y;
  C.begin(state(0), H);
  const low = C.hang(state(0), straight), S = (x) => ({ y: lerp(low, H - top, Math.abs(x)), ...state(x) });
  log(`вис: ${C.text()}`);
  const walk = (from, to, name, n = 14) => { for (let i = 1; i <= n; i++) C.put(S(lerp(from, to, i / n)), 3, 50); const e = C.put(S(to), 5, 80); if (name) log(`${name}: ошибка ${e.toFixed(1)}, ${C.text()}${check(b)}`); };
  walk(0, 1, 'справа от перекладины');
  const bent = (b.arm.r.elbow + b.arm.l.elbow) / 2, even = (x) => Math.sign(x) * byElbow(Math.abs(x), straight, bent);
  walk(1, 0); walk(0, -1, 'слева от перекладины'); walk(-1, 0, 'снова вис'); walk(0, rhythm.at(0).x);
  return cycle(b, log, { rhythm, levels, gear: () => gear, grips, pose: (_, t) => { C.put(S(even(rhythm.at(t).x))); return { at: C.at() }; } });
}
/** Сколько от головы, шеи и корпуса до перекладины, которая идёт вдоль человека, м. */
export const beside = (b, y, r = 0.0155) => { const { gap, where } = toLine(b.surface(b.patch('beside', /^(pelvis|spine|scapula|clavicle|neck|head)/)), V(0, y, -0.6), V(0, y, 0.6)); return { gap: gap - r, where }; };
