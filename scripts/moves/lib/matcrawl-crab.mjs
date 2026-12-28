// «Краб» на месте: лицом вверх, ладони позади, стопы целиком на полу. Удержание, мах прямой ногой, касание рукой противоположной ноги.
// Голова к −z, стопы к +z, правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import { V, lerp, rad } from './kit.mjs';
import { SIDES, X, Y, flip, spin, xyz } from './body.mjs';
import { armTo } from './flow-limbs.mjs';
import { root } from './solve.mjs';
import { BREATHING } from './breath-air.mjs';
import { MAT, clock, ease, film, mirrored, palm, placed } from './pushfloor.mjs';
import { air } from './matplank.mjs';
import { Crawler, THIGH, bones, flat, flats, own, ownQ, palms, settle } from './matcrawl.mjs';

/** Корпус «краба»: таз чуть ниже линии от плеч до колен, шея продолжает спину. */
export const CRAB = { hip: 0.44, spine: [0, 0, 0, -1, -1], neck: [5, 6, 6], blades: -8, lift: -5 };
export const CRABBY = { gluteal: 1, hamstring: 0.5, triceps: 0.5, deltoid_posterior: 0.5, deltoid_lateral: 0.4 };
const BACK = V(-0.35, 0, -1);
/** Прямые руки позади: пальцы к стопам, локти назад. */
export const crabArms = (b, H, more = {}) => palms(b, H, { x: 0.23, how: { straight: BACK, bent: BACK }, bend: 7, tilt: -4, ...more });

const STAND = { k: 0, hold: 1 };
/** Поза на четырёх опорах: ладони в z = 0, голеностопы в z = foot. Возвращает { b, H, body(o, sides, free) — корпус и стоящие руки, legs(sides), text() }. */
export function crabOn(fig, log, { hand = 0.23, foot = 0.88, x = 0.125, yaw = 6, bend = 7 } = {}) {
  const H = palm(fig, log, 14), b = new Crawler(fig, { hand: H }), arm = crabArms(b, H, { x: hand, bend }), leg = flats(b, { x, z: foot, yaw });
  let last;
  b.pitch = -76;
  const body = (o, sides = SIDES, free = ['y', 'pr', 'pl']) => { last = settle(b, { ...CRAB, at: V(0, 0.55, 0), ...o }, { free, start: last?.length === free.length ? last : undefined, arms: (s) => (sides.includes(s) ? arm(s, STAND) : null) }); };
  const legs = (sides = SIDES) => sides.map((s) => leg(s, STAND));
  const text = () => `плечи ${xyz(b.chest())}, таз ${xyz(b.hips())}, наклон ${b.pitch.toFixed(0)}°, локти ${SIDES.map((s) => `${b.info[s]?.bend.toFixed(0)}${b.info[s]?.miss > 0.5 ? ` НЕ ДОСТАЁТ ${b.info[s].miss.toFixed(0)}` : ''}`).join(' ')}, колени ${SIDES.map((s) => `${b.info.legs[s]?.knee.toFixed(0)}${b.info.legs[s]?.miss > 0.5 ? ` НЕ ДОСТАЁТ ${b.info.legs[s].miss.toFixed(0)}` : ''}`).join(' ')}`;
  return { b, H, arm, leg, body, legs, text, spot: placed(H, hand, 0) };
}

/** Удержание: таз на линии плеч и коленей, спокойное дыхание; потом таз опускается на коврик и поднимается снова. */
export function crabHold(fig, log, { top = 0.5, sit = { z: 0.075, spine: [4, 4, 3, 2, 1], neck: [3, 3, 3] }, time = [3.2, 1.8, 0.5, 1.8], levels, mat }) {
  const C = crabOn(fig, log, { foot: 0.92 }), { b } = C, seat = b.patch('ягодицы', /^(pelvis|thigh)/, (p, n) => p[1] > 0.7 && p[1] < 1.05 && n[2] < 0.2), UP = { z: -0.005, spine: CRAB.spine, neck: CRAB.neck }, mix = (a, c, k) => a.map((v, i) => lerp(v, c[i], k));
  let low = 0.1;
  const pose = (u, breath = 0) => {
    C.body({ at: V(0, 0.55, lerp(sit.z, UP.z, u)), hip: lerp(low, top, u) + 0.004 * breath, spine: mix(sit.spine, UP.spine, u).map((v, i) => v - [0, 0.1, 0.3, 0.5, 0.4][i] * breath), neck: mix(sit.neck, UP.neck, u) });
    C.legs();
  };
  pose(1);
  for (const u of [0.8, 0.6, 0.4, 0.2]) pose(u);
  low = root((h) => { low = h; pose(0); return (b.gap(seat, Y, MAT) + 0.005) * 100; }, 0.1, 0.105, 1e-4);
  for (const u of [0, 0.25, 0.5, 0.75, 1]) { pose(u); log(`таз поднят на ${u}: ${C.text()}, ягодицы над ковриком ${(b.gap(seat, Y, MAT) * 100).toFixed(1)} см`); }
  const c = clock([['hold', time[0]], ['down', time[1]], ['touch', time[2]], ['up', time[3]]]), wind = air({ hold: time[0], total: c.total });
  return film(b, log, {
    dur: c.total, phases: c.phases, levels, tracks: (t) => ({ air: wind(t) }), gear: () => [mat, BREATHING],
    pose: (t) => { const k = c.k(t); pose(k.id === 'hold' ? 1 : k.id === 'touch' ? 0 : k.id === 'down' ? 1 - ease(k.x, 0, 1) : ease(k.x, 0, 1), wind(t)[1] ?? 0); },
  });
}

