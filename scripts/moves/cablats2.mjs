// Пуловеры и тяги на блоке: прямые руки, одна рука, скамья перед стойкой, сиденье с упором, повороты корпуса, резиновая лента.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, cm } from './lib/body.mjs';
import { inclineGear, onBench, sit, stand } from './lib/base.mjs';
import { shortest, vEnd, wheelOf } from './lib/cable.mjs';
import { onWaist } from './lib/cablecurls-hold.mjs';
import { toThighs } from './lib/elbow.mjs';
import { OVER } from './lib/hang.mjs';
import { oneArm as armSide } from './lib/raises-one.mjs';
import { strip } from './lib/rotators-band.mjs';
import { axisOf, curve, press, row, trunk } from './lib/row.mjs';
import { bent, rests } from './lib/still-rows.mjs';
import { Girdle, shrug } from './lib/traps-shrug.mjs';
import { LATS, MAT, R, fromTop, halfKneel, held, onColumn, onLeg, right, toWheel } from './lib/cablats1.mjs';
import { LOW, PRONE, SEAT, STRAIGHT, against, arcDown, atLow, barOn, endAt, fromFar, oneRow, prone } from './lib/cablats2.mjs';
import { bandFace, trunkTurn } from './lib/cablats2-more.mjs';

const REAR = { ...LATS, rhomboids: 0.65, trapezius_middle: 0.65, deltoid_posterior: 0.6 };

