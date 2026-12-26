// Неподвижные картинки: рывки, взятия, толчки, трастеры, гири, камень Атласа.
import { Body, BELL, FLAT, OVER, SIDES, V, against, bellGrip, bellOn, cm, crouch, flipTrack, hold, loose, mid, rack, split, onBall, stance, straight, toPoint } from './lib/still-lifts.mjs';
import { round, tempo } from './lib/kit.mjs';
import { KNURL } from './lib/elbow.mjs';
import { flipQ } from './lib/body.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { gripFor } from './lib/grip.mjs';
import { pull } from './lib/hinge-bar.mjs';
import { frameAt, freeze } from './lib/still.mjs';
import { moves as hinges } from './hinge.mjs';

const QUADS = { rectus_femoris: 1, vastus_lateralis: 1, vastus_medialis: 1, vastus_intermedius: 1 };
const SHOULDERS = { deltoid_anterior: 1, deltoid_lateral: 0.75, triceps: 0.65, trapezius_upper: 0.4, serratus_anterior: 0.35 };
const CATCH = { ...QUADS, gluteus_maximus: 0.8, hamstring: 0.4, trapezius: 0.6, front_deltoids: 0.6, erector_spinae: 0.5 };
const PULL = { gluteus_maximus: 1, hamstring: 1, trapezius_upper: 1, calves: 0.7, quadriceps: 0.7, erector_spinae: 0.7, forearm: 0.4 };
const barbell = (...plates) => ({ kind: 'barbell', plates }), share = (kg) => kg / 72;
const barAt = (p) => ({ bar: [round(p.y), round(p.z)] });

/** Штанга на прямых руках над серединой стоп. */
function overhead(fig, log, { feet, knee, lean, neck, half, plates, kg, slant = 12, spine = FLAT, girdle = [2, 8], levels, pole = V(-1, 0, 0.1), wrist = -16, dz = 0, over = 0 }) {
  const b = new Body(fig, { slant });
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: girdle[0], elevation: girdle[1] });
  let p = V(0, 1.8, b.arch(feet));
  return hold(b, log, {
    steps: (i) => { crouch(b, { feet, knee, lean, spine, neck, load: [[share(kg), p]], over }); p = straight(b, 'r', { x: half, z: b.arch(feet) + dz, first: !i, pole, wrist }, i > 3 ? log : null).setX(0); return barAt(p); },
    levels, gear: [barbell(...plates)],
  });
}
/** Штанга на груди в хвате для взятия. */
function racked(fig, log, { feet, knee, lean, neck, plates, kg, levels, over = 0, ...how }) {
  const b = new Body(fig);
  b.hipsAt(V(0, 0.87, 0));
  const bar = rack(b, how, log);
  return hold(b, log, { steps: () => { crouch(b, { feet, knee, lean, neck, load: [[share(kg), bar()]], over }); return barAt(bar()); }, levels, gear: [barbell(...plates)] });
}
/** Ножницы: левая нога впереди. */
const LUNGE = { l: { x: 0.11, z: 0.36, yaw: 6 }, r: { x: 0.12, z: -0.5, yaw: 4, heel: 48 } };

