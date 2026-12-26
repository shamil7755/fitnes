// Одна поза йоги: корпус задан углами, а место тела, руки и ноги находятся из условий — где стоят стопы и ладони, над чем центр тяжести.
// Углы — в градусах, длины — в метрах, верх коврика — F. У левой стороны всё отражается.
import * as THREE from 'three';
import { SIDES, V, X, Y, Z, armSpan, chest, deg, flip, flipQ, footTurn, legSpan, openHand, rad, sign, spin, yogaMat, MAT } from './asana-pose.mjs';
import { Body, cm } from './body.mjs';
import { cycle } from './cycle.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { dress } from './hands.mjs';
import { minimize } from './solve.mjs';
import { ONE } from './still.mjs';
import { shinDown } from './yoga-floor.mjs';

export const F = MAT.thick, UPPER = 0.2708, FORE = 0.2476, THIGH = 0.4223;
export { SIDES, V, X, Y, Z, armSpan, chest, cm, deg, dress, flip, flipQ, footTurn, legSpan, minimize, rad, sign, spin, yogaMat, THREE };
/** Вектор стороны s: v задан для правой (x < 0). */
export const own = (s, v) => (s === 'r' ? v : flip(v));
/** Рассеянная живая кисть: пальцы чуть согнуты. */
export const SOFT = { spread: -7, curl: [16, 18, 10], thumb: { thumb_01: { flexion: -6, abduction: 4, rotation: 0 }, thumb_02: { flexion: 8 }, thumb_03: { flexion: 10 } } };

export function yogi(fig, log, { spread = 4, ...more } = {}) {
  const b = new Body(fig), H = openHand(fig, { spread, ...more }, log);
  dress(b, H);
  return { b, H };
}

/**
 * Подобрать положение: vars — { имя: начало }; pitch, roll, yaw — наклоны корпуса, °; x, y, z — сдвиг тела, см; остальное получает put(e).
 * errors(e) → ошибки в мм и градусах. Возвращает найденные числа.
 */
export function fit(b, vars, errors, { put, iters = 60, lim = {}, h = 1e-2 } = {}) {
  const names = Object.keys(vars), set = (x) => {
    const e = {};
    names.forEach((n, i) => { if (n.length === 1) b.shift[n] = x[i] / 100; else if (['pitch', 'roll', 'yaw'].includes(n)) b[n] = x[i]; else e[n] = x[i]; });
    put?.(e);
    return e;
  };
  const x0 = names.map((n) => vars[n] ?? (n.length === 1 ? b.shift[n] * 100 : b[n]));
  const r = minimize(x0, (x) => errors(set(x)).flat(3), names.map((n) => lim[n] ?? [-400, 400]), { iters, h }), e = set(r.x);
  return Object.assign(e, { error: Math.sqrt(r.cost), all: Object.fromEntries(names.map((n, i) => [n, r.x[i]])) });
}
/** Ошибка «точка p в q», мм; можно задать не все координаты: null — любая. */
export const near = (p, q, k = 1000) => ['x', 'y', 'z'].flatMap((a) => (q[a] === null ? [] : [(p[a] - q[a]) * k]));

/** Поворот кисти: ладонь лежит на плоскости с нормалью n (от плоскости к кисти), пальцы — вдоль dir (мир, для любой стороны). */
export const palmOn = (H, s, n, dir) => (s === 'r' ? H.turn(n, dir) : flipQ(H.turn(flip(n), flip(dir))));
/** Ладонь на коврике: x — от середины наружу, yaw — пальцы наружу; y — высота опоры. */
export const onFloor = (H, s, { x, z, yaw = 0, y = F }) => ({ p: own(s, V(-x, y + H.lift, z)), q: palmOn(H, s, Y, own(s, V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))))) });
/** Рука — точно в место { p, q }; pole — куда смотрит локоть. */
export function arm(b, s, { p, q }, pole, log, name = '') {
  const r = armTo(b, s, { p, q, pole }), [f, d] = wristOf(b, s);
  log?.(`рука ${s} ${name}: локоть ${r.bend.toFixed(0)}°, предплечье ${r.supination.toFixed(0)}°, запястье ${f.toFixed(0)}° и ${d.toFixed(0)}° к мизинцу${r.miss > 0.5 ? `, НЕ ДОСТАЁТ ${r.miss.toFixed(0)} мм` : ''}`);
  return r;
}
/** Ладони вместе: c — между запястьями, ax — от правой кисти к левой, dir — пальцы; up — на сколько левая кисть дальше вдоль пальцев. */
export function prayer(b, H, { c, ax, dir, press = 0.0015, up = 0 }, poles, log) {
  const a = ax.clone().normalize(), d = dir.clone().addScaledVector(a, -dir.dot(a)).normalize();
  for (const s of SIDES) {
    const k = sign(s), n = a.clone().multiplyScalar(k);
    arm(b, s, { p: c.clone().addScaledVector(n, H.lift - press).addScaledVector(d, (k * up) / 2), q: palmOn(H, s, n, d) }, poles[s], log, 'ладони вместе');
  }
}
/** Кисть берётся за рукоять в точке c: along — от большого пальца к мизинцу, palm — куда смотрит ладонь (мир). Нужен b.grasp(). */
export function gripAt(b, s, { c, along, palm }) {
  const h = b.holds[s], x = along.clone().normalize(), y = palm.clone().addScaledVector(x, -palm.dot(x)).normalize();
  const own1 = s === 'r' ? [x, y] : [flip(x), flip(y)], w = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(own1[0], own1[1], own1[0].clone().cross(own1[1]))), world = s === 'r' ? w : flipQ(w);
  const q = world.multiply(h.frame.clone().invert());
  return { q, p: c.clone().sub(h.at.clone().applyQuaternion(q)) };
}

