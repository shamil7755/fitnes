// Части комплекса одной связкой: ладони всё время стоят на полу, а ноги по очереди переходят из опоры в опору —
// стопа у ладони, упор на носок, колено в стороне («лягушка»), колено под тазом, круг поднятым коленом («пожарный гидрант»).
// Голова — к +z, лицом вниз; правая сторона — x < 0. Углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, deg, lerp, rad, s5 } from './kit.mjs';
import { Body, SIDES, Y, cm, flip, flipQ, other, spin } from './body.mjs';
import { side, sideQ, twoHands } from './deadbug-prone.mjs';
import { armTo, footing, legBy } from './flow-limbs.mjs';
import { F, SHIN, THIGH, arc, armSpan, between, elbowBack, footTurn, legSpan, palmDown, shape, shinDown } from './yoga-floor.mjs';
import { thigh } from './quadruped.mjs';
import { cycle } from './cycle.mjs';
import { stairs } from './rollers2.mjs';

const say = (p) => p.toArray().map(cm).join(' ');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Плавно от 0 до 1, пока x идёт от a до b. */
export const glide = (x, a, b) => s5(clamp((x - a) / (b - a), 0, 1));
/** Горка 0 → 1 → 0 с мягкими краями. */
const hill = (x) => (x <= 0 || x >= 1 ? 0 : 16 * (x * (1 - x)) ** 2);
/** Направление от a к b, по дороге отклоняясь к m. */
const via = (a, m, b, k) => (m ? arc(arc(a, m, k), arc(m, b, k), k) : arc(a, b, k));

/** Правое колено лежит далеко в стороне, голень — назад, стопа развёрнута носком наружу и лежит внутренним краем. */
export function kneeWide(b, { x, z, out = 0.02 }) {
  const { fig } = b, foot = b.patch('стопа изнутри', /^(foot|toes)_r/), low = b.patch('колено изнутри', /^(thigh|shin)(_ease\d)?_r/, (p) => p[1] > 0.3 && p[1] < 0.5);
  const q = footTurn(fig, V(-1, 0, 0.12), V(0, 0, 1)), K = V(-x, F + 0.05, z), A = V(-x - out, F + 0.045, z - 0.399);
  for (let i = 0; i < 14; i++) {
    const h = b.hips();
    b.hipsAt(h.set(0, K.y + Math.sqrt(THIGH ** 2 - (x - 0.09) ** 2 - 0.05 ** 2), z - 0.05));
    const d = A.clone().sub(K); A.copy(K).addScaledVector(d, SHIN / d.length());
    b.legTo('r', { p: A, q, pole: K.clone().sub(b.joint('thigh_r')) });
    A.y -= b.gap(foot, Y, F) + 0.003; K.y -= (b.gap(low, Y, F) + 0.006) * 0.8;
  }
  return { K, p: A, q, toes: q };
}

/**
 * Человек, у которого ладони стоят на полу, а ноги переходят из опоры в опору.
 * spots — опоры правой ноги: { имя: { p, q, toes, K — колено, если оно лежит, axis — ось колена, если нет } }; левая отражается.
 * place({ x, y, z, roll, yaw, bend, form }) — таз и руки: наклон корпуса — такой, чтобы локти были согнуты на bend;
 * on(s, имя) — нога в опоре; between(s, a, c, k, { t, h }) — нога между двумя положениями, t и h — куда по дороге отклоняются бедро и голень.
 */