/** Гиря (или две) в прямых или согнутых руках. arms(b, i) ставит руки и возвращает [[сторона, bellOn-настройки], …]. */
function bells(fig, log, { kg = 16, slant = 28, feet, knee, lean, neck, spine = FLAT, two = false, over = 0, arm, on = {}, free, levels, pelvis, turn = 0 }) {
  const b = new Body(fig, bellGrip(fig, slant)), sides = two ? SIDES : ['r'];
  if (turn) b.spine = { rotation: turn };
  let at = V(-0.15, 1.3, b.arch(feet) + 0.1), bell;
  const f = share(kg);
  return hold(b, log, {
    steps: (i) => {
      const last = i > 3 ? log : null;
      crouch(b, { feet, knee, lean, spine, neck, load: two ? [[2 * f, at.clone().setX(0)]] : [[f, at]], over });
      arm(b, !i, last, two);
      if (!two) (free ?? ((o) => loose(o, 'l')))(b, !i, last);
      bell = bellOn(b, 'r', kg, on, last); at = bell.centre;
      return two ? { bell: bell.track, bellL: flipTrack(bell.track) } : { bell: bell.track };
    },
    levels, gear: sides.map((s) => ({ kind: 'stillbell', kg, track: s === 'r' ? 'bell' : 'bellL' })),
  });
}
/** Свободная рука отведена в сторону для равновесия. */
const aside = (up = 45, fore = 0.35, bend = 20) => (b) => { loose(b, 'l'); const a = up * Math.PI / 180, u = V(Math.sin(a), -Math.cos(a), fore).normalize(); b.aim('l', { u, m: V(0, 0.2, 1), bend }); };
/** Гиря на груди: предплечье почти отвесно, кисть у ключицы, локоть у рёбер. */
const RACKED = { from: V(0, -0.075, 0), axis: V(0.45, -0.42, 0.75).normalize(), pole: V(-0.35, -1, 0.05), wrist: -4 };
const inRack = (dx = 0.135, dy = 0.045, dz = 0.17, more = {}) => (b, first, log, two) => { const S = mid(b); Object.assign(b.arm.r, { protraction: 8, elevation: -4 }); toPoint(b, 'r', { ...RACKED, ...more, p: V(-dx, S.y + dy, S.z + dz), first, mirror: two }, log); };
/** Гиря над головой: ладонь вперёд и чуть внутрь. */
const lifted = (x, dz, more = {}) => (b, first, log, two) => { Object.assign(b.arm.r, { protraction: 2, elevation: 10 }); return straight(b, 'r', { x, z: mid(b).z + dz, axis: V(-0.75, 0.17, 0.55).normalize(), pole: V(-1, 0, 0.1), wrist: -4, first, mirror: two, ...more }, log); };

/** Взятие и другие тяги: одна поза из расчёта тяги. */
const hangFrom = (fig, log, set, i, gear) => { const res = pull(new Body(fig, { slant: 10 }), () => {}, { rhythm: hangRhythm, ...set }); return freeze(res, frameAt(res, i), gear ? { gear: gear(res) } : {}); };
const hangRhythm = tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }]);
const POLE = [V(-0.55, 0, -0.85), V(-0.45, 0, -0.9)];

