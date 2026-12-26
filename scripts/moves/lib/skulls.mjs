// Свободная рука вдоль тела и линия корпуса спереди, по которой скользит гриф.
import { V, rad } from './kit.mjs';
import { sign, toLine } from './body.mjs';
import { openHand, planted } from './hands.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'];
/** Соседние пальцы лежат рядом: без этого поворота кисть на вид растопырена. */
const TOGETHER = { index_01: 7, middle_01: 1.2, ring_01: -4.5, little_01: -10.5 };
const closed = (fingers) => { const out = structuredClone(fingers); for (const [k, spread] of Object.entries(TOGETHER)) out[k] = { ...out[k], spread }; return out; };
/** Расслабленные пальцы: чуть согнуты, к мизинцу сильнее. */
const SOFT = closed({
  ...Object.fromEntries(FINGERS.flatMap((f, i) => [[f + '_01', { flexion: 10 + 3 * i }], [f + '_02', { flexion: 20 + 2 * i }], [f + '_03', { flexion: 10 + i }]])),
  thumb_01: { flexion: 0, abduction: 6 }, thumb_02: { flexion: 8 }, thumb_03: { flexion: 12 },
});
/** Рука s свободно висит вдоль тела, ладонь к бедру. */
export function loose(b, s) {
  b.fingers[s] = SOFT;
  const u = V(sign(s) * 0.16, -1, -0.09).normalize();
  b.aim(s, { u, m: V(-sign(s) * 0.25, 0, 1), bend: 18, twist: 4 });
  return b;
}

/**
 * Где идёт гриф, скользящий по корпусу спереди: front(y) — его z на высоте y, r — от его оси до кожи.
 * Кожа неровная, а гриф идёт гладко: линия натянута по выступам и сглажена.
 */
export function frontOf(b, r, { from = 0.55, to = 1.35, half = 0.13 } = {}) {
  const P = b.surface(b.patch('belly', /^(thigh|pelvis|spine|clavicle)/)), n = 81, h = (to - from) / (n - 1);
  const raw = Array.from({ length: n }, (_, i) => {
    const y = from + i * h; let z = 0.35;
    for (let k = 0; k < 40; k++) { const { gap } = toLine(P, V(-half, y, z), V(half, y, z)); if (gap - r < 1e-4) break; z -= (gap - r) * 0.9; }
    return z;
  });
  const wide = raw.map((_, i) => Math.max(...raw.slice(Math.max(0, i - 5), i + 6)));
  const soft = wide.map((_, i) => { let s = 0, w = 0; for (let k = -5; k <= 5; k++) { const q = wide[Math.min(n - 1, Math.max(0, i + k))], g = 6 - Math.abs(k); s += q * g; w += g; } return s / w; });
  return (y) => { const x = Math.min(n - 1.001, Math.max(0, (y - from) / h)), i = Math.floor(x); return soft[i] + (soft[i + 1] - soft[i]) * (x - i); };
}

/**
 * Ладонь левой руки лежит на своём бедре, пальцы к колену и чуть внутрь. k — место запястья от таза (0) до колена (1), turn — пальцы внутрь, °.
 * Тело стоит ровно, поэтому рука считается справа и отражается. Локоть согнут и смотрит назад-наружу.
 */
export function palmOnThigh(b, { k = 0.42, turn = 18, press = 0.004, pole = V(-0.55, 0.1, -1) } = {}, log) {
  const H = openHand(b.fig, { spread: 2, curl: [12, 12, 8] }), hip = b.joint('thigh_r'), d = b.joint('shin_r').sub(hip), p = hip.clone().addScaledVector(d, k);
  d.normalize();
  const n = V(-0.12, 1, 0), P = b.surface(b.patch('leg', /^(thigh|pelvis)/)), v = V(0, 0, 0);
  n.addScaledVector(d, -n.dot(d)).normalize();
  // самое высокое место бедра под ладонью
  const palm = p.clone().addScaledVector(d, 0.06);
  let top = -Infinity;
  for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).sub(palm); const h = v.dot(n), side = v.clone().addScaledVector(n, -h); if (side.length() < 0.035) top = Math.max(top, h); }
  const dir = d.clone().multiplyScalar(Math.cos(rad(turn))).addScaledVector(V(1, 0, 0), Math.sin(rad(turn))), q = H.turn(n, dir), w = p.clone().addScaledVector(n, top - press + H.lift);
  const was = { ...b.arm.r };
  b.aimAt('r', w, pole, -90);
  let r;
  for (let i = 0; i < 4; i++) r = planted(b, 'r', { p: w, q, pole, wrist: -40 });
  b.mirror('r', ['arm']);
  b.fingers.l = closed(H.fingers);
  log?.(`ладонь на бедре: ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`);
  b.arm.r = was;
  return b;
}
