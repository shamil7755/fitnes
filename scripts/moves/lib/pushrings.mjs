// Упоры и отжимания на кольцах, петлях и брусьях: у каждой руки своя рукоять, центр тяжести — между ними.
// Рукоять на подвесе ходит вокруг своего крепления, поэтому стропа всегда натянута и не растягивается.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo, flip, other, sign, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { posture } from './muscleup.mjs';
import { Prone, ahead } from './pushfloor.mjs';
import { root } from './solve.mjs';

/**
 * Подвес: стропы перекинуты через перекладину на высоте bar (z), каждая — в half от середины; hang — на какой высоте рукоять, когда стропа отвесна.
 * spot(сторона, { x, dz, yaw, tilt }) → { p, axis, up }: x — рукоять от середины наружу, dz — вперёд от перекладины, yaw — на сколько ° большой палец повёрнут наружу (0 — вперёд);
 * axis — от большого пальца к мизинцу, поперёк стропы. top — сколько от рукояти до верха кольца или треугольника лямок: там начинается сама стропа.
 * tilt — на сколько ° этот верх отклонён от прямой к креплению, наружу от тела (минус — внутрь), lift — в сторону большого пальца: стропа лежит на руке и проходит мимо неё, а не сквозь; длина стропы при этом та же.
 * Те же bar, half и z — у снарядов dipringpair и swingstraps, [tilt, lift] для них — tracks.sway.
 */
export function suspension({ bar, half, hang, z = 0, top = 0.2 }) {
  const len = bar - hang;
  return {
    bar, half, hang, z, len, top,
    spot(s, { x, dz = 0, yaw = 0, tilt = 0, lift = 0 }) {
      const k = sign(s), A = V(k * half, bar, z), p = V(k * x, bar - Math.sqrt(len ** 2 - (x - half) ** 2 - dz ** 2), z + dz), thumb = V(k * Math.sin(rad(yaw)), 0, Math.cos(rad(yaw)));
      let up, axis;
      for (let i = 0; i < (tilt || lift ? 8 : 1); i++) {
        up = A.clone().sub(p).normalize(); axis = thumb.clone().addScaledVector(up, -thumb.dot(up)).normalize();
        if (tilt || lift) { const T = leaned(s, axis, up, tilt, lift).multiplyScalar(top), w = A.clone().sub(p).sub(T); p.y = bar - Math.sqrt((len - top) ** 2 - w.x ** 2 - w.z ** 2) - T.y; }
      }
      return { p, up, axis: axis.negate() };
    },
    /** На сколько мм рукоять в точке p дальше от крепления, чем длина стропы. */
    slack: (s, p) => (V(sign(s) * half, bar, z).distanceTo(p) - len) * 1000,
  };
}
/** Куда смотрит верх кольца: от стропы up он отклонён на tilt ° от тела и на lift ° к большому пальцу (thumb — направление рукояти к нему). */
const leaned = (s, thumb, up, tilt, lift = 0) => up.clone().addScaledVector(thumb.clone().cross(up), -sign(s) * Math.tan(rad(tilt))).addScaledVector(thumb, Math.tan(rad(lift))).normalize();

/**
 * При каких наклонах верха кольца { R, r } или треугольника лямок { yoke, half } рука не проходит сквозь них и сквозь стропу: [[от, до], …], °; плюс — наружу.
 * near — на столько мм кольцу можно вдавиться в руку.
 */
