// Выпады с шагом и возвратом, когда обычного lunges (lunges2-step.mjs) мало: стоящая нога на платформе, повтор без остановок, штанга на плечах.
import * as THREE from 'three';
import { V, lerp, round } from './kit.mjs';
import { SIDES, cm, flip, other, sign } from './body.mjs';
import { cycle } from './cycle.mjs';
import { along, flow, footing, legLevels, sway, turns } from './lunge-kit.mjs';
import { chest, deep, floorOf, hipUnder, kneeGap, kneeRow, legsApart, pose, put, swing, tellHeld } from './lunges2-step.mjs';
import { yoke } from './lunges3-bar.mjs';

const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);
/** Штанга на плечах в том же виде, что и руки из lunges2-arms.mjs: { b, hands }; rod(world) — путь снаряда bodybar для любого готового кадра. */
export function barred(fig, log, set) {
  const y = yoke(fig, log, set), i = y.b.id('spine_05'), own = turnOf(y.b.world()[i]).invert();
  const rod = (w) => [...y.bar(w).toArray().map((v) => round(v)), ...turnOf(w[i]).multiply(own).normalize().toArray().map((v) => round(v, 1e5))];
  return { b: y.b, rod, hands: { set() {}, load: y.load, gear: () => [y.gear] } };
}
/** Дописать путь грифа к готовому повтору. */
export const withRod = (res, rod) => { res.extra.tracks = { ...res.extra.tracks, rod: res.frames.map((f) => rod(f.world)) }; return res; };

/**
 * Поочерёдный выпад с возвратом. Всё — как у lunges, а ещё: rise — на какой высоте стоят обе стопы между шагами (шагающая тогда встаёт на пол),
 * ends — ускорение таза и корпуса в крайних точках [стоя, внизу] (в долях пути за отрезок²): не ноль — разворот без остановки; first — кто шагает первым.
 * go.push может вернуть ещё back: { x, z } — куда человек давит на пол на обратном пути.
 */
