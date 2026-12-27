// Мельница: гиря стоит над правым плечом на прямой руке, стопы развёрнуты от неё, таз уходит вбок и назад под гирю, корпус наклоняется к левой стопе и раскрывается грудью к гире.
// Левая рука тянется к полу, берёт вторую гирю или держится за спиной. Стопы стоят, центр тяжести вместе с гирями — над опорой, взгляд — на гире.
import * as THREE from 'three';
import { cycle } from './cycle.mjs';
import { openHand } from './hands.mjs';
import { legLength } from './jumps-air.mjs';
import { behindBack } from './neck3.mjs';
import { palm } from './still-press.mjs';
import { shifted, toBall } from './swings.mjs';
import { KETTLE } from './kbcleans.mjs';
import { armTo } from './flow-limbs.mjs';
import { Doll, V, Y, along, at, bellGrip, cm, deg, elbowTo, fitTrunk, flip, flipQ, lerp, look, mix, posed, rad, restSpin, ride, rideQ, rideV, round, s5 } from './dbpress-rig.mjs';

const p3 = (v) => v.toArray().map(cm).join(' '), whole = (l) => l.map((v) => v.toFixed(0)).join('/'), turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);

/** Стопы развёрнуты от поднятой руки на 45°, левая — впереди. */
export const FEET = { r: { x: 0.155, z: -0.06, yaw: -42, pole: V(0.64, 0, 0.77) }, l: { x: 0.15, z: 0.055, yaw: 44, pole: V(0.66, 0, 0.75) } };

/**
 * left — что делает левая рука: 'floor' — пальцы касаются пола у левой стопы, 'bell' — берёт с пола вторую гирю (second — её вес), 'back' — лежит на пояснице.
 * low — где внизу левое плечо, м от пола. knees — сгиб правого и левого колена внизу (левый — как получится). lean — на сколько ° поясница внизу ниже горизонта не уходит.
 * plan — [[что, сколько секунд], …]: 'top' — стоя, 'down', 'hold' — внизу, 'up'; у 'bell' ещё 'take' и 'put' — внизу, когда гирю берут и ставят. first — с какого момента цикл начинается.
 */
