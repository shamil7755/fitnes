// Жимы над головой, где рукоять — не прямой гриф: EZ-гриф от бёдер на грудь и вверх, рукояти нижних блоков, эспандер под стопами.
import { V, lerp, rad, round } from './kit.mjs';
import { SIDES, along, cm, toLine } from './body.mjs';
import { ezAxis, ezBar, stand } from './base.mjs';
import { cycle } from './cycle.mjs';
import { clear } from './overhead.mjs';
import { bezier, glide, palm, route, step, take } from './dbpress.mjs';

/** Хват EZ-грифа снаружи от изгибов: место, высота волны и её наклон (как у приложения в free.ts); FORE — от локтя до грифа, м. */
const G = { x: 0.221, y: -0.026, slope: 0.4727 }, FORE = 0.328;

/**
 * EZ-гриф: от бёдер подъём обратным хватом на грудь (0 → 1), оттуда жим над головой (1 → 2) и так же назад. Кисти держат гриф неподвижно, поэтому он
 * поворачивается вместе с предплечьями: волна всегда поперёк них. low и chest — куда смотрят предплечья внизу и на груди (0 — отвесно вниз, 180 — вверх), °.
 */
export function ezPress(b, log, { feet, low = 27, chest = 173, bend = 7, times = { hang: 0.3, curl: 1.2, rack: 0.15, up: 1.4, top: 0.4, down: 1.8, lower: 1.4 }, levels, gear }) {
  const mid = b.arch(feet), tilt = (v) => (v < 1 ? lerp(low, chest, v) : lerp(chest, 180, step(0, 0.8, v - 1))), out = (v) => { const a = rad(tilt(v)); return V(0, -Math.sin(a), -Math.cos(a)); };
  const girdle = (v) => (v < 1 ? [lerp(2, 5, v), -4] : [lerp(5, 10, v - 1), lerp(-4, 1, v - 1)]), upper = (v) => V(-0.1, -1, 0.02).normalize().lerp(V(-0.16, -0.97, 0.13).normalize(), step(0, 1, v)).normalize();
  // хват узкий, поэтому локти идут больше вперёд, чем в стороны
  const poles = (w) => upper(1).lerp(V(-0.42, -0.35, 1).normalize(), step(0, 0.5, w)).lerp(V(-0.9, 0, 0.8).normalize(), step(0.45, 1, w));
  const body = (v, p) => {
    const k = Math.min(1, v), w = Math.max(0, v - 1), past = step(0, 0.12, w) * (1 - step(0.4, 0.75, w)), done = step(0.45, 0.95, w), back = step(0.4, 1, k);
    stand(b, { feet, hip: 0.872, lean: lerp(lerp(-1, -4, k), 1, done), spine: [0, 0, lerp(-k, 0, done), lerp(-k, 0, done), 0], neck: [lerp(lerp(-1, -8, back), 3, done) - 3 * past, lerp(lerp(-1, -5, back), 2, done) - 2 * past, lerp(2 * back, 0, done) + 2 * past], load: [[0.3, p.clone().setX(0)]] });
  };
  const put = (v) => { const [f, u] = girdle(v); for (const s of SIDES) Object.assign(b.arm[s], { protraction: f, elevation: u }); };
  const curl = (v) => { const a = rad(tilt(v)); return b.joint('upper_arm_r').addScaledVector(upper(v), 0.2708).add(V(0, -Math.cos(a) * FORE, Math.sin(a) * FORE)).setX(-G.x); };
  /** Гриф стоит от плеч, а тело уравновешивает гриф: поза и место ищутся вместе. */
  const spot = (v, where) => { put(v); const p = V(-G.x, 1.2, mid + 0.1); for (let i = 0; i < 4; i++) { body(v, p); p.copy(where(v, p)); } return p; };
  const axis = (v) => ezAxis(out(v), G.slope).negate(), A = spot(1, curl), over = spot(2, (_, p) => V(-G.x, 1.93, b.joint('upper_arm_r').z - 0.004));
  const B = take(b, 'r', { p: over, axis: axis(2), pole: poles(1), wrist: -14, bend }, log);
  b.mirror('r', ['arm']);
  const way = (v) => ({ p: v <= 1 ? spot(v, curl) : bezier(A, A.clone().add(V(0, 0.15, 0.03)), B.clone().add(V(0, -0.2, 0.055)), B, v - 1), axis: axis(v), pole: v <= 1 ? upper(v) : poles(v - 1), wrist: v < 1 ? lerp(0, -12, v) : lerp(-12, -14, v - 1), free: 0 });
  const thighs = b.patch('thighs', /^(thigh|pelvis|spine_0[12])/);
  return glide(b, log, {
    way, body, girdle, range: [0, 2], from: 1, begin: { wrist: V(0, -0.07, 0), twist: -90 }, levels, gear, grips: '', N: 80, track: (v, p) => { const [y, z] = ezBar(p, out(v), G.y); return { bar: [round(y), round(z), round(-rad(90 + tilt(v)), 1e4)] }; },
    road: route([{ id: 'touch', dur: times.rack }, { id: 'up', dur: times.up, to: 2 }, { id: 'top', dur: times.top }, { id: 'down', dur: times.down, to: 1 }, { id: 'touch', dur: times.rack }, { id: 'down', dur: times.lower, to: 0 }, { id: 'touch', dur: times.hang }, { id: 'up', dur: times.curl, to: 1 }], 1),
    near: (res) => { clear(b, log)(res); const gaps = res.frames.map((f, i) => { const [y, z] = res.extra.bar[i]; return toLine(b.surface(thighs, f.world), V(-0.2, y, z), V(0.2, y, z)).gap - 0.014; }), m = Math.min(...gaps); log(`гриф до бёдер и живота: ${cm(m)} см (${res.frames[gaps.indexOf(m)].t.toFixed(2)} с)`); },
  });
}

