// Приседания с собственным весом: в медленном темпе, с руками за головой, удержания, индийские, на одной ноге, с шагами и прыжками.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Y, along, at, cm, elbowTo, xyz } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { curve, loop } from './lib/jumps-air.mjs';
import { headClasp } from './lib/posterior2-prone.mjs';
import { LOOSE as SOFT } from './lib/posterior-arms.mjs';
import { openHand } from './lib/hands.mjs';
import { apart, squatting, stance, tell } from './lib/squat-body.mjs';
import { BACK, LEVELS, LOOSE, QUADS, armsAhead, mix, quads } from './lib/squats2.mjs';
import { bisect, together } from './lib/still-glutes.mjs';
import { rolling, smooth, stay, support, swing, swingTo } from './lib/bodysquat.mjs';

/** Дыхание: грудной отдел чуть поднимается на вдохе. */
const chest = (spine, air) => spine.map((v, i) => v - (i > 1 ? 0.45 * air : 0));

export const moves = {
  // Три секунды вниз, секунда внизу, вверх обычным темпом; руки сложены перед грудью
  'n1597': (fig, log) => {
    const b = new Body(fig), feet = stance({ x: 0.19, yaw: 18, knee: 25 }), lean = [31, 2];
    b.spine = BACK; b.hipsAt(V(0, 0.87, 0)); b.pitch = 2; b.steps(feet);
    together(b, log, { down: 0.13, out: 0.27 });
    const body = squatting(b, { feet, lean, knee: [119, 6], neck: [-6, -1] });
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet); }
    log(`локоть до бедра ${apart(b, b.patch('elbow', /^(forearm|upper_arm|radius)(_ease\d)?_r$/), b.patch('leg', /^(thigh|shin)(_ease\d)?_r$/)).gap.toFixed(0)} мм`);
    return cycle(b, log, { rhythm: tempo([{ id: 'touch', dur: 1 }, { id: 'up', dur: 1.2 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 3 }]), levels: LEVELS, gear: () => [], pose: (u) => { body(u); } });
  },

  // Пальцы сцеплены на затылке, локти разведены: корпус почти не наклоняется
  'n1188': (fig, log) => {
    const b = new Body(fig), feet = stance({ x: 0.15, yaw: 9, knee: 20 }), lean = [29, 2];
    b.spine = { flexion: [0, -1, -2, -2, -2] }; b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -14, elevation: 4 });
    const body = squatting(b, { feet, lean, knee: [124, 6], neck: [-5, -1] });
    body(1);
    const hands = headClasp(b, {}, log), pose = (u, iters) => { body(u); return hands(V(-1, 0, lerp(-0.05, 0.05, u)), iters); };
    for (const u of [1, 0.5, 0]) { const r = pose(u, 100); tell(b, log, `u ${u}`, feet); log(`  кисти мимо ${r.map((e) => e.off.toFixed(1)).join(' и ')} мм, довёрнуты на ${r.map((e) => e.tilt.toFixed(0)).join(' и ')}°, ${b.text()}, локоть ${xyz(b.joint('forearm_r'))}`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.2 }]), levels: { ...LEVELS, trapezius_middle: 0.3 }, gear: () => [], pose: (u) => { pose(u); } });
  },

  // Держим прямой угол в коленях, руки вытянуты вперёд
  'n1467': (fig, log) => {
    const b = new Body(fig, { grip: LOOSE }), feet = stance({ x: 0.18, yaw: 13, knee: 18 }), lean = [33, 2], { rhythm, air } = stay(4, { out: 1.5, back: 1.8 });
    b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    let a = 0;
    const arms = (u) => { b.spine = { flexion: chest([0, 0, -1, -1, -1], a) }; b.pitch = mix(lean, u); swing(b, { up: mix([86, 4], u) + 0.6 * a, side: mix([2, 7], u), bend: mix([10, 16], u), out: 0.5, twist: mix([-62, -8], u), protraction: mix([10, 0], u) }); };
    const body = squatting(b, { feet, lean, knee: [102, 6], neck: [-7, -1], extra: arms });
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet); }
    return cycle(b, log, { rhythm, levels: LEVELS, gear: () => [], pose: (u, t) => { a = air(t); body(1 - u); } });
  },

  // Стойка всадника: стопы очень широко, таз ниже колен, удержание
  'n1521': (fig, log) => {
    const b = new Body(fig), feet = stance({ x: 0.41, yaw: 38, knee: 54 }), lean = [15, 1], { rhythm, air } = stay(4, { out: 1.7, back: 2 });
    b.spine = BACK; b.hipsAt(V(0, 0.8, 0)); b.pitch = 1; b.steps(feet);
    together(b, log, { down: 0.12, out: 0.27 });
    let a = 0;
    const body = squatting(b, { feet, lean, knee: [118, 9], neck: [-3, -1], extra: () => { b.spine = { flexion: chest([0, 0, -1, -1, -1], a) }; } });
    for (const u of [1, 0.5, 0]) { body(u); tell(b, log, `u ${u}`, feet); }
    return cycle(b, log, { rhythm, levels: { ...quads(0.9), gluteus_maximus: 1, abductors: 0.9, lower_back: 0.3, hamstring: 0.3 }, gear: () => [], pose: (u, t) => { a = air(t); body(1 - u); } });
  },

  // Руки, ноги и корпус вместе: внизу руки у голеней, стоя — над головой
  'n1659': (fig, log) => {
    const b = new Body(fig, { grip: LOOSE }), feet = stance({ x: 0.18, yaw: 14, knee: 21 }), lean = [36, 0];
    b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    const arms = (u) => {
      b.spine = { flexion: mix([[1, 1, 1, 1, 1], [0, -1, -2, -2, -2]].map((l) => l[2]), u) }; b.pitch = mix(lean, u);
      const up = mix([34, 172], u);
      swing(b, { up, side: lerp(-2, 9, u), bend: mix([14, 10], u), out: 0.6, twist: mix([-40, -75], u), protraction: mix([12, 4], u), elevation: mix([-2, 14], smooth((u - 0.35) / 0.65)) });
    };
    const body = squatting(b, { feet, lean, knee: [121, 5], neck: [-10, -3], extra: arms });
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { body(u); tell(b, log, `u ${u}`, feet); log(`  кисть ${xyz(b.joint('hand_r'))}, локоть ${xyz(b.joint('forearm_r'))}, ${b.text()}`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.8 }, { id: 'top', dur: 0.7 }, { id: 'down', dur: 2.2 }]), levels: { ...LEVELS, front_deltoids: 0.4 }, gear: () => [], pose: (u) => { body(u); } });
  },

  // Индийские: внизу пятки подняты и кисти касаются пяток, при подъёме руки махом идут вперёд, стоя — назад за спину
  'n953': (fig, log) => {
    const b = new Body(fig, { grip: LOOSE }), HEEL = 50, tilt = (u) => HEEL * (1 - smooth(u / 0.62));
    const feet = (u) => stance({ x: 0.155, yaw: 10, knee: 15, heel: tilt(u) }), lean = (u) => lerp(16, 3, u), { mid, ball } = support(b, feet(1));
    b.spine = { flexion: 0 }; b.hipsAt(V(0, 0.87, 0)); b.steps(feet(1));
    const over = (u) => lerp(ball, mid, smooth((u - 0.6) / 0.4)), legs = rolling(b, { feet, knee: (u) => lerp(150, 6, u), lean, over });
    legs(0);
    log(`подушечка z ${cm(ball)}, середина ${cm(mid)}; внизу: таз ${xyz(b.hips())}, голеностоп ${xyz(b.joint('foot_r'))}, плечо ${xyz(b.joint('upper_arm_r'))}`);
    const T = { touch: 0.2, up: 1.05, top: 0.85, down: 1.15 }, rhythm = tempo(Object.entries(T).map(([id, dur]) => ({ id, dur })));
    // пальцы касаются пятки снаружи: запястье на длину кисти выше
    const A0 = fig.joint(fig.pose({}).world, 'foot_r'), sole = b.patch('heel', /^foot_r$/, (p, n) => p[2] < A0.z - 0.02 && n[0] < -0.5), P = b.surface(sole);
    const c = V(0, 0, 0); for (let i = 0; i < P.length; i += 3) c.add(V(P[i], P[i + 1], P[i + 2])); c.divideScalar(P.length / 3);
    log(`пятка снаружи ${xyz(c)}`);
    const w = c.clone().add(V(-0.012, 0.168, 0.004)), low = { out: 0.5, twist: -10, protraction: -4, elevation: -12 }, tips = b.patch('fingers', /^(hand|index|middle|ring|little)\w*_r$/), foot = b.patch('foot', /^(foot|shin_ease\d)_r$/);
    let A = { up: -5, side: 0, bend: 20 };
    const hand = (p0) => { for (let i = 0, p = p0.clone(); i < 6; i++) { swing(b, { ...A, ...low }); p.add(p0).sub(b.joint('hand_r')); A = swingTo(b, p); } swing(b, { ...A, ...low }); return { off: b.joint('hand_r').distanceTo(p0) * 1000, ...apart(b, tips, foot) }; };
    let near;
    bisect((dx) => { near = hand(c.clone().add(V(dx, 0.143, -0.016))); return near.gap - 0.2; }, -0.05, -0.01, 14);
    log(`кисть до пятки ${near.gap.toFixed(1)} мм у ${xyz(near.where)}, запястье мимо ${near.off.toFixed(1)} мм`);
    log(`рука внизу: ${Object.entries(A).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}`);
    const t1 = T.touch + T.up, t2 = t1 + T.top, all = rhythm.total;
    const path = (list) => curve(list, all);
    const up = path([[0, A.up], [T.touch, A.up], [t1 - 0.02, 86], [t1 + 0.12, 88], [t2 - 0.02, -26], [t2 + 0.45, -24]]);
    const side = path([[0, A.side], [T.touch, A.side], [T.touch + 0.4, A.side + 9], [t1, 1], [t1 + 0.12, 1], [t2 - 0.05, 9], [t2 + 0.5, 11]]);
    const bend = path([[0, A.bend], [T.touch, A.bend], [T.touch + 0.4, 24], [t1, 9], [t1 + 0.12, 9], [t1 + 0.45, 30], [t2 - 0.02, 14], [t2 + 0.5, 16]]);
    const press = path([[0, 1], [T.touch, 1], [T.touch + 0.5, 0], [t2 + 0.3, 0]]); // у самых пяток плечи тянутся вниз
    const pose = (u, t) => {
      legs(u); b.neck = { flexion: lerp(-3, -1, u) };
      const k = up(t);
      swing(b, { up: k, side: side(t), bend: bend(t), out: 0.5, twist: lerp(-10, -60, smooth((k + 20) / 100)), protraction: lerp(-4, 10, smooth((k + 10) / 90)), elevation: lerp(-3, -12, press(t)) });
    };
    for (const t of [0, 0.5, 0.75, t1, t2, t2 + 0.5]) { pose(rhythm.u(t), t); tell(b, log, `t ${t.toFixed(2)}`, feet(rhythm.u(t))); log(`  пятка ${tilt(rhythm.u(t)).toFixed(0)}°, кисть ${xyz(b.joint('hand_r'))}, ${b.text()}`); }
    return loop(b, log, { rhythm, levels: { ...quads(1), gluteus_maximus: 0.5, calves: 0.5, soleus: 0.5 }, gear: () => [], pose: (t) => { pose(rhythm.u(t), t); return {}; } });
  },

  // Глубокий присед, обе руки держатся за перекладину: стопы на полу целиком
  'n1694': (fig, log) => {
    const R = 0.021, HIGH = 1.0, b = new Body(fig, { ...gripFor(fig, R, 6, log), slant: 6 }), feet = stance({ x: 0.2, yaw: 24, knee: 36 }), { rhythm, air } = stay(4, { out: 2, back: 2.2 });
    b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
    const held = V(-0.19, HIGH, 0.55), pole = V(-0.55, -1, -0.1);
    let a = 0, first = true;
    const body = squatting(b, { feet, lean: [17, 14], knee: [139, 14], neck: [-4, -2], over: [-0.03, 0], extra: () => { b.spine = { flexion: chest([2, 2, 1, 0, 0], a) }; } });
    const hands = (o) => { Object.assign(b.arm.r, { protraction: 8, elevation: -2 }); if (first) { b.aimAt('r', held.clone().add(V(0, 0.05, -0.06)), pole, 0); } const r = b.reach('r', (h) => [at(h.hold, held, 3000), along(h.dir, X.clone().negate(), 40), elbowTo(h, pole, 60)], { wrist: -8, iters: first ? 200 : 60, ...o }); first = false; b.mirror('r', ['arm']); return r; };
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { body(u); const r = hands(); body(u); hands(); tell(b, log, `u ${u}`, feet); log(`  руки: ошибка ${r.error.toFixed(1)}, от перекладины ${(b.hand('r').hold.distanceTo(held) * 1000).toFixed(2)} мм, ${b.text()}, плечо ${xyz(b.joint('upper_arm_r'))}`); }
    return cycle(b, log, { rhythm, levels: { gluteal: 0.8, abductors: 0.8, quadriceps: 0.5, soleus: 0.4 }, gear: () => [{ kind: 'barre', x: 0, z: round(held.z), turn: 0, high: HIGH, low: 0.62, r: R, half: 0.6 }], pose: (u, t) => { a = air(t); body(1 - u); hands(); return { at: { r: held } }; } });
  },
};
