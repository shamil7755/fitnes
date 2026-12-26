// Неподвижные картинки раздела «Грудь»: одна поза на упражнение. Почти все — родственники готовых анимаций.
import { V, lerp, rad, round } from './lib/kit.mjs';
import { Body, SIDES, X, Y, Z, at, cm, elbowTo, flip, flipQ, spin, xyz } from './lib/body.mjs';
import { inclineGear, onBench } from './lib/base.mjs';
import { arc, cables } from './lib/cablefly.mjs';
import { gripFor } from './lib/grip.mjs';
import { dumbbellPress } from './lib/lying.mjs';
import { armsUp, blades, handleAxis, onDecline, onFloor, plumb, press, toChest } from './lib/presses.mjs';
import { openHand, planted } from './lib/hands.mjs';
import { root } from './lib/solve.mjs';
import { lowest } from './lib/prone.mjs';
import { MAT, mat, onToes, setup, span } from './lib/pushups.mjs';
import { backHand, far, grab, gripped, torso, hold, kettle, loose, nums, palmDown, still } from './lib/still-chest.mjs';
import { frameAt, freeze } from './lib/still.mjs';
import { air, matGear } from './lib/supine.mjs';
import { FLAT, LYING, solveMove as benchPress } from './bench-press.mjs';
import { INCLINE, SITTING } from './incline-bench-press.mjs';

