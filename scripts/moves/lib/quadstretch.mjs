// Растяжка сгибателей и передней поверхности бедра: выпад с коленом на коврике и на весу, стопа на скамье; руки на поясе, на бедре, над головой.
// Мир: y вверх, пол y = 0, лицом к +z; правая сторона — x < 0 и работает она. Углы — в градусах, длины — в метрах.
import { V, lerp, rad } from './kit.mjs';
import { Y, Z, flipQ } from './body.mjs';
import { onBall } from './calves-raise.mjs';
import { onWaist } from './calves3-hold.mjs';
import { armTo } from './flow-limbs.mjs';
import { part, s5 } from './hamstretch.mjs';
import { palmOn } from './stretch2-skin.mjs';
import { bisect, table } from './yoga4.mjs';
import { F, SHIN, THIGH, kneel, shinDown } from './yoga-floor.mjs';

const ramp = (x, r) => (x <= 0 ? 0 : x < r ? r * ((x / r) ** 3 - (x / r) ** 4 / 2) : x - r / 2);
/** Ход, который мягко начинается у a и до самого конца не замирает: на последнем выдохе видно, что поза стала глубже. r — какая доля уходит на разгон. */
export const late = (u, a = 0, r = 0.5) => ramp((u - a) / (1 - a), r) / (1 - r / 2);
/** Ход, который начинается сразу и мягко заканчивается у b. */
export const early = (u, b = 1, r = 0.5) => 1 - late(1 - u, 1 - b, r);

/**
 * Выпад на коврике: правое колено и подъём стопы лежат, левая стопа стоит впереди. a — [в начале, в конце]: на сколько ° бедро над коленом наклонено вперёд;
 * sink — колено чуть вдавлено в коврик. Возвращает set(k): поставить таз и обе ноги, k — доля пути таза вперёд.
 */
export function kneelLunge(b, { knee, foot, a, drop = 27, sink = 0.005 }) {
  const f = { x: 0.11, y: F, yaw: 4, ...foot }, skin = b.patch('колено r снизу', /^(shin(_ease\d)?|thigh_ease2)_r$/);
  const put = (k, y) => {
    const K = shinDown(b.fig, { ...knee, drop, knee: y }), t = rad(lerp(...a, k));
    for (let i = 0; i < 3; i++) { const h = b.joint('thigh_r'), L = Math.sqrt(THIGH ** 2 - (h.x - K.K.x) ** 2); b.shift.y += K.K.y + L * Math.cos(t) - h.y; b.shift.z += K.K.z + L * Math.sin(t) - h.z; }
    return { r: kneel(b, 'r', K), l: b.step('l', f) };
  };
  const rise = table(4, (k) => [bisect((y) => { put(k, y); return b.gap(skin, Y, F) + sink; }, 0.03, 0.075, 12)]);
  return (k) => put(k, rise(k)[0]);
}

/** Обе кисти на поясе: правая ложится один раз и дальше едет вместе с тазом, левая — её отражение (таз не повёрнут и не наклонён вбок). */
export function onHips(b, more = {}, log) {
  b.setArm('r', { flexion: 0, abduction: 8, elbow: 12, supination: -80 });
  const hold = onWaist(b, 'r', { wrist: -45, ...more }, log);
  return (iters = 25) => { const r = hold(iters); b.fingers.l = b.fingers.r; b.mirror('r', ['arm']); return r; };
}

/**
 * Прямая рука s идёт вперёд и вверх: a — угол от отвеса, ° (0 — висит, 180 — над головой), out — [внизу, вверху] на сколько ° она отведена наружу,
 * tilt — наклон вслед за корпусом, ° (плюс — влево). Ладонь смотрит внутрь, локоть — назад, вниз, а над головой вперёд.
 */
export function raiseArm(b, H, s, a, { out = [8, 3], tilt = 0, long = 0.507, straight = 3 } = {}) {
  const m = s === 'r' ? 1 : -1, t = rad(a), o = rad(lerp(...out, a / 180)), turn = (v) => v.applyAxisAngle(Z, rad(-tilt * Math.max(0, -Math.cos(t))));
  const dir = turn(V(-m * Math.sin(o), -Math.cos(t) * Math.cos(o), Math.sin(t) * Math.cos(o))), n = V(-m, 0, 0);
  n.addScaledVector(dir, -n.dot(dir)).normalize();
  return armTo(b, s, { p: (S) => S.clone().addScaledVector(dir, long), q: palmOn(H, s, n, dir), pole: turn(V(-m * 0.35, -Math.sin(t), -Math.cos(t))) }, { straight });
}

