// Штанга на плечах, когда тело шагает: гриф едет вместе с грудью и вбок, и с наклоном; выпады вперёд и назад с такой штангой.
import * as THREE from 'three';
import { V, lerp, round } from './kit.mjs';
import { Body, SIDES, Y, cm, other, sign } from './body.mjs';
import { cycle } from './cycle.mjs';
import { barOnBack } from './squat-body.mjs';
import { along, flow, footAt, footing, halve, legLevels, put, stride, sway, turns } from './lunge-kit.mjs';

/** Вес штанги с грифом 20 кг; plates — блины с одной стороны, как у снаряда. */
export const weight = (plates) => 20 + 2 * plates.reduce((s, k) => s + k, 0);
/** Спина в поясе и груди: в нижних позвонках изгиба нет, чтобы она оставалась прямой. */
export const back = (v) => [0, 0, v, v, v];

/** Человек со штангой на верху спины. rod(world) — [точка, поворот] для снаряда bodybar, load(world) — груз для центра тяжести. */
export function yoke(fig, log, { plates = [10], half = 0.32 } = {}) {
  const b = new Body(fig, { slant: 18 });
  b.spine = { flexion: back(-1) }; b.hipsAt(V(0, 0.87, 0)); b.pitch = 6;
  const bar = barOnBack(b, { half }, log), i = b.id('spine_05'), turn = (w) => new THREE.Quaternion().setFromRotationMatrix(w[i]), own = turn(b.world()).invert(), share = weight(plates) / 72;
  const load = (w = b.world()) => [[share, bar(w)]];
  const rod = (w = b.world()) => [...bar(w).toArray().map((v) => round(v)), ...turn(w).multiply(own).normalize().toArray().map((v) => round(v, 1e5))];
  const at = () => Object.fromEntries(SIDES.map((s) => [s, V(sign(s) * half, 0, 0).applyQuaternion(turn(b.world()).multiply(own)).add(bar())]));
  return { b, bar, load, share, half, out: () => ({ at: at(), tracks: { rod: rod() } }), gear: { kind: 'bodybar', plates }, mass: () => b.com(load()) };
}
/** Участок вокруг колена: сколько осталось до пола. */
export const kneeGap = (b, s) => b.gap(b.patch('knee_' + s, new RegExp(`^(shin|thigh)(_ease\\d)?_${s}`)), Y, 0);

/**
 * Выпад с шагом и возвратом, ноги по очереди. dir: 1 — шаг вперёд, −1 — назад; long и глубина находятся сами: заднее колено у пола, передняя голень почти отвесная.
 * hip — таз впереди носка задней стопы, shin — насколько колено впереди голеностопа, heel — подъём задней пятки. go: { air, tilt, y, heel, push(c0, c1) } — путь шагающей ноги; knee — нога качается от бедра через эти углы колена, без него стопа летит по дуге высотой lift.
 */
