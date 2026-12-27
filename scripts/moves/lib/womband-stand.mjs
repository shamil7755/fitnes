// Пакет womband, стоя на левой ноге рядом со стулом: прямая правая нога идёт в сторону или назад, на лодыжках — резиновая петля.
import { V, deg, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, Y, Z, along, at, cm, elbowTo, spin, xyz } from './body.mjs';
import { strap } from './bands-ring.mjs';
import { onWaist } from './calves3-hold.mjs';
import { cycle } from './cycle.mjs';
import { gripFor } from './grip.mjs';
import { onLeft, rising } from './hips2-stand.mjs';
import { footOf, legOf, lowest } from './kick-foot.mjs';
import { ankles } from './stretch-pose.mjs';
import { bandSkin, ringOver } from './womband.mjs';

const soft = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const CHAIR = { kind: 'stretchchair', height: 0.94, half: 0.225, r: 0.016, turn: 90 };

/** Конец движения для rising: прямая нога отведена в сторону на a ° от отвеса и чуть назад (back, °); стопа остаётся под прямым углом к голени, носок вперёд. */
export function aside(fig, { a, back = 3, bend = 4, yaw = 4 }) {
  const line = V(-Math.tan(rad(a)), -1, -Math.tan(rad(back))).normalize();
  return { line, bend, pole: V(-0.06, 0, 1), q: spin(Z, -a).multiply(spin(X, back)).multiply(spin(Y, footOf(fig).yaw - yaw)) };
}
/** Прямая нога отведена назад на a ° от отвеса; out — насколько голеностоп снаружи от таза, м; foot — на сколько ° носок поднят к голени. */
export function behind(fig, { a, bend = 4, out = 0.095, foot = 12, yaw = 6 }) {
  const v = legOf(fig, { thigh: a, knee: bend }).setX(-out);
  return { line: v.clone().normalize(), bend, pole: V(-0.05, 0, 1).applyQuaternion(spin(X, deg(Math.atan2(-v.z, -v.y)))).normalize(), q: spin(X, a + bend - foot).multiply(spin(Y, footOf(fig).yaw - yaw)) };
}

/**
 * Левая рука держится за спинку стула сбоку, правая на поясе; правая нога стоит рядом и уходит в положение end(fig) (см. rising).
 * lean — наклон корпуса, ° (весь повтор одинаковый), roll — насколько правая сторона таза выше в конце, over — центр тяжести от середины [в начале, в конце], м; knee — сгиб опорного колена [в начале, в конце]: оно чуть выпрямляется, и прямая нога проходит над полом;
 * x — на каком расстоянии от середины стоят стопы: петля натянута уже в начале.
 */
export function legAway(fig, log, { end, lean = 1.5, roll = 2.5, knee = [14, 10], over = [0.085, 0.09], x = 0.11, spine = [0, 0, -0.5, -0.5, -0.3], rhythm, levels }) {
  const slant = 8, b = new Body(fig), foot = { x, z: 0, yaw: 6 }, rail = V(0.505, CHAIR.height, 0.11), A = ankles(b, { l: foot }).l, mid = b.arch(foot);
  b.pitch = 1; b.hipsAt(V(0, 0.87, 0));
  b.setArms({ flexion: 0, abduction: 8, elbow: 12, supination: -80 });
  const waist = onWaist(b, 'r', { wrist: -20 }, log);
  b.grasp({ ...gripFor(fig, CHAIR.r, slant, log), slant }, ['l']);
  let leg = () => ({});
  const body = (u) => {
    const k = soft(u * 1.3);
    b.pitch = lean; b.roll = roll * k; b.spine = { flexion: spine, side_bend: [-0.27, -0.25, -0.2, -0.16, -0.12].map((v) => v * roll * k) }; b.neck = { flexion: [-0.3 * lean, 0, 0] };
    return onLeft(b, { foot, A, knee: lerp(...knee, soft(u * 2.5)), over: V(lerp(...over, k), 0, mid), free: () => leg(u) });
  };
  body(0);
  const w = fig.pose({}).world, rest = { y: 0, yaw: 6, x, z: fig.joint(w, 'toes_r').z - fig.joint(w, 'foot_r').z + 0.015 }, goal = end(fig);
  for (let i = 0; i < 3; i++) { leg = rising(b, { rest, end: goal }); body(0); } // стойка и начало движения сходятся друг к другу
  body(0.5);
  const pole = V(0.9, -0.3, -0.7), hold = (iters) => b.reach('l', (h) => [at(h.hold, rail), along(h.dir, Z.clone().negate()), elbowTo(h, pole, 60)], { iters, lim: { hand: [-40, 40] } });
  b.aimAt('l', rail.clone().add(V(-0.03, 0.08, -0.02)), pole, 0);
  hold(200);
  const worlds = [];
  for (const u of [0, 0.1, 0.2, 0.35, 0.5, 0.75, 1]) {
    const l = body(u), h = waist(60), r = hold(60), a = b.joint('foot_r'), c = b.joint('thigh_r');
    worlds.push(b.world());
    log(`u ${u}: таз ${xyz(b.hips())}, опорное колено ${l.knee.toFixed(0)}° мимо ${l.miss.toFixed(1)}; правая нога: колено ${l.free.knee.toFixed(0)}°, от отвеса в сторону ${deg(Math.atan2(c.x - a.x, c.y - a.y)).toFixed(0)}° и назад ${deg(Math.atan2(c.z - a.z, c.y - a.y)).toFixed(0)}°, голеностоп ${xyz(a)}, стопа над полом ${cm(lowest(b, 'r'))} см; плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}; рука на стуле: ошибка ${r.error.toFixed(1)}, ${b.text('l')}; пояс ${h.error.toFixed(1)}/${h.tilt.toFixed(0)}°`);
  }
  const loop = strap('ankle', SIDES.map((s) => ringOver(b, worlds, s, 'shin', { above: 0.07, reach: 0.045 })), { width: 0.044, tight: 1.15 });
  const res = cycle(b, log, {
    rhythm, levels, grips: '', pose: (u) => { body(u); waist(30); hold(30); return { at: { l: rail }, tracks: loop.tracks(b.world()) }; },
    gear: (_, tracks) => [{ ...CHAIR, x: rail.x, z: rail.z }, loop.gear(tracks, log)],
  });
  bandSkin(b, res, log, { body: /^(shin|foot|toes)/ });
  return res;
}
