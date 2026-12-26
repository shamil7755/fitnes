// Вращения плеча на блоке, растягивание резины перед собой, шраги с разным снарядом и тяги к подбородку на блоке и с резиной.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, Z, along, at, cm, elbowTo, flip, flipQ, toLine } from './lib/body.mjs';
import { sit, stand } from './lib/base.mjs';
import { onWaist } from './lib/cablecurls-hold.mjs';
import { arc } from './lib/cablefly.mjs';
import { barEnd, shortest } from './lib/cable.mjs';
import { padOn } from './lib/calves-raise.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL } from './lib/elbow.mjs';
import { SOFT } from './lib/gait.mjs';
import { gripFor } from './lib/grip.mjs';
import { openHand, planted } from './lib/hands.mjs';
import { OVER } from './lib/hang.mjs';
import { curve, press, row } from './lib/row.mjs';
import { strip, underfoot } from './lib/rotators-band.mjs';
import { turnOut } from './lib/rotators-turn.mjs';
import { Girdle, shrug } from './lib/traps-shrug.mjs';
import { onLap } from './lib/yoga-floor.mjs';

/** Шраги: наверху задержаться, опускать медленнее, чем поднимать. Цикл начинается наверху. */
const SHRUG = [{ id: 'top', dur: 0.8 }, { id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.0 }];
/** Мощные шраги: вверх резко, вниз спокойно. */
const FAST = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 0.6 }];
const TRAPS = { trapezius_upper: 1, levator_scapulae: 0.6, trapezius_middle: 0.5, forearm: 0.3 };
/** Вращения: спокойно, без рывка. */
const TURN = [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }];
const LOW = { elevation: -7, upward: 0, protraction: 0 }, HIGH = { elevation: 23, upward: 10, protraction: -12 };
const FEET = { x: 0.13, z: 0, yaw: 10 }, BAR = 0.014;

/**
 * Шраги из виса: корпус чуть наклонён, гриф касается бёдер; вместе с плечами корпус немного выпрямляется.
 * half — половина ширины хвата, lean и hip — наклон и высота таза [внизу, наверху].
 */
function hangShrug(fig, log, { half, slant, lean, hip, plates, feet = FEET }) {
  const b = new Girdle(fig, { slant }), legs = b.patch('front', /^(thigh|pelvis|spine)/), bar = V(0, 0.75, 0.2);
  const pose = (u) => stand(b, { feet, hip: lerp(hip[0], hip[1], u), lean: lerp(lean[0], lean[1], u), spine: 0, neck: lerp(-7, -4, u), load: [[0.7, bar]] });
  // место грифа у кожи; сам он идёт ровно, поэтому между краями — прямая, которая нигде не задевает тело
  const touch = (u) => {
    b.girdle(LOW, HIGH, u);
    for (let i = 0; i < 12; i++) {
      pose(u);
      const s = b.joint('upper_arm_r');
      bar.z = press(b, legs, V(0, bar.y, 0.5), Z.clone().negate(), BAR + 0.004, 0.25).z;
      bar.y = s.y - Math.sqrt(0.597 ** 2 - (half + s.x) ** 2 - (bar.z - s.z) ** 2);
    }
    return [bar.y, bar.z];
  };
  const N = 10, spots = Array.from({ length: N + 1 }, (_, i) => touch(i / N)), line = (u) => lerp(spots[0][1], spots[N][1], u), off = Math.max(...spots.map(([, z], i) => z - line(i / N)));
  const body = (u) => { bar.set(0, lerp(spots[0][0], spots[N][0], u), line(u) + off); for (let i = 0; i < 2; i++) pose(u); };
  log(`гриф у кожи (высота, z): ${spots.map((p) => p.map(cm).join(' ')).join(' | ')}; отступ ${cm(off)}`);
  return shrug(b, log, {
    low: LOW, high: HIGH, body, start: V(-(half - 0.17) / 0.6, -1, 0).normalize(), axis: () => OVER, pole: V(-0.6, 0, -1),
    where: (h) => [(h.hold.x + half) * 1000, (h.hold.z - bar.z) * 1000],
    track: (_, h) => ({ at: { r: V(-half, h.hold.y, bar.z) }, tracks: { bar: [round(h.hold.y), round(bar.z)] } }),
    rhythm: tempo(FAST), levels: { ...TRAPS, erector_spinae: 0.35, gluteal: 0.15, hamstring: 0.1 }, gear: () => [{ kind: 'barbell', plates }],
  });
}

