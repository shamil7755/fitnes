// Кольцо для пилатеса: под ладонями, коленями и лодыжками оно сжимается в овал и расправляется обратно.
// Мир и стороны — как у Body: правая сторона x < 0. Оси кольца: x — от правой накладки к левой, y — в плоскости кольца поперёк x.
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { SIDES, X, cm, flip, flipQ, sign } from './body.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { dress, openHand } from './hands.mjs';
import { armSpan } from './yoga-floor.mjs';

/** Кольцо для приложения: вместе с накладками 36 см в поперечнике. */
export const RING = { kind: 'springring', r: 0.167, pad: 0.013 };
/** От середины кольца до наружной стороны накладки, м; s — на сколько сантиметров кольцо у́же, чем в покое. */
export const half = (s) => RING.r + RING.pad - s / 200;
/** Поворот кольца по его осям. */
export const turned = (x, y) => { const a = x.clone().normalize(), z = a.clone().cross(y).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, z.clone().cross(a), z)); };
/** Где кольцо сейчас, для приложения: at = { c — середина, x, y — оси }, s — сжатие, см. */
export const track = ({ c, x = X, y }, s) => ({ ring: [...c.toArray().map((v) => round(v)), ...turned(x, y).toArray().map((v) => round(v, 1e5))], squeeze: [round(half(s) / half(0), 1e5)] });

/**
 * Кисти для кольца: открытые ладони прижаты к накладкам снаружи, длинные пальцы чуть обнимают обод. reach — от запястья до середины ладони, м, press — насколько ладонь вдавлена в накладку.
 * Возвращает put(at, s, { dir — куда смотрят пальцы, pole — куда смотрит локоть (для правой руки, левая отражается; или { r, l } — в мире для каждой) }).
 */
export function palms(b, { spread = -3, curl = [5, 7, 5], thumb = { thumb_01: { flexion: 0, abduction: 6, rotation: 0 }, thumb_02: { flexion: 8 }, thumb_03: { flexion: 10 } }, reach = 0.078, press = 0.004 } = {}, log) {
  const H = openHand(b.fig, { spread, curl, thumb }, log);
  dress(b, H);
  const put = (at, s, { dir, pole, straight = 4, sides = SIDES }) => sides.map((k) => {
    const n = (at.x ?? X).clone().normalize().multiplyScalar(sign(k)), d = (dir.r ? dir[k] : dir).clone(), o = pole.r ? pole[k] : k === 'r' ? pole : flip(pole);
    d.addScaledVector(n, -d.dot(n)).normalize();
    const q = k === 'r' ? H.turn(n, d) : flipQ(H.turn(flip(n), flip(d)));
    const p = at.c.clone().addScaledVector(n, half(s) - press + H.lift).addScaledVector(d, -reach);
    return { ...armTo(b, k, { p, q, pole: o }, { straight }), s: k };
  });
  return Object.assign(put, { lift: H.lift - press, reach });
}
/** Локти, запястья и чего не хватило рукам — для отчёта. */
export const armsText = (b, r) => `локти ${r.map((a) => a.bend.toFixed(0)).join(' и ')}°, запястья ${r.map((a) => wristOf(b, a.s).map((v) => v.toFixed(0)).join('/')).join(' и ')}, поворот ${r.map((a) => a.supination.toFixed(0)).join(' и ')}${r.map((a) => (a.miss > 0.05 ? `, РУКА ${a.s} НЕ ДОСТАЁТ ${a.miss.toFixed(1)} мм` : '')).join('')}`;

/**
 * Кольцо в почти прямых руках: d — куда смотрят руки (мир), y — ось кольца (по умолчанию оно лежит в плоскости рук, круг продолжает их), x — от правой ладони к левой, bend — сгиб локтей, °, out — насколько локти смотрят не только в стороны, но и туда, куда смотрел бы локоть опущенной руки: у вытянутых вперёд рук вниз, у поднятых — вперёд.
 * Плечи чуть идут за руками, поэтому место кольца уточняется в несколько проходов. Возвращает { at, r }.
 */
export function reaching(b, put, s, { d, y = d, x = X, bend = 14, out = 0.35, laps = 4 }) {
  const long = armSpan(b.fig, bend), side = x.clone().multiplyScalar(-1).addScaledVector(d, x.dot(d)).normalize(), front = d.clone().cross(side).normalize(), pole = { r: side.clone().addScaledVector(front, out), l: side.clone().multiplyScalar(-1).addScaledVector(front, out) };
  let at, r;
  for (let i = 0; i < laps; i++) {
    const w = b.world(), R = b.joint('upper_arm_r', w), S = R.clone().add(b.joint('upper_arm_l', w)).multiplyScalar(0.5), dx = half(s) + put.lift - Math.abs(R.sub(S).dot(x));
    at = { c: S.addScaledVector(d, Math.sqrt(long * long - dx * dx) + put.reach), x, y };
    r = put(at, s, { dir: d, pole });
  }
  return { at, r };
}
/** Плечи: лопатки одинаково у обеих рук. */
export const girdle = (b, g) => { for (const s of SIDES) Object.assign(b.arm[s], g); return b; };
/** Матрица сустава и точка в его осях: чтобы кольцо ехало вместе с грудной клеткой. */
export const rider = (b, p, joint = 'spine_05') => { const own = p.clone().applyMatrix4(b.world()[b.id(joint)].clone().invert()); return () => own.clone().applyMatrix4(b.world()[b.id(joint)]); };
export const say = (v) => v.toArray().map(cm).join(' ');

