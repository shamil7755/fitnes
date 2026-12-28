// Скалолазы и отжимания, в которых одна нога в воздухе: колено идёт к локтю или к груди либо прямая нога поднята. Ладони (или предплечья) и вторая стопа стоят на месте.
// Голова — к +z, лицом вниз; правая сторона — x < 0. Работает правая нога, вторая половина повтора — отражение. Углы — в градусах, длины — в метрах.
import { V, deg, lerp, rad } from './kit.mjs';
import { X, Y, cm, spin, xyz } from './body.mjs';
import { bones, legBy } from './flow-limbs.mjs';
import { level, placed } from './pushfloor.mjs';
import { mat } from './pushups.mjs';
import { arc, footTurn } from './yoga-floor.mjs';
import { FLAT, NECK, Plank, SPINE, swap, clock, ease, elbow, film, onElbows, onHands, palm, under } from './matplank.mjs';

const LEAN = 0.85, NONE = [0, 0, 0, 0, 0];

/** Самое близкое расстояние между коленом и рукой той же стороны, м. */
export function kneeToArm(b, s = 'r') {
  const W = b.world(), knee = b.surface(b.patch('у колена ' + s, new RegExp(`^(thigh|shin)(_ease\\d)?_${s}`), (p) => p[1] > 0.38 && p[1] < 0.6), W), arm = b.surface(b.patch('рука ' + s, new RegExp(`^(upper_arm|forearm|radius)(_ease\\d)?_${s}`)), W);
  let best = Infinity;
  for (let i = 0; i < knee.length; i += 3) for (let j = 0; j < arm.length; j += 3) { const d = (knee[i] - arm[j]) ** 2 + (knee[i + 1] - arm[j + 1]) ** 2 + (knee[i + 2] - arm[j + 2]) ** 2; if (d < best) best = d; }
  return Math.sqrt(best);
}
/** Прибавка к корпусу, пока колено впереди: наклон таза pitch, поворот yaw, сгиб spine и наклон side каждого позвонка, шея neck, лопатки blades, плечи вперёд на z. */
const dress = (b, base, o, k) => {
  Object.assign(b, { pitch: base + (o.pitch ?? 0) * k, yaw: (o.yaw ?? 0) * k, twist: (o.twist ?? 0) * k });
  b.spine = { flexion: SPINE.map((v, i) => v + (o.spine ?? NONE)[i] * k), side_bend: Array(5).fill((o.side ?? 0) * k), rotation: 0 };
  b.neck = { flexion: NECK.map((v) => v + (o.neck ?? 0) * k), rotation: 0 };
  b.blades(FLAT.blades + (o.blades ?? 0) * k, FLAT.lift);
};
/** Кривая из a в c, которую тянет к себе направление v: на полпути она проходит между ними. */
const bow = (a, v, c, k) => arc(arc(a, v, k), arc(v, c, k), k);
/**
 * Свободная правая нога: k — доля пути от опоры на носок (place) до to — { thigh, shin — куда смотрят бедро и голень, point — насколько вытянут носок }.
 * via — направления, к которым бедро и голень отклоняются по дороге, чтобы колено и носок прошли над ковриком, а не сквозь него. Стопа отрывается плавно: если носок всё-таки задевает, приподнимается голеностоп.
 */
