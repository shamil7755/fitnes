// Неподвижные картинки: бицепс. Позы — те же расчёты, что у анимаций (biceps, freecurls, cablecurls, skulls, back), с другой опорой, хватом или снарядом.
import { V, lerp, rad, round } from './lib/kit.mjs';
import { Body, X, Y, Z, cm, toLine } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { ezAxis, ezBar, inclineGear, onBench, sit, square, stand } from './lib/base.mjs';
import { barEnd, shortest } from './lib/cable.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { legs, pullUp } from './lib/hang.mjs';
import { openHand } from './lib/hands.mjs';
import { MAT, mat, onToes, pushUp } from './lib/pushups.mjs';
import { axisOf, curve, press, row, trunk } from './lib/row.mjs';
import { loose } from './lib/skulls.mjs';
import { wristCurl } from './lib/wrists-lap.mjs';
import { atPad, bench as scott, padUnder } from './lib/cablecurls-pad.mjs';
import { ONE, frameAt, freeze } from './lib/still.mjs';
import { BI, HAMMER, bellAt, curl, hang, prone, proneGear, right, twoArms } from './lib/still-biceps.mjs';
import { STANCE } from './biceps.mjs';
import { FLAT, LYING } from './bench-press.mjs';

const held = (fig, slant, log, r = KNURL) => ({ ...gripFor(fig, r, slant, log), slant });
const LATS = { latissimus_dorsi: 1, teres_major: 0.85, rhomboids: 0.45, trapezius_middle: 0.45, trapezius_lower: 0.5, deltoid_posterior: 0.4, biceps_brachii_long: 0.65, biceps_brachii_short: 0.65, brachialis: 0.5 };
const EXTENSORS = { extensor_carpi_radialis_longus: 1, extensor_carpi_radialis_brevis: 1, extensor_carpi_ulnaris: 1, extensor_digitorum: 1 };
const OVER = { brachioradialis: 1, brachialis: 0.9, biceps_brachii_long: 0.6, biceps_brachii_short: 0.6, ...Object.fromEntries(Object.keys(EXTENSORS).map((k) => [k, 0.5])) };
/** «Верх» волны EZ-грифа, когда руки висят: поперёк предплечья. */
const wave = (bend) => V(0, Math.sin(rad(bend + 3)), Math.cos(rad(bend + 3)));
const SEAT = { kind: 'bench', top: 0.43, width: 0.28, length: 1.1, thick: 0.08, from: -1.0, alone: true };
const KETTLE = { kind: 'bicepsbell', r: KNURL, half: 0.072, drop: 0.062, ball: 0.092 };

/** Две гантели на скамье Скотта. */
function onPad(fig, log, { slant, bend, twist, levels }) {
  const { b, u, m } = atPad(fig, log), arm = { u, m, bend, twist, wrist: twist > 45 ? 2 : 0 };
  b.grasp(held(fig, slant, log));
  const res = curl(fig, log, { b, arm, levels, gear: dumbbells(10) });
  res.extra.gear.push(scott(padUnder(b, res.frames, log)));
  return res;
}