// ---------- кольцо между ногами ----------
const SKIN = { колени: ['(thigh|shin)', 0.3, 0.75], лодыжки: ['(shin|foot|toes)', 0, 0.34] };
/** Насколько кожа ноги side заходит в накладку кольца, м (минус — не достаёт до неё). Накладка чуть выпуклая: у краёв она отступает. */
export function intoPad(b, at, s, what, side = 'r', world = b.world()) {
  const [name, lo, hi] = SKIN[what], part = b.patch(`у кольца: ${what} ${side}`, new RegExp(`^${name}(_ease\\d)?_${side}`), (p) => p[1] > lo && p[1] < hi);
  const x = (at.x ?? X).clone().normalize(), n = x.clone().cross(at.y).normalize(), y = n.clone().cross(x), P = b.surface(part, world), v = V(0, 0, 0), k = -sign(side);
  let m = -Infinity;
  for (let i = 0; i < P.length; i += 3) { v.fromArray(P, i).sub(at.c); const h = v.dot(y); if (Math.abs(h) < 0.052 && Math.abs(v.dot(n)) < 0.022) m = Math.max(m, k * v.dot(x) - 1.6 * h * h); }
  return m + half(s);
}
/**
 * Кольцо зажато между ногами: open(k) разводит обе ноги (чем больше k, тем шире), spot() — где кольцо у таких ног ({ c, y }), what — «колени» или «лодыжки».
 * Возвращает (s) → { k, at }: ноги разведены ровно так, чтобы кожа вдавилась в накладки на sink; s — сжатие кольца, см.
 */
export function clasped(b, { open, spot, what, sink = 0.006, range: [lo, hi], steps = 15 }) {
  return (s) => {
    let a = lo, c = hi;
    for (let i = 0; i < steps; i++) { const k = (a + c) / 2; open(k); if (intoPad(b, spot(), s, what) > sink) a = k; else c = k; }
    const k = (a + c) / 2, leg = open(k), at = spot();
    return { k, leg, at, s, deep: intoPad(b, at, s, what) };
  };
}
/** Кольцо у коленей: на бёдрах, на up метров выше суставов; плоскость кольца — поперёк бедра, lean — на сколько ° она отклонена от него к голени. */
export const atKnees = (b, { up = 0.045, lean = 0 } = {}) => { const w = b.world(), K = b.joint('shin_r', w).setX(0), u = b.joint('thigh_r', w).setX(0).sub(K).normalize(), a = rad(lean), n = V(0, u.y * Math.cos(a) - u.z * Math.sin(a), u.y * Math.sin(a) + u.z * Math.cos(a)); return { c: K.addScaledVector(u, up), y: V(0, -n.z, n.y) }; };
/** Кольцо у лодыжек: лежит в плоскости обеих ног, середина — на up метров выше голеностопов. */
export const atAnkles = (b, { up = 0.02 } = {}) => { const w = b.world(), A = b.joint('foot_r', w).setX(0), u = b.joint('shin_r', w).setX(0).sub(A).normalize(); return { c: A.addScaledVector(u, up), y: u }; };
/**
 * То же, когда ноги разные (лёжа на боку): ось кольца идёт от правого голеностопа к левому, левая нога прижата к своей накладке на sink; правую приводит к другой накладке clasped.
 * s — сжатие, при котором ищется место.
 */
export function atLegs(b, s, { up = 0, sink = 0.006 } = {}) {
  const w = b.world(), R = b.joint('foot_r', w), L = b.joint('foot_l', w), mid = R.clone().add(L).multiplyScalar(0.5), y = b.hips(w).sub(mid).normalize(), x = L.sub(R);
  x.addScaledVector(y, -x.dot(y)).normalize();
  const at = { c: mid.addScaledVector(y, up), x, y };
  for (let i = 0; i < 3; i++) at.c.addScaledVector(x, sink - intoPad(b, at, s, 'лодыжки', 'l', w));
  return at;
}
/** Нога поворачивается целиком вокруг тазобедренного сустава на deg ° вокруг оси axis (мир); own — её углы в исходном положении. */
export function swung(b, s, own, axis, deg) {
  const p = new THREE.Quaternion().setFromRotationMatrix(b.world()[b.rig.joints[b.id('thigh_' + s)].parent]), r = new THREE.Quaternion().setFromAxisAngle(axis, rad(deg));
  b.leg[s] = { ...own, thigh: { quat: p.clone().invert().multiply(r).multiply(p).multiply(own.thigh.quat) } };
}
export { V };