export function windmill(fig, log, { kg = 16, second = 0, left = 'floor', low, plan, first = 0, levels, twist = -42, turn = [28, -15], shift = [-0.01, 0.03], knee = [4, 13], fit = null }) {
  const b = new Doll(fig, bellGrip(fig, log, 27)), J = (n, w) => b.joint(n, w), L = () => J('upper_arm_l'), R = () => J('upper_arm_r'), bell = () => b.hand('r').hold, K = KETTLE[kg], K2 = KETTLE[second];
  const H = openHand(fig, { spread: 2, curl: [10, 12, 8] }), mid = (b.arch(FEET.r) + b.arch(FEET.l)) / 2, grip = b.fingers.l;
  let legs = null, carried = 0;
  const girdle = ([rp, re, lp, le]) => { Object.assign(b.arm.r, { protraction: rp, elevation: re }); Object.assign(b.arm.l, { protraction: lp, elevation: le }); };
  b.hipsAt(V(0, 0.8, 0)); b.steps(FEET);
  const heel = J('foot_r'); // правый голеностоп: стопа стоит на месте
  /** Стопы на полу, правая нога согнута на kr °, центр тяжести с гирями — на dx в сторону от середины опоры. */
  const settle = (kr, dx, dz = 0) => {
    const d = legLength(b, kr);
    for (let i = 0; i < 4; i++) {
      const c = b.com([[kg / 72, bell()], ...(carried ? [[(carried * second) / 72, b.hand('l').hold]] : [])]);
      b.shift.x += dx - c.x; b.shift.z += mid + dz - c.z;
      const h = J('thigh_r');
      b.shift.y += heel.y + Math.sqrt(Math.max(1e-6, d * d - (h.x - heel.x) ** 2 - (h.z - heel.z) ** 2)) - h.y;
    }
    legs = b.steps(FEET);
  };
  /** Правая рука отвесно под гирей: a — куда смотрит ладонь (palm). Разворот делят плечо и предплечье всегда одинаково, иначе рука за повтор прокручивается. */
  const up = (a, bend = 5) => {
    const errors = (h) => { const d = h.hold.clone().sub(h.shoulder); return [d.x * 1000, d.z * 1000, Math.min(0, d.y) * 1000, (h.a.elbow - bend) * 4, along(h.dir, palm(a)), (h.a.supination + 85) * 0.4]; }, opts = { wrist: -3, iters: b.ready ? 60 : 200, lim: { hand: [-45, 40] } };
    if (b.ready) return b.reach('r', errors, opts);
    let best = null;
    for (const twist of [-90, -40, 10, 60]) {
      b.aimAt('r', J('upper_arm_r').add(V(0, 0.49, 0)), palm(a), twist);
      const r = b.reach('r', errors, opts);
      if (!best || r.error < best.e) best = { e: r.error, arm: { ...b.arm.r, quat: b.arm.r.quat.clone() } };
    }
    b.arm.r = best.arm; b.ready = true;
    return best;
  };

  // ---------- три позы: стоя, на полпути, внизу ----------
  const keys = [], key = (name, r, blades) => {
    const k = { name, q: b.turn(), spine: b.bends, neck: b.nod, L: L(), R: R(), blades };
    log(`${name}: таз ${p3(b.hips())}, спина ${whole(k.spine)}, шея ${whole(k.neck)}, плечи л ${p3(k.L)} п ${p3(k.R)}, гиря ${p3(bell())}, колени ${legs.map((l) => l.knee.toFixed(0)).join('/')}${legs.some((l) => l.miss > 0.5) ? ' НОГА НЕ ДОСТАЁТ' : ''}, грудь ${b.facing('spine_05').toArray().map((v) => v.toFixed(2)).join(' ')}, верх ${b.facing('spine_05', Y).toArray().map((v) => v.toFixed(2)).join(' ')}${r ? `, невязка ${r.cost.toFixed(1)}` : ''}`);
    keys.push(k); return k;
  };
  const GAZE = { lim: [[-62, 48], [-34, 34], [-78, 78]] }, TOP = [2, 9, 0, 0], HALF = [-2, 6, 4, -2], LOW = [-6, 4, 7, -4];
  girdle(TOP); b.hipsAt(V(0, 0.86, 0));
  b.trunk({ q: posed(V(0.02, 1, 0.0), V(0.42, 0, 0.9)), spine: [-2, 0, -12], neck: [0, 0, 0] });
  b.aim('l', { u: V(0.24, -1, 0.04), m: V(-0.25, 0, 1), bend: 16, twist: 4 }); b.arm.l.fixed = undefined;
  for (let i = 0; i < 4; i++) { up(turn[0]); settle(knee[0], shift[0]); }
  look(b, bell(), GAZE); key('стоя', null, TOP);
  const solve = (spec, blades, kr, dx, a) => {
    let r = spec;
    girdle(blades);
    for (let i = 0; i < 5; i++) { r = { ...spec, ...fitTrunk(b, { ...spec, q: r.q, spine: r.spine, between: () => settle(kr, dx) }) }; up(a); settle(kr, dx); }
    look(b, bell(), GAZE);
    return r;
  };
  const LIMITS = [[-6, 24], [-6, 14], [-48, 48]], stacked = (k) => [(R().x - L().x) * 200 * k, (R().z - L().z) * 200 * k];
  let r = solve({ q: posed(V(0.45, 0.72, 0.42), V(0.12, -0.5, 0.86)), spine: [4, 3, twist * 0.55], keep: [0.25, 0.6], limits: LIMITS, goals: () => [(L().y - lerp(1.42, low, 0.55)) * 300, (b.facing('spine_05', Y).x - b.facing('spine_05', Y).z) * 60, stacked(0.15)] }, HALF, lerp(...knee, 0.5), lerp(...shift, 0.6), lerp(...turn, 0.5));
  key('на полпути', r, HALF);
  r = solve({ q: posed(V(0.62, 0.36, 0.62), V(0.1, -0.86, 0.5)), spine: [6, 5, twist], keep: [0.25, 0.6], limits: LIMITS, goals: () => [(L().y - low) * 1000, (b.facing('spine_05', Y).x - b.facing('spine_05', Y).z) * 80, stacked(1)] }, LOW, knee[1], shift[1], turn[1]);
  key('внизу', r, LOW);

  // ---------- путь корпуса: v — от стойки (0) до низа (1) ----------
  const chan = (get) => ride(keys.map((k, i) => { const v = i / 2, c = get(k), n = get(keys[1]), z = i === 0 ? n.map((x, j) => (x - c[j]) * 2) : i === 2 ? c.map((x, j) => (x - n[j]) * 2) : undefined; return z ? [v, c, z] : [v, c]; }));
  const unit = (q, was) => { const l = q.toArray(); return was && l.reduce((t, x, i) => t + x * was[i], 0) < 0 ? l.map((x) => -x) : l; }, quats = keys.reduce((l, k) => [...l, unit(k.q, l.at(-1))], []);
  const Q = chan((k) => quats[keys.indexOf(k)]), bends = chan((k) => k.spine), nod = chan((k) => k.neck), blades = chan((k) => k.blades);
  const trunk = (v) => { b.trunk({ q: new THREE.Quaternion(...Q(v)).normalize(), spine: bends(v), neck: nod(v) }); girdle(blades(v)); };

  // ---------- левая рука ----------
  const own = (v) => flip(v), down = flipQ(H.turn(own(V(0.6, 0.12, 0.8)), own(V(0.06, -1, 0.1)))); // внизу пальцы смотрят в пол, ладонь — назад, к ногам
  trunk(0); b.aim('l', { u: V(0.24, -1, 0.04), m: V(-0.25, 0, 1), bend: 16, twist: 4 }); b.arm.l.fixed = undefined;
  const w0 = b.world(), hang = { p: J('hand_l', w0).sub(J('upper_arm_l', w0)), q: turnOf(w0[b.id('hand_l')]) };
  let arm = null, stand2 = null;
  if (left === 'floor') {
    b.fingers.l = H.fingers;
    const tips = b.patch('кисть л', /^(hand|index|middle|ring|little|thumb)\w*_l/), to = V(0.03, -0.49, 0.03), PL = V(0.35, 0.2, -1);
    trunk(1); settle(knee[1], shift[1]);
    for (let i = 0; i < 6; i++) { armTo(b, 'l', { p: L().add(to), q: down, pole: PL }); to.y -= b.gap(tips, Y, 0) + 0.002; }
    log(`пальцы на полу: сустав кисти от плеча ${p3(to)}, до пола ${(b.gap(tips, Y, 0) * 1000).toFixed(1)} мм`);
    const P = rideV([[0, hang.p], [0.5, V(0.07, -0.485, 0.09)], [1, to]]), T = rideQ([[0, hang.q], [0.5, mix(hang.q, down, 0.6)], [1, down]]);
    arm = (v) => armTo(b, 'l', { p: L().add(P(v)), q: T(v), pole: PL });
  } else if (left === 'back') {
    const q0 = b.q.clone(), s0 = b.bends, shift0 = b.shift.clone();
    b.trunk({ q: new THREE.Quaternion(), spine: [0, 0, 0] }); b.hipsAt(V(0, 0.87, 0)); b.arm.l.protraction = -5;
    const B = behindBack(b, 'l', { to: V(-0.045, 1.09, -0.13), dir: V(1, 0.22, 0), pole: V(-1, -0.2, -0.75), girdle: { protraction: -5, elevation: -3 } }, log);
    B.start(0);
    const w = b.world(), bone = b.id('spine_02'), M = w[bone].clone().invert(), chest = b.id('spine_05'), h = w[b.id('hand_l')], p = V(0, 0, 0).applyMatrix4(h).applyMatrix4(M), q = turnOf(M).multiply(turnOf(h));
    const pole = J('forearm_l', w).sub(J('upper_arm_l', w).add(J('hand_l', w)).multiplyScalar(0.5)).normalize().transformDirection(w[chest].clone().invert()), fingers = b.fingers.l;
    b.trunk({ q: q0, spine: s0 }); b.shift.copy(shift0);
    arm = () => { b.fingers.l = fingers; const W = b.world(); return armTo(b, 'l', { p: p.clone().applyMatrix4(W[bone]), q: turnOf(W[bone]).multiply(q), pole: pole.clone().transformDirection(W[chest]) }); };
  }

  // ---------- вторая гиря ----------
  let bell2 = null;
  if (left === 'bell') {
    const loose = openHand(fig, { spread: 0, curl: [26, 30, 18] }).fingers, reach = (p, axis, iters = 40, pole = V(0.6, 0.1, -1)) => b.reach('l', (h) => [at(h.hold, p, 2500), along(h.dir, axis, 57), elbowTo(h, pole, 40)], { iters, wrist: 0, lim: { hand: [-40, 40] } });
    trunk(1); settle(knee[1], shift[1]);
    const S = L(), P = V(S.x - 0.045, K2.low, S.z + 0.055), axis = V(0.62, 0, -0.78); // где стоит гиря и куда смотрит её рукоять (от большого пальца к мизинцу)
    b.aimAt('l', P.clone().add(V(0, 0.075, 0)), V(0.6, 0.1, -1), 0); reach(P, axis, 250);
    stand2 = { P, axis };
    // от плеча: рука висит, а гиря обходит колено спереди
    trunk(0); const free = rideV([[0, V(0.12, -0.54, 0.06)], [0.5, V(0.06, -0.55, 0.12)], [1, P.clone().sub(S)]]), full = rideV([[0, V(0.15, -0.56, 0.05)], [0.35, V(0.09, -0.555, 0.17)], [0.7, V(0, -0.565, 0.15)], [1, P.clone().sub(S)]]);
    const lay = ride([[0, [0.3, 0, -0.95]], [0.5, [0.64, 0, -0.77]], [1, axis.toArray()]]);
    bell2 = (v, held, shut) => {
      const [x, y, z] = lay(v), a = V(x, y, z).normalize(), to = L().add(full(v).lerp(free(v), 1 - held));
      b.fingers.l = Object.fromEntries(Object.keys(grip).map((n) => [n, Object.fromEntries(Object.keys({ ...grip[n], ...loose[n] }).map((k) => [k, lerp(loose[n]?.[k] ?? 0, grip[n][k] ?? 0, shut)]))]));
      return { r: reach(to, a), to, a };
    };
  }

  // ---------- повтор ----------
  const spans = []; { let t = 0; for (const [id, d] of plan) { spans.push({ id, from: round(t), to: round(t + d), d }); t += d; } }
  const total = spans.at(-1).to, NAME = { take: 'hold', put: 'hold' }, phases = spans.map((p) => ({ id: NAME[p.id] ?? p.id, from: p.from, to: p.to })).reduce((l, p) => (l.at(-1)?.id === p.id ? [...l.slice(0, -1), { ...l.at(-1), to: p.to }] : [...l, p]), []);
  const rhythm = shifted({ total, phases, u: () => 0 }, first), rows = [], ball2 = [], seen = [];
  const lowPart = b.patch('ноги', /^(pelvis|thigh|shin|foot|toes)/), handL = b.patch('кисть и предплечье л', /^(hand|index|middle|ring|little|thumb|forearm|radius)\w*_l/), back = b.patch('спина', /^(pelvis|spine)/), headL = b.patch('голова', /^(head|neck)/);
  /** Где тело и держит ли левая рука гирю (held), сжаты ли пальцы (shut). */
  const state = (t) => {
    const i = Math.max(0, spans.findIndex((p) => t < p.to - 1e-9)), p = spans[i], k = s5(Math.min(1, Math.max(0, (t - p.from) / p.d)));
    const before = (n) => spans.slice(0, i).some((q) => q.id === n), has = before('take') && !before('put') ? 1 : 0, v = p.id === 'top' ? 0 : p.id === 'down' ? k : p.id === 'up' ? 1 - k : 1;
    return { v, held: p.id === 'take' ? 1 : has, shut: p.id === 'take' ? s5(Math.min(1, (t - p.from) / 0.3)) : p.id === 'put' ? 1 - s5(Math.min(1, Math.max(0, (t - p.to + 0.3) / 0.3))) : has, weight: p.id === 'take' ? s5(Math.min(1, Math.max(0, (t - p.to + 0.5) / 0.5))) : p.id === 'put' ? 1 - s5(Math.min(1, (t - p.from) / 0.4)) : has, on: p.id === 'take' || p.id === 'put' };
  };
  const turned = (axis) => { const x = axis.clone().setY(0).normalize(), z = x.clone().cross(Y); return turnOf(new THREE.Matrix4().makeBasis(x, Y, z)); };
  const pose = (t) => {
    const s = state(t);
    trunk(s.v);
    let l = null;
    for (let i = 0; i < 3; i++) {
      carried = s.weight;
      settle(lerp(...knee, s.v), lerp(...shift, s.v));
      up(lerp(...turn, s.v));
      l = arm ? arm(s.v) : bell2(s.v, s.held, s.shut);
    }
    const tracks = {};
    if (left === 'bell') { // гиря стоит на полу или висит под рукоятью
      const inHand = s.held && !s.on, h = b.hand('l'), P = inHand ? h.hold.clone() : stand2.P.clone(), a = inHand ? h.dir.clone() : stand2.axis.clone(), q = turned(a), was = ball2.at(-1), list = [...P.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
      if (was && list.slice(3).reduce((n, v, i) => n + v * was[3 + i], 0) < 0) for (let i = 3; i < 7; i++) list[i] = -list[i];
      ball2.push(tracks.bell2 = list);
      const c = P.clone().add(V(0, -K2.drop, 0));
      seen.push({ t, legs: toBall(b.surface(lowPart), c, K2.ball), floor: P.y - K2.low });
    }
    if (left === 'back') { // не ушла ли кисть от спины и не вошла ли в неё
      const P = b.surface(handL), S = b.surface(back); let m = Infinity;
      for (let i = 0; i < P.length; i += 9) for (let j = 0; j < S.length; j += 9) m = Math.min(m, (P[i] - S[j]) ** 2 + (P[i + 1] - S[j + 1]) ** 2 + (P[i + 2] - S[j + 2]) ** 2);
      seen.push({ t, legs: Math.sqrt(m), floor: 0 });
    }
    const h = b.hand('r'), f = h.wrist.clone().sub(h.elbow).normalize(), n = b.facing('head');
    rows.push(`${t.toFixed(1)}с v ${s.v.toFixed(2)} колени ${legs.map((x) => x.knee.toFixed(0)).join('/')}${legs.some((x) => x.miss > 0.5) ? ' НОГА НЕ ДОСТАЁТ' : ''} таз ${p3(b.hips())} гиря ${p3(h.hold)} предплечье от отвеса ${deg(Math.acos(f.y)).toFixed(0)}° супинация ${b.arm.r.supination.toFixed(0)} взгляд мимо гири на ${deg(Math.acos(Math.min(1, n.dot(h.hold.clone().sub(J('head')).normalize())))).toFixed(0)}° | левая: локоть ${b.arm.l.elbow.toFixed(0)} супинация ${b.arm.l.supination.toFixed(0)} плечо ${p3(L())}${l?.miss > 0.5 ? ` НЕ ДОСТАЁТ ${l.miss.toFixed(0)}` : ''}${l?.r ? ` ошибка ${l.r.error.toFixed(1)}` : ''}`);
    return { tracks, at: l?.to ? { l: l.to } : {} };
  };
  for (let t = 0; t < total; t += 1 / 10) pose(t);
  rows.length = ball2.length = seen.length = 0;
  const res = cycle(b, log, {
    rhythm, levels, grips: 'r', pose: (_, t) => pose((t + first) % total),
    gear: () => [{ kind: 'kettlebell', kg, hold: 'r', spin: restSpin(b, kg, log) }, ...(second ? [{ kind: 'floorbells', kg: second, tracks: ['bell2'] }] : [])],
  });
  const n = res.frames.length;
  log('ход: ' + rows.slice(-n).filter((_, i) => i % 5 === 0).join('\n     '));
  if (seen.length) { const c = seen.slice(-n), w = (k) => c.reduce((m, x) => (x[k] < m[k] ? x : m)); log(left === 'bell' ? `вторая гиря: до ног ${(w('legs').legs * 1000).toFixed(0)} мм (${w('legs').t.toFixed(2)} с), до пола ${(w('floor').floor * 1000).toFixed(1)} мм` : `рука до спины: ближе всего ${(w('legs').legs * 1000).toFixed(1)} мм (${w('legs').t.toFixed(2)} с), дальше всего ${(Math.max(...c.map((x) => x.legs)) * 1000).toFixed(1)} мм`); }
  if (fit) res.extra.fit = fit;
  return res;
}