export function onPalms(fig, log, { hand = { x: 0.185, yaw: 6 }, out = 22 } = {}) {
  const b = new Body(fig), hands = twoHands(fig, log), palm = palmDown(hands.H, { ...hand, z: 0 }), W = { r: palm.p, l: flip(palm.p) }, part = {};
  for (const s of SIDES) { b.fingers[s] = hands.H.fingers; part[s] = b.patch('нога над полом ' + s, new RegExp(`^(thigh|shin|foot|toes)(_ease\\d)?_${s}$`), (p) => p[1] < 0.62); }
  b.pitch = 84; b.hipsAt(V(0, 0.45, -0.46));
  b.setArms({ flexion: 85, abduction: 8, rotation: 0, elbow: 6, supination: -120 });
  const pole = (s) => (S) => side(s, elbowBack(clamp(deg(Math.atan2(S.y - palm.p.y, palm.p.z - S.z)), 20, 120), out));
  const arms = () => Object.fromEntries(SIDES.map((s) => [s, armTo(b, s, { p: W[s], q: sideQ(s, palm.q), pole: pole(s) }, { straight: -8 })]));
  const place = ({ x = 0, y, z, roll = 0, yaw = 0, bend = 4, form }, times = 3) => {
    const far = armSpan(fig, bend), hip = V(x, y, z);
    shape(b, form); b.roll = roll; b.yaw = yaw;
    let r;
    for (let i = 0; i < times; i++) {
      const miss = (p) => { b.pitch = p; b.hipsAt(hip); const w = b.world(); return (SIDES.reduce((m, s) => m + b.joint('upper_arm_' + s, w).distanceTo(W[s]), 0) / 2 - far) * 100; };
      // наклон ищется рядом с прошлым кадром: метод Ньютона с ограниченным шагом
      let p = b.pitch, e = miss(p);
      for (let k = 0; k < 30 && Math.abs(e) > 1e-6; k++) { const d = (miss(p + 0.01) - e) / 0.01; p -= clamp(e / d, -6, 6); e = miss(p); }
      miss(p);
      r = arms();
    }
    return r;
  };
  /** Углы ноги, которая сейчас стоит, — для правой стороны: направления бедра и голени, ось колена, стопа и пальцы относительно голени. */
  const read = (s) => {
    const w = b.world(), H = b.joint('thigh_' + s, w), K = b.joint('shin_' + s, w), A = b.joint('foot_' + s, w), L = b.leg[s];
    return { t: side(s, K.clone().sub(H)).normalize(), h: side(s, A.sub(K)).normalize(), foot: sideQ(s, L.foot.quat), toes: L.toes.quat ? sideQ(s, L.toes.quat) : new THREE.Quaternion() };
  };
  const pelvisOf = (s) => b.world()[b.rig.joints[b.id('thigh_' + s)].parent];
  /** Нога в опоре spot. */
  const on = (s, spot) => {
    const own = { p: side(s, spot.p), q: sideQ(s, spot.q), toes: sideQ(s, spot.toes) };
    if (spot.K) { const K = side(s, spot.K), r = b.legTo(s, { ...own, pole: K.clone().sub(b.joint('thigh_' + s)) }); return { ...r, off: b.joint('shin_' + s).distanceTo(K) * 1000 }; }
    const a = side(s, spot.axis); if (s === 'l') a.negate();
    return { ...legBy(b, s, { ...own, axis: a }, pelvisOf(s)), off: 0 };
  };
  /** Поставить ногу по направлениям (для правой стороны). */
  const put = (s, { t, h, foot, toes }, axis0 = V(1, 0, 0)) => {
    const n = t.clone().cross(h), len = n.length(), a = n.addScaledVector(axis0, 0.3 * (1 - Math.min(1, len)) ** 2).normalize(), H = b.joint('thigh_' + s), p = side(s, t.clone().multiplyScalar(THIGH).addScaledVector(h, SHIN)).add(H);
    const ax = side(s, a); if (s === 'l') ax.negate();
    const r = legBy(b, s, { p, q: new THREE.Quaternion(), toes: new THREE.Quaternion(), axis: ax }, pelvisOf(s));
    b.leg[s].foot = { quat: sideQ(s, foot) }; b.leg[s].toes = { quat: sideQ(s, toes) };
    return r;
  };
  /** Нога как в опоре или свободная: free(s) уже отдаёт направления. */
  const pose = (s, what) => { if (typeof what === 'function') { const f = what(s); put(s, f); return f; } on(s, what); return read(s); };
  /** k — доля времени; thigh, shin, foot — [с какой, по какую] её часть двигаются бедро, голень и стопа; flat — к какой доле подошва встаёт вдоль пола. */
  const mix = (s, a, c, k, { t, h, axis, thigh: T = [0, 1], shin: B = [0, 1], sole: L = [0, 1], flat = false } = {}) => {
    if (k <= 0) return on(s, a);
    if (k >= 1) return on(s, c);
    const A = pose(s, a), C = pose(s, c), e = glide(k, ...L);
    const r = put(s, { t: via(A.t, t, C.t, glide(k, ...T)), h: via(A.h, h, C.h, glide(k, ...B)), foot: A.foot.clone().slerp(C.foot, e), toes: A.toes.clone().slerp(C.toes, e) }, axis);
    if (flat) { // к концу шага подошва уже лежит вдоль пола, хотя голень ещё наклонена
      const shin = new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('shin_' + s)]).invert(), L = b.leg[s];
      L.foot = { quat: L.foot.quat.slerp(shin.multiply(sideQ(s, c.q)), glide(k, ...flat)) };
    }
    return r;
  };
  /** Когда нога стоит в опоре: куда смотрит её колено (поперёк линии «таз — голеностоп») и куда — бедро (для правой стороны). */
  const bow = (s, spot) => {
    on(s, spot);
    const w = b.world(), H = b.joint('thigh_' + s, w), d = b.joint('foot_' + s, w).sub(H).normalize(), axis = b.rig.joints[b.id('shin_' + s)].dof.find(([n]) => n === 'flexion')[1].clone().transformDirection(w[b.id('thigh_' + s)]);
    return [side(s, d.cross(axis)).normalize(), side(s, b.joint('shin_' + s, w).sub(H)).normalize()];
  };
  /**
   * Шаг из опоры a в опору c: стопа идёт низкой дугой, бедро — от одного направления к другому, отклоняясь к thigh. up — высота дуги, м; out — на сколько стопа уходит наружу;
   * turn — добавка к наклону подошвы на полпути, °; ends — какую долю шага у его начала и конца колено смотрит как в опоре (у прямой ноги направление бедра этого не говорит).
   */
  const walk = (s, a, c, k, { up = 0.05, out: wide = 0, turn: more = 0, thigh: m, ends = [0.3, 0.3] } = {}) => {
    if (k <= 0) return on(s, a);
    if (k >= 1) return on(s, c);
    const e = glide(k, 0, 1), [n0, t0] = bow(s, a), [n1, t1] = bow(s, c), air = hill(e);
    let g;
    if (a.at && c.at) {
      const go = (n) => lerp(a.at[n] ?? 0, c.at[n] ?? 0, e);
      g = footing(fig).place('r', { x: go('x') + wide * air, z: go('z'), yaw: go('yaw'), phi: go('phi') + more * air, floor: F, clear: air * (2 - air) * up, loose: Math.min(1, 3 * air) });
    } else g = { p: a.p.clone().lerp(c.p, e).add(V(-wide * air, up * air * (2 - air), 0)), q: a.q.clone().slerp(c.q, e), toes: a.toes.clone().slerp(c.toes, e) };
    const d = g.p.clone().sub(side(s, b.joint('thigh_' + s))).normalize(), T = via(t0, m, t1, e), w0 = 1 - glide(k, 0, ends[0]), w1 = glide(k, 1 - ends[1], 1);
    const pole = T.addScaledVector(d, -T.dot(d)).normalize().multiplyScalar((1 - w0) * (1 - w1)).addScaledVector(n0, w0).addScaledVector(n1, w1);
    return b.legTo(s, { p: side(s, g.p), q: sideQ(s, g.q), toes: sideQ(s, g.toes), pole: side(s, pole) });
  };
  /** Сколько от ноги до коврика, мм. */
  const above = (s, w) => b.gap(part[s], Y, F, w) * 1000;
  return { b, W, palm, place, on, put, read, mix, walk, above, arms };
}