export function room(b, s, { p, axis, up }, { R = 0, r = 0.007, yoke = 2 * R, half = 0.071, long = 1, part = 'forearm|radius|upper_arm', lift = 0 }, near = 2) {
  const { P } = b.fig.surface(b.world(), b.patch(`by_${s}_${part}`, new RegExp(`^(${part})(?!.*_${other(s)}$)`))), thumb = axis.clone().negate(), out = thumb.clone().cross(up).multiplyScalar(-sign(s)), v = V(0, 0, 0), skin = [];
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(p); const h = v.dot(up); if (h > 0.03 && h < 0.6) skin.push([v.dot(thumb), v.dot(out), h]); }
  const seg = (x, y, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, t = Math.min(1, Math.max(0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - x1 - t * dx, y - y1 - t * dy); };
  const free = (tilt) => {
    const D = [Math.tan(rad(lift)), Math.tan(rad(tilt)), 1], g = Math.hypot(...D), tf = (D[0] / g) * yoke, tn = (D[1] / g) * yoke, th = yoke / g, c = Math.cos(rad(tilt)), q = Math.sin(rad(tilt));
    let m = Infinity;
    for (const [f, n, h] of skin) {
      const e = h * c + n * q, w = -h * q + n * c, flat = R ? Math.hypot(f, e - R) - R : Math.min(seg(f, e, half, 0, tf, yoke), seg(f, e, -half, 0, tf, yoke));
      m = Math.min(m, Math.hypot(flat, w) - r);
      if (h > th) { const k = 1 - (h - th) / (long - th); m = Math.min(m, Math.hypot(Math.max(0, Math.abs(f - tf * k) - 0.016), n - tn * k) - 0.004); }
    }
    return m * 1000;
  };
  const list = [];
  for (let a = -30; a <= 30; a++) if (free(a) >= -near) { if (list.at(-1)?.[1] === a - 1) list.at(-1)[1] = a; else list.push([a, a]); }
  return list;
}
/** Обе рукояти подвеса с поправками: way — { x, dz, yaw } для обеих, off — { r, l } из drift(). */
export const pair = (rig, way, off) => ({ sway: way.tilt === undefined ? undefined : [Math.round(way.tilt * 100) / 100], ...Object.fromEntries(SIDES.map((s) => { const o = off?.[s] ?? { x: 0, dz: 0, yaw: 0 }; return [s, rig.spot(s, { x: way.x + o.x, dz: (way.dz ?? 0) + o.dz, yaw: (way.yaw ?? 0) + o.yaw, tilt: way.tilt ?? 0 })]; })) });
/** Что записать в кадр: где рукояти и насколько отклонены кольца. */
const framed = (S) => ({ at: { r: S.r.p, l: S.l.p }, tracks: S.sway ? { sway: S.sway } : undefined });
/** Насколько отклонять кольца, чтобы они проходили мимо рук: по всему ходу. */
export const rooms = (b, loop, set) => (loop ? `\n     тело не задевает кольцо, лямки и стропу при наклоне: ${[0, 0.25, 0.5, 0.75, 1].map((u) => { const S = set(u); return `${u}: ${room(b, 'r', S.r, loop).map((a) => a.join('…')).join(' и ')}°`; }).join(', ')}` : '');
/** Неподвижные рукояти — брусья: правая в точке p, направление axis. */
export const still = (p, axis = V(0, 0, -1)) => ({ r: { p, axis }, l: { p: flip(p), axis: flip(axis) } });

/** Спокойные поправки: кольца чуть гуляют под кистями, каждое по-своему, и к концу повтора возвращаются. waves — волн за повтор, size — размах. */
export function drift(t, total, { waves = 2, size = 1 } = {}) {
  const w = (n, a) => size * Math.sin((2 * Math.PI * n * t) / total + a);
  const one = (a) => ({ x: 0.0025 * w(waves, a) + 0.0015 * w(waves + 1, a + 2), dz: 0.005 * w(waves, a + 1.4) + 0.003 * w(waves + 1, a + 0.5), yaw: 1.6 * w(waves, a + 2.6) + 1.2 * w(waves + 1, a + 4) });
  return { r: one(0.3), l: one(2.5) };
}

/** Середина плечевого пояса: от лопаток она не зависит. */
export function chest(b) {
  const i = b.id('spine_05');
  if (!b._chest) { const rest = b.fig.pose({}).world; b._chest = b.fig.joint(rest, 'upper_arm_r').setX(0).applyMatrix4(rest[i].clone().invert()); }
  return b._chest.clone().applyMatrix4(b.world()[i]);
}
const middle = (S) => S.r.p.clone().add(S.l.p).multiplyScalar(0.5);

