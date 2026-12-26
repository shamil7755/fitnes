// Бицепс на блоке и в тренажёре: варианты сгибаний из biceps.mjs с другим снарядом, хватом и положением плеча.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, X, Z, along, at, cm } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { ezBar, onThigh, sit, square, stand } from './lib/base.mjs';
import { barEnd, shortest, wheelOf } from './lib/cable.mjs';
import { cycle } from './lib/cycle.mjs';
import { SOFT } from './lib/gait.mjs';
import { KNURL, elbows, toThighs } from './lib/elbow.mjs';
import { STANCE } from './biceps.mjs';
import { atPad, bench, padUnder, PAD } from './lib/cablecurls-pad.mjs';
import { lowCable, onWaist } from './lib/cablecurls-hold.mjs';

/** Цикл начинается наверху: это кадр для картинки. */
const CURL = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.3 }];
const LEVELS = { biceps_brachii_long: 1, biceps_brachii_short: 1, brachialis: 0.7, brachioradialis: 0.4 };
const EXTENSORS = { extensor_carpi_radialis_longus: 0.5, extensor_carpi_radialis_brevis: 0.5, extensor_carpi_ulnaris: 0.5, extensor_digitorum: 0.5 };
/** Хват сверху: главная работа у плечелучевой и плечевой мышц. */
const OVER = { brachioradialis: 1, brachialis: 0.9, biceps_brachii_long: 0.6, biceps_brachii_short: 0.6, ...EXTENSORS };
const right = (l) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k + '@r', v]));
/** Плечо: насколько отведено в сторону и подано вперёд. */
const hang = (side, fore) => V(-side, -1, fore).normalize();
const curls = (fig, log, set) => elbows(fig, log, { rhythm: tempo(CURL), levels: LEVELS, ...set });
const AT_CABLE = { ...STANCE, lean: -1 };
const BAR = { kind: 'column', pulley: 0.2, hold: 'bar', r: 0.0145 };
/** Стойка с прямой рукоятью: длина троса — по кадрам. */
const barColumn = (C) => (body, frames) => ({ ...C, rope: shortest(C, frames.map((f) => barEnd(C, body.hand('r', f.world).hold))) });

