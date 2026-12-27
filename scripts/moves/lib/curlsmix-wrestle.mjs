// Армрестлинг на блоке: тяга на себя, «чашечка» пальцами и кистью, повороты предплечья с ремнём (стойка с ремнём — twiststrap в src/body/gear/curlsmix.ts).
import * as THREE from 'three';
import { V, lerp, rad, round } from './kit.mjs';
import { X, Y, Z, cm } from './body.mjs';
import { elbowOnly, square } from './base.mjs';
import { shortest, wheelOf } from './cable.mjs';
import { cycle } from './cycle.mjs';
import { rolling } from './grips-fingers.mjs';
import { onLap, turnHand, wristOf } from './wrists-lap.mjs';

const LINE = 0.062, WHEEL = 0.045, OFF = 0.009, END = 0.262; // те же размеры, что в cable.ts и raises.ts
const HAND = /^(hand|index|middle|ring|little|thumb)(_\d\d)?_r$/;
/** Доля отрезка от a до b, плавно. */
const part = (u, a, b) => { const k = Math.min(1, Math.max(0, (u - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Ролик отдельной стойки { at, turn, pulley }. */
const wheelAt = ({ at: [x, z], turn, pulley }) => V(0, 0, LINE + WHEEL).applyAxisAngle(Y, rad(turn)).add(V(x, pulley, z));
/** Сколько троса между роликом w и его концом p. */
const ropeTo = (w, p) => Math.sqrt(w.distanceTo(p) ** 2 - WHEEL ** 2);
const quat = (g) => new THREE.Quaternion(g[3], g[4], g[5], g[6]);

/**
 * Тяга на себя в стойке армрестлера: правый бок к блоку, рукоять в правой руке, кисть всё время согнута «чашечкой».
 * turn — насколько блок правее того, куда человек смотрит, °; far — от кисти на полпути до передней трубы стойки. feet — стопы { r, l }; [начало, конец]: hips — насколько таз сдвинут к блоку, м,
 * r — радиус рукояти, rest(b) — куда деть левую руку. lean — наклон тела к блоку, °, raise — на сколько плечо поднято вперёд от отвеса, °, bend — сгиб локтя, °; aside — локоть в сторону от тела; inward — предплечье к середине, °; twist — 90: ладонь к себе.
 */
export function backPressure(b, log, { turn, far, pulley, feet, high, hips, lean, raise, bend, aside, inward, twist, wrist, girdle, r, rest, rhythm, levels, picked = 5 }) {
  const c = V(-Math.sin(rad(turn)), 0, Math.cos(rad(turn))), m0 = c.clone().applyAxisAngle(Y, rad(inward)), away = V(-Math.cos(rad(turn)), 0, -Math.sin(rad(turn)));
  const mid = V((feet.l.x - feet.r.x) / 2, high, (b.arch(feet.r) + b.arch(feet.l)) / 2 - 0.05);
  const body = (u) => {
    const l = lerp(...lean, u);
    b.pitch = l * c.z; b.roll = l * c.x;
    b.hipsAt(mid.clone().addScaledVector(c, lerp(...hips, u)));
    b.steps(feet);
    Object.assign(b.arm.r, { protraction: lerp(...girdle, u), elevation: 0 });
  };
  const way = (u) => {
    const a = rad(lerp(...raise, u)), d = V(0, -Math.cos(a), 0).addScaledVector(c, Math.sin(a)).addScaledVector(away, lerp(...aside, u)).normalize();
    return { u: d, m: square(d, m0), bend: lerp(...bend, u), twist, wrist, axis: null };
  };
  const put = (u, iters) => { body(u); return elbowOnly(b, 'r', { ...way(u), iters }); };
  body(0.5); rest?.(b); b.aim('r', way(0.5)); put(0.5, 150);
  const H = b.hand('r').hold.clone(), post = { at: [round(H.x + far * c.x), round(H.z + far * c.z)], turn: 180 - turn, pulley }, W = wheelAt(post);
  const u0 = rhythm.u(0, 'r');
  for (let i = 0; i <= 12; i++) put(lerp(0.5, u0, i / 12), 80);
  let worst = 0;
  const res = cycle(b, log, { rhythm, levels, grips: 'r', gear: () => [], pose: (u) => { worst = Math.max(worst, put(u, 40).error); return {}; } });
  const ends = res.extra.grip.map((g) => {
    const p = V(g[0], g[1], g[2]), x = X.clone().applyQuaternion(quat(g)), y = W.clone().sub(p), tilt = 90 - y.angleTo(x) * 57.3;
    y.addScaledVector(x, -y.dot(x)).normalize();
    return { rope: ropeTo(W, p.addScaledVector(x, OFF).addScaledVector(y, END)), tilt };
  });
  for (const u of [0, 1]) { for (let i = 0; i < 4; i++) put(u, 60); const h = b.hand('r'), k = b.com(); log(`${u ? 'конец' : 'начало'}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, центр тяжести ${cm(k.x)} ${cm(k.z)}, ${b.text()}`); }
  log(`стойка ${post.at.map(cm).join(' ')}, ошибка до ${worst.toFixed(1)}, трос от ${cm(Math.min(...ends.map((e) => e.rope)))} до ${cm(Math.max(...ends.map((e) => e.rope)))} см, рукоять к тросу наискось до ${Math.max(...ends.map((e) => Math.abs(e.tilt))).toFixed(0)}°`);
  res.extra.gear = [{ kind: 'onecable', ...post, r, side: 'r', rope: round(Math.min(...ends.map((e) => e.rope))), picked }];
  return res;
}

/**
 * «Чашечка» сидя: предплечье на бедре ладонью вверх, одиночная рукоять на нижнем блоке C (lowcable). Внизу пальцы раскрыты и рукоять висит на их кончиках,
 * потом сжимаются пальцы, за ними сгибается кисть. range — кисть [внизу, наверху], °; open и thumb — раскрытые пальцы (rolling), fingers — какую часть пути работают пальцы, bending — когда гнётся кисть.
 */
export function cupping(fig, b, log, { lap, range, r, closed, open, thumb, slant, fingers = [0, 0.62], bending = [0.28, 1], rest, rhythm, levels, C, gear }) {
  const L = onLap(b, lap, log);
  rest?.(b);
  const hold = rolling(fig, { r, closed, slant, open, thumb }, log), shin = b.patch('перед рукой', /^(thigh|shin|foot|toes)(_ease\d)?_r$/), fist = b.patch('кулак', HAND, undefined, 0.5);
  const pose = (u) => { b.grasp(hold(part(u, ...fingers)), ['r']); turnHand(b, L.hand(lerp(...range, part(u, ...bending)))); return { at: { r: b.hand('r').hold.clone() } }; };
  const hook = ({ hold: h, dir }) => { const p = h.clone().setX(h.x - C.x), y = wheelOf(C).sub(p); y.addScaledVector(dir, -y.dot(dir)).normalize(); return p.addScaledVector(dir, OFF).addScaledVector(y, END); };
  for (const [u, name] of [[0, 'внизу'], [0.5, 'на полпути'], [1, 'наверху']]) {
    pose(u);
    const h = b.hand('r'), P = b.surface(shin), F = b.surface(fist), e = hook(h).setX(h.hold.x), W = wheelOf(C).setX(C.x), v = V(0, 0, 0);
    let near = Infinity, touch = Infinity;
    for (let i = 0; i < P.length; i += 3) for (let k = 0; k <= 12; k++) near = Math.min(near, v.set(P[i], P[i + 1], P[i + 2]).distanceTo(e.clone().lerp(W, k / 12)));
    for (let i = 0; i < F.length; i += 9) for (let k = 0; k < P.length; k += 9) touch = Math.min(touch, Math.hypot(F[i] - P[k], F[i + 1] - P[k + 1], F[i + 2] - P[k + 2]));
    log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, кисть [к ладони, к мизинцу, скручена] ${wristOf(b).map((a) => a.toFixed(0)).join(' ')}°, трос до ноги ${cm(near)} см, кулак до ноги ${cm(touch)} см`);
  }
  return cycle(b, log, { rhythm, pose, levels, grips: 'r', warm: false, gear: (frames) => [{ ...C, r, rope: shortest(C, frames.map((f) => hook(b.hand('r', f.world)))) }, ...gear] });
}

/** Сечение правого кулака поперёк предплечья: [к мизинцу, из ладони], м, по кругу; half — половина ширины ремня, skin — насколько он дальше от кожи. */
function section(b, half, skin) {
  const P = b.surface(b.patch('кулак целиком', HAND)), { hold } = b.hand('r'), q = quat(b.grip('r', b.world())), [x, y, z] = [X, Y, Z].map((a) => a.clone().applyQuaternion(q)), pts = [], v = V(0, 0, 0), out = [];
  for (let i = 0; i < P.length; i += 3) if (Math.abs(v.set(P[i], P[i + 1], P[i + 2]).sub(hold).dot(z)) < half + 0.002) pts.push([v.dot(x), v.dot(y)]);
  for (let i = 0; i < 36; i++) {
    const c = Math.cos(i * Math.PI / 18), s = Math.sin(i * Math.PI / 18), far = pts.reduce((a, p) => (p[0] * c + p[1] * s > a[0] * c + a[1] * s ? p : a));
    out.push([round(far[0] + c * skin), round(far[1] + s * skin)]);
  }
  return out;
}

/**
 * Поворот предплечья с ремнём: локоть у бока согнут под прямым углом и не двигается. from и to — куда смотрит ладонь, °: 0 — вверх, 180 — вниз (через «большой палец вверх»).
 * side — где стойка: −1 — справа, 1 — слева; far — её передняя труба от середины тела. Ремень выходит из кулака у большого пальца, и трос тянет ладонь обратно.
 * strap — { width, long, out: [выступ у большого пальца, у мизинца] }.
 */
export function strapTurn(b, log, { from, to, side, far, u, wrist = 0, r, strap, rhythm, levels, picked = 3 }) {
  const m = square(u, Z), way = (k) => { const a = lerp(from, to, k); return { u, m, bend: 90, twist: 90 - a, axis: V(Math.cos(rad(a)), -Math.sin(rad(a)), 0), wrist }; };
  b.aim('r', way(0));
  for (let i = 0; i < 3; i++) elbowOnly(b, 'r', { ...way(0), iters: 150 });
  const holds = [b.hand('r').hold.clone()], hull = section(b, strap.width / 2, 0.0036);
  for (let i = 1; i <= 12; i++) { elbowOnly(b, 'r', { ...way(i / 12), iters: 80 }); if (i % 6 === 0) holds.push(b.hand('r').hold.clone()); }
  const h1 = b.hand('r'), post = { at: [side * far, round(h1.hold.z)], turn: -90 * side, pulley: round(holds[1].y) }, W = wheelAt(post), u0 = rhythm.u(0, 'r');
  for (let i = 0; i <= 12; i++) elbowOnly(b, 'r', { ...way(lerp(1, u0, i / 12)), iters: 80 });
  let worst = 0, drift = 0;
  const E = b.hand('r').elbow.clone();
  const res = cycle(b, log, { rhythm, levels, grips: 'r', gear: () => [], pose: (k) => { worst = Math.max(worst, elbowOnly(b, 'r', way(k)).error); drift = Math.max(drift, b.hand('r').elbow.distanceTo(E)); return {}; } });
  // трос короче всего, пока ремень не обёрнут вокруг кисти: он идёт прямо из кулака к ролику
  const ropes = res.extra.grip.map((g) => { const x = X.clone().applyQuaternion(quat(g)), a = V(g[0], g[1], g[2]).addScaledVector(x, -strap.out[0]); return ropeTo(W, a.addScaledVector(W.clone().sub(a).normalize(), strap.long + 0.084)); });
  log(`рукоять в начале, посередине и в конце: ${holds.map((p) => p.toArray().map(cm).join(' ')).join(' | ')}; локоть ${E.toArray().map(cm).join(' ')} сдвигается до ${cm(drift)} см, ошибка до ${worst.toFixed(1)}, ${b.text()}`);
  log(`сечение кулака: к мизинцу от ${cm(Math.min(...hull.map((p) => p[0])))} до ${cm(Math.max(...hull.map((p) => p[0])))}, из ладони от ${cm(Math.min(...hull.map((p) => p[1])))} до ${cm(Math.max(...hull.map((p) => p[1])))} см; трос ${cm(Math.min(...ropes))} см`);
  res.extra.gear = [{ kind: 'twiststrap', ...post, rope: round(Math.min(...ropes)), picked, r, ...strap, over: Math.sign(to - from) < 0 ? 1 : -1, hull }];
  return res;
}
