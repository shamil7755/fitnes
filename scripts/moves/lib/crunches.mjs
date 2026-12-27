// Общее для скручиваний и подъёмов корпуса: корпус с поворотом, кисть, которая едет вместе с костью, пути рук, ноги «ромбом» и накрест.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, Y, Z, flip, flipQ, other, sign, spin, toLine } from './body.mjs';
import { along, evenly, glide, step } from './pilates-roll.mjs';
import { leg, legDir, trunkOf } from './pilates-supine.mjs';
import { minimize } from './solve.mjs';
import { armTo } from './flow-limbs.mjs';
import { crossArms } from './posterior-arms.mjs';
import { arc, armState, between, footTurn as soleTurn } from './asana-pose.mjs';
import { footTurn } from './yoga-floor.mjs';
import { F, ground, mix, sum } from './situps-floor.mjs';
import { into } from './stretch2-skin.mjs';
import { onDecline } from './presses.mjs';
import { air, backOf, behindEars, lieDown, settle } from './supine.mjs';
import { dress, openHand } from './hands.mjs';

export const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);
export const say = (v) => v.toArray().map((k) => (k * 100).toFixed(1)).join(' ');
/** Угол линии «таз — плечи» к полу, °: 0 — лёжа, 90 — корпус стоит отвесно. */
export const lean = (b, w = b.world()) => { const h = b.hips(w), s = b.joint('upper_arm_r', w).add(b.joint('upper_arm_l', w)).multiplyScalar(0.5).sub(h); return deg(Math.atan2(s.y, -s.z)); };

// ---------- корпус ----------
/**
 * Скручивание лёжа: ягодицы и поясница на коврике, голова и лопатки поднимаются. legs(u, s) ставит ноги.
 * top — сгибы наверху; turn и bend — поворот и наклон вбок по суставам при s = 1 (правый локоть к левому колену, грудь влево), reach — на сколько ° лопатка идёт за локтем.
 * Возвращает { low, B, put(u, s) }.
 */
export function curling(b, { legs, top = { spine: [8, 10, 13, 14, 12], neck: [5, 5, 4] }, turn = [4, 6, 9, 10, 10], bend = [0, 1, 2, 2, 1], head = 3, reach = 8, early = 0.35, want }, log) {
  const B = backOf(b), low = lieDown(b, F, () => legs(0, 0), { want }, log), base = Object.fromEntries(SIDES.map((k) => [k, b.arm[k].protraction]));
  const put = (u, s = 0) => {
    const lead = u * (1 + early * (1 - u)); // голова и верх спины поднимаются первыми
    b.spine = { flexion: low.spine.map((v, i) => lerp(v, top.spine[i], i > 2 ? lead : u)), rotation: turn.map((v) => v * s), side_bend: bend.map((v) => v * s) };
    b.neck = { flexion: mix(low.neck, top.neck, lead), rotation: head * s };
    for (const k of SIDES) b.arm[k].protraction = base[k] - sign(k) * reach * s;
    let out;
    for (let i = 0; i < 2; i++) { settle(b, F, [[B.seat, 0.004], [B.loin, 0.002]]); b.hipsAt(V(0, b.hips().y, 0)); out = legs(u, s); }
    return out;
  };
  return { low, B, put };
}

/** Когда сгибается каждый сустав позвоночника снизу вверх, шея и таз — доли пути (как в rise из situps-floor). */
const BEND = [[0.36, 0.8], [0.28, 0.7], [0.2, 0.6], [0.1, 0.48], [0.03, 0.36]];
/**
 * Подъём до седа по частям: голова, лопатки, поясница, таз. top — { pitch, spine, neck } наверху; round — насколько спина круглее посередине пути, ° по суставам
 * (нужно, когда наверху она прямая); settled() — тело легло, ноги можно закрепить;
 * from и put(w) — с какой позы начинать и как положить тело на опору, если это не коврик. Возвращает { low, body(w), way(доля времени) → w }.
 */
