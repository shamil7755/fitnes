// Пилатес сидя и на лопатках: ноги рисуют круги, меняют скрест или меняются местами, руки держат голень или стопу.
// Голова — к −z, верх коврика — F.
import { V, lerp, rad } from './kit.mjs';
import { SIDES, Y, along, at, cm, elbowTo, flip, flipQ, sign } from './body.mjs';
import { bisect } from './bridges-floor.mjs';
import { THREE, arc, blendHand, handNow } from './crunches.mjs';
import { CLOSED, leg, legDir } from './pilates-supine.mjs';
import { mixHand } from './pilates-hold.mjs';
import { clasp, cushion, skinOf } from './pilates2-mat.mjs';
import { step } from './pilates-roll.mjs';
import { F } from './situps-floor.mjs';
import { footQ } from './still-yogab.mjs';

/**
 * Прямые сомкнутые ноги вместе идут по кругу. a — место на круге, °: 0 — выше всего, 90 — слева, 180 — ниже всего, 270 — справа;
 * up — середина круга над полом, °, size — его раствор в каждую сторону, °. Таз при этом неподвижен.
 */
export function legCircle(b, a, { up = 45, size = 10, inward = CLOSED.inward, turnout = CLOSED.turnout, bend = 3 } = {}) {
  const e = up + size * Math.cos(rad(a)), front = V(0, Math.cos(rad(e)), -Math.sin(rad(e))), q = new THREE.Quaternion().setFromAxisAngle(front, rad(size * Math.sin(rad(a)))), out = Math.sin(rad(turnout));
  return SIDES.map((s) => leg(b, s, { dir: legDir(s, e, inward).applyQuaternion(q), bend, pole: front.clone().add(V(sign(s) * out, 0, 0)).applyQuaternion(q) }));
}

/** Место на голени ноги s (от колена, м), до которого рука hand дотягивается почти прямой: far — от плечевого сустава до середины ладони, м. */
export function shinSpot(b, s, far, hand = s) {
  const k = b.joint('shin_' + s), f = b.joint('foot_' + s), h = b.joint('upper_arm_' + hand), l = k.distanceTo(f);
  let best = 0.1, e = Infinity;
  for (let d = 0.08; d < l - 0.03; d += 0.005) { const g = Math.abs(k.clone().lerp(f, d / l).distanceTo(h) - far); if (g < e) { e = g; best = d; } }
  return best;
}
/** Стопа целиком на коврике, колено вверх. */
export const stand = (b, foot) => SIDES.map((s) => b.step(s, { y: F, yaw: 5, ...foot, pole: V(sign(s) * 0.06, 1, 0.1) }));

/** Кисть справа и такая же слева — в отражении. */
export const mirrorHand = ({ p, q, fingers }) => ({ p: flip(p), q: flipQ(q), fingers });
/**
 * Путь кисти от места a к месту c, k = 0…1: пальцы раскрываются, потом кисть отходит на away (м, мир), посередине ждёт в стороне, подходит к новому месту и только там закрывается.
 * loose — раскрытые пальцы, near — доля пути на отход и на подход, late — насколько ладонь отходит позже пальцев и приходит раньше них.
 */
export function regrip(a, c, k, { away, loose, near = 0.3, late = 0.08 }) {
  const both = (from, to) => step(k, from, to) * (1 - step(k, 1 - to, 1 - from)), h = blendHand(a, c, step(k, late + near * 0.3, 1 - late - near * 0.3));
  return { p: h.p.addScaledVector(away, both(late, late + near)), q: h.q, fingers: mixHand(h.fingers, loose, both(0, near)) };
}

/**
 * Скрещённые голени меняют скрест. ankle — где правый голеностоп от тазобедренных суставов, м: x — насколько он за серединой, y и z — [когда эта голень спереди, когда сзади], open — насколько далеко в свою сторону он уходит, пока голени меняются местами.
 * Левая нога делает то же в отражении и в обратном порядке. foot — углы стопы, pole — куда смотрит правое колено. put(w): 0 — правая голень спереди, 1 — левая; w идёт равномерно по времени: сначала и в конце ноги ждут, пока кисти отпустят стопы и снова возьмутся.
 */
export function crossed(b, { ankle: { x, y, z, open = 0.14 }, foot = { dorsiflexion: -40 }, pole }) {
  const at = (k) => { const o = step(k, 0.14, 0.46) * (1 - step(k, 0.54, 0.86)), c = 1 - step(k, 0.33, 0.67); return V(lerp(x, -open, o), lerp(y[1], y[0], c), lerp(z[1], z[0], c)); };
  return (w) => {
    const h = b.hips(), q = b.turn();
    return SIDES.map((s) => { const v = (d) => (s === 'r' ? d.clone() : flip(d)), r = b.legTo(s, { p: h.clone().add(v(at(s === 'r' ? w : 1 - w))), q, pole: v(pole) }); b.leg[s].foot = { ...foot }; return r; });
  };
}

/**
 * Где на стопе s лежит ладонь: along — доля пути от голеностопа к основанию пальцев; around — с какой стороны, ° вокруг стопы: 0 — сверху, 90 — у наружного края, 180 — на подошве, −90 — у внутреннего края;
 * way — в какую сторону вокруг стопы смотрят пальцы (1 или −1), tilt — их наклон к носку, °, rise — насколько ладонь сдвинута назад вдоль пальцев, м. Возвращает { c, n, point } для grasp.
 */
