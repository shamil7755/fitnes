// Подъёмы на носки в разных стойках: пятки вместе, широкая стойка, полуприсед, край ступени, рукоять гантели.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { X, Y, Z, along, at, cm, elbowTo } from './body.mjs';
import { ankleAt, onBall, plantBoth } from './calves-raise.mjs';
import { settle } from './calves2-stand.mjs';
import { gripFor } from './grip.mjs';

/** Где центр тяжести от суставов пальцев: на всей стопе — над её серединой, на носках — над пальцами. */
export const FLAT = -0.05, TOES = 0.005;

/** Свободная кисть: пальцы мягко согнуты. */
export const LOOSE = {
  index_01: { flexion: 4, spread: -1 }, index_02: { flexion: 8 }, index_03: { flexion: 5 },
  middle_01: { flexion: 7, spread: -1 }, middle_02: { flexion: 11 }, middle_03: { flexion: 7 },
  ring_01: { flexion: 10, spread: -1 }, ring_02: { flexion: 13 }, ring_03: { flexion: 8 },
  little_01: { flexion: 12, spread: -1 }, little_02: { flexion: 14 }, little_03: { flexion: 8 },
  thumb_01: { flexion: 3, abduction: 6 }, thumb_02: { flexion: 7 }, thumb_03: { flexion: 5 },
};

/** Самая близкая к середине тела точка правой стопы (x, м): минус — до середины ещё столько. */
export function innerOf(b, { p, q }) {
  const part = b.patch('foot r whole', /^(foot|toes)_r/), a = b.fig.joint(b.fig.pose({}).world, 'foot_r'), v = V(0, 0, 0);
  let m = -Infinity;
  for (const i of part.ids) m = Math.max(m, v.fromArray(b.fig.rest.P, i * 3).sub(a).applyQuaternion(q).x);
  return m + p.x;
}
/** Стопа на носке, у которой пятка всё время прижата к другой: место сустава пальцев задано, разворот носка находится сам. gap — просвет от пятки до середины, м. */
export function heelsMeet(b, { x, z = 0, y = 0, gap = 0.0005 }, tilt) {
  let lo = 0, hi = 75;
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (innerOf(b, onBall(b.fig, { x, z, y, yaw: m }, tilt)) < -gap) lo = m; else hi = m; }
  return { ...onBall(b.fig, { x, z, y, yaw: lo }, tilt), yaw: lo };
}

/** Насколько точки кожи не достают до круглой рукояти (ось вдоль x через y, z; радиус r), м: минус — внутри. */
export function toRod(P, { y, z, r }) { let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i + 1] - y, P[i + 2] - z)); return m - r; }

/**
 * Стопа на круглой рукояти: передняя часть подошвы лежит на ней сверху, стопа перекатывается по ней вместе с наклоном tilt.
 * rod — { y, z, r } оси; back — насколько рукоять позади суставов пальцев, м; toes — наклон пальцев, °; sink — насколько подошва продавлена.
 */
export function onRod(b, { x, yaw }, rod, tilt, { back = 0.012, toes = 0, sink = 0.003 } = {}) {
  const f = onBall(b.fig, { x, z: 0, y: 0, yaw, sink: 0 }, tilt), high = f.t.y, a = rad(tilt), n = V(0, Math.cos(a), 0).addScaledVector(f.dir, Math.sin(a)), d = f.dir.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y, -Math.sin(a));
  // сустав пальцев: над осью по нормали к подошве и чуть впереди рукояти
  const joint = V(-x, rod.y, rod.z).addScaledVector(n, high + rod.r).addScaledVector(d, back), go = joint.sub(f.t), turn = new THREE.Quaternion().setFromAxisAngle(Y.clone().cross(f.dir).normalize(), rad(toes));
  const foot = { ...f, p: f.p.clone().add(go), t: f.t.clone().add(go), toes: turn.multiply(f.toes) }, part = b.patch('sole r', /^(foot|toes)_r/);
  return { foot, n, fit: (P = b.surface(part)) => { const g = toRod(P, rod) + sink; foot.p.addScaledVector(n, -g); return g; } };
}

/** Присесть на высоту таза y: центр тяжести вместе с грузом — в z = over; стопы — foot и её отражение. */
export function crouch(b, foot, { y, over, load }) {
  let z = b.hips().z, leg;
  for (let i = 0; i < 14; i++) { b.hipsAt(V(0, y, z)); leg = plantBoth(b, foot); const d = over - b.com(load?.() ?? []).z; if (Math.abs(d) < 1e-5) break; z += d; }
  return { ...leg, foot };
}

/** Обе кисти на поручне: hold — место правой, левая — отражение. Возвращает функцию, которую зовут в каждом кадре. */
export function railHands(b, { hold, pole = V(-0.45, -1, -0.15), wrist = -8, twist = -60, tight = 40 }, log) {
  const go = (iters = 40) => { const r = b.reach('r', (h) => [at(h.hold, hold), along(h.dir, X.clone().negate(), tight), elbowTo(h, pole, 60)], { wrist, iters }); b.mirror('r', ['arm']); return r; };
  b.aimAt('r', hold.clone().add(V(0, 0.04, -0.07)), pole, twist);
  const r = go(200);
  log?.(`руки на поручне: ошибка ${r.error.toFixed(1)}, ${b.text()}`);
  return go;
}
/** Тело, чьи кисти держат перекладину радиуса r. */
export const railGrip = (fig, r, log, slant = 6) => ({ ...gripFor(fig, r, slant, log), slant });

/** Крайние положения для проверки: колено, голеностоп, пятка над полом, самая низкая точка стопы, центр тяжести. */
export function report(b, log, pose, names = { 1: 'наверху', 0: 'внизу' }) {
  for (const [k, name] of Object.entries(names)) {
    const r = pose(+k), P = b.surface(b.patch('soles', /^(foot|toes)_r/));
    let low = 1;
    for (let i = 1; i < P.length; i += 3) low = Math.min(low, P[i]);
    log(`${name}: колено ${r.knee.toFixed(1)}°, не достаёт ${r.miss.toFixed(1)} мм, голеностоп ${ankleAt(b, r.tilt).toFixed(0)}°, подошва ${r.tilt.toFixed(0)}°, таз ${b.hips().toArray().map(cm).join(' ')}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}, пятка ${cm(b.fig.anchor(b.world(), 'heel_r').y)} см, низ стопы ${cm(low)}, центр тяжести ${b.com().toArray().map(cm).join(' ')}`);
  }
}
export { THREE, V, X, Y, Z, deg, lerp, rad, settle };
