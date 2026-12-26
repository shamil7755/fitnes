// Блин в руках за края: его поверхность, хват и место в мире.
import { V, rad, round } from './kit.mjs';
import { THREE } from './situps-floor.mjs';
import { flip, flipQ } from './body.mjs';
import { planted } from './hands.mjs';
import { holdPlate, onHead } from './neck-plate.mjs';

/** Блин в своих осях: середина в нуле, наружная сторона — к +z, верх — к +y. */
export function disc(kg) {
  const at = (z) => onHead({ at: () => ({ p: V(0, 0, z), n: V(0, 0, 1) }) }, { kg, az: 0, y: 0, soft: 0 });
  return at(-at(0).w / 2);
}

/**
 * Обе кисти держат блин за края: пальцы на наружной стороне, большие — изнутри. side — место на ободе от верха, °.
 * put({ c, q }) — середина и поворот блина в мире: ставит руки, poles — куда смотрят локти { r, l }.
 */
export function gripPlate(b, { kg, side = 90, aim = 0, tilt = 20, deep = 0 }, log) {
  const D = disc(kg), hold = holdPlate(b.fig, D, { side, aim, tilt, deep, bend: [48, 32], thumb: [15, 35, 14, 20, 20] }, log);
  b.fingers.r = b.fingers.l = hold.fingers;
  return {
    R: D.R, w: D.w,
    put({ c, q }, poles, iters, sides = ['r', 'l']) {
      return sides.map((s) => {
        const p = (s === 'r' ? hold.p.clone() : flip(hold.p)).applyQuaternion(q).add(c), h = q.clone().multiply(s === 'r' ? hold.q : flipQ(hold.q));
        return planted(b, s, { p, q: h, pole: poles[s], wrist: 0, k: 60, lim: { hand: [-60, 55] } }, { iters });
      });
    },
    track: ({ c, q }) => [...c.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))],
  };
}
/** Поворот из углов: вокруг отвесной оси, потом наклон, потом вокруг своей оси, °. */
export const turned = (yaw, tip, roll) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(tip), rad(yaw), rad(roll), 'YXZ'));