/**
 * Прямая (или согнутая на knee) нога на весу: dir — от таза к голеностопу, front — куда смотрит колено,
 * point — насколько вытянут носок, ° (0 — стопа под прямым углом к ноге); turn — стопа вывернута наружу, °.
 */
export function air(b, s, { dir, front, knee = 4, point = 30, turn = 0 }) {
  const d = dir.clone().normalize(), f = front.clone().addScaledVector(d, -front.dot(d)).normalize().applyAxisAngle(d, rad(turn) * -sign(s)), a = rad(point);
  const p = b.joint('thigh_' + s).addScaledVector(d, legSpan(b, knee, s));
  const foot = bent(b, s, p, front, knee); // куда смотрит голень у согнутой ноги
  const toe = f.clone().multiplyScalar(Math.cos(a)).addScaledVector(foot, Math.sin(a)), up = foot.clone().multiplyScalar(-Math.cos(a)).addScaledVector(f, Math.sin(a));
  return b.legTo(s, { p, q: footTurn(b, s, up, toe), pole: front });
}
function bent(b, s, p, pole, knee) {
  b.legTo(s, { p, q: new THREE.Quaternion(), pole });
  return p.clone().sub(b.joint('shin_' + s)).normalize();
}
/** Голень лежит на коврике, стопа — подъёмом вниз: колено — в x (наружу), z. Возвращает места колена и голеностопа для kneelOn. */
export function shinSpot(fig, s, o) {
  const p = shinDown(fig, o);
  return s === 'r' ? p : { K: flip(p.K), A: flip(p.A), q: flipQ(p.q), toes: flipQ(p.toes) };
}
export const kneelOn = (b, s, on) => b.legTo(s, { p: on.A, q: on.q, toes: on.toes, pole: on.K.clone().sub(b.joint('thigh_' + s)) });

/** Готовая поза → неподвижная картинка. */
export function still(b, log, { levels, gear }) {
  const c = b.com();
  log(`таз ${say(b.hips())}, плечи ${say(b.joint('upper_arm_r'))} и ${say(b.joint('upper_arm_l'))}, центр тяжести ${say(c)}, стопы ${say(b.joint('foot_r'))} и ${say(b.joint('foot_l'))}, колени ${SIDES.map((s) => b.leg[s].shin.flexion.toFixed(0)).join(' и ')}°`);
  return cycle(b, log, { rhythm: ONE, pose: () => ({}), levels, gear: () => gear, warm: false });
}
export const say = (p) => p.toArray().map(cm).join(' ');

/**
 * Другая нога в готовом кадре: move(ghost) ставит ноги у тела, которое стоит как в кадре (legTo, air), sides — какие ноги из него взять.
 */
export function relimb(fig, frame, move, sides = ['r']) {
  const g = new Body(fig), names = ['thigh', 'shin', 'foot', 'toes'];
  g.leg = { r: null, l: null };
  const turned = () => {
    const q = frame.q.map((v) => v.clone());
    for (const s of sides) if (g.leg[s]) {
      const own = fig.rig.solve(Object.fromEntries(names.map((n) => [`${n}_${s}`, g.leg[s][n] ?? {}]))), re = new RegExp(`^(thigh|shin|foot|toes).*_${s}$`);
      for (const j of fig.rig.joints) if (re.test(j.name)) q[j.i] = own[j.i].clone();
    }
    return q;
  };
  g.world = () => fig.rig.world(turned(), frame.shift);
  for (const s of sides) move(g, s);
  const q = turned();
  return { ...frame, q, world: fig.rig.world(q, frame.shift) };
}
/** Передняя поверхность одного бедра по отдельным мышцам. */
export const quads = (s, k) => Object.fromEntries(['rectus_femoris', 'vastus_lateralis', 'vastus_medialis', 'vastus_intermedius'].map((m) => [`${m}@${s}`, k]));

// ---------- чтобы части тела не проходили друг через друга ----------
/** Расстояние между отрезками a–b и c–d, м. */
export function between(a, b, c, d) {
  const u = b.clone().sub(a), v = d.clone().sub(c), w = a.clone().sub(c), A = u.dot(u), B = u.dot(v), C = v.dot(v), D = u.dot(w), E = v.dot(w), clip = (x) => Math.min(1, Math.max(0, x));
  let s = clip((B * E - C * D) / Math.max(1e-9, A * C - B * B)), t = clip((B * s + E) / C);
  s = clip((B * t - D) / A); t = clip((B * s + E) / C);
  return w.addScaledVector(u, s).addScaledVector(v, -t).length();
}
/** Ошибка, если ближе, чем want, мм. */
export const apart = (d, want, k = 1) => Math.min(0, d - want) * 1000 * k;
/** Точка на отрезке. */
export const on = (a, b, k) => a.clone().lerp(b, k);
/** Насколько неудобно запястьям: сгиб, отклонение и разворот предплечья за своими пределами. */
export const strain = (b, s) => { const [f, d] = wristOf(b, s), t = b.arm[s].supination; return Math.max(0, Math.abs(f + 10) - 45) ** 2 + (1.6 * Math.max(0, Math.abs(d) - 12)) ** 2 + (f * f + 3 * d * d) * 0.05 + Math.max(0, t - 5, -170 - t) ** 2; };