/**
 * Нога этой стороны, стоявшая на полу, поднимается: thigh и shin — углы бедра и голени над горизонтом наверху, °, point — носок оттянут, x — на сколько стопа уходит к середине.
 * Возвращает leg(w): 0 — стоит, 1 — поднята; бедро идёт впереди, голень догоняет.
 */
function lifter({ b, legs }, s, { thigh, shin, point = 0, x: inward = null, lead = [0.85, 0.1] }) {
  legs([s]);
  const SHIN = bones(b.fig, 'leg', s).c.length(), W = b.world(), [h, k, f] = ['thigh_', 'shin_', 'foot_'].map((n) => b.joint(n + s, W)), ang = (p, q) => (Math.atan2(q.y - p.y, q.z - p.z) * 180) / Math.PI, flatOf = (p, q) => Math.hypot(q.y - p.y, q.z - p.z);
  const A0 = ang(h, k), C0 = ang(k, f), T0 = flatOf(h, k), S0 = flatOf(k, f), q0 = b.turn().setFromRotationMatrix(W[b.id('foot_' + s)]), side = f.x, knee = k.clone().sub(h.clone().add(f).multiplyScalar(0.5)).normalize();
  return (w) => {
    if (w <= 0) return legs([s])[0];
    const a = rad(lerp(A0, thigh, ease(w, 0, lead[0]))), c = lerp(C0, shin, ease(w, lead[1], 1)), H = b.joint('thigh_' + s), go = ease(w, 0, 1), x = lerp(side - H.x, inward === null ? 0 : inward, go), T = lerp(T0, THIGH, go), S = lerp(S0, SHIN, go);
    const p = H.clone().add(V(x, T * Math.sin(a) + S * Math.sin(rad(c)), T * Math.cos(a) + S * Math.cos(rad(c)))), q = spin(X, -(c - C0) + point * ease(w, 0.05, 0.9)).multiply(q0);
    return (b.info.legs[s] = b.legTo(s, { p, q, pole: knee.clone().lerp(V(0, Math.cos(a), -Math.sin(a)), ease(w, 0, 0.5)) }));
  };
}
/** Повтор, записанный с момента start: у кадров после конца первой стороны (их n) сторона уже другая. */
const turnHalf = (fig, l, n) => { const turn = (m) => m.map((f) => mirrored(fig, f)), a = l.slice(0, n), z = l.slice(n); return [...a, ...turn(z), ...turn(a), ...z]; };
const whole = (d) => Math.round(d * 15) / 15;

/** Мах прямой ногой вверх: правая нога поднимается, выпрямляясь, до отвесной и возвращается; таз остаётся высоко. Вторая половина повтора — другая нога. */
export function crabKick(fig, log, { hip = 0.46, high = 86, point = 28, sway = 0.02, time = [0.4, 0.8, 0.2, 1], levels, mat }) {
  const C = crabOn(fig, log), { b } = C, start = whole(time[0]) + whole(time[1]);
  C.body({ hip });
  const leg = lifter(C, 'r', { thigh: high, shin: high + 2, point });
  const pose = (w) => { const e = ease(w, 0, 1); C.body({ at: V(sway * e, 0.55, 0), hip: hip + 0.008 * e }); C.legs(['l']); leg(w); };
  for (const w of [0, 0.15, 0.3, 0.5, 0.75, 1]) { pose(w); log(`мах ${w}: ${C.text()}, голеностоп ${xyz(b.joint('foot_r'))}, центр тяжести ${xyz(b.com())}`); }
  const c = clock([['touch', time[0]], ['up', time[1]], ['top', time[2]], ['down', time[3]]], { first: start, half: true });
  return film(b, log, {
    dur: c.total, phases: c.phases, levels, gear: () => [mat], rest: (l) => turnHalf(fig, l, Math.round((c.total - start) * 15)),
    pose: (t) => { const k = c.k(t); pose(k.id === 'touch' ? 0 : k.id === 'top' ? 1 : k.id === 'up' ? k.x : 1 - k.x); },
  });
}

