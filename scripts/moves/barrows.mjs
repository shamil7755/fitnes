// Тяги для спины: штанга в наклоне и со скамьи, гриф с концом на полу, Т-гриф на раме.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { LOOSE } from './lib/posterior-arms.mjs';
import { OVER, UNDER } from './lib/hang.mjs';
import { openHand } from './lib/hands.mjs';
import { axisOf, curve, row } from './lib/row.mjs';
import { root } from './lib/solve.mjs';
import { bent, rests } from './lib/still-rows.mjs';
import { Skin } from './lib/stretch-touch.mjs';
import { fromTop, held } from './lib/cablats1.mjs';
import { oneSide } from './lib/cablats2.mjs';
import { BENT, DOWN, LATS, PALMS_UP, UNDERHAND, UNDER_PAD, barRow, forearmOn, lean, leverRow, mineRow, onHigh, pinned, platesTo, rims } from './lib/barrows.mjs';
import { leverDown, pullover, seatRow } from './lib/barrows-machines.mjs';
import { untwist } from './lib/matroll-twist.mjs';

const SHAFT = 0.0145, SLEEVE = 0.025, LEGS = /^(thigh|shin|foot|toes)/, FRONT = /^(pelvis|spine|clavicle|scapula)/;

export const moves = {
  // ---------- стоя ----------
  // Ладони вверх, хват шире плеч: предплечья расходятся книзу, гриф быстро идёт к пупку
  'n898': (fig, log) => {
    const b = new Body(fig, { slant: 20, lim: PALMS_UP }), T = lean(b, log, { feet: { x: 0.15, z: 0, yaw: 10 }, hip: 0.79, lean: 64, neck: [-8, -8, -8] });
    return barRow(b, log, T, {
      half: 0.3, k: 0.72, axis: UNDER, twist: 85, wrist: [0, 4], pole: [V(-0.15, 0, -1), V(-0.2, 1, -0.5)], plates: [15],
      rhythm: fromTop({ up: 0.95, down: 2.3 }), levels: { ...BENT, ...UNDERHAND },
    });
  },

  // На скамье, гриф за её краем: блины опускаются ниже подушки, спина тянется сильнее
  'n802': (fig, log) => {
    const top = 0.43, b = new Body(fig, { slant: 10 }), T = lean(b, log, { feet: { x: 0.095, z: 0, y: top, yaw: 5 }, y: top, hip: top + 0.715, lean: 87, neck: [-9, -9, -9] });
    return barRow(b, log, T, { half: 0.27, k: 0.32, low: -0.01, bow: 0.015, rise: 0.85, plates: [20], gear: [{ kind: 'bench', top, width: 0.32, length: 1.25, thick: 0.07, from: -0.83, alone: true }] });
  },

  // Стоя рядом с грифом, кисть у самого замка: гриф идёт по дуге к боку
  'n504': (fig, log) => {
    const G = { kind: 'landmine', x: -0.33, y: 0.055, z: 0, hold: 1.7, plates: [10, 10] }, b = bent(new Body(fig, held(fig, log, SHAFT, 20)), log, { feet: { x: 0.14, z: 0, yaw: 8 }, hip: 0.79, lean: 54, share: 0.3 });
    Object.assign(b.arm.l, { protraction: 4, elevation: 0 });
    rests(b, log);
    const T = axisOf(b), far = V(G.x, T.s.y - 0.56, T.s.z - 0.04), c = T.point(0.6);
    G.z = round(far.z - Math.sqrt(G.hold ** 2 - (far.y - G.y) ** 2));
    return mineRow(b, log, G, {
      way: [far, null, V(G.x, c.y - 0.055, far.z - 0.15)], pole: [V(-0.3, 0, -1), V(-0.3, 1, -0.8)], protraction: [10, -14], rhythm: fromTop({ up: 1.3, top: 0.6 }),
      levels: oneSide(LATS, { lower_back: 0.4 }), near: (r) => { platesTo(b, log, G, LEGS, 'ног')(r); platesTo(b, log, G, /^upper_arm/, 'плеча')(r); },
    });
  },

  // Гриф между ног, корпус почти лежит: кисть сразу за блинами, наверху блины касаются низа груди
  'n82': (fig, log) => {
    const G = { kind: 'landmine', x: -0.035, y: 0.055, z: 0, hold: 1.715, plates: [10] }, b = bent(new Body(fig, held(fig, log, SHAFT, 24)), log, { feet: { x: 0.25, z: 0, yaw: 18 }, hip: 0.78, lean: 81, neck: [-9, -9, -9], share: 0.2 });
    Object.assign(b.arm.l, { protraction: 4, elevation: 0 });
    rests(b, log, { k: 0.9 });
    const T = axisOf(b), far = V(G.x, T.s.y - 0.55, T.s.z - 0.15), { on } = pinned(G);
    G.z = round(far.z - Math.sqrt(G.hold ** 2 - (far.y - G.y) ** 2));
    const chest = new Skin(b.fig.surface(b.world(), b.patch('chest', FRONT))), at = (a) => V(G.x, G.y + G.hold * Math.sin(a), G.z + G.hold * Math.cos(a));
    const a1 = root((a) => chest.low(rims(G, at(a))) + 1, rad(14), rad(15), 1e-3, 30), top = at(a1);
    log(`наверху гриф под ${(a1 * 57.3).toFixed(1)}°, рукоять ${top.toArray().map((x) => x.toFixed(3)).join(' ')}, от плеча назад ${(T.s.z - top.z).toFixed(3)}`);
    return mineRow(b, log, G, {
      way: [far, null, top], pole: [V(-0.4, 0, -1), V(-0.5, 1, -0.8)], protraction: [12, -14], rhythm: fromTop({ up: 1.2, top: 1.0, down: 2.2 }),
      levels: oneSide(LATS, { lower_back: 0.4 }), near: platesTo(b, log, G, LEGS, 'ног'),
    });
  },

  // Корпус поперёк грифа: хват сверху за толстый конец, левая нога впереди, на ней лежит левое предплечье
  'n1241': (fig, log) => {
    const G = { kind: 'landmine', x: -2.28, y: 0.055, z: 0, hold: 2.09, plates: [10, 10] }, b = new Body(fig, held(fig, log, SLEEVE, 12)), feet = { r: { x: 0.12, z: -0.42, yaw: 20, heel: 24 }, l: { x: 0.12, z: 0.27, yaw: 4 } };
    b.spine = { flexion: [0, 0, -1, -1, -1] };
    Object.assign(b.arm.l, { protraction: 6, elevation: 2 });
    stand(b, { feet, hip: 0.68, lean: 75, spine: [0, 0, -1, -1, -1], neck: [-8, -8, -8], load: [[0.25, V(-0.25, 0.35, 0.3)]], over: 0.24 }, log);
    forearmOn(b, log, { fingers: openHand(fig, LOOSE).fingers });
    const T = axisOf(b), sh = b.joint('upper_arm_r'), c = T.point(0.86);
    G.z = round(lerp(sh.z, c.z, 0.45));
    return mineRow(b, log, G, {
      way: [V(-0.21, sh.y - 0.57, sh.z - 0.02), null, V(-0.34, c.y - 0.03, c.z + 0.03)], twist: -90, wrist: [0, 6], pole: [V(-0.6, 0, -0.8), V(-0.6, 1, -0.6)], protraction: [16, -15], elevation: [2, -5], rhythm: tempo([{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.0 }]),
      levels: oneSide(LATS, { lower_back: 0.35 }), near: platesTo(b, log, G, LEGS, 'ног'),
    });
  },

  // Т-гриф на раме: широкий хват сверху, рычаг между ног, гриф быстро идёт к пупку
  'n1010': (fig, log) => {
    const deck = 0.07, G = { kind: 'brtbar', pivot: [0.17, 0], hold: 1.05, stem: 0.2, half: 0.3, deck, plates: [10, 10], peg: 1.5, low: 0 }, b = new Body(fig, { ...held(fig, log, SHAFT, 10), lim: {} });
    const T = lean(b, log, { feet: { x: 0.21, z: 0, y: deck, yaw: 12 }, y: deck, hip: deck + 0.79, lean: 62, neck: [-8, -8, -8], share: 0.5 });
    return leverRow(b, log, T, G, { k: 0.7, gap: 0.024, rhythm: fromTop({ up: 0.95, down: 2.3 }) });
  },

  // ---------- лёжа грудью на высокой скамье ----------
  // Гриф поднимается с пола, пока не упрётся в скамью снизу; корпус лежит и помочь не может
  'n1008': (fig, log) => {
    const half = 0.27, b = new Body(fig, { slant: 10 });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: 2 });
    const G = onHigh(b, log, { half }), T = axisOf(b), low = T.s.z - 0.02, y1 = G.top - G.thick - UNDER_PAD - 0.014 - 0.008, z1 = T.s.z - 0.2, floor = 0.225;
    return row(b, log, {
      far: V(-half, floor, low), out: DOWN, further: () => {}, path: (v, far) => ({ p: curve(far ?? V(-half, floor, low), V(-half, lerp(floor, y1, 0.55), low), V(-half, y1, z1), v), axis: OVER }), twist: -90, wrist: [0, 8],
      pole: [V(-0.8, 0, -0.6), V(-0.85, 1, -0.35)], protraction: [12, -16], rhythm: fromTop({ up: 1.3, top: 0.6, touch: 0.45 }), levels: { ...LATS, trapezius_middle: 0.6, rhomboids: 0.6 },
      track: (_, v, p) => ({ bar: [round(p.y), round(p.z)] }), gear: () => [{ kind: 'barbell', plates: [20] }, G],
    });
  },

  // Середина грифа опущена и обходит скамью снизу: кисти поднимаются выше её нижнего края, локти идут дальше за спину
  'n442': (fig, log) => {
    const half = 0.29, camber = 0.1, b = new Body(fig, { slant: 10 });
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: 2 });
    const G = onHigh(b, log, { half }), T = axisOf(b), low = T.s.z - 0.02, y1 = G.top - G.thick - UNDER_PAD - 0.014 - 0.02 + camber, z1 = T.s.z - 0.24, floor = 0.225;
    return row(b, log, {
      far: V(-half, floor, low), out: DOWN, further: () => {}, path: (v, far) => ({ p: curve(far ?? V(-half, floor, low), V(-half, lerp(floor, y1, 0.55), low), V(-half, y1, z1), v), axis: OVER }), twist: -90, wrist: [0, 8],
      pole: [V(-0.6, 0, -0.8), V(-0.55, 1, -0.5)], protraction: [12, -18], rhythm: fromTop({ up: 1.4, top: 1.0, down: 2.1, touch: 0.45 }), levels: { ...LATS, trapezius_middle: 0.6, rhomboids: 0.6 },
      track: (_, v, p) => ({ bar: [round(p.y), round(p.z)] }), gear: () => [{ kind: 'brcamber', plates: [20], drop: camber, inside: 0.2 }, G],
    });
  },

  // ---------- тренажёры сидя ----------
  // Грудь на упоре, два рычага по бокам: ручки идут к нижним рёбрам, лопатки сходятся
  'n1459': (fig, log) => seatRow(fig, log, {
    hold: 'side', half: 0.25, k: 0.5, gap: 0.012, slant: 16, pad: true, lean: 4, foot: [0.06, 0.3, 22, 0.2], tower: 0.92, pole: [V(-0.8, -1, 0), V(-0.55, -0.5, -1)], levels: { ...LATS, rhomboids: 0.6, trapezius_middle: 0.6 },
  }),
  // Рычаг посередине, две параллельные ручки рядом: локти вдоль боков, ручки к животу
  'n1166': (fig, log) => seatRow(fig, log, {
    hold: 'v', half: 0.066, k: 0.6, gap: 0.075, slant: 16, lean: 2, foot: [0.215, 0.7, 62, 0.145], tower: 1.16, pole: [V(-0.6, -1, 0), V(-0.4, -0.7, -1)],
  }),
  // Тот же рычаг с коротким грифом: ладони вверх, гриф к низу живота
  'n1167': (fig, log) => seatRow(fig, log, {
    hold: 'bar', half: 0.11, k: 0.71, gap: 0.03, lean: 2, foot: [0.215, 0.7, 62, 0.145], tower: 1.16, slant: 22, twist: 85, r: 0.0145, pole: [V(-0.15, -1, 0), V(-0.1, -0.8, -1)], lim: PALMS_UP, levels: { ...LATS, ...UNDERHAND },
  }),
  // Оси рычагов выше головы сидящего и впереди: рукояти идут сверху почти отвесно к верху груди, блины с другой стороны оси поднимаются
  'n1652': (fig, log) => leverDown(fig, log, { axle: [1.42, 0.92], half: 0.35, tilt: 12, k: 0.06, gap: 0.05, plates: [15, 10] }),
  // Ось ниже, на уровне груди: рукояти идут по диагонали, сверху-спереди к корпусу; груз — стопка плиток со штифтом
  'n422': (fig, log) => leverDown(fig, log, { axle: [1.07, 0.95], half: 0.3, tilt: 10, k: 0.2, gap: 0.05, pin: true, lean: -6, lift: 0.7, slant: 6, pole: [V(-0.8, -0.8, 0), V(-0.6, -1, -0.1)], rhythm: fromTop({ up: 1.45, top: 0.7 }) }),
  // Локти на подушках: рычаг ходит вокруг плеч от места над головой до живота
  'n1263': (fig, log) => {
    const res = pullover(fig, log, {
      seat: { top: 0.45, width: 0.3, thick: 0.07, tilt: 84, back: 0.72, seat: 0.34, rise: 0 }, feet: { x: 0.17, z: 0.47, yaw: 9 }, to: [64, -82], rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.75 }, { id: 'top', dur: 0.45 }, { id: 'down', dur: 2.3 }]),
      levels: { latissimus_dorsi: 1, teres_major: 0.85, pectoralis_major_abdominal: 0.5, pectoralis_major_sternocostal: 0.45, deltoid_posterior: 0.45, trapezius_lower: 0.4, triceps_long: 0.35 },
    });
    // ладони держат перекладину сверху: предплечья скручены почти до предела, часть поворота берёт запястье
    return { ...res, frames: ['r', 'l'].reduce((f, s) => untwist(fig, f, s, { limit: 172, soft: 6, log }), res.frames) };
  },
};
