// Ремень на правой стопе: сидя на коврике и стоя. Ремень не тянется и не скользит по подошве: кулаки идут за её краями на одном и том же расстоянии.
import * as THREE from 'three';
import { lay } from '../../../src/body/gear/bands.ts';
import { V, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, Y, along, at, cm, elbowTo, flip, xyz } from './body.mjs';
import { footTurn } from './asana-pose.mjs';
import { ring } from './bands-ring.mjs';
import { gripFor } from './grip.mjs';
import { legSpan } from './stretch-pose.mjs';
import { touches } from './still-stretcha.mjs';

export const F = 0.012, MAT = { kind: 'mat', width: 0.72, length: 1.75, thick: F, z: 0.34 };

/** Тело, чьи кулаки держат концы ремня. */
export function holder(fig, log) { const b = new Body(fig); b.grasp(gripFor(fig, 0.009, 0, log)); return b; }

/** Сидя на коврике, тазобедренные суставы над z = 0: высота таза находится по коже и помнится до следующего кадра. sit(legs) ставит ноги функцией legs. */
export function sitter(b, { sink = 0.004, start = 0.1 } = {}) {
  const seat = b.patch('сиденье', /^(pelvis|thigh(_ease\d)?_[rl])$/, (p) => p[1] > 0.68 && p[1] < 1.0 && p[2] < 0.08);
  let y = start;
  return (legs, times = 3) => { for (let i = 0; i < times; i++) { b.hipsAt(V(0, y, 0)); legs(); y += F - sink - b.gap(seat, Y, 0); } b.hipsAt(V(0, y, 0)); return legs(); };
}

/** Прямая нога на коврике: пятка стоит на месте, стопа поворачивается вокруг голеностопа. away — где он по z: столько, чтобы икра лежала на коврике. */
export function heelLeg(b, s, { x, yaw = 0, pole = V(0, 1, 0) }) {
  const calf = b.patch('икра ' + s, new RegExp(`^shin(_ease\\d)?_${s}$`)), leg = { away: 0.8 };
  leg.set = (up) => { const h = b.heelOn(s, { x, z: 0, y: F, yaw, up, sink: 0.004 }); h.p.z = leg.away; return b.legTo(s, { ...h, pole }); };
  /** Найти away в нынешней позе таза. */
  leg.lay = (up, press = 0.004) => { let a = 0.7, c = 0.86; for (let i = 0; i < 16; i++) { leg.away = (a + c) / 2; leg.set(up); if (b.gap(calf, Y, F) > -press) a = leg.away; else c = leg.away; } return leg.away; };
  return leg;
}

/**
 * Прямая правая нога на весу: lift — угол от пола, x — голеностоп от середины, knee — сгиб колена. Стопа: point — носок от себя (минус — на себя),
 * turn — подошва внутрь (минус — наружу), swing — носок внутрь (минус — наружу), °.
 */
export function airLeg(b, { x, lift, knee = 4, point = 0, turn = 0, swing = 0 }) {
  const h = b.joint('thigh_r'), n = legSpan(b.fig, knee), side = -x - h.x, a = rad(lift), flat = Math.sqrt(n * n - side * side), d = V(side, Math.sin(a) * flat, Math.cos(a) * flat).normalize();
  const t = Y.clone().addScaledVector(d, -d.y).normalize(), k = rad(point), toe = t.clone().multiplyScalar(Math.cos(k)).addScaledVector(d, Math.sin(k)), up = d.clone().multiplyScalar(-Math.cos(k)).addScaledVector(t, Math.sin(k));
  const q = footTurn(b, 'r', up, toe).premultiply(new THREE.Quaternion().setFromAxisAngle(toe, rad(turn))).premultiply(new THREE.Quaternion().setFromAxisAngle(d, rad(-swing)));
  return b.legTo('r', { p: h.clone().addScaledVector(d, n), q, pole: t });
}

/** Длина ремня между кулаками в этом кадре. */
const lengthOf = (g, towel, r, l) => { const hand = (v) => ({ p: V(...v), q: new THREE.Quaternion(...v.slice(3)) }); return lay({ over: [{ fist: 'r' }, { track: 'towel', skin: g.skin }, { fist: 'l' }], width: g.width, thick: g.thick, rest: 9 }, { at: { towel }, grip: hand(r), gripL: hand(l) }).length; };