export function steps(fig, log, { dir, plates, rhythm: list, T, go: G, levels }) {
  const { b, load, mass, out, gear } = yoke(fig, log, { plates }), foot = { x: 0.1, z: 0, yaw: 6 }, rhythm = turns(list);
  const pose = (k) => { b.pitch = lerp(...T.lean, k); b.spine = { ...b.spine, flexion: back(lerp(-1, 0, k)) }; b.neck = { flexion: lerp(-2, -3.5, k) }; };
  // стоя
  const first = footAt(fig, foot);
  let z0 = 0;
  pose(0);
  for (let i = 0; i < 6; i++) { b.hipsAt(V(0, 0.872, z0)); for (const s of SIDES) put(b, s, first); z0 += b.arch(foot) - mass().z; }
  const c0 = mass();
  // внизу: считается для правой ноги сзади, левой впереди
  pose(1);
  const low = halve((y) => { b.hipsAt(V(0, y, T.hip)); put(b, 'r', footAt(fig, foot, T.heel)); return kneeGap(b, 'r') - 0.03; }, 0.44, 0.62);
  const long = halve((z) => { put(b, 'l', footAt(fig, { ...foot, z })); return T.shin - (b.joint('shin_l').z - z); }, 0.7, 1.05);
  const c1 = mass(), shift = dir > 0 ? 0 : -long, z1 = T.hip + shift, arch = b.arch(foot), ball = 0.1;
  log(`внизу: таз ${cm(low)} см, шаг ${cm(long)} см, колени ${b.leg.r.shin.flexion.toFixed(0)}° сзади и ${b.leg.l.shin.flexion.toFixed(0)}° впереди, на передней ноге ${((c1.z - ball) / (long + arch - ball) * 100).toFixed(0)}% веса`);
  c1.z += shift;

  const { air } = G, tilt = flow(G.tilt), y = flow(G.y(low)), push = G.push(c0.z, c1.z), heel = dir > 0 ? flow(G.heel) : () => 0, turn = flow([[0, 0], [0.6, 3], [1, 3]]);
  const cx = sway(along(rhythm, push.x, (W) => sign(other(W))), rhythm.total, 2.5), cz = sway(along(rhythm, push.z), rhythm.total, 2.5);
  // где таз относительно центра тяжести: зависит от того, где ноги, поэтому таблица уточняется по готовым кадрам
  const marks = [0, 0.15, 0.3, 0.42, 0.55, 0.7, 0.85, 1], ox = marks.map(() => 0), oz = marks.map((k) => lerp(c0.z - z0, c1.z - z1, k));
  let offX, offZ, swing;
  const now = (t) => { const { id, side: W } = rhythm.find(t); return { id, W, S: other(W), k: rhythm.down(t) }; };
  const trunk = (t, { S, k } = now(t)) => {
    const c = sign(S);
    pose(k);
    b.spine.rotation = -c * dir * turn(k) / 5; b.pelvis = { rotation: c * dir * turn(k) };
    b.hipsAt(V(cx(t) - c * offX(k), y(k), cz(t) - offZ(k)));
  };
  const build = () => {
    offX = flow(marks.map((k, i) => [k, ox[i]])); offZ = flow(marks.map((k, i) => [k, oz[i]]));
    swing = Object.fromEntries(rhythm.phases.filter((p) => p.id === 'up' || p.id === 'down').map(({ id, side, from, to }) => {
      const hip = (k) => { trunk(id === 'down' ? from + k * (to - from) : to - k * (to - from), { S: other(side), k }); const h = b.joint('thigh_' + side); return side === 'r' ? h : h.setX(-h.x); };
      return [id + side, stride(fig, { from: foot, to: { ...foot, z: dir * long }, tilt, air, ...(G.knee ? { hip, knee: G.knee } : { lift: G.lift }) })];
    }));
  };
  // когда пятка поднята, кожа под подушечкой уходит в пол до 8 мм: стопа приподнимается ровно на лишнее
  const tread = (s, step) => {
    const l = put(b, s, step), deep = -0.002 - b.gap(b.patch('tread_' + s, new RegExp(`^(foot|toes)_${s}`)), Y, 0);
    return deep > 0 ? put(b, s, { ...step, p: step.p.clone().add(V(0, deep, 0)) }) : l;
  };
  const body = (t) => {
    const { id, W, S, k } = now(t), step = (swing[id + W] ?? ((q) => footAt(fig, { ...foot, z: q ? dir * long : 0 }, q ? tilt(1) : 0)))(k);
    trunk(t);
    return [tread(S, footAt(fig, foot, heel(k))), tread(W, step)];
  };
  const down = rhythm.phases.find((p) => p.id === 'down');
  for (let lap = 0; lap < 4; lap++) {
    build();
    let far = 0;
    marks.forEach((k, i) => { const t = Math.min(down.to - 1e-6, down.from + k * (down.to - down.from)); body(t); const m = mass(), c = sign(other(down.side)), ex = c * (m.x - cx(t)), ez = m.z - cz(t); ox[i] += ex; oz[i] += ez; far = Math.max(far, Math.abs(ex), Math.abs(ez)); });
    if (lap === 3) log(`центр тяжести не там, где задумано, до ${(far * 1000).toFixed(1)} мм`);
  }
  build();
  let miss = 0;
  const res = cycle(b, log, { rhythm, pose: (_, t) => { for (const l of body(t)) miss = Math.max(miss, l.miss); return out(); }, levels: legLevels(levels), gear: () => [gear] });
  if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
  footing(b, res.frames, 0, log, { load });
  return res;
}
