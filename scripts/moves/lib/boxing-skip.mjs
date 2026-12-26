// Скакалка «боксёрским шагом»: с ноги на ногу, как лёгкий бег на месте; шнур проходит под стопами в каждом коротком полёте.
import * as THREE from 'three';
import { V, elbowSide, rad, round, tempo } from './kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo } from './body.mjs';
import { gripFor } from './grip.mjs';
import { FPS, curve, leap, loop } from './jumps-air.mjs';
import { sole } from './boxing.mjs';
import { ropeEnds, ropeLine } from '../../../src/body/gear/jumps.ts';

/** steps — сколько шагов в цикле; levels — какие мышцы работают. */
export function boxerSkip(fig, log, { steps = 4, levels }) {
  const N = 15, D = N / FPS, T = 2 * D, AIR = 0.2, half = AIR / 2, over = 0.085, START = D / 2; // цикл начинается в середине опоры: шнур над головой
  const G = { kind: 'skiprope', length: 0, r: 0.0062, grip: 0.0135, tip: 0.1, lag: rad(12) }, turnAt = (t) => Math.PI + G.lag + (2 * Math.PI * t) / D; // t = 0 — середина полёта на правую ногу
  const b = new Body(fig, { ...gripFor(fig, G.grip, 4, log), slant: 4 });
  b.spine = { flexion: [1, 1, 1, 0, 0] }; b.neck = { flexion: -1 }; b.pitch = 3;
  b.setArm('r', { flexion: -20, abduction: 8, rotation: 14, elbow: 56, supination: -4 }); b.mirror('r', ['arm']);
  const rest = b.hand('r'), pole = elbowSide(rest).normalize(), from = rest.hold.clone().sub(rest.shoulder);
  const arms = (turn) => {
    const out = V(0, Math.cos(turn + 0.4), Math.sin(turn + 0.4)), goal = {};
    for (const s of SIDES) {
      const k = s === 'r' ? 1 : -1, side = (v) => V(v.x * k, v.y, v.z), p = b.joint('upper_arm_' + s).add(side(from)).addScaledVector(out, 0.02), dir = side(rest.dir).addScaledVector(out, -0.14).normalize(), to = side(pole);
      b.reach(s, (h) => [at(h.hold, p), along(h.dir, dir), elbowTo(h, to, 160)], { lim: { hand: [-40, 40] } });
      goal[s] = b.hand(s).hold;
    }
    return goal;
  };
  // одна нога за два шага: касание, опора, отрыв, перенос; вторая — на шаг позже
  const land = half, off = D - half;
  const up = curve([[land, 0, 0], [off, 0, 0.35], [off + 0.2, 0.1, 0], [T - 0.06, 0.066], [T + land - 0.0005, 0.0, -0.62]], T);
  const heel = curve([[land, 24, -160], [land + 0.12, 7, 0], [off, 30, 220], [off + 0.17, 40, 0], [T - 0.02, 26]], T);
  const fwd = curve([[land, 0, 0], [off, 0, 0], [off + 0.22, 0.05, 0], [T - 0.04, 0.012]], T);
  const legs = (t) => SIDES.map((s) => { const x = t + (s === 'r' ? 0 : D), p = ((x % T) + T) % T, on = p >= land && p <= off; return sole(b, s, { x: 0.066, z: on ? 0 : fwd(x), yaw: 7, heel: heel(x), up: on ? 0 : Math.max(0, up(x)) }); });
  let y0 = 1;
  const y = (t) => height(t), sway = (t) => -0.022 * Math.sin((Math.PI * t) / D);
  let height;
  const body = (t) => {
    b.pitch = 4; b.roll = -1.2 * Math.sin((Math.PI * t) / D); b.pelvis = {};
    let l;
    for (let i = 0; i < 9; i++) { l = legs(t); const c = b.com(); b.shift.add(V(sway(t), y(t), over).sub(c)); }
    return legs(t);
  };
  b.hipsAt(V(0, 0.9, over - 0.05));
  height = () => y0;
  let lo = 0.95, hi = 1.1;
  for (let i = 0; i < 20; i++) { y0 = (lo + hi) / 2; if (body(land)[0].knee > 24) lo = y0; else hi = y0; }
  height = curve([...leap(-half, AIR, y0 + 0.004, y0), [D / 2, y0 - 0.048, 0, 5]], D);
  const rows = [], res = loop(b, log, {
    rhythm: tempo([{ id: 'hold', dur: steps * D }]), levels, gear: () => [G], grips: 'rl',
    pose: (time) => {
      const t = time + START, l = body(t), turn = turnAt(t), p = arms(turn);
      rows.push(`${time.toFixed(2)} колени ${l.map((k) => k.knee.toFixed(0)).join(' ')}${l.some((k) => k.miss > 0.5) ? ` НОГА НЕ ДОСТАЁТ ${l.map((k) => k.miss.toFixed(0)).join(' ')}` : ''}, низ стоп ${SIDES.map((s) => cm(b.gap(b.patch('sole' + s, new RegExp(`^(foot|toes)_${s}`)), V(0, 1, 0), 0))).join(' ')}, кисти ${b.arm.r.hand.toFixed(0)} ${b.arm.l.hand.toFixed(0)}`);
      return { at: p, tracks: { rope: [round(Math.cos(turn), 1e5), round(Math.sin(turn), 1e5)] } };
    },
  });
  rows.slice(-2 * N).forEach((r) => log(r));
  const held = (g) => ({ p: V(...g), q: new THREE.Quaternion(...g.slice(3)) }), ends = () => ropeEnds({ grip: held(b.grip('r', b.world())), gripL: held(b.grip('l', b.world())) }, G.tip);
  body(0); arms(turnAt(0));
  const [e0, e1] = ends();
  lo = 1.5; hi = 4;
  for (let i = 0; i < 30; i++) { G.length = (lo + hi) / 2; if (Math.min(...ropeLine(e0, e1, G.length, turnAt(0), { lag: G.lag }).map((p) => p.y)) > -0.03) lo = G.length; else hi = G.length; }
  G.length = round(G.length);
  const skin = b.patch('body', /^(?!hand|index|middle|ring|little|thumb)/), near = [];
  for (let i = 0; i < N * 4; i++) {
    const t = i / 4 / FPS; body(t); arms(turnAt(t));
    const P = b.surface(skin), [c, d] = ends(), line = ropeLine(c, d, G.length, turnAt(t), { lag: G.lag, floor: G.r });
    let m = Infinity, q = null;
    for (let v = 0; v < P.length; v += 9) for (const l of line) { const k = Math.hypot(P[v] - l.x, P[v + 1] - l.y, P[v + 2] - l.z); if (k < m) { m = k; q = [P[v], P[v + 1], P[v + 2]]; } }
    near.push([m - G.r, `${t.toFixed(3)}: ${cm(m - G.r)} см у ${q.map(cm).join(' ')}`]);
  }
  near.sort((p, q) => p[0] - q[0]);
  log(`шнур ${G.length} м; ближе всего к телу:\n  ${near.slice(0, 5).map((x) => x[1]).join('\n  ')}`);
  return res;
}
