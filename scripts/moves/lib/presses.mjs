// Жимы лёжа для любого положения тела: на скамье вниз головой, на полу. Плечевые суставы — в z = 0, голова — к −z.
import { V, lerp, rad, round } from './kit.mjs';
import { X, Y, along, at, cm, toLine } from './body.mjs';
import { cycle } from './cycle.mjs';
import { air, lieDown } from './supine.mjs';

/** Направление рукояти от большого пальца к мизинцу: 0° — поперёк тела, 90° — ладони друг к другу. */
export const handleAxis = (a) => V(-Math.cos(rad(a)), 0, Math.sin(rad(a)));
/** Лопатки сведены и опущены. */
export const blades = (b, [protraction, elevation = -6]) => { for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction, elevation }); return b; };
/** Руки подняты над грудью — пока тело ложится. */
export const armsUp = (b, bend = 20) => { b.aim('r', { u: V(-0.12, 1, 0.05).normalize(), m: V(0.3, 0, -1), bend, twist: -60 }); return b.mirror('r', ['arm']); };

/**
 * Лечь на скамью с наклоном вниз головой. deck — { top: высота подушки под плечами, tilt: наклон, °, width, thick, head: край у головы (z), length };
 * колени перекинуты через верхний край, голеностопы заведены под валик. Возвращает скамью для приложения.
 */
export function onDecline(b, { deck, sink, spine, thigh = 15, shin = -76, x = 0.12, roller = 0.05 }, log) {
  const t = rad(deck.tilt), legs = () => ['r', 'l'].forEach((s) => air(b, s, { thigh, shin, x, point: 18, out: 0.12, yaw: 8 }));
  b.spine = { ...b.spine, flexion: spine };
  let top = deck.top;
  for (let i = 0; i < 4; i++) { b.lie({ top, width: deck.width, sink, tilt: -deck.tilt }); legs(); top = deck.top + b.hinge * Math.tan(t); }
  // валики: один под коленями, другой — на подъёме стоп; касаются кожи и чуть вдавлены
  const P = b.surface(b.patch('shins', /^(thigh|shin|foot|toes)/)), K = b.joint('shin_r'), A = b.joint('foot_r');
  const fit = (from, dir) => { let d = 0.05; while (d < 0.3 && toLine(P, V(-0.19, from.y + dir.y * d, from.z + dir.z * d), V(-0.03, from.y + dir.y * d, from.z + dir.z * d)).gap < roller - 0.01) d += 0.001; return [round(from.y + dir.y * d), round(from.z + dir.z * d)]; };
  const down = V(0, Math.sin(rad(shin)), Math.cos(rad(shin))), front = V(0, down.z, -down.y);
  const knee = fit(K, down.clone().sub(V(0, Math.sin(rad(thigh)), Math.cos(rad(thigh)))).normalize()), ankle = fit(A.clone().addScaledVector(down, -0.05), front);
  const h = b.joint('upper_arm_r');
  log?.(`на скамье: плечи ${cm(h.y)} см от пола, таз z ${b.hips().z.toFixed(2)}, колени ${K.toArray().map(cm).join(' ')}, голеностоп ${A.toArray().map(cm).join(' ')}; валики ${knee} и ${ankle}`);
  const z = round(deck.head + deck.length * Math.cos(t));
  return { kind: 'decline', top: round(deck.top + z * Math.tan(t)), z, tilt: deck.tilt, width: deck.width, length: deck.length, thick: deck.thick, knee, ankle, roller };
}

/** Лечь на коврик, колени согнуты, стопы на полу. feet.z — от тазобедренных суставов. */
export function onFloor(b, { floor, feet }, log) {
  lieDown(b, floor, () => b.steps(feet), {}, log);
  b.shift.z -= b.joint('upper_arm_r').z;
  const z = b.hips().z;
  log?.(`на полу: плечи ${cm(b.joint('upper_arm_r').y)} см, таз z ${z.toFixed(2)}, колени ${b.joint('shin_r').toArray().map(cm).join(' ')}`);
  return z;
}

/** Предплечье отвесно, если смотреть сбоку; чем прямее рука, тем мягче. */
export const plumb = (h, u) => (h.elbow.z - h.wrist.z) * 60 * (0.3 + 0.7 * (1 - u));

/**
 * Жим. low — внизу: { x, z, y | until }: x — рукоять от середины (null — предплечья отвесны и спереди), y — высота или until(b) — сколько ещё можно опустить, м (касание груди или пола).
 * high — наверху: { x, z }; высоту дают почти прямые локти (lockout, °). axis(u) — направление рукояти, elbow(рука, u) — правило для локтя.
 * bow и back — насколько поздно руки сходятся и уходят к плечам. track(рука, u) — числа для снаряда.
 */
