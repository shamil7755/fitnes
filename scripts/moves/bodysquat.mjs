// Приседания с собственным весом: в медленном темпе, с руками за головой, удержания, индийские, на одной ноге, с шагами и прыжками.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Y, along, at, cm, elbowTo, spin, xyz } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { FPS, balance, curve, foot as standing, hopper, leap, legText, loop, rise } from './lib/jumps-air.mjs';
import { headClasp } from './lib/posterior2-prone.mjs';
import { openHand } from './lib/hands.mjs';
import { apart, barOnBack, squatting, stance, tell } from './lib/squat-body.mjs';
import { BACK, LEVELS, LOOSE, mix, quads } from './lib/squats2.mjs';
import { akimbo, bisect, together } from './lib/still-glutes.mjs';
import { ahead, oneLeg, onRight, rolling, smooth, stay, support, swing, swingTo } from './lib/bodysquat.mjs';
import { under } from './lib/barsquat.mjs';
import { lay, touch } from './lib/stretch-touch.mjs';
import { arc, step, stepper } from './lib/bodysquat-steps.mjs';
import { thrust } from './lib/bodysquat-thrust.mjs';
import { sitOut } from './lib/bodysquat-sitout.mjs';
import { ease, hullOf, swingArm, tracks, trunk } from './lib/plyo-body.mjs';
import { KNURL } from './lib/elbow.mjs';
import { sway } from './lib/lunge-kit.mjs';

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

  // Одна нога стоит, другая вытянута вперёд; таз мягко садится на ящик и после паузы встаёт с него
  'n1587': (fig, log) => {
    const b = new Body(fig, { grip: LOOSE }), foot = { x: 0.055, z: 0, yaw: 7, pole: V(-0.12, 0, 1) }, mid = b.arch(foot), top = 0.42, front = round(-0.055 - 0.15);
    const T = { knee: [98, 7], lean: [40, 3], curl: [3, 0], neck: [-9, -1], leg: [70, 32], roll: [0, -1.5] };
    b.hipsAt(V(-0.05, 0.87, 0));
    const arms = (u) => swing(b, { up: mix([86, 80], u), side: 1, bend: 12, out: 0.5, twist: -58, protraction: 9 });
    const pose = onRight(b, { foot, T, over: { x: -foot.x - 0.006, z: [mid - 0.035, mid] }, free: ahead(b), arms });
    for (let i = 0; i < 4; i++) pose(1);
    pose(0.5);
    bisect((k) => { T.knee[0] = k; pose(0); return top - 0.004 - under(b, -Infinity, front).low; }, 75, 120, 16);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = pose(u); tell(b, log, `u ${u}`, foot); log(`  не достаёт ${r.miss.toFixed(1)} мм, левая стопа над полом ${cm(b.gap(b.patch('sole', /^(foot|toes)_l/), Y, 0))}, до ящика ${cm(under(b, -Infinity, front).low - top)}, икра и пятка до ящика ${cm(b.gap(b.patch('calf', /^(shin|foot)(_ease\d)?_r$/), V(0, 0, 1), front))}`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'touch', dur: 1 }, { id: 'up', dur: 1.6 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.4 }]), levels: oneLeg({ glute: 0.9 }), pose: (u) => { pose(u); }, gear: () => [{ kind: 'squatbox', top, width: 0.5, depth: 0.4, z: front }] });
  },

  // Машина Смита: опорная стопа на 30 см впереди грифа, другая нога вытянута над полом
  'n716': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), foot = { x: 0.05, z: 0, yaw: 6, pole: V(-0.12, 0, 1) }, half = 0.32;
    foot.z = round(0.3 - b.arch(foot));
    const T = { knee: [108, 7], lean: [17, -2], neck: [-5, 0], leg: [80, 34] };
    b.spine = { flexion: 0 }; b.hipsAt(V(0, 0.87, 0.08));
    for (const s of SIDES) b.step(s, foot);
    const bar = barOnBack(b, { half }, log), pose = onRight(b, { foot, T, over: { x: 0, z: 0 }, free: ahead(b), ahead: () => bar().z, side: () => bar().x });
    for (let i = 0; i < 3; i++) pose(1);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = pose(u); tell(b, log, `u ${u}`, foot, [[0.6, bar()]]); log(`  гриф ${xyz(bar())}, не достаёт ${r.miss.toFixed(1)} мм, левая стопа над полом ${cm(b.gap(b.patch('sole', /^(foot|toes)_l/), Y, 0))}, между ног ${apart(b, b.patch('free', /^(thigh|shin|foot)(_ease\d)?_l$/), b.patch('own', /^(shin|foot|toes)(_ease\d)?_r$/)).gap.toFixed(0)} мм`); }
    const low = bar().y;
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.6 }, { id: 'up', dur: 1.6 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.3 }]), levels: oneLeg(), gear: () => [{ kind: 'smith', z: 0, half: 0.6, height: 2.1, plates: [10], stop: round(low - 0.14) }],
      pose: (u) => { pose(u); const p = bar(); return { at: { r: V(-half, p.y, 0) }, tracks: { bar: [round(p.y), round(p.z)] } }; },
    });
  },

  // «Креветка»: левая стопа в левой руке за спиной, внизу левое колено касается пола за пяткой, правая рука уравновешивает
  'n1473': (fig, log) => {
    const b = new Body(fig, { grip: LOOSE }), FLOOR = 0.012, foot = { x: 0.05, z: 0, y: FLOOR, yaw: 6, pole: V(-0.14, 0, 1) }, mid = b.arch(foot), REACH = 0.508, pole = V(0.6, 0.1, -1);
    const T = { knee: [120, 8], lean: [23, 8], curl: [-0.5, -0.5], turn: [25, 11], neck: [-8, -3], roll: [1, -1], hip: [10, 5] }; // hip — левое бедро назад от отвеса
    b.shift.y = FLOOR; b.hipsAt(V(-0.05, 0.88, 0));
    let bendL = 148, held = null;
    const wrist = () => (held ? held.follow().p : b.joint('foot_l').add(V(0, 0.02, -0.03)));
    const free = (u, at) => {
      const set = (k) => { b.leg.l = { thigh: { flexion: b.pitch - at('hip'), abduction: 1, rotation: 0 }, shin: { flexion: k }, foot: { dorsiflexion: -34 }, toes: { flexion: 0 } }; };
      Object.assign(b.arm.l, { protraction: -20, elevation: -7 });
      bendL = bisect((k) => { set(k); return REACH - b.joint('upper_arm_l').distanceTo(wrist()); }, 100, 157, 18); // стопа там, где до неё достаёт прямая рука
    };
    const right = (u) => { swing(b, { up: mix([86, 82], u), side: 2, bend: 12, out: 0.5, twist: -58, protraction: 8 }); };
    const body = onRight(b, { foot, T, over: { x: -foot.x - 0.004, z: [mid - 0.045, mid] }, free, arms: (u) => { const l = { ...b.arm.l }; right(u); b.arm.l = l; } });
    for (let i = 0; i < 3; i++) body(1);
    log(`стоя: левое колено ${bendL.toFixed(0)}°, стопа ${xyz(b.joint('foot_l'))}, левое плечо ${xyz(b.joint('upper_arm_l'))}, правое ${xyz(b.joint('upper_arm_r'))}`);
    const m = b.world()[b.id('foot_l')], v = (x, y, z) => V(x, y, z).transformDirection(m), out = v(1, 0, 0), down = v(0, -1, 0), a = b.joint('foot_l'), t = b.joint('toes_l'), toe = t.clone().sub(a).normalize(), up = down.clone().negate().addScaledVector(toe, down.dot(toe)).normalize(), on = rad(62);
    const n = up.clone().multiplyScalar(Math.cos(on)).addScaledVector(out, Math.sin(on)), across = up.clone().multiplyScalar(Math.sin(on)).addScaledVector(out, -Math.cos(on));
    log(`стопа: подъём ${xyz(up)}, наружу ${xyz(out)}, носок ${xyz(toe)}`);
    b.setArm('l', { flexion: -40, abduction: 10, rotation: 0, elbow: 15, supination: -80 }); Object.assign(b.arm.l, { protraction: -20, elevation: -7 });
    held = lay(b, 'l', { host: /^(foot|toes|shin(_ease\d)?)_l$/, hold: 'foot_l', to: a.clone().lerp(t, 0.2).addScaledVector(n, 0.04), n, dir: across, thumb: [0, 40, 8], flex: [30, 40], pole, wrist: 0 }, log);
    b.fingers.l = held.fingers;
    let tip;
    const pose = (u, iters = 30) => { const r = body(u); tip = touch(b, 'l', held, { pole, iters }); return r; };
    const knee = b.patch('knee', /^(thigh|shin)(_ease\d)?_l$/);
    bisect((k) => { T.knee[0] = k; pose(0, 5); return FLOOR - 0.004 - b.gap(knee, Y, 0); }, 95, 135, 14);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = pose(u, 80); tell(b, log, `u ${u}`, foot); log(`  не достаёт ${r.miss.toFixed(1)}, левое колено ${bendL.toFixed(0)}° ${xyz(b.joint('shin_l'))}, над полом ${cm(b.gap(knee, Y, 0))}, стопа ${xyz(b.joint('foot_l'))}, рука: ошибка ${tip.error.toFixed(1)}, доворот ${tip.tilt.toFixed(0)}°, ${b.text('l')}, мимо ${(b.joint('hand_l').distanceTo(held.follow().p) * 1000).toFixed(1)} мм`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.7 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.4 }]), levels: oneLeg({ free: 0 }), pose: (u) => { pose(u); }, gear: () => [{ kind: 'mat', width: 0.72, length: 1.3, thick: FLOOR, z: -0.18 }] });
  },

  // Правая нога шагает вправо, присед в широкой стойке, толчок — и стопа возвращается; гантель висит в правой руке между ногами, левая рука на поясе
  'n1415': (fig, log) => {
    const T = 4.4, kg = 12, b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), W = 0.57, NEAR = 0.11, OFF = [1.1, 1.62], ON = [2.2, 2.76], toe = 0.115; // OFF — правая стопа возвращается, ON — шагает в сторону
    const LOW = 0.35, STAND = 1.75, GO = 2.1, DEEP = 4.1; // до LOW — внизу, к STAND — стоит, с GO — шаг, к DEEP — снова внизу
    const curveOf = (list) => curve(list, T);
    const deep = curveOf([[0, 1, 0], [LOW, 1, 0], [1.05, 0.2], [STAND, 0, 0], [GO - 0.1, 0, 0], [ON[1], 0.3], [DEEP, 1, 0]]); // 1 — внизу
    const right = (t) => {
      const back = step(t, ...OFF), go = step(t, ...ON), k = t < GO ? 1 - ease(back) : ease(go), air = arc(t < GO ? back : go);
      return { x: -lerp(NEAR, W, k), z: toe, head: -lerp(12, 24, k), up: 0.045 * air, heel: 16 * arc(step(t, OFF[0] - 0.22, OFF[1] - 0.02)) + 14 * arc(step(t, ON[0] - 0.2, ON[1] + 0.02)), knee: lerp(2, 9, k * deep(t)) };
    };
    const left = (t) => ({ x: NEAR, z: toe, head: 22, knee: 9 * deep(t) });
    // куда человек давит на пол: по этому пути ходит центр тяжести
    const mid = (NEAR - W) / 2, x = sway([[0, mid], [LOW, mid], [0.7, -W + 0.06], [OFF[0] - 0.03, -W], [OFF[0], NEAR - 0.02], [OFF[1] - 0.02, NEAR + 0.02], [OFF[1] + 0.1, 0], [GO - 0.2, 0], [GO - 0.05, NEAR + 0.02], [ON[1] - 0.02, NEAR + 0.03], [ON[1] + 0.04, -W + 0.06], [ON[1] + 0.4, mid - 0.06], [3.7, mid]], T, 3);
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: -3 }; b.pitch = 28; b.hipsAt(V(0, 0.6, 0));
    const pole = V(-1, 0, -0.35);
    akimbo(b, log); const hip = { arm: { ...b.arm.l }, fingers: b.fingers.l };
    b.grasp({ ...gripFor(fig, KNURL, 6), slant: 6 }, ['r']);
    Object.assign(b.arm.r, { protraction: 10, elevation: -4 });
    { const s = b.joint('upper_arm_r'); b.aimAt('r', V(-0.03, s.y - 0.5, s.z + 0.04), pole, -90); }
    let first = true;
    const posture = (t) => {
      const d = deep(t);
      b.pitch = lerp(3, 30, d); b.neck = { flexion: lerp(-1, -7, d) }; b.arm.l = hip.arm; b.fingers.l = hip.fingers;
      const s = b.joint('upper_arm_r'), p = V(b.hips().x - 0.012 + 0.03 * arc(step(t, 0.3, 1.1)), s.y - 0.568, s.z + lerp(0.165, 0.05, d) + 0.02 * arc(step(t, 0.3, 1.1)));
      b.reach('r', (h) => [at(h.hold, p, 2000), along(h.dir, V(-1, 0, -0.12).normalize()), elbowTo(h, pole, 100)], { iters: first ? 200 : 50 });
      first = false;
    };
    const load = () => [[kg / 72, b.hand('r').hold]], Z = 0.05;
    let y = () => 0.95;
    const M = stepper(b, { feet: { r: right, l: left }, com: (t) => V(x(t), y(t), Z), posture, load });
    const lv = (t, k, s) => M.level(t, k, V(x(t), 0.9, Z), s), stand = lv(1.9, 8, 'l'), low = lv(0.1, 98), off = lv(OFF[0], 16, 'r'), on = lv(OFF[1], 14, 'l'), go = lv(ON[0], 18, 'l'), land = lv(ON[1], 26, 'r');
    log(`центр тяжести: стоя ${cm(stand)}, внизу ${cm(low)}, отрыв ${cm(off)}, касание ${cm(on)}, шаг ${cm(go)}, стопа в стороне ${cm(land)}`);
    y = curveOf([[0, low, 0], [LOW, low, 0], [OFF[0], off], [OFF[1], on], [STAND + 0.1, stand, 0], [GO - 0.05, stand, 0], [ON[0], go], [ON[1], land], [DEEP, low, 0]]);
    const rows = [], res = loop(b, log, {
      rhythm: tempo([{ id: 'touch', dur: LOW }, { id: 'up', dur: OFF[1] - LOW }, { id: 'top', dur: ON[0] - OFF[1] }, { id: 'down', dur: T - ON[0] }]), grips: 'r', levels: { ...quads(1), gluteus_maximus: 0.9, gluteus_medius: 0.4, abductors: 0.45, hamstring: 0.3, 'forearm@r': 0.25 },
      gear: (frames) => [{ kind: 'dumbbells', kg, r: KNURL, only: 'r', spin: b.upright('r', frames[0].world) }],
      pose: (t) => { M.solve(t); rows.push(M.text(t)); return {}; },
    });
    rows.slice(-res.frames.length).filter((_, i) => i % 6 === 0).forEach((r) => log(r));
    res.extra.hull = hullOf(b, res.frames);
    return res;
  },

  // Три приставных шага влево в низкой стойке, разворот на 180° на левой (внешней) стопе, присед; второй круг — то же обратно
  'n1180': (fig, log) => {
    const T = 3.6, FROM = 1.1, D = 0.46, S = 0.25, d = 0.27, b = new Body(fig, { grip: openHand(fig, { spread: 5, curl: [7, 10, 8] }).fingers }), x0 = -(2 * S + 3 * d) / 2, B = V(x0 + S + 3 * d, 0, 0); // B — подушечка стопы, на которой он разворачивается
    const LIFT = 1.4, LAND = 2.04, yaw = 14, air = 0.18, turnOf = (t, a, z) => 180 * ease((t - a) / (z - a));
    const left = (t) => {
      const i = Math.min(2, Math.floor(t / D)), k = t < 3 * D ? step(t - i * D, 0, air) : 1, spinning = arc(step(t, LIFT - 0.1, LAND + 0.08));
      return { x: x0 + S + d * (i + ease(k)), z: 0, head: yaw + turnOf(t, LIFT - 0.06, LAND + 0.02), up: 0.03 * arc(k), heel: 3 + 9 * arc(k) + 13 * spinning, knee: 6 };
    };
    const right = (t) => {
      const i = Math.min(2, Math.floor(t / D)), k = t < 3 * D ? step(t - i * D, air + 0.05, 2 * air + 0.05) : 1, r = step(t, LIFT, LAND), phi = 180 * ease(r), p = V(-2 * S * (1 - 0.32 * Math.sin(Math.PI * ease(r))), 0, 0).applyQuaternion(spin(Y, phi)).add(B);
      if (t >= LIFT) return { x: p.x, z: p.z, head: -yaw + phi, up: 0.07 * arc(r), heel: 3 + 16 * arc(r), knee: 6 };
      return { x: x0 - S + d * (i + ease(k)), z: 0, head: -yaw, up: 0.03 * arc(k), heel: 3 + 12 * arc(step(t - i * D, air, 2 * air + 0.07)), knee: 6 };
    };
    const go = curve([[-0.15, 0, 0], [0.1, 0.02], [0.1 + D, 0.95 * d], [0.1 + 2 * D, 2 * d], [LIFT, 3 * d - 0.045, 0.42]]), near = curve([[LIFT, S + 0.045, -0.42], [1.74, 0.075, 0], [LAND + 0.08, 0.17], [2.55, S, 0]]);
    const back = curve([[0, -0.055, 0], [LIFT, -0.05, 0], [1.74, -0.03, 0], [2.4, -0.062, 0], [T, -0.055, 0]]);
    const place = (t, y) => (t < LIFT ? V(x0 + go(t), y, back(t)) : V(-near(t), 0, back(t)).applyQuaternion(spin(Y, turnOf(t, LIFT - 0.1, LAND + 0.04))).add(B).setY(y));
    const body = tracks({
      pitch: [[0, 25, 0], [LIFT - 0.1, 25, 0], [1.75, 19, 0], [2.72, 33, 0], [3.4, 25, 0]], spine: [[0, 6, 0], [2.72, 4, 0]], neck: [[0, -20, 0], [LIFT, -20, 0], [1.75, -14, 0], [2.72, -24, 0], [3.4, -20, 0]],
      look: [[0, 14, 0], [LIFT - 0.25, 14, 0], [LIFT + 0.15, 30, 0], [LAND, 0, 0], [T - 0.25, 0, 0]],
    }, T);
    const arm = tracks({ a: [[0, 30, 0], [LIFT, 30, 0], [1.75, 24, 0], [2.72, 46, 0], [3.4, 30, 0]], out: [[0, 36, 0], [LIFT, 36, 0], [1.75, 24, 0], [2.72, 22, 0], [3.4, 36, 0]], bend: [[0, 74, 0], [LIFT, 74, 0], [1.75, 86, 0], [2.72, 76, 0], [3.4, 74, 0]], inward: [[0, 0, 0], [2.72, 0.35, 0]], twist: -52, hand: -14 }, T);
    const posture = (t) => { trunk(b, { ...body(t), turn: turnOf(t, LIFT - 0.1, LAND + 0.04) }); swingArm(b, 'r', arm(t)); b.mirror('r', ['arm']); };
    let y = () => 0.75;
    b.hipsAt(V(x0, 0.7, 0));
    const M = stepper(b, { feet: { r: right, l: left }, com: (t) => place(t, y(t)), posture }), lv = (t, k, s) => M.level(t, k, place(t, 0.75), s);
    const low = lv(T - 1e-6, 60), slide = lv(0.4, 62), turned = lv(1.74, 55, 'l'), deep = lv(2.75, 106);
    log(`центр тяжести: стойка ${cm(low)}, шаги ${cm(slide)}, разворот ${cm(turned)}, присед ${cm(deep)}; путь по x ${cm(x0)}…${cm(-x0)}`);
    y = curve([[0, low, 0], [0.4, slide, 0], [LIFT - 0.1, slide, 0], [1.74, turned, 0], [2.72, deep, 0], [2.82, deep, 0], [T, low, 0]]);
    const rows = [], one = [{ id: 'hold', dur: LIFT - 0.05 - FROM }, { id: 'touch', dur: LAND + 0.05 - LIFT }, { id: 'down', dur: 2.75 - LAND }, { id: 'up', dur: T - 2.75 }, { id: 'hold', dur: FROM }];
    const res = loop(b, log, {
      rhythm: tempo([...one, ...one]), levels: { ...quads(1), gluteus_maximus: 0.7, gluteus_medius: 0.9, abductors: 0.5, calves: 0.5, soleus: 0.4, hamstring: 0.3 }, gear: () => [],
      pose: (time) => {
        const all = (time + FROM) % (2 * T), n = all >= T - 1e-9 ? 1 : 0, t = Math.max(0, all - n * T);
        M.solve(t); rows.push(`${time.toFixed(2)} ${M.text(t)}`);
        if (n) { const h = b.hips(); b.yaw += 180; b.hipsAt(V(-h.x, h.y, -h.z)); }
        return {};
      },
    });
    rows.slice(-res.frames.length).filter((_, i) => i < T * 30 + 2 && i % 4 === 0).forEach((r) => log(r));
    res.extra.hull = hullOf(b, res.frames);
    return res;
  },

  // Прыжки из приседа: широко — узко; полёт короткий, приземление гасят колени
  'n1038': (fig, log) => {
    const T = 52 / FPS, AIR = 8 / FPS, half = T / 2, b = new Body(fig), WIDE = { x: 0.33, yaw: 26, out: 14 }, NEAR = { x: 0.115, yaw: 8, out: 4 };
    b.spine = BACK; b.hipsAt(V(0, 0.87, 0)); b.pitch = 2;
    together(b, log, { down: 0.13, out: 0.27 });
    // t = 0 — самый низ широкого приседа; полёты — посередине между приседами
    const flights = [{ off: (half - AIR) / 2, on: (half + AIR) / 2, heel: [30, 34, 30], low: 0, knee: 40, late: 2.2, settle: { heel: 0.1, knee: 0.1 } }, { off: half + (half - AIR) / 2, on: half + (half + AIR) / 2, heel: [30, 34, 30], low: 0, knee: 40, late: 2.2, settle: { heel: 0.1, knee: 0.1 } }];
    const wide = (t) => { const x = ((t % T) + T) % T, k = (f) => ease((x - f.off) / AIR); return x < half ? 1 - k(flights[0]) : k(flights[1]); };
    const place = (t) => { const k = wide(t), yaw = lerp(NEAR.yaw, WIDE.yaw, k), out = rad(yaw + lerp(NEAR.out, WIDE.out, k)); return { x: lerp(NEAR.x, WIDE.x, k), z: 0, yaw, pole: V(-Math.sin(out), 0, Math.cos(out)) }; };
    const lean = curve([[0, 27, 0], [half / 2, 20, 0], [half, 32, 0], [half * 1.5, 20, 0]], T), neck = curve([[0, -6, 0], [half / 2, -4, 0], [half, -7, 0], [half * 1.5, -4, 0]], T), mid = b.arch({ z: 0, yaw: 8 });
    const z = curve([[0, mid + 0.004, 0], [flights[0].off, mid + 0.035], [flights[0].on, mid + 0.035], [half, mid + 0.004, 0], [flights[1].off, mid + 0.035], [flights[1].on, mid + 0.035]], T);
    const posture = (t) => { b.pitch = lean(t); b.neck = { flexion: neck(t) }; };
    /** Высота центра тяжести, при которой колени согнуты на knee °. */
    const height = (t, heel, knee) => { posture(t); let lo = 0.45, hi = 1.2; for (let i = 0; i < 24; i++) { const y = (lo + hi) / 2, r = balance(b, V(0, y, z(t)), () => { const f = standing(b, 'r', { ...place(t), heel }); b.mirror('r', ['leg']); return f; }); if (r.knee > knee) lo = y; else hi = y; } return lo; };
    const e = 1e-6, [off0, on0, off1, on1] = [height(flights[0].off - e, 30, 48), height(flights[0].on + e, 30, 54), height(flights[1].off - e, 30, 48), height(flights[1].on + e, 30, 54)], low = height(0, 0, 97), deep = height(half, 0, 97);
    const y = curve([[0, low, 0, 4], ...leap(flights[0].off, AIR, off0, on0), [half, deep, 0, 4], ...leap(flights[1].off, AIR, off1, on1)], T);
    log(`центр тяжести: низ врозь ${cm(low)}, вместе ${cm(deep)}; отрыв ${cm(off0)} и ${cm(off1)}, касание ${cm(on0)} и ${cm(on1)}; полёт ${AIR.toFixed(2)} с, прыжок на ${cm(rise(AIR))} см`);
    const jump = hopper(b, { period: T, flights, com: (t) => V(0, y(t), z(t)), place, posture });
    const rows = [], res = loop(b, log, {
      rhythm: tempo([{ id: 'wide', dur: half / 2 }, { id: 'near', dur: half }, { id: 'wide', dur: half / 2 }]), levels: { ...quads(1), gluteus_maximus: 0.8, abductors: 0.6, gluteus_medius: 0.5, calves: 0.6, soleus: 0.6 }, gear: () => [],
      pose: (t) => { const r = jump(t); rows.push(`${t.toFixed(3)} ${legText(b, r)}, стопа x ${cm(place(t).x)}, низ ${cm(b.gap(b.patch('sole', /^(foot|toes)_r/), Y, 0))}, корпус ${b.pitch.toFixed(0)}°`); return {}; },
    });
    rows.slice(-Math.round(T * FPS)).filter((_, i) => i % 2 === 0).forEach((r) => log(r));
    res.extra.hull = hullOf(b, res.frames);
    return res;
  },

  // Четыре счёта: упор присев — упор лёжа — упор присев — встать
  'n1040': (fig, log) => thrust(fig, log, LOOSE),

  // Из высокой планки: разворот на одну руку, согнутая нога — на пол за спину, другая рука вверх; стороны чередуются
  'n945': (fig, log) => sitOut(fig, log),
};