export function sitting(b, { legs, from = null, put = null, top = { pitch: -14, spine: [7, 8, 9, 9, 7], neck: [3, 3, 2] }, round = null, ease = 0.4, want, knots = 48, pelvis = [0.12, 1], settled }, log) {
  const low = from ?? lieDown(b, F, legs, { want }, log), poses = [];
  settled?.();
  for (let i = 0; i <= knots; i++) {
    const w = i / knots, arch = round ? step(w, 0.02, 0.4) * (1 - step(w, 0.5, 1)) : 0;
    b.pitch = lerp(low.pitch, top.pitch, glide((w - pelvis[0]) / (pelvis[1] - pelvis[0]), 0.45));
    b.spine = { flexion: low.spine.map((v, j) => lerp(v, top.spine[j], step(w, ...BEND[j])) + (round?.[j] ?? 0) * arch) };
    b.neck = { flexion: low.neck.map((v, j) => lerp(v, top.neck[j], step(w, 0, 0.25)) + (round ? 3 * arch : 0)) };
    if (put) put(w); else ground(b, legs, lerp(4, 7, step(w, 0.3, 0.7)));
    poses.push(trunkOf(b));
    if (log && i % 12 === 0) log(`  ${w.toFixed(2)}: таз ${(b.pitch + 90).toFixed(0)}°, грудь ${(b.pitch + 90 + sum(b.spine.flexion)).toFixed(0)}°, линия корпуса ${lean(b).toFixed(0)}°`);
  }
  const body = (w) => { along(b, poses, w); return legs(); };
  const way = evenly((w) => { body(w); return [[1, b.joint('upper_arm_r')], [0.5, b.joint('head')], [0.5, b.joint('root')]]; }, { ease });
  return { low, poses, body, way };
}
/**
 * Подъём корпуса на скамье вниз головой: ноги держат валики. deck — скамья для onDecline, leg — ноги для air. Возвращает то же, что sitting, и ещё G — скамью для приложения.
 */
export function onBench(b, { deck = { top: 0.42, tilt: 20, width: 0.29, thick: 0.075, head: -0.4, length: 1.2 }, leg: L = { thigh: 15, shin: -76, x: 0.12, point: 18, out: 0.12, yaw: 8 }, top, sink = 0.012, ...more }, log) {
  // спина прижата к подушке, как к полу
  const flat = new Body(b.fig), curve = lieDown(flat, 0, () => SIDES.forEach((s) => air(flat, s, { ...L, thigh: 0 })), {}, log).spine, G = onDecline(b, { deck, sink: { hips: 0.012, back: 0.01, head: 0.004 }, spine: curve, ...L }, log);
  const a = rad(deck.tilt), n = V(0, Math.cos(a), -Math.sin(a)), d = deck.top * n.y, w0 = b.world(), feet = Object.fromEntries(SIDES.map((s) => [s, { p: b.joint('foot_' + s, w0), q: turnOf(w0[b.id('foot_' + s)]), pole: V(sign(s) * 0.12, 1, 0.4) }]));
  const B = backOf(b), parts = [b.patch('bench seat', /^(pelvis|thigh)/, (p) => p[1] > 0.7 && p[1] < 1), B.loin, B.ribs, B.blades, B.nape], hip = b.hips(), legs = () => SIDES.map((s) => b.legTo(s, feet[s]));
  const put = () => { for (let i = 0; i < 4; i++) { b.hipsAt(hip); legs(); const w = b.world(); hip.addScaledVector(n, -sink - Math.min(...parts.map((p) => b.gap(p, n, d, w)))); } b.hipsAt(hip); legs(); };
  const neck = b.neck.flexion, S = sitting(b, { legs, from: { pitch: b.pitch, spine: [...curve], neck: Array.isArray(neck) ? [...neck] : [neck, neck, neck] }, put, top, ...more }, log);
  return { ...S, G, n, d, legs };
}
/** Доля пути, на которой линия корпуса поднята на angle °. */
export const levelAt = (b, body, angle) => { let lo = 0, hi = 1; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; body(m); if (lean(b) < angle) lo = m; else hi = m; } return (lo + hi) / 2; };

