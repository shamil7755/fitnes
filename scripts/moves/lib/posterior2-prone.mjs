// Лёжа на животе: поднимается грудь, ноги лежат; «арч» — подняты и руки, и ноги; предплечья на коврике (сфинкс).
// Голова — к +z, лицом вниз; тазобедренные суставы — в z = 0; верх коврика — F.
import { V, deg, lerp, rad } from './kit.mjs';
import { SIDES, X, Y, Z, cm, flip, flipQ, spin } from './body.mjs';
import { clasp } from './absfloor-clasp.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { span } from './hang.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { FIST, armPart, handPart, lowest } from './prone.mjs';
import { root } from './solve.mjs';
import { F, between, flatLeg, gapOf, shape } from './yoga-floor.mjs';

const UPPER = 0.2708, FORE = 0.2476;
export const say = (p) => p.toArray().map(cm).join(' ');
/** Живот, таз и верх бёдер: ими тело лежит, когда грудь поднята. */
const belly = (b) => b.patch('живот', /^(pelvis|spine|thigh)/, (p, n) => n[2] > 0.2 && p[1] > 0.55 && Math.abs(p[0]) < 0.2);
const ribs = (b) => b.patch('грудь спереди', /^(spine_0[2345]|clavicle|scapula)/, (p, n) => n[2] > 0.2);

/**
 * Подъём груди лёжа: ноги и таз остаются на коврике. low и up — { pitch, spine, neck, protraction, elevation }; у low наклон и шея находятся сами:
 * рёбра и лоб лежат на коврике. Возвращает lay(u, more): more — добавка к сгибам спины (дыхание).
 */
export function chestLift(b, { low, up, sink = 0.005 }, log) {
  let last;
  const lie = (c) => {
    shape(b, c); b.pitch = c.pitch; c.hip ??= 0.115;
    b.hipsAt(V(0, c.hip, 0));
    last = flatLeg(b, 'r', { last }); b.mirror('r', ['leg']);
  };
  /** Таз лежит: высота тазобедренных суставов — по коже живота и бёдер. */
  const rest = (c) => { for (let i = 0; i < 4; i++) { lie(c); c.hip -= b.gap(belly(b), Y, F) + sink; } lie(c); };
  const LOW = { neck: [2, 2, 2], pitch: 80, hip: 0.115, ...low }, UP = { hip: 0.115, ...up };
  for (let i = 0; i < 3; i++) {
    LOW.pitch = root((p) => { LOW.pitch = p; lie(LOW); return (b.gap(ribs(b), Y, F) + 0.008) * 100; }, LOW.pitch, LOW.pitch + 1, 1e-4);
    rest(LOW);
  }
  root((n) => { LOW.neck = [n, n, n]; lie(LOW); return (gapOf(b, 'голова') + 0.002) * 100; }, 2, 4, 1e-4);
  rest(UP);
  log(`лёжа: наклон ${LOW.pitch.toFixed(1)}°, шея ${LOW.neck[0].toFixed(1)}° на сустав, таз ${cm(LOW.hip)} см; наверху таз ${cm(UP.hip)} см, грудь поднята на ${(90 - UP.pitch - UP.spine.reduce((s, v) => s + v, 0)).toFixed(0)}°`);
  return (u, more = null) => { const c = between(LOW, UP, u); if (more) c.spine = c.spine.map((v, i) => v + more[i]); lie(c); return last; };
}

/**
 * Пальцы в замке за головой: ладони лежат на затылке, большие пальцы — к шее. at — высота места на затылке стоящего человека, tip — наклон кистей, °;
 * pole — куда смотрит правый локоть в осях головы. Кисти едут вместе с головой. Возвращает put(pole).
 */
export function headClasp(b, { at: y0 = 1.555, tip = 0, press = 0.004, yaw = 45, pole = V(-1, 0, 0.12) } = {}, log) {
  const { fig } = b, C = clasp(fig, { yaw }), head = b.id('head'), rest = fig.pose({}).world, inv = rest[head].clone().invert(), turn = spin(X, 180 + tip);
  const skin = fig.select(/^(head|neck)/, (p, n) => n[2] < 0.2 && p[1] > 1.42), hands = b.fig.select(/^(hand|index|middle|ring|little)/);
  for (const s of SIDES) b.fingers[s] = C[s].fingers;
  // насколько далеко за затылком: ближайшее место кистей касается кожи
  const own = fig.pose(Object.fromEntries(SIDES.flatMap((s) => Object.entries(C[s].fingers).map(([k, v]) => [`${k}_${s}`, v])))).world, H = fig.surface(own, hands).P, S = fig.surface(rest, skin);
  const place = (z) => Object.fromEntries(SIDES.map((s) => [s, { p: C[s].p.clone().applyQuaternion(turn).add(V(0, y0, z)), q: turn.clone().multiply(C[s].q) }]));
  const pts = (z) => {
    const T = place(z), v = V(0, 0, 0), out = [];
    for (let i = 0; i < H.length; i += 3) {
      const s = H[i] < 0 ? 'r' : 'l', m = own[b.id('hand_' + s)].clone().invert();
      out.push(v.set(H[i], H[i + 1], H[i + 2]).applyMatrix4(m).applyQuaternion(T[s].q).add(T[s].p).clone());
    }
    return out;
  };
  const base = pts(0), gap = (z) => { // насколько самая глубокая точка кисти не доходит до кожи, м
    let m = Infinity;
    for (let i = 0; i < base.length; i += 3) {
      const p = base[i]; let best = 1, k = 0;
      for (let j = 0; j < S.P.length; j += 3) { const d = (p.x - S.P[j]) ** 2 + (p.y - S.P[j + 1]) ** 2 + (p.z + z - S.P[j + 2]) ** 2; if (d < best) { best = d; k = j; } }
      if (best < 0.003) m = Math.min(m, (p.x - S.P[k]) * S.N[k] + (p.y - S.P[k + 1]) * S.N[k + 1] + (p.z + z - S.P[k + 2]) * S.N[k + 2]);
    }
    return m;
  };
  let lo = -0.3, hi = 0.02;
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (gap(m) + press > 0) lo = m; else hi = m; }
  const T = place(lo);
  log(`замок за головой: ${cm(-lo)} см за осью тела`);
  const spot = Object.fromEntries(SIDES.map((s) => [s, { p: T[s].p.applyMatrix4(inv), q: T[s].q }]));
  let first = true;
  const axis = (v, s, w) => (s === 'r' ? v.clone() : flip(v)).transformDirection(w[head]);
  return (at = pole, iters = 40) => {
    const w = b.world(), q = SIDES.map((s) => {
      const p = spot[s].p.clone().applyMatrix4(w[head]), t = spin(X, 0).setFromRotationMatrix(w[head]).multiply(spot[s].q), side = axis(at, s, w);
      if (first) b.aimAt(s, p, side, 0);
      const r = planted(b, s, { p, q: t, pole: side, wrist: 0, k: 120, turnTo: 25, lim: { hand: [-60, 60], deviation: [-30, 35] } }, { iters: first ? 200 : iters });
      return { ...r, off: b.joint('hand_' + s).distanceTo(p) * 1000 };
    });
    first = false;
    return q;
  };
}