export const moves = {
  // Широкий гриф, корпус наклонён: прямые руки ведут его по дуге от уровня глаз к бёдрам
  'n801': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, R, 24)), { feet: { x: 0.125, z: 0, yaw: 8 }, hip: 0.855, lean: 30, spine: [0, 0, -1, -1, 0], neck: [-6, -6, -6] }, log);
    return arcDown(b, log, { C: { kind: 'column', z: 1.02, pulley: 1.98, hold: 'bar', r: R, width: 1.06 }, from: 106, to: -19, side: [-0.39, -0.39], bend: [19, 18], half: 0.4, elevation: [4, -4], near: toThighs(b, log, 0.1, 1) });
  },

  // Стопы на шаг одна от другой, корпус наклонён почти наполовину: канат идёт из-над головы вдоль тела к бёдрам
  'n614': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, R, 6)), { feet: { r: { x: 0.11, z: -0.18, yaw: 14 }, l: { x: 0.11, z: 0.14, yaw: 6 } }, hip: 0.785, lean: 47, spine: [0, 0, -1, -1, 0], neck: [-8, -8, -8] }, log);
    return arcDown(b, log, { C: { kind: 'column', z: 1.2, pulley: 1.98, hold: 'rope', r: R }, from: 114, to: -14, side: [0.07, -0.17], bend: [20, 18], twist: [-8, -20], wrist: 0, elevation: [8, -4], rhythm: fromFar({ up: 1.9, down: 2.4 }) });
  },

  // Боком к верхнему блоку, прямая рука опускается из растяжения к бедру; корпус не наклоняется и не поворачивается
  'n1461': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, R, 10)), { feet: { x: 0.14, z: 0, yaw: 10 }, hip: 0.872, lean: 2, spine: 0, neck: [-1, -1, 0] }, log);
    onWaist(b, log);
    const way = (u) => { const a = rad(lerp(122, 9, u)), f = rad(lerp(10, 6, u)); return V(-Math.sin(a) * Math.cos(f), -Math.cos(a), Math.sin(a) * Math.sin(f)); };
    return armSide(b, log, {
      post: { at: [-1.2, 0.1], turn: 90, pulley: 1.98, r: R, side: 'r', picked: 4 }, rhythm: fromFar({ up: 1.7 }), protraction: [2, -4], elevation: [16, -6], begin: -60,
      arm: (u) => ({ d: way(u), bend: lerp(13, 11, u), axis: V(lerp(0.1, 0, u), lerp(0.1, 0, u), -1), pole: V(-0.25, -0.3, -1) }),
      levels: right(STRAIGHT),
    });
  },

  // Лёжа на наклонной скамье головой к стойке: гриф идёт по полукругу от бёдер за голову и обратно
  'n116': (fig, log) => {
    const bench = { top: 0.42, width: 0.27, thick: 0.07, tilt: 36, back: 0.88, seat: 0.36, rise: 4 };
    const b = onBench(new Body(fig, held(fig, log, R, 10)), { bench, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.018 }, spine: [-1, -1, 0, 0, 0], feet: { x: 0.2, z: 0.82, yaw: 12 } }, log);
    return arcDown(b, log, {
      C: { kind: 'column', z: -1.08, pulley: 1.98, face: 1, hold: 'bar', r: R, width: 0.56 }, from: 216, to: 65, side: [-0.06, -0.06], bend: [20, 18], half: 0.2, elevation: [10, -4], protraction: [0, 0],
      rhythm: fromTop({ up: 2.0, top: 1.0, down: 2.4, touch: 0.35 }), gear: [{ ...inclineGear(b, bench), kind: 'curlincline' }], near: toThighs(b, log, 0.15, 1),
    });
  },

  // Грудью на наклонной скамье лицом к стойке: канат идёт по дуге от вытянутых рук вниз, перед краем скамьи
  'n1406': (fig, log) => {
    const b = new Body(fig, held(fig, log, R, 6)), P = prone(b, log, { ...PRONE, tilt: 42, top: 0.35 }, { over: 0.07, feet: { x: 0.33, yaw: 14, heel: 50, knee: 5 }, neck: [-7, -7, -7] });
    return arcDown(b, log, { C: { kind: 'column', z: 1.66, pulley: 1.98, hold: 'rope', r: R }, from: 113, to: 4, side: [0.07, -0.1], bend: [20, 18], twist: [-8, -20], wrist: 0, elevation: [8, -4], gear: [P.gear] });
  },

  // Грудью на наклонной скамье лицом к нижнему ролику: гриф идёт к верху груди, перед краем скамьи
  'n1174': (fig, log) => {
    const b = new Body(fig, held(fig, log, R, 5)), P = prone(b, log, { ...PRONE, tilt: 42, top: 0.34 }, { over: 0.1, feet: { x: 0.33, yaw: 14, heel: 50, knee: 5 } }), half = 0.29;
    const C = { kind: 'column', z: P.edge.z + 1.05, pulley: 0.35, hold: 'bar', r: R, width: 0.78 }, c = P.edge.clone().addScaledVector(P.d, 0.075).addScaledVector(P.n, -0.16), near = V(-half, c.y, c.z), gear = barOn(C, b);
    const sh = b.joint('upper_arm_r'), out = toWheel(wheelOf(C), V(0, sh.y, sh.z));
    return row(b, log, {
      far: V(-half, sh.y, sh.z).addScaledVector(out, 0.55), out, path: (v, far) => ({ p: curve(far, far.clone().lerp(near, 0.5).add(V(0, -0.02, 0)), near, v), axis: OVER }), twist: -80,
      pole: [V(-1, 0.2, 0), V(-1, 0.5, -0.5)], protraction: [14, -14], elevation: [2, -3], rhythm: fromTop(), levels: REAR, grips: 'r', gear: (frames) => [gear(frames), P.gear],
    });
  },

  // Стоя в наклоне, левая ладонь на бедре: рукоять нижнего блока идёт к поясу
  'n1177': (fig, log) => {
    const b = bent(new Body(fig, held(fig, log, R, 10)), log, { feet: { r: { x: 0.13, z: -0.2, yaw: 14 }, l: { x: 0.12, z: 0.16, yaw: 6 } }, hip: 0.79, lean: 47, neck: [-8, -8, -8], share: 0.06 }), S = onColumn({ z: 1.3, pulley: 0.3, r: R });
    rests(b, log);
    return oneRow(b, log, {
      S, near: (sh) => endAt(S.wheel, sh, V(-0.16, -0.42, -0.9), -12), turn: [55, 92],
      pole: [V(-0.4, 0.5, -1), V(-0.3, 0.6, -1)], levels: { ...right(LATS), lower_back: 0.4 },
    });
  },

  // Широкая стойка у нижнего блока: в начале плечо впереди и ладонь вниз, у пояса ладонь вверх
  'n662': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, R, 14)), { feet: { x: 0.27, z: 0, yaw: 22 }, hip: 0.8, lean: 13, spine: [0, 0, -1, -1, 0], neck: [-3, -3, -3], load: [[0.08, V(-0.1, 0.9, 0.4)]] }, log);
    onWaist(b, log);
    return oneRow(b, log, {
      S: onColumn({ z: 1.02, pulley: 0.35, r: R }), near: (sh, T) => T.point(0.62).addScaledVector(T.front, 0.13).setX(sh.x - 0.03), turn: [10, 168], lim: { supination: [-175, 30] }, twist: -80,
      pole: [V(-0.7, -0.6, -0.4), V(-0.15, -0.5, -1)], protraction: [20, -16], rhythm: fromTop({ up: 1.5, top: 0.7, down: 2.2 }), levels: right({ ...LATS, biceps_brachii_long: 0.6, biceps_brachii_short: 0.6 }),
    });
  },

  // На правом колене: вместе с тягой верх корпуса поворачивается от блока к рабочей руке, левая ладонь на колене
  'n1664': (fig, log) => {
    const b = new Body(fig, held(fig, log, R, 10));
    halfKneel(b, log, { lean: 12, neck: -3 })();
    const turn = [[3, -2], [5, -3], [6, -4], [6, -4], [3, -2]], pose = (u) => { b.spine.rotation = turn.map(([a, z]) => lerp(a, z, u)); b.spine.side_bend = lerp(1.6, -0.3, u); b.neck.rotation = lerp(-5, 4, u); b.neck.side_bend = lerp(-2, 0, u); };
    pose(0.5);
    const hand = onLeg(b, 0.92, log, { n: V(0.1, 1, 0.1), dir: V(-0.15, -0.25, 1), up: 0.06, wrist: -20 });
    return oneRow(b, log, {
      S: onColumn({ z: 1.18, pulley: 0.35, r: R }), near: (sh, T) => V(sh.x - 0.02, T.point(0.62).y, sh.z + 0.1), turn: [40, 92], body: (u) => { pose(u); hand(30); },
      pole: [V(-0.6, -0.6, -0.4), V(-0.3, -0.4, -1)], rhythm: fromTop({ up: 1.5, top: 0.5, down: 2.2 }), levels: { ...right(LATS), obliques: 0.5, abs: 0.4 }, gear: [{ ...MAT, length: 1.36, z: -0.165 }],
    });
  },

  // Выше обычного: между сиденьем и тазом платформа. Корпус стоит прямо, рукоять идёт к животу
  'n259': (fig, log) => {
    const high = 0.12, C = { ...LOW, hold: 'v', half: 0.062 }, seat = { ...SEAT, plate: [0.215, 0.745, 62] }, b = atLow(new Body(fig, held(fig, log, R, 6)), log, { top: SEAT.top + high, lean: 1, spine: [0, 0, -1, -2, -1], neck: 0, seat: [-0.25, 0.04], plate: seat.plate }), wheel = wheelOf(C);
    const end = against(b, 0.66, 0.042), near = V(-C.half, end.y, end.z), sh = b.joint('upper_arm_r'), axis = (p) => { const d = toWheel(wheel, V(0, p.y, p.z)); return V(0, -d.z, d.y).addScaledVector(d, -0.12).normalize(); };
    return row(b, log, {
      far: V(-C.half, sh.y - 0.24, sh.z + 0.52), out: V(0, -0.4, 1).normalize(), path: (v, far) => { const p = curve(far, far.clone().lerp(near, 0.5).add(V(0, 0.01, 0)), near, v); return { p, axis: axis(p) }; }, twist: 0,
      pole: [V(-0.4, -1, 0), V(-0.35, -0.6, -1)], protraction: [14, -16], elevation: [2, -4], rhythm: fromTop({ top: 1.0, down: 2.2 }), levels: LATS, grips: 'r',
      gear: (frames) => [{ ...C, rope: shortest(C, frames.map((f) => vEnd(C, b.hand('r', f.world)))) }, seat, { kind: 'cabriser', base: SEAT.top, high, width: 0.38, length: 0.34, z: -0.115 }],
    });
  },

  // Сидя у нижнего блока, руки прямые: рукоять двигают только лопатки
  'n1088': (fig, log) => {
    const b = new Girdle(fig, held(fig, log, R, 10)), C = { ...LOW, hold: 'bar', width: 0.56 }, half = 0.2, wheel = wheelOf(C), low = { protraction: 24, elevation: 2, upward: 0 }, high = { protraction: -22, elevation: -4, upward: 0 }, gear = barOn(C, b);
    b.girdle(low, high, 0.5);
    atLow(b, log, { lean: 0 });
    const s0 = b.joint('upper_arm_r'), along = (h) => { const d = toWheel(wheel, V(0, h.shoulder.y, h.shoulder.z)), v = h.hold.clone().sub(h.shoulder); return (v.y * d.z - v.z * d.y) * 1000; };
    return shrug(b, log, {
      low, high, start: toWheel(wheel, V(0, s0.y, s0.z)), axis: () => OVER, pole: V(-1, -0.6, 0), where: (h) => [(h.hold.x + half) * 1000, along(h)], track: (_, h) => ({ at: { r: V(-half, h.hold.y, h.hold.z) } }), grips: 'r',
      rhythm: tempo([{ id: 'top', dur: 1.0 }, { id: 'down', dur: 1.5 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.1 }]), levels: { trapezius_middle: 1, rhomboids: 1, trapezius_lower: 0.7, deltoid_posterior: 0.3, forearm: 0.25 }, gear: (frames) => [gear(frames), SEAT],
    });
  },

  // Спина у почти отвесной спинки лицом к стойке: долгое растяжение, медленная тяга к нижним рёбрам
  'n1404': (fig, log) => {
    const bench = { top: 0.42, width: 0.27, thick: 0.07, tilt: 80, back: 0.8, seat: 0.36, rise: 4 };
    const b = onBench(new Body(fig, held(fig, log, R, 10)), { bench, sink: { hips: 0.01, back: 0.004, head: 0.004, seat: 0.008 }, spine: [-1, -1, 0, 0, 0], head: 0, feet: { x: 0.2, z: 0.5, yaw: 12 } }, log);
    const pose = (u) => { b.spine.rotation = [0.7, 1.4, 2, 2, 1.4].map((v) => lerp(v, -v * 0.15, u)); b.neck.rotation = lerp(-2.5, 0, u); };
    pose(0.5);
    const hand = onLeg(b, 0.42, log), S = onColumn({ z: 1.26, pulley: 1.25, r: R });
    return oneRow(b, log, {
      S, near: (sh) => endAt(S.wheel, sh, V(-0.24, -0.78, -0.62), -10), turn: [30, 90], body: (u) => { pose(u); hand(30); },
      pole: [V(-0.9, -0.8, 0), V(-0.35, -1, -0.5)], protraction: [18, -14], elevation: [8, -8], rhythm: fromTop({ up: 2.0, top: 0.5, down: 2.8, touch: 1.2 }), gear: [{ ...inclineGear(b, bench), kind: 'curlseat' }],
    });
  },

  // Грудь прижата к подушке, трос идёт сверху: рукоять опускается к плечу, корпус помочь не может
  'n1456': (fig, log) => {
    const b = new Body(fig, held(fig, log, R, 10)), G = { kind: 'cabchest', seat: 0.47, pad: [0, 0, 0] };
    sit(b, { top: G.seat, z: 0, lean: 6, spine: [0, 0, 0, -1, -1], neck: [0, 0, 0], feet: { x: 0.22, z: 0.27, yaw: 16 }, seat: [-0.2, 0.12] }, log);
    const T = axisOf(b), yp = T.s.y - 0.17, chest = b.surface(b.patch('chest', /^(spine|clavicle|pelvis)/, (p, n) => n[2] > 0.3 && Math.abs(p[0]) < 0.11));
    let front = -Infinity; for (let i = 0; i < chest.length; i += 3) if (Math.abs(chest[i + 1] - yp) < 0.12) front = Math.max(front, chest[i + 2]);
    G.pad = [round(yp), round(front - 0.012), 0.26];
    log(`подушка ${G.pad.map(cm).join(' ')}`);
    onLeg(b, 0.5, log);
    const S = onColumn({ z: 1.36, pulley: 1.98, r: R });
    return oneRow(b, log, {
      S, near: (sh) => endAt(S.wheel, sh, V(-0.34, -0.84, -0.42), -8), turn: [20, 85], tilt: 0.15, twist: 0, straight: 13, pole: [V(-1, -0.6, 0.05), V(-0.4, -1, -0.5)], protraction: [12, -16], elevation: [8, -8], rhythm: fromTop({ up: 1.4 }), gear: [G],
    });
  },

  // Сидя на полу, лента огибает стопы: кулаки идут к нижним рёбрам, корпус не отклоняется
  'n1655': (fig, log) => {
    const b = new Body(fig, held(fig, log, 0.012, 6)), M = { ...MAT, z: 0.36, length: 1.6 }, tip = 78, feet = { x: 0.1, z: 0.865, y: 0.06, yaw: 4, tip }, foot = b.patch('foot', /^(foot|toes)_r/);
    for (let i = 0; i < 4; i++) { sit(b, { top: M.thick, z: 0, lean: -4, spine: [2, 1, -1, -2, 0], neck: 1, feet, seat: [-0.25, 0.25], sink: 0.008 }, i > 2 ? log : null); feet.y -= b.gap(foot, Y, M.thick - 0.003); }
    b.steps(feet);
    const t = rad(tip), n = V(0, -Math.cos(t), Math.sin(t)), len = V(0, Math.sin(t), Math.cos(t)), A = b.joint('foot_r'), S = b.surface(foot);
    let sole = -Infinity; for (let i = 0; i < S.length; i += 3) sole = Math.max(sole, V(S[i], S[i + 1], S[i + 2]).sub(A).dot(n));
    const mid = A.clone().addScaledVector(len, 0.075).addScaledVector(n, sole + 0.004), stop = (x) => ({ at: [round(x), round(mid.y), round(mid.z)], half: 0.052 }), over = [{ fist: 'r' }, stop(A.x), stop(-A.x), { fist: 'l' }];
    const T = axisOf(b), c = T.point(0.54), near = V(-0.215, c.y, c.z + 0.1), sh = b.joint('upper_arm_r');
    return row(b, log, {
      far: V(-0.17, sh.y - 0.24, sh.z + 0.52), out: V(0, -0.42, 1).normalize(), path: (v, far) => ({ p: curve(far, far.clone().lerp(near, 0.5), near, v), axis: V(0, -1, -0.36).normalize() }), twist: 0,
      pole: [V(-0.4, -1, 0), V(-0.3, -0.5, -1)], protraction: [14, -16], elevation: [2, -4], rhythm: fromTop(), levels: LATS, grips: 'r',
      gear: (frames, tracks) => [M, strip(frames, tracks, { over, width: 0.045, thick: 0.0045, tight: 1.05 }, log)],
    });
  },

  // Петля закреплена на уровне лица: кулаки идут к вискам, локти высоко и в стороны
  'n1466': (fig, log) => bandFace(fig, log, {
    feet: { x: 0.14, z: 0, yaw: 10 }, levels: { deltoid_posterior: 1, trapezius_middle: 0.7, rhomboids: 0.7, trapezius_lower: 0.5, infraspinatus: 0.6, teres_minor: 0.6 },
  }),

  // Сидя боком к блоку: прямые руки держат рукоять перед грудью и двигаются только вместе с корпусом
  'n1052': (fig, log) => trunkTurn(fig, log, { levels: { obliques: 1, transversus_abdominis: 0.5, rectus_abdominis: 0.4, lower_back: 0.4 } }),
};