/** Прямая рукоять на нижнем блоке: длина троса — по кадрам. */
const barColumn = (b, own) => (frames) => { const C = { kind: 'column', pulley: 0.2, hold: 'bar', r: 0.0145, ...own }; return [{ ...C, rope: shortest(C, frames.map((f) => barEnd(C, b.hand('r', f.world).hold))) }]; };

/** Тяга к подбородку: рукоять идёт вдоль тела от бёдер к груди, пока локти не поднимутся до плеч. half — половина расстояния между кулаками, tilt — насколько кулаки наверху наклонены мизинцами вниз. */
function upright(b, log, { half, load, tilt = 0, feet = FEET, hip = 0.879, levels, gear }) {
  const weight = V(0, 0.95, 0.14);
  stand(b, { feet, hip, lean: 1, spine: 0, neck: [-1, -1, -1], load: load ? [[load, weight]] : [] }, log);
  const front = b.patch('front', /^(thigh|pelvis|spine|scapula|clavicle)/), skin = (y, gap) => press(b, front, V(0, y, 0.45), Z.clone().negate(), BAR + gap, half + 0.05).z;
  const y0 = 0.78, y1 = 1.19, low = V(-half, y0, skin(y0, 0.012)), mid = V(-half, 0.98, skin(0.98, 0.05)), top = V(-half, y1, skin(y1, 0.03));
  return row(b, log, {
    far: low, out: Y.clone().negate(), path: (v, far) => ({ p: curve(far, mid, top, v), axis: V(-1, -tilt * v, 0).normalize() }), twist: -90, straight: 8,
    protraction: [0, 0], elevation: [-6, 10], body: (u) => { for (const s of SIDES) b.arm[s].upward = lerp(0, 12, u); },
    pole: [V(-0.8, 0, -0.2), V(-0.9, 1, -0.1)], grips: 'r',
    rhythm: tempo([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]), levels, gear,
    near: ({ frames }) => {
      const gaps = frames.map((f) => { const p = b.hand('r', f.world).hold; return toLine(b.surface(front, f.world), V(-half, p.y, p.z), V(half, p.y, p.z)).gap - BAR; }), h = b.hand('r', frames[0].world);
      log(`рукоять до тела: ${cm(Math.min(...gaps))}…${cm(Math.max(...gaps))} см; наверху плечо на ${cm(h.shoulder.y)}, локоть на ${cm(h.elbow.y)}, рукоять на ${cm(h.hold.y)} см`);
    },
  });
}