// ---------- руки ----------
/** Руки скрещены на груди, ладони у противоположных плеч. */
const ARMS = {
  girdle: { protraction: 16, elevation: 0 },
  hands: { under: { wrist: [0.03, 1.23, 0.275], palm: [0.12, -0.25, -0.96], pole: [-0.5, -1, 0.5] }, over: { wrist: [0.05, 1.255, 0.322], palm: [-0.35, -0.38, -0.88], pole: [-0.5, -1, 0.7] } },
};
export const chestHug = (fig, b, log) => crossArms(fig, b, ARMS, log);

/** Кисть в мире сейчас: сустав, поворот, пальцы. */
export const handNow = (b, s, w = b.world()) => ({ p: b.joint('hand_' + s, w), q: turnOf(w[b.id('hand_' + s)]), fingers: b.fingers[s] });
/** Запомнить место кисти относительно кости: в любой позе вернёт, где ей быть, чтобы ехать вместе с ней. */
export function rides(b, s, bone, h = handNow(b, s)) {
  const inv = b.world()[b.id(bone)].clone().invert(), p = h.p.clone().applyMatrix4(inv), q = turnOf(inv).multiply(h.q);
  return (w = b.world()) => { const m = w[b.id(bone)]; return { p: p.clone().applyMatrix4(m), q: turnOf(m).multiply(q), fingers: h.fingers }; };
}
/** Поставить руку точно: h — { p, q, fingers }, pole — куда смотрит локоть; bone — в чьих осях задан pole (для правой руки, у левой он отражается). */
export function reachTo(b, s, h, pole, bone = null, opts) {
  if (h.fingers) b.fingers[s] = h.fingers;
  const o = s === 'r' ? pole.clone() : flip(pole);
  if (bone) o.applyQuaternion(turnOf(b.world()[b.id(bone)]));
  return armTo(b, s, { p: h.p, q: h.q, pole: o }, opts);
}

/**
 * Рука по направлениям: u — плечо, f — предплечье, palm — куда смотрит ладонь (для правой руки; у левой отражаются), H — кисть из openHand, fingers — свои пальцы (кулак),
 * bone — в чьих осях направления (null — в мире). Возвращает снимок руки для between и swingArm.
 */
