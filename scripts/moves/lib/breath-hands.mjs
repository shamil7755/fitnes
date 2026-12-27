// Ладони лежат на животе или на рёбрах и едут вместе с дыханием.
import * as THREE from 'three';
import { V, rad } from './kit.mjs';
import { SIDES, Y, at, cm, facing, sign } from './body.mjs';
import { Shell, drape, into } from './stretch2-skin.mjs';
import { root } from './solve.mjs';

const TRUNK = /^(pelvis|spine_0\d|scapula|clavicle|thigh_ease1)/;
const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m), trunkOf = (b) => b.patch('туловище', TRUNK, undefined, 0.6);

/** Оболочка туловища вокруг линии таз — грудь; front и right — вперёд и направо в осях корпуса. */
function shellOf(b) {
  const w = b.world(), a = b.joint('pelvis', w), d = b.joint('spine_05', w).sub(a), q = turnOf(w[b.id('spine_03')]), front = V(0, 0, 1).applyQuaternion(q);
  const shell = new Shell({ a, d, e: front, from: -0.14, to: d.length() + 0.1 });
  return Object.assign(shell.add(b.fig, trunkOf(b), w).done(2), { front, right: V(-1, 0, 0).applyQuaternion(q) });
}

/** Отдельные вершины участка. */
const pick = (part, list) => {
  const take = (a, n, C) => { const o = new C(list.length * n); list.forEach((v, i) => { for (let k = 0; k < n; k++) o[i * n + k] = a[v * n + k]; }); return o; };
  return { ids: list.map((v) => part.ids[v]), P: take(part.P, 3, Float32Array), N: take(part.N, 3, Float32Array), J: take(part.J, 4, Uint8Array), W: take(part.W, 4, Float32Array) };
};

/**
 * Положить ладонь на туловище: up — на сколько выше таза по телу, м; turn — на сколько градусов от середины вбок; dir — куда смотрят пальцы: [к середине, вверх].
 * more — остальное для drape. Кожа под кистью растягивается вместе с дыханием, и кисть едет за ней: её место запоминается по трём точкам под ладонью.
 * Возвращает () → { p, q }: где кисть сейчас.
 */
export function onSkin(b, s, { up, turn, dir: [inward, rise], press = [3, 1], ...more }, log) {
  const shell = shellOf(b), k = -sign(s), a = rad(turn), out = shell.front.clone().multiplyScalar(Math.cos(a)).addScaledVector(shell.right, k * Math.sin(a));
  const middle = shell.front.clone().multiplyScalar(Math.sin(a)).addScaledVector(shell.right, -k * Math.cos(a)), dir = middle.multiplyScalar(inward).addScaledVector(shell.d, rise);
  const hold = drape(b, s, shell, { at: { s: up, out }, dir, press, ...more }, log), { p: P0, n } = shell.spot(up, out);
  b.fingers[s] = hold.fingers;
  const z = dir.addScaledVector(n, -dir.dot(n)).normalize(), x = n.clone().cross(z), part = trunkOf(b), w = b.world(), { P, N } = b.fig.surface(w, part), v = V(0, 0, 0);
  const spots = [P0.clone().addScaledVector(z, -0.05), P0.clone().addScaledVector(z, 0.07), P0.clone().addScaledVector(x, 0.045)].map((c) => {
    const near = [];
    for (let i = 0; i < part.ids.length; i++) if (N[i * 3] * n.x + N[i * 3 + 1] * n.y + N[i * 3 + 2] * n.z > 0.4) near.push([v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).distanceTo(c), i]);
    return pick(part, near.sort((a, c) => a[0] - c[0]).slice(0, 40).map((e) => e[1]));
  });
  const mean = (part, world) => { const Q = b.surface(part, world), c = V(0, 0, 0); for (let i = 0; i < Q.length; i += 3) c.add(v.set(Q[i], Q[i + 1], Q[i + 2])); return c.multiplyScalar(3 / Q.length); };
  const frame = (world) => { const [A, B, C] = spots.map((p) => mean(p, world)), z = B.clone().sub(A).normalize(), y = z.clone().cross(C.clone().sub(A)).normalize(); return new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(A.add(B).add(C).divideScalar(3)); };
  const own = frame(w).invert().multiply(new THREE.Matrix4().compose(hold.p, hold.q, V(1, 1, 1)));
  return (world = b.world()) => { const m = frame(world).multiply(own), p = V(0, 0, 0), q = new THREE.Quaternion(); m.decompose(p, q, V(0, 0, 0)); return { p, q }; };
}

const FLESH = /^(forearm|upper_arm_ease2)/;
/**
 * Рука, у которой ладонь лежит на теле, а локоть — на полу: floor — его высота (null — локоть на весу и смотрит в сторону pole).
 * Возвращает put(iters): поставить руку, куда сейчас уехала ладонь.
 */
export function restingArm(b, s, spot, { floor = null, pole, wrist = 0, sink = 0.003 }, log) {
  const k = -sign(s), flesh = b.patch(`локоть ${s}`, new RegExp(`${FLESH.source}.*_${s}$|^forearm.*_${s}$`), undefined, 0.5);
  let high = null, way = pole;
  const put = (iters = 40) => {
    const { p, q } = spot(), r = b.reach(s, (h) => [at(h.wrist, p), facing(h.m, q, 14), high === null ? side(h, way) : (h.elbow.y - high) * 400], { iters, wrist, stiff: 0.2, lim: { hand: [-75, 60], deviation: [-30, 35] } });
    return { ...r, tilt: b.plant(s, q) };
  };
  /** На сколько локоть в стороне от плоскости плечо — запястье — pole. */
  const side = (h, pole) => { const d = h.wrist.clone().sub(h.shoulder).normalize(), e = h.elbow.clone().sub(h.shoulder), o = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), c = d.clone().cross(o); return [e.dot(c) * 200, Math.min(0, e.dot(o)) * 200]; };
  const start = (way) => { const { p } = spot(); b.aimAt(s, p, way, -80); return put(120); };
  if (floor !== null) {
    const lie = (a) => { way = V(k * -Math.cos(rad(a)), -Math.sin(rad(a)), 0); start(way); return (b.gap(flesh, Y, floor) + sink) * 1000; };
    const a = root(lie, 25, 32, 0.2, 14);
    lie(a);
    high = b.joint(`forearm_${s}`).y;
    log?.(`локоть ${s} на полу: плечо опущено на ${a.toFixed(0)}°, высота ${cm(high)} см`);
  } else start(way);
  const r = put(100);
  log?.(`рука ${s}: ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text(s)}`);
  return put;
}

/** Насколько кисть и рука заходят в туловище, мм. */
export function skinReport(b, log, name = '', sides = SIDES) {
  const w = b.world(), body = trunkOf(b);
  log(`${name}: ${sides.map((s) => `кисть ${s} ${into(b, b.patch(`вся кисть ${s}`, new RegExp(`^(hand|thumb|index|middle|ring|little).*_${s}$`)), body, w).mm.toFixed(1)}, предплечье ${s} ${into(b, b.patch(`всё предплечье ${s}`, new RegExp(`^(forearm|radius|ulna).*_${s}$`)), body, w).mm.toFixed(1)}`).join('; ')} мм`);
}
/** Не прошли ли кисти друг в друга, мм (99 — между ними больше трёх сантиметров). */
export function handsReport(b, log) {
  const [r, l] = SIDES.map((s) => b.patch(`вся кисть ${s}`, new RegExp(`^(hand|thumb|index|middle|ring|little).*_${s}$`)));
  log(`между кистями: ${into(b, r, l).mm.toFixed(1)} мм`);
}