export function stepping(fig, log, { b, hands, dir, rhythm: list, T, go: G, levels, first = 'r', rise = 0, ends = [0, 0], check = false }) {
  const stay = { x: T.x ?? 0.1, z: 0, y: rise, yaw: T.yaw ?? 6 }, rhythm = turns(list, first), out = T.out ?? [0, 0], over = { x: T.over ?? stay.x, y: 0, yaw: T.back ?? stay.yaw };
  const E = [[0, ends[0]], [0, ends[1]]], bend = flow([[0, 0], [1, 1]], E);
  const torso = (k) => { b.pitch = lerp(...T.lean, k); b.spine = { ...b.spine, flexion: chest(lerp(...(T.spine ?? [-0.3, 0]), k)) }; b.neck = { flexion: lerp(...(T.neck ?? [-0.5, -2]), k) }; };
  const mass = () => b.com(hands.load()), up = 0.872 + rise;
  // стоя
  torso(0); b.hipsAt(V(0, up, 0));
  for (const s of SIDES) put(b, s, pose(fig, stay));
  hands.set(true);
  for (let i = 0; i < 6; i++) { b.hipsAt(V(0, up, b.hips().z)); for (const s of SIDES) put(b, s, pose(fig, stay)); hands.set(); b.shift.z += b.arch(stay) - mass().z; }
  for (const s of SIDES) put(b, s, pose(fig, stay));
  const c0 = mass();
  // внизу: левая впереди в нуле, правая сзади
  torso(1);
  const { place, low, long } = deep(b, { stay, over, T });
  const legs = place(); hands.set();
  const c1 = mass(), k1 = b.joint('shin_l'), k2 = b.joint('shin_r'), h1 = b.joint('thigh_l');
  if (dir > 0) c1.z += long;
  log(`внизу: таз ${cm(low)} см, шаг ${cm(long)} см, колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}° (${k1.toArray().map(cm).join(' ')}; ${k2.toArray().map(cm).join(' ')}), переднее бедро ${(Math.asin((k1.y - h1.y) / 0.4223) * 180 / Math.PI).toFixed(0)}° к полу, заднее колено до пола ${cm(kneeGap(b, 'r'))}, центр тяжести ${cm(c0.z)} → ${cm(c1.x)} ${cm(c1.z)}`);

  const y = flow(G.y(low, up), E.map(([v, a], i) => [v, a * (G.y(low, up).at(-1)[1] - G.y(low, up)[0][1]) * (i ? 1 : 1)])), push = G.push(c0.z, c1.z, c1.x), tilt = flow(G.tilt), heel = dir > 0 ? flow(G.heel) : () => 0, turn = flow([[0, 0], [0.6, G.turn ?? 3], [1, G.turn ?? 3]]);
  // толчок обратно и шаг могут давить на пол по-разному: back — точки для пути вверх
  const press = (down, up = down, own) => sway(rhythm.phases.flatMap(({ id, side, from, to }) => (id === 'down' ? along({ phases: [{ id, side, from, to }] }, down, own) : id === 'up' ? along({ phases: [{ id, side, from, to }] }, up, own) : [])), rhythm.total, G.rate ?? 2.5);
  const cx = press(push.x, push.back?.x, (W) => sign(other(W))), cz = press(push.z, push.back?.z);
  const there = dir > 0 ? { ...stay, z: long } : { ...over, z: -long }, step = swing(fig, { ...G, from: stay, to: there, tilt });
  const front = flow([[0.05, 0], [1, out[0]]]), rear = flow([[0.05, 0], [1, out[1]]]), h = b.hips(), rows = [];
  h.set(0, up, c0.z);
  let miss = 0;
  const note = [];
  const body = (t) => {
    const { side: W } = rhythm.find(t), S = other(W), k = rhythm.down(t), c = sign(S), spinTo = -c * dir * turn(k);
    torso(bend(k));
    b.spine.rotation = spinTo / 5; b.pelvis = { rotation: -spinTo };
    const ps = pose(fig, stay, heel(k)), pw = step(k), side = (s, p) => (s === 'r' ? p : flip(p)), [os, ow] = dir > 0 ? [rear(k), front(k)] : [front(k), rear(k)];
    let ls, lw;
    for (let i = 0; i < 5; i++) {
      b.hipsAt(h);
      h.y = hipUnder(b, y(k), { [S]: [side(S, ps.p), 6], [W]: [side(W, pw.p), 6] }, h, i === 4 && note, t);
      b.hipsAt(h);
      ls = put(b, S, ps, os); lw = put(b, W, pw, ow); if (i === 4 || !hands.late) hands.set();
      if (i < 4) { const m = mass(); h.x += cx(t) - m.x; h.z += cz(t) - m.z; }
    }
    miss = Math.max(miss, ls.miss, lw.miss);
    rows.push(S === 'r' ? [ls.knee, lw.knee] : [lw.knee, ls.knee]);
    return {};
  };
  const res = cycle(b, log, { rhythm, grips: hands.grips ?? '', pose: (_, t) => body(t), levels: legLevels(levels), gear: hands.gear ?? (() => []) });
  kneeRow(rows.slice(-res.frames.length), log);
  tellHeld(note, log);
  if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
  footing(b, res.frames, 0, log, { load: hands.load, floors: rise ? [0, rise] : [0] });
  floorOf(b, res.frames, log);
  if (check) legsApart(b, res.frames, log);
  return { ...res, long, low };
}
/** Насколько близко стопа проходит к краю платформы: box — { top, back } (задний край вдоль z); мм над верхом, пока стопа над платформой, и мм до края, пока она ниже верха. */
export function edgeRow(b, frames, log, { top, back }) {
  let above = Infinity, away = Infinity, at = [0, 0];
  for (const f of frames) for (const s of SIDES) {
    const P = b.surface(b.patch('foot_' + s, new RegExp(`^(foot|toes|shin)(_ease\\d)?_${s}`)), f.world);
    for (let i = 0; i < P.length; i += 3) {
      if (P[i + 2] > back) { if (P[i + 1] - top < above) { above = P[i + 1] - top; at[0] = f.t; } } else if (P[i + 1] < top && back - P[i + 2] < away) { away = back - P[i + 2]; at[1] = f.t; }
    }
  }
  log(`платформа: стопы над верхом не ниже ${(above * 1000).toFixed(1)} мм (в ${at[0].toFixed(2)} с), ниже верха до края не ближе ${(away * 1000).toFixed(0)} мм (в ${at[1].toFixed(2)} с)`);
}