/**
 * Руки берутся за рукояти spots, тело встаёт центром тяжести между ними (over — вперёд от них, м; null — тело стоит, где поставлено).
 * pole — куда смотрит правый локоть; wrist — наклон кисти; inside — на сколько запястье ближе к телу, чем рукоять, м;
 * straight — вместо высоты тела задан сгиб локтей, °; legs — поставить ноги заново, когда тело сдвинулось.
 */
export function onHands(b, { spots, pole, wrist = -30, inside = null, over = 0, straight, legs, lim = [-75, 25], hold = 160 }, { times = 2, iters = 25 } = {}) {
  let error = 0;
  const arms = () => {
    let d = 0;
    error = 0;
    for (const s of SIDES) {
      const { p, axis } = spots[s], po = s === 'r' ? pole : flip(pole), k = sign(s), q = p.clone();
      const r = b.reach(s, (h, [e = 0]) => [at(h.hold, q.setY(p.y + e), 3000), along(h.dir, axis), elbowTo(h, po, hold), inside === null ? 0 : (k * (p.x - h.wrist.x) - inside) * 150, straight === undefined ? 0 : (h.a.elbow - straight) * 3], { extra: straight === undefined ? [] : [[0, -0.4, 0.4]], wrist, iters, lim: { hand: lim } });
      error = Math.max(error, r.error); d += (r.extra[0] ?? 0) / 2;
    }
    if (straight !== undefined) b.shift.y -= d;
  };
  for (let i = 0; i < times; i++) {
    legs?.(); arms();
    if (over !== null) { const c = b.com(), m = middle(spots); b.shift.x += m.x - c.x; b.shift.z += m.z + over - c.z; }
  }
  legs?.(); arms();
  return error;
}
/** Руки, опущенные вдоль тела: начало подбора. */
const hangArms = (b) => b.setArms({ flexion: -4, abduction: 12, rotation: 0, elbow: 10, supination: -90, hand: -30 });
export const tell = (b) => ['r', 'l'].map((s) => { const h = b.hand(s), u = h.elbow.clone().sub(h.shoulder), f = h.elbow.clone().sub(h.wrist), k = sign(s); return `${s}: плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)} (в стороны ${(Math.atan2(k * u.x, -u.z) * 57.3).toFixed(0)}°, предплечье от отвеса ${(Math.atan2(k * f.x, f.y) * 57.3).toFixed(0)}° наружу, ${(Math.atan2(-f.z, f.y) * 57.3).toFixed(0)}° назад), ${Body.prototype.text.call(b, s)}`; }).join('\n     ');

/**
 * Отжимание в упоре: ноги в воздухе. spots(u, t) → { r, l } — рукояти, pose(u) — поза для posture() из muscleup.mjs, straight — сгиб локтей вверху, °;
 * drop — на сколько внизу плечевой сустав ниже локтя, м (минус — выше). pole, wrist и inside — числа или функции от u.
 * hips(u) — где таз вдоль z, если часть веса несут ноги (иначе центр тяжести — между рукоятями); legs(тело, u) — поставить ноги.
 */