function fly(b, place, to, k, { via = {}, clear = 0.03, late = 1, soon = 1 } = {}) {
  const W = b.world(), hip = W[b.id('pelvis')], H = b.joint('thigh_r', W), K = b.joint('shin_r', W), A = b.joint('foot_r', W), spot = b.sole('r', place, b.phi.r, b.yaw * LEAN), side = b.hinge(), L = bones(b.fig, 'leg', 'r'), T = L.a.length(), S = L.c.length();
  const t = bow(K.clone().sub(H), via.thigh ?? arc(K.clone().sub(H), to.thigh, 0.5), to.thigh, k ** late), h = bow(A.clone().sub(K), via.shin ?? arc(A.clone().sub(K), to.shin, 0.5), to.shin, k ** soon);
  // ось колена — поперёк бедра и голени; у почти прямой ноги — поперёк тела
  const n = t.clone().cross(h), bent = n.length(), axis = side.clone().lerp(n.normalize(), ease(bent, 0.05, 0.7)).normalize(), f = h.clone().cross(axis).normalize(), c = Math.cos(rad(to.point)), z = Math.sin(rad(to.point));
  const own = footTurn(b.fig, f.clone().multiplyScalar(c).addScaledVector(h, z), h.clone().multiplyScalar(-c).addScaledVector(f, z)), q = spot.q.clone().slerp(own, ease(k, 0, 0.8)), toes = spot.toes.clone().slerp(own.clone().multiply(spin(X, 8)), ease(k, 0, 0.8));
  const p = H.clone().addScaledVector(t, T).addScaledVector(h, S), put = () => legBy(b, 'r', { p, q, toes, axis }, hip), foot = b.patch('стопа в воздухе', /^(foot|toes)_r/), want = clear * ease(k, 0, 0.3);
  let r = put(), lift = 0;
  for (let i = 0; i < 3; i++) { const low = b.gap(foot, Y, b.floor); if (low >= want - 1e-5) break; p.y += want - low; lift += want - low; r = put(); }
  return { ...r, lift, tilt: Math.round(deg(side.angleTo(axis))) };
}
/** Куда направить бедро, чтобы колено пришло к локтю той же стороны; past — [наружу, вверх, вперёд] от локтя, м. */
const toElbow = (b, [x, y, z]) => b.joint('forearm_r').add(V(-x, y, z)).sub(b.joint('thigh_r')).normalize();

const report = (b, leg) => { const W = b.world(), P = (n) => b.joint(n, W); return `наклон ${b.pitch.toFixed(0)}°, плечо ${xyz(P('upper_arm_r'))}, таз ${xyz(P('thigh_r'))} | ${xyz(P('thigh_l'))}, колено ${xyz(P('shin_r'))} над ковриком ${cm(b.under('r'))} согнуто на ${leg.knee.toFixed(0)}°${leg.miss > 0.3 ? ` НЕ ДОСТАЁТ ${leg.miss.toFixed(1)}` : ''}${leg.lift > 0.0005 ? ` приподнято на ${cm(leg.lift)}` : ''}, ось колена повёрнута на ${leg.tilt ?? 0}°, опорная нога ${b.info.legs.l.knee.toFixed(0)}°, подошва ${b.phi.l.toFixed(0)}°, стопа ${xyz(P('foot_r'))}, локоть ${xyz(P('forearm_r'))} (${b.info.r.bend.toFixed(0)}°${b.info.r.miss > 0.3 ? ` НЕ ДОСТАЁТ ${b.info.r.miss.toFixed(1)}` : ''}), колено до руки ${cm(kneeToArm(b))}, грудь и живот над ковриком ${cm(b.gapOf())}, внутри опоры на ${b.balance().toFixed(0)} см`; };

/** Через сколько секунд от начала показа (first) обе стопы стоят, — в середине отрезка id: отсюда работает другая нога. */
const neutral = (time, first, id = 'touch') => { let sum = 0; for (const [n, d] of time) { if (n === id) { const total = time.reduce((k, [, v]) => k + v, 0), at = sum + d / 2; return at > first ? at - first : at - first + total; } sum += d; } return 0; };

/**
 * Скалолаз: планка на прямых руках или на предплечьях (low), правое колено идёт вперёд и возвращается, потом левое. body — см. dress; free — куда приходит нога:
 * { thigh, shin, point }, вместо thigh можно past — место у локтя (см. toElbow). via и clear — как нога проносится (см. fly). time — [['up', …], ['top', …], ['down', …], ['touch', …]] одной ноги.
 */
