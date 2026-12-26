// Пилатес на животе, на боку и в упоре.
import { V, lerp, rad, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, cm, flipQ, taking } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { legBetween, legPose, legState, still } from './lib/pilates4-support.mjs';
import { DOWN, armPart, forearm, lowest, straight, tiptoe } from './lib/prone.mjs';
import { mixHand } from './lib/pilates-hold.mjs';
import { chestOf } from './lib/pilates3-seat.mjs';
import { floorReport } from './lib/pilates-supine.mjs';
import { span } from './lib/pushups.mjs';
import { sideSit } from './lib/pilates4-mermaid.mjs';
import { F, behindBack, gapOf, prone, sinkHips } from './lib/pilates4-prone.mjs';
import { glide, pace, stretch } from './lib/pilates2-mat.mjs';
import { root } from './lib/solve.mjs';
import { between, spot3, touches } from './lib/yoga-floor.mjs';

const TOP = 0.012, mat = (z, length = 1.8, width = 0.74) => ({ kind: 'mat', width, length, thick: TOP, z });

export const moves = {
  // Прямая планка на ладонях стоит неподвижно; прямые ноги поднимаются по очереди, носок вытягивается
  'pilates-leg-pull-front': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }, log), toe = tiptoe(fig, { x: 0.07, floor: TOP });
    dress(b, H);
    b.spine = { flexion: [1, 1, 0, 0, 0] }; b.neck = { flexion: [-2, -2, -2] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: -5 });
    // плечи над ладонями, пятки над подушечками стоп: наклон тела — такой, при котором руки прямые
    const put = (pitch) => {
      b.pitch = pitch;
      for (const s of SIDES) b.leg[s] = { thigh: { flexion: 0 }, shin: { flexion: 2 }, foot: {}, toes: {} };
      const t = toe.on(66), a = b.joint('foot_r');
      b.shift.y += t.p.y - a.y; b.shift.z += t.p.z - a.z;
      const r = b.legTo('r', { ...t, pole: DOWN });
      b.mirror('r', ['leg']);
      return r;
    };
    let pitch = 71;
    put(pitch);
    const S = b.joint('upper_arm_r'), p = V(S.x + 0.005, TOP + H.lift, S.z - 0.015), q = H.turn(Y, V(-0.08, 0, 1)), pole = V(-0.5, 0, -0.87);
    b.aimAt('r', p, pole, -120);
    let a, leg;
    for (let i = 0; i < 5; i++) { // плечевой сустав сам сдвигается за рукой, поэтому в несколько проходов
      pitch = root((v) => { put(v); return (b.joint('upper_arm_r').distanceTo(p) - span(4)) * 100; }, pitch, pitch + 0.5, 1e-4);
      leg = put(pitch); a = planted(b, 'r', { p, q, pole, k: 15, wrist: -75, lim: { elbow: [-6, 150], supination: [-168, 10] } }); b.mirror('r', ['arm']);
    }
    b.mirror('r', ['arm']);
    log(`упор: наклон ${pitch.toFixed(1)}°, колено ${leg.knee.toFixed(1)}°, плечи ${S.toArray().map(cm).join(' ')}, от прямой, мм: ${JSON.stringify(straight(b))}, рука: ошибка ${a.error.toFixed(2)}, кисть довёрнута на ${a.tilt.toFixed(1)}°, ${b.text()}`);
    const rhythm = taking([{ id: 'up', dur: 1.3 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.3 }], { first: 1 });
    const stand = Object.fromEntries(SIDES.map((s) => [s, legState(b, s)])), up = Object.fromEntries(SIDES.map((s) => [s, legPose(b, s, { thigh: { flexion: -23, abduction: 0 }, shin: { flexion: 2 }, foot: { dorsiflexion: -50 }, toes: { extension: -12 } })]));
    const res = cycle(b, log, {
      rhythm, warm: false, levels: { rectus_abdominis: 1, transversus_abdominis: 0.8, obliques: 0.5, gluteus_maximus: 0.8, hamstring: 0.4, front_deltoids: 0.5, serratus_anterior: 0.5, triceps: 0.3 },
      pose: (_, t) => { for (const s of SIDES) { const k = rhythm.u(t, s); legBetween(b, s, stand[s], up[s], k); } },
      gear: () => [mat((b.joint('head').z + toe.ball.z) / 2, 1.95)],
    });
    still(b, res.frames, ['hand_r', 'hand_l', 'pelvis', 'head'], log);
    log(`нога наверху: голеностоп на ${cm(b.fig.joint(res.frames[0].world, 'foot_r').y)} см от пола`);
    floorReport(b, res.frames, TOP, log);
    return res;
  },

  // Опора сзади: ладони под плечами, пальцы к стопам, тело — прямая линия от плеч до пяток; прямые ноги поднимаются по очереди
  'pilates-leg-pull-back': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }, log), heel = b.patch('пятки', /^foot/), POINT = { foot: { dorsiflexion: -46, inversion: -4 }, toes: { extension: -8 } };
    dress(b, H);
    b.spine = { flexion: [1, 1, 0, 0, 0] }; b.neck = { flexion: [6, 6, 6] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -14, elevation: -8 });
    const put = (pitch) => {
      b.pitch = pitch;
      for (const s of SIDES) b.leg[s] = { thigh: { flexion: 2, abduction: -1.5, rotation: 4 }, shin: { flexion: 2 }, ...POINT };
      b.rest(heel, Y, TOP, 0.004);
      b.shift.z -= b.joint('foot_r').z;
    };
    let pitch = -69, a;
    put(pitch);
    const S = b.joint('upper_arm_r'), p = V(S.x - 0.01, TOP + H.lift, S.z + 0.03), q = H.turn(Y, V(-0.12, 0, 1)), pole = V(-0.35, 0, -1);
    b.aimAt('r', p, pole, -60);
    for (let i = 0; i < 6; i++) {
      pitch = root((v) => { put(v); return (b.joint('upper_arm_r').distanceTo(p) - span(5)) * 100; }, pitch, pitch + 0.5, 1e-4);
      put(pitch); a = planted(b, 'r', { p, q, pole, k: 15, wrist: -75, lim: { elbow: [-6, 150], supination: [-168, 10] } }); b.mirror('r', ['arm']);
    }
    log(`упор сзади: таз ${pitch.toFixed(1)}°, плечи ${spot3(b.joint('upper_arm_r'))}, запястье ${spot3(p)}, от прямой, мм: ${JSON.stringify(straight(b))}, рука: ошибка ${a.error.toFixed(2)}, кисть довёрнута на ${a.tilt.toFixed(1)}°, ${b.text()}`);
    const rhythm = taking([{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.3 }], { first: 1 });
    const stand = Object.fromEntries(SIDES.map((s) => [s, legState(b, s)])), up = Object.fromEntries(SIDES.map((s) => [s, legPose(b, s, { thigh: { flexion: 66, abduction: -1, rotation: 2 }, shin: { flexion: 2 }, foot: { dorsiflexion: -50 }, toes: { extension: -12 } })]));
    const res = cycle(b, log, {
      rhythm, warm: false, levels: { gluteus_maximus: 1, hamstring: 0.8, triceps: 0.5, back_deltoids: 0.4, lower_back: 0.4, abs: 0.5, iliacus: 0.4, psoas_major: 0.4, rectus_femoris: 0.4 },
      pose: (_, t) => { for (const s of SIDES) legBetween(b, s, stand[s], up[s], rhythm.u(t, s)); },
      gear: () => [mat((b.joint('head').z - 0.05) / 2, 1.9)],
    });
    still(b, res.frames, ['hand_r', 'hand_l', 'pelvis', 'head'], log);
    floorReport(b, res.frames, TOP, log);
    return res;
  },

  // Грудь поднята на предплечьях, таз и бёдра прижаты; одна голень дважды пружинит к ягодице, потом ноги меняются
  'pilates-single-leg-kick': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 1 }, log), lie = prone(b);
    dress(b, H);
    const c = { hip: 0.113, pitch: 78, spine: [-6, -7, -7, -6, -5], neck: [-2, -3, -3], protraction: 6, elevation: -8 }, base = c.spine, E = V(-0.185, F + 0.043, 0), W = V(-0.17, F + H.lift, 0);
    const body = (k) => { c.spine = base.map((v) => v * k); lie(c); }, q = H.turn(Y, V(0.06, 0, 1));
    lie(c);
    let k = 1, a;
    b.aimAt('r', b.joint('upper_arm_r').add(V(0, -0.27, 0.24)), V(0, -1, -0.5), -120);
    for (let i = 0; i < 7; i++) { // локоть точно под плечом: от прогиба зависит высота плеч
      k = root((v) => { body(v); return (b.joint('upper_arm_r').y - E.y - 0.2700) * 100; }, k, k + 0.05, 1e-4);
      body(k); sinkHips(b, lie, c, 0.006);
      const s = b.joint('upper_arm_r'); E.z = s.z + 0.005; E.x = s.x; W.x = E.x + 0.015; W.z = E.z + Math.sqrt(0.2476 ** 2 - (E.y - W.y) ** 2 - 0.015 ** 2);
      a = forearm(b, 'r', { elbow: E, wrist: W, q });
      E.y -= lowest(b, armPart(b, 'r')) - F + 0.004;
    }
    b.mirror('r', ['arm']);
    log(`на предплечьях: прогиб ×${k.toFixed(2)}, таз ${spot3(b.hips())}, плечо ${spot3(b.joint('upper_arm_r'))}, локоть ${spot3(E)} → ${spot3(b.joint('forearm_r'))}, кисть ${spot3(W)} → ${spot3(b.joint('hand_r'))}, ошибка ${a.error.toFixed(1)}, кисть довёрнута на ${a.tilt.toFixed(1)}°, ${b.text()}`);
    touches(b, log, 'обе ноги лежат');
    // кривая сгиба колена: вверх, отскок, второй толчок, вниз, пока другая нога идёт вверх
    const SWAP = 1.2, HALF = 2, MAX = 134, curve = glide([[0, 0], [SWAP, MAX - 3], [SWAP + 0.35, MAX - 16], [HALF - 0.05, MAX], [HALF + 0.05, MAX], [HALF + SWAP, 0], [2 * HALF, 0]]);
    const START = HALF, knee = (t) => curve(((t % 4) + 4) % 4); // t = 0 — второй толчок правой
    const rhythm = pace([{ id: 'up', dur: SWAP, side: 'l' }, { id: 'hold', dur: HALF - SWAP, side: 'l' }, { id: 'up', dur: SWAP, side: 'r' }, { id: 'hold', dur: HALF - SWAP, side: 'r' }]);
    const res = cycle(b, log, {
      rhythm, warm: false, levels: { hamstring: 1, gluteus_maximus: 0.5, lower_back: 0.35, triceps: 0.2, front_deltoids: 0.25 },
      pose: (_, t) => { lie(c, { r: knee(t + START), l: knee(t + START + HALF) }); },
      gear: () => [{ ...mat(-0.06, 2.02), thick: F }],
    });
    lie(c, { r: MAX, l: 0 }); touches(b, log, 'правая согнута');
    still(b, res.frames, ['hand_r', 'pelvis', 'shin_r', 'shin_l'], log);
    floorReport(b, res.frames, F, log);
    return res;
  },

  // Щека на коврике, руки в замке на пояснице: три толчка пятками; потом ноги и руки вытягиваются назад, грудь поднимается, и голова ложится другой щекой
  'pilates-double-leg-kick': (fig, log) => {
    const b = new Body(fig), lie = prone(b, { apart: 0.07 }), hands = behindBack(b);
    const UP = { hip: 0.113, pitch: 81, spine: [-3, -6, -8, -8, -7], neck: [-3, -4, -4], turn: 0, protraction: -12, elevation: -4 }, LOW = { hip: 0.116, pitch: 80, spine: [0, 1, 2, 3, 3], neck: [0, 0, 0], turn: 25, protraction: 0, elevation: 0 };
    const chest = b.patch('грудь спереди', /^(spine_0[2345]|clavicle|scapula)/, (p, n) => n[2] > 0.2);
    for (let i = 0; i < 3; i++) { sinkHips(b, lie, LOW); LOW.pitch = root((p) => { LOW.pitch = p; lie(LOW); return b.gap(chest, Y, F) + 0.008; }, LOW.pitch, LOW.pitch + 0.5, 1e-5); }
    { const k = root((n) => { LOW.neck = [n, n, n]; lie(LOW); return gapOf(b, 'голова') + 0.003; }, 0, 2, 1e-5); log(`лёжа: таз ${LOW.pitch.toFixed(1)}°, шея ${k.toFixed(1)}° на сустав`); }
    sinkHips(b, lie, UP);
    // внизу кисти лежат на крестце, локти опущены в стороны; наверху руки вытянуты к стопам над ягодицами
    const pole = [V(-1, -0.5, 0.1).normalize(), V(-0.5, 1, 0.1).normalize()];
    lie(LOW);
    const s0 = b.joint('upper_arm_r').setX(0), low = { c: V(0, 0.3, s0.z - 0.42), turn: 0 };
    b.aimAt('r', V(-0.07, 0.3, s0.z - 0.36), pole[0], -60); b.mirror('r', ['arm']);
    for (let i = 0; i < 9; i++) { low.turn = hands.fit(low.c, low.turn, pole[0]); b.mirror('r', ['arm']); hands.put(low.c, low.turn, pole[0]); low.c.y -= hands.clear() + 0.002; }
    const say = (n, g, e) => log(`${n}: замок ${spot3(g.c)}, наклон ${g.turn.toFixed(0)}°, до спины ${(hands.clear() * 1000).toFixed(1)} мм, ошибки ${e.map((r) => `${r.error.toFixed(1)}/${r.tilt.toFixed(0)}°/${r.miss.toFixed(1)} мм`).join(' ')}, ${b.text()}, локоть ${spot3(b.joint('forearm_r'))}`);
    say('внизу', low, hands.put(low.c, low.turn, pole[0]));
    lie(UP);
    const s1 = b.joint('upper_arm_r').setX(0), way = V(0, -0.02, -1).normalize(), high = { c: V(0, 0, 0), turn: 0 };
    let long = 0.56;
    for (let i = 0; i < 5; i++) { high.c.copy(s1).addScaledVector(way, long); high.turn = hands.fit(high.c, high.turn, pole[1]); b.mirror('r', ['arm']); hands.put(high.c, high.turn, pole[1]); const h = b.hand('r'); long += (span(7) - h.wrist.distanceTo(h.shoulder)) * 1.0 - (b.joint('hand_r').distanceTo(hands.goal('r', high.c, high.turn).p)); }
    say('наверху', high, hands.put(high.c, high.turn, pole[1]));
    const offs = [low.c.clone().sub(s0), high.c.clone().sub(s1)];
    // ---------- ритм: два повтора, щёки по очереди ----------
    const D = { up: 1.7, top: 0.5, down: 1.7, hold: 2.1 }, REP = D.up + D.top + D.down + D.hold, MAX = 132;
    const rhythm = pace([{ id: 'hold', dur: 0.4 }, ...[0, 1].flatMap((i) => [{ id: 'up', dur: D.up }, { id: 'top', dur: D.top }, { id: 'down', dur: D.down }, { id: 'hold', dur: i ? D.hold - 0.4 : D.hold }])]);
    const at0 = 0.4, e0 = D.up + D.top, e1 = e0 + D.down; // x — время от начала вытяжения
    const lift = glide([[0, 0], [D.up, 1], [e0, 1], [e1, 0], [REP, 0]]), reachOut = glide([[0, 0], [D.up * 0.95, 1], [e0 + 0.1, 1], [e1 + 0.1, 0], [REP, 0]]);
    const k0 = REP - 0.4 - 1.32, knee = glide([[0, MAX], [1.35, 0], [e0 + 0.5, 0], [k0, MAX - 3], [k0 + 0.33, MAX - 15], [k0 + 0.66, MAX - 1], [k0 + 0.99, MAX - 14], [k0 + 1.32, MAX], [REP, MAX]]);
    const turn = glide([[0, 1], [D.up * 0.8, 0], [e0 + 0.35, 0], [e1 - 0.1, -1], [REP, -1]]);
    log(`третий толчок на ${(k0 + 1.32).toFixed(2)} с из ${REP.toFixed(2)}`);
    let worst = 0, miss = 0;
    const pose = (_, t) => {
      const x = (((t - at0) % (2 * REP)) + 2 * REP) % (2 * REP), i = x >= REP ? 1 : 0, y = x - i * REP, u = lift(y), a = reachOut(y), n = knee(y);
      const c = between(LOW, UP, u);
      c.turn = LOW.turn * turn(y) * (i ? -1 : 1);
      lie(c, { r: n, l: n });
      const g = b.joint('upper_arm_r').setX(0).add(offs[0].clone().lerp(offs[1], a)), p = pole[0].clone().lerp(pole[1], a);
      g.y += 0.03 * Math.sin(Math.PI * a) ** 2;
      const e = hands.put(g, low.turn + (high.turn - low.turn) * a, p, { iters: 30 });
      for (const r of e) { worst = Math.max(worst, r.tilt); miss = Math.max(miss, r.miss); }
    };
    for (let t = -1; t < 0; t += 1 / 15) pose(0, t);
    for (let i = 0; i < 30; i++) pose(0, i / 15);
    worst = 0; miss = 0;
    pose(0, 0);
    const res = cycle(b, log, { rhythm, warm: true, levels: { hamstring: 1, lower_back: 1, gluteus_maximus: 0.8, back_deltoids: 0.5, triceps: 0.3 }, pose: (u, t) => void pose(u, t), gear: () => [{ ...mat(-0.12, 1.85), thick: F }] });
    const near = res.frames.slice(0, 48).filter((_, i) => i % 6 === 0).map((f) => (hands.clear(f.world) * 1000).toFixed(0));
    log(`кисти довёрнуты не больше чем на ${worst.toFixed(0)}°, мимо замка до ${miss.toFixed(1)} мм, до спины, мм: ${near.join(' ')}`);
    floorReport(b, res.frames, F, log);
    return res;
  },

  // Сидя боком, стопы справа: корпус наклоняется влево на согнутую руку, правая рука тянется над головой
  'pilates-side-bend': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 3 }, log), soft = openHand(fig, { spread: -4, curl: [[8, 10, 12, 14], [12, 14, 16, 18], [6, 8, 10, 10]], thumb: { thumb_01: { flexion: 0, abduction: -5, rotation: 0 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 12 } } });
    dress(b, soft);
    const sit = sideSit(b, { top: TOP, tilt: 10 }, log);
    const body = (u) => {
      b.spine = { flexion: [2, 1, 0, 0, 0], side_bend: [[-2, 6], [-2.2, 7], [-2.2, 7.5], [-2, 7], [-1.6, 6]].map(([a, c]) => lerp(a, c, u)) };
      b.neck = { flexion: 0, side_bend: lerp(0, 4, u) };
      Object.assign(b.arm.r, { protraction: 0, elevation: lerp(-2, 8, u) }); Object.assign(b.arm.l, { protraction: 0, elevation: lerp(-2, 0, u) });
    };
    // левая ладонь опускается на коврик на пути вниз и дальше стоит, а локоть сгибается
    body(1);
    const LAND = 0.76, S1 = b.joint('upper_arm_l'), P = V(S1.x + 0.17, TOP + H.lift, S1.z + 0.06), Q = flipQ(H.turn(Y, V(-0.6, 0, 0.8))), Q0 = flipQ(H.turn(Y, V(-1, 0, 0.12))), OUT = V(1, -0.06, 0.1).normalize(), pole = V(0.35, 0.1, -1);
    const down = glide([[0, 0], [LAND, 1], [1, 1]]), flat = glide([[0, 0], [LAND * 0.45, 0], [LAND, 1], [1, 1]]);
    const left = (u, iters) => {
      const S = b.joint('upper_arm_l'), k = down(u), to = P.clone().sub(S), far = to.length(), way = OUT.clone().multiplyScalar(1 - k).addScaledVector(to.normalize(), k).normalize();
      const l = lerp(span(8), far, k), p = k >= 1 ? P : S.addScaledVector(way, Math.min(l, span(5)));
      b.fingers.l = mixHand(soft.fingers, H.fingers, flat(u));
      return { ...planted(b, 'l', { p, q: Q0.clone().slerp(Q, k), pole, k: 80, wrist: lerp(0, -60, k), lim: { elbow: [-6, 150] } }, { iters }), far };
    };
    const right = (u) => {
      for (let i = 0; i < 2; i++) { const c = chestOf(b), a = rad(lerp(-4, 74, u)); stretch(b, 'r', { line: c.x.clone().multiplyScalar(-Math.cos(a)).addScaledVector(c.y, Math.sin(a)).addScaledVector(c.z, lerp(0.1, 0.06, u)), m: c.z, bend: 6, twist: -5 }); }
    };
    const pose = (u, iters = 30) => { body(u); right(u); return left(u, iters); };
    body(0); b.aimAt('l', b.joint('upper_arm_l').addScaledVector(OUT, 0.45), pole, -60);
    for (const u of [0, 0.15, 0.3, 0.45, LAND, 0.8, 1]) { let e; for (let i = 0; i < 4; i++) e = pose(u); log(`u ${u}: левое плечо ${spot3(b.joint('upper_arm_l'))}, до опоры ${cm(e.far)} (рука до ${cm(span(5))}), кисть ${spot3(b.joint('hand_l'))}, довёрнута на ${e.tilt.toFixed(0)}°, ${b.text('l')}, правая кисть ${spot3(b.joint('hand_r'))}`); }
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 1 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.2 }]), levels: { 'obliques@r': 1, 'obliques@l': 0.5, lower_back: 0.4, 'latissimus_dorsi@r': 0.45, 'triceps@l': 0.25 },
      pose: (u) => void pose(u), gear: () => [mat(0.05, 1.5, 1.5)],
    });
    still(b, res.frames, ['pelvis', 'shin_l', 'foot_r'], log);
    floorReport(b, res.frames, TOP, log);
    return res;
  },
};
