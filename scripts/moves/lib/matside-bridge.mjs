// Мостики на коврике, где наверху двигается что-то ещё: колени, прямая нога, руки. Плечи — в z = 0, голова — к −z, ступни — к +z.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { X, Y, cm, flip, flipQ, spin } from './body.mjs';
import { T, bend, bisect, mix, onBlades, say, seatGap } from './bridges-floor.mjs';
import { root } from './solve.mjs';
import { legShell } from './stretch2-skin.mjs';
import { footTurn, legSpan } from './yoga-floor.mjs';

/**
 * Мостик, руками и ногами которого управляет само упражнение: lay(u) кладёт тело между полом (0) и одной линией плечи — таз — колено (1).
 * legs(u) ставит ноги, hands(u) — руки, spine — сгибы позвоночника [внизу, наверху], bottom — зазор под ягодицами внизу, м.
 */
export function between(b, { legs, hands, spine = [[0, 0, 0, 0, 0], [0, 0, 0, 2, 3]], sink, girdle, side = 'r', bottom = -0.004 }, log) {
  const put = onBlades(b, { sink, girdle }), lay = (tilt, u) => put(tilt, mix(spine[0], spine[1], u), () => legs(u));
  let low = 0, top = 22;
  for (let i = 0; i < 3; i++) {
    top = root((t) => { lay(t, 1); return bend(b, side); }, top, top + 2, 1e-3); hands(1);
    low = bisect((t) => { lay(t, 0); return seatGap(b) - bottom; }, -14, 22); hands(0);
  }
  for (const u of [0, 1]) { const l = lay(lerp(low, top, u), u); hands(u); log?.(`мостик ${u}: корпус ${lerp(low, top, u).toFixed(1)}°, шея ${b.neck.flexion.toFixed(1)}° на сустав, излом ${bend(b, side).toFixed(1)}°, таз ${say(b.hips())}, колени ${say(b.joint('shin_r'))} | ${say(b.joint('shin_l'))}, сгиб ${[l].flat().map((k) => k.knee.toFixed(0)).join(' и ')}°, ${b.text()}`); }
  return (u) => lay(lerp(low, top, u), u);
}

/**
 * Правая стопа перекатывается на наружный край: он остаётся на месте, внутренний отрывается. x, z — голеностоп, когда стопа стоит целиком.
 * Возвращает (lean, °) → { p, q } для Body.legTo.
 */
export function edgeFoot(b, { x, z, yaw = 6, sink = 0.002 }) {
  const { fig } = b, dir = V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw))), flat = footTurn(fig, dir, Y), o = fig.joint(fig.pose({}).world, 'foot_r'), P = b.patch('стопа r', /^(foot|toes)_r/).ids.map((i) => V(0, 0, 0).fromArray(fig.rest.P, i * 3).sub(o).applyQuaternion(flat));
  const low = Math.min(...P.map((p) => p.y)), rim = P.filter((p) => p.y < low + 0.012).reduce((a, p) => (p.x < a.x ? p : a)), v = V(0, 0, 0);
  return (lean) => {
    const r = spin(dir, lean), y = Math.min(...P.map((p) => v.copy(p).applyQuaternion(r).y)), e = rim.clone().applyQuaternion(r);
    return { p: V(-x + rim.x - e.x, T - sink - y, z), q: r.multiply(flat) };
  };
}

/** Прямая левая нога продолжает линию правого бедра; open — отведена в сторону, °, в плоскости тела. point — насколько вытянут носок, knee — сгиб колена. */
export function beside(b, open, { point = 8, knee = 2 } = {}) {
  const d = b.joint('shin_r').sub(b.joint('thigh_r')).setX(0).normalize(), up = V(0, d.z, -d.y), a = d.clone().multiplyScalar(Math.cos(rad(open))).addScaledVector(X, -Math.sin(rad(open))); // как для правой ноги
  const c = Math.cos(rad(point)), n = Math.sin(rad(point)), q = footTurn(b.fig, up.clone().multiplyScalar(c).addScaledVector(a, n), a.clone().multiplyScalar(-c).addScaledVector(up, n));
  return b.legTo('l', { p: b.joint('thigh_l').addScaledVector(flip(a), legSpan(b.fig, knee)), q: flipQ(q), pole: up });
}

/**
 * «Четвёрка»: левая лодыжка лежит поперёк правого бедра у колена и ходит вместе с ним. k — место на бедре (1 — колено), out — за его середину наружу, м,
 * pole — куда смотрит левое колено: [в сторону, вдоль бедра, вверх от бедра]. Возвращает cross() и settle(), который находит, где кожа касается кожи.
 */
export function fourOver(b, { k = 0.9, out = 0.03, pole = [0.85, 0.42, 0.27], ankle = 6 }, log) {
  const lower = b.patch('низ голени l', /^(shin_l|foot_l)$/, (p) => p[1] < 0.12), v = V(0, 0, 0), I = new THREE.Quaternion();
  let h = 0.1;
  const cross = () => {
    const w = b.world(), H = b.joint('thigh_r', w), t = b.joint('shin_r', w).sub(H), L = t.length(), n = V(0, t.z, -t.y).normalize();
    t.divideScalar(L);
    const r = b.legTo('l', { p: H.addScaledVector(t, k * L).addScaledVector(n, h).addScaledVector(X, -out), q: I, pole: V(pole[0], 0, 0).addScaledVector(t, pole[1]).addScaledVector(n, pole[2]) });
    b.leg.l.foot = { dorsiflexion: ankle }; b.leg.l.toes = {};
    return { ...r, n };
  };
  const settle = () => {
    const { n } = cross(), shell = legShell(b, 'r', { face: n });
    h = bisect((x) => { h = x; cross(); const P = b.surface(lower); let g = Infinity; for (let i = 0; i < P.length; i += 3) g = Math.min(g, shell.gap(v.set(P[i], P[i + 1], P[i + 2]))); return g + 0.003; }, 0.05, 0.17);
    const r = cross();
    log?.(`лодыжка на бедре: ${cm(h)} см от его оси, левое колено согнуто на ${r.knee.toFixed(0)}°, стоит в ${say(b.joint('shin_l'))}, правое — в ${say(b.joint('shin_r'))}`);
  };
  return { cross, settle };
}
