// Отжимания, в которых руки стоят выше пола: на рукоятях, гантелях, блоках, грифе, скамье, стене.
// Тело — та же прямая линия, что в pushfloor.mjs, но плечи ходят по дуге вокруг носков: их место вдоль пола находится само.
import * as THREE from 'three';
import { Body } from './body.mjs';
import { bones } from './flow-limbs.mjs';
import { gripFor } from './grip.mjs';
import { root } from './solve.mjs';
import { V, clock, ease, film, lerp, rad } from './pushfloor.mjs';

const Y = V(0, 1, 0);

/**
 * Кисть, которая опирается на рукоять радиуса r: axis — вдоль рукояти от большого пальца к мизинцу (для правой руки), tilt — на сколько ° пясть отклонена от отвеса к тылу:
 * при отвесном предплечье это и есть разгиб запястья, и вес идёт через основание ладони прямо в рукоять. slant — насколько наискось рукоять лежит в ладони.
 * on(p) → место правой кисти, если середина ладони держит рукоять в точке p.
 */
export function handle(fig, log, { r, slant = 12, axis, tilt = 24 }) {
  const own = { ...gripFor(fig, r, slant, log), slant }, h = new Body(fig, own).holds.r, A = axis.clone().normalize();
  const n = A.clone().cross(Y).normalize().multiplyScalar(Math.cos(rad(tilt))).addScaledVector(Y, -Math.sin(rad(tilt)));
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(A, n, A.clone().cross(n))).multiply(h.frame.clone().invert()), to = h.at.clone().applyQuaternion(q);
  const ahead = V(to.x, 0, to.z);
  return { fingers: own.grip, q, to, own, ahead, on: (p) => ({ p: p.clone().sub(to), q, ahead }) };
}

/** Самая низкая точка груди и живота — относительно высоты y, м. */
export const over = (b, y, name = 'chest') => b.gapOf(name) + b.floor - y;

export const TEMPO = [['touch', 0.3], ['up', 1.4], ['top', 0.4], ['down', 2.1]];
/**
 * Отжимание от опоры. spot — место кистей, soles — угол подошв к полу внизу и вверху, low(b) — сколько ещё до нижней точки, м (0 — она), bend — сгиб локтя вверху, how — куда смотрят локти,
 * blades — лопатки внизу и вверху, lay(u) — остальное для Prone.lay, from — между какими высотами плеч искать, more(t, u) — остальное в кадре. time — отрезки повтора, показ начинается с первого.
 */
export function dip(b, log, { spot, soles = [56, 67], low, bend = 7, how, blades = [-13, 8], lay = () => ({}), from = [0.26, 0.58], time = TEMPO, more, tracks, watch = () => '', ...rest }) {
  const span = bones(b.fig, 'arm', 'r').span(bend), body = (y, u) => { b.blades(lerp(...blades, u)); b.lay({ at: V(0, y, 1.27), phi: lerp(...soles, u), ...lay(u) }); };
  const top = root((y) => { body(y, 1); b.prop('r', spot, how); return (b.info.r.S.distanceTo(spot.p) - span) * 100; }, from[1], from[1] - 0.01, 1e-5);
  const deep = root((y) => { body(y, 0); return low(b) * 100; }, from[0], from[0] + 0.01, 1e-5);
  const pose = (u) => { body(lerp(deep, top, u), u); b.props(spot, how); more?.(u); };
  for (const u of [0, 0.5, 1]) { pose(u); log(`${u}: ${b.text()} ${watch(b)}`); }
  const c = clock(time), at = (t) => { const k = c.k(t); return k.id === 'touch' ? 0 : k.id === 'top' ? 1 : k.id === 'up' ? ease(k.x, 0, 1) : 1 - ease(k.x, 0, 1); };
  return film(b, log, { dur: c.total, phases: c.phases, pose: (t) => pose(at(t)), tracks: tracks && ((t) => { pose(at(t)); return tracks(b, at(t)); }), ...rest, gear: () => { pose(1); return rest.gear(b); } });
}