export function climb(fig, log, { low = false, x = 0.1, body, free, time, first, width = 0.72, ...rest }) {
  const place = { x, yaw: 4, z: 0 };
  let b, spot, at, how;
  if (low) { const A = onElbows(fig, log, { half: 0.185 }); b = new Plank(fig, { hand: A.hand, feet: place }); ({ spot, at } = under(b, A, { phi: 64 })); } else { const H = palm(fig, log, 6); how = { straight: elbow(30), bent: elbow(30) }; b = new Plank(fig, { hand: H, feet: place }); ({ spot, at } = onHands(b, H, { x: 0.2, phi: 64, how })); }
  const P0 = b.pitch, trunk = (k) => {
    dress(b, P0, body, k);
    b.shift.add(at.clone().add(V(0, 0, (body.z ?? 0) * k)).sub(b.chest()));
    b.props(spot, how);
    for (const s of ['l', 'r']) b.phi[s] = b.step(s, place, { knee: 3, from: b.phi[s] }).phi;
  };
  for (let i = 1; i <= 10; i++) trunk(i / 10);
  const to = { ...free, thigh: free.thigh ?? toElbow(b, free.past) };
  const pose = (k) => { trunk(k); return k > 0 ? fly(b, place, to, k, rest) : b.info.legs.r; };
  for (const k of [1, 0.9, 0.75, 0.6, 0.5, 0.4, 0.25, 0.1, 0.03, 0]) { const leg = pose(k); log(`${k}: ${report(b, leg)}`); }
  const c = clock(time, { first, half: true }), { via, clear, late, soon, ...more1 } = rest;
  return film(b, log, { dur: c.total, phases: c.phases, rest: swap(fig, neutral(time, first)), pose: (t) => { const { id, x: v } = c.k(t); pose(id === 'top' ? 1 : id === 'touch' ? 0 : id === 'up' ? ease(v, 0, 1) : 1 - ease(v, 0, 1)); }, gear: () => { pose(0); return [mat(b, { from: -0.14, width, more: low ? 0.12 : 0.04 })]; }, ...more1 });
}

/**
 * Отжимание, в котором правая нога в воздухе. leg(b, u) → { free, k, … } — куда она идёт (u: 1 — вверху, 0 — внизу), body — прибавка к корпусу внизу (см. dress).
 * z — плечи впереди носков внизу и вверху, gap — от груди до коврика внизу. alternate — во второй половине повтора работает другая нога.
 */
export function legPush(fig, log, { x = 0.1, hand = 0.29, z = [1.287, 1.273], gap = 0.045, bend = 7, how, body = {}, leg, time, first, alternate = false, ...rest }) {
  const place = { x, yaw: 4, z: 0 }, H = palm(fig, log, 8), b = new Plank(fig, { hand: H, feet: place }), spot = placed(H, hand, 1.142);
  const lay = (at, u) => {
    b.blades(lerp(-13, 8, u)); b.spine = { flexion: SPINE.map((v, i) => v + (body.spine ?? NONE)[i] * (1 - u)), side_bend: 0, rotation: 0 }; b.neck = { flexion: -4, rotation: 0 };
    b.lay({ at, line: 1.5 + (body.line ?? 0) * (1 - u) });
  };
  const top = level(b, (at) => lay(at, 1), { z: z[1], spot, bend }), down = level(b, (at) => lay(at, 0), { z: z[0], gap });
  const pose = (u) => { lay(down.clone().lerp(top, u), u); b.props(spot, how); const { free, k, ...o } = leg(b, u); return k > 0 ? fly(b, place, free, k, o) : b.info.legs.r; };
  for (const u of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) { const r = pose(u); log(`${u}: ${report(b, r)}`); }
  const c = clock(time, { first, half: alternate });
  return film(b, log, { dur: c.total, phases: c.phases, ...(alternate ? { rest: swap(fig, neutral(time, first, 'top')) } : {}), pose: (t) => { const { id, x: v } = c.k(t); pose(id === 'top' ? 1 : id === 'touch' ? 0 : id === 'up' ? ease(v, 0, 1) : 1 - ease(v, 0, 1)); }, gear: () => { pose(1); return [mat(b, { from: -0.18, width: 0.9, more: 0.02 })]; }, ...rest });
}
/** Направление опорной ноги (от таза к стопе), поднятое на a °. */
export const raised = (b, a) => { const d = b.joint('foot_l').sub(b.joint('thigh_l')); return d.setX(0).normalize().applyQuaternion(spin(X, a)); };
export { V, X, rad, spin, toElbow };
