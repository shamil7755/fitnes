// Ротация плеча стоя: свободная кисть на поясе, локоть у бока, между ними может быть мягкий валик; лента от стойки к кулаку.
import * as THREE from 'three';
import { V, rad, round } from './kit.mjs';
import { cm, xyz } from './body.mjs';
import { stand } from './base.mjs';
import { onWaist } from './cablecurls-hold.mjs';
import { lay } from '../../../src/body/gear/bands.ts';

/** Встать прямо, левая кисть на поясе, правая рука свободна: плечо чуть отведено назад и вниз. */
export function ready(b, { feet = { x: 0.12, z: 0, yaw: 10 }, hip = 0.875 } = {}, log) {
  stand(b, { feet, hip, lean: 0, spine: 0, neck: 0 }, log);
  onWaist(b, log);
  Object.assign(b.arm.r, { protraction: -3, elevation: -2 });
  return b;
}

/**
 * Локоть у бока. thick — толщина мягкого валика, который зажат между рукой и боком (0 — рука просто прижата к телу), k — место от плеча (0) до локтя (1), ahead — на сколько ° локоть впереди плеча.
 * r и long — радиус и длина валика; он лежит вдоль z, с торца видно, что полотенце свёрнуто. Возвращает { u, roll }: направление плеча и снаряд towelroll.
 */
export function tucked(b, { thick = 0, k = 0.86, ahead = 2, r = 0.036, long = 0.2, shift = 0.01 } = {}, log) {
  const arm = b.patch('внутренняя сторона руки', /^(upper_arm|forearm)(_ease\d)?_r$/), trunk = b.patch('бок у руки', /^(spine|pelvis)/), dir = (a) => V(-Math.sin(rad(a)), -Math.cos(rad(a)), Math.sin(rad(ahead))).normalize();
  const look = (a) => {
    b.aim('r', { u: dir(a), m: V(0, 0, 1), bend: 90, twist: 0 });
    const w = b.world(), c = b.joint('upper_arm_r', w).lerp(b.joint('forearm_r', w), k);
    // самое тесное место рядом с этой высотой: рука — справа (меньше x), бок — слева
    const span = (part, way) => { const P = b.surface(part, w); let x = way < 0 ? Infinity : -Infinity; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - c.y) < 0.022 && Math.abs(P[i + 2] - c.z) < 0.05) x = way < 0 ? Math.min(x, P[i]) : Math.max(x, P[i]); return x; };
    return { c, hand: span(arm, 1), side: span(trunk, -1) };
  };
  let lo = -4, hi = 45;
  for (let i = 0; i < 14; i++) { const a = (lo + hi) / 2, g = look(a); if (g.side - g.hand > (thick || -0.003)) hi = a; else lo = a; }
  const { c, hand, side } = look(hi), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(1, 0, 0), V(0, 1, 0)));
  log?.(`локоть у бока: плечо отведено на ${hi.toFixed(1)}°, между рукой и боком ${cm(side - hand)} см, место ${xyz(c)}`);
  return { u: dir(hi), roll: thick ? { kind: 'towelroll', at: [round((hand + side) / 2), round(c.y), round(c.z + shift)], q: q.toArray().map((v) => round(v, 1e5)), r, long, flat: round((side - hand + 0.008) / 2 / r, 1e3) } : null };
}

/** Лента-петля: один конец в кулаке правой руки, другой обхватывает стойку (x, z) на высоте y. tight — во сколько раз она растянута в самом коротком положении. Возвращает gear(frames, tracks). */
export const tether = ({ x, z, y, height = 1.6, r = 0.03, width = 0.04, thick = 0.004, tight = 1.2 }, log) => (_, tracks) => {
  const over = [{ fist: 'r' }, { at: [round(x), round(y), round(z)], r }], set = { over, loop: true, width, thick, rest: 1e9 };
  const long = tracks.grip.map((g) => lay(set, { at: {}, grip: { p: V(...g), q: new THREE.Quaternion(...g.slice(3)) } }).length), rest = Math.min(...long) / tight;
  log?.(`лента: петля ${cm(Math.min(...long))}…${cm(Math.max(...long))} см, растянута от ${tight} до ${(Math.max(...long) / rest).toFixed(2)}`);
  return [{ kind: 'post', x: round(x), z: round(z), r, height }, { kind: 'band', ...set, rest: round(rest) }];
};