/** Прямые руки вдоль тела: кисти у бёдер, ладони к ним. rise — подъём рук над линией «плечо — таз», °; out — в стороны, °. Возвращает put(rise). */
export function armsBack(b, { out = 9, bend = 10, turn = V(-1, -0.45, 0) } = {}) {
  const H = openHand(b.fig, LOOSE);
  dress(b, H);
  let first = true;
  return (rise) => {
    const a = rad(rise), o = rad(out), d = V(-Math.sin(o), Math.sin(a) * Math.cos(o), -Math.cos(a) * Math.cos(o)), pole = V(-0.5, 1, 0);
    if (first) { b.aim('r', { u: d, m: V(0.3, -1, 0), bend, twist: 0 }); }
    const r = planted(b, 'r', { p: b.joint('upper_arm_r').addScaledVector(d, span(bend)), q: H.turn(turn, d), pole, wrist: 0 }, { iters: first ? 200 : undefined });
    first = false;
    b.mirror('r', ['arm']);
    return r;
  };
}

/** Прямые руки вперёд, ладони вниз: x — кисть от середины, up — наклон рук к полу, hand — наклон самой кисти, °. */
export function armsAhead(b, { x = 0.17, bend = 10 } = {}) {
  const H = openHand(b.fig, { spread: -4, curl: [8, 10, 8], thumb: LOOSE.thumb }), pole = V(-1, 0.2, 0);
  dress(b, H);
  b.aim('r', { u: V(-0.1, -0.2, 1), m: V(1, 0.2, 0), bend, twist: 0 });
  return (up, hand = up) => {
    const e = rad(up), t = rad(hand), sh = b.joint('upper_arm_r'), dx = -x - sh.x, len = Math.sqrt(span(bend) ** 2 - dx * dx);
    const r = planted(b, 'r', { p: V(-x, sh.y + len * Math.sin(e), sh.z + len * Math.cos(e)), q: H.turn(V(0, Math.cos(t), -Math.sin(t)), V(0.02, Math.sin(t), Math.cos(t))), pole, wrist: 0 });
    b.mirror('r', ['arm']);
    return r;
  };
}

/**
 * Предплечья лежат на коврике, ладони вниз: локоть на расстоянии плеча от плечевого сустава. face(u) — куда от плеча уходит локоть, если плечо ниже
 * (° от «в сторону» к «вперёд»), turn(u) — предплечье внутрь, °. Наверху локти стоят точно под плечами.
 */
export function onElbows(b, { face, turn, lift = 0.043 }, log) {
  const H = openHand(b.fig, { spread: 5 }, log), fore = armPart(b, 'r');
  dress(b, H);
  let y = F + lift, first = true, kept = null; // kept — где стоят локоть и кисть наверху: при дыхании они не двигаются
  const put = (u, iters) => {
    const S = b.joint('upper_arm_r'), h = S.y - y, d = Math.sqrt(Math.max(0, UPPER ** 2 - h * h)), a = rad(face(u)), t = rad(turn(u));
    let E = V(S.x - d * Math.cos(a), y, S.z + d * Math.sin(a)); const wy = F + H.lift, l = Math.sqrt(FORE ** 2 - (wy - y) ** 2);
    if (u > 0.9999) E = (kept ??= E);
    const W = V(E.x + l * Math.sin(t), wy, E.z + l * Math.cos(t));
    if (first) b.aimAt('r', W, V(-0.2, -1, -0.6), -80);
    const r = planted(b, 'r', { p: W, q: H.turn(Y, V(Math.sin(t) * 0.6, 0, 1)), wrist: -10, rest: (k) => [(k.elbow.x - E.x) * 500, (k.elbow.y - E.y) * 500, (k.elbow.z - E.z) * 500] }, { iters: first ? 200 : iters });
    first = false;
    b.mirror('r', ['arm']);
    return { ...r, E, W, short: h > UPPER ? (h - UPPER) * 1000 : 0, off: b.joint('hand_r').distanceTo(W) * 1000, sink: (b.gap(fore, Y, F) * 1000) };
  };
  return { put, set lift(v) { y = F + v; kept = null; }, get lift() { return y - F; } };
}
export { F, FIST, SIDES, X, Y, Z, deg, flipQ, handPart, lerp, lowest };