export function onFoot(b, s, { along: k, around, way, tilt = 0, rise = 0 }) {
  const w = b.world(), a = b.joint('foot_' + s, w), e = b.joint('toes_' + s, w), t = e.clone().sub(a).normalize(), rest = b.fig.pose({}).world[b.id('foot_' + s)].clone().invert(), out = V(0, 1, 0).transformDirection(rest).transformDirection(w[b.id('foot_' + s)]).cross(t).multiplyScalar(s === 'l' ? 1 : -1).normalize();
  const up = t.clone().cross(out).multiplyScalar(s === 'l' ? 1 : -1).normalize(), n = up.multiplyScalar(Math.cos(rad(around))).addScaledVector(out, Math.sin(rad(around)));
  const point = t.clone().cross(n).multiplyScalar(way * (s === 'l' ? 1 : -1) * Math.cos(rad(tilt))).addScaledVector(t, Math.sin(rad(tilt))).normalize();
  return { c: a.lerp(e, k).addScaledVector(point, -rise), n, point };
}

/** Середина ладони и направление пальцев в осях правой кисти. */
const PALM = V(-0.018, -0.075, 0.012), POINT = V(-0.31, -0.89, 0.33).normalize();
/**
 * Правая ладонь обхватывает стопу или другую часть тела: c — точка на её оси, r — примерный радиус, n — от тела к ладони, point — куда пальцы, pole — куда локоть, part — участок кожи, firm — насколько твёрдо держится место, curl и thumb — с каких углов пальцы ищут кожу (см. clasp).
 * Возвращает кисть в мире: { p, q, fingers }.
 */
export function grasp(b, { c, r, n, point, pole, part, start = -60, firm = 0.5, ...how }, log) {
  const u = n.clone().normalize(), t = point.clone().addScaledVector(u, -point.dot(u)).normalize(), P = pole.clone().normalize(), spot = c.clone().addScaledVector(u, r);
  const rest = (g) => (h, up = 0) => [at(PALM.clone().applyMatrix4(h.m), spot.clone().addScaledVector(u, up), 600 * g), along(POINT.clone().transformDirection(h.m), t, 20 * g), along(h.palm, u.clone().negate(), 20 * g), elbowTo(h, P, 20 * g)];
  b.aimAt('r', spot.clone().addScaledVector(t, -0.07), P, start);
  for (let i = 0; i < 3; i++) b.reach('r', rest(1), { lim: { hand: [-60, 70] } });
  const out = clasp(b, skinOf(b, part), rest(firm), how);
  log?.('ладонь на теле, мм:', Object.entries(out).map(([k, v]) => `${k} ${typeof v === 'number' ? v.toFixed(1) : v}`).join(', '), '|', b.text());
  return handNow(b, 'r');
}

/**
 * Стойка на плечах на мягком коврике: верх спины и плечи вдавлены в него, затылок лежит, основание шеи не глубже deep, м. chest — наклон грудной клетки, ° (−90 — лёжа), spine — пять сгибов; ноги уже должны стоять в осях таза.
 * Плечевые суставы встают в z = 0. Возвращает z опоры: над ней должен быть центр тяжести.
 */
export function onShoulders(b, { chest, spine, girdle = { protraction: 4, elevation: 8 }, deep = 0.009, volume = 2.2e-5 }, log) {
  const bed = cushion(b, { part: b.patch('верх спины', /^(pelvis|spine|scapula|clavicle|thigh)/, (p, n) => n[2] < 0.6 && p[1] > 0.7 && p[1] < 1.45), top: F, volume }), nape = b.patch('затылок', /^head/, (p, n) => n[2] < -0.05), base = b.patch('основание шеи', /^(neck|spine_05|clavicle|scapula)/);
  for (const s of SIDES) Object.assign(b.arm[s], girdle);
  b.spine = { flexion: spine }; b.pitch = chest - spine.reduce((a, v) => a + v, 0); b.neck = { flexion: 0 }; b.shift.set(0, 0, 0);
  const r = bed.settle(), fit = () => bisect((k) => { b.neck = { flexion: k }; return b.gap(nape, Y, F) + 0.003; }, -12, 38);
  fit();
  for (let i = 0; i < 4; i++) { const low = -deep - b.gap(base, Y, F); if (low > 2e-4) { b.shift.y += low; fit(); } }
  const z = r.z - b.joint('upper_arm_r').z;
  b.shift.z -= b.joint('upper_arm_r').z;
  log?.(`стойка на плечах: таз ${b.pitch.toFixed(0)}° ${b.hips().toArray().map(cm).join(' ')}, шея ${b.neck.flexion.toFixed(1)}° на сустав, коврик вдавлен на ${(r.deep * 1000).toFixed(0)} мм, опора z ${cm(z)}`);
  return z;
}

/**
 * Прямые ноги в стойке на плечах: одна смотрит вверх, другая — за голову. Для правой ноги: up и down — { p — голеностоп от тазобедренного сустава, toe, sole, pole }.
 * put(s, k): 1 — вверх, 0 — носок у коврика за головой; по дороге нога остаётся прямой.
 */
export function scissor(b, { up, down }) {
  const ends = [down, up].map(({ p, toe, sole, pole }) => ({ l: p.length(), d: p.clone().normalize(), q: footQ(b, 'r', toe, sole), pole: pole.clone().normalize() }));
  return (s, k) => {
    const [a, c] = ends, v = (d) => (s === 'r' ? d : flip(d)), q = a.q.clone().slerp(c.q, k);
    return b.legTo(s, { p: b.joint('thigh_' + s).addScaledVector(v(arc(a.d, c.d, k)), lerp(a.l, c.l, k)), q: s === 'r' ? q : flipQ(q), pole: v(arc(a.pole, c.pole, k)) });
  };
}