/**
 * Связка: «скалолаз» → «лягушка» → «пожарный гидрант» → снова «скалолаз». Возвращает { b, steps, pose(t), spots }.
 * Шаг: id — отрезок для подписей, dur — секунды, to — куда приходит корпус, legs — что делают ноги: имя опоры или [откуда, куда, как — см. mix],
 * rule — что держит высоту таза; go — доля шага, за которую едет корпус; rise — на сколько м таз на полпути отходит назад: на прямой опорной ноге он при этом поднимается и пропускает колено.
 */
export function limber(fig, log) {
  const Q = onPalms(fig, log), { b } = Q, sole = footing(fig), KNEE = 4, half = b.joint('thigh_l').distanceTo(b.joint('thigh_r')) / 2;
  const spot = (at, axis) => ({ ...sole.place('r', { ...at, floor: F }), at, axis }), tip = (z) => ({ x: 0.1, z, yaw: 2, phi: 64 }), turned = rad(36);
  const S = {
    toes: spot(tip(-1.22 - spot(tip(0)).p.z), V(1, 0, 0)),
    hand: spot({ x: 0.335, z: -0.06, yaw: 14, phi: 0 }, V(Math.cos(turned), 0, Math.sin(turned))),
    wide: kneeWide(b, { x: 0.35, z: -0.55 }),
  };
  { // голень на коврике подъёмом стопы вниз
    const u = shinDown(fig, { x: 0.1, z: -0.47 }), at = { x: 0.1, z: 0, yaw: 0, phi: 149 };
    at.z = u.A.z - spot(at).p.z;
    const a = spot(at); S.under = { ...a, K: a.p.clone().add(V(0, 0, Math.sqrt(SHIN ** 2 - (u.K.y - a.p.y) ** 2))).setY(u.K.y) };
    log(`голень на коврике: голеностоп ${say(u.A)} и ${say(a.p)}, колено ${say(S.under.K)}`);
  }
  const dir = (s) => (s === 'r' ? -1 : 1), arm = legSpan(fig, KNEE);
  /** Высота таза, если нога s стоит прямой на носке или коленом. */
  const byToes = (s, x, z) => { const a = side(s, S.toes.p); return a.y + Math.sqrt(arm ** 2 - (x + dir(s) * half - a.x) ** 2 - (z - a.z) ** 2); };
  const byKnee = (s, spot, x, z) => { const k = side(s, spot.K); return k.y + Math.sqrt(Math.max(0, THIGH ** 2 - (x + dir(s) * half - k.x) ** 2 - (z - k.z) ** 2)); };
  const solve = (f, lo, hi) => { const up = f(hi) > 0; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (f(m) > 0 === up) hi = m; else lo = m; } return (lo + hi) / 2; };
  // корпус в опорных позах
  const LUNGE = { spine: [5, 5, 4, 2, 0], neck: [-6, -6, -5], protraction: 8, elevation: -2 }, PLANK = { spine: [1, 1, 1, 1, 1], neck: [-3, -3, -3], protraction: 9, elevation: -4 };
  const FOUR = { spine: [0, 0, 0, 0, 0], neck: [-3, -4, -4], protraction: 6, elevation: -2 }, BACK = { spine: [2, 2, 2, 1, 1], neck: [-2, -2, -2], protraction: 6, elevation: 6 };
  const zs = { step: -0.5 }, xs = solve((x) => byKnee('r', S.under, x, zs.step) - byKnee('l', S.wide, x, zs.step), 0, 0.3), zb = solve((z) => byKnee('r', S.under, 0, z) - byToes('l', 0, z), -0.6, -0.42);
  const at = {
    right: { x: 0, z: -0.42, form: LUNGE, bend: 4 }, plank: { x: 0, z: -0.445, form: PLANK, bend: 4 }, left: { x: 0, z: -0.42, form: LUNGE, bend: 4 },
    half: { x: 0.04, z: -0.5, form: FOUR, bend: 5 }, fore: { x: 0, z: -0.49, form: FOUR, bend: 5 }, back: { x: 0, z: -0.8, form: BACK, bend: 8 },
    step: { x: xs, z: zs.step, form: FOUR, bend: 5 }, four: { x: 0, z: -0.47, form: FOUR, bend: 5 }, circleR: { x: 0.025, z: -0.47, form: FOUR, bend: 5 }, circleL: { x: -0.025, z: -0.47, form: FOUR, bend: 5 },
    reach: { x: 0, z: zb, form: FOUR, bend: 5 },
  };
  log(`таз на полпути к четверенькам сдвинут на ${cm(xs)} см; нога назад — таз в ${cm(zb)}; опоры: ${Object.entries(S).map(([k, v]) => `${k} ${say(v.p)}${v.K ? ` колено ${say(v.K)}` : ''}`).join('; ')}`);
  const T = (s) => (x, z) => byToes(s, x, z), K = (s, n) => (x, z) => byKnee(s, S[n], x, z);
  // «пожарный гидрант»: колено выписывает круг — назад, в сторону и вверх, вперёд, вниз
  const C = { side: 47, ahead: 34, up: 23 }, base = thigh({ side: C.side }), DOWN = V(0, -1, 0), c = DOWN.clone().applyQuaternion(base), up = V(-Math.cos(rad(C.side)), Math.sin(rad(C.side)), 0);
  const free = (f) => {
    const d = c.clone().addScaledVector(V(0, 0, 1), Math.tan(rad(C.ahead)) * Math.cos(rad(f))).addScaledVector(up, Math.tan(rad(C.up)) * Math.sin(rad(f))).normalize(), turn = new THREE.Quaternion().setFromUnitVectors(c, d).multiply(base);
    return (s) => ({ t: d, h: arc(V(0, 0, -1).applyQuaternion(turn), V(-0.1, 0.06, -1), 0.8), foot: relaxed.foot, toes: relaxed.toes, s });
  };
  let relaxed;
  { // носок у поднятой ноги чуть вытянут — как у колена на полу, только свободнее
    Q.place({ ...at.four, y: byKnee('r', S.under, 0, at.four.z), form: FOUR }); Q.on('r', S.under); relaxed = Q.read('r');
  }
  const round = (s, k) => { // k — доля всего круга вместе с подъёмом и опусканием колена
    const w = Math.min(glide(k, 0, 0.2), glide(1 - k, 0, 0.2)), f = -90 - 360 * glide(k, 0.02, 0.98) ** 1;
    const A = (Q.on(s, S.under), Q.read(s)), B = free(f)(s);
    return Q.put(s, { t: arc(A.t, B.t, w), h: arc(A.h, B.h, w), foot: A.foot.clone().slerp(B.foot, w), toes: A.toes.clone().slerp(B.toes, w) });
  };
  const step = { walk: { up: 0.05, thigh: V(-0.95, -0.5, 0), ends: [0.45, 0.3] } }, home = { walk: { ...step.walk, ends: [0.3, 0.45] } }, in_ = { t: V(-0.3, -0.3, 0.6), h: V(0, 0.25, -1) };
  const steps = [
    { id: 'hold', dur: 0.6, to: 'right', legs: { r: 'hand', l: 'toes' }, rule: T('l') },
    { id: 'climb', dur: 1.2, to: 'plank', legs: { r: ['hand', 'toes', home], l: 'toes' }, rule: T('l'), rise: 0.03 },
    { id: 'climb', dur: 1.2, to: 'left', legs: { r: 'toes', l: ['toes', 'hand', step] }, rule: T('r'), rise: 0.03 },
    { id: 'climb', dur: 0.5, to: 'left', legs: { r: 'toes', l: 'hand' }, rule: T('r') },
    { id: 'shift', dur: 1.2, to: 'half', legs: { r: 'toes', l: ['hand', 'wide', { walk: { up: 0.06, thigh: V(-1, -0.1, 0.3) } }] }, rule: null, ends: [T('r'), K('l', 'wide')] },
    { id: 'shift', dur: 1, to: 'fore', legs: { r: ['toes', 'wide', { walk: { up: 0.05, thigh: V(-0.8, -0.45, -0.1), ends: [0.4, 0.3] } }], l: 'wide' }, rule: K('l', 'wide') },
    { id: 'frog', dur: 1.3, to: 'back', legs: { r: 'wide', l: 'wide' }, rule: K('l', 'wide') },
    { id: 'frog', dur: 0.2, to: 'back', legs: { r: 'wide', l: 'wide' }, rule: K('l', 'wide') },
    { id: 'frog', dur: 1.2, to: 'fore', legs: { r: 'wide', l: 'wide' }, rule: K('l', 'wide') },
    { id: 'frog', dur: 1.3, to: 'back', legs: { r: 'wide', l: 'wide' }, rule: K('l', 'wide') },
    { id: 'frog', dur: 0.2, to: 'back', legs: { r: 'wide', l: 'wide' }, rule: K('l', 'wide') },
    { id: 'frog', dur: 1.2, to: 'fore', legs: { r: 'wide', l: 'wide' }, rule: K('l', 'wide') },
    { id: 'shift', dur: 1, to: 'step', legs: { r: ['wide', 'under', in_], l: 'wide' }, rule: K('l', 'wide') },
    { id: 'shift', dur: 1, to: 'four', legs: { r: 'under', l: ['wide', 'under', in_] }, rule: K('r', 'under') },
    { id: 'circle', dur: 3, to: 'circleR', legs: { r: 'round', l: 'under' }, rule: K('l', 'under'), there: true },
    { id: 'circle', dur: 3, to: 'circleL', legs: { r: 'under', l: 'round' }, rule: K('r', 'under'), there: true },
    { id: 'shift', dur: 1, to: 'reach', legs: { r: 'under', l: ['under', 'toes', { walk: { up: 0.04, ends: [0.3, 0.5] } }] }, rule: K('r', 'under') },
    { id: 'climb', dur: 1.5, to: 'right', legs: { r: ['under', 'hand', { t: V(-0.7, -0.5, 0.5), h: V(-0.1, 0.35, -1), thigh: [0, 0.9], shin: [0.2, 1], sole: [0.2, 1], flat: [0.35, 0.9] }], l: 'toes' }, rule: T('l'), go: [0.2, 1] },
  ];
  let clock = 0;
  for (const p of steps) { p.from = clock / 15; clock += Math.round(p.dur * 15); p.till = clock / 15; } // целое число кадров
  const total = clock / 15;
  /** Где корпус в начале шага i: там, куда пришёл прошлый; круг коленом начинается и кончается на четвереньках. */
  const was = (i) => { const p = steps[(i + steps.length - 1) % steps.length]; return p.there ? 'four' : p.to; };
  const pose = (t) => {
    const u = ((t % total) + total) % total, i = Math.max(0, steps.findIndex((p) => u < p.till - 1e-9)), p = steps[i], k = (u - p.from) / (p.till - p.from), a = at[was(i)], z = at[p.to];
    const e = p.there ? Math.min(glide(k, 0, 0.2), glide(1 - k, 0, 0.2)) : glide(k, ...(p.go ?? [0, 1])), m = k;
    const now = { x: lerp(a.x, z.x, e), z: lerp(a.z, z.z, e), bend: lerp(a.bend, z.bend, e), form: between(a.form, z.form, e) };
    now.z -= (p.rise ?? 0) * hill(k);
    now.y = p.rule ? p.rule(now.x, now.z) : lerp(p.ends[0](a.x, a.z), p.ends[1](z.x, z.z), e);
    const arms = Q.place(now), legs = {};
    for (const s of SIDES) { const l = p.legs[s]; legs[s] = l === 'round' ? round(s, k) : typeof l === 'string' ? Q.on(s, S[l]) : l[2].walk ? Q.walk(s, S[l[0]], S[l[1]], m, l[2].walk) : Q.mix(s, S[l[0]], S[l[1]], m, l[2]); }
    return { i, p, k, now, arms, legs };
  };
  return { ...Q, S, steps, total, pose, at };
}

/** Три части комплекса «Лимбер 11» по кругу; рядом с ковриком лежат ролик и мяч для первых трёх упражнений. */
export function limberLoop(fig, log, { levels, mat, roll, ball }) {
  const L = limber(fig, log), rhythm = stairs(L.steps.map((p) => [p.id, p.till - p.from, 1]));
  return cycle(L.b, log, { rhythm, pose: (_, t) => { L.pose(t); return { tracks: { roll: roll.at, ball: ball.at } }; }, levels, gear: () => [{ kind: 'mat', thick: F, ...mat }, roll.gear, ball.gear] });
}