/**
 * Ремень огибает правую стопу под пальцами. body(u, t) ставит тело и ноги. hands — места кулаков: { r: [в начале, в растяжении], l: […] }; в растяжении — точно там,
 * в начале — на луче туда от края стопы (длина каждой половины ремня одна и та же). pole — куда смотрят локти { r, l }, tilt — насколько ось кулака идёт вдоль ремня (0 — отвесно),
 * axis — ось правого кулака от большого пальца к мизинцу, если она своя.
 * Возвращает pose(u, t) для cycle, gear(tracks) и show(pairs) — проверка.
 */
export function strapped(b, { body, hands, pole, tilt = 1.1, axis, above = 0.034, width = 0.038, thick = 0.0028, tail = 0.15 }, log) {
  body(1);
  const wrap = ring(b, 'r', 'foot', { above, reach: 0.034 });
  wrap.skin.r = wrap.skin.r.map((row) => row.map((v) => round(v + 4, 10))); // запас: ремень лежит на подошве, а не в ней
  const mid = wrap.skin.r[(wrap.skin.r.length - 1) / 2], n = mid.length, g = { skin: wrap.skin, width, thick };
  // края подошвы под ремнём: куда по местной x
  const edgeAt = (k, w) => { const v = wrap.pose(w); return V((k > 0 ? mid[n / 4] : -mid[(3 * n) / 4]) / 1000, 0, 0).applyQuaternion(new THREE.Quaternion(...v.slice(3))).add(V(...v.slice(0, 3))); };
  const w1 = b.world(), way = edgeAt(1, w1).x < edgeAt(-1, w1).x ? { r: 1, l: -1 } : { r: -1, l: 1 }, edge = (s, w = b.world()) => edgeAt(way[s], w);
  const L = Object.fromEntries(SIDES.map((s) => [s, hands[s][1].distanceTo(edge(s, w1))]));
  const spot = (s, u, w) => { const e = edge(s, w), to = (k) => hands[s][k].clone().sub(edge(s, k ? w1 : w)).normalize(); return { p: e.clone().addScaledVector(to(0).lerp(to(1), u).normalize(), L[s]), d: to(0).lerp(to(1), u).normalize() }; };
  const place = (u, t = 9, iters = 40) => {
    const legs = body(u, t), w = b.world(), out = { legs };
    for (const s of SIDES) {
      const { p, d } = spot(s, u, w), dir = axis ? (s === 'r' ? axis.clone() : flip(axis)).normalize() : Y.clone().multiplyScalar(-1).addScaledVector(d, tilt).normalize();
      const r = b.reach(s, (h) => [at(h.hold, p, 2000), along(h.dir, dir, 8), elbowTo(h, pole[s], 40)], { iters, wrist: 0, stiff: 3, lim: { hand: [-32, 32], deviation: [-18, 22], supination: [-150, -20] } });
      out[s] = p; out[s + 'e'] = r.error;
    }
    return out;
  };
  for (const s of SIDES) { const { p } = spot(s, 1, b.world()); b.aimAt(s, p.clone().add(V(0, 0.03, -0.07)), pole[s], 0); }
  place(1, 9, 200);
  const length = (w = b.world()) => lengthOf(g, wrap.pose(w), b.grip('r', w), b.grip('l', w));
  return {
    pose: (u, t) => { const { r, l } = place(u, t); return { at: { r, l }, tracks: { towel: wrap.pose(b.world()) } }; },
    show(pairs = []) { for (const u of [1, 0.5, 0]) { const o = place(u, 9, 100); log(`ремень ${u}: таз ${b.hips().toArray().map(cm).join(' ')}, колени ${o.legs.map((l) => `${l.knee.toFixed(0)}/${l.miss.toFixed(0)}`).join(' ')}, плечи ${xyz(b.joint('upper_arm_r'))}, кулаки ${xyz(o.r)} | ${xyz(o.l)}, ошибки ${o.re.toFixed(1)} ${o.le.toFixed(1)}, ${b.text('r')} | ${b.text('l')}, ремень ${cm(length())} см${pairs.length ? '; ' + touches(b, pairs) : ''}`); } },
    gear(tracks) {
      const all = tracks.towel.map((v, i) => lengthOf(g, v, tracks.grip[i], tracks.gripL[i])), most = Math.max(...all);
      log(`ремень между кулаками: ${cm(Math.min(...all))}–${cm(most)} см`);
      return { kind: 'footstrap', skin: wrap.skin, width, thick, rest: round(most), tail };
    },
  };
}
export { SIDES, V, Y, cm, flip, lerp, rad, xyz };
