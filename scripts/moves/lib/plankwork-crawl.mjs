// Ползание низко над полом: правая нога и левая рука переставляются вместе, потом наоборот. Человек остаётся в кадре, вместо него назад едет пол (walkway),
// опорные ладони и подушечки стоп стоят на нём и едут вместе с ним.
import { V, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, Y, cm, flip, spin, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { tiptoe } from './prone.mjs';
import { minimize } from './solve.mjs';
import { wayTrack } from './traps-walk.mjs';
import { F, palmDown } from './yoga-floor.mjs';
import { side, sideQ, twoHands } from './deadbug-prone.mjs';

const mod1 = (x) => x - Math.floor(x);
/** Гладкая кривая по кругу (0…1) через точки [доля цикла, значение]. */
export function ring(list) {
  const n = list.length, at = (i) => [list[((i % n) + n) % n][0] + Math.floor(i / n), list[((i % n) + n) % n][1]], slope = (i) => { const [a, p] = at(i - 1), [b, q] = at(i), [c, r] = at(i + 1), h = b - a, k = c - b; return (((q - p) / h) * k + ((r - q) / k) * h) / (h + k); };
  return (f) => {
    let x = mod1(f), i = list.findLastIndex((p) => p[0] <= x);
    if (i < 0) { i = n - 1; x += 1; }
    const [a, p] = at(i), [b, q] = at(i + 1), h = b - a, u = (x - a) / h, u2 = u * u, u3 = u2 * u;
    return p * (2 * u3 - 3 * u2 + 1) + slope(i) * h * (u3 - 2 * u2 + u) + q * (3 * u2 - 2 * u3) + slope(i + 1) * h * (u3 - u2);
  };
}

/**
 * way — на сколько тело уходит вперёд за цикл (два шага), м; period — цикл, с; duty — какую долю цикла рука или нога стоит на полу;
 * chest и hips — высота плеч и таза; hand — { x, land — где ладонь ложится впереди плеч, yaw, lift }; foot — { x, land — где подушечка стопы встаёт позади плеч, yaw, lift };
 * elbow — куда смотрит локоть: [когда рука впереди, когда позади]; knee — [место колена, когда нога впереди, куда оно смотрит, когда нога позади]; sole — наклон подошвы по доле цикла (ring);
 * bend — на сколько корпус гнётся вбок к шагающей ноге, °, turn — сколько из этого приходится на плечи, sway — на сколько корпус уходит к опорной руке, м; mark — расстояние между метками пола.
 */
export function spiderCrawl(fig, log, { way = 1, period = 4, duty = 0.62, chest = 0.33, hips = 0.3, hand, foot, bend = 20, turn = 8, sway = 0.03, spine = [1, 1, 1, 1, 1], neck = -10, knee, elbow, sole, mark = 0.25, first = 0, levels }) {
  const b = new Body(fig), hands = twoHands(fig, log), palm = palmDown(hands.H, { x: hand.x, z: 0, yaw: hand.yaw }), toe = tiptoe(fig, { x: foot.x, z: 0, yaw: foot.yaw, floor: F }), L = 1 - duty, wave = (f) => Math.cos(2 * Math.PI * f);
  /** Место вдоль пола: f — доля цикла от касания, land — где касается. На полу едет вместе с ним, в воздухе догоняет без рывка. */
  const along = (f, land) => {
    if (f <= duty) return land - way * f;
    const x = (f - duty) / L, x3 = x ** 3, x4 = x3 * x, x5 = x4 * x, v = -way * L, p0 = land - way * duty;
    return p0 * (1 - 10 * x3 + 15 * x4 - 6 * x5) + v * (x - 6 * x3 + 8 * x4 - 3 * x5) + land * (10 * x3 - 15 * x4 + 6 * x5) + v * (-4 * x3 + 7 * x4 - 3 * x5);
  };
  const air = (f) => (f <= duty ? 0 : Math.sin((Math.PI * (f - duty)) / L) ** 2);
  const seen = {};
  const trunk = (f) => {
    const c = wave(f), S = V(-sway * wave(f - 0.81), chest, 0);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: -2 });
    b.spine = { flexion: spine, side_bend: (-bend * c) / 5 }; b.neck = { flexion: neck, side_bend: (turn * c) / 3 };
    const put = ([p, yaw, x, y, z]) => { b.pitch = p; b.yaw = yaw; b.shift.set(x / 100, y / 100, z / 100); };
    const m = minimize([b.pitch, b.yaw, b.shift.x * 100, b.shift.y * 100, b.shift.z * 100], (v) => {
      put(v);
      const W = b.world(), R = b.joint('upper_arm_r', W), K = b.joint('upper_arm_l', W), h = b.hips(W), y = Math.asin((R.z - K.z) / R.distanceTo(K));
      return [((R.x + K.x) / 2 - S.x) * 1000, ((R.y + K.y) / 2 - S.y) * 1000, ((R.z + K.z) / 2 - S.z) * 1000, (h.y - hips) * 1000, (y - rad(-turn * c)) * 300];
    }, [], { iters: 20, h: 1e-3 });
    put(m.x); seen.error = Math.sqrt(m.cost);
  };
  /** На сколько поднять ладонь или стопу в воздухе, чтобы её самая низкая точка прошла над полом ровно на lift. */
  const off = (s, what, k, lift) => { const part = b.patch(`${what} ${s}`, new RegExp(what === 'стопа' ? `^(foot|toes)_${s}` : `^(hand|index|middle|ring|little|thumb).*_${s}$`)); return lerp(-0.002, lift, k) - b.gap(part, Y, F); };
  const arm = (s, f) => {
    const k = air(f), z = along(f, hand.land), reach = (z - (hand.land - way * duty)) / (way * duty);
    Object.assign(b.arm[s], { protraction: lerp(5, 10, reach), elevation: lerp(-5, 8, reach) });
    b.fingers[s] = hands.between(0.6 * k);
    const p = palm.p.clone().add(V(0, 0, z)), q = spin(X, (hand.droop ?? 14) * k).multiply(palm.q), pole = elbow[1].clone().lerp(elbow[0], reach), put = () => armTo(b, s, { p: side(s, p), q: sideQ(s, q), pole: side(s, pole) }, { straight: 2 });
    seen['рука ' + s] = put();
    if (k > 0) { p.y += off(s, 'ладонь', k, hand.lift); seen['рука ' + s] = put(); }
  };
  const leg = (s, f) => {
    const k = air(f), z = along(f, foot.land), w = (z - (foot.land - way * duty)) / (way * duty), a = sole(f), o = toe.on(a), p = o.p.clone().add(V(-(foot.out ?? 0) * k, 0, z));
    const curl = o.q.clone().multiply(spin(X, 10)), pole = knee[1].clone().lerp(knee[0].clone().sub(side(s, b.joint('thigh_' + s))).normalize(), w), put = () => b.legTo(s, { p: side(s, p), q: sideQ(s, o.q), toes: sideQ(s, o.toes.clone().slerp(curl, Math.min(1, 1.5 * k))), pole: side(s, pole) });
    seen['нога ' + s] = put();
    if (k > 0) { p.y += off(s, 'стопа', k, foot.lift); seen['нога ' + s] = put(); }
  };
  const pose = (t) => {
    const f = first + t / period;
    for (let i = 0; i < 2; i++) { trunk(f); arm('r', mod1(f + 0.5)); arm('l', mod1(f)); }
    leg('r', mod1(f)); leg('l', mod1(f + 0.5));
    return { tracks: { way: wayTrack(way * (t / period), mark) } };
  };
  const gap = (s) => { const w = b.world(); return cm(b.joint('shin_' + s, w).distanceTo(b.joint('forearm_' + s, w))); };
  const text = () => `корпус ${b.pitch.toFixed(0)}/${b.yaw.toFixed(0)}, ошибка ${seen.error.toFixed(2)}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, таз ${xyz(b.joint('thigh_r'))} | ${xyz(b.joint('thigh_l'))}; ${SIDES.map((s) => { const a = seen['рука ' + s], l = seen['нога ' + s]; return `${s}: локоть ${a.bend.toFixed(0)}°${a.miss > 0.05 ? ` НЕ ДОСТАЁТ ${a.miss.toFixed(0)}` : ''} (${a.supination.toFixed(0)}; ${wristOf(b, s).map((v) => v.toFixed(0)).join('/')}) ${xyz(b.joint('forearm_' + s))}, колено ${l.knee.toFixed(0)}°${l.miss > 0.05 ? ` НЕ ДОСТАЁТ ${l.miss.toFixed(0)}` : ''} ${xyz(b.joint('shin_' + s))}, колено — локоть ${gap(s)} см`; }).join('; ')}, центр тяжести ${xyz(b.com())}`;
  b.pitch = 88; b.shift.set(0, 0.3, -0.5);
  pose(0);
  for (const f of [0, 0.12, 0.3, 0.5, 0.62, 0.75, 0.88]) { pose((f - first) * period); log(`${f}: ${text()}`); }
  // отрезки: пока одна нога и другая рука в воздухе — up, пока на полу все четыре — touch
  const edges = [[0, duty - 0.5, 'touch'], [duty - 0.5, 0.5, 'up'], [0.5, duty, 'touch'], [duty, 1, 'up']], phases = [], round = (v) => Math.round(v * period * 15) / 15;
  for (const turnTo of [0, 1]) for (const [a, c, id] of edges) { const from = Math.max(0, a - first + turnTo), to = Math.min(1, c - first + turnTo); if (to - from > 1e-6) phases.push({ id, from: round(from), to: round(to) }); }
  const rhythm = { total: period, phases, u: (t) => air(mod1(first + t / period)) + air(mod1(first + t / period + 0.5)) };
  return cycle(b, log, { rhythm, pose: (u, t) => pose(t), gear: () => [{ kind: 'walkway', length: 2.15, width: 0.94, step: mark, top: F, z: -0.4 }], levels });
}
