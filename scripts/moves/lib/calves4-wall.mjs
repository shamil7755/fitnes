// Растяжка голени у стены: ладони или предплечья на стене, колено к стене, пальцы стопы на стене.
import { V, lerp, rad } from './kit.mjs';
import { X, Y, Z, cm, spin, xyz } from './body.mjs';
import { planted } from './hands.mjs';

const FACE = Z.clone().negate(); // нормаль стены: от неё к человеку

/** Обе ладони лежат на стене z, пальцы вверх: x и y — суставы кистей. Возвращает arms(iters): кисти стоят на месте, тело движется. */
export function onWall(b, H, { x, y, z, out = 0.05, pole = V(-0.4, -1, -0.2), twist = -80 }) {
  const p = V(-x, y, z - H.lift), q = H.turn(FACE.clone(), V(out, 1, 0));
  b.aimAt('r', p, pole, twist);
  const arms = (iters = 30) => { const r = planted(b, 'r', { p, q, pole }, { iters }); b.mirror('r', ['arm']); return r; };
  arms(150);
  return arms;
}

/**
 * Оба предплечья лежат на стене z, ладони раскрыты: x и y — локти, roof — на сколько ° предплечья наклонены друг к другу. poses — позы тела (функции), между которыми локоть
 * стоит на месте: по ним подбирается, насколько он отходит от стены, чтобы мышцы легли на неё, а не вошли. Возвращает arms(iters).
 */
export function armsOnWall(b, H, { x, y, z, roof = 14, poses, sink = 0.002, pole = V(-0.6, -1, -0.5) }, log) {
  const up = V(Math.sin(rad(roof)), Math.cos(rad(roof)), 0), E = V(-x, y, z - 0.055), p = V(-x, y, z - H.lift).addScaledVector(up, 0.247), q = H.turn(FACE.clone(), up);
  const arms = (iters = 30) => {
    const r = planted(b, 'r', { p, q, pole: null, wrist: 0, rest: (h) => [(h.elbow.z - E.z) * 1000, (h.elbow.y - E.y) * 200, (h.elbow.x - E.x) * 200] }, { iters });
    b.mirror('r', ['arm']);
    return r;
  };
  poses[0]();
  b.aimAt('r', p, pole, -60);
  arms(150);
  const flesh = b.patch('предплечье r', /^(forearm|radius|ulna)(_ease\d)?_r/);
  // где именно кожа ближе всего к стене: доля пути от локтя к кисти
  const near = () => { const P = b.surface(flesh); let m = Infinity, k = 0; for (let i = 0; i < P.length; i += 3) if (z - P[i + 2] < m) { m = z - P[i + 2]; k = (P[i + 1] - E.y) / (p.y - E.y); } return [m, k]; };
  for (let i = 0; i < 4; i++) {
    const [m, k] = poses.map((f) => { f(); arms(60); return near(); }).sort((a, c) => a[0] - c[0])[0];
    log?.(`предплечье до стены ${(m * 1000).toFixed(1)} мм (${k.toFixed(2)} пути от локтя к кисти), локоть от стены ${cm(z - E.z)} см`);
    if (m < -sink) E.z += (m + sink) * Math.min(3, 1 / Math.max(0.3, 1 - k)); else break;
  }
  return arms;
}

/** Самая далёкая вперёд точка правой стопы, z. */
export const toeTip = (b) => -b.gap(b.patch('стопа r', /^(foot|toes)_r/), FACE, 0);

/**
 * Правая пятка на полу, пальцы лежат на стене: z — где пятка касается пола, up — наклон подошвы, toes — наклон пальцев к полу, °.
 * Возвращает { p, q, toes } для legTo и wall — где должна быть стена.
 */
export function toesUp(b, { x, z, up, toes, sink = 0.002 }) {
  const h = b.heelOn('r', { x, z, up }), foot = { ...h, toes: spin(X, up - toes).multiply(h.q) };
  b.legTo('r', { ...foot, pole: Z });
  const pads = b.surface(b.patch('пальцы r', /^toes_r/)), ball = b.joint('toes_r');
  // отдельно низ и верх пальцев: на ровной стене они должны оказаться рядом
  let low = -1, high = -1;
  for (let i = 0; i < pads.length; i += 3) if (pads[i + 1] - ball.y < 0.025) low = Math.max(low, pads[i + 2]); else high = Math.max(high, pads[i + 2]);
  return { ...foot, wall: Math.max(low, high) - sink, low, high, ball };
}

/** Крайние положения для проверки. */
export function told(b, log, name, legs, arm) {
  const h = b.hand('r');
  log(`${name}: таз ${b.hips().toArray().map(cm).join(' ')}, колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, не достаёт ${legs.map((l) => l.miss.toFixed(0)).join(' ')} мм, колено r ${xyz(b.joint('shin_r'))}, плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)}, ошибка ${arm.error.toFixed(1)}, кисть довёрнута на ${arm.tilt.toFixed(0)}°, ${b.text()}, цт ${b.com().toArray().map(cm).join(' ')}`);
}
/** Насколько голень наклонена вперёд от отвеса, °. */
export const shinLean = (b, s) => { const k = b.joint('shin_' + s), a = b.joint('foot_' + s); return Math.atan2(k.z - a.z, k.y - a.y) / rad(1); };
export { V, X, Y, Z, cm, lerp, rad, spin, xyz };