export function armShape(b, s, { u, f, palm, H, fingers = H.fingers, girdle, bone = 'spine_05', tip = null }) {
  if (girdle) Object.assign(b.arm[s], girdle);
  const Q = bone ? turnOf(b.world()[b.id(bone)]) : null, side = (v) => { const o = (s === 'r' ? v.clone() : flip(v)).normalize(); return Q ? o.applyQuaternion(Q) : o; };
  const U = side(u), D = side(f), n = side(palm).negate(), d = tip ? side(tip) : D, q = s === 'r' ? H.turn(n, d) : flipQ(H.turn(flip(n), flip(d)));
  for (let i = 0; i < 5; i++) {
    const S = b.joint('upper_arm_' + s), E = S.clone().addScaledVector(U, 0.2708), p = E.clone().addScaledVector(D, 0.2476), pole = E.sub(S.add(p).multiplyScalar(0.5));
    b.fingers[s] = fingers; armTo(b, s, { p, q, pole });
  }
  return armState(b, s);
}
const num = (p = {}, q = {}, k) => Object.fromEntries([...new Set([...Object.keys(p), ...Object.keys(q)])].map((n) => [n, lerp(p[n] ?? 0, q[n] ?? 0, k)]));
export const blendFingers = (A, B, k) => Object.fromEntries([...new Set([...Object.keys(A), ...Object.keys(B)])].map((f) => [f, num(A[f], B[f], k)]));
/** Кисть на пути от места a к месту c: k = 0…1; bow — куда и на сколько путь выгибается посередине, м. */
export const blendHand = (a, c, k, bow = V(0, 0, 0)) => ({ p: a.p.clone().lerp(c.p, k).addScaledVector(bow, Math.sin(Math.PI * k)), q: a.q.clone().slerp(c.q, k), fingers: blendFingers(a.fingers, c.fingers, k) });
/** Рука s по дуге через углы суставов: от положения A к положению B в сторону M (снимки armState); k = 0…1. */
export function swingArm(b, s, A, M, B, k) {
  if (k <= 0 || k >= 1) return between(b, s, A, B, Math.min(1, Math.max(0, k)));
  between(b, s, A, M, k); const p = armState(b, s);
  between(b, s, M, B, k); const q = armState(b, s);
  return between(b, s, p, q, k);
}
/** Направление d, приподнятое так, чтобы его высота была не меньше low: добавляется сторона to, переход мягкий. Так локоть и кисть обходят пол. */
export function notBelow(d, low, to, soft = 0.03) {
  const y = d.y + soft * Math.log(1 + Math.exp((low - d.y) / soft)), at = (k) => d.clone().addScaledVector(to, k).normalize();
  if (y - d.y < 1e-5) return d.clone();
  let a = 0, z = 0.01;
  while (at(z).y < y && z < 20) { a = z; z *= 1.4; }
  for (let i = 0; i < 24; i++) { const m = (a + z) / 2; if (at(m).y < y) a = m; else z = m; }
  return at((a + z) / 2);
}
/** На сколько мм руки за головой выступают назад дальше затылка: на столько голова лёжа выше коврика. */
export function under(b, w = b.world()) {
  const inv = w[b.id('head')].clone().invert(), v = V(0, 0, 0), back = (re) => { const P = b.surface(b.patch('back ' + re, re), w); let z = Infinity; for (let i = 0; i < P.length; i += 3) z = Math.min(z, v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).z); return z; };
  return (back(/^head/) - Math.min(back(ARM_R), back(ARM_L))) * 1000;
}

/** Как глубоко одна часть тела входит в другую, мм (минус — внутри). */
export const deep = (b, A, C, w = b.world()) => into(b, b.patch('deep ' + A, A), b.patch('deep ' + C, C), w).mm;
export const ARM_R = /^(forearm|radius|hand|index_0\d|middle_0\d|ring_0\d|little_0\d|thumb_0\d)(_ease\d)?_r$/, ARM_L = /^(forearm|radius|hand|index_0\d|middle_0\d|ring_0\d|little_0\d|thumb_0\d)(_ease\d)?_l$/;

// ---------- ноги ----------
/**
 * Нога на весу точно по направлениям: thigh и shin — { up: ° от пола (0 — к ступням, 90 — вверх, больше 90 — к голове), out: ° наружу (минус — к середине) };
 * point — насколько вытянут носок, ° (0 — стопа под прямым углом к голени).
 */
export function limb(b, s, { thigh, shin, point = 30 }) {
  const k = sign(s), dir = ({ up, out = 0 }) => V(k * Math.sin(rad(out)), Math.cos(rad(out)) * Math.sin(rad(up)), Math.cos(rad(out)) * Math.cos(rad(up)));
  return legBy(b, s, { T: dir(thigh), S: dir(shin), point });
}
/** Нога по направлениям в мире: T — бедро, S — голень, front — куда смотрит колено (нужно, когда нога почти прямая), point — как в limb. */
export function legBy(b, s, { T, S, front, point = 30 }) {
  const long = (n) => b.rig.joints[b.id(n + '_' + s)].offset.length(), t = T.clone().normalize(), d = S.clone().normalize();
  const H = b.joint('thigh_' + s), K = H.clone().addScaledVector(t, long('shin')), p = K.clone().addScaledVector(d, long('foot')), f = (front ?? t).clone(), c = Math.cos(rad(point)), n = Math.sin(rad(point));
  f.addScaledVector(d, -f.dot(d)).normalize();
  const toe = f.clone().multiplyScalar(c).addScaledVector(d, n), up = d.clone().multiplyScalar(-c).addScaledVector(f, n);
  return b.legTo(s, { p, q: soleTurn(b, s, up, toe), pole: K.sub(H.add(p).multiplyScalar(0.5)).addScaledVector(f, front ? 0.01 : 0) });
}
/**
 * Прямые ноги лежат: икры и пятки на коврике, носки вверх. pin() запоминает, где они лежат (тело уже на коврике). put(r, l) ставит ноги: 0 — лежит, 1 — колено поднято (raise — как в limb);
 * поднятая стопа идёт от коврика по дуге.
 */
