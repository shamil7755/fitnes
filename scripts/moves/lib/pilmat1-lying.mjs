// Пилатес лёжа на спине: согнутая нога между ковриком и «столиком», прямые руки над плечами и по кругу, таз по циферблату под неподвижной грудью.
// Голова — к −z, лицом вверх; верх коврика — F.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, Y, Z, cm, sign, spin } from './body.mjs';
import { armTo } from './flow-limbs.mjs';
import { side, sideQ, twoHands } from './deadbug-prone.mjs';
import { armSpan } from './yoga-floor.mjs';
import { air, backOf, lieDown, liftsText } from './supine.mjs';
import { F, mix, sum } from './situps-floor.mjs';
import { breathe, lungs } from './breath-air.mjs';
import { root } from './solve.mjs';

const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m), angle = (v) => deg(Math.atan2(v.y, v.z));

// ---------- ноги ----------
/** «Столик»: бёдра отвесно, голени параллельны полу. */
export const TABLE = { thigh: 90, shin: 0, x: 0.08, point: 42, out: 0.06 };
/** «Столик», колени и стопы вместе. */
export const TOGETHER = { thigh: 90, shin: 0, x: 0.046, point: 52, out: -0.03, yaw: 3 };
/**
 * Согнутая нога между стопой на коврике (k = 0; foot — как в Body.step) и «столиком» (k = 1): бедро и голень поворачиваются вместе, колено остаётся согнутым, носок вытягивается по дороге.
 */
export function fold(b, s, k, foot, table = TABLE) {
  const m = sign(s), stand = () => b.step(s, { y: F, yaw: 6, ...foot, pole: V(m * 0.1, 1, 0) });
  if (k <= 0) return stand();
  if (k >= 1) return air(b, s, table);
  const read = () => {
    const w = b.world(), h = b.joint('thigh_' + s, w), n = b.joint('shin_' + s, w), a = b.joint('foot_' + s, w), T = n.clone().sub(h), S = a.clone().sub(n);
    return { h, x: a.x, t: angle(T), c: angle(S), T: Math.hypot(T.y, T.z), S: Math.hypot(S.y, S.z), q: turnOf(w[b.id('foot_' + s)]) };
  };
  stand(); const A = read(); air(b, s, table); const B = read(), at = (n) => lerp(A[n], B[n], k), t = rad(at('t')), c = rad(at('c')), l = at('T'), d = at('S'), f = (t + c) / 2;
  const p = V(at('x'), A.h.y + l * Math.sin(t) + d * Math.sin(c), A.h.z + l * Math.cos(t) + d * Math.cos(c));
  return b.legTo(s, { p, q: A.q.slerp(B.q, k), pole: V(m * lerp(0.1, table.out ?? 0.1, k), Math.cos(f), -Math.sin(f)) });
}

// ---------- прямые руки ----------
/**
 * Прямые руки от плеч: put(dir, back, pole) ставит обе — куда смотрит рука, куда её тыл и куда локоть (для правой). bend — сгиб локтя, на вид это прямая рука.
 */
export function longArms(b, { bend = 4 } = {}) {
  const { soft } = twoHands(b.fig), l = armSpan(b.fig, bend);
  for (const s of SIDES) b.fingers[s] = soft.fingers;
  return (dir, back, pole) => { const d = dir.clone().normalize(), q = soft.turn(back, d); return SIDES.map((s) => armTo(b, s, { p: (S) => S.clone().addScaledVector(side(s, d), l), q: sideQ(s, q), pole: side(s, pole) }, { straight: -8 })); };
}
/**
 * Замкнутый путь по точкам keys — [[направление, …ещё векторы], …]: put(доля круга) → те же векторы. На поворотах пути рука сама идёт медленнее. Точка номер i стоит на доле i / keys.length.
 */
export function loop(keys) {
  const curves = keys[0].map((_, i) => new THREE.CatmullRomCurve3(keys.map((k) => k[i].clone().normalize()), true, 'catmullrom', 0.5));
  return (u) => { const x = ((u % 1) + 1) % 1; return curves.map((c) => c.getPoint(x).normalize()); };
}