export const moves = {
  // EZ-гриф, хват за внутренние изгибы: кисти близко друг к другу
  's175': (fig, log) => {
    const b = stand(new Body(fig, { slant: 14 }), STANCE, log), u = hang(0.1, 0.06), m = square(u, Z), G = { x: 0.108, y: 0.026, slope: 0.4483 }, bend = 104, o = wave(bend);
    return curl(fig, log, { b, grips: '', arm: { u, m, bend, twist: 65, axis: ezAxis(o, G.slope), half: G.x, wrist: 2 }, track: ({ hold }) => ({ bar: ezBar(hold, o, G.y).map((v) => round(v)) }), gear: () => [{ kind: 'ezbar', plates: [10], flip: true }] });
  },

  // Правая гантель у плеча, левая рука висит
  's11': (fig, log) => {
    const bench = { top: 0.41, width: 0.27, thick: 0.07, tilt: 56, back: 0.88, seat: 0.36, rise: 4 };
    const b = onBench(new Body(fig, held(fig, 12, log)), { bench, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.018 }, spine: [-1, -1, 0, 1, 1], head: 3, feet: { x: 0.24, z: 0.72, yaw: 18 } }, log);
    const u = hang(0.16, 0), m = square(u, V(-0.12, 0, 1)), gear = (body, frames) => [...dumbbells(10)(body, frames), inclineGear(body, bench, { adjust: true })];
    const low = curl(fig, log, { b, arm: { u, m, bend: 10, twist: 8, wrist: 0 }, gear });
    return twoArms(fig, curl(fig, log, { b, arm: { u, m, bend: 118, twist: 88, wrist: 2 }, gear }), low);
  },

  // Наклон, плечо висит отвесно, локоть в сторону; свободная рука висит
  's759': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 12, log)), { feet: { x: 0.24, z: 0, yaw: 18 }, hip: 0.79, lean: 52, spine: [2, 3, 3, 3, 2], neck: [-6, -6, -6], load: [[0.12, V(-0.1, 0.8, 0.35)]] }, log);
    loose(b, 'l');
    Object.assign(b.arm.r, { protraction: 12 });
    const u = V(-0.12, -1, 0.04).normalize(), m = square(u, V(0.62, 0, 0.78));
    return curl(fig, log, { b, only: true, levels: right(BI), arm: { u, m, bend: 98, twist: 88, wrist: 2 }, gear: dumbbells(12, { only: 'r' }) });
  },

  // Плечи упираются во внутреннюю сторону бёдер, хват узкий снизу
  's635': (fig, log) => {
    const b = new Body(fig, { slant: 20, lim: { supination: [-175, 20], deviation: [-28, 32] } }), pose = (lean, say) => sit(b, { top: SEAT.top, z: 0, lean, spine: [7, 8, 8, 8, 7], neck: [-8, -8, -8], feet: { x: 0.35, z: 0.36, yaw: 32 }, seat: [-0.2, 0.1] }, say);
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 12 });
    const elbow = () => { const h = b.joint('thigh_r'), k = b.joint('shin_r'), d = k.clone().sub(h).normalize(), inner = V(1, 0.25, 0).addScaledVector(d, -d.x - 0.25 * d.y).normalize(); return h.lerp(k, 0.8).addScaledVector(inner, 0.103); };
    const L = b.joint('upper_arm_r').distanceTo(b.joint('forearm_r'));
    let lo = 0, hi = 60;
    for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; pose(mid); if (b.joint('upper_arm_r').distanceTo(elbow()) > L) lo = mid; else hi = mid; }
    pose(lo, log);
    const E = elbow(), u = E.clone().sub(b.joint('upper_arm_r')).normalize(), m = square(u, Z);
    log(`наклон таза ${lo.toFixed(1)}°, локоть ${E.toArray().map(cm).join(' ')}`);
    return curl(fig, log, { b, grips: '', arm: { u, m, bend: 126, twist: 90, axis: X, half: 0.1, wrist: 2 }, track: ({ hold }) => ({ bar: [round(hold.y), round(hold.z)] }), gear: () => [{ kind: 'barbell', plates: [10] }, SEAT] });
  },

  // Гантели скользят вверх вдоль тела, локти уходят назад
  's1198': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 12, log)), { ...STANCE, load: [[0.2, V(0, 1, 0.1)]] }, log), u = hang(0.24, -0.72), m = square(u, V(-0.08, 0, 1));
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: -10 });
    return curl(fig, log, { b, arm: { u, m, bend: 112, twist: 88, wrist: 2 }, levels: { ...BI, deltoid_posterior: 0.35 }, gear: dumbbells(12) });
  },

  // Ладони рядом под грудью, локти вдоль тела
  's1141': (fig, log) => {
    const H = openHand(fig, { spread: 1 }, log), res = pushUp(fig, log, {
      hand: { ...H, q: H.turn(Y, Z) }, width: 0.078, tuck: 22, lead: 0.06, gap: 0.05, pole: V(-0.4, 0, -1), feet: (b) => onToes(b, { floor: MAT }),
      levels: { triceps: 1, chest: 0.7, deltoid_anterior: 0.45, abs: 0.2 }, gear: ({ b, legs: l }) => [mat(b, { from: l.back })],
    });
    return freeze(res, frameAt(res, 0.45));
  },

  // Предплечья на бёдрах ладонями вниз, кисти подняты
  's1547': (fig, log) => wristCurl(fig, log, {
    b: new Body(fig, held(fig, 12, log)), lap: { seat: 0.43, front: 0.1, feet: { x: 0.22, z: 0.42, yaw: 13 }, spine: [4, 5, 5, 5, 4], neck: [-6, -6, -6], up: false, wrist: [0.21, 0.028], elbow: 0.18, slope: 21, press: 0.008, free: 8 }, range: [44, -46],
    rhythm: ONE, levels: EXTENSORS, bar: false, gear: (b, frames) => [...dumbbells(8)(b, frames), { ...SEAT, from: -0.55, at: [0, -0.04, 90] }],
  }),

  's560': (fig, log) => onPad(fig, log, { slant: 6, bend: 92, twist: 4, levels: HAMMER }),
  's836': (fig, log) => onPad(fig, log, { slant: 12, bend: 74, twist: 88, levels: BI }),

  // Лёжа головой к верхнему блоку: плечи отвесно, прямая рукоять идёт ко лбу
  's443': (fig, log) => {
    const b = onBench(new Body(fig, { slant: 18 }), { bench: FLAT, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log), u = V(-0.02, 1, 0.04).normalize(), m = square(u, V(0, 0, -1)), C = { kind: 'column', z: -0.98, pulley: 1.8, face: 1, hold: 'bar', r: 0.0145, width: 0.5 };
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 0, elevation: -4 });
    return curl(fig, log, { b, arm: { u, m, bend: 82, twist: 90, axis: X, half: 0.12, wrist: 2 }, gear: (body, frames) => [{ ...C, rope: shortest(C, frames.map((f) => barEnd(C, body.hand('r', f.world).hold))) }, { kind: 'bench', ...FLAT, alone: true }] });
  },

  // Плечи параллельно полу, хват сверху: рукоять тянут к голове
  's991': (fig, log) => {
    const b = stand(new Body(fig, { slant: 14 }), { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.868, lean: -2, spine: 0, neck: 0 }, log), u = V(-0.02, 0.02, 1).normalize(), m = square(u, Y), C = { kind: 'column', z: 0.98, pulley: 1.5, hold: 'bar', r: 0.0145, width: 0.5 };
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 8 });
    return curl(fig, log, { b, arm: { u, m, bend: 98, twist: -90, axis: X.clone().negate(), half: 0.175, wrist: -4 }, levels: { ...OVER, biceps_brachii_long: 0.9, biceps_brachii_short: 0.9, deltoid_anterior: 0.3 }, gear: (body, frames) => [{ ...C, rope: shortest(C, frames.map((f) => barEnd(C, body.hand('r', f.world).hold))) }] });
  },

  // EZ-рукоять на нижнем блоке, хват сверху
  's1082': (fig, log) => {
    const b = stand(new Body(fig, { slant: 14 }), { ...STANCE, lean: -1 }, log), u = hang(0.13, 0.09), m = square(u, Z), G = { x: 0.221, y: 0.026, slope: -0.4727 }, bend = 96, o = wave(bend), C = { kind: 'bicepsez', flip: true, z: 0.7, pulley: 0.2, r: 0.0145 };
    return curl(fig, log, { b, levels: OVER, arm: { u, m, bend, twist: -65, axis: V(-1, 0, 0).addScaledVector(o, G.slope).normalize(), half: G.x, wrist: -8 }, track: ({ hold }) => ({ bar: ezBar(hold, o, G.y).map((v) => round(v)) }), gear: (body, frames, tracks) => [{ ...C, rope: shortest(C, tracks.bar.map(([y, z]) => barEnd(C, V(0, y, z)))) }] });
  },

  // Лёжа на прямой скамье: локти ниже неё, предплечья почти отвесно
  's1364': (fig, log) => {
    const b = onBench(new Body(fig, held(fig, 12, log)), { bench: FLAT, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log), u = V(-0.3, -0.74, 0.6).normalize(), m = square(u, V(-0.12, 0.6, 0.8));
    return curl(fig, log, { b, arm: { u, m, bend: 88, twist: 88, wrist: 2 }, gear: (body, frames) => [...dumbbells(10)(body, frames), { kind: 'bench', ...FLAT, alone: true }] });
  },

  // Вторая половина упражнения: гантели уже над плечами и идут вверх, ладони вперёд
  's1200': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 10, log)), { ...STANCE, load: [[0.25, V(0, 1.7, 0.03)]] }, log), u = V(-0.86, 0.5, 0.2).normalize(), m = square(u, V(0.12, 1, 0));
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: -4, elevation: 12 });
    return curl(fig, log, { b, arm: { u, m, bend: 66, twist: 0, wrist: 0 }, levels: { ...BI, deltoid_anterior: 1, deltoid_lateral: 0.9, triceps: 0.7 }, gear: dumbbells(10) });
  },

  // Без спинки; кисти на полпути разворачиваются ладонями вверх
  's636': (fig, log) => {
    const b = sit(new Body(fig, held(fig, 10, log)), { top: SEAT.top, z: 0, lean: 0, spine: [1, 1, 0, 0, 0], neck: 0, feet: { x: 0.15, z: 0.42, yaw: 9 }, seat: [-0.2, 0.1] }, log), u = hang(0.24, 0.03), m = square(u, V(-0.14, 0, 1));
    return curl(fig, log, { b, arm: { u, m, bend: 84, twist: 46, wrist: 1 }, gear: (body, frames) => [...dumbbells(10)(body, frames), SEAT] });
  },

  // Гиря в одной руке: шар висит под дужкой, перед кулаком
  's1099': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 12, log)), { ...STANCE, load: [[0.2, V(-0.2, 1, 0.25)]] }, log), u = hang(0.18, 0.05), m = square(u, Z), bend = 78, f = u.clone().multiplyScalar(Math.cos(rad(bend))).addScaledVector(m, Math.sin(rad(bend)));
    loose(b, 'l');
    return curl(fig, log, { b, only: true, levels: right(BI), arm: { u, m, bend, twist: 88, wrist: 2 }, track: (h) => ({ bell: bellAt(h.hold, h.dir, f.clone().multiplyScalar(-0.62).add(V(0, 0.8, 0))) }), gear: () => [KETTLE] });
  },

  // Гирю держат за боковины дужки, ладони друг к другу
  's1098': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 4, log)), { ...STANCE, feet: { x: 0.17, z: 0, yaw: 12 }, load: [[0.2, V(0, 1, 0.3)]] }, log), u = hang(0.06, 0.1), m = square(u, Z), axis = V(0, -1, 0.02).normalize();
    return curl(fig, log, { b, levels: HAMMER, arm: { u, m, bend: 96, twist: 0, axis, half: 0.072, wrist: 0 }, track: (h) => ({ bell: bellAt(h.hold.clone().setX(0).addScaledVector(axis, -0.042), X, axis.clone().negate()) }), gear: () => [{ ...KETTLE, drop: 0.09, half: 0.074 }] });
  },

  // Предплечья разведены в стороны
  's1199': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 12, log)), STANCE, log), u = hang(0.24, 0.05), m = square(u, V(-0.62, 0, 0.8));
    return curl(fig, log, { b, arm: { u, m, bend: 96, twist: 86, wrist: 2 }, gear: dumbbells(12) });
  },

  // Грудью на наклонной скамье, руки со штангой висят перед её верхним краем
  's45': (fig, log) => {
    const b = prone(new Body(fig, { slant: 14 }), {}, log), u = hang(0.08, 0.02), m = square(u, Z);
    return curl(fig, log, { b, grips: '', arm: { u, m, bend: 84, twist: 90, axis: X, half: 0.2, wrist: 2 }, track: ({ hold }) => ({ bar: [round(hold.y), round(hold.z)] }), gear: () => [{ kind: 'barbell', plates: [10] }, proneGear()] });
  },

  // Верхний блок, ладони друг к другу на ширине плеч
  's1172': (fig, log) => {
    const r = 0.0145, WHEEL = 0.045, b = new Body(fig, held(fig, 6, log, r)), half = 0.19, G = { kind: 'pulldown', hold: 'v', half, seat: 0.45, pulley: [2.02, 0.24], roller: [0, 0], r };
    sit(b, { top: G.seat, z: 0, lean: -13, spine: [1, 0, -2, -3, -1], neck: [2, 2, 2], feet: { x: 0.17, z: 0.41, yaw: 10 }, seat: [-0.2, 0.11] }, log);
    const thigh = b.surface(b.patch('thighs', /^(thigh|shin)/)), zr = b.joint('shin_r').z - 0.1;
    let yr = 0.9; for (let i = 0; i < 30; i++) yr -= toLine(thigh, V(-0.25, yr, zr), V(0.25, yr, zr)).gap - 0.05;
    G.roller = [round(yr), round(zr)];
    const T = axisOf(b), end = press(b, trunk(b), T.point(0.1).addScaledVector(T.front, 0.3), T.front.clone().negate(), 0.12), near = V(-half, end.y, end.z), wheel = V(0, ...G.pulley);
    const axis = (p) => { const d = wheel.clone().sub(p).setX(0).normalize(); return V(0, -d.z, d.y).addScaledVector(d, -0.46).normalize(); };
    return row(b, log, {
      far: V(-half, 1.6, 0.16), out: Y, path: (v, far) => { const p = curve(far, V(-half, lerp(far.y, near.y, 0.6), Math.max(far.z, near.z) + 0.06), near, v); return { p, axis: axis(p) }; }, twist: 0,
      pole: [V(-0.5, 0, 1), V(-0.3, -1, 0.4)], protraction: [6, -14], elevation: [8, -8], rhythm: ONE, levels: LATS, grips: 'r',
      gear: (frames) => { const { hold } = b.hand('r', frames[0].world), c = V(0, hold.y, hold.z), w = wheel.clone().add(V(0, 0, WHEEL)); c.addScaledVector(wheel.clone().sub(c).normalize(), 0.2); return [{ ...G, rope: round(Math.sqrt(c.distanceToSquared(w) - WHEEL ** 2)) }]; },
    });
  },

  // Наклон, хват снизу: локти вдоль тела, гантели у низа рёбер
  's1312': (fig, log) => {
    const b = new Body(fig, held(fig, 12, log)), load = V(0, 0.7, 0.2);
    for (let i = 0; i < 3; i++) { stand(b, { feet: { x: 0.15, z: 0, yaw: 10 }, hip: 0.79, lean: 58, spine: [0, 0, -1, -1, -1], neck: [-7, -7, -7], load: [[0.35, load]] }, i > 1 ? log : null); load.z = b.joint('upper_arm_r').z - 0.1; }
    const T = axisOf(b), near = T.point(0.5).addScaledVector(T.front, 0.173).setX(-0.256), sh = b.joint('upper_arm_r');
    return row(b, log, {
      far: V(-0.21, 0.55, sh.z), out: Y.clone().negate(), path: (v, far) => ({ p: curve(far, V(-0.22, lerp(far.y, near.y, 0.5), sh.z - 0.02), near, v), axis: V(0.88, 0, -0.48).normalize() }), twist: 85,
      pole: [V(-0.15, 0, -1), V(-0.22, 1, -0.3)], rhythm: ONE, levels: { ...LATS, erector_spinae: 0.4 }, grips: 'r', gear: (frames) => dumbbells(16)(b, frames),
    });
  },

  // Грудью на скамье, колени на сиденье: гантели подняты к поясу, ладони друг к другу
  's1228': (fig, log) => {
    const b = prone(new Body(fig, held(fig, 6, log)), { over: 0.03, neck: -4 }, log), sh = b.joint('upper_arm_r'), T = axisOf(b), near = T.point(0.42).addScaledVector(T.front, 0.1).setX(-0.265);
    return row(b, log, {
      far: V(sh.x - 0.03, 0.7, sh.z), out: Y.clone().negate(), path: (v, far) => ({ p: curve(far, V(sh.x - 0.06, lerp(far.y, near.y, 0.5), sh.z - 0.02), near, v), axis: V(0.12, 0.15, -1).normalize() }), twist: 0,
      pole: [V(-0.15, 0, -1), V(-0.35, 1, -0.3)], rhythm: ONE, levels: LATS, grips: 'r', gear: (frames) => [...dumbbells(12)(b, frames), proneGear()],
    });
  },

  // Гравитрон: колени на подушке, ладони к себе
  's1471': (fig, log) => {
    const G = { kind: 'gravitron', height: 2.2, half: 0.215, r: 0.0165, slope: 6 }, t = rad(G.slope);
    return pullUp(fig, log, {
      hold: held(fig, 14, log, G.r), bar: G.height, half: G.half, axis: V(Math.cos(t), Math.sin(t), 0),
      lean: [0, -13], spine: [[0, -2], [0, -3], [-1, -4], [-1, -4], [0, -2]], neck: [[-1, -4], [-1, -4], [-1, -4]],
      protraction: [6, -10], elevation: [6, -6], pole: [V(-0.1, 0, 1), V(-0.12, -1, 0.35)], top: 0.13,
      leg: (b, k) => legs(b, { thigh: lerp(0, -9, k), spread: 1, knee: lerp(92, 82, k), foot: -30 }), keep: (b) => b.joint('shin_r').z - 0.03,
      rhythm: ONE, levels: { ...LATS, biceps_brachii_long: 0.8, biceps_brachii_short: 0.8 }, after: (b) => ({ tracks: { pad: [round(b.joint('shin_r').y - 0.057)] } }), gear: () => [G],
    });
  },
};