/** Касание: правая ладонь и согнутая левая нога идут навстречу друг другу, ладонь ложится на голень под коленом; таз остаётся высоко. Потом — другая пара. */
export function crabReach(fig, log, { hip = 0.43, sway = 0.035, ahead = 0.03, turn = 22, thigh = 94, shin = 25, at: along = 0.1, time = [0.4, 1, 0.4, 1, 0.2], levels, mat }) {
  const C = crabOn(fig, log, { foot: 0.86 }), { b, H, spot } = C, hand = b.patch('ладонь r', /^(hand|index|middle|ring|little|thumb)\w*_r$/), skin = b.patch('колено l', /^(thigh|shin)(_ease\d)?_l$/), start = whole(time[0]) + whole(time[1]);
  C.body({ hip });
  const leg = lifter(C, 'l', { thigh, shin, point: 15, x: 0, lead: [0.95, 0.05] });
  const body = (u, reach) => { const e = ease(u, 0, 1); C.body({ at: V(sway * e, 0.55, ahead * e), hip, twist: 4 * e, turn: turn * e, side: -8 * e, neck: CRAB.neck.map((v) => v + 4 * e), look: { turn: 8 * e }, blades: { r: lerp(CRAB.blades, 12, e), l: CRAB.blades } }, reach ? ['l'] : SIDES, reach ? ['y', 'pl'] : ['y', 'pr', 'pl']); C.legs(['r']); leg(u); };
  // где лежит ладонь: на голени под коленом, пальцы — поперёк неё, наружу
  body(1, true);
  const W = b.world(), k = b.joint('shin_l', W), f = b.joint('foot_l', W), d = f.clone().sub(k).normalize(), n = V(-0.25, 1, 0).addScaledVector(d, -V(-0.25, 1, 0).dot(d)).normalize(), dir = d.clone().multiplyScalar(0.45).add(V(0.9, 0, 0)); dir.addScaledVector(n, -dir.dot(n)).normalize();
  const q = H.turn(n, dir), END = { p: k.clone().addScaledVector(d, along).addScaledVector(n, 0.05 + H.lift).addScaledVector(dir, -0.085), q }, out = V(-0.75, -0.55, -0.35).normalize(), put = (p, turnTo, pole) => armTo(b, 'r', { p, q: turnTo, pole }, { straight: 2 });
  for (let i = 0; i < 4; i++) {
    put(END.p, END.q, out);
    // самая низкая точка ладони касается самой высокой кожи под ней
    const w = b.world(), P = b.surface(hand, w), T = b.surface(skin, w), m = V(0, 0, 0), box = { a: V(9, 9, 9), c: V(-9, -9, -9) }; let low = Infinity, top = -Infinity;
    for (let j = 0; j < P.length; j += 3) { m.set(P[j], P[j + 1], P[j + 2]); low = Math.min(low, m.dot(n)); box.a.min(m); box.c.max(m); }
    for (let j = 0; j < T.length; j += 3) { m.set(T[j], T[j + 1], T[j + 2]); if (m.x > box.a.x && m.x < box.c.x && m.z > box.a.z && m.z < box.c.z) top = Math.max(top, m.dot(n)); }
    END.p.addScaledVector(n, top - low - 0.003);
  }
  const P0 = spot.p, c1 = V(-0.4, 0.32, 0.1), c2 = END.p.clone().add(V(-0.2, 0.12, -0.12)), path = (v) => { const u = 1 - v; return P0.clone().multiplyScalar(u ** 3).addScaledVector(c1, 3 * u * u * v).addScaledVector(c2, 3 * u * v * v).addScaledVector(END.p, v ** 3); };
  const pose = (u) => {
    if (u <= 0) return body(0, false);
    body(u, true);
    b.info.r = put(path(ease(u, 0.04, 1)), spot.q.clone().slerp(END.q, ease(u, 0.05, 0.9)), BACK.clone().normalize().lerp(out, ease(u, 0, 0.7)));
  };
  for (const u of [0, 0.1, 0.25, 0.5, 0.75, 1]) { pose(u); log(`рука ${u}: ${C.text()}, кисть ${xyz(b.joint('hand_r'))}, левое колено ${xyz(b.joint('shin_l'))}, центр тяжести ${xyz(b.com())}`); }
  const T = clock([['touch', time[0]], ['up', time[1]], ['top', time[2]], ['down', time[3]], ['touch', time[4]]], { first: start, half: true });
  return film(b, log, {
    dur: T.total, phases: T.phases, levels, gear: () => [mat], rest: (l) => turnHalf(fig, l, Math.round((T.total - start) * 15)),
    pose: (t) => { const v = T.k(t); pose(v.id === 'touch' ? 0 : v.id === 'top' ? 1 : v.id === 'up' ? v.x : 1 - v.x); },
  });
}
export { flat, flip, own, ownQ, turnHalf };