/**
 * Эспандер от рукояти до точки from: стропа длиной long обходит предплечье с тыльной стороны не ближе gap от его оси, а трубка радиуса r от её конца ложится на кожу там, где предплечье толще всего.
 * Возвращает дорожки: strap — направление стропы (поперёк рукояти), tube — где трубка огибает предплечье.
 */
function tubing(b, from, long, { gap = 0.056, r = 0.007 } = {}) {
  const h = b.hand('r'), f = h.elbow.clone().sub(h.wrist).normalize(), n = h.dir.clone().cross(f).normalize(), q = h.wrist.clone().sub(h.hold), d = from.clone().sub(h.hold);
  if (n.z > 0) n.negate();
  f.copy(n).cross(h.dir).normalize(); // вдоль предплечья, но поперёк рукояти
  if (f.y > 0) f.negate();
  const turn = Math.max(Math.asin(Math.min(0.9, (gap + q.dot(n)) / long)), Math.atan2(d.dot(n), d.dot(f))), strap = f.multiplyScalar(Math.cos(turn)).addScaledVector(n, Math.sin(turn)).normalize();
  const J = h.hold.clone().addScaledVector(strap, long), y = lerp(h.elbow.y, h.wrist.y, 0.35), E = J.clone().lerp(from, Math.min(0.95, Math.max(0.03, (J.y - y) / (J.y - from.y)))), skin = b.surface(b.patch('whole arm', /^(upper_arm|forearm|radius)(_ease\d)?_r$/));
  const clear = (off) => { const e = E.clone().addScaledVector(n, off); return Math.min(toLine(skin, J, e).gap, toLine(skin, e, from).gap) > r; };
  let far = 0.1, near = far; // трубку прижимает к руке снаружи, пока она не коснётся кожи или не станет прямой
  while (near > 0 && clear(near)) { far = near; near -= 0.004; }
  if (near <= 0 && clear(0)) far = 0; else for (let i = 0; i < 6; i++) { const m = (far + near) / 2; if (clear(m)) far = m; else near = m; }
  return { strap: round3(strap), tube: round3(E.addScaledVector(n, far)) };
}
const round3 = (v) => v.toArray().map((k) => round(k, 1e4));

/**
 * Рукояти на тросах, которые тянут вниз: жим от плеч вверх. low — рукоять внизу от плечевого сустава [наружу, вверх, вперёд], top — наверху [от середины тела, вперёд от плеча] (высоту даёт сгиб локтя bend),
 * pole — куда смотрят локти внизу, на полпути и наверху, face — разворот ладоней внизу и наверху (0 — вперёд), °. from — откуда трос приходит к правой руке.
 * firm — веса: рукоять поперёк троса, поперёк предплечья, ладонь куда просили. rise — на сколько рукоять сначала идёт прямо вверх и на сколько приходит снизу, out — и уходит наружу, м.
 * strap — рукоять эспандера на стропе такой длины, м (см. tubing). turns — руки по очереди. gear(rope) — снаряды, rope — самый короткий трос.
 */
