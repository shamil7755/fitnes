// Общее для неподвижных картинок «тяги»: посадка у верхнего блока, упор грудью в наклонную скамью, наклон стоя, вторая рука.
import { V, lerp, rad, round } from './kit.mjs';
import { along, at, cm, elbowTo, toLine } from './body.mjs';
import { sit, stand } from './base.mjs';
import { root } from './solve.mjs';
import { lay, touch } from './stretch-touch.mjs';

export const LATS = { latissimus_dorsi: 1, teres_major: 0.85, rhomboids: 0.45, trapezius_middle: 0.45, trapezius_lower: 0.5, deltoid_posterior: 0.4, biceps_brachii_long: 0.45, biceps_brachii_short: 0.45, brachialis: 0.45 };
export const only = (levels, s = 'r') => Object.fromEntries(Object.entries(levels).map(([k, v]) => [`${k}@${s}`, v]));
export const R = 0.0145, WHEEL = 0.045;

/** Сесть у верхнего блока: бёдра под валиками, корпус отклонён на lean. */
export function seated(b, log, { lean, spine = [1, 1, 1, 0, 0], neck = [2, 2, 2], feet = { x: 0.17, z: 0.41, yaw: 10 }, pulley = 0.13, high = 2.02 }) {
  const G = { kind: 'latpull', seat: 0.45, pulley: [high, pulley], roller: [0, 0], bend: [0.35, 16], r: R };
  sit(b, { top: G.seat, z: 0, lean, spine, neck, feet, seat: [-0.2, 0.11] }, log);
  const thigh = b.surface(b.patch('thighs', /^(thigh|shin)/)), zr = b.joint('shin_r').z - 0.1;
  let yr = 0.9; for (let i = 0; i < 30; i++) yr -= toLine(thigh, V(-0.25, yr, zr), V(0.25, yr, zr)).gap - 0.05;
  G.roller = [round(yr), round(zr)];
  return G;
}
export const lift = (b, u) => { b.spine.flexion = [lerp(1, 0, u), lerp(1, -1, u), lerp(1, -3, u), lerp(0, -3, u), lerp(0, -1, u)]; };
export const toWheel = (w, p) => w.clone().sub(p).normalize();
/** Направление рукояти a поперёк троса d; tilt — насколько конец у мизинца отклонён от ролика. */
export const across = (a, d, tilt = 0) => a.clone().addScaledVector(d, -a.dot(d)).normalize().addScaledVector(d, -tilt).normalize();

/** Лечь грудью на наклонную подушку, которая поднимается вперёд (как в freecurls.mjs): edge — её верхний край, over — на сколько плечи выше края. */
export function chestOn(b, { edge, slope, width, length }, { over, sink = 0.014, spine = 0, neck = 0 }, log) {
  const a = rad(slope), n = V(0, Math.cos(a), -Math.sin(a)), d = V(0, Math.sin(a), Math.cos(a));
  const part = b.patch('front', /^(pelvis|spine|scapula|clavicle)/, (p, k) => k[2] > 0.2 && Math.abs(p[0]) < width / 2);
  const above = (from, to) => {
    const P = b.surface(part), s = b.joint('upper_arm_r');
    let low = Infinity;
    for (let i = 0; i < P.length; i += 3) {
      const down = (s.y - P[i + 1]) * d.y + (s.z - P[i + 2]) * d.z;
      if (down > Math.max(from, over) && down < Math.min(to, over + length)) low = Math.min(low, (P[i + 1] - edge.y) * n.y + (P[i + 2] - edge.z) * n.z);
    }
    return low;
  };
  const put = (lean) => {
    b.pitch = 90 - slope + lean;
    for (let i = 0; i < 3; i++) { b.shift.addScaledVector(d, over - b.joint('upper_arm_r').sub(edge).dot(d)); b.shift.addScaledVector(n, -sink - above(0, 1)); }
  };
  b.spine = { ...b.spine, flexion: spine }; b.neck = { ...b.neck, flexion: neck };
  const lean = root((v) => { put(v); return (above(0, over + 0.2) - above(over + 0.26, over + 0.42)) * 100; }, 0, 3, 1e-3, 12);
  put(lean);
  log(`грудью на подушке: наклон таза ${b.pitch.toFixed(1)}°, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, таз ${b.hips().toArray().map(cm).join(' ')}`);
  return { n, d };
}

/** Наклон стоя: центр тяжести вместе с грузом (share — доля веса тела) над стопами, груз висит под плечами. */
export function bent(b, log, { feet, hip = 0.79, lean = 58, spine = [0, 0, -1, -1, -1], neck = [-8, -8, -8], share = 0.3, high = 0.6 }) {
  const load = V(0, high, 0.25);
  for (let i = 0; i < 3; i++) { stand(b, { feet, hip, lean, spine, neck, load: [[share, load]] }, i > 1 ? log : null); load.z = b.joint('upper_arm_r').z - 0.06; }
  return b;
}

/** Рука s держит рукоять в точке p, направление — axis, локоть — в сторону pole. */
export function grab(b, s, p, axis, pole, { twist = 0, wrist = 0, from = 0.09, lim } = {}, log) {
  const sh = b.joint('upper_arm_' + s), d = p.clone().sub(sh).normalize();
  b.aimAt(s, p.clone().addScaledVector(d, -from), pole, twist);
  let r;
  for (let i = 0; i < 3; i++) r = b.reach(s, (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, pole, 160)], { wrist, iters: 150, lim: { hand: [-40, 40], ...lim } });
  log?.(`рука ${s}: ошибка ${r.error.toFixed(1)}, ${b.text(s)}, локоть ${b.joint('forearm_' + s).toArray().map(cm).join(' ')}`);
  return r;
}

/** Свободная левая ладонь опирается на своё бедро: k — от таза (0) до колена (1), n — куда смотрит кожа бедра, dir — пальцы. */
export function rests(b, log, { k = 0.72, n = V(0.15, 0.5, 1), dir = V(-0.5, -0.75, 0.3), pole = V(1, 0.15, -0.35), wrist = -30, off = 0.07 } = {}) {
  const u = n.clone().normalize(), to = b.joint('thigh_l').lerp(b.joint('shin_l'), k).addScaledVector(u, off);
  return touch(b, 'l', lay(b, 'l', { host: /^(thigh|shin|pelvis)(_ease\d)?_?(l|$)/, hold: 'thigh_l', to, n: u, dir, thumb: [0, 30, 8], flex: [14, 20], pole, wrist }, log), { pole, wrist, iters: 60 });
}
