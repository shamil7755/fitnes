// Наклон вперёд на петлях или у грифа: прямое тело поворачивается вокруг носков, работают только руки.
import * as THREE from 'three';
import { V, lerp } from './kit.mjs';
import { SIDES, at, along, cm, elbowTo, flip, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { bones } from './flow-limbs.mjs';
import { Prone } from './pushfloor.mjs';
import { rooms, tell } from './pushrings.mjs';
import { root } from './solve.mjs';

const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);

/** Прямое тело на носках: подушечки стоп — в z = toe, стопы — в x от середины. */
export class Leaner extends Prone {
  constructor(fig, hold, { toe = 0, x = 0.09, yaw = 5, spine = [0, 0, 0, 0, 0], neck = -1, lift = -4, line = 0.5, pitch = 35 } = {}) {
    super(fig, { feet: { x, z: toe, yaw }, floor: 0, spine, neck, lift });
    Object.assign(this, { line, pitch, guess: toe + 1.4 * Math.sin((pitch * Math.PI) / 180) });
    this.grasp(hold);
  }
  /** Плечевой пояс — на высоте y, подошвы — под углом phi к полу. */
  lean(y, phi) { this.lay({ at: V(0, y, this.guess), phi, line: this.line, lean: 0, knee: 2 }); this.guess = this.chest().z; return this; }
  /** Наклон груди: направления, заданные в её осях (y — к голове, z — вперёд), переводит в мир. */
  frame() { return turnOf(this.world()[this.id('spine_05')]); }
}

/** Направление рукояти для правой руки: вдоль want, но поперёк стропы up. */
export const square = (want, up) => want.clone().addScaledVector(up, -want.dot(up)).normalize();
/** Предплечье не заворачивается до самого предела: дальше чуть отходит локоть. */
const turned = (h, edge = -166) => Math.min(0, h.a.supination - edge) * 0.5;

/** Высота рядом с y, где растущая функция f проходит через ноль, если спускаться к ней сверху; нет такой — где f меньше всего. */
function settle(f, y, step = 0.006) {
  let a = y + 5 * step, fa = f(a);
  while (fa < 0) { a += 5 * step; fa = f(a); }
  for (let i = 0; i < 80; i++) {
    let c = a - step;
    const fc = f(c);
    if (fc <= 0) { for (let k = 0; k < 16; k++) { const m = (a + c) / 2; if (f(m) > 0) a = m; else c = m; } break; }
    if (fc > fa) break;
    a = c; fa = fc;
  }
  f(a);
  return a;
}

/**
 * Руки на подвесе, тело — прямая линия. arm(u) → { u, m, bend }: куда смотрит плечо и куда сгибается предплечье (в осях груди, для правой руки) и сгиб локтя, °.
 * line — подвес: spot(сторона, рукоять, u, поправка, [наклоны лямок]) → { p, up, axis(поворот груди) }: ближайшее место на натянутой стропе и направление рукояти; slack(p, наклоны) — на сколько рукоять дальше от крепления, чем достаёт стропа, м.
 * loop, tilt — мимо чего проходит рука и наклон лямок по ходу: см. room() и suspension().
 * phi — [внизу, вверху] угол подошв к полу; turn — с какого поворота предплечья начинать (0 — ладонь смотрит туда же, куда сгиб локтя, −170 — в обратную сторону); start — высота плечевого пояса для начала подбора. grips: 'r' — руки одинаковы, 'rl' — каждая со своими поправками off(t).
 */
