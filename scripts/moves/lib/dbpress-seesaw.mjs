// Жим «качели»: одна рука выжимает вверх, другая в это же время опускается, корпус наклоняется в сторону от поднятой руки.
import * as THREE from 'three';
import { V, lerp, round, s5 } from './kit.mjs';
import { Body, SIDES, cm, flip } from './body.mjs';
import { stand } from './base.mjs';
import { cycle } from './cycle.mjs';
import { step } from './delts-press.mjs';
import { KNURL, dumbbells } from './elbow.mjs';
import { gripFor } from './grip.mjs';
import { arm, bezier, palm, take } from './dbpress.mjs';

/**
 * lean — наклон корпуса, ° (плавно распределён по пояснице и груди), sway — на сколько таз уходит под поднятую руку, м; go и stay — сколько длится смена рук и пауза, с.
 * low — где рукоять внизу от плечевого сустава (в осях груди, правая рука), over — на сколько рука наверху уходит к середине, м;
 * turn(v) → условия разворота кисти, если он другой. gear(b, frames) — снаряды (по умолчанию гантели kg). Цикл начинается с поднятой левой руки.
 */
export function seesaw(fig, log, { kg = 8, levels, feet = { x: 0.17, z: 0, yaw: 12 }, lean = 15, sway = 0.035, go = 1.75, stay = 0.35, low = V(0.015, 0.075, 0.185), over = 0.05, hold, turn, wrist = [-2, -10], gear }) {
  const b = new Body(fig, hold ?? { ...gripFor(fig, KNURL, 10, log), slant: 10 }), T = 2 * (go + stay), chest = b.id('spine_05');
  /** 1 — левая рука наверху и корпус наклонён вправо, −1 — наоборот. */
  const swing = (t) => { const x = ((t % T) + T) % T, half = go + stay, k = x % half, w = k < stay ? 1 : 1 - 2 * s5((k - stay) / go); return x < half ? w : -w; };
  const body = (w) => {
    b.pelvis = { side_bend: -0.18 * lean * w }; b.spine = { side_bend: [0.2, 0.2, 0.17, 0.14, 0.11].map((k) => -k * lean * w) }; b.neck = { side_bend: 0.13 * lean * w };
    for (const s of SIDES) { const v = up(s, w); Object.assign(b.arm[s], { protraction: lerp(6, 10, v), elevation: lerp(-2, 4, v) }); }
    stand(b, { feet, hip: 0.866, lean: 0, spine: 0, neck: 0, load: [[0.2, V(0, 1.6, b.arch(feet) + 0.1)]] });
    b.shift.x += sway * w;
    return b.steps(feet);
  };
  const up = (s, w) => (1 + (s === 'r' ? -w : w)) / 2, own = (s, v) => (s === 'r' ? v.clone() : flip(v));
  // плечевой сустав, пока рука внизу, — в осях грудной клетки: от него считаются оба конца пути
  body(0);
  const base = Object.fromEntries(SIDES.map((s) => [s, b.joint('upper_arm_' + s).applyMatrix4(b.world()[chest].clone().invert())]));
  const at = (s) => { const m = b.world()[chest]; return { C: own(s, base[s].clone().applyMatrix4(m)), B: own(s, own(s, low).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(m)).add(base[s].clone().applyMatrix4(m))) }; };
  body(1);
  const { C } = at('l'), P = take(b, 'l', { p: C.clone().add(V(over, 0.58, 0.02)), axis: palm(10), pole: V(-1, 0, 0.15), wrist: wrist[1], bend: 8, pull: V(0, 1, 0) }, log), top = own('l', P).sub(C);
  const goal = (s, v) => {
    const { C, B } = at(s), Z = C.clone().add(top);
    return {
      p: bezier(B, B.clone().add(V(-0.17, 0.04, 0)), Z.clone().add(V(-0.26, -0.2, 0.03)), Z, v), pole: V(-0.1, -1, 0.1).lerp(V(-0.5, -0.8, 0.1), step(0, 0.4, v)).lerp(V(-1, 0, 0.15), step(0.3, 1, v)), wrist: lerp(wrist[0], wrist[1], v),
      turn: turn?.(v) ?? ((h) => [(h.a.supination - lerp(-16, -101, step(0, 0.9, v))) * 0.6, (h.dir.y - lerp(-0.17, 0, step(0, 0.5, v))) * 57]),
    };
  };
  // обе руки начинают снизу
  body(0);
  for (const s of SIDES) { const g = goal(s, 0); b.aimAt(s, own(s, g.p.clone().add(V(0, -0.07, 0))), own(s, g.pole), 60); for (let i = 0; i < 4; i++) arm(b, s, g, { iters: 150 }); }
  let worst = 0;
  const place = (w, iters) => { const legs = body(w), g = Object.fromEntries(SIDES.map((s) => [s, goal(s, up(s, w))])); for (const s of SIDES) worst = Math.max(worst, arm(b, s, g[s], { iters }).error); return { legs, at: Object.fromEntries(SIDES.map((s) => [s, own(s, g[s].p)])) }; };
  for (const s of SIDES) for (let i = 0; i <= 8; i++) { body(0); arm(b, s, goal(s, i / 16), { iters: 80 }); }
  for (let i = 0; i <= 12; i++) place(i / 12, 80);
  worst = 0;
  const phases = [['l', 'r', 0], ['r', 'l', go + stay]].flatMap(([a, z, t]) => [{ id: 'top', side: a, from: t, to: t + stay }, { id: 'touch', side: z, from: t, to: t + stay }, { id: 'down', side: a, from: t + stay, to: t + stay + go }, { id: 'up', side: z, from: t + stay, to: t + stay + go }]).map((p) => ({ ...p, from: round(p.from), to: round(p.to) }));
  const res = cycle(b, log, { rhythm: { total: round(T), phases, u: () => 0 }, levels, grips: 'rl', gear: (frames) => (gear ?? dumbbells(kg, { spinL: b.upright('l', frames[0].world) }))(b, frames), pose: (_, t) => ({ at: place(swing(t), 40).at }) });
  const h = b.hand('l', res.frames[0].world), g = b.hand('r', res.frames[0].world), c = b.com([[0.11, h.hold], [0.11, g.hold]], res.frames[0].world);
  log(`качели: ошибка до ${worst.toFixed(1)}; левая наверху: рукоять ${h.hold.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}; правая внизу: рукоять ${g.hold.toArray().map(cm).join(' ')}, плечо ${g.shoulder.toArray().map(cm).join(' ')}; центр тяжести x ${cm(c.x)}, стопы ±${cm(feet.x)}`);
  return res;
}