export function onRopes(b, log, { low, top, bend = 8, pole, face = [15, 12], from, firm = [57, 25, 30], body = () => {}, girdle = [[2, 0], [4, 6]], wrist = [-6, -10], rise = [0.16, 0.2], out = [0.03, 0.07], strap, turns = false, times = { wait: 0.35, up: 1.5, top: 0.5, down: 2 }, lim, levels, gear }) {
  const lay = (v) => [0, 1].map((i) => lerp(girdle[0][i], girdle[1][i], v)), poles = (v) => V(...pole[0]).lerp(V(...pole[1]), step(0, 0.5, v)).lerp(V(...pole[2]), step(0.45, 1, v));
  const put = (v) => { const [f, u] = lay(v); for (const s of SIDES) Object.assign(b.arm[s], { protraction: f, elevation: u }); body(v); }, at = (v, [x, y, z]) => { put(v); const S = b.joint('upper_arm_r'); return V(S.x - x, S.y + y, S.z + z); };
  const turn = (v) => (h) => { const c = from.clone().sub(h.hold).normalize(), f = h.wrist.clone().sub(h.elbow).normalize(); return [h.dir.dot(c) * firm[0], h.dir.dot(f) * firm[1], along(h.dir, palm(lerp(...face, v)), firm[2])]; };
  const A = at(0, low), T = at(1, [0, 0.55, top[1]]).setX(-top[0]), B = take(b, 'r', { p: T, axis: palm(face[1]), pole: V(...pole[2]), wrist: wrist[1], bend }, log);
  const way = (v) => ({ p: bezier(A, A.clone().add(V(-out[0], rise[0], 0)), B.clone().add(V(-out[1], -rise[1], 0.01)), B, v), turn: turn(v), pole: poles(v), wrist: lerp(...wrist, v), firm: 12000 });
  // по очереди: цикл начинается, когда правая рука наверху, — так видно, что вторая ждёт у плеча
  const legs = turns ? [['top', 'r', 1], ['down', 'r', 0], ['touch', 'r', 0], ['up', 'l', 0], ['top', 'l', 0], ['down', 'l', 0], ['touch', 'l', 0], ['up', 'r', 1]].map(([id, side, to]) => ({ id, side, dur: times[id === 'touch' ? 'wait' : id], to }))
    : [{ id: 'touch', dur: times.wait }, { id: 'up', dur: times.up, to: 1 }, { id: 'top', dur: times.top }, { id: 'down', dur: times.down, to: 0 }];
  const road = route(legs, turns ? 1 : 0), rope = (_, { grip, gripL = [] }) => Math.min(...[...grip, ...gripL].map(([x, y, z]) => from.distanceTo(V(x, y, z)))), arms = [];
  const res = glide(b, turns ? () => {} : log, { way, body, girdle: lay, road, begin: { wrist: V(0, -0.07, 0), twist: [-90, -40, 10, 60] }, stiff: 4, lim, levels, grips: 'r', gear: (f, t) => gear(round(rope(f, t)), f, t), track: () => { arms.push(b.arm.r); return strap ? tubing(b, from, strap) : {}; } });
  if (turns) {
    const n = Math.round(road.total * 15), own = arms.slice(-n), log2 = (s) => log(s);
    Object.assign(res, cycle(b, log2, { rhythm: road, levels, grips: 'rl', warm: false, pose: (_, t) => { const i = Math.round(t * 15); b.arm.r = own[(i + n / 2) % n]; b.mirror('r', ['arm']); b.arm.r = own[i % n]; }, gear: (f, t) => gear(round(rope(f, t)), f, t) }));
  }
  for (const v of [0, 0.5, 1]) { const f = res.frames.reduce((p, q) => (Math.abs(b.hand('r', q.world).hold.y - lerp(A.y, B.y, v)) < Math.abs(b.hand('r', p.world).hold.y - lerp(A.y, B.y, v)) ? q : p)), h = b.hand('r', f.world), c = from.clone().sub(h.hold).normalize(), e = h.elbow.clone().sub(h.hold).normalize(); log(`v ${v} (${f.t.toFixed(2)} с): рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ось ${h.dir.toArray().map((k) => k.toFixed(2)).join(' ')}, трос к предплечью ${(Math.acos(c.dot(e)) * 180 / Math.PI).toFixed(0)}°, рукоять к тросу ${(90 - Math.acos(Math.abs(h.dir.dot(c))) * 180 / Math.PI).toFixed(0)}°`); }
  return res;
}