export function dipOn(fig, log, { hold, spots, pose, pole, wrist = -30, inside = null, over = 0, hips = null, straight = 9, drop = -0.005, legs, loop, rhythm, levels, gear }) {
  const b = new Body(fig, hold), get = (v, u) => (typeof v === 'function' ? v(u) : v);
  const set = (u, t, y, o, more = {}) => {
    const S = spots(u, t);
    posture(b, pose(u));
    b.shift.y += middle(S).y + y - chest(b).y;
    if (hips) b.shift.z += hips(u) - b.hips().z;
    return { S, error: onHands(b, { spots: S, pole: get(pole, u), wrist: get(wrist, u), inside: get(inside, u), over: hips ? null : get(over, u), legs: legs && (() => legs(b, u)), ...more }, o) };
  };
  hangArms(b);
  let high = 0.56, r;
  for (let i = 0; i < 6; i++) { r = set(1, 0, high, { times: 2, iters: 90 }, { straight }); high = chest(b).y - middle(r.S).y; }
  log(`верх: плечевой пояс над рукоятями ${cm(high)} см, ошибка ${r.error.toFixed(1)}, рукояти ${xyz(r.S.r.p)}; таз ${xyz(b.hips())}, стопа ${xyz(b.joint('foot_r'))}\n     ${tell(b)}`);
  let low = high - 0.28;
  for (let i = 1; i <= 12; i++) set(1 - i / 12, 0, lerp(high, low, i / 12), { times: 2, iters: 60 });
  for (let i = 0; i < 12; i++) { r = set(0, 0, low, { times: 2, iters: 60 }); const h = b.hand('r'); low += (h.elbow.y - drop - h.shoulder.y) * 0.6; }
  log(`низ: плечевой пояс над рукоятями ${cm(low)} см, ошибка ${r.error.toFixed(1)}, рукояти ${xyz(r.S.r.p)}; таз ${xyz(b.hips())}, стопа ${xyz(b.joint('foot_r'))}\n     ${tell(b)}`);
  if (loop) { log(rooms(b, loop, (u) => set(u, 0, lerp(low, high, u), { times: 3, iters: 60 }).S)); for (let i = 11; i >= 0; i--) set(i / 12, 0, lerp(low, high, i / 12), { times: 2, iters: 40 }); }
  if (rhythm.u(0) > 0.5) for (let i = 1; i <= 12; i++) set(i / 12, 0, lerp(low, high, i / 12), { times: 2, iters: 40 });
  return cycle(b, log, { rhythm, levels, gear, grips: 'rl', pose: (u, t) => framed(set(u, t, lerp(low, high, u)).S) });
}

const ease = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (6 * t - 15) + 10); };
/** Где растущая функция проходит через ноль между a и c: и там, где она упирается в предел и стоит. */
const cross = (f, a, c) => { for (let i = 0; i < 28; i++) { const m = (a + c) / 2; if (f(m) > 0) c = m; else a = m; } f((a + c) / 2); return (a + c) / 2; };

/**
 * Удержание упора: с пола на согнутых руках — наверх, на прямые; пауза с дыханием; обратно на пол.
 * spots(u, t), pose(u, t) — как у dipOn, u = 0 — стоит на полу, 1 — висит на прямых руках (ноги здесь ставятся сами). feet — { x, yaw } стоп на полу, z — на сколько их середина
 * впереди рукоятей, м. bend — сгиб коленей, когда человек стоит. Пятки поднимаются, и на носке rise[0] ° стопа плавно сходит с пола; наверху ноги прямые, носки вытянуты на rise[1] °,
 * air — { x, z }: где стопа наверху — от середины наружу и на сколько впереди таза (если бы стояла целиком).
 */
