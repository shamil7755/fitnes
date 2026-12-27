// Стоя на коленях: тело от коленей до головы — одна линия и поворачивается вокруг коленей, вперёд (нордические сгибания) или назад (обратные).
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { SIDES, X, Y, cm, flip, flipQ, spin } from './body.mjs';
import { kneeling } from './base.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { LOOSE } from './posterior-arms.mjs';

const bisect = (f, lo, hi, n = 16) => { for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };
const say = (p) => p.toArray().map(cm).join(' ');

/**
 * Поставить человека на колени: голени лежат на опоре высотой top, голеностопы — на z ankle. sink — [голень, колено] вдавлены в опору, м; hang — стопа за краем опоры и просто вытянута на hang °.
 * lean(u) — наклон тела от отвеса, ° (плюс — вперёд). Возвращает lay(u), который ставит корпус и ноги.
 */
export function onKnees(b, { top, x = 0.1, ankle: z, sink = [0.003, 0.004], hang = null, lean, half = 1 }, log) {
  const { fig } = b, [l1, l2] = ['shin_r', 'foot_r'].map((n) => b.rig.joints[b.id(n)].offset.length());
  const knee = b.patch('knee', /^(thigh|shin)_r/, (p, n) => n[2] > 0 && p[1] > 0.3 && p[1] < 0.5), shin = b.patch('shin', /^shin_r/, (p) => p[1] < (hang === null ? 0.3 : 0.42) && p[1] > (hang === null ? 0 : 0.2)), toe = b.patch('toe', /^(foot|toes)_r/);
  const ankle = V(-x, top + 0.037, z), low = { knee: top + 0.045, drop: hang ?? 30 };
  let legs, foot = kneeling(fig, low.drop);
  const at = (u, k) => {
    const a = rad(lean(u)), up = V(0, Math.cos(a), Math.sin(a)), K = V(0, k, ankle.z + Math.sqrt(l2 * l2 - (k - ankle.y) ** 2)), pole = V(0, -Math.sin(a), Math.cos(a));
    b.pitch = lean(u);
    b.hipsAt(K.addScaledVector(up, l1));
    legs = SIDES.map((s) => b.legTo(s, s === 'r' ? { p: ankle, q: foot, pole } : { p: flip(ankle), q: flipQ(foot), pole }));
  };
  const rest = (u) => { const k = bisect((h) => { at(u, h); return b.gap(knee, Y, top) + sink[1]; }, top + 0.01, top + 0.1); at(u, k); return k; };
  for (let i = 0; i < 4; i++) {
    at(half, rest(half));
    ankle.y -= b.gap(shin, Y, top) + sink[0];
    if (hang === null) { low.drop = bisect((d) => { foot = kneeling(fig, d); at(half, low.knee); return -(b.gap(toe, Y, top) + 0.001); }, 0, 60); foot = kneeling(fig, low.drop); }
  }
  const N = 12, H = Array.from({ length: N + 1 }, (_, i) => rest(i / N)), height = (u) => { const i = Math.min(N - 1, Math.floor(u * N)); return lerp(H[i], H[i + 1], u * N - i); };
  log(`голеностоп ${say(ankle)}, носок вниз на ${low.drop.toFixed(0)}°, колено на высоте ${H.filter((_, i) => i % 3 === 0).map(cm).join(' ')} см`);
  return Object.assign((u) => { at(u, height(u)); return legs; }, { ankle });
}

/**
 * Нордическое сгибание: руки наготове перед грудью, внизу ладони ложатся на опору высотой floor и помогают оттолкнуться. hand — [от середины, на сколько впереди плеч].
 * Повтор начинается с середины опускания (так упражнение узнаётся лучше всего): D — сколько длится каждая часть, x0 — какая доля опускания уже пройдена.
 */
export function falling(b, lay, { floor, lean, hand = [0.27, 0.01], ready = [-0.03, -0.11, 0.25], D = { down: 2.7, touch: 0.3, up: 1.7, top: 0.5 }, x0 = 0.52 }, log) {
  const { fig } = b, flat = openHand(fig, { spread: 3 }), soft = openHand(fig, LOOSE), elbow = V(-0.35, -1, -0.1), tilt = (u) => spin(X, lean(u));
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 5, elevation: 0 });
  const shoulder = (u) => { lay(u); return b.joint('upper_arm_r'); }, S0 = shoulder(0), spot = V(-hand[0], floor + flat.lift, S0.z + hand[1]), palm = flat.turn(Y, V(0.22, 0, 1));
  // место кисти от плеча в осях корпуса: у самого низа она стоит на опоре, пока корпус уже поднимается, потом плавно уходит к груди
  const own = (u) => spot.clone().sub(shoulder(u)).applyQuaternion(tilt(u).invert()), near = own(0), slope = own(0.01).sub(near).multiplyScalar(100), far = V(...ready);
  let hold;
  const arms = (u) => {
    const u2 = u * u, u3 = u2 * u, w = 3 * u2 - 2 * u3, turn = tilt(u);
    const p = near.clone().multiplyScalar(1 - w).addScaledVector(far, w).addScaledVector(slope, u - 2 * u2 + u3).applyQuaternion(turn).add(b.joint('upper_arm_r')), q = spin(X, -52 * w).multiply(palm);
    for (const s of SIDES) b.fingers[s] = Object.fromEntries(Object.entries(flat.fingers).map(([n, v]) => [n, Object.fromEntries(Object.entries(v).map(([k, x]) => [k, lerp(x, soft.fingers[n]?.[k] ?? x, w)]))]));
    hold = planted(b, 'r', { p, q, pole: elbow.clone().applyQuaternion(turn), wrist: -50 });
    b.mirror('r', ['arm']);
    return p;
  };
  const pose = (u) => { const legs = lay(u); return { legs, p: arms(u) }; };
  lay(0);
  b.aimAt('r', spot, elbow.clone().applyQuaternion(tilt(0)), -80);
  for (let i = 0; i < 4; i++) pose(0);
  for (const u of [0, 0.1, 0.25, 0.5, 0.75, 1]) {
    const { legs, p } = pose(u);
    log(`${u}: корпус ${b.pitch.toFixed(0)}°, колено ${legs[0].knee.toFixed(0)}°, плечи ${say(b.joint('upper_arm_r'))}, таз ${say(b.hips())}, кисть ${say(p)} (мимо на ${(b.joint('hand_r').distanceTo(p) * 1000).toFixed(1)} мм), довёрнута на ${hold.tilt.toFixed(0)}°, ${b.text()}`);
  }
  const rest = D.down * (1 - x0), ends = [rest + D.touch, rest + D.touch + D.up, rest + D.touch + D.up + D.top, rest + D.touch + D.up + D.top + D.down * x0].map((v) => round(v)), total = ends[3];
  const rhythm = {
    total, phases: ['hold', 'up', 'top', 'down'].map((id, i) => ({ id, from: i ? ends[i - 1] : 0, to: ends[i] })),
    u(t) { const x = ((t % total) + total) % total; return x < rest ? 1 - s5(x0 + x / D.down) : x < ends[0] ? 0 : x < ends[1] ? s5((x - ends[0]) / D.up) : x < ends[2] ? 1 : 1 - s5((x - ends[2]) / D.down); },
  };
  return { pose: (u) => { pose(u); return {}; }, rhythm };
}

/** Верх голени у валика: насколько высоко кожа на этом z, м. */
export function calfTop(b, z, reach = 0.02) {
  const P = b.surface(b.patch('calf', /^(shin|foot)_r/));
  let top = 0;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 2] - z) < reach) top = Math.max(top, P[i + 1]);
  return top;
}
export { dress };
