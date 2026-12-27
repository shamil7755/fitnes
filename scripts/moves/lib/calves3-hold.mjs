// Удержание равновесия и растяжка стоя: одна нога, доска на валике, маска на глазах, колено вперёд, наклон с поднятой рукой.
import * as THREE from 'three';
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { X, Y, Z, at, cm, elbowTo, facing, flip, flipQ, spin } from './body.mjs';
import { legLong, onBall } from './calves-raise.mjs';
import { lay, touch } from './stretch-touch.mjs';
import { skull } from './neck-skull.mjs';

/** Доля пути на отрезке a…b с плавными краями. */
export const span = (u, a, b) => s5(Math.min(1, Math.max(0, (u - a) / (b - a))));
/** Поворот участка тела от прямой стойки: по нему в мир переводятся направления, заданные от этого участка. */
export function turnOf(b, name, w = b.world()) {
  const q = (m) => new THREE.Quaternion().setFromRotationMatrix(m), i = b.id(name);
  return q(w[i]).multiply(q(b.fig.pose({}).world[i]).invert());
}
/**
 * Кисть на поясе: ладонь на боку таза, пальцы вперёд и чуть вниз; дальше она едет вместе с тазом. Возвращает функцию кадра (iters, k).
 * up и fore — место ладони над тазобедренным суставом и впереди него, back — насколько локоть отведён назад.
 * pivot — если корпус наклоняется к этой руке: на сколько ° кисть при полном наклоне (k = 1) поворачивается на месте вокруг середины ладони; локоть тогда уходит вслед за корпусом.
 */
export function onWaist(b, s, { wrist = -30, up = 0.165, fore = 0, back = 0.25, pivot = 0, flex = [12, 22] } = {}, log) {
  const k = s === 'r' ? 1 : -1, h = b.joint('thigh_' + s), pole = V(-k, 0, -back), out = V(-k, 0.36, 0).normalize(), palm = V(...b.fig.meta.anchors['palm_' + s].offset);
  // подбор капризен к исходной позе, поэтому несколько мест рядом: берётся то, где ладонь и кончики пальцев лежат на коже, а не внутри неё
  const was = { ...b.arm[s] }, score = (g) => Object.entries(g).reduce((t, [part, d]) => t + (/heel|palm|Base/.test(part) ? Math.abs(d + 0.5) : 4 * Math.max(0, -2 - d) + (/3$/.test(part) ? Math.max(0, d) : 0)), 0);
  let held, arm, best = Infinity, said = [];
  for (const [du, df] of [[0, 0], [0.006, 0], [-0.006, 0], [0, 4], [0, -4], [0.006, 4], [-0.006, 4], [0.012, 0]]) {
    const lines = [];
    b.arm[s] = { ...was };
    const h1 = lay(b, s, { host: /^(pelvis|spine|thigh)/, hold: 'pelvis', to: V(h.x - k * 0.065, h.y + up + du, h.z + fore), n: out, dir: V(k * 0.2, -0.35, 1), thumb: [-10, 50, 5], flex: flex.map((v) => v + df), pole, wrist }, (t) => lines.push(t)), e = score(h1.gaps);
    if (e < best) { best = e; held = h1; arm = b.arm[s]; said = lines; }
  }
  b.arm[s] = arm;
  said.forEach((t) => log?.(t));
  b.fingers[s] = held.fingers;
  return (iters = 40, lean = 0) => {
    if (!pivot) return touch(b, s, held, { pole, iters, wrist });
    const { p, q } = held.follow(), n = out.clone().applyQuaternion(turnOf(b, 'pelvis')), mid = palm.clone().applyQuaternion(q).add(p), q2 = new THREE.Quaternion().setFromAxisAngle(n, rad(pivot * lean)).multiply(q), p2 = mid.sub(palm.clone().applyQuaternion(q2));
    return touch(b, s, { follow: () => ({ p: p2, q: q2 }) }, { pole: pole.clone().applyQuaternion(turnOf(b, 'spine_03')), iters, wrist });
  };
}

/**
 * Стойка на одной ноге s: стопа — foot (см. onBall, правая сторона), колено согнуто на knee °. Центр тяжести вместе с грузом load() — в точке x (мир), over (z);
 * свободную ногу ставит free(). Возвращает сгиб колена и сколько не хватило ноги, мм.
 */