export function straightLegs(b, { inward = -1.5, turnout = 8, foot = { dorsiflexion: -16 }, toes = {}, raise = { thigh: { up: 66, out: 1 }, shin: { up: -48, out: 0 }, point: 34 } } = {}, log) {
  const pole = V(-Math.sin(rad(turnout)), Math.cos(rad(turnout)), 0), at = { a: -2.2, bend: 5 };
  const free = () => { leg(b, 'r', { dir: legDir('r', at.a, inward), bend: at.bend, pole, foot, toes }); b.mirror('r', ['leg']); };
  let flat = null;
  const pin = () => {
    const calf = b.patch('calf_r', /^shin(_ease\d)?_r/), heel = b.patch('foot_r', /^(foot|toes)_r/);
    const r = minimize([at.a, at.bend], ([a, k]) => { Object.assign(at, { a, bend: k }); free(); const w = b.world(); return [b.gap(calf, Y, F, w) * 1000 + 4, b.gap(heel, Y, F, w) * 1000 + 3]; }, [[-15, 8], [1, 20]], { h: 0.02, iters: 30 });
    Object.assign(at, { a: r.x[0], bend: r.x[1] }); free();
    flat = { p: b.joint('foot_r'), q: turnOf(b.world()[b.id('foot_r')]) };
    log?.(`ноги лежат: линия ${at.a.toFixed(1)}°, колено ${at.bend.toFixed(1)}°, голеностоп ${say(flat.p)}`);
  };
  const put = (r, l) => {
    if (!flat) return free();
    for (const [s, k] of [['r', r], ['l', l]]) {
      const side = (v) => (s === 'r' ? v.clone() : flip(v)), p0 = side(flat.p), q0 = s === 'r' ? flat.q : flipQ(flat.q);
      let p = p0, q = q0, up = side(pole);
      if (k > 1e-5) { limb(b, s, raise); p = p0.clone().lerp(b.joint('foot_' + s), k).add(V(0, 0.03 * Math.sin(Math.PI * k), 0)); q = q0.clone().slerp(turnOf(b.world()[b.id('foot_' + s)]), k); up = up.lerp(V(0, 1, 0), k); }
      b.legTo(s, { p, q, pole: up }); b.leg[s].toes = toes;
    }
  };
  return { put, pin };
}
/** Ноги ромбом: подошвы вместе, стопы наружным краем на коврике, колени разведены в стороны. z — голеностопы от таза, open — куда смотрит правое колено. */
export function diamond(b, { z = 0.36, open = V(-1, 0.3, 0), sink = 0.002 } = {}) {
  const { fig } = b, q = footTurn(fig, Z, V(-1, 0, 0)), part = b.patch('foot', /^(foot|toes)_r/), o = fig.joint(fig.pose({}).world, 'foot_r'), v = V(0, 0, 0);
  let x = -Infinity, y = Infinity;
  for (const i of part.ids) { v.fromArray(fig.rest.P, i * 3).sub(o).applyQuaternion(q); x = Math.max(x, v.x); y = Math.min(y, v.y); }
  const p = V(-0.0005 - x, F - sink - y, z);
  return () => { const r = b.legTo('r', { p, q, pole: open }); b.mirror('r', ['leg']); return r; };
}

