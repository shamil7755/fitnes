// Стоя: наклон на одной ноге с гантелью в другой руке, приседание с отведением прямой ноги, маленькие круги прямыми руками, вакуум живота.
import * as THREE from 'three';
import { V, deg, lerp, rad, s5 } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo, flip, sign, spin, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';

/** Доля пути от a до c: разгон и торможение плавные, за краями — 0 и 1. */
export const ease = (t, a, c) => s5(Math.min(1, Math.max(0, (t - a) / (c - a))));
/** Длина от тазобедренного сустава до голеностопа, если колено согнуто на k °. */
const legOf = (b) => { const shin = b.rig.joints[b.id('shin_r')], foot = b.rig.joints[b.id('foot_r')], e = shin.dof.find(([n]) => n === 'flexion')[1]; return (k) => foot.offset.clone().applyAxisAngle(e, rad(k)).add(shin.offset).length(); };
/** Какой сгиб колена даёт такое расстояние от таза до голеностопа, °. */
const kneeFor = (reach, far) => { let lo = 0, hi = 150; if (far >= reach(0)) return 0; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (reach(m) > far) lo = m; else hi = m; } return (lo + hi) / 2; };
/** Большее из двух с плавным переходом: он начинается и кончается ровно в w от равенства. */
const over = (a, c, w) => (Math.abs(a - c) >= w ? Math.max(a, c) : c + (a - c + w) ** 2 / (4 * w));

/**
 * Наклон на правой ноге: корпус и свободная левая нога идут как качели, гантель в левой руке висит отвесно под плечом и проходит рядом с опорной голенью.
 * T — [внизу, наверху]: pitch — корпус, knee — опорное колено, thigh и shin — свободная нога, out — насколько плечо рабочей руки отведено, wide — свободной, turn — поворот рукояти к голени, °.
 */
export function hingeAcross(b, log, { feet, T, kg, rhythm, levels, gear }) {
  const reach = legOf(b);
  b.shift.y = 0.06; b.step('r', feet);
  const ankle = b.joint('foot_r'), over = V(ankle.x - 0.006, 0, b.arch(feet));
  let leg, miss = 0, long = 0;
  const lay = (u, iters = 40) => {
    const k = Object.fromEntries(Object.entries(T).map(([n, v]) => [n, lerp(...v, u)]));
    b.pitch = k.pitch; b.neck = { flexion: k.neck };
    b.leg.l = { thigh: { flexion: k.thigh, abduction: 1 }, shin: { flexion: k.shin }, foot: { dorsiflexion: k.foot }, toes: { extension: -4 } };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: k.protraction, elevation: 0 });
    b.aim('r', { u: V(-k.wide, -1, -0.09), m: V(0.25, 0, 1), bend: 12, twist: -14 });
    const a = rad(k.turn), d = V(k.out, -1, k.fore).normalize(), axis = V(Math.sin(a), 0, -Math.cos(a)), S = b.joint('upper_arm_l');
    const e = b.reach('l', (h) => [at(h.hold, S.clone().addScaledVector(d, long)), along(h.dir, axis, 30), elbowTo(h, V(0.35, 0.1, -1), 60)], { iters, stiff: 2, lim: { hand: [-32, 32] } });
    for (let i = 0; i < 8; i++) {
      const c = b.com([[kg / 72, b.hand('l').hold]]);
      b.shift.x += over.x - c.x; b.shift.z += over.z - c.z;
      const h = b.joint('thigh_r');
      b.shift.y += ankle.y + Math.sqrt(reach(k.knee) ** 2 - (h.x - ankle.x) ** 2 - (h.z - ankle.z) ** 2) - h.y;
      leg = b.step('r', feet);
    }
    miss = Math.max(miss, e.error);
  };
  b.aim('l', { u: V(0.05, -1, 0), m: V(0, 0, 1), bend: 14, twist: -20 });
  { const h = b.hand('l'); long = h.hold.distanceTo(h.shoulder); }
  const foot = b.patch('free', /^(foot|toes)_l/);
  for (const u of [1, 0.75, 0.5, 0.25, 0]) {
    lay(u, 150);
    const h = b.hand('l');
    log(`${u}: корпус ${b.pitch.toFixed(0)}°, опорное колено ${leg.knee.toFixed(1)}°, таз ${xyz(b.hips())}, гантель ${xyz(h.hold)}, опорное колено ${xyz(b.joint('shin_r'))}; свободная стопа над полом ${cm(b.gap(foot, V(0, 1, 0), 0))} см, ${b.text('l')}`);
  }
  const res = cycle(b, log, { rhythm, levels, gear, grips: 'rl', pose: (u) => { lay(u); return {}; } });
  log(`рука с гантелью: ошибка до ${miss.toFixed(1)}`);
  return res;
}