export const moves = {
  // ---------- штанга ----------
  // Рывок: глубокий сед, широкий хват, гриф над затылком
  's1301': (fig, log) => overhead(fig, log, { feet: stance({ x: 0.2, yaw: 24, knee: 30 }), knee: 122, lean: 30, neck: [-6, -6, -3], half: 0.43, slant: 20, plates: [20], kg: 60, pole: V(-0.4, -0.9, -0.3), levels: CATCH }),
  // Силовой рывок: приём в полуприседе
  's556': (fig, log) => overhead(fig, log, { feet: stance({ x: 0.21, yaw: 20, knee: 24 }), knee: 58, lean: 18, neck: [-4, -4, -2], half: 0.43, slant: 20, plates: [15], kg: 50, pole: V(-0.4, -0.9, -0.3), levels: { ...CATCH, trapezius: 1, front_deltoids: 0.8 } }),
  // Взятие и толчок: штанга зафиксирована над головой, стопы на одной линии
  's1300': (fig, log) => overhead(fig, log, { feet: { x: 0.13, z: 0, yaw: 10 }, knee: 6, lean: 1, neck: [2, 1, 0], half: 0.29, plates: [25, 15], kg: 90, levels: { ...SHOULDERS, quadriceps: 0.6, gluteus_maximus: 0.6 } }),
  // Толчок в ножницы
  's736': (fig, log) => {
    const b = new Body(fig, { slant: 12 });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 2, elevation: 8 });
    return hold(b, log, {
      steps: (i) => { split(b, { feet: LUNGE, hips: V(0, 0.7, -0.02), lean: 1, neck: [2, 1, 0] }, i > 3 ? log : null); return barAt(straight(b, 'r', { x: 0.3, z: b.joint('upper_arm_r').z + 0.0, first: !i }, i > 3 ? log : null)); },
      levels: { ...QUADS, gluteus_maximus: 0.8, ...SHOULDERS, deltoid_anterior: 0.9 }, gear: [barbell(20)],
    });
  },
  // Рывок: подрыв — ноги и корпус выпрямлены, пятки оторвались от пола, гриф у низа живота
  's722': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), feet = stance({ x: 0.13, yaw: 14, heel: 40 });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -4, elevation: 16 });
    let p = V(0, 0.95, 0.15);
    return hold(b, log, {
      steps: (i) => { crouch(b, { feet, knee: 9, lean: -7, neck: [-1, -1, 0], load: [[share(60), p]], over: 0.05 }); p = straight(b, 'r', { x: 0.42, z: against(b, i ? p.y : 0.93), up: false, pole: V(-0.7, 0, -0.7), wrist: 0, first: !i }, i > 3 ? log : null); return barAt(p); },
      rounds: 7, levels: PULL, gear: [barbell(20)],
    });
  },
  // Силовое взятие: гриф принят на грудь в четверть приседа
  's552': (fig, log) => racked(fig, log, { feet: stance({ x: 0.19, yaw: 18, knee: 22 }), knee: 52, lean: 8, neck: [-3, -3, -2], plates: [20], kg: 60, levels: { ...CATCH, trapezius: 1 } }),
  // Трастер: низ фронтального приседа с грифом на груди
  's1048': (fig, log) => racked(fig, log, { feet: stance({ x: 0.2, yaw: 24, knee: 30 }), knee: 126, lean: 17, neck: [-5, -5, -3], plates: [10], kg: 40, levels: { ...QUADS, gluteus_maximus: 0.8, front_deltoids: 1, triceps: 0.5 }, over: 0.01 }),
  // Взятие и жим: гриф проходит макушку, ноги прямые, стопы на полу
  's168': (fig, log) => pressing(fig, log, { feet: { x: 0.14, z: 0, yaw: 10 }, knee: 6, high: 0.24, fore: 0.1, back: -4, plates: [10], kg: 40, levels: { ...SHOULDERS, trapezius_upper: 0.6, abs: 0.4 } }),
  // Жимовой швунг: ноги вытолкнули гриф, пятки оторвались
  's1295': (fig, log) => pressing(fig, log, { feet: stance({ x: 0.14, yaw: 10, heel: 24 }), knee: 8, high: 0.42, fore: 0.05, back: -2, plates: [15], kg: 50, over: 0.05, levels: { ...SHOULDERS, quadriceps: 0.9, gluteus_maximus: 0.7, calves: 0.7 } }),
  // Взятие с виса: исходное положение — гриф у середины бёдер, корпус чуть наклонён
  's315': (fig, log) => hangFrom(fig, log, {
    spine: FLAT, neck: [[-9, 0], [-9, 0], [-6, 0]], girdle: [[8, 0], [-2, -3]], pole: POLE, feet: { x: 0.12, z: 0, yaw: 10 }, half: 0.27, path: (s) => ({ knee: 30 - 24 * s, lean: 36 - 36 * s }),
    share: 0.8, over: [0.01, 0.03], line: [0.03, 0.05], levels: { ...PULL, trapezius_upper: 0.7 }, gear: () => [barbell(15)],
  }, 'low'),
  // Становая с цепями: гриф у коленей, часть цепи ещё лежит на полу
  's194': (fig, log) => { const res = hinges.deadlift(fig, () => {}), i = frameAt(res, 0.4), [y, z] = res.extra.bar[i]; log(`гриф ${y} ${z}`); return freeze(res, i, { gear: [barbell(25), { kind: 'stillchains', y, z, x: [0.8], r: 0.025 }] }); },
  // Тяга с плинтов: блины на тумбах, резина тянет гриф к полу
  's580': (fig, log) => hangFrom(fig, log, {
    spine: FLAT, neck: [[-8, 0], [-8, 0], [-6, 0]], girdle: [[10, 0], [-4, -3]], pole: POLE, feet: { x: 0.11, z: 0, yaw: 9 }, half: 0.245, path: (s) => ({ knee: 34 - 30 * s, lean: 56 - 56 * s }),
    share: 1, over: [0.02, 0.04], line: [0.04, 0.05], levels: { lower_back: 1, gluteus_maximus: 1, hamstring: 0.9, quadriceps: 0.5, trapezius: 0.6, forearm: 0.4 }, gear: () => [barbell(25)],
  }, 'low', (res) => { const [y, z] = res.extra.bar[frameAt(res, 'low')]; log(`гриф на ${y}, плинты ${(y - 0.225).toFixed(3)}`); return [barbell(25), { kind: 'stillplinths', y, z, disc: 0.225, x: 0.86, band: 0.5 }]; }),

  // ---------- гири ----------
  's492': (fig, log) => bells(fig, log, { feet: stance({ x: 0.15, yaw: 14 }), knee: 7, lean: -1, neck: 0, arm: inRack(), levels: { gluteus_maximus: 1, hamstring: 1, trapezius: 0.6, 'deltoid_anterior@r': 0.6, 'biceps@r': 0.5, lower_back: 0.6 } }),
  's498': (fig, log) => bells(fig, log, { feet: stance({ x: 0.15, yaw: 14, heel: 22 }), knee: 8, lean: -1, neck: [-2, -2, 0], over: 0.05, free: aside(25, 0.1, 22), arm: (b, first, l) => { const S = mid(b); Object.assign(b.arm.r, { protraction: 4, elevation: 4 }); toPoint(b, 'r', { p: V(-0.35, S.y + 0.3, S.z + 0.06), axis: V(-0.75, 0.3, 0.55).normalize(), pole: V(-0.6, -1, 0.3), wrist: -4, first, mirror: false }, l); }, levels: { ...one(SHOULDERS), quadriceps: 0.8, calves: 0.7, gluteus_maximus: 0.5 } }),
  's495': (fig, log) => bells(fig, log, { feet: stance({ x: 0.18, yaw: 18, knee: 22 }), knee: 58, lean: 10, neck: [-3, -3, 0], free: aside(50, 0.2, 18), arm: lifted(0.2, 0.0), levels: { ...one(SHOULDERS), quadriceps: 1, calves: 0.5, gluteus_maximus: 0.6 } }),
  's507': (fig, log) => bells(fig, log, { feet: stance({ x: 0.21, yaw: 26, knee: 32 }), knee: 122, lean: 26, neck: [-6, -6, -3], free: aside(78, 0.5, 14), arm: lifted(0.24, -0.06), levels: { ...QUADS, gluteus_maximus: 0.8, ...one(SHOULDERS), erector_spinae: 0.5 } }),
  's500': (fig, log) => bells(fig, log, { feet: stance({ x: 0.17, yaw: 16, heel: 14 }), knee: 9, lean: -3, neck: 0, over: 0.03, free: aside(28, -0.35, 24), turn: 2, on: { hang: V(0, -0.15, 1) }, arm: (b, first, l) => { const S = mid(b); Object.assign(b.arm.r, { protraction: -6, elevation: 8 }); toPoint(b, 'r', { p: V(-0.27, S.y - 0.02, S.z + 0.27), axis: V(-1, 0.1, 0.25).normalize(), pole: V(-1, 0.35, -0.3), wrist: 0, first, mirror: false }, l); }, levels: { gluteus_maximus: 1, hamstring: 1, 'deltoid_lateral@r': 1, 'deltoid_anterior@r': 0.7, trapezius_upper: 0.9, lower_back: 0.6, calves: 0.5 } }),
  's503': (fig, log) => bells(fig, log, { slant: 10, feet: stance({ x: 0.22, yaw: 22, knee: 26 }), knee: 5, lean: -3, neck: 0, free: aside(30, -0.45, 20), turn: 3, on: { hang: V(0, -0.1, 1) }, arm: (b, first, l) => { const S = b.joint('upper_arm_r'), d = V(0.09, -0.05, 1).normalize(); Object.assign(b.arm.r, { protraction: 14, elevation: 0 }); toPoint(b, 'r', { p: S.clone().addScaledVector(d, 0.59), axis: V(-1, -0.1, 0).normalize(), pole: V(-1, -0.6, 0), wrist: 0, from: V(0, 0, -0.09), first, mirror: false }, l); }, levels: { gluteus_maximus: 1, hamstring: 1, lower_back: 0.7, 'deltoid_anterior@r': 0.5, 'forearm@r': 0.5, abs: 0.4 } }),
  's297': (fig, log) => bells(fig, log, { two: true, feet: stance({ x: 0.22, yaw: 27, knee: 34 }), knee: 124, lean: 18, neck: [-5, -5, -3], arm: inRack(0.13, 0.03, 0.18), levels: { ...QUADS, gluteus_maximus: 0.8, adductor_magnus: 0.4, abs: 0.4 } }),
  's388': (fig, log) => bells(fig, log, { two: true, kg: 12, feet: stance({ x: 0.2, yaw: 20, knee: 24 }), knee: 38, lean: 7, neck: [-3, -3, 0], arm: (b, first, l) => { const S = mid(b); for (const s of SIDES) Object.assign(b.arm[s], { protraction: 4, elevation: 5 }); toPoint(b, 'r', { p: V(-0.35, S.y + 0.33, S.z + 0.05), axis: V(-0.75, 0.3, 0.55).normalize(), pole: V(-0.6, -1, 0.3), wrist: -4, first }, l); }, levels: { ...QUADS, gluteus_maximus: 0.7, front_deltoids: 1, triceps: 0.8 } }),

  // ---------- гантели, камень ----------
  // Взятие гантелей: приём в полуприседе, гантели задней головой на плечах, локти вперёд
  's225': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 10), slant: 10 }), feet = stance({ x: 0.19, yaw: 18, knee: 22 });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: 4 });
    let p = V(0, 1.3, 0.15);
    return hold(b, log, {
      steps: (i) => { crouch(b, { feet, knee: 62, lean: 12, neck: [-4, -4, -2], load: [[share(32), p]] }); const S = mid(b); p = toPoint(b, 'r', { p: V(-0.185, S.y + 0.09, S.z + 0.145), axis: V(0.05, -0.2, 1).normalize(), pole: V(-0.3, -0.75, 0.9), wrist: -6, first: !i }, i > 3 ? log : null).setX(0); return {}; },
      levels: { ...CATCH, trapezius: 0.8 }, grips: 'r', gear: (f) => [{ kind: 'dumbbells', kg: 16, r: KNURL, spin: b.upright('r', f[0].world) }],
    });
  },
  // Рывок гантели: подсед под гантель, рука прямая
  's1586': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 12), slant: 12 }), feet = stance({ x: 0.2, yaw: 20, knee: 25 });
    let p = V(-0.2, 1.7, 0.05);
    return hold(b, log, {
      steps: (i) => { crouch(b, { feet, knee: 84, lean: 22, neck: [-5, -5, -3], load: [[share(20), p]] }); aside(38, 0.45, 26)(b); p = lifted(0.24, -0.04, { axis: V(-0.85, 0, 0.5).normalize(), wrist: -10 })(b, !i, i > 3 ? log : null, false); return {}; },
      levels: { ...one(SHOULDERS), ...QUADS, gluteus_maximus: 1, hamstring: 0.8, erector_spinae: 0.5 }, grips: 'r', gear: (f) => [{ kind: 'dumbbells', kg: 20, r: KNURL, only: 'r', spin: b.upright('r', f[0].world) }],
    });
  },
  // Камень прижат к груди: руки обхватывают его снизу и с боков, корпус отклонён назад, ноги дожимают
  's28': (fig, log) => {
    const b = new Body(fig), R = 0.185, H = openHand(fig, { spread: 5, curl: [15, 14, 10], thumb: null }), feet = stance({ x: 0.19, yaw: 20, knee: 24 });
    dress(b, H);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 22, elevation: -2 });
    let c = V(0, 1.1, 0.3);
    const n = V(-0.72, -0.5, 0.48), f = V(0.62, -0.25, 0.75), pole = V(-1, -0.25, -0.1);
    return hold(b, log, {
      steps: (i) => {
        crouch(b, { feet, knee: 38, lean: -6, spine: [0, 1, 2, 3, 3], neck: [2, 2, 0], load: [[share(70), c]] });
        const S = mid(b), P = b.surface(b.patch('belly', /^(pelvis|spine|thigh)/));
        c = V(0, S.y - 0.2, S.z + 0.5);
        for (let k = 0; k < 40; k++) { let m = 1; for (let e = 0; e < P.length; e += 3) m = Math.min(m, Math.hypot(P[e] - c.x, P[e + 1] - c.y, P[e + 2] - c.z)); c.z -= m - R + 0.002; }
        const { q, p } = onBall(H, c, R, n, f);
        if (!i) b.aimAt('r', p, pole, 0);
        const r = planted(b, 'r', { p, q, pole, wrist: 10, k: 80 }, { iters: i ? 80 : 300 });
        b.mirror('r', ['arm']);
        if (i > 3) log(`камень ${c.toArray().map(cm).join(' ')}; кисть: ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text()}`);
        return {};
      },
      levels: { lower_back: 1, gluteus_maximus: 1, quadriceps: 0.8, hamstring: 0.8, biceps: 0.7, forearm: 0.7, trapezius: 0.6, chest: 0.4 }, gear: () => [{ kind: 'stillstone', c: c.toArray().map((v) => round(v)), r: R }],
    });
  },
  // Турецкий подъём: человек поднялся с пола на прямую руку, одна нога согнута и стоит, гантель смотрит в потолок
  's1054': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 12), slant: 12 }), T = 0.012, H = openHand(fig, { spread: 5 }), seat = b.patch('seatdown', /^(pelvis|thigh)/, (p) => p[1] > 0.72 && p[1] < 1);
    b.fingers.l = H.fingers;
    b.pitch = -30; b.roll = 6; b.yaw = 0;
    b.hipsAt(V(0, 0.12, 0));
    return hold(b, log, {
      steps: (i) => {
        b.spine = { flexion: [2, 2, 1, 0, 0], side_bend: 0, rotation: 2 }; b.neck = { flexion: [-4, -8, -8], rotation: -8 };
        const last = i > 3 ? log : null;
        for (let k = 0; k < 4; k++) {
          const legs = [b.step('r', { x: 0.2, z: 0.42, y: T, yaw: 12 })], e = b.heelOn('l', { x: 0.27, z: 0.815, y: T, yaw: 14, up: 72 });
          legs.push(b.legTo('l', { ...e, pole: V(0.15, 1, 0.1) }));
          b.rest(seat, V(0, 1, 0), T, 0.015); b.hipsAt(V(0, b.hips().y, 0));
          if (last && k === 3) log(`таз ${cm(b.hips().y)}, колени ${legs.map((l) => l.knee.toFixed(0)).join(' и ')}°, не достаёт ${legs.map((l) => l.miss.toFixed(0)).join(' ')} мм`);
        }
        Object.assign(b.arm.r, { protraction: 2, elevation: 4 }); Object.assign(b.arm.l, { protraction: -8, elevation: 4 });
        const S = b.joint('upper_arm_r');
        straight(b, 'r', { x: 0.19, z: S.z + 0.01, axis: V(-0.9, 0, 0.4).normalize(), wrist: -8, first: !i, mirror: false }, last);
        const L = b.joint('upper_arm_l'), p = V(L.x + 0.08, T + H.lift - 0.003, L.z - 0.1), pole = V(0.6, 0, -1), q = flipQ(H.turn(V(0, 1, 0), V(-0.75, 0, -0.65)));
        if (!i) b.aimAt('l', p, pole, 0);
        const r = planted(b, 'l', { p, q, pole, wrist: -70, k: 60 }, { iters: i ? 80 : 300 });
        if (last) log(`опора: плечо ${L.toArray().map(cm).join(' ')}, кисть ${p.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text('l')}`);
        return {};
      },
      levels: { ...one(SHOULDERS), 'deltoid_anterior@r': 1, abs: 0.8, obliques: 1, 'gluteus_maximus@r': 0.8, 'quadriceps@r': 0.5, 'triceps@l': 0.6, 'back_deltoids@l': 0.5 }, grips: 'r',
      gear: (f) => [{ kind: 'dumbbells', kg: 12, r: KNURL, only: 'r', spin: b.upright('r', f[0].world) }, { kind: 'mat', width: 0.95, length: 1.8, thick: T, z: 0.12 }],
    });
  },
};
/** Плечи — только у правой руки. */
function one(l) { return Object.fromEntries(Object.entries(l).map(([k, v]) => [k + '@r', v])); }
/** Штанга на полпути вверх: high и fore — от плеч до грифа. */
function pressing(fig, log, { feet, knee, high, fore, back, plates, kg, over = 0, levels }) {
  const b = new Body(fig, { slant: 12 });
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 0 });
  let p = V(0, 1.6, b.arch(feet));
  return hold(b, log, {
    steps: (i) => { crouch(b, { feet, knee, lean: back, spine: [0, 0, -1, -1, 0], neck: [-6, -5, 1], load: [[share(kg), p]], over }); const S = mid(b); p = toPoint(b, 'r', { p: V(-0.29, S.y + high, S.z + fore), pole: V(-0.8, -0.7, 0.4), wrist: -14, first: !i }, i > 3 ? log : null).setX(0); return barAt(p); },
    levels, gear: [barbell(...plates)],
  });
}