export function holdOn(fig, log, { hold, spots, pose, pole, wrist = -30, inside = null, straight = 6, feet = { x: 0.075, yaw: 7, z: 0.05 }, bend = 16, rise = [18, 42], air = { x: 0.055, z: 0.04 }, loop, rhythm, levels, gear }) {
  const b = new Body(fig, hold), get = (v, u) => (typeof v === 'function' ? v(u) : v), z0 = middle(spots(0, 0)).z + feet.z - b.arch({ z: 0, yaw: feet.yaw });
  let last = 0, heel = 0, leave = Infinity, lag = 1, from = 0, low = 0, high = 0; // from — высота таза, когда носки сходят с пола
  const y = (u) => lerp(low, high, u), knee = (u) => lerp(bend, 3, ease(u / 0.4));
  /** Стопы стоят на опоре высотой up: колени согнуты на заданный угол, остальное добирают пятки. */
  const stand = (o, want, up = 0) => {
    const put = (h) => b.step('r', { ...o, y: up, heel: h }).knee - want;
    heel = put(0) > 0 ? 0 : cross(put, 0, 75);
  };
  const legs = (u) => {
    const r = u > leave ? Math.max(0, b.hips().y - from) : 0, up = r > 0 ? (r * r) / (r + 2 * lag) : 0, k = leave < 1 ? ease((u - leave) / (1 - leave)) : 0; // носки отстают от тела: оно успевает уйти на 2·lag
    stand({ x: lerp(feet.x, air.x, k), yaw: lerp(feet.yaw, 3, k), z: lerp(z0, b.hips().z + air.z, k) }, knee(u), up);
    if (up > 0 && b.leg.r.toes.quat) b.leg.r.toes.quat.slerp(b.rig.compose(b.id('toes_r'), { extension: -8 }), ease(up / 0.05));
    b.mirror('r', ['leg']);
  };
  const set = (u, t, o, more = {}) => {
    const S = spots(u, t), put = () => { posture(b, pose(u, t)); b.shift.y += y(u) - chest(b).y; };
    put();
    last = onHands(b, { spots: S, pole: get(pole, u), wrist: get(wrist, u), inside: get(inside, u), over: feet.z * (1 - ease(u / 0.8)), legs: () => { put(); legs(u); }, ...more }, o);
    return S;
  };
  hangArms(b);
  // наверху: прямые руки, ноги в воздухе
  high = middle(spots(1, 0)).y + 0.56;
  posture(b, pose(1, 0)); b.shift.y += high - chest(b).y;
  for (let i = 0; i < 6; i++) { last = onHands(b, { spots: spots(1, 0), pole: get(pole, 1), wrist: get(wrist, 1), inside: get(inside, 1), straight }, { times: 2, iters: 90 }); high = chest(b).y; }
  // внизу: стопы целиком на полу, колени согнуты на bend
  low = high - 0.24;
  for (let i = 1; i <= 8; i++) { const top = high; low = lerp(top, top - 0.24, i / 8); set(0.6 - 0.6 * i / 8, 0, { times: 2, iters: 60 }); }
  for (let i = 0; i < 8; i++) { set(0, 0, { times: 3, iters: 60 }); low = root((v) => { b.shift.y += v - chest(b).y; return b.step('r', { ...feet, z: z0 }).knee - bend; }, low, low - 0.005, 1e-5); }
  set(0, 0, { times: 3, iters: 60 });
  log(`пол: плечевой пояс ${cm(low)} см, голеностопы z ${cm(z0)}, ошибка ${last.toFixed(1)}\n     ${tell(b)}`);
  // стопа сходит с пола, когда пятка поднялась на rise[0]; наверху носки вытянуты на rise[1]
  let u1 = 0;
  while (u1 < 0.8) { set(u1, 0, { times: 2, iters: 25 }); if (heel >= rise[0]) break; u1 += 0.01; }
  from = b.hips().y;
  for (let u = u1; u < 1; u += 0.05) set(u, 0, { times: 2, iters: 30 });
  set(1, 0, { times: 3, iters: 60 });
  const end = cross((h) => b.step('r', { x: air.x, yaw: 3, z: b.hips().z + air.z, y: h, heel: rise[1] }).knee - knee(1), 0, 0.5), whole = b.hips().y - from;
  if (end <= 0 || end > whole - 0.02) throw new Error(`носки наверху на ${cm(end)} см, а таз поднялся после отрыва на ${cm(whole)} см`);
  leave = u1; lag = (whole * whole / end - whole) / 2;
  const foot = b.patch('foot', /^(foot|toes)_r/), up = V(0, 1, 0), seen = [];
  for (let i = 20; i >= 0; i--) { set(i / 20, 0, { times: 2, iters: 40 }); if (i === 20) log(`упор: плечевой пояс ${cm(high)} см, ошибка ${last.toFixed(1)}, таз ${xyz(b.hips())}, стопа ${xyz(b.joint('foot_r'))}\n     ${tell(b)}`); if (i % 2 === 0) seen.unshift(`${(i / 20).toFixed(1)}: пятка ${heel.toFixed(0)}°, стопа над полом ${(b.gap(foot, up, 0) * 1000).toFixed(0)} мм`); }
  log(`отрыв при ${u1.toFixed(2)} хода, носки отстают на ${cm(2 * lag)} см; ${seen.join('; ')}`);
  if (loop) { log(rooms(b, loop, (u) => set(u, 0, { times: 3, iters: 60 }))); for (let i = 19; i >= 0; i--) set(i / 20, 0, { times: 2, iters: 30 }); }
  if (rhythm.u(0) > 0.5) for (let i = 1; i <= 20; i++) set(i / 20, 0, { times: 2, iters: 30 });
  return cycle(b, log, { rhythm, levels, gear, grips: 'rl', pose: (u, t) => framed(set(u, t)) });
}