// ---------- таз под неподвижной грудью ----------
const SHARE = [0.2, 0.24, 0.24, 0.2, 0.12], CHAIN = ['spine_01', 'spine_02', 'spine_03', 'spine_04', 'spine_05']; // сколько поворота таза приходится на каждый позвонок снизу вверх
/**
 * Грудь, плечи и голова лежат неподвижно, таз под ними обходит циферблат. Место на круге a, °: 0 — «12 часов», к пупку (поясница прижата), 90 — «3 часа», на левый бок таза, 180 — «6 часов», к лобку (лёгкий прогиб), 270 — «9 часов», на правый бок.
 * shapes — [к пупку, к лобку]: как want у lieDown; roll — на сколько ° таз поворачивается к боку; legs(b) ставит ноги. Возвращает { b, pose(a), air([живот, рёбра]) }.
 */
export function clock(fig, { legs, shapes, roll = 8, knots = 36, sink = 5 }, log) {
  const own = lungs(fig), b = new Body(own), B = backOf(b), hips = b.patch('таз снизу', /^(pelvis|thigh|spine_01)/, (p, n) => n[2] < 0 && p[1] > 0.77 && p[1] < 1.02);
  const [up, low] = shapes.map((want) => { const o = lieDown(b, F, () => legs(b), { want }, log); b.rest(B.blades, Y, F, 0.004); return { chest: o.pitch + sum(o.spine), spine: [...o.spine], neck: [...o.neck], p: b.joint('spine_05') }; });
  let Q = new THREE.Quaternion();
  b.turn = () => Q;
  const shape = (a, more) => {
    const u = (1 + Math.cos(rad(a))) / 2, t = -roll * Math.sin(rad(a));
    b.spine = { flexion: mix(low.spine, up.spine, u).map((v) => v + more), rotation: SHARE.map((k) => k * t) }; b.neck = { flexion: mix(low.neck, up.neck, u) };
    const chain = CHAIN.reduce((q, n, i) => q.multiply(b.rig.compose(b.id(n), { flexion: b.spine.flexion[i], rotation: b.spine.rotation[i] })), new THREE.Quaternion());
    Q = spin(X, lerp(low.chest, up.chest, u)).multiply(chain.invert());
    const p = b.joint('spine_05');
    b.shift.add(V(0, lerp(low.p.y, up.p.y, u), up.p.z)).sub(p);
    return legs(b);
  };
  // высота таза: сколько ещё согнуть спину, чтобы он лежал на коврике одинаково во всех местах круга. Опора переходит с ягодицы на ягодицу, поэтому берётся плавная кривая — первые волны круга
  const more = Array.from({ length: knots }, (_, i) => root((m) => { shape((360 * i) / knots, m); return b.gap(hips, Y, F) * 1000 + sink; }, 0, 0.5, 0.02, 20));
  const wave = [0, 1, 2].map((n) => (more.reduce((s, v, i) => s + v * Math.cos((2 * Math.PI * n * i) / knots), 0) * (n ? 2 : 1)) / knots), lift = (a) => wave.reduce((s, v, n) => s + v * Math.cos(rad(n * a)), 0);
  const pose = (a) => shape(a, lift(a));
  for (const a of [0, 90, 180, 270]) { pose(a); const w = b.world(); log?.(`${a}°: ${liftsText(b, F)}, добавлено сгиба ${lift(a).toFixed(1)}°, тазобедренные ${b.joint('thigh_r', w).toArray().map(cm).join(':')} и ${b.joint('thigh_l', w).toArray().map(cm).join(':')}, колени ${b.joint('shin_r', w).toArray().map(cm).join(':')} и ${b.joint('shin_l', w).toArray().map(cm).join(':')}`); }
  return { b, pose, air: (v) => { breathe(own, v); return v; } };
}
export { F, SIDES, THREE, X, Y, Z };
