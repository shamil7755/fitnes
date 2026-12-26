// Неподвижные позы плеч: рука по направлению или точке, готовая поза с другими руками, разворот всего человека, хват за обод блина.
import * as THREE from 'three';
import { V, lerp, rad, round } from './kit.mjs';
import { SIDES, X, Y, Z, along, at, cm, elbowTo, flip, flipQ, spin } from './body.mjs';
import { inclineGear, kneeling, stand } from './base.mjs';
import { cycle } from './cycle.mjs';
import { KNURL } from './elbow.mjs';
import { gripFor } from './grip.mjs';
import { openHand } from './hands.mjs';
import { holdPlate } from './neck-plate.mjs';
import { root } from './solve.mjs';
import { ONE } from './still.mjs';
import { Girdle } from './traps-shrug.mjs';

export const STAND = { feet: { x: 0.125, z: 0, yaw: 10 }, hip: 0.872, lean: 0, spine: 0, neck: 0 };
/** Свободная раскрытая кисть: пальцы мягко согнуты. */
export const softHand = (fig, curl = [12, 16, 10]) => openHand(fig, { spread: 1, curl, thumb: { thumb_01: { flexion: 4, abduction: 14, rotation: 6 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 12 } } }).fingers;
export const held = (fig, slant, log, r = KNURL) => ({ ...gripFor(fig, r, slant, log), slant });
export const only = (l, s = 'r') => Object.fromEntries(Object.entries(l).map(([k, v]) => [`${k}@${s}`, v]));
/** Одна поза → запись для картинки. gear — список или функция (frames, tracks). */
export const still = (b, log, { levels, gear = [], grips = '', tracks = {}, at: where }) => cycle(b, log, { rhythm: ONE, warm: false, levels, grips, pose: () => ({ tracks, at: where }), gear: (f, t) => (typeof gear === 'function' ? gear(f, t) : gear) });

const ARMS = /^(scapula|clavicle|upper_arm|forearm|radius|hand|index|middle|ring|little|thumb)/;
/** Тело в готовой позе frame, у которого свои только суставы own (обычно руки): остальное — как в кадре. */
export class Posed extends Girdle {
  constructor(fig, frame, opts = {}) {
    super(fig, opts);
    const base = frame.q.map((q) => q.clone()), own = opts.own ?? ARMS, top = fig.rig.joints.findIndex((j) => j.parent < 0);
    this.shift.copy(frame.shift);
    this.around = new THREE.Quaternion();
    this.fig = Object.create(fig);
    this.fig.pose = (angles, shift) => {
      if (!angles.root) return fig.pose(angles, shift);
      const q = fig.rig.solve(angles).map((k, i) => (own.test(fig.rig.joints[i].name) ? k : base[i].clone()));
      q[top] = this.around.clone().multiply(base[top]);
      return { q, world: fig.rig.world(q, shift) };
    };
  }
}
/** Повернуть всего человека вокруг вертикали на a °: точка (x, z) переходит туда же, куда spin(Y, a). */
export function turnAll(b, a) {
  const h = b.hips().applyQuaternion(spin(Y, a));
  if (b.around) b.around.premultiply(spin(Y, a)); else b.yaw += a;
  return b.hipsAt(h);
}

/**
 * Поставить руку s. Все направления — для правой руки, у левой отражаются. d — от плеча к запястью (и bend — сгиб локтя) или p — точка рукояти в мире (не отражается);
 * axis — рукоять от большого пальца к мизинцу, pole — куда смотрит локоть. Пробует несколько разворотов предплечья и берёт самый спокойный.
 */
export function hold(b, s, { d, p, bend = 10, axis, pole, wrist = 0, stiff = 2, firm = 57, twists = [-90, -30, 30, 90], lim }, log) {
  const side = (v) => (s === 'r' ? v.clone() : flip(v)), ax = side(axis).normalize(), po = side(pole), sh = b.joint('upper_arm_' + s), from = { ...b.arm[s] };
  const u = d ? side(d).normalize() : p.clone().sub(sh).normalize(), m = po.clone().negate();
  const errors = (h) => [p ? at(h.hold, p) : [along(h.wrist.clone().sub(h.shoulder).normalize(), u, 60), h.a.elbow - bend], along(h.dir, ax, firm), elbowTo(h, po, 200)];
  let best = null;
  for (const twist of twists) {
    b.arm[s] = { ...from };
    if (p) b.aimAt(s, p.clone().lerp(sh, 0.16), po, twist); else b.aim(s, { u, m, bend, twist });
    let r;
    for (let i = 0; i < 3; i++) r = b.reach(s, errors, { wrist, stiff, iters: 120, calm: i < 2 ? 0.01 : 0, lim: { hand: [-32, 32], ...lim } });
    const cost = r.error + Math.max(0, Math.abs(b.arm[s].rotation ?? 0) - 90) * 0.05;
    if (!best || cost < best.cost - 0.05) best = { cost, error: r.error, arm: { ...b.arm[s] } };
  }
  b.arm[s] = best.arm;
  const h = b.hand(s);
  log?.(`рука ${s}: ошибка ${best.error.toFixed(1)}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, рукоять ${h.hold.toArray().map(cm).join(' ')}, ${b.text(s)}`);
  return h;
}
/** Обе руки одинаково. */
export function both(b, how, log) { const h = hold(b, 'r', how, log); b.mirror('r', ['arm']); return h; }

/** Семь чисел: точка и поворот. */
export const seven = (p, q) => [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
/** Поворот, при котором местные x и y смотрят вдоль этих направлений (y — примерно). */
export function basis(x, y) {
  const a = x.clone().normalize(), b = y.clone().addScaledVector(a, -y.dot(a)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, a.clone().cross(b)));
}

