// Отжимания с опорой и снарядами: блоки, параллетсы, гантели, гиря, блин на спине, фитбол, гриф на высоте, скамья, стена; подъёмы с предплечий на ладони.
import { MAT, Prone, SPINE, V, clock, cm, ease, elbow, film, lerp, level, palm, placed } from './lib/pushfloor.mjs';
import { stand, tune, wave } from './lib/pushfloor-flow.mjs';
import { climb } from './lib/pushgear-climb.mjs';
import { overKettle } from './lib/pushgear-kettle.mjs';
import { bones } from './lib/flow-limbs.mjs';
import { round } from './lib/kit.mjs';
import { armPart, lowest } from './lib/prone.mjs';
import { mat } from './lib/pushups.mjs';
import { openHand } from './lib/hands.mjs';
import { root } from './lib/solve.mjs';
import { SHAFT, barUnder, dip, handle, leanOver, onBack, over } from './lib/pushgear.mjs';

const WORK = { chest: 1, triceps: 0.5, deltoid_anterior: 0.5, abs: 0.25 };
const KNURL = 0.0165;

/**
 * Руки на грифе, который лежит в низких стойках: half — середина ладони от середины грифа, axis — вдоль грифа от большого пальца к мизинцу правой руки, tilt — наклон пясти,
 * down — на сколько ниже плеч гриф касается груди, near — от его оси до кожи внизу (если между ними кисти — больше). how, blades, levels — как в dip.
 */
function onBar(fig, log, { half, under = false, tilt, slant = 12, down, near = 0.018, how, blades, levels, bend }) {
  const y = 0.62, r = SHAFT, H = handle(fig, log, { r, slant, axis: V(under ? 1 : -1, 0, 0), tilt }), b = new Prone(fig, { hand: H, floor: 0, feet: { x: 0.105 } }), soles = [51, 47];
  const low = barUnder(b, (h) => { b.blades(blades?.[0] ?? -13); b.lay({ at: V(0, h, 1), phi: soles[0] }); }, { y, near, down }), z = low.z, spot = H.on(V(-half, y, z)), bar = [round(y), round(z)];
  log(`гриф в ${(z * 100).toFixed(1)} см впереди носков, плечи внизу на ${(low.y * 100).toFixed(1)}`);
  return dip(b, log, { spot, soles, low: low.y, from: [0.8, 1.12], how, blades, levels, bend, tracks: () => ({ bar }), gear: () => [{ kind: 'lowbar', height: y, z: round(z), half: 0.6, r, hooks: true }, { kind: 'barbell', plates: [] }] });
}

/** Планка на предплечьях (low) и прямые руки с теми же ладонями (top): локти внизу — точно под плечами, предплечья лежат на коврике. half — ладонь от середины, м. */
function forearms(fig, log, { half = 0.2, feet = 0.1 } = {}) {
  const H = palm(fig, log, 0), b = new Prone(fig, { hand: H, feet: { x: feet } }), spot = placed(H, half, 1.565), under = (o) => lowest(o, armPart(o, 'r')) - o.floor;
  const base = { line: 2, knee: 3, spine: SPINE, neck: [-4, -4, -4], blades: 8, lift: -4 };
  const low = tune(b, { ...base, id: 'на предплечьях', elbow: 96, phi: 60, tuck: 3 }, ['elbow', 'phi', 'tuck'], (o) => [(under(o) + 0.004) * 100, (o.joint('upper_arm_r').z - o.joint('forearm_r').z) * 100, (o.joint('forearm_r').x + half) * 100], spot);
  log(`на предплечьях: локоть ${low.elbow.toFixed(1)}°, подошвы ${low.phi.toFixed(1)}°, локти на ${low.tuck.toFixed(1)}°`);
  return { b, H, spot, low, top: { ...base, id: 'на ладонях', elbow: 7, phi: 68, tuck: 16 }, under };
}