/**
 * Приседание, из которого прямая нога уходит в сторону, по очереди: way(t) → { deep — глубина 0…1, side — куда перенесён вес: 1 — на левую ногу, −1 — на правую, out: { r, l } — отведение 0…1 }.
 * feet — стойка (stance из squat-body.mjs), knee и lean — [стоя, внизу], angle — на сколько ° нога отведена от отвеса, hike — на сколько ° поднимается таз с её стороны.
 */
export function asideSquat(b, log, { feet, way, knee, lean, neck, spine, angle, hike = 3, upright = 0.5, rhythm, levels }) {
  const reach = legOf(b), arch = b.arch(feet.r), quat = (s) => new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('foot_' + s)]);
  b.hipsAt(V(0, 0.84, -0.02));
  b.steps(feet);
  const P0 = Object.fromEntries(SIDES.map((s) => [s, b.joint('foot_' + s)])), Q0 = Object.fromEntries(SIDES.map((s) => [s, quat(s)])), X0 = Math.abs(P0.r.x) - 0.006, state = { miss: 0, low: 1 };
  /**
   * Нога, с которой ушёл вес: k — доля отведения. Пока таз близко, стопа стоит; таз уходит вверх — колено выпрямляется всё медленнее,
   * и стопа сама отрывается от пола, а дальше нога почти прямая. Касание пола — то же в обратном порядке.
   */
  const free = (s, k) => {
    const g = sign(s), h = b.joint('thigh_' + s), v = P0[s].clone().sub(h), stood = kneeFor(reach, v.length()), bent = over(stood, lerp(14, 1, ease(k, 0, 0.6)), 15);
    if (!k && bent === stood) return false;
    const a = rad(lerp(deg(Math.atan2(v.x * g, -v.y)), angle, k)), L = reach(bent), z = lerp(v.z, 0.02, ease(k, 0, 0.7)), flat = Math.sqrt(L * L - z * z);
    b.legTo(s, { p: h.add(V(g * flat * Math.sin(a), -flat * Math.cos(a), z)), q: Q0[s], pole: feet[s].pole.clone().lerp(V(g * 0.06, 0, 1), ease(k, 0, 0.6)) });
    const air = b.rig.compose(b.id('foot_' + s), { dorsiflexion: 5 }).multiply(spin(V(0, 1, 0), s === 'r' ? 12 : -12)), own = b.leg[s].foot.quat;
    b.leg[s].foot = { quat: own.clone().slerp(air, ease(k, 0.02, 0.6)) };
    return true;
  };
  const pose = (t) => {
    const { deep, side, out } = way(t), tilt = hike * (out.r - out.l), main = side >= 0 ? 'l' : 'r', other = side >= 0 ? 'r' : 'l';
    b.pitch = lerp(...lean, deep); b.neck = { flexion: lerp(...neck, deep) }; b.roll = tilt;
    b.spine = { flexion: spine, side_bend: [-0.25, -0.25, -0.2, -0.15, -0.15].map((v) => v * tilt * upright * 2) };
    let legs, up;
    for (let i = 0; i < 10; i++) {
      const c = b.com();
      b.shift.x += side * X0 - c.x; b.shift.z += arch - c.z;
      const h = b.joint('thigh_' + main), a = P0[main];
      b.shift.y += a.y + Math.sqrt(reach(lerp(...knee, deep)) ** 2 - (h.x - a.x) ** 2 - (h.z - a.z) ** 2) - h.y;
      legs = Object.fromEntries(SIDES.map((s) => [s, b.step(s, feet[s])]));
      up = free(other, out[other]);
    }
    for (const s of SIDES) if (s !== other || !up) state.miss = Math.max(state.miss, legs[s].miss);
    return { deep, side, out, up: up && other };
  };
  const sole = Object.fromEntries(SIDES.map((s) => [s, b.patch('sole ' + s, new RegExp(`^(foot|toes)_${s}`))]));
  const res = cycle(b, log, { rhythm, levels, gear: () => [], pose: (_, t) => { pose(t); return {}; } });
  for (let t = 0; t < rhythm.total / 2; t += 0.25) {
    const { deep, side, out, up } = pose(t), d = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5).sub(b.hips()), low = Math.min(...SIDES.map((s) => b.gap(sole[s], V(0, 1, 0), 0)));
    state.low = Math.min(state.low, low);
    log(`${t.toFixed(2)}: глубина ${deep.toFixed(2)}, вес ${side.toFixed(2)}, отведение ${out.r.toFixed(2)}/${out.l.toFixed(2)}, таз ${xyz(b.hips())}, колени ${b.leg.r.shin.flexion.toFixed(0)}/${b.leg.l.shin.flexion.toFixed(0)}°, корпус вбок ${deg(Math.atan2(d.x, d.y)).toFixed(1)}°, правый голеностоп ${xyz(b.joint('foot_r'))}, левый ${xyz(b.joint('foot_l'))}, подошвы ${cm(low)} см${up ? ', на весу ' + up : ''}`);
  }
  log(`стопы на полу не достают до ${state.miss.toFixed(1)} мм, подошва не ниже ${cm(state.low)} см`);
  return res;
}