const KNURL = 0.0165, RACK = { width: 1.12, z: -0.3, below: 0.09 };
const DECK = { top: 0.47, tilt: 15, width: 0.29, thick: 0.075, head: -0.42, length: 1.2 };
const PRESS = { chest: 1, triceps: 0.45, deltoid_anterior: 0.45 }, LOWER = { pectoralis_major_abdominal: 1, pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.35 };
const UPPER = { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.55, pectoralis_major_abdominal: 0.3, deltoid_anterior: 0.55 };
const OVERHAND = { u: V(-0.8, -0.3, 0.5).normalize(), m: V(0, 1, 0.1), bend: 95, twist: -90 }, UNDERHAND = { u: V(-0.4, -0.25, 0.88).normalize(), m: V(0, 1, 0.2), bend: 100, twist: 90 };
const BENCH = { kind: 'bench', ...FLAT, alone: true };
const body = (fig, slant, r, log) => blades(armsUp(new Body(fig, { ...(r ? gripFor(fig, r, slant, log) : {}), slant })), [-10]);
const flat = (b, log) => onBench(b, { bench: FLAT, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log);
const bar = (h, u, p) => ({ bar: [round(p.y), round(p.z)] });
const bells = (b, kg, more = {}) => ({ kind: 'dumbbells', kg, r: KNURL, spin: b.upright('r'), ...more });
const SHUT = [{ protraction: -10, elevation: -4 }, { protraction: 6, elevation: -4 }];

/** Раскрытая ладонь на полу: пальцы вперёд и на yaw ° наружу. */
const palm = (fig, log, yaw) => { const H = openHand(fig, { spread: 5 }, log); return { ...H, q: H.turn(Y, V(-Math.sin(rad(yaw)), 0, Math.cos(rad(yaw)))) }; };
/** Отжимание на ладонях остановлено на доле пути u. */
function pushAt(fig, log, u, how) {
  const s = setup(fig, log, how);
  for (let k = 0; k <= 6; k++) { const v = lerp(1, u, k / 6); s.body(v, lerp(s.low, s.high, v)); s.r = s.arms(v, 60); }
  log(`отжимание на ${u}: ошибка ${s.r.error.toFixed(1)}, кисть довёрнута на ${s.r.tilt.toFixed(0)}°, ${s.b.text()}`);
  return s;
}
const PUSH = { chest: 1, triceps: 0.45, deltoid_anterior: 0.45, abs: 0.2 };

export const moves = {
  // Жим в Смите головой вниз
  's205': (fig, log) => {
    const b = body(fig, 12), G = onDecline(b, { deck: DECK, sink: LYING.sink, spine: LYING.arch }, log), z = 0.13;
    return press(b, log, {
      from: { ...OVERHAND, y: 0.75 }, low: { x: 0.375, z, until: toChest() }, high: { z }, wrist: -20, rhythm: still(0.45), levels: { ...LOWER, triceps: 0.45, deltoid_anterior: 0.4 }, track: bar,
      gear: ({ low }) => [G, { kind: 'smith', z, half: 0.6, height: 1.9, plates: [20], stop: round(low - 0.05) }],
    });
  },
  // Жим гантелей обратным хватом: ладони к голове, локти у корпуса
  's1341': (fig, log) => {
    const b = flat(body(fig, 10, KNURL, log), log);
    return press(b, log, {
      from: { ...UNDERHAND, y: 0.76 }, low: { x: 0.25, z: 0.19, y: 0.74 }, high: { x: 0.2, z: 0.03 }, axis: () => handleAxis(158), wrist: -10, lockout: 9, rhythm: still(0.55),
      levels: { ...UPPER, triceps: 0.45, biceps: 0.2 }, grips: 'r', gear: () => [BENCH, bells(b, 16)],
    });
  },
  // Наклонная скамья, ладони друг к другу
  's341': (fig, log) => {
    const res = dumbbellPress(fig, log, {
      bench: INCLINE, kg: 16, handle: KNURL,
      tech: { ...SITTING, low: { y: 0.93, z: 0.15 }, over: 0.03, together: 0.13, turn: [80, 88], lockout: 9, wrist: -6, slant: 10, start: { flexion: -20, abduction: 40, rotation: 10 } },
      rhythm: { ...still(0), total: 2, phases: [{ id: 'up', from: 0, to: 2 }], u: (t) => 1 - Math.min(1, (t % 2) / 1.8) }, levels: { ...UPPER, triceps: 0.5 },
    });
    return freeze(res, 14);
  },
  // Одна гантель, другая рука свободна
  's513': (fig, log) => {
    const b = flat(body(fig, 10, KNURL, log), log);
    press(b, log, { from: { ...OVERHAND, y: 0.72 }, low: { x: null, z: 0.13, y: 0.72 }, high: { x: 0.18, z: 0.02 }, axis: (u) => handleAxis(lerp(32, 10, u)), wrist: -14, lockout: 9, rhythm: still(0.85), levels: {}, grips: 'r', gear: () => [] });
    loose(b, 'l', { u: V(0.86, -0.3, 0.42).normalize(), m: V(0.2, 0.3, 1), bend: 30 });
    return hold(b, log, { grips: 'r', levels: { 'chest@r': 1, 'triceps@r': 0.45, 'deltoid_anterior@r': 0.45 }, gear: () => [BENCH, bells(b, 20, { only: 'r' })] });
  },
  // Гиря одной рукой, лёжа на полу
  's494': (fig, log) => {
    const F = 0.012, b = body(fig, 14, KNURL, log);
    onFloor(b, { floor: F, feet: { x: 0.16, z: 0.42, y: F, yaw: 8 } }, log);
    press(b, log, { from: { u: V(-0.75, 0, 0.6).normalize(), m: V(0, 1, 0), bend: 95, twist: -45, y: 0.42 }, low: { x: null, z: 0.19, y: 0.42 }, high: { x: 0.19, z: 0.03 }, axis: (u) => handleAxis(lerp(50, 35, u)), wrist: 0, stiff: 4, lockout: 10, rhythm: still(1), levels: {}, grips: 'r', gear: () => [] });
    const sh = b.joint('upper_arm_l');
    palmDown(b, 'l', { x: sh.x + 0.2, z: sh.z + 0.42, floor: F, dir: V(-0.35, 0, 1) }, log);
    const K = kettle(b, 'r', {}, log);
    return hold(b, log, { levels: { 'chest@r': 1, 'triceps@r': 0.8, 'deltoid_anterior@r': 0.4, 'forearm@r': 0.3 }, gear: () => [matGear(round(b.hips().z - 0.05), { width: 0.8, length: 1.9 }), K] });
  },
  // Штанга обратным хватом
  's1004': (fig, log) => {
    const b = flat(body(fig, 12), log);
    return press(b, log, {
      from: { ...UNDERHAND, y: 0.74 }, low: { x: 0.28, z: 0.17, until: toChest() }, high: { z: 0.04 }, axis: () => X, elbow: (h, u) => [plumb(h, u), ...elbowTo(h, V(-0.45, -0.6, 0.65), 30)], back: 1.2, wrist: -10, rhythm: still(0.65), track: bar,
      levels: { ...UPPER, pectoralis_major_sternocostal: 0.8, triceps: 0.6, biceps: 0.2 },
      gear: ({ top }) => [{ kind: 'bench', ...FLAT }, { kind: 'rack', width: RACK.width, z: RACK.z, hook: round(top - RACK.below) }, { kind: 'barbell', plates: [20] }],
    });
  },
  // Штанга лежит на груди: пауза
  's992': (fig, log) => { const res = benchPress(fig, log); return freeze(res, frameAt(res, 'low')); },
  // Трубчатый эспандер проходит под скамьёй у головы
  's73': (fig, log) => {
    const b = flat(body(fig, 10, KNURL, log), log);
    const res = press(b, log, { from: { ...OVERHAND, y: 0.72 }, low: { x: null, z: 0.13, y: 0.7 }, high: { x: 0.2, z: 0.03 }, axis: (u) => handleAxis(lerp(20, 6, u)), wrist: -12, lockout: 9, rhythm: still(0.6), levels: PRESS, grips: 'r', gear: () => [] });
    const h = b.hand('r'), under = V(-0.12, 0.262, -0.315), d = under.clone().sub(h.hold);
    d.addScaledVector(h.dir, -d.dot(h.dir)).normalize();
    const end = h.hold.clone().addScaledVector(d, 0.17), way = [end, V(-0.19, 0.275, -0.315), under];
    return { ...res, extra: { ...res.extra, gear: [BENCH, { kind: 'chesttubes', r: 0.008, path: [...way, ...way.map(flip).reverse()].map(nums), hands: [h.hold, flip(h.hold)].map((p, i) => ({ p: nums(p), x: nums(i ? flip(h.dir) : h.dir), to: nums(i ? flip(end) : end) })) }] } };
  },
  // Ноги прямые и на весу: опоры стопами нет
  's1369': (fig, log) => {
    const b = body(fig, 12);
    b.spine = { ...b.spine, flexion: LYING.arch };
    for (let i = 0; i < 4; i++) { b.lie({ top: FLAT.top, width: FLAT.width, sink: LYING.sink }); for (const s of SIDES) air(b, s, { thigh: 2, shin: -3, x: 0.1, point: 22, out: 0.05, yaw: 8 }); }
    return press(b, log, {
      from: { ...OVERHAND, y: 0.72 }, low: { x: 0.375, z: 0.135, until: toChest() }, high: { z: 0.02 }, back: 1.2, wrist: -20, rhythm: still(0.5), track: bar, levels: { ...PRESS, abs: 0.35 },
      gear: ({ top }) => [{ kind: 'bench', ...FLAT }, { kind: 'rack', width: RACK.width, z: RACK.z, hook: round(top - RACK.below) }, { kind: 'barbell', plates: [20] }],
    });
  },
  // Блоки сзади, спина на наклонной спинке
  's339': (fig, log) => {
    const bench = { top: 0.43, width: 0.29, thick: 0.075, tilt: 40, back: 0.88, seat: 0.36, rise: 4 };
    const b = onBench(new Body(fig, { ...gripFor(fig, KNURL, 16, log), slant: 16 }), { bench, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.018 }, spine: [-1, -1, 0, 1, 1], feet: { x: 0.27, z: 0.76, yaw: 20 } }, log);
    const n = V(0, Math.cos(rad(40)), Math.sin(rad(40))), down = V(0, -n.z, n.y), at = (sh, x, k, d) => V(-x, sh.y, sh.z).addScaledVector(n, k).addScaledVector(down, d);
    return cables(b, log, {
      way: (u, s, sh) => ({ p: at(sh, lerp(0.34, 0.1, u), lerp(0.13, 0.56, u), lerp(0.1, 0.03, u)), pole: arc(V(-0.55, 0, 0).addScaledVector(down, 0.8).addScaledVector(n, -0.7), V(-0.7, 0, 0).addScaledVector(down, 0.8), u), axis: down.clone().add(V(-0.3, 0, 0)) }),
      pulley: { x: 1.13, y: 0.5, z: -0.3 }, shoulders: SHUT, rhythm: still(0.75), picked: 4, gear: [inclineGear(b, bench, { adjust: true })], levels: { ...UPPER, triceps: 0.5 },
    });
  },
  // Блоки сзади на высоте груди, спинка почти отвесная
  's110': (fig, log) => {
    const bench = { top: 0.43, width: 0.29, thick: 0.075, tilt: 80, back: 0.8, seat: 0.36, rise: 0 };
    const b = onBench(new Body(fig, { ...gripFor(fig, KNURL, 16, log), slant: 16 }), { bench, sink: { hips: 0.012, back: 0.008, seat: 0.02, foot: 0.002 }, spine: [-1, -1, 0, 1, 1], head: -3, feet: { x: 0.21, z: 0.46, yaw: 14 } }, log);
    return cables(b, log, {
      way: (u, s, sh) => ({ p: V(lerp(-0.34, -0.09, u), sh.y + lerp(-0.12, -0.07, u), lerp(0.13, 0.57, u)), pole: arc(V(-0.8, -0.55, -0.7), V(-1, -0.45, 0), u), axis: V(-0.35, -1, 0) }),
      pulley: { x: 1.13, y: 0.95, z: -0.2 }, shoulders: SHUT, rhythm: still(0.6), gear: [inclineGear(b, bench, { adjust: true })], levels: { ...PRESS, triceps: 0.5 },
    });
  },
  // Разводка вниз головой: руки раскрыты
  's199': (fig, log) => {
    const b = body(fig, 14, KNURL, log), G = onDecline(b, { deck: DECK, sink: LYING.sink, spine: LYING.arch }, log), a = rad(74);
    blades(b, [-14, -4]);
    grab(b, 'r', { p: far(b, 'r', V(-Math.sin(a), Math.cos(a), 0.1), 34), axis: V(-0.05, 0, 1), bend: 34, pole: V(0, -1, 0.1), wrist: -6 }, log);
    b.mirror('r', ['arm']);
    return hold(b, log, { grips: 'r', levels: { ...LOWER, deltoid_anterior: 0.4 }, gear: () => [G, bells(b, 10)] });
  },
  // Прямая скамья между нижними блоками
  's272': (fig, log) => {
    const b = flat(new Body(fig, { ...gripFor(fig, KNURL, 14, log), slant: 14 }), log);
    return cables(b, log, {
      way: (u, s, sh) => ({ dir: arc(V(-1, -0.04, 0.12), V(-0.08 - sh.x, 0.56, 0.05), u), elbow: lerp(26, 17, u), pole: arc(V(0, -1, 0.15), V(-0.75, 0.1, 0.8), u), axis: Z }),
      pulley: { x: 1.13, y: 0.32, z: 0.06 }, shoulders: SHUT, rhythm: still(0.4), picked: 4, gear: [BENCH], levels: { chest: 1, deltoid_anterior: 0.4, biceps: 0.2 },
    });
  },

  // Таз высоко, ноги прямые, голова идёт к полу между ладонями
  's994': (fig, log) => {
    const b = new Body(fig), H = palm(fig, log, 8), F = MAT, S = V(0, F + H.lift + 0.41, -0.02);
    for (const s of SIDES) { b.fingers[s] = H.fingers; Object.assign(b.arm[s], { protraction: 0, elevation: 6 }); }
    b.spine = { flexion: [2, 2, 1, 0, 0] }; b.neck = { flexion: 3 };
    const place = (pitch, thigh) => { b.pitch = pitch; for (const s of SIDES) b.leg[s] = { thigh: { flexion: thigh }, shin: { flexion: 3 }, foot: {}, toes: {} }; const m = b.joint('upper_arm_r').setX(0); b.shift.add(S).sub(m); };
    place(140, 0);
    const foot = { x: 0.085, y: F, yaw: 3, heel: 38, z: -0.75 };
    b.steps(foot);
    foot.z = root((z) => { foot.z = z; return b.step('r', foot).knee - 5; }, -0.72, -0.74, 1e-4);
    const legs = b.steps(foot), p = V(-0.27, F + H.lift, S.z + 0.07);
    b.aimAt('r', p, V(-0.7, 0.2, -0.7), -40);
    const r = planted(b, 'r', { p, q: H.q, pole: V(-0.7, 0.2, -0.7), wrist: -60 }, { iters: 200 });
    b.mirror('r', ['arm']);
    log(`пайк: таз ${xyz(b.hips())}, колено ${legs[0].knee.toFixed(0)}°, стопа z ${foot.z.toFixed(2)}, макушка до пола ${cm(lowest(b, b.patch('skull', /^head/)) - F)} см, ошибка ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}`);
    return hold(b, log, { levels: { deltoid_anterior: 1, triceps: 0.6, pectoralis_major_clavicular: 0.8, abs: 0.2 }, gear: () => [{ kind: 'mat', width: 0.8, length: 1.6, thick: F, z: -0.3 }] });
  },
  // Одна ладонь под грудью, другая рука за спиной, стопы широко
  's682': (fig, log) => {
    const s = pushAt(fig, log, 0.55, { hand: palm(fig, log, 4), width: 0.15, tuck: 18, lead: 0.07, gap: 0.05, pole: V(-0.2, 0, -1), feet: (b) => onToes(b, { floor: MAT, x: 0.27 }) }), { b } = s;
    backHand(b, 'l', log);
    return hold(b, log, { levels: { 'chest@r': 1, 'triceps@r': 0.6, 'deltoid_anterior@r': 0.5, obliques: 0.4, abs: 0.4 }, gear: () => [mat(b, { from: s.legs.back, width: 0.9 })] });
  },
  // Кольца на стропах, стропы на низкой перекладине
  's1728': (fig, log) => {
    const y = 0.15, R = 0.1, r = 0.0145, { b, p, axis, back } = gripped(fig, log, { floor: MAT, y, r, axis: V(0.38, 0, -1), dx: 0.09, below: 0.07, bend: 84, pole: V(-0.66, 0.3, -0.7), wrist: 0 });
    const up = V(-0.1, 1, 0.28), rings = [p, flip(p)].map((c, i) => ({ p: nums(c), x: nums(i ? flip(axis) : axis), up: nums(i ? flip(up) : up) }));
    return hold(b, log, { levels: { ...PUSH, abs: 0.35, obliques: 0.25 }, gear: () => [{ kind: 'chestrings', rings, R, r, height: 1.5, half: 0.8, spread: 0.38, z: round(p.z) }, { kind: 'mat', width: 0.7, length: round(p.z + 0.4 - back), thick: 0.012, z: round((p.z + 0.4 + back) / 2) }] });
  },
  // Кисти на рукоятях гантелей: грудь может опуститься ниже
  's1068': (fig, log) => {
    const { b, p, back } = gripped(fig, log, { floor: MAT, y: MAT + 0.071, r: KNURL, axis: V(-0.3, 0, -1), dx: 0.11, below: 0.08, bend: 98, pole: V(-0.62, 0.3, -0.7), wrist: 0 });
    return hold(b, log, { grips: 'r', levels: PUSH, gear: () => [bells(b, 20), { kind: 'mat', width: 1.0, length: round(p.z + 0.55 - back), thick: MAT, z: round((p.z + 0.55 + back) / 2) }] });
  },
  // Блин лежит на лопатках
  's1555': (fig, log) => {
    const s = pushAt(fig, log, 0.5, { hand: palm(fig, log, 8), width: 0.325, tuck: 45, feet: (b) => onToes(b, { floor: MAT }) }), { b } = s, { head, front, sh } = torso(b), n = front.clone().negate(), kg = 15, rad0 = 0.2;
    const c = sh.addScaledVector(head, -0.13), P = b.surface(b.patch('upper', /^(spine|scapula|clavicle|neck|head|upper_arm)/));
    let top = -Infinity;
    for (let i = 0; i < P.length; i += 3) { const v = V(P[i], P[i + 1], P[i + 2]).sub(c), k = v.dot(n); if (v.lengthSq() - k * k < (rad0 - 0.01) ** 2) top = Math.max(top, k); }
    return hold(b, log, { levels: PUSH, gear: () => [mat(b, { from: s.legs.back }), { kind: 'chestplate', kg, p: nums(c.addScaledVector(n, top - 0.007)), n: nums(n), up: nums(head) }] });
  },
  // Носки на мяче, голова ниже
  's569': (fig, log) => {
    const R = 0.275, s = pushAt(fig, log, 0.5, { hand: palm(fig, log, 8), width: 0.325, tuck: 45, lead: 0.085, gap: 0.03, part: /^(spine|scapula|clavicle|pelvis|head|neck)/, neck: -5, feet: (b) => onToes(b, { floor: 2 * R - 0.008, sole: [70, 82], sink: 0.012 }) }), { b } = s;
    return hold(b, log, { levels: { ...PUSH, deltoid_anterior: 0.6, abs: 0.35 }, gear: () => [mat(b, { from: 0.55 }), { kind: 'chestball', p: [0, R, 0.01], R }] });
  },
  // Руки на грифе в машине Смита
  's351': (fig, log) => {
    const { b, p } = gripped(fig, log, { y: 0.7, r: 0.014, axis: X.clone().negate(), dx: 0.09, below: 0.1, bend: 72, pole: V(-0.75, 0, -0.65), wrist: -34, slant: 12, sole: 52, lim: { hand: [-60, 32] } });
    return hold(b, log, { tracks: { bar: [round(p.y), round(p.z)] }, levels: { ...PUSH, chest: 0.9 }, gear: () => [{ kind: 'smith', z: round(p.z), half: 0.6, height: 1.9, plates: [], stop: round(p.y - 0.03) }] });
  },
  // Поворот на прямой руке: свободная рука тянется вверх, тело — буква «Т»
  's1107': (fig, log) => {
    const F = MAT, b = new Body(fig), H = palm(fig, log, 0), feet = fig.select(/^(foot|toes)_l/), p = V(0, F + H.lift, 0), q = flipQ(H.turn(Y, V(0.25, 0, 1))), free = openHand(fig, { spread: 2, curl: [5, 6, 5] });
    b.yaw = -90; b.spine = { flexion: [-1, -1, -1, 0, 0] }; b.neck = { flexion: 0 }; b.fingers.l = H.fingers; b.fingers.r = free.fingers;
    Object.assign(b.arm.l, { protraction: -2, elevation: -6 }); Object.assign(b.arm.r, { protraction: -6, elevation: -4 });
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: 0, abduction: -2 }, shin: { flexion: 1 }, foot: { quat: s === 'r' ? spin(Y, 16.5) : flipQ(spin(Y, 35)) }, toes: {} };
    const put = (roll) => { b.roll = roll; const was = b.joint('upper_arm_l'); b.shift.add(V(0.02, p.y + span(5) - 0.002, -0.03)).sub(was); return (b.gap(feet, Y, F) + 0.003) * 1000; };
    put(root(put, 68, 69, 1e-3));
    b.aimAt('l', p, V(0.8, 0, -0.5), -60);
    const r = planted(b, 'l', { p, q, pole: V(0.8, 0, -0.5), wrist: -70 }, { iters: 200 });
    let best = -2, twist = 0;
    const up = V(0.02, 1, -0.04).normalize(), arm = (t) => { b.aim('r', { u: up, m: V(-1, 0, 0.2), bend: 8, twist: t }); return b.hand('r').palm.dot(V(-1, 0, 0)); };
    for (let t = -80; t <= 90; t += 10) { const k = arm(t); if (k > best) { best = k; twist = t; } }
    arm(twist); b.rebase('r');
    log(`Т: наклон ${b.roll.toFixed(1)}°, ошибка ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}°, ${b.text('l')}; верхняя ладонь ${best.toFixed(2)} при ${twist}, ${b.text('r')}, стопы ${xyz(b.joint('foot_l'))}`);
    return hold(b, log, { levels: { chest: 0.8, 'deltoid_lateral@l': 0.5, 'triceps@l': 0.5, obliques: 0.8, abs: 0.4 }, gear: () => [{ kind: 'mat', width: 0.8, length: 1.9, thick: F, z: -0.6 }] });
  },
  // Предплечье стоит на дверной коробке, грудь прошла вперёд
  's1451': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), n = V(0, 0, -1), out = V(-0.98, 0.02, -0.17).normalize();
    b.yaw = 16; b.pitch = 3; b.pelvis = { flexion: -2 }; b.spine = { flexion: [0, 0, -1, -2, -2] }; b.fingers.r = H.fingers;
    Object.assign(b.arm.r, { protraction: -13, elevation: -3 }); Object.assign(b.arm.l, { protraction: -2, elevation: -3 });
    b.hipsAt(V(0, 0.843, 0.1));
    const legs = b.steps({ l: { x: 0.095, z: 0.2, yaw: 4 }, r: { x: 0.1, z: -0.25, yaw: 6, heel: 30 } });
    const E = b.joint('upper_arm_r').addScaledVector(out, 0.2708), q = H.turn(n, Y), flesh = fig.select(/^(forearm|radius|ulna)(_ease\d)?_r/), p = V(E.x + 0.01, E.y + 0.247, E.z + 0.02);
    let r, wall = E.z + 0.04;
    b.aimAt('r', p, V(-0.6, -1, -0.5), -60);
    for (let i = 0; i < 5; i++) {
      p.z = wall - H.lift;
      r = planted(b, 'r', { p, q, pole: null, wrist: 0, rest: (h) => at(h.elbow, E, 500) }, { iters: 150 });
      const { P } = fig.surface(b.world(), flesh); let m = -Infinity;
      for (let k = 2; k < P.length; k += 3) m = Math.max(m, P[k]);
      wall = m - 0.004;
    }
    b.fingers.l = openHand(fig, { spread: 1, curl: [16, 14, 10] }).fingers;
    b.setArm('l', { flexion: 2, abduction: 9, rotation: 0, elbow: 14, supination: -90 });
    log(`проём: стена z ${wall.toFixed(3)}, локоть ${xyz(E)}, ошибка ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}, колени ${legs.map((l) => `${l.knee.toFixed(0)}/${l.miss.toFixed(0)}`)}`);
    return hold(b, log, { levels: { 'chest@r': 1, 'deltoid_anterior@r': 0.6, 'biceps_brachii_short@r': 0.4 }, gear: () => [{ kind: 'chestdoor', z: round(wall), x: round(E.x + 0.02), width: 0.86, height: 2.02, thick: 0.1 }] });
  },
  // Толчок: ладони оторвались от пола
  's1625': (fig, log) => {
    const s = setup(fig, log, { hand: palm(fig, log, 8), width: 0.3, tuck: 45, lockout: 16, feet: (b) => onToes(b, { floor: MAT }) }), { b } = s, H = openHand(fig, { spread: 4, curl: [5, 8, 7] });
    s.body(1, s.high - 11);
    b.fingers.r = b.fingers.l = H.fingers;
    const p = s.p.clone().add(V(-0.01, 0.215, 0.01)), q = spin(X, 24).multiply(s.q), r = planted(b, 'r', { p, q, pole: V(-0.75, 0, -0.6), wrist: -45 }, { iters: 200 });
    b.mirror('r', ['arm']);
    log(`полёт: ошибка ${r.error.toFixed(1)}, довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}, кисть над полом ${cm(lowest(b, b.patch('hnd', /^(hand|(index|middle|ring|little|thumb)_0\d)_r/)) - MAT)} см`);
    return hold(b, log, { levels: { ...PUSH, triceps: 0.6, deltoid_anterior: 0.5, abs: 0.3 }, gear: () => [mat(b, { from: s.legs.back })] });
  },
};