export function leanOn(fig, log, { hold, body, line, arm, phi, blades = [0, 0], wrist = 0, turn = -90, start = 1.2, off, lim = [-60, 45], loop, tilt, rhythm, levels, gear, grips = 'r' }) {
  const b = new Leaner(fig, hold, body);
  b.setArms({ flexion: 80, abduction: 5, rotation: 0, elbow: 20, supination: turn, hand: wrist });
  let y = start, error = 0, miss = '', held;
  const place = (u, t, iters = 25) => {
    const a = arm(u), ph = lerp(phi[0], phi[1], u);
    b.blades(lerp(blades[0], blades[1], u));
    let H, Q;
    const pose = (v) => {
      b.lean(v, ph); Q = b.frame();
      Object.assign(b.arm.r, { hand: wrist, deviation: 0, fixed: undefined });
      b.aim('r', { u: a.u.clone().applyQuaternion(Q), m: a.m.clone().applyQuaternion(Q), bend: a.bend, twist: b.arm.r.supination + 90 });
      return (H = b.hand('r').hold);
    };
    y = root((v) => line.slack(pose(v), tilt?.(u)), y, y - 0.004, 1e-6, 12);
    pose(y);
    const E = b.hand('r').elbow, at0 = { r: null, l: null };
    b.mirror('r', ['arm']);
    error = 0;
    for (const s of grips === 'rl' ? SIDES : ['r']) {
      const { p, axis, up } = line.spot(s, H, u, off?.(t)[s], tilt?.(u)), e = s === 'r' ? E : flip(E), ax = s === 'r' ? axis(Q) : flip(axis(Q));
      at0[s] = p;
      if (s === 'r') held = { p, axis: ax, up };
      error = Math.max(error, b.reach(s, (h) => [at(h.hold, p, 3000), along(h.dir, ax), at(h.elbow, e, 120), turned(h)], { wrist, iters, lim: { hand: lim } }).error);
      if (s === 'r') { const h = b.hand(s); miss = `ладонь ${xyz(h.hold.clone().sub(p).multiplyScalar(1000))} мм, направление ${along(h.dir, ax).map((v) => v.toFixed(1))}°, локоть ${xyz(h.elbow.clone().sub(e).multiplyScalar(100))} см`; }
    }
    if (grips !== 'rl') b.mirror('r', ['arm']);
    return at0;
  };
  const say = (name) => log(`${name}: плечевой пояс ${xyz(b.chest())}, наклон ${b.pitch.toFixed(1)}°, подошвы ${b.phi.r.toFixed(0)}°, ошибка ${error.toFixed(1)}, рукоять ${xyz(b.hand('r').hold)}\n     ${tell(b)}\n     ${miss}`);
  for (let i = 0; i < 6; i++) place(1, 0, 120);
  say('вверху');
  for (let i = 19; i >= 0; i--) place(i / 20, 0, 60);
  for (let i = 0; i < 3; i++) place(0, 0, 90);
  say('внизу');
  if (loop) { for (const lift of loop.lifts ?? [0]) log(`лямки приподняты на ${lift}°` + rooms(b, { ...loop, lift }, (u) => { for (let i = 0; i < 4; i++) place(u, 0, 60); return { r: held }; })); for (let i = 19; i >= 0; i--) place(i / 20, 0, 40); }
  if (rhythm.u(0) > 0.5) for (let i = 1; i <= 20; i++) place(i / 20, 0, 40);
  let slack = 0;
  const res = cycle(b, log, {
    rhythm, levels, gear: () => gear(b), grips,
    pose: (u, t) => { const p = place(u, t); if (!tilt) slack = Math.max(slack, Math.abs(line.slack(p.r)) * 1000); return { at: Object.fromEntries(Object.entries(p).filter(([, v]) => v)), tracks: tilt ? { sway: tilt(u).map((v) => Math.round(v * 100) / 100) } : undefined }; },
  });
  if (!tilt) log(`стропы натянуты: длина меняется не больше чем на ${slack.toFixed(2)} мм`);
  return res;
}

/**
 * Руки на неподвижном грифе P: тело опускается к нему, сгибая локти. bend — [внизу, вверху] сгиб локтя, °; pole — куда смотрит правый локоть.
 * Гриф поворачивается вместе с кистями: tracks.bar — [высота, z, поворот].
 */
export function leanBar(fig, log, { hold, body, P, bend, phi, pole, blades = [0, 0], wrist = 0, start = 1.2, lim = [-60, 45], rhythm, levels, gear }) {
  const b = new Leaner(fig, hold, body), B = bones(fig, 'arm', 'r'), over = V(-1, 0, 0);
  b.aimAt('r', P.clone().add(V(0, 0.03, -0.05)), pole, 0);
  let y = start, error = 0;
  const place = (u, iters = 25, times = 2) => {
    const ph = lerp(phi[0], phi[1], u);
    b.blades(lerp(blades[0], blades[1], u));
    for (let i = 0; i < times; i++) {
      const W = b.hand('r').wrist.add(P).sub(b.hand('r').hold), want = B.span(lerp(bend[0], bend[1], u));
      y = settle((v) => { b.lean(v, ph); return b.joint('upper_arm_r').distanceTo(W) - want; }, y);
      b.lean(y, ph);
      error = b.reach('r', (h) => [at(h.hold, P), along(h.dir, over), elbowTo(h, pole, 160), turned(h)], { wrist, iters, lim: { hand: lim } }).error;
    }
    b.mirror('r', ['arm']);
    const g = b.grip('r', b.world()), n = V(0, 1, 0).applyQuaternion(new THREE.Quaternion(...g.slice(3)));
    return Math.atan2(n.z, n.y);
  };
  const say = (name) => log(`${name}: плечевой пояс ${xyz(b.chest())}, наклон ${b.pitch.toFixed(1)}°, подошвы ${b.phi.r.toFixed(0)}°, ошибка ${error.toFixed(1)}, от сустава головы до грифа ${cm(b.joint('head').distanceTo(P.clone().setX(0)))} см\n     ${tell(b)}`);
  for (let i = 0; i < 6; i++) place(1, 120, 3);
  say('вверху');
  for (let i = 19; i >= 0; i--) place(i / 20, 60);
  say('внизу');
  if (rhythm.u(0) > 0.5) for (let i = 1; i <= 20; i++) place(i / 20, 40);
  let zero = null;
  return cycle(b, log, { rhythm, levels, gear: () => gear(b), pose: (u) => { const a = place(u); zero ??= a; return { at: { r: P }, tracks: { bar: [P.y, P.z, a - zero].map((v) => Math.round(v * 1e4) / 1e4) } }; } });
}
export { THREE, V };