/**
 * Прямые руки в стороны, кисти описывают круги. turn(t) — угол круга, °: 0 — верх, 90 — впереди, значит угол растёт — круги идут вперёд; r — радиус, м;
 * fore — насколько руки вынесены вперёд от плеч, °. Рукоять смотрит назад, ладони — вниз.
 */
export function armCircles(b, log, { turn, r, fore = 6, bend = 5, rhythm, levels, gear, girdle = [0, -4] }) {
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: girdle[0], elevation: girdle[1] });
  const S = V(0, 0, 0), c = V(-Math.cos(rad(fore)), 0, Math.sin(rad(fore)));
  b.aim('r', { u: c, m: V(0, 0, 1), bend, twist: 0 });
  // длина почти прямой руки до рукояти
  const L = b.hand('r').hold.distanceTo(b.joint('upper_arm_r'));
  let worst = 0;
  const side = V(Math.sin(rad(fore)), 0, Math.cos(rad(fore)));
  const put = (t, iters = 40) => {
    const a = rad(turn(t)), d = c.clone().multiplyScalar(Math.sqrt(1 - (r / L) ** 2)).addScaledVector(V(0, 1, 0), (r / L) * Math.cos(a)).addScaledVector(side, (r / L) * Math.sin(a)), p = S.clone().addScaledVector(d, L), axis = V(0, 0, -1).addScaledVector(d, d.z).normalize();
    const e = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis, 40), elbowTo(h, V(0.1, -0.25, -1), 25), (h.a.elbow - bend) * 4], { iters, stiff: 4, lim: { hand: [-32, 32] } });
    b.mirror('r', ['arm']);
    worst = Math.max(worst, e.error);
    return { at: { r: p, l: flip(p) } };
  };
  for (let i = 0; i < 4; i++) { S.copy(b.joint('upper_arm_r')); put(0, 200); } // плечо чуть поднимается вместе с рукой
  for (let i = 0; i <= 4; i++) { const t = i * rhythm.total / 8; put(t, 100); const h = b.hand('r'); log(`${t.toFixed(1)} с: рукоять ${xyz(h.hold)} (плечо ${xyz(h.shoulder)}), ${b.text()}`); }
  worst = 0;
  const res = cycle(b, log, { rhythm, levels, gear, grips: 'r', pose: (_, t) => put(t) });
  log(`круги: рука ${cm(L)} см, ошибка до ${worst.toFixed(1)}`);
  return res;
}