/**
 * Кисти на ободе блина, «на 3 и 9 часов»: пальцы лежат на дальней стороне, большие — на ближней. Блин стоит лицом к человеку.
 * place(c, q) — середина и поворот (без поворота ось блина — вперёд) → для каждой руки { p, q }.
 */
export function rim(fig, kg, how, log) {
  const [R, w] = { 5: [0.115, 0.024], 10: [0.1625, 0.03] }[kg], r0 = 0.005, face = (k) => { const m = (a, b) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); }; return w / 2 - w * 0.2 * m(R * 0.3, R * 0.35) * (1 - m(R * 0.81, R * 0.87)); };
  const half = (s) => (x, y, z) => { const h = z * s, k = Math.hypot(x, y), e = k - (R - r0); if (e <= 0) return Math.max(h - face(k), k - R); return h > w / 2 - r0 ? Math.hypot(e, h - (w / 2 - r0)) - r0 : k - R; };
  const disc = { kg, R, w, c: V(0, 0, 0), a: Z.clone(), up: Y.clone(), outer: half(1), inner: half(-1) };
  const g = holdPlate(fig, disc, { side: 90, aim: 0, tilt: 76, deep: 0.004, bend: [62, 14], thumb: [10, 30, 10, 14, 14], name: 'на ободе', ...how }, log);
  return { ...g, R, place: (c, q) => ({ r: { p: g.p.clone().applyQuaternion(q).add(c), q: q.clone().multiply(g.q) }, l: { p: flip(g.p).applyQuaternion(q).add(c), q: q.clone().multiply(flipQ(g.q)) } }), track: (c, q) => seven(c, q.clone().multiply(basis(Z, Y))) };
}

/**
 * Лечь грудью на наклонную скамью, лицом вниз, колени на сиденье (как в freecurls.mjs: prone-incline-curl). over — на сколько плечи выше края спинки.
 * Возвращает скамью для приложения.
 */
export function proneBench(b, { tilt, over = 0, sink = 0.014, spine = [0, -1, -1, -1, 0], neck = [-5, -5, -5], drop = 34 }, log) {
  const S = { top: 0.41, width: 0.27, thick: 0.07, tilt, back: 0.88, seat: 0.36, rise: 4 }, a = rad(tilt), rise = rad(S.rise), hinge = V(0, S.top, 0);
  const n = V(0, Math.cos(a), -Math.sin(a)), d = V(0, Math.sin(a), Math.cos(a)), edge = hinge.clone().addScaledVector(d, S.back);
  const part = b.patch('front', /^(pelvis|spine|scapula|clavicle)/, (p, k) => k[2] > 0.2 && Math.abs(p[0]) < S.width / 2);
  const above = (from, to) => {
    const P = b.surface(part), s = b.joint('upper_arm_r');
    let low = Infinity;
    for (let i = 0; i < P.length; i += 3) {
      const down = (s.y - P[i + 1]) * d.y + (s.z - P[i + 2]) * d.z;
      if (down > Math.max(from, over) && down < Math.min(to, over + S.back)) low = Math.min(low, (P[i + 1] - edge.y) * n.y + (P[i + 2] - edge.z) * n.z);
    }
    return low;
  };
  const lay = (lean) => { b.pitch = 90 - tilt + lean; for (let i = 0; i < 3; i++) { b.shift.addScaledVector(d, over - b.joint('upper_arm_r').sub(edge).dot(d)); b.shift.addScaledVector(n, -sink - above(0, 1)); } };
  b.spine = { flexion: spine }; b.neck = { flexion: neck };
  lay(root((v) => { lay(v); return (above(0, 0.27) - above(0.33, 0.5)) * 100; }, 0, 3, 1e-3, 12));
  const up = V(0, Math.cos(rise), Math.sin(rise)), back = V(0, Math.sin(rise), -Math.cos(rise)), H = b.joint('thigh_r'), K = V(-0.082, 0, 0), thigh = H.distanceTo(b.joint('shin_r')), high = H.clone().sub(hinge).dot(up) - 0.038;
  K.add(hinge).addScaledVector(up, 0.038).addScaledVector(back, H.clone().sub(hinge).dot(back) + Math.sqrt(Math.max(0, thigh ** 2 - high ** 2 - (H.x - K.x) ** 2)));
  const leg = b.legTo('r', { p: K.clone().addScaledVector(back, 0.399).addScaledVector(up, -0.012), q: kneeling(b.fig, drop), pole: V(0, -1, 0.5) });
  b.mirror('r', ['leg']);
  log?.(`на скамье грудью: таз ${b.hips().toArray().map(cm).join(' ')}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')} (${leg.knee.toFixed(0)}°, не хватает ${leg.miss.toFixed(0)} мм)`);
  return { gear: { ...S, kind: 'curlincline', z: 0, turned: true }, n, d, edge, S };
}

/** Наклон в тазобедренных, груз под плечами: корпус почти параллелен полу. */
export function bent(b, { lean = 68, hip = 0.79, x = 0.15, mass = 0.15, neck = [-8, -8, -8], spine = [0, 0, -1, -1, -1] }, log) {
  const load = V(0, 0.6, 0.35);
  for (let i = 0; i < 3; i++) { stand(b, { feet: { x, z: 0, yaw: 10 }, hip, lean, spine, neck, load: [[mass, load]] }, i > 1 ? log : null); load.z = b.joint('upper_arm_r').z; }
  const s = b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5), h = b.hips(), head = s.clone().sub(h).setX(0).normalize();
  return { head, front: V(0, -head.z, head.y) };
}
export { SIDES, V, X, Y, Z, cm, flip, flipQ, inclineGear, lerp, rad, round, spin };