export const moves = {
  // Гриф за спиной, ладони смотрят назад: он скользит вдоль ягодиц
  'barbell-shrug-behind': (fig, log) => {
    const b = new Girdle(fig, { slant: 12 }), half = 0.28, load = V(0, 0.8, -0.14);
    b.girdle(LOW, HIGH, 0);
    for (let i = 0; i < 2; i++) stand(b, { feet: FEET, hip: 0.874, lean: 3, spine: 0, neck: [-1, -1, -1], load: [[0.25, load]] }, i ? log : null);
    const back = b.patch('rear', /^(thigh|pelvis|spine)/), y0 = b.joint('upper_arm_r').y - 0.59;
    const z = Math.min(...[-0.01, 0.01, 0.03, 0.05, 0.07].map((d) => press(b, back, V(0, y0 + d, -0.45), Z, BAR + 0.004, 0.3).z));
    log(`гриф в ${cm(z)} см, плечи z ${cm(b.joint('upper_arm_r').z)}`);
    return shrug(b, log, {
      low: LOW, high: HIGH, start: V(-0.15, -1, -0.3).normalize(), axis: () => OVER, pole: V(-0.7, 0, -1),
      where: (h) => [(h.hold.x + half) * 1000, (h.hold.z - z) * 1000],
      track: (_, h) => ({ at: { r: V(-half, h.hold.y, z) }, tracks: { bar: [round(h.hold.y), round(z)] } }),
      rhythm: tempo(SHRUG), levels: TRAPS, gear: () => [{ kind: 'barbell', plates: [20] }],
    });
  },

  // Хват на ширине плеч, гриф висит у середины бёдер, корпус чуть наклонён
  'clean-shrug': (fig, log) => hangShrug(fig, log, { half: 0.25, slant: 12, lean: [25, 14], hip: [0.826, 0.859], plates: [20, 10] }),
  // То же очень широким хватом: гриф выше, у верха бёдер
  'snatch-grip-shrug': (fig, log) => hangShrug(fig, log, { half: 0.42, slant: 30, lean: [25, 14], hip: [0.826, 0.859], plates: [20] }),

  // Прямая рукоять на нижнем блоке: трос тянет её вниз и вперёд, руки прямые
  'cable-shrug': (fig, log) => {
    const b = new Girdle(fig, { slant: 12 }), half = 0.23, load = V(0, 0.8, 0.16);
    b.girdle(LOW, HIGH, 0);
    for (let i = 0; i < 2; i++) stand(b, { feet: FEET, hip: 0.879, lean: 0, spine: 0, neck: [-1, -1, -1], load: [[0.12, load]] }, i ? log : null);
    const legs = b.patch('front', /^(thigh|pelvis|spine)/), y0 = b.joint('upper_arm_r').y - 0.59;
    const z = Math.max(...[0, 0.02, 0.04, 0.06, 0.08].map((d) => press(b, legs, V(0, y0 + d, 0.4), Z.clone().negate(), BAR + 0.012, 0.25).z));
    return shrug(b, log, {
      low: LOW, high: HIGH, start: V(-0.08, -1, 0.2).normalize(), axis: () => OVER, pole: V(-0.6, 0, -1), grips: 'r',
      where: (h) => [(h.hold.x + half) * 1000, (h.hold.z - z) * 1000], track: (_, h) => ({ at: { r: V(-half, h.hold.y, z) } }),
      rhythm: tempo(SHRUG), levels: TRAPS, gear: barColumn(b, { z: 0.62, width: 0.62 }),
    });
  },

  // Та же рукоять идёт вдоль тела к груди, локти ведут вверх и в стороны
  'cable-upright-row': (fig, log) => {
    const b = new Girdle(fig, { slant: 16 });
    return upright(b, log, { half: 0.24, load: 0.1, levels: { deltoid_lateral: 1, trapezius_upper: 0.9, deltoid_anterior: 0.4, biceps: 0.3, forearm: 0.2 }, gear: barColumn(b, { z: 0.66, width: 0.66 }) });
  },

  // Лента под стопами, её концы — в кулаках
  'band-upright-row': (fig, log) => {
    const r = 0.008, b = new Girdle(fig, { ...gripFor(fig, r, 16, log), slant: 16 });
    return upright(b, log, { half: 0.205, load: 0, tilt: 0.4, feet: { x: 0.17, z: 0, yaw: 12 }, hip: 0.872, levels: { deltoid_lateral: 1, trapezius_upper: 0.9, deltoid_anterior: 0.4, biceps: 0.3, forearm: 0.2 }, gear: (frames, tracks) => [underfoot(b, frames, tracks, { width: 0.045, thick: 0.004 }, log)] });
  },

  // Подушки тренажёра для икр лежат на плечах, стопы стоят на площадке целиком, руки свободно висят
  'calf-machine-shrug': (fig, log) => {
    const G = { kind: 'calfstand', step: [0.16, -0.09], pad: [0.15, 0, 0, 5], hand: [0.2, -0.07, 0, 25], r: 0.0155, low: 0 }, b = new Girdle(fig);
    for (const s of SIDES) b.fingers[s] = SOFT;
    b.setArms({ flexion: 0, abduction: 9, rotation: 0, elbow: 12, supination: -80, hand: 0 });
    b.girdle(LOW, HIGH, 0);
    stand(b, { feet: { x: 0.115, z: -0.005, y: G.step[0], yaw: 6 }, hip: 0.878 + G.step[0], lean: 1, spine: 0, neck: [0, -1, -1] }, log);
    const zp = b.joint('upper_arm_r').z - 0.012;
    const pose = (u) => {
      b.girdle(LOW, HIGH, u);
      // лопатка поворачивается, а рука остаётся висеть отвесно
      const own = V(-0.13, -1, 0.03).normalize();
      b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), own, 40), along(h.wrist.clone().sub(h.elbow).normalize(), V(-0.02, -1, 0.2).normalize(), 40), along(h.dir, V(0.1, 0, -1).normalize(), 12), (h.a.elbow - 12) * 3], { iters: 60 });
      b.mirror('r', ['arm']);
      return padOn(b, { x: [0.1, 0.2], z: [zp - 0.09, zp + 0.09], roll: G.pad[3], sink: 0.016 });
    };
    const down = pose(0);
    for (const u of [0, 0.5, 1]) log(`u ${u}: подушка ${cm(pose(u))}, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, ${b.text()}`);
    // высота каретки считается от плечевых суставов внизу: рукояти остаются на своём месте у подушек
    const from = 1.38 + G.step[0];
    G.pad[1] = round(down - from); G.pad[2] = round(zp); G.hand[1] = round(G.pad[1] - 0.1); G.hand[2] = round(zp + 0.27); G.low = round(from);
    return cycle(b, log, { rhythm: tempo(SHRUG), levels: { trapezius_upper: 1, levator_scapulae: 0.6, trapezius_middle: 0.5 }, pose: (u) => ({ tracks: { ride: [round(from + pose(u) - down)] } }), gear: () => [G] });
  },

  // Стойка слева, рукоять в правой руке: предплечье уходит от живота наружу, локоть остаётся у бока
  'cable-external-rotation': (fig, log) => {
    const b = stand(new Body(fig, { ...gripFor(fig, KNURL, 12, log), slant: 12 }), { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.878, lean: 0, spine: 0, neck: [-1, 0, 0] }, log);
    onWaist(b, log);
    Object.assign(b.arm.r, { protraction: -6, elevation: -4 });
    return turnOut(b, log, {
      from: -48, to: 48, u: V(-0.1, -1, 0.04).normalize(), side: 1, far: 0.98, ahead: 0.3,
      rhythm: tempo(TURN), levels: { 'infraspinatus@r': 1, 'teres_minor@r': 1, 'deltoid_posterior@r': 0.45, 'rhomboids@r': 0.25, 'trapezius_middle@r': 0.25 },
    });
  },

  // Сидя правым боком к стойке: предплечье идёт от стойки к животу
  'cable-internal-rotation': (fig, log) => {
    const seat = 0.45, b = new Body(fig, { ...gripFor(fig, KNURL, 12, log), slant: 12 });
    sit(b, { top: seat, z: 0, lean: 2, spine: [1, 1, 0, 0, 0], neck: [-1, -1, -1], feet: { x: 0.17, z: 0.43, yaw: 12 }, seat: [-0.2, 0.1] }, log);
// свободная ладонь лежит на своём бедре
    const H = openHand(fig, { spread: 2, curl: [4, 8, 6] }), lap = onLap(b, H, 0.52, { out: -0.4 });
    b.fingers.l = H.fingers;
    b.setArm('l', { flexion: 25, abduction: 12, elbow: 60, supination: -140, hand: -30 });
    let left;
    for (let i = 0; i < 3; i++) left = planted(b, 'l', { p: flip(lap.p), q: flipQ(lap.q), pole: V(0.7, -0.3, -1), wrist: -35 });
    log(`ладонь на бедре: ошибка ${left.error.toFixed(1)}, довёрнута на ${left.tilt.toFixed(0)}°, ${b.text('l')}`);
    Object.assign(b.arm.r, { protraction: -2, elevation: -4 });
    return turnOut(b, log, {
      from: 48, to: -52, u: V(-0.1, -1, 0.06).normalize(), side: -1, far: 1.16, ahead: 0.34,
      rhythm: tempo(TURN), levels: { 'subscapularis@r': 1, 'pectoralis_major_sternocostal@r': 0.6, 'pectoralis_major_clavicular@r': 0.5, 'latissimus_dorsi@r': 0.5, 'teres_major@r': 0.7, 'deltoid_anterior@r': 0.45 },
      gear: [{ kind: 'bench', top: seat, width: 0.28, length: 1.1, thick: 0.08, from: -1.0, alone: true }],
    });
  },

  // Прямые руки перед собой, лента между кулаками: руки расходятся в стороны, лента приходит к груди
  'band-pull-apart': (fig, log) => {
    const slant = 16, b = stand(new Body(fig, { ...gripFor(fig, 0.008, slant, log), slant }), { feet: FEET, hip: 0.878, lean: 0, spine: 0, neck: 0 }, log), d0 = V(-0.16, -0.02, 1), d1 = V(-1, -0.09, 0.2);
    const chest = b.patch('front', /^(pelvis|spine|scapula|clavicle|upper_arm)/);
    let r = 0.57, last;
    const place = (u, iters = 40) => {
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(10, -16, u), elevation: lerp(-2, -5, u) });
      const d = arc(d0, d1, u), axis = d.clone().cross(Y).normalize(), pole = arc(V(-1, -0.4, 0), V(0, -0.4, -1), u);
      last = b.reach('r', (h, [k]) => [at(h.hold, h.shoulder.clone().addScaledVector(d, k)), along(h.dir, axis, 40), elbowTo(h, pole, 160), (h.a.elbow - 9) * 3], { extra: [[r, 0.4, 0.64]], iters, lim: { hand: [-32, 32] } });
      r = last.extra[0];
      b.mirror('r', ['arm']);
    };
    b.aimAt('r', b.joint('upper_arm_r').addScaledVector(d0.clone().normalize(), 0.47), V(-1, -0.4, 0), -90);
    place(0, 200);
    // в конце лента только касается груди: руки остаются впереди ровно настолько
    const front = () => { const P = b.surface(chest), h = b.hand('r'), k = h.hold.addScaledVector(h.dir, -0.047); let z = -1; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 0.22 && Math.abs(P[i + 1] - k.y) < 0.028) z = Math.max(z, P[i + 2]); return k.z - z; };
    for (let k = 0; k <= 10; k++) place(k / 10, 100);
    for (let i = 0; i < 6; i++) { d1.z += (0.007 - front()) / 0.62; place(1, 100); }
    log(`лента перед грудью: зазор ${cm(front())} см, руки впереди на ${d1.z.toFixed(2)}`);
    for (let k = 10; k >= 0; k--) place(k / 10, 100);
    for (let k = 0; k <= 10; k++) { place(k / 10, 100); if (k % 5 === 0) { const h = b.hand('r'); log(`u ${k / 10}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${last.error.toFixed(1)}, ${b.text()}`); } }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]), grips: 'r', pose: (u) => { place(u); },
      levels: { deltoid_posterior: 1, rhomboids: 0.8, trapezius_middle: 0.8, trapezius_lower: 0.4, infraspinatus: 0.4, teres_minor: 0.4 },
      gear: (frames, tracks) => [strip(frames, tracks, { over: [{ fist: 'r' }, { fist: 'l' }], width: 0.045, thick: 0.004, tight: 1.03 }, log)],
    });
  },
};
