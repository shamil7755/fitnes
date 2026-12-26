// Упражнения на спину: подтягивания и тяги (широчайшие), становые и наклоны (поясница), шраги (трапеция).
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, X, Y, Z, cm, facing, along, flipQ, spin, toLine } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { onBench, sit, square, stand } from './lib/base.mjs';
import { barEnd, shortest, vEnd, wheelOf } from './lib/cable.mjs';
import { cycle, edge } from './lib/cycle.mjs';
import { KNURL, dumbbells, elbows, toThighs } from './lib/elbow.mjs';
import { cup, dress, openHand, planted } from './lib/hands.mjs';
import { NEUTRAL, OVER, UNDER, legs, pullUp, span } from './lib/hang.mjs';
import { axisOf, curve, press, row, trunk } from './lib/row.mjs';
import { FLAT, LYING } from './bench-press.mjs';

/** Тяга: усилие, короткая пауза, медленное возвращение, растяжение. */
const PULL = [{ id: 'up', dur: 1.3 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.35 }];
/** То же, но цикл начинается наверху: это кадр для картинки. */
const FROM_TOP = [PULL[1], PULL[2], PULL[3], PULL[0]];
/** Цикл начинается с вытянутых рук. */
const FROM_LOW = [PULL[3], PULL[0], PULL[1], PULL[2]];
const LATS = { latissimus_dorsi: 1, teres_major: 0.85, rhomboids: 0.45, trapezius_middle: 0.45, trapezius_lower: 0.5, deltoid_posterior: 0.4, biceps_brachii_long: 0.45, biceps_brachii_short: 0.45, brachialis: 0.45 };
/** Перекладина на стойке: высота оси, радиус. */
const BAR = { height: 2.32, r: 0.0155 };

/** Поворот стопы, когда голень лежит на опоре: носок смотрит назад и на drop ° вниз, подошва — вверх. */
const kneeling = (fig, drop) => { const w = fig.pose({}).world, a = fig.joint(w, 'foot_r'), t = fig.joint(w, 'toes_r'); return spin(X, 180 - drop).multiply(spin(Y, deg(Math.atan2(a.x - t.x, t.z - a.z)))); };