/**
 * Удержание у перекладины со стопами на полу: из свободной стойки — на прямые руки; пауза с дыханием; обратно. Стопы не сдвигаются.
 * P — правая рукоять (высота подбирается сама: чтобы внизу руки были прямы, а стопы стояли целиком), feet — { x, z, yaw }; knee — [в покое, в упоре] сгиб коленей, °;
 * turn — с какого поворота предплечья начинать; pose(u, t) — как у dipOn, без ног; hips — [в покое, в упоре], на сколько таз впереди голеностопов, м; thigh — сколько воздуха между бёдрами и перекладиной радиуса r в упоре, м.
 */
export function standHold(fig, log, { hold, P, r, pose, pole, wrist = -30, straight = 6, turn = -145, feet, knee, hips, thigh = 0.002, lim = [-75, 25], rhythm, levels, gear }) {
  const b = new Body(fig, hold), axis = V(-1, 0, 0), front = b.patch('thighs', /^(thigh|pelvis)/, (p, n) => n[2] > 0.3);
  b.setArms({ flexion: 0, abduction: 12, rotation: 0, elbow: 12, supination: turn, hand: wrist });
  let error = 0, ahead1 = hips[1];
  const bar = P.clone();
  const legs = (u, t) => { // таз на такой высоте, чтобы колени были согнуты на knee
    const z = lerp(hips[0], ahead1, u), want = lerp(knee[0], knee[1], u);
    posture(b, pose(u, t));
    const put = (y) => { b.hipsAt(V(0, y, feet.z + z)); return want - b.step('r', feet).knee; };
    cross(put, 0.7, 0.9);
    b.mirror('r', ['leg']);
  };
  const arms = (u, iters, more) => {
    const q = bar.clone();
    const e = b.reach('r', (h, [d = 0]) => [at(h.hold, q.setY(bar.y + d), 3000), along(h.dir, axis), elbowTo(h, typeof pole === 'function' ? pole(u) : pole, 160), more ? (h.a.elbow - straight) * 3 : 0], { extra: more ? [[0, -0.3, 0.3]] : [], wrist, iters, lim: { hand: lim } });
    b.mirror('r', ['arm']); error = e.error;
    return e.extra[0] ?? 0;
  };
  const near = () => { const S = b.surface(front); let m = Infinity; for (let i = 0; i < S.length; i += 3) if (Math.abs(S[i]) < 0.2) { const d = Math.hypot(S[i + 1] - bar.y, S[i + 2] - bar.z); if (S[i + 2] < bar.z + r && d < m) m = d; } return m - r; };
  for (let i = 0; i < 8; i++) { legs(1, 0); bar.y += arms(1, 120, true); ahead1 += near() - thigh; }
  bar.y = Math.round(bar.y * 1000) / 1000;
  const set = (u, t, iters) => { legs(u, t); arms(u, iters); };
  for (let i = 0; i < 3; i++) set(1, 0, 90);
  log(`упор: перекладина ${cm(bar.y)} см от пола, z ${cm(bar.z)}, до бёдер ${(near() * 1000).toFixed(0)} мм, таз ${xyz(b.hips())}, центр тяжести z ${cm(b.com().z)}, плечевой пояс ${xyz(chest(b))}, ошибка ${error.toFixed(1)}\n     ${tell(b)}`);
  for (let i = 19; i >= 0; i--) set(i / 20, 0, 50);
  for (let i = 0; i < 3; i++) set(0, 0, 90);
  log(`стойка: таз ${xyz(b.hips())}, до бёдер ${(near() * 1000).toFixed(0)} мм, центр тяжести z ${cm(b.com().z)}, плечевой пояс ${xyz(chest(b))}, ошибка ${error.toFixed(1)}\n     ${tell(b)}`);
  for (let i = 1; i <= 20; i++) set(i / 20, 0, 40);
  return cycle(b, log, { rhythm, levels, gear: () => gear(bar), pose: (u, t) => { set(u, t, 25); return { at: { r: bar } }; } });
}
/** Дыхание в удержании: 0 — выдох, 1 — вдох; dur — сколько длится пауза, n — вдохов за неё. */
export const breath = (t, dur, n = 1) => (t < dur ? (1 - Math.cos((2 * Math.PI * n * t) / dur)) / 2 : 0);