export const moves = {
  // Канат с нижнего блока: ладони смотрят друг на друга, пряди выходят из кулаков со стороны мизинца
  'rope-hammer-curl': (fig, log) => {
    const slant = 6, r = 0.0145, b = stand(new Body(fig, { ...gripFor(fig, r, slant, log), slant }), AT_CABLE, log);
    const u = hang(0.1, 0.13), C = { kind: 'lowcable', x: 0, z: 0.6, pulley: 0.2, hold: 'rope', r };
    return curls(fig, log, {
      b, grips: 'r', near: toThighs(b, log),
      arm: (k) => ({ u, m: square(u, V(0.22, 0, 1)), bend: lerp(24, 126, k), twist: 4, wrist: 0 }),
      levels: { biceps_brachii_long: 1, biceps_brachii_short: 0.8, brachialis: 1, brachioradialis: 0.85 },
      gear: (body, frames) => [lowCable(C)(body, frames)],
    });
  },

  // Сидя, локоть упирается в бедро ближе к колену, рука тянется вперёд и вниз — к ролику: трос натянут весь повтор
  'cable-concentration-curl': (fig, log) => {
    const seat = 0.43, b = new Body(fig, { ...gripFor(fig, KNURL, 12, log), slant: 12 }), round7 = [6, 7, 7, 7, 6];
    const pose = (lean, say) => sit(b, { top: seat, z: 0, lean, spine: round7, neck: [-7, -7, -7], feet: { x: 0.28, z: 0.46, yaw: 20 }, seat: [-0.2, 0.1] }, say);
    b.spine = { side_bend: -1.6, rotation: 2 };
    Object.assign(b.arm.r, { protraction: 14 });
    const elbow = () => { // место на внутренней стороне правого бедра
      const h = b.joint('thigh_r'), k = b.joint('shin_r'), d = k.clone().sub(h).normalize(), inner = V(1, 0.25, 0).addScaledVector(d, -d.x - 0.25 * d.y).normalize();
      return h.lerp(k, 1.0).addScaledVector(inner, 0.094);
    };
    const L = b.joint('upper_arm_r').distanceTo(b.joint('forearm_r'));
    let lo = 0, hi = 60;
    for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; pose(mid); if (b.joint('upper_arm_r').distanceTo(elbow()) > L) lo = mid; else hi = mid; }
    pose(lo, log);
    const E = elbow(), u = E.clone().sub(b.joint('upper_arm_r')).normalize(), m = square(u, V(0.3, 0, 0.95));
    log(`наклон таза ${lo.toFixed(1)}°, локоть ${E.toArray().map(cm).join(' ')}, плечо смотрит ${u.toArray().map((v) => v.toFixed(2)).join(' ')}`);
    onThigh(b, 'l', { k: 0.78, up: V(0.15, 1, 0), pole: V(1, 0.1, -0.6), slant: 0 }, log);
    const C = { kind: 'lowcable', z: round(E.z + 0.66), pulley: 0.13, hold: 'handle', r: KNURL };
    return curls(fig, log, {
      b, only: true, grips: 'r', levels: right(LEVELS), arm: (k) => ({ u, m, bend: lerp(32, 130, k), twist: 88, wrist: 2 }),
      gear: (body, frames) => {
        const own = lowCable({ ...C, x: round(E.x + 0.1) }), w = wheelOf(C), long = frames.map((f) => body.hand('r', f.world).hold.distanceTo(w.clone().setX(E.x + 0.1)));
        log(`трос внизу длиннее самого короткого на ${cm(long[Math.round(frames.length * 0.64)] - Math.min(...long))} см`);
        return [own(body, frames), { kind: 'bench', top: seat, width: 0.28, length: 1.1, thick: 0.08, from: -1.0, alone: true }];
      },
    });
  },

  // Одна рука, свободная кисть на поясе
  'one-arm-cable-curl': (fig, log) => {
    const b = stand(new Body(fig, { ...gripFor(fig, KNURL, 12, log), slant: 12 }), AT_CABLE, log), u = hang(0.14, 0.05), m = square(u, Z);
    onWaist(b, log);
    const C = { kind: 'lowcable', z: 0.75, pulley: 0.2, hold: 'handle', r: KNURL };
    return curls(fig, log, {
      b, only: true, grips: 'r', levels: right(LEVELS),
      arm: (k) => ({ u, m, bend: lerp(16, 128, k), twist: 88, wrist: 2 }),
      gear: (body, frames) => [lowCable({ ...C, x: round(body.hand('r', frames[0].world).hold.x) })(body, frames)],
    });
  },

  // Спиной к блоку: плечо отведено назад, поэтому бицепс растянут уже в начале
  'bayesian-curl': (fig, log) => {
    const b = stand(new Body(fig, { ...gripFor(fig, KNURL, 12, log), slant: 12 }), { feet: { r: { x: 0.11, z: -0.2, yaw: 10 }, l: { x: 0.11, z: 0.2, yaw: 8 } }, hip: 0.845, lean: 8, spine: [-1, -1, 0, 0, 0], neck: [-2, -2, -2] }, log);
    const u = hang(0.12, -0.6), m = square(u, Z);
    b.setArm('l', { flexion: 2, abduction: 4, rotation: 0, elbow: 16, supination: -90, hand: 0 });
    b.fingers.l = SOFT; // свободная рука спокойно висит вдоль тела
    const C = { kind: 'lowcable', z: -1.15, pulley: 0.3, face: 1, hold: 'handle', r: KNURL };
    return curls(fig, log, {
      b, only: true, grips: 'r', levels: right(LEVELS),
      arm: (k) => ({ u, m, bend: lerp(10, 122, k), twist: 88, wrist: 2 }),
      gear: (body, frames) => [lowCable({ ...C, x: round(body.hand('r', frames[0].world).hold.x) })(body, frames)],
    });
  },

  // Прямая рукоять хватом сверху
  'reverse-cable-curl': (fig, log) => {
    const b = stand(new Body(fig, { slant: 14 }), AT_CABLE, log), u = hang(0.13, 0.09), m = square(u, Z), C = { ...BAR, z: 0.7, width: 0.52 };
    return curls(fig, log, {
      b, grips: 'r', levels: OVER, near: toThighs(b, log),
      arm: (k) => ({ u, m, bend: lerp(16, 124, k), twist: -90, axis: X.clone().negate(), half: 0.195, wrist: -8 }),
      gear: (body, frames) => [barColumn(C)(body, frames)],
    });
  },

  // Скамья Скотта перед нижним блоком, прямая рукоять
  'cable-preacher-curl': (fig, log) => {
    const { b, u, m } = atPad(fig, log), C = { ...BAR, z: 1.32, width: 0.5 };
    const res = curls(fig, log, { b, grips: 'r', arm: (k) => ({ u, m, bend: lerp(16, 120, k), twist: 90, axis: X, half: 0.165, wrist: 2 }), gear: () => [] });
    res.extra.gear = [barColumn(C)(b, res.frames), bench(padUnder(b, res.frames, log))];
    return res;
  },

  // Хват сверху за внешние изгибы: большие пальцы чуть выше мизинцев
  'reverse-preacher-curl': (fig, log) => {
    const G = { x: 0.221, y: 0.026, slope: -0.4727 }, { b, u, m, out } = atPad(fig, log, { out: -0.02 });
    const spec = (k) => { const bend = lerp(16, 118, k), o = out(bend); return { u, m, bend, twist: -65, axis: V(-1, 0, 0).addScaledVector(o, G.slope).normalize(), half: G.x, wrist: -8, o }; };
    const res = curls(fig, log, { b, levels: OVER, arm: spec, track: ({ hold }, k) => ({ bar: ezBar(hold, spec(k).o, G.y).map((v) => round(v)) }), gear: () => [] });
    res.extra.gear = [{ kind: 'ezbar', plates: [5], flip: true }, bench(padUnder(b, res.frames, log))];
    return res;
  },

  // Тренажёр: рычаг вращается на линии локтей, рукояти ходят строго по дуге
  'preacher-curl-machine': (fig, log) => {
    const half = 0.165, { b, u, m } = atPad(fig, log), rhythm = tempo(CURL), bend = (k) => lerp(18, 118, k);
    const arm = (k) => ({ u, m, bend: bend(k), twist: 90, axis: X, half, wrist: 2 });
    const free = curls(fig, () => {}, { b, arm, gear: () => [] }), hands = free.frames.map((f) => b.hand('r', f.world));
    const mean = (f) => hands.reduce((s, h) => s + f(h), 0) / hands.length, E = V(0, mean((h) => h.elbow.y), mean((h) => h.elbow.z));
    const R = mean((h) => Math.hypot(h.hold.y - E.y, h.hold.z - E.z)), turn = (h) => Math.atan2(h.hold.y - E.y, h.hold.z - E.z);
    const a0 = Math.min(...hands.map(turn)), a1 = Math.max(...hands.map(turn));
    log(`ось рычага ${cm(E.y)} ${cm(E.z)}, рукоять от неё ${cm(R)} см, угол ${(a0 * 57.3).toFixed(0)}…${(a1 * 57.3).toFixed(0)}°`);
    const res = cycle(b, log, {
      rhythm, levels: LEVELS,
      pose: (k) => {
        const a = lerp(a0, a1, k), p = V(-half, E.y + R * Math.sin(a), E.z + R * Math.cos(a));
        b.reach('r', (h) => [at(h.hold, p, 3000), along(h.dir, X, 57), along(h.elbow.clone().sub(h.shoulder).normalize(), u, 40)], { wrist: 2, stiff: 1, lim: { hand: [-32, 32] } });
        b.mirror('r', ['arm']);
        return { at: { r: p }, tracks: { lever: round(a, 1e5) } };
      },
      gear: () => [],
    });
    res.extra.gear = [{ kind: 'curlmachine', seat: [PAD.seat, -0.02], pad: padUnder(b, res.frames, log), slope: PAD.slope, axle: [round(E.y), round(E.z)], arm: round(R), half, r: 0.014, from: round(a0, 1e5) }];
    return res;
  },
};
