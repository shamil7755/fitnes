// Сидя на коврике: подошвы вместе, левое колено опущено в сторону, правое поднято и отведено, на нём стоит локоть правой руки.
import { V, lerp, rad } from './kit.mjs';
import { Y, Z, cm, flip, flipQ, xyz } from './body.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { Skin } from './stretch-touch.mjs';
import { footTurn } from './yoga-floor.mjs';
import { bisect } from './bridges-floor.mjs';
import { F } from './sidelying.mjs';

const UPPER = 0.2708;

/**
 * feet — где сходятся подошвы [x, z голеностопов]; tilt — на сколько ° правая стопа завалена на наружный край (90 — подошва отвесно); open — куда смотрят колени (правое, левое).
 * lean — наклон таза вперёд, spine — спина; turn — разворот корпуса; rest — куда от колена до локтя; palm — левое запястье на полу [x, z].
 * Корпус отклоняется влево ровно настолько, чтобы локоть встал на колено. Возвращает { u, S, E }: направление плеча, плечевой сустав и локоть.
 */
export function elbowOnKnee(b, { feet = [-0.12, 0.28], tilt = 58, open = [V(-0.55, 0.85, -0.06), V(1, 0.22, 0.05)], lean = -2, spine = [2, 2, 1, 1, 0], neck = [-1, -1, -1], turn = 0, rest = V(-0.25, 1, 0), palm = [0.34, -0.12], dir = V(0.6, 0, -1), soft = 0.004 }, log) {
  const { fig } = b, foot = b.patch('стопа', /^(foot|toes)_r/), o = fig.joint(fig.pose({}).world, 'foot_r'), v = V(0, 0, 0), butt = b.patch('ягодицы', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.68 && p[1] < 1.0 && p[2] < 0.08);
  /** Стопа, заваленная на наружный край на a °: поворот правой стопы и её голеностоп от точки, где подошва касается плоскости x = 0. */
  const edge = (a, yaw = 0) => {
    const q = footTurn(fig, V(Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), V(-Math.sin(rad(a)), Math.cos(rad(a)), 0));
    let x = -Infinity, y = Infinity;
    for (const i of foot.ids) { v.fromArray(fig.rest.P, i * 3).sub(o).applyQuaternion(q); x = Math.max(x, v.x); y = Math.min(y, v.y); }
    return { q, x: -x, y: F - 0.003 - y };
  };
  const R = edge(tilt), L = edge(84), A = { r: V(feet[0] + R.x, R.y, feet[1]), l: V(feet[0] - L.x, L.y, feet[1]) };
  const legs = () => [b.legTo('r', { p: A.r, q: R.q, pole: open[0] }), b.legTo('l', { p: A.l, q: flipQ(L.q), pole: open[1] })];
  let y = 0.11;
  // крен делят таз и спина: таз отрывается от коврика совсем чуть-чуть
  const sit = (roll) => {
    b.pitch = lean; b.yaw = turn; b.roll = roll * 0.35; b.spine = { flexion: spine, side_bend: [0.2, 0.2, 0.2, 0.15, 0.1].map((k) => k * roll) }; b.neck = { flexion: neck, side_bend: [-0.2, -0.2, -0.2].map((k) => k * roll) };
    let l;
    for (let i = 0; i < 3; i++) { b.hipsAt(V(0, y, 0)); l = legs(); y += F - 0.006 - b.gap(butt, Y, 0); }
    return l;
  };
  Object.assign(b.arm.r, { protraction: -6, elevation: -4 }); Object.assign(b.arm.l, { protraction: -4, elevation: 2 });
  const knee = b.patch('колено r', /^(thigh|shin)(_ease\d)?_r$/, (p) => p[1] > 0.24 && p[1] < 0.56), near = b.patch('локоть r', /^(upper_arm|forearm|radius)(_ease\d)?_r$/, (p) => Math.hypot(p[0] + 0.24, p[1] - 1.049, p[2] - 0.065) < 0.13), away = rest.clone().normalize();
  const m = (u, a) => { const f = Z.clone().addScaledVector(u, -u.z).normalize(), c = u.clone().cross(f); if (c.y < 0) c.negate(); return f.multiplyScalar(Math.cos(rad(a))).addScaledVector(c, Math.sin(rad(a))); };
  const place = (far) => {
    const E = () => b.joint('shin_r').addScaledVector(away, far);
    const roll = bisect((k) => { sit(k); return b.joint('upper_arm_r').distanceTo(E()) - UPPER; }, -12, 32, 14);
    const legsNow = sit(roll), S = b.joint('upper_arm_r'), u = E().sub(S).normalize();
    return { roll, S, E: E(), u, legsNow };
  };
  const press = (p) => { let low = Infinity; for (const a of [0, 45, 88]) { b.aim('r', { u: p.u, m: m(p.u, a), bend: 90, twist: 0 }); const w = b.world(); low = Math.min(low, new Skin(fig.surface(w, knee)).low(b.surface(near, w))); } return low; };
  let lo = 0.04, hi = 0.14;
  for (let i = 0; i < 9; i++) { const k = (lo + hi) / 2; if (press(place(k)) < -soft * 1000) lo = k; else hi = k; }
  const p = place(hi);
  log?.(`сидит: колени ${p.legsNow.map((l) => l.knee.toFixed(0)).join(' и ')}°, не достаёт ${p.legsNow.map((l) => l.miss.toFixed(0)).join(' и ')} мм, правое колено ${xyz(b.joint('shin_r'))}, левое ${xyz(b.joint('shin_l'))}, корпус отклонён на ${p.roll.toFixed(1)}°, голеностопы ${xyz(A.r)} | ${xyz(A.l)}`);
  log?.(`локоть на колене: ${cm(hi)} см от сустава, кожа ${press(p).toFixed(1)} мм, плечо ${xyz(p.S)}, локоть ${xyz(p.E)}, направление ${xyz(p.u)}`);
  // левая ладонь на полу сбоку и сзади
  const H = openHand(fig, { spread: 6 }), at0 = V(palm[0], F + H.lift - 0.003, palm[1]), q = flipQ(H.turn(Y, flip(dir.clone().normalize())));
  dress(b, H, ['l']);
  b.aimAt('l', at0, V(0.6, 0, -1), -80);
  let r;
  for (let i = 0; i < 4; i++) r = planted(b, 'l', { p: at0, q, pole: V(0.6, 0, -1), wrist: -75 }, { iters: 150 });
  log?.(`левая ладонь: ошибка ${r.error.toFixed(1)}, довёрнута на ${r.tilt.toFixed(0)}°, плечо ${xyz(b.joint('upper_arm_l'))}, локоть ${xyz(b.joint('forearm_l'))}, ${b.text('l')}`);
  return p;
}
export { F, flip, lerp };