// ---------- лёжа на боку ----------
/**
 * Лечь на левый бок (голова к +z, лицом к −x): таз, рёбра и плечо на коврике, голова на весу у верхней ладони, нижняя рука расслабленно лежит впереди на ребре ладони.
 * legs(u) ставит ноги. top — { roll, side, neck, twist } наверху: крен таза, боковые сгибы снизу вверх (плюс — вверх, к верхнему боку), шея, разворот груди к потолку по суставам, °;
 * open — тот же разворот внизу: грудь чуть повёрнута к потолку, и тело лежит на лопатке, а не на самом плече.
 * hand — нижнее запястье от плеча: вперёд, к голове, м; elbow — куда смотрит верхний локоть внизу и наверху, в осях груди. Возвращает { put(u), rest }.
 */
export function onSide(b, { legs, top, x = 0.15, spine = 3, neck = 3, drop = 8, open = [1, 3, 5, 6, 5], hand = [0.33, 0.22], elbow = [V(-1, 0.15, 0.1), V(-1, 0.05, 0.25)] }, log) {
  const { fig } = b, H = openHand(fig, { spread: 0, curl: [20, 26, 16], thumb: { thumb_01: { flexion: 4, abduction: 6, rotation: 0 }, thumb_02: { flexion: 14 }, thumb_03: { flexion: 14 } } });
  dress(b, H, ['l']);
  Object.assign(b, { yaw: -90, roll: 90, pitch: 0 });
  Object.assign(b.arm.l, { protraction: 28, elevation: 8 }); Object.assign(b.arm.r, { protraction: 4, elevation: 4 });
  const hip = b.patch('side hip', /^(pelvis|thigh)(_ease\d)?(_l)?$/, (p) => p[0] > 0.08 && p[1] > 0.5), ribs = b.patch('side chest', /^(spine_0\d|scapula_l|clavicle_l)$/, (p) => p[0] > 0.06 && p[1] > 1.1), arm = b.patch('side arm', /^upper_arm(_ease\d)?_l$/);
  const fore = b.patch('side fore', /^(forearm|radius)(_ease\d)?_l$/), fist = b.patch('side hand', /^(hand|index_0\d|middle_0\d|ring_0\d|little_0\d|thumb_0\d)_l$/), low = (part, w) => b.gap(part, Y, F, w);
  b.setArm('l', { flexion: 85, abduction: 0, rotation: 0, elbow: 60, supination: -80 }); b.setArm('r', { flexion: 0, abduction: 100, elbow: 120 });
  const rest = { roll: 90, y: F + 0.15, side: 0 };
  const pelvis = (roll) => { b.roll = roll; for (let i = 0; i < 2; i++) b.hipsAt(V(x, b.hips().y, 0)); };
  const shape = (u) => { const k = (v, w) => lerp(v, w, u); b.spine = { flexion: spine, side_bend: top.side.map((v) => k(rest.side, -v)), rotation: top.twist.map((v, i) => -k(open[i], v)) }; b.neck = { flexion: neck, side_bend: k(drop, -top.neck) }; };
  // нижняя рука: кисть лежит на ребре ладони и смотрит вдоль предплечья, локоть отведён к ногам и лежит на коврике (его высоту держит tilt)
  const spot = { y: F + 0.035, tilt: 0, d: V(-0.5, 0, 0.85) }, BETA = rad(48);
  let palm = null;
  const lay = () => {
    const sh = b.joint('upper_arm_l'), n = V(spot.d.z, 0, -spot.d.x).multiplyScalar(Math.cos(BETA)).addScaledVector(Y, -Math.sin(BETA));
    return (palm = { p: V(sh.x - hand[0], spot.y, sh.z + hand[1]), q: flipQ(H.turn(flip(n), flip(spot.d))), fingers: H.fingers });
  };
  const reach = () => reachTo(b, 'l', palm, flip(V(-0.6, spot.tilt, -0.8)));
  const under = () => { let r, a = -1.8, z = 1; for (let i = 0; i < 9; i++) { spot.tilt = (a + z) / 2; r = reach(); if (low(fore) < -0.004) a = spot.tilt; else z = spot.tilt; } return r; };
  b.hipsAt(V(x, rest.y, 0));
  for (let i = 0; i < 6; i++) {
    legs(0);
    for (let k = 0; k < 2; k++) { lay(); under(); spot.y -= low(fist) + 0.004; spot.d = b.joint('hand_l').sub(b.joint('forearm_l')).setY(0).normalize(); }
    const r = minimize([rest.roll, rest.y * 100, rest.side], ([roll, y, side]) => {
      Object.assign(rest, { roll, y: y / 100, side }); b.roll = roll; b.shift.y += y / 100 - b.hips().y; shape(0); lay(); reach();
      const w = b.world();
      return [(low(hip, w) + 0.018) * 1000, Math.min(low(ribs, w) + 0.01, low(arm, w) + 0.004) * 1000, (roll - 90) * 1.5, side * 1.2];
    }, [[75, 105], [5, 40], [-8, 8]], { h: 1e-2, iters: 20 });
    Object.assign(rest, { roll: r.x[0], y: r.x[1] / 100, side: r.x[2] }); pelvis(rest.roll);
  }
  const near = behindEars(b, { elbow: elbow[0] }, log), was = b.fingers.r; near.put(['r'], { iters: 80 });
  const head = rides(b, 'r', 'head');
  b.fingers = { r: was, l: H.fingers };
  const put = (u) => {
    shape(u); pelvis(lerp(rest.roll, top.roll ?? rest.roll, u));
    for (let i = 0; i < 3; i++) { legs(u); b.shift.y -= low(hip) + 0.018; }
    legs(u);
    return [reachTo(b, 'r', head(), elbow[0].clone().lerp(elbow[1], u), 'spine_05'), under()];
  };
  for (let i = 0; i < 3; i++) { put(0); lay(); }
  put(0);
  log?.(`на боку: таз ${say(b.hips())}, крен ${rest.roll.toFixed(1)}°, бок ${rest.side.toFixed(1)}° на сустав, плечи ${say(b.joint('upper_arm_l'))} | ${say(b.joint('upper_arm_r'))}, голова ${say(b.joint('head'))}, до коврика: рёбра ${(low(ribs) * 1000).toFixed(0)}, плечо ${(low(arm) * 1000).toFixed(0)}, предплечье ${(low(fore) * 1000).toFixed(0)}, кисть ${(low(fist) * 1000).toFixed(0)}, голова ${(low(b.patch('side head', /^head/)) * 1000).toFixed(0)} мм`);
  return { put, rest };
}
/** То же движение другой стороной: тело отражено слева направо, правые мышцы становятся левыми. Снаряды — только стоящие посередине (коврик). */
export function otherSide(fig, res) {
  const { rig } = fig, swap = (n) => n.replace(/([_@])([lr])$/, (_, a, s) => a + (s === 'r' ? 'l' : 'r')), pair = rig.joints.map((j) => rig.index.get(swap(j.name)));
  const frames = res.frames.map((f) => { const q = pair.map((k) => flipQ(f.q[k])), shift = flip(f.shift); return { ...f, q, shift, world: rig.world(q, shift) }; });
  return { ...res, frames, extra: { ...res.extra, levels: Object.fromEntries(Object.entries(res.extra.levels).map(([n, v]) => [swap(n), v])) } };
}

/** Мягкая поперечина над стопами: касается подъёма у обеих ног и чуть вдавлена. Возвращает снаряд footbar. */
export function overInsteps(b, { r = 0.036, half = 0.215, ahead = 0.04, press = 0.005 } = {}) {
  const P = b.surface(b.patch('insteps', /^(shin|foot|toes)/)), a = b.joint('foot_r'), z = a.z + ahead;
  let y = a.y + 0.25;
  while (toLine(P, V(-half, y, z), V(-0.03, y, z)).gap > r - press) y -= 0.0005;
  return { kind: 'footbar', bar: [round4(y), round4(z)], r, half };
}
const round4 = (v) => Math.round(v * 1e4) / 1e4;
export { SIDES, THREE, arc, armState, between, V, X, Y, Z, deg, flip, flipQ, lerp, other, rad, sign, spin };