export function standOn(b, s, foot, { knee = 8, x, over, free, load }) {
  const L = legLong(b.fig, knee), side = (v) => (s === 'r' ? v.clone() : flip(v)), sideQ = (q) => (s === 'r' ? q : flipQ(q)), p = side(foot.p);
  let leg;
  for (let i = 0; i < 20; i++) {
    const h = b.joint('thigh_' + s);
    b.shift.y += p.y + Math.sqrt(L * L - (h.x - p.x) ** 2 - (h.z - p.z) ** 2) - h.y;
    leg = b.legTo(s, { p, q: sideQ(foot.q), pole: side(foot.pole ?? foot.dir), toes: sideQ(foot.toes) });
    free?.();
    const c = b.com(load?.() ?? []), dx = x - c.x, dz = over - c.z;
    if (Math.hypot(dx, dz) < 1e-5 && i) break;
    b.shift.x += dx; b.shift.z += dz;
  }
  return leg;
}

/** Где голова: сустав и поворот — для снаряда, который на ней надет. */
export function headTrack(b, w = b.world()) {
  const p = V(0, 0, 0), q = new THREE.Quaternion();
  w[skull(b.fig).joint].decompose(p, q, V(0, 0, 0));
  return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
}
/**
 * Маска для сна: мягкая подушка на глазах и резинка вокруг головы — одна поверхность, края прижаты к коже.
 * eye — высота глаз над суставом головы, half — половина высоты подушки, thick — её толщина, band — половина ширины резинки. Точки — правая половина, десятые доли мм.
 */
export function eyemask(fig, { eye = 0.06, half = 0.027, thick = 0.009, band = 0.009, back = 0.062 } = {}) {
  const S = skull(fig), nu = 40, nv = 9, pts = [], mix = (az) => 1 - span(az, 50, 92);
  for (let i = 0; i < nu; i++) {
    const az = (180 * i) / (nu - 1), k = mix(az), mid = lerp(back, eye, (1 + Math.cos(rad(az))) / 2), h = lerp(band, half, k), nose = 0.011 * (1 - span(az, 4, 22)), t = lerp(0.0022, thick, k);
    for (let j = 0; j < nv; j++) {
      const v = -1 + (2 * j) / (nv - 1), y = v < 0 ? mid + v * (h - nose) : mid + v * h, { p, n } = S.at(az, y);
      p.addScaledVector(n, 0.0002 + t * (1 - v ** 6) ** 0.5);
      pts.push(...p.toArray().map((e) => Math.round(e * 1e4)));
    }
  }
  return { kind: 'eyemask', nu, nv, pts };
}

/**
 * Доска на валике: валик катится по полу, доска — по валику, без проскальзывания. x — где ось валика, tilt — наклон доски, ° (плюс — левый край выше).
 * r — радиус валика, thick — толщина доски. Возвращает { c, q } — середина верха доски и её поворот, track — для приложения.
 */
export function rocking({ r, thick }, { x, tilt }) {
  const a = rad(tilt), s = -x - r * a, e = V(Math.cos(a), Math.sin(a), 0), n = V(-Math.sin(a), Math.cos(a), 0);
  const low = V(x, r, 0).addScaledVector(n, r).addScaledVector(e, -s), c = low.clone().addScaledVector(n, thick);
  return { c, q: spin(Z, tilt), low, track: [round(low.x), round(low.y), round(a, 1e5), round(x), round(-x / r, 1e5)] };
}
/** Поставить стопу s на доску: foot — как у onBall, но от середины доски. */
export function onDeck(b, s, deck, foot, pole) {
  const f = onBall(b.fig, { ...foot, y: 0 }, 0), side = (v) => (s === 'r' ? v : flip(v)), sideQ = (q) => (s === 'r' ? q : flipQ(q));
  const p = side(f.p).applyQuaternion(deck.q).add(deck.c), q = deck.q.clone().multiply(sideQ(f.q)), toes = deck.q.clone().multiply(sideQ(f.toes));
  return b.legTo(s, { p, q, toes, pole: pole ?? side(f.dir) });
}
export { THREE, V, X, Y, Z, at, cm, elbowTo, facing, flip, flipQ, lerp, rad, round, spin };
