// Пресс с весом на коврике: мяч между ладонями, блин за края, гантель у груди. Верх коврика — F.
import * as THREE from 'three';
import { V, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, X, Y, Z, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { onBallHand } from './still-dance.mjs';
import { bowl } from './squat-goblet.mjs';
import { onHead } from './neck-plate.mjs';
import { wheelGrip } from './overhead.mjs';
import { turnOf } from './crunches.mjs';

export const track = ({ c, q }) => [...c.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
/** Поворот, у которого оси x и y смотрят вдоль этих направлений (y — главная). */
export const facing = (x, y) => { const v = y.clone().normalize(), u = x.clone().addScaledVector(v, -x.dot(v)).normalize(); return turnOf(new THREE.Matrix4().makeBasis(u, v, u.clone().cross(v))); };

/** Обе кисти держат предмет: в его осях кисть стоит в hold = { p, q, fingers } (правая; левая — отражение). put({ c, q }, poles) ставит руки точно, poles — куда смотрят локти { r, l } или один для правой. */
function twoHanded(b, hold, { straight = 0 } = {}) {
  return {
    fingers: hold.fingers, hold,
    put({ c, q }, poles) {
      return SIDES.map((s) => {
        b.fingers[s] = hold.fingers;
        const p = (s === 'r' ? hold.p.clone() : flip(hold.p)).applyQuaternion(q).add(c), h = q.clone().multiply(s === 'r' ? hold.q : flipQ(hold.q));
        return armTo(b, s, { p, q: h, pole: poles.r ? poles[s] : s === 'r' ? poles : flip(poles) }, { straight });
      });
    },
    track,
  };
}
/** Что с руками: сгиб локтей, скрутка предплечий, запястья. */
export const armsText = (b, r) => `руки ${r.map((x) => `${x.bend.toFixed(0)}° ${x.supination.toFixed(0)}°${x.miss > 0.05 ? ` НЕ ДОСТАЁТ ${x.miss.toFixed(1)}` : ''}`).join(' | ')}, запястья ${SIDES.map((s) => wristOf(b, s).map((v) => v.toFixed(0)).join('/')).join(' ')}`;

/** Мяч радиуса R между ладонями: в его осях x — от правой ладони к левой, y — куда смотрят пальцы. under — на сколько ° ладони заходят под мяч (к −z), turn — наклон пальцев к +z. Пальцы лежат на самом мяче. */
export function ballHold(b, R, { under = 0, turn = 0, ...more } = {}, log) {
  const H = onBallHand(b.fig, R, log), n = V(Math.cos(rad(under)), 0, Math.sin(rad(under))), d = V(0, Math.cos(rad(turn)), Math.sin(rad(turn))), f = d.addScaledVector(n, -d.dot(n)).normalize();
  const q = turnOf(new THREE.Matrix4().makeBasis(f, n, f.clone().cross(n)).multiply(H.own.clone().invert()));
  return twoHanded(b, { p: H.c.clone().applyQuaternion(q).negate(), q, fingers: H.fingers }, more);
}

/** Блин держат за края, как руль: в его осях наружная сторона — к +z, верх — к +y. */
export function plateHold(b, kg, { grip, ...more } = {}, log) {
  const disc = onHead({ at: () => ({ p: V(0, 0, 0), n: V(0, 0, 1) }) }, { kg, az: 0, y: 0, soft: -0.015 }), h = wheelGrip(b.fig, disc, grip, log);
  return { ...twoHanded(b, { p: h.p, q: h.q, fingers: h.fingers }, more), disc };
}

/**
 * Гантель стоит вдоль груди, верхняя голова лежит в ладонях: место и руки — в осях груди, дальше всё едет вместе с ней. at — середина гантели от середины между плечами [вниз, вперёд].
 * Возвращает { set() — поставить руки (один раз), now(world) → { c, q } }.
 */
export function chestBell(b, { kg = 16, r, at = [-0.1, 0.235], pole = V(-0.5, -1, 0.3), hold = {} }, log) {
  const G = bowl(b.fig, { kg, r, out: 8, roll: 40, turn: 0, ...hold }, log), chest = b.id('spine_05');
  for (const s of SIDES) b.fingers[s] = G.fingers;
  let own = null;
  const set = () => {
    const w = b.world(), Q = turnOf(w[chest]), up = Y.clone().applyQuaternion(Q), S = b.joint('upper_arm_r', w).add(b.joint('upper_arm_l', w)).multiplyScalar(0.5), c = S.clone().add(V(0, ...at).applyQuaternion(Q)), P = G.place(up);
    // чаша из ладоней считается для отвесной гантели; вокруг своей оси её поворачивает грудь
    const right = armTo(b, 'r', { p: c.clone().add(P.from), q: P.q, pole: pole.clone().applyQuaternion(Q) });
    b.mirror('r', ['arm']);
    const inv = w[chest].clone().invert();
    own = { c: c.applyMatrix4(inv), up: V(0, 1, 0) };
    return right;
  };
  const now = (w = b.world()) => ({ c: own.c.clone().applyMatrix4(w[chest]), up: own.up.clone().transformDirection(w[chest]) });
  const gap = (part, w = b.world()) => { const { c, up } = now(w); return G.gap(b.surface(part, w), c, up).gap; };
  return { G, set, now, gap, track: (w) => { const { c, up } = now(w); return G.track(c, up); }, move: (d) => { at = [at[0], at[1] + d]; } };
}
export { Body, SIDES, THREE, V, X, Y, Z, armTo, cm, flip, flipQ, lerp, rad, round, spin, turnOf, wristOf, xyz };