/**
 * Отжимание лёжа на подвесе: тело — прямая линия на носках (Prone из pushfloor.mjs, голова к +z), грудь опускается между рукоятями, пока плечи не станут вровень с локтями.
 * rig(z) — подвес, если плечевой пояс вверху стоит в z; way(u) → { x, dz, yaw } рукоятей; phi — [внизу, вверху] угол подошв к полу.
 */
export function pressOn(fig, log, { hold, rig, way, off, pole, wrist = -12, straight = 7, drop = 0, blades = [-13, 8], lift = -4, phi = [58, 66], neck, line = 1.5, feet = { x: 0.085 }, loop, rhythm, levels, gear }) {
  const b = new Prone(fig, { feet, floor: 0, lift, neck }).grasp(hold), get = (v, u) => (typeof v === 'function' ? v(u) : v);
  b.setArms({ flexion: 80, abduction: 5, rotation: 0, elbow: 10, supination: -90, hand: -10 });
  let high = 0.69, R = rig(1.27);
  const hang = R.hang, tops = [0, 0];
  const body = (y, u) => { b.blades(lerp(...blades, u)); b.lay({ at: V(0, y, lerp(...tops, u)), line }); };
  const arms = (u, t, o, more) => { const S = pair(R, get(way, u), off?.(t)); return { S, error: onHands(b, { spots: S, pole: get(pole, u), wrist: get(wrist, u), over: null, lim: [-60, 40], ...more }, o) }; };
  let r;
  for (let i = 0; i < 8; i++) { // верх: руки выпрямлены, носки под углом phi
    b.blades(blades[1]); tops[1] = ahead(b, high, phi[1]); R = rig(tops[1]);
    body(high, 1);
    const was = b.shift.y;
    r = arms(1, 0, { times: 1, iters: 90 }, { straight });
    high += b.shift.y - was;
  }
  body(high, 1); r = arms(1, 0, { times: 1, iters: 90 });
  log(`верх: ошибка ${r.error.toFixed(1)}, рукояти ${xyz(r.S.r.p)}, подошвы ${b.phi.r.toFixed(0)}°, плечевой пояс ${xyz(b.chest())}\n     ${tell(b)}`);
  let low = hang + 0.32;
  b.blades(blades[0]); tops[0] = ahead(b, low, phi[0]);
  for (let i = 1; i <= 12; i++) { body(lerp(high, low, i / 12), 1 - i / 12); arms(1 - i / 12, 0, { times: 1, iters: 60 }); }
  for (let i = 0; i < 12; i++) { body(low, 0); r = arms(0, 0, { times: 1, iters: 60 }); const h = b.hand('r'); low += (h.elbow.y - drop - h.shoulder.y) * 0.6; b.blades(blades[0]); tops[0] = ahead(b, low, phi[0]); }
  body(low, 0); r = arms(0, 0, { times: 1, iters: 60 });
  log(`низ: ошибка ${r.error.toFixed(1)}, рукояти ${xyz(r.S.r.p)}, подошвы ${b.phi.r.toFixed(0)}°, плечевой пояс ${xyz(b.chest())}, до пола грудь ${cm(b.gapOf())}, лицо ${cm(b.gapOf('face'))} см\n     ${tell(b)}`);
  const go = (u, t, iters) => { body(lerp(low, high, u), u); return arms(u, t, { times: 1, iters }).S; };
  if (loop) { log(rooms(b, loop, (u) => go(u, 0, 90))); for (let i = 11; i >= 0; i--) go(i / 12, 0, 40); }
  if (rhythm.u(0) > 0.5) for (let i = 1; i <= 12; i++) go(i / 12, 0, 40);
  return cycle(b, log, { rhythm, levels, gear: () => gear(R, b), grips: 'rl', pose: (u, t) => framed(go(u, t, 25)) });
}
export { THREE, V, lerp, rad };