export function press(b, log, { from, low, high, axis = () => X.clone().negate(), elbow = plumb, lockout = 8, bow = 1.7, back = 1, retract = [-14, -10], wrist = -16, stiff = 1, rhythm, levels, gear, grips = '', track }) {
  const set = (u) => blades(b, [lerp(retract[0], retract[1], u)]);
  const solve = (p, u, { extra = [], more = () => [], iters = 40 } = {}) => b.reach('r', (h, e) => [at(h.hold, p(e)), along(h.dir, axis(u)), elbow(h, u), more(h, e)], { extra, wrist, stiff, iters });
  set(0);
  b.aim('r', from);
  // низ
  let y = low.y ?? from.y, x = low.x ?? 0.36, r;
  const settle = () => {
    r = low.x == null ? solve(([h]) => V(-h, y, low.z), 0, { extra: [[x, 0.2, 0.5]], more: (h) => (h.elbow.x - h.wrist.x) * 300, iters: 150 }) : solve(() => V(-x, y, low.z), 0, { iters: 150 });
    if (low.x == null) x = r.extra[0];
    b.mirror('r', ['arm']);
  };
  settle();
  if (low.until) for (let i = 0; i < 8; i++) { y -= low.until(b, V(-x, y, low.z)); settle(); }
  const say = (name) => {
    const h = b.hand('r'), d = h.elbow.clone().sub(h.shoulder), body = b.hips().sub(b.joint('upper_arm_r').setX(0)).normalize();
    log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо к корпусу ${(Math.acos(d.clone().normalize().dot(body)) * 180 / Math.PI).toFixed(0)}°, ниже горизонтали ${(Math.asin(-d.y / d.length()) * 180 / Math.PI).toFixed(0)}°, ошибка ${r.error.toFixed(2)}, ${b.text()}`);
  };
  say('низ');
  // к верху — по шагам, чтобы рука не перескочила
  const X0 = x, y0 = y, spot = (u, top) => V(-lerp(X0, high.x ?? X0, u ** bow), lerp(y0, top, u), lerp(low.z, high.z, typeof back === 'function' ? back(u) : u ** back));
  const guess = b.joint('upper_arm_r').y + 0.56;
  for (let k = 1; k <= 10; k++) { set(k / 10); solve(() => spot(k / 10, guess), k / 10); }
  r = solve(([h]) => spot(1, h), 1, { extra: [[guess, y0 + 0.05, guess + 0.2]], more: (h) => (h.a.elbow - lockout) * 0.5, iters: 150 });
  const top = r.extra[0];
  b.mirror('r', ['arm']);
  say('верх');
  for (let k = 1; k <= 10; k++) { const u = lerp(1, rhythm.u(0), k / 10); set(u); solve(() => spot(u, top), u); }
  let worst = 0;
  const res = cycle(b, log, {
    rhythm, levels, grips,
    pose: (u) => { set(u); const p = spot(u, top); worst = Math.max(worst, solve(() => p, u).error); b.mirror('r', ['arm']); return { at: { r: p }, tracks: track?.(b.hand('r'), u, p) ?? {} }; },
    gear: (frames, tracks) => gear({ top, half: X0, low: y0, frames, tracks }),
  });
  log(`самая большая ошибка подбора ${worst.toFixed(1)}`);
  return res;
}

/** Гриф касается груди: сколько ещё можно опустить. */
export const toChest = (r = 0.014, gap = 0.003) => (b, p) => {
  const P = b.surface(b.patch('chest', /^(spine|scapula|clavicle|upper_arm)/, (q, n) => n[2] > 0 && q[1] > 0.95 && q[1] < 1.36 && Math.abs(q[0]) < 0.24));
  let m = -Infinity;
  for (let i = 0; i < P.length; i += 3) { const d = P[i + 2] - p.z; if (Math.abs(d) < r) m = Math.max(m, P[i + 1] + Math.sqrt(r * r - d * d)); }
  return p.y - m - gap;
};
/** Локти касаются пола. */
export const toFloor = (floor, sink = 0.003) => (b) => b.gap(b.patch('elbow', /^(upper_arm|forearm|radius)_r/), Y, floor - sink);
/** Гантели: вес → [половина размера «под ключ», длина головы] — как в src/body/gear/free.ts; половина рукояти между головами. */
export const DUMBBELL = { 16: [0.065, 0.082], 20: [0.071, 0.09] };
const HANDLE = 0.064;
/** Две гантели гранями друг к другу, рукояти вдоль тела, ложатся на грудь: сколько ещё можно опустить. */
export const hexToChest = (kg, sink = 0.002) => (b, p) => {
  const P = b.surface(b.patch('front', /^(spine|scapula|clavicle|neck|head|upper_arm)/, (q, n) => n[2] > -0.2)), [r, len] = DUMBBELL[kg], R = r / Math.cos(Math.PI / 6);
  let m = Infinity;
  for (let i = 0; i < P.length; i += 3) {
    const dz = Math.abs(P[i + 2] - p.z), dx = Math.abs(Math.abs(P[i]) - Math.abs(p.x));
    if (dz > HANDLE && dz < HANDLE + len && dx < r) m = Math.min(m, p.y - (R - dx * Math.tan(Math.PI / 6)) - P[i + 1]);
  }
  return m + sink;
};
