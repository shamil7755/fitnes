// Мостик на лопатках, в котором пятки едут по полу: таз держится на весу, колени сгибаются и разгибаются.
import { V, lerp } from './kit.mjs';
import { SIDES, X, Y, Z, cm } from './body.mjs';
import { dress, openHand, planted } from './hands.mjs';

const bisect = (f, lo, hi, n = 22) => { for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };
const say = (p) => p.toArray().map(cm).join(' ');

/**
 * u = 0 — пятки далеко, 1 — подтянуты к тазу. floor — верх коврика, disc — толщина диска под пяткой; x и yaw — стопы;
 * knee, up и tilt — [далеко, близко]: сгиб колена, подъём носка и наклон корпуса (таз выше плеч), °. hand — ладонь на коврике [от середины, z].
 * Возвращает { pose(u), heel(u) }: heel — z пятки.
 */
export function sliding(b, { floor, disc, x = 0.12, yaw = 5, knee, up, tilt, spine = [0, 0, 0, 2, 3], hand = [0.29, 0.47] }, log) {
  const { fig } = b, H = openHand(fig, { spread: 3 }), pair = (p, u) => lerp(p[0], p[1], u);
  dress(b, H);
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: -2, elevation: -4 });
  const back = b.patch('upper', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.2 && p[1] > 1.05), nape = b.patch('nape', /^(head|neck)/, (p, n) => n[2] < -0.1), arm = b.patch('elbow', /^(forearm|radius)(_ease\d)?_r/), seat = b.patch('hips', /^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1);
  const spot = V(-hand[0], floor + H.lift, hand[1]), q = H.turn(Y, V(0.06, 0, 1)), pole = V(-1, -0.2, 0);
  let first = true, tiltBy = 0;
  const trunk = (u) => {
    b.pitch = -90 - pair(tilt, u); b.spine = { flexion: spine }; b.shift.set(0, 0, 0);
    b.shift.y = floor - 0.004 - b.gap(back, Y, 0);
    b.neck.flexion = bisect((k) => { b.neck.flexion = k; return b.gap(nape, Y, floor) + 0.003; }, -20, 25);
    b.shift.z -= b.joint('upper_arm_r').z;
  };
  const arms = () => {
    if (first) { b.aimAt('r', spot, pole, -80); first = false; }
    const r = planted(b, 'r', { p: spot, q, pole, rest: (h) => Math.min(0, b.gap(arm, Y, floor, h.world) + 0.003) * 1500 });
    b.mirror('r', ['arm']);
    tiltBy = r.tilt;
    return b.joint('hand_r').distanceTo(spot) * 1000;
  };
  const legs = (u, z) => SIDES.map((s) => { const f = b.heelOn(s, { x, z, y: disc, up: pair(up, u), yaw }); return b.legTo(s, { ...f, pole: V(0, 1, 0.3) }); });
  // пятка стоит там, где колено согнуто как задано; лопатки идут за руками, поэтому несколько раз
  const N = 12, S = Array.from({ length: N + 1 }, (_, i) => i / N), place = (u) => { trunk(u); arms(); trunk(u); };
  const heels = S.map((u) => { place(u); return bisect((z) => legs(u, z)[0].miss > 0.01 || legs(u, z)[0].knee < pair(knee, u) ? 1 : -1, 0.4, 1.3, 20); });
  // путь пятки без изломов
  const heel = (u) => { const v = Math.min(N - 1e-6, Math.max(0, u * N)), i = Math.floor(v), f = v - i, m = (j) => (heels[Math.min(N, j + 1)] - heels[Math.max(0, j - 1)]) / (j > 0 && j < N ? 2 : 1); return (2 * f ** 3 - 3 * f ** 2 + 1) * heels[i] + (f ** 3 - 2 * f ** 2 + f) * m(i) + (3 * f ** 2 - 2 * f ** 3) * heels[i + 1] + (f ** 3 - f ** 2) * m(i + 1); };
  const pose = (u) => { trunk(u); const off = arms(); trunk(u); return { legs: legs(u, heel(u)), off }; };
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const { legs: l, off } = pose(u);
    log(`${u}: корпус ${pair(tilt, u).toFixed(0)}°, колени ${l[0].knee.toFixed(0)}° (не достаёт ${l[0].miss.toFixed(1)}), пятки z ${cm(heel(u))}, таз ${say(b.hips())}, ягодицы над ковриком на ${cm(b.gap(seat, Y, floor))} см, колено ${say(b.joint('shin_r'))}, шея ${b.neck.flexion.toFixed(1)}°, ладонь мимо на ${off.toFixed(1)} мм, довёрнута на ${tiltBy.toFixed(0)}°`);
  }
  return { pose, heel };
}
export { X, Z };