/** Кисть и предплечье между двумя положениями руки { supination, fixed } (их оставляет armTo): roll — насколько повернулось предплечье, wrist — насколько распрямилось запястье. */
export function unroll(b, s, from, to, roll, wrist) { b.arm[s] = { ...b.arm[s], supination: lerp(from.supination, to.supination, roll), fixed: from.fixed.clone().slerp(to.fixed, wrist) }; }
/** Горка: 0 у a и у b, 1 посередине. */
export const bump = (u, a, b) => (u <= a || u >= b ? 0 : Math.sin((Math.PI * (u - a)) / (b - a)) ** 2);
/** Самая низкая точка кисти s над полом (или другим уровнем), м. */
export const handLow = (b, s, y = 0) => b.gap(b.patch('кисть низ ' + s, new RegExp(`^(hand|index|middle|ring|little|thumb)\\w*_${s}$`)), Y, y);

/**
 * Правая рука идёт через сторону вверх: k = 0 — висит у бедра, 1 — над головой, ладонь к середине. Углы считаются в осях груди turn (кватернион), поэтому рука продолжает наклонённый корпус;
 * a — [внизу, вверху]: угол от «вниз», °; bend — [внизу, вверху] сгиб локтя.
 */
export function sideArm(b, turn, k, { a = [10, 177], bend = [14, 16], fore = [0.04, 0.12], twist = [-6, 36], hand = 2 } = {}) {
  const t = rad(lerp(...a, k)), at = (v) => v.applyQuaternion(turn), blend = (p, q, r) => p.multiplyScalar((1 - k) ** 2).addScaledVector(q, 2 * k * (1 - k)).addScaledVector(r, k * k);
  b.aim('r', { u: at(V(-Math.sin(t), -Math.cos(t), lerp(...fore, k))), m: at(blend(V(0.25, 0, 1), V(0, 0.5, 0.9), V(1, 0, 0.3))), bend: lerp(...bend, k), twist: lerp(...twist, k * k) });
  Object.assign(b.arm.r, { hand, deviation: 0, fixed: undefined });
}

/**
 * Нога s между стойкой и поднятым положением: w = 0 — стоит на стопе foot, 1 — поднята под углами up = { flexion, abduction, rotation, knee, foot } (отведение для любой ноги — наружу).
 * Голень сгибается чуть раньше бедра (lead меньше 1), поэтому стопа не метёт пол. heel = [в стойке, при отрыве] — на сколько ° поднята пятка: нога отрывается от пола с носка
 * и встаёт тоже с носка, а подушечка до отрыва стоит на месте. Возвращает то же, что Body.step.
 */
export function liftLeg(b, s, foot, up, w, lead = 0.75, heel = null) {
  // w идёт по той же кривой, что и время фазы: x — доля времени. Сначала отрывается пятка, потом уходит вверх вся нога
  const x = w <= 0 ? 0 : w >= 1 ? 1 : bisect((v) => s5(v) - w, 0, 1, 24), g = heel ? part(x, 0.1, 1) : w;
  const l = b.step(s, heel ? { ...foot, heel: lerp(...heel, part(x, 0, 0.42)) } : foot);
  if (g <= 0) return l;
  const a = b.leg[s], to = (n, o) => { const q = b.rig.compose(b.id(`${n}_r`), o); return s === 'r' ? q : flipQ(q); }, k = g ** lead;
  b.leg[s] = {
    thigh: { quat: a.thigh.quat.clone().slerp(to('thigh', { flexion: up.flexion, abduction: up.abduction ?? 0, rotation: up.rotation ?? 0 }), g) },
    shin: { flexion: lerp(a.shin.flexion, up.knee, k) }, foot: { quat: a.foot.quat.clone().slerp(to('foot', { dorsiflexion: up.foot ?? 0 }), k) },
    toes: a.toes.quat ? { quat: a.toes.quat.clone().slerp(to('toes', {}), part(x, 0.2, 0.75)) } : {},
  };
  return l;
}

/** Правая стопа сзади на подушечке: z — основание пальцев, tilt — на сколько ° поднята пятка. Колено всегда смотрит вниз, поэтому прямая нога не крутится. */
export function onToes(b, { x, z, y = F, yaw = 5 }, tilt, pole = V(0, -1, 0)) {
  const f = onBall(b.fig, { x, z, y, yaw }, tilt);
  return b.legTo('r', { p: f.p, q: f.q, toes: f.toes, pole });
}
/** Где стоять основанию пальцев, чтобы колено задней ноги было согнуто на knee °, когда таз уже на месте. */
export function behind(b, { x, y = F, yaw = 5 }, tilt, knee) {
  const h = b.joint('thigh_r'), L = Math.sqrt(THIGH ** 2 + SHIN ** 2 + 2 * THIGH * SHIN * Math.cos(rad(knee)));
  return bisect((z) => onBall(b.fig, { x, z, y, yaw }, tilt).p.distanceTo(h) - L, h.z - 1, h.z - 0.3);
}
/** Самая низкая точка колена правой ноги над уровнем y, м. */
export const kneeAbove = (b, y = F) => b.gap(b.patch('колено r снизу', /^(shin(_ease\d)?|thigh_ease2)_r$/), Y, y);
export { F };