export const moves = {
  // Хват сверху чуть шире плеч, подбородок над перекладиной
  'pull-up': (fig, log) => pullUp(fig, log, {
    hold: { ...gripFor(fig, BAR.r, 15, log), slant: 15 }, bar: BAR.height, half: 0.31, axis: OVER,
    lean: [2, -16], spine: [[0, -2], [0, -3], [-1, -4], [-1, -4], [0, -2]], neck: [[-1, -3], [-1, -3], [-1, -3]],
    protraction: [4, -14], elevation: [6, -6], pole: [V(-1, 0, 0.25), V(-0.55, -1, 0.1)], top: 0.09,
    leg: (b, k) => legs(b, { thigh: lerp(2, -9, k), knee: lerp(8, 24, k) }),
    rhythm: tempo(FROM_TOP), levels: LATS, gear: () => [{ kind: 'pullup', ...BAR, ahead: true }],
  }),

  // Ладони к себе, хват уже плеч: локти идут вперёд и вниз, бицепс помогает сильнее
  'chin-up': (fig, log) => pullUp(fig, log, {
    hold: { ...gripFor(fig, BAR.r, 16, log), slant: 16 }, bar: BAR.height, half: 0.19, axis: UNDER,
    lean: [2, -20], spine: [[0, -2], [0, -3], [-1, -4], [-1, -4], [0, -2]], neck: [[-1, -4], [-1, -4], [-1, -4]],
    protraction: [6, -10], elevation: [6, -6], pole: [V(-0.1, 0, 1), V(-0.1, -1, 0.35)], top: 0.13,
    leg: (b, k) => legs(b, { thigh: lerp(2, -9, k), knee: lerp(8, 24, k) }),
    rhythm: tempo(FROM_TOP), levels: { ...LATS, biceps_brachii_long: 0.7, biceps_brachii_short: 0.7 }, gear: () => [{ kind: 'pullup', ...BAR }],
  }),

  // Корпус наклонён и стоит на месте; гриф идёт мимо колен к низу рёбер
  'barbell-row': (fig, log) => {
    const b = new Body(fig, { slant: 10 }), half = 0.29, load = V(0, 0.45, 0.2);
    for (let i = 0; i < 3; i++) { stand(b, { feet: { x: 0.15, z: 0, yaw: 10 }, hip: 0.79, lean: 56, spine: [0, 0, -1, -1, -1], neck: [-7, -7, -7], load: [[0.6, load]] }, i > 1 ? log : null); load.z = b.joint('upper_arm_r').z - 0.04; }
    const T = axisOf(b), part = trunk(b), end = press(b, part, T.point(0.52).addScaledVector(T.front, 0.25), T.front.clone().negate(), 0.012);
    const near = V(-half, end.y, end.z), low = T.s.z - 0.03;
    const legsPart = b.patch('front', /^(thigh|shin)/);
    return row(b, log, {
      far: V(-half, 0.52, low), out: Y.clone().negate(), path: (v, far) => ({ p: curve(far, V(-half, lerp(far.y, near.y, 0.5), low - 0.02), near, v), axis: OVER }), twist: -90, wrist: [0, 8],
      pole: [V(-0.8, 0, -0.6), V(-0.75, 1, -0.35)],
      rhythm: tempo(FROM_TOP), levels: { ...LATS, erector_spinae: 0.4 }, track: (_, v, p) => ({ bar: [round(p.y), round(p.z)] }), gear: () => [{ kind: 'barbell', plates: [20] }],
      near: ({ frames, extra }) => { const P = b.surface(legsPart, frames[0].world), k = extra.bar.map(([y, z]) => toLine(P, V(-0.25, y, z), V(0.25, y, z)).gap - 0.014); log(`гриф до ног: самое близкое ${cm(Math.min(...k))} см`); },
    });
  },

  // Левое колено и левая ладонь на скамье, работает правая рука: гантель идёт к поясу
  'dumbbell-row': (fig, log) => {
    const top = 0.43, b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), H = openHand(fig, { spread: 4 }, log);
    dress(b, H, ['l']);
    const hip = V(0, 0.86, 0), knee = top + 0.052, back = Math.sqrt(0.42 ** 2 - (hip.y - knee) ** 2);
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: [-6, -6, -6] };
    Object.assign(b.arm.l, { protraction: 2, elevation: -4 });
    const lay = (lean) => {
      b.pitch = lean; b.hipsAt(hip);
      const leg = b.legTo('l', { p: V(0.09, knee - 0.012, hip.z + back - 0.4), q: flipQ(kneeling(fig, 38)), pole: V(0, 0, 1) }), foot = b.step('r', { x: 0.2, z: -0.13, yaw: 14 });
      return { leg, foot };
    };
    const p = (sh) => V(0.2, top + H.lift, sh.z + 0.02), q = flipQ(H.turn(Y, Z));
    let lean = 76, r;
    for (let i = 0; i < 6; i++) { r = lay(lean); const sh = b.joint('upper_arm_l'), t = p(sh); lean += (sh.distanceTo(t) - span(6)) * 100; }
    r = lay(lean);
    const at = p(b.joint('upper_arm_l'));
    b.aimAt('l', at, V(0.6, 0, -1), -80);
    const held = planted(b, 'l', { p: at, q, pole: V(0.6, 0, -1) });
    log(`на скамье: наклон ${lean.toFixed(0)}°, колени ${r.leg.knee.toFixed(0)} и ${r.foot.knee.toFixed(0)}°, не хватает ${r.foot.miss.toFixed(0)} мм, опорная рука: ошибка ${held.error.toFixed(1)}, кисть довёрнута на ${held.tilt.toFixed(0)}°, ${b.text('l')}`);
    const sh = b.joint('upper_arm_r'), near = V(sh.x - 0.03, 0.75, sh.z - 0.22);
    return row(b, log, {
      one: true, grips: 'r', far: V(sh.x - 0.01, 0.4, sh.z), out: Y.clone().negate(), path: (v, far) => ({ p: curve(far, V(sh.x - 0.03, lerp(far.y, near.y, 0.55), sh.z - 0.02), near, v), axis: V(0.12, 0, -1).normalize() }), twist: 0, wrist: [0, 0],
      pole: [V(-0.15, 0, -1), V(-0.2, 1, -0.3)], protraction: [10, -14],
      rhythm: tempo(FROM_TOP), levels: LATS, gear: (frames) => [...dumbbells(16, { only: 'r' })(b, frames), { kind: 'bench', top, width: 0.28, length: 1.15, thick: 0.075, from: -0.2, alone: true, at: [0.09, 0, 0] }],
    });
  },

  // Локти чуть согнуты и не двигаются: рукоять идёт по дуге от уровня глаз к бёдрам
  'straight-arm-pulldown': (fig, log) => {
    const b = stand(new Body(fig, { slant: 10 }), { feet: { x: 0.125, z: 0, yaw: 8 }, hip: 0.86, lean: 26, spine: [0, 0, -1, -1, 0], neck: [-5, -5, -5] }, log), C = { kind: 'column', z: 1.02, pulley: 1.98, hold: 'bar', r: 0.0145, width: 0.56 };
    const u = (k) => { const a = rad(lerp(104, -12, k)); return V(-0.1, -Math.cos(a), Math.sin(a)).normalize(); };
    return elbows(fig, log, {
      b, rhythm: tempo([PULL[3], { id: 'up', dur: 1.6 }, PULL[1], { id: 'down', dur: 2.2 }]), levels: { ...LATS, biceps_brachii_long: 0, biceps_brachii_short: 0, brachialis: 0, triceps_long: 0.4 }, grips: 'r', near: toThighs(b, log, 0.1, 1),
      arm: (k) => { const d = u(k), a = rad(lerp(104, -12, k)); return { u: d, m: square(d, V(0, Math.sin(a), Math.cos(a))), bend: lerp(16, 13, k), twist: -90, axis: OVER, half: 0.2, wrist: -4 }; },
      gear: (body, frames) => [{ ...C, rope: shortest(C, frames.map((f) => barEnd(C, body.hand('r', f.world).hold))) }],
    });
  },

  // Гантель лежит верхней головой на ладонях; руки почти прямые, уходят за голову
  'dumbbell-pullover': (fig, log) => {
    const b = new Body(fig), C = cup(fig, { spread: 0, curl: [0, 26, 18] }, log), bench = { ...FLAT, from: -0.29 };
    dress(b, C);
    onBench(b, { bench, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log);
    const arm = (k) => { const a = rad(lerp(5, 84, k)); return { u: V(lerp(-0.02, -0.05, k), Math.sin(a), -Math.cos(a)).normalize(), bend: lerp(24, 20, k), tip: rad(lerp(50, 4, k)) }; };
    const pose = (k) => {
      for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(2, -4, k), elevation: lerp(8, -4, k) });
      const { u, bend, tip } = arm(k), w = V(0, Math.cos(tip), -Math.sin(tip)), { q, from } = C.place(w, V(0, -Math.sin(tip), -Math.cos(tip)));
      const r = b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), u, 40), h.a.elbow - bend, (h.wrist.x - from.x) * 1000, facing(h.m, q, 10)], { stiff: 0.1, lim: { hand: [-105, 60] } });
      const tilt = b.plant('r', q);
      b.mirror('r', ['arm']);
      return { tracks: { bell: C.track(b.hand('r').wrist.sub(from), w) }, r, tilt };
    };
    const s = arm(1);
    b.aim('r', { u: s.u, m: square(s.u, V(0.35, 0, -1)), bend: s.bend, twist: -80 });
    const res = cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 2.2 }]), pose, levels: { latissimus_dorsi: 1, teres_major: 0.8, pectoralis_major_sternocostal: 0.6, pectoralis_major_abdominal: 0.6, triceps_long: 0.45 },
      gear: () => [{ kind: 'dumbbell', kg: 16, r: KNURL }, { kind: 'bench', ...bench, alone: true }],
    });
    for (const k of [1, 0]) { const { r, tilt } = pose(k), h = b.hand('r'); log(`${k ? 'над грудью' : 'за головой'}: локоть ${h.elbow.toArray().map(cm).join(' ')}, кисть ${h.wrist.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${tilt.toFixed(0)}°, ${b.text()}`); }
    return res;
  },

  // Штанга закреплена одним концом на полу, рукоять подведена под гриф: он ходит по дуге
  't-bar-row': (fig, log) => {
    const G = { kind: 'tbar', z: -1.2, y: 0.055, hold: 1.42, half: 0.068, lift: 0.02, turn: 0.75, r: 0.0145, plates: [10, 10] }, load = V(0, 0.4, 0.3);
    const b = new Body(fig, { ...gripFor(fig, G.r, 6, log), slant: 6 });
    for (let i = 0; i < 3; i++) { stand(b, { feet: { x: 0.2, z: 0, yaw: 14 }, hip: 0.79, lean: 57, spine: [0, 0, -1, -1, -1], neck: [-11, -11, -10], load: [[0.35, load]] }, i > 1 ? log : null); load.z = b.joint('upper_arm_r').z - 0.02; }
    const on = (a) => { const t = a * (1 - G.turn); return V(-G.half, G.y + G.hold * Math.sin(a) + G.lift * Math.cos(t), G.z + G.hold * Math.cos(a) - G.lift * Math.sin(t)); }, P = b.surface(trunk(b));
    const gap = (a) => { const q = on(a); return toLine(P, V(-0.07, q.y, q.z), V(0.07, q.y, q.z)).gap; };
    let a0 = rad(13), a1 = rad(20);
    while (gap(a1) > 0.05 && a1 < rad(45)) a1 += rad(0.1); // кисти доходят до живота
    const angle = (v) => lerp(a0, a1, v);
    log(`Т-гриф: наверху ${deg(a1).toFixed(1)}°`);
    return row(b, log, {
      further: (d) => { a0 -= d / G.hold; }, out: V(0, -1, 0.25).normalize(), path: (v) => { const a = angle(v), t = a * (1 - G.turn); return { p: on(a), axis: V(0, -Math.sin(t), -Math.cos(t)) }; }, twist: 0, wrist: [0, 0],
      pole: [V(-0.3, 0, -1), V(-0.45, 1, -0.4)], rhythm: tempo(FROM_TOP), levels: { ...LATS, erector_spinae: 0.4 },
      track: (_, v) => ({ lever: round(angle(v), 1e5) }), gear: () => [G],
    });
  },

  // Бёдра под валиками, корпус чуть отклонён: гриф идёт перед лицом к верху груди
  'lat-pulldown': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, 0.0145, 14, log), slant: 14 }), half = 0.43, G = { kind: 'latpull', seat: 0.45, pulley: [2.02, 0.13], roller: [0, 0], bend: [0.35, 16], r: 0.0145 };
    sit(b, { top: G.seat, z: 0, lean: -13, spine: [1, 1, 1, 0, 0], neck: [2, 2, 2], feet: { x: 0.17, z: 0.41, yaw: 10 }, seat: [-0.2, 0.11] }, log);
    // валики лежат на бёдрах у самых коленей
    const thigh = b.surface(b.patch('thighs', /^(thigh|shin)/)), zr = b.joint('shin_r').z - 0.1;
    let yr = 0.9; for (let i = 0; i < 30; i++) yr -= toLine(thigh, V(-0.25, yr, zr), V(0.25, yr, zr)).gap - 0.05;
    G.roller = [round(yr), round(zr)];
    const bodyAt = (u) => { b.spine.flexion = [lerp(1, 0, u), lerp(1, -1, u), lerp(1, -3, u), lerp(0, -3, u), lerp(0, -1, u)]; };
    bodyAt(1);
    const T = axisOf(b), end = press(b, trunk(b), T.point(0.06).addScaledVector(T.front, 0.3), T.front.clone().negate(), 0.02), near = V(0, end.y, end.z);
    // середина грифа c → кисть: концы загнуты вниз от ролика
    const slope = rad(G.bend[1]), drop = (half - G.bend[0]) * Math.tan(slope), grip = (c) => { const d = V(0, G.pulley[0] - c.y, G.pulley[1] - c.z).normalize(); return { p: V(-half, c.y, c.z).addScaledVector(d, -drop), axis: V(-Math.cos(slope), 0, 0).addScaledVector(d, -Math.sin(slope)), c }; };
    bodyAt(0);
    log(`валики ${G.roller.map(cm).join(' ')}, гриф у груди ${cm(end.y)} ${cm(end.z)}`);
    return row(b, log, {
      far: V(0, 1.6, 0.1), out: Y, body: bodyAt, path: (v, far) => grip(curve(far, V(0, lerp(far.y, near.y, 0.6), Math.max(far.z, near.z) + 0.05), near, v)), twist: 0, wrist: [0, -6],
      pole: [V(-1, 0, 0.2), V(-0.5, -1, -0.15)], protraction: [4, -14], elevation: [8, -8],
      rhythm: tempo(FROM_TOP), levels: LATS, track: (_, v, p, { c }) => ({ bar: [round(c.y), round(c.z)] }), gear: (frames, tracks) => [{ ...G, rope: round(Math.min(...tracks.bar.map(([y, z]) => Math.hypot(G.pulley[0] - y, G.pulley[1] - z)))) }],
    });
  },

  // Колени чуть согнуты, корпус почти не раскачивается; рукоять идёт к поясу
  'seated-cable-row': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, 0.0145, 6, log), slant: 6 }), C = { kind: 'column', z: 1.38, pulley: 0.62, hold: 'v', r: 0.0145, half: 0.062 }, G = { kind: 'rowbench', top: 0.42, z: 0, plate: [0.215, 0.8, 62], to: C.z };
    const feet = { x: 0.13, z: G.plate[1], y: G.plate[0], yaw: 6, tip: G.plate[2] }, lean = [12, -5];
    sit(b, { top: G.top, z: 0, lean: 0, spine: [1, 1, 0, 0, 0], neck: 0, feet, seat: [-0.25, 0.2] }, log);
    const hip = b.hips(), bodyAt = (u) => { b.pitch = lerp(lean[0], lean[1], u); b.spine.flexion = [1, lerp(2, 0, u), lerp(2, -2, u), lerp(1, -3, u), 0]; b.neck.flexion = lerp(-2, 1, u); b.hipsAt(hip); const l = b.steps(feet); bodyAt.legs = l; };
    bodyAt(1);
    log(`ноги: колени ${bodyAt.legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, не достаёт ${bodyAt.legs.map((l) => l.miss.toFixed(0)).join(' ')} мм`);
    const T = axisOf(b), end = press(b, trunk(b), T.point(0.62).addScaledVector(T.front, 0.3), T.front.clone().negate(), 0.045), near = V(-C.half, end.y, end.z), wheel = wheelOf(C);
    bodyAt(0);
    // рукоять стоит поперёк троса, верх чуть вперёд
    const axis = (p) => { const d = wheel.clone().sub(p).setX(0).normalize(); return V(0, -d.z, d.y).addScaledVector(d, -0.12).normalize(); };
    const sh = b.joint('upper_arm_r'), out = V(0, -0.35, 1).normalize();
    return row(b, log, {
      far: V(-C.half, sh.y - 0.2, sh.z + 0.54), out, body: bodyAt, path: (v, far) => { const p = curve(far, far.clone().lerp(near, 0.5).add(V(0, 0.01, 0)), near, v); return { p, axis: axis(p) }; }, twist: 0, wrist: [0, 0],
      pole: [V(-0.4, -1, 0), V(-0.35, -0.6, -1)], protraction: [14, -16], elevation: [2, -4], rhythm: tempo(FROM_TOP), levels: LATS, grips: 'r',
      gear: (frames) => [{ ...C, rope: shortest(C, frames.map((f) => vEnd(C, b.hand('r', f.world)))) }, G],
    });
  },

  // Колени на подушке: стопка грузов помогает подниматься
  'assisted-pull-up': (fig, log) => {
    const G = { kind: 'gravitron', height: 2.2, half: 0.36, r: 0.0165, slope: 14 }, knee = 0.052, tilt = rad(G.slope), axis = V(-Math.cos(tilt), -Math.sin(tilt), 0);
    return pullUp(fig, log, {
      hold: { ...gripFor(fig, G.r, 10, log), slant: 10 }, bar: G.height, half: G.half, axis,
      lean: [0, -9], spine: [[0, -2], [0, -3], [-1, -4], [-1, -4], [0, -2]], neck: [[-1, -3], [-1, -3], [-1, -3]],
      protraction: [4, -14], elevation: [6, -6], pole: [V(-1, 0, 0.25), V(-0.55, -1, 0.1)], top: 0.09,
      leg: (b, k) => legs(b, { thigh: lerp(0, -9, k), spread: 1, knee: lerp(92, 82, k), foot: -30 }), keep: (b) => b.joint('shin_r').z - 0.03,
      rhythm: tempo(FROM_TOP), levels: LATS, after: (b) => ({ tracks: { pad: [round(b.joint('shin_r').y - knee)] } }), gear: () => [G],
    });
  },
};