export const moves = {
  // Ладони на блоках: грудь проходит между ними ниже ладоней
  'n1490': (fig, log) => {
    const H = palm(fig, log, 10), top = MAT + 0.1, b = new Prone(fig, { hand: H }), spot = placed(H, 0.33, 1.125, top), c = spot.p.clone().addScaledVector(H.ahead, 0.082);
    return dip(b, log, {
      spot, low: (o) => o.gapOf() - 0.05, how: { straight: elbow(38), bent: elbow(42, 0.75) }, levels: WORK,
      gear: (o) => [mat(o, { from: -0.12, width: 1.06 }), { kind: 'pushblocks', x: round(-c.x), z: round(c.z), width: 0.24, depth: 0.3, height: round(top - MAT), floor: MAT, turn: 0 }],
    });
  },

  // Параллельные рукояти, ладони друг к другу, локти идут назад вдоль тела
  'n1162': (fig, log) => {
    const r = 0.019, H = handle(fig, log, { r, axis: V(0, 0, -1), tilt: 24 }), b = new Prone(fig, { hand: H }), y = MAT + 0.105, z = 1.1, spot = H.on(V(-0.25, y, z));
    return dip(b, log, {
      spot, low: (o) => o.gapOf() - 0.065, how: { straight: elbow(18), bent: elbow(16, 0.75) }, levels: { ...WORK, abs: 0.35 },
      gear: (o) => [mat(o, { from: -0.12 }), { kind: 'parallettes', x: 0.25, z, y: round(y), length: 0.36, r, floor: MAT }],
    });
  },

  // Гантели стоят на полу гранями, рукояти чуть развёрнуты: локти уходят назад и в стороны
  'n1068': (fig, log) => {
    const H = handle(fig, log, { r: KNURL, axis: V(-0.35, 0, -1), tilt: 24 }), b = new Prone(fig, { hand: H }), spot = H.on(V(-0.3, MAT + 0.071, 1.14));
    b.grasp(H.own);
    return dip(b, log, {
      spot, low: (o) => o.gapOf() - 0.05, how: { straight: elbow(38), bent: elbow(42, 0.75) }, levels: WORK, tracks: (o) => ({ grip: o.grip('r', o.world()) }),
      gear: (o) => [mat(o, { from: -0.12, width: 1 }), { kind: 'dumbbells', kg: 20, r: KNURL, spin: o.upright('r') }],
    });
  },

  // Обе ладони — на верхней голове одной гантели, стоящей на полу торцом; локти прижаты
  'n177': (fig, log) => {
    const kg = 24, tall = 0.128 + 2 * 0.097, top = MAT + tall, dir = V(0.42, 0, 1), z = 1.05;
    // кисти сходятся углом; пальцы свешены через край головы и от пясти чуть отведены наружу, большие лежат вдоль ладоней: руки не заходят друг за друга
    const H = openHand(fig, { spread: 1, curl: [6, 45, 22], thumb: { thumb_01: { flexion: 0, abduction: -22, rotation: 4 }, thumb_02: { flexion: 28 }, thumb_03: { flexion: 6 } } }, log), b = new Prone(fig, { hand: H });
    for (const f of ['index', 'middle', 'ring', 'little']) H.fingers[`${f}_01`].spread += 15;
    const spot = { p: V(-0.082, top - 0.002 + H.lift, z), q: H.turn(V(0, 1, 0), dir), ahead: dir.clone().normalize() }, bell = [0, round(MAT + tall / 2), round(z + 0.05), 0, 0, round(Math.SQRT1_2, 1e5), round(Math.SQRT1_2, 1e5)];
    return dip(b, log, {
      spot, soles: [52, 60], from: [0.56, 0.86], low: (o) => over(o, top) - 0.045, how: { straight: elbow(56), bent: elbow(46, 0.75) }, blades: [-2, 20], levels: { triceps: 1, chest: 0.6, deltoid_anterior: 0.5, abs: 0.35 },
      tracks: () => ({ bell }), gear: (o) => [mat(o, { from: -0.12 }), { kind: 'dumbbell', kg, r: KNURL }],
    });
  },

  // Руки на грифе: на ширине плеч, широко, рядом и ладонями вверх
  'n351': (fig, log) => onBar(fig, log, { half: 0.25, tilt: 56, down: 0.165, how: { straight: elbow(36), bent: elbow(34, 0.75) }, levels: WORK }),
  'n353': (fig, log) => onBar(fig, log, { half: 0.44, tilt: 40, down: 0.11, how: { straight: elbow(62), bent: elbow(78, 0.75) }, levels: { ...WORK, triceps: 0.4 } }),
  'n349': (fig, log) => onBar(fig, log, { half: 0.075, tilt: 60, down: 0.2, near: 0.1, how: { straight: elbow(54), bent: elbow(50, 0.75) }, blades: [-4, 18], levels: { triceps: 1, chest: 0.6, deltoid_anterior: 0.5, abs: 0.25 } }),
  'n352': (fig, log) => onBar(fig, log, { half: 0.22, under: true, tilt: -24, down: 0.21, how: { straight: elbow(16), bent: elbow(18, 0.75) }, levels: { ...WORK, biceps: 0.3 } }),

  // Блин лежит между лопатками; тело — как в обычном отжимании, локти под 45 градусов
  'n1555': (fig, log) => {
    const H = palm(fig, log, 10), b = new Prone(fig, { hand: H, feet: { x: 0.1 } }), kg = 10, plate = onBack(b, { r: 0.1625, w: 0.03, down: 0.165 });
    return dip(b, log, {
      spot: placed(H, 0.3, 1.142), low: (o) => o.gapOf() - 0.035, how: { straight: elbow(38), bent: elbow(45, 0.75) }, levels: { ...WORK, abs: 0.35 }, time: [['down', 2.2], ['touch', 0.2], ['up', 1.4], ['top', 0.4]],
      watch: () => `блин ${plate().map((v) => v.toFixed(3)).join(' ')}`, tracks: () => ({ plate: plate() }), gear: (o) => [mat(o, { from: -0.12, width: 1 }), { kind: 'oneplate', kg }],
    });
  },

  // Носки на мяче: когда тело идёт вниз, мяч чуть прокатывается вперёд, и предплечья остаются отвесными
  'n569': (fig, log) => {
    const R = 0.275, FLAT = 0.012, deck = 2 * R - FLAT - 0.012, roll = 0.07, H = palm(fig, log, 16), b = new Prone(fig, { hand: H, floor: deck, feet: { x: 0.078 }, neck: -8 }), spot = placed(H, 0.42, 1.27, MAT);
    const toes = (u) => roll * (1 - u); // носки едут вместе с верхом мяча, его середина — вдвое медленнее
    return dip(b, log, {
      spot, soles: [77, 72], from: [0.24, 0.5], low: (o) => Math.min(over(o, MAT), over(o, MAT, 'face')) - 0.035, how: { straight: elbow(55), bent: elbow(58, 0.75) }, levels: { ...WORK, deltoid_anterior: 0.6, abs: 0.35 },
      lay: (u) => { b.feet = { r: { x: 0.078, z: toes(u) }, l: { x: 0.078, z: toes(u) } }; return {}; }, time: [['down', 2], ['touch', 0.25], ['up', 1.4], ['top', 1]],
      tracks: (o, u) => { const d = toes(u) / 2; return { ball: [0, round(R - FLAT), round(d + roll / 4), round(d / R, 1e5)] }; },
      gear: (o) => [mat(o, { from: 0.55, width: 1.14 }), { kind: 'ball', r: R, flat: FLAT }],
    });
  },

  // Уголок: таз высоко, голова опускается между ладоней к полу и чуть вперёд, локти идут назад
  'n994': (fig, log) => {
    const H = palm(fig, log, 6), b = new Prone(fig, { hand: H, feet: { x: 0.1 } }), spot = placed(H, 0.24, 0.85), how = { straight: elbow(24), bent: elbow(24, 0.3) };
    const top = { line: 103, knee: 3, elbow: 7, phi: 42, spine: [2, 2, 1, 0, 0], neck: [2, 2, 2], blades: 2, lift: 4 };
    b.origin = () => { b.pitch = 138; b.shift.set(0, 0.9, 0.3); stand(b, top, spot, how); return top; }; // ладони слишком близко к стопам, чтобы начинать с прямого упора
    const low = tune(b, { ...top, id: 'внизу', line: 98, elbow: 100, phi: 51, blades: -4 }, ['elbow', 'line'], (o) => [(o.gapOf('face') - 0.025) * 100, (o.joint('upper_arm_r').z - spot.p.z - 0.04) * 100], spot, how);
    log(`внизу локоть ${low.elbow.toFixed(0)}°, излом ${low.line.toFixed(0)}°`);
    return wave(b, log, {
      spot, how, levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, triceps: 0.6, chest: 0.35, abs: 0.25 }, watch: (o) => `голова над ковриком ${cm(o.gapOf('face'))}`,
      phases: [['top', 0.4], ['down', 2.1], ['touch', 0.2], ['up', 1.4]], keys: [{ ...top, id: 'вверху', t: 0 }, { ...top, t: 0.4 }, { ...low, t: 2.5 }, { ...low, t: 2.7 }],
      gear: () => [{ kind: 'mat', width: 0.9, length: 1.6, thick: MAT, z: 0.62 }],
    });
  },

  // Ладони на скамье, руки прямые: двигаются только лопатки
  'n1454': (fig, log) => {
    const BENCH = { kind: 'bench', top: 0.43, width: 0.29, length: 1.2, thick: 0.075, from: -0.6, alone: true }, H = palm(fig, log, 4), b = new Prone(fig, { hand: H, floor: 0, feet: { x: 0.105 } });
    const spot = placed(H, 0.245, 1.0, BENCH.top - 0.004), how = { straight: elbow(37), bent: elbow(37) }, ends = [-15, 22], soles = [56, 55];
    const pose = (u) => { b.blades(lerp(...ends, u)); b.spine = { flexion: [-1, -2, lerp(-2, 1, u), lerp(-2.5, 3, u), lerp(-1.5, 3, u)] }; level(b, (at) => b.lay({ at, phi: lerp(...soles, u) }), { z: 1.1, spot, bend: 4 }, 0.95); b.props(spot, how); };
    for (const u of [0, 0.5, 1]) { pose(u); log(`${u}: ${b.text()}`); }
    const time = clock([['touch', 0.4], ['up', 1.3], ['top', 0.5], ['down', 1.5]]);
    return film(b, log, {
      dur: time.total, phases: time.phases, levels: { chest: 1, deltoid_anterior: 0.45, serratus_anterior: 0.35, triceps: 0.2, abs: 0.2 },
      pose: (t) => { const k = time.k(t); pose(k.id === 'touch' ? 0 : k.id === 'top' ? 1 : k.id === 'up' ? ease(k.x, 0, 1) : 1 - ease(k.x, 0, 1)); },
      gear: () => [{ ...BENCH, at: [0, round(spot.p.z + 0.055), 90] }],
    });
  },

  // Стоя лицом к стене в шаге от неё: тело — прямая линия от пяток, внизу пятки чуть отрываются от пола
  'n1063': (fig, log) => {
    const H = openHand(fig, { spread: 5 }, log), far = 0.74, yaw = 8, dir = V(-Math.sin((yaw * Math.PI) / 180), 1, 0), spot = { p: V(-0.29, 1.24, far - H.lift), q: H.turn(V(0, 0, -1), dir), ahead: dir };
    const b = new Prone(fig, { hand: H, floor: 0, feet: { x: 0.1, yaw: 6 }, neck: -3 }), how = { straight: V(-0.62, -0.76, -0.1), bent: V(-0.62, -0.7, -0.35) }, heels = [13, 0];
    const body = (z, u) => { b.blades(lerp(-13, 8, u)); leanOver(b, { z, phi: lerp(...heels, u) }); };
    const gap = (re) => { const P = b.surface(b.patch('спереди ' + re, re)); let z = -Infinity; for (let i = 2; i < P.length; i += 3) z = Math.max(z, P[i]); return far - z; }, face = () => Math.min(gap(/^(head|neck)/), gap(/^(spine|scapula|clavicle|pelvis)/));
    const top = root((z) => { body(z, 1); b.prop('r', spot, how); return (b.info.r.S.distanceTo(spot.p) - bones(fig, 'arm', 'r').span(7)) * 100; }, 0.24, 0.25, 1e-3), low = root((z) => { body(z, 0); return (face() - 0.045) * 100; }, 0.45, 0.46, 1e-3);
    const pose = (u) => { body(lerp(low, top, u), u); b.props(spot, how); };
    for (const u of [0, 0.5, 1]) { pose(u); log(`${u}: до стены ${cm(face())} см, плечи ${b.text()}`); }
    const time = clock([['touch', 0.3], ['up', 1.3], ['top', 0.4], ['down', 1.8]]);
    return film(b, log, {
      dur: time.total, phases: time.phases, levels: { ...WORK, abs: 0.2 }, pose: (t) => { const k = time.k(t); pose(k.id === 'touch' ? 0 : k.id === 'top' ? 1 : k.id === 'up' ? ease(k.x, 0, 1) : 1 - ease(k.x, 0, 1)); },
      gear: () => [{ kind: 'wall', z: far, width: 1.2, height: 1.85 }],
    });
  },

  // Планка на предплечьях → обе руки разом разгибаются, ладони остаются на месте → предплечья плавно ложатся обратно
  'n90': (fig, log) => {
    const { b, H, spot, low, top, under } = forearms(fig, log);
    return wave(b, log, {
      spot, levels: { abs: 1, triceps: 0.6, chest: 0.5, deltoid_anterior: 0.5, obliques: 0.35 }, watch: (o) => `предплечье над ковриком ${cm(under(o))}`,
      phases: [['touch', 0.5], ['up', 1.3], ['top', 0.4], ['down', 2]], keys: [{ ...low, t: 0 }, { ...low, t: 0.5 }, { ...top, t: 1.8 }, { ...top, t: 2.2 }], gear: (o) => [mat(o, { from: -0.12, more: 0.02 })],
    });
  },

  // Одна ладонь на полу, другая на дужке гири: взрывной толчок перебрасывает тело на другую сторону, руки меняются
  'n549': (fig, log) => overKettle(fig, log, { kg: 12, bell: { low: 0.236, r: 0.016 }, levels: { ...WORK, triceps: 0.6, deltoid_anterior: 0.6, abs: 0.3 } }),

  // С предплечий на ладони по одной руке, потом так же обратно; в следующий раз начинает другая рука
  'n1276': (fig, log) => {
    const { b, spot, low } = forearms(fig, log, { feet: 0.2 });
    return climb(b, log, { front: spot, under: placed(palm(fig, null, 8), 0.22, 1.16), low, levels: { abs: 1, triceps: 0.6, chest: 0.5, deltoid_anterior: 0.5, obliques: 0.4 } });
  },
};
