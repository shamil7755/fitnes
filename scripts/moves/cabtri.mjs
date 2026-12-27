// Трицепс на блоках и с резиной: разгибания вниз, из-за головы, лёжа и поперёк корпуса.
import { V, lerp, rad, round, s5, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Y, cm, flip } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { elbowOnly, inclineGear, onBench, square, stand } from './lib/base.mjs';
import { barEnd, shortest } from './lib/cable.mjs';
import { arc } from './lib/cablefly.mjs';
import { tugs } from './lib/cabpress.mjs';
import { MAT, onLeg } from './lib/cablats1.mjs';
import { facing } from './lib/cablats2-more.mjs';
import { STRAIGHT, clear, extend, ropeEnd, swaying, until, waist } from './lib/cabtri.mjs';
import { onKnees } from './lib/prone.mjs';
import { rope, singleEnd, wheelAt } from './lib/pushdowns.mjs';
import { strip } from './lib/rotators-band.mjs';
import { lay } from './lib/stretch-touch.mjs';
import { FLAT, LYING } from './bench-press.mjs';

/** Одна нога сзади, другая впереди; плечи почти отвесно рядом с головой. */
const SPLIT = { r: { x: 0.11, z: -0.24, yaw: 10 }, l: { x: 0.11, z: 0.2, yaw: 8 } }, OVERHEAD = { protraction: 8, elevation: 8 }, UP = V(-0.04, 1, 0.13).normalize(), LONG_HEAD = { triceps_long: 1, triceps: 0.85 };
const TRI = { triceps: 1 }, RIGHT = { 'triceps@r': 1 };
const HANDLE = 0.0165, CORD = 0.0145, BARE = 0.006;
const PRESS = [{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }];
/** То же, но с выпрямленными руками замирают на секунду. */
const HOLD = [{ id: 'up', dur: 1.5 }, { id: 'top', dur: 1.0 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.3 }];
/** Повтор начинается с согнутых рук: это картинка в списке. */
const bent = (p = PRESS) => tempo([p[3], p[0], p[1], p[2]]);
const held = (fig, log, r = HANDLE, slant = 12) => ({ ...gripFor(fig, r, slant, log), slant });
/** Плечо опущено и отведено на a ° назад от отвеса (минус — вперёд), локоть чуть в стороне. */
const hang = (a, out = 0.1) => V(-out, -Math.cos(rad(a)), -Math.sin(rad(a))).normalize();
const girdle = (b, g, sides = SIDES) => { for (const s of sides) Object.assign(b.arm[s], g); };
const smooth = (u, a = 0, c = 1) => s5(Math.min(1, Math.max(0, (u - a) / (c - a))));
/** Конец троса у скобы: рукоять стоит поперёк него, скоба смотрит на ролик. */
const hookOf = ({ hold, dir }, wheel) => { const y = wheel.clone().sub(hold); y.addScaledVector(dir, -y.dot(dir)).normalize(); return hold.clone().addScaledVector(dir, 0.009).addScaledVector(y, 0.262); };
const oneLine = (wheel) => (h) => { const e = hookOf(h, wheel); return { трос: [e, wheel], скоба: [h.hold, e] }; };
const ropeLines = (C) => (h) => { const { out, knot, end } = ropeEnd(C, h, C.long ?? 0.26); return { прядь: [out, knot], трос: [end, wheelAt(C)] }; };

export const moves = {
  // Канат скользит вдоль груди и живота: локти всё время позади корпуса
  'n1329': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, CORD, 6)), { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.856, lean: 18, spine: [-1, -1, 0, 0, 0], neck: [-4, -4, -4] }, log);
    girdle(b, { protraction: -8, elevation: -4 });
    const C = { kind: 'cabrope', x: 0, z: round(b.joint('upper_arm_r').z + 0.74), pulley: 1.92, r: CORD, long: 0.36, picked: 5 };
    return extend(b, log, {
      rhythm: bent(), levels: TRI,
      arm: (k) => { const u = hang(lerp(29, 11, smooth(k, 0.35)), 0.12); return { u, m: square(u, V(lerp(0.34, -0.1, k), 0, 1)), bend: lerp(118, STRAIGHT, k), twist: lerp(6, -34, k ** 2) }; },
      gear: (frames) => [{ ...C, rope: rope(C, frames.map((f) => ropeEnd(C, b.hand('r', f.world), C.long).end)) }],
      check: (frames) => clear(b, frames, log, ropeLines(C)),
    });
  },

  // Вес переходит с передней ноги на заднюю: таз уходит назад, руки распрямляются вдоль боков
  'n1333': (fig, log) => {
    const b = new Body(fig, held(fig, log, CORD, 6)), feet = (u) => ({ r: { x: 0.12, z: -0.32, yaw: 14, heel: lerp(30, 0, smooth(u, 0, 0.7)) }, l: { x: 0.11, z: 0.05, yaw: 6 } });
    const girdles = (u) => ({ protraction: lerp(4, -8, u), elevation: lerp(0, -5, u) });
    const move = swaying(b, { feet, girdle: girdles, from: { hip: 0.81, lean: 34, spine: [0, 0, 0, 0, 0], neck: [-7, -7, -7], over: 0.08 }, to: { hip: 0.8, lean: 18, spine: [-1, -1, -1, 0, 0], neck: [-3, -3, -3], over: -0.2 }, hands: [V(-0.05, 0, 0.3), V(-0.1, -0.55, 0)] }, log);
    const C = { kind: 'cabrope', x: 0, z: round(move.shoulder(0).z + 0.42), pulley: 1.96, r: CORD, long: 0.36, picked: 6 };
    return extend(b, log, {
      rhythm: bent([{ id: 'up', dur: 1.8 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.4 }]), levels: TRI, body: move.body,
      arm: (k) => { const u = hang(lerp(-14, 13, k), 0.12); return { u, m: square(u, V(lerp(0.36, -0.1, k), 0, 1)), bend: lerp(128, STRAIGHT, k), twist: lerp(6, -34, k ** 2) }; },
      gear: (frames) => [{ ...C, rope: rope(C, frames.map((f) => ropeEnd(C, b.hand('r', f.world), C.long).end)) }],
      check: (frames) => clear(b, frames, log, ropeLines(C)),
    });
  },

  // Правая рука держит левый трос, левая — правый: предплечья расходятся вниз и в стороны
  'n1239': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, HANDLE, 16)), { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.862, lean: 5, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1] }, log);
    girdle(b, { protraction: 0, elevation: -6 });
    const sh = b.joint('upper_arm_r'), pulley = [1.13, 1.96, round(sh.z + 0.45)], wheel = V(...pulley);
    // правый локоть чуть впереди левого: тросы проходят один перед другим и не задевают друг друга
    const arm = (k, _, s) => {
      const ahead = s === 'r' ? 1 : -1, u = V(-0.22, -1, 0.02 + 0.078 * ahead).normalize(), m = square(u, V(lerp(0.1, -0.5, k), 0, 1)), bend = lerp(114, STRAIGHT + 5, k) - ahead * lerp(6.5, 1.5, k), f = u.clone().multiplyScalar(Math.cos(rad(bend))).addScaledVector(m, Math.sin(rad(bend)));
      const c = wheel.clone().sub(sh.clone().addScaledVector(u, 0.271).addScaledVector(f, 0.325)).normalize(), axis = c.cross(f).normalize(), own = (v) => (s === 'r' ? v : flip(v)); // рукоять стоит поперёк и троса, и предплечья
      return { u: own(u), m: own(m), bend, twist: 0, axis: own(axis) };
    };
    return extend(b, log, {
      own: true, arm, rhythm: bent(), levels: TRI,
      gear: (frames) => [{ kind: 'pulleys', pulley, r: HANDLE, cross: true, picked: 3, rope: round(Math.min(...frames.flatMap((f) => [b.hand('r', f.world).hold.distanceTo(wheel), b.hand('l', f.world).hold.distanceTo(flip(wheel))]))) }],
      check: (frames) => clear(b, frames, log, oneLine(wheel)),
    });
  },

  // Удержание: плечо прижато к корпусу, рука выпрямлена назад; выход и вход — между удержаниями
  'n1636': (fig, log) => {
    const b = new Body(fig, held(fig, log)), C = { kind: 'pushcable', x: -0.3, z: 1.12, pulley: 0.62, hold: 'single', r: HANDLE, picked: 3 }, spine = [1, 1, 0, 0, 0], hold = 3.8;
    stand(b, { feet: { r: { x: 0.12, z: -0.2, yaw: 14 }, l: { x: 0.11, z: 0.24, yaw: 6 } }, hip: 0.77, lean: 48, spine, neck: [-7, -7, -7] }, log);
    const hand = onLeg(b, 0.62, log, { n: V(0.2, 1, 0.35), dir: V(-0.5, -0.35, 0.8), pole: V(1, 0.1, -0.5), wrist: -35 });
    const u = b.joint('thigh_r').sub(b.joint('upper_arm_r')).setX(0).normalize().add(V(-0.16, 0.06, -0.06)).normalize(), m = square(u, V(-0.16, -1, 0.4));
    return extend(b, log, {
      only: true, rhythm: tempo([{ id: 'hold', dur: hold }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }]), levels: { ...RIGHT, 'deltoid_posterior@r': 0.3 },
      body: (_, t) => { const air = t < hold ? (1 - Math.cos((2 * Math.PI * t) / hold)) / 2 : 0; b.spine.flexion = spine.map((v, i) => v - (i > 1 ? 0.45 * air : 0)); hand(12); }, // вдох и выдох за одно удержание
      arm: (k) => ({ u, m, bend: lerp(96, STRAIGHT, k), twist: -20 }),
      gear: (frames) => [{ ...C, rope: rope(C, frames.map((f) => singleEnd(C, b.hand('r', f.world)))) }],
      check: (frames) => clear(b, frames, log, oneLine(wheelAt(C))),
    });
  },

  // Рабочим боком к верхнему ролику, локоть в стороне: ладонь идёт от груди вперёд и вниз; ролик близко, иначе трос лежит на предплечье
  'n1422': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, HANDLE, 18)), { feet: { r: { x: 0.12, z: -0.26, yaw: 16 }, l: { x: 0.11, z: 0.12, yaw: 8 } }, hip: 0.85, lean: 6, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1] }, log), z = b.joint('upper_arm_l').z;
    waist(b, log);
    const [x, y, back] = [-0.62, 2.06, 0.06], turn = Math.round(Math.atan2(-0.15 - x, 0.3 - back) * 180 / Math.PI), S = facing({ at: [round(x - Math.sin(rad(turn)) * 0.107), round(z + back - Math.cos(rad(turn)) * 0.107)], turn, pulley: y, r: HANDLE, side: 'r', picked: 4 });
    return tugs(b, log, {
      sides: { r: {
        wheel: S.wheel, shoulders: [{ protraction: -4, elevation: -2 }, { protraction: 6, elevation: -4 }], fore: 16, firm: 20,
        way: (u, sh) => ({ p: V(lerp(-0.16, -0.14, u), sh.y + lerp(-0.12, -0.32, u), sh.z + lerp(0.19, 0.48, u)), pole: arc(V(-1, -0.12, -0.1), V(-1, -0.2, 0), u), axis: arc(V(-0.5, -0.15, 0.85), V(-0.9, -0.35, 0.25), u) }),
      } },
      rhythm: bent(), levels: { 'triceps@r': 1, 'chest@r': 0.5, 'deltoid_anterior@r': 0.5 }, gear: (_, frames) => [S.gear(b, frames)],
    });
  },

  // Ролик слева на высоте плеча: локоть смотрит вперёд, кисть идёт от левого плеча вперёд и вправо
  'n1423': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, HANDLE, 14)), { feet: { r: { x: 0.12, z: -0.12, yaw: 14 }, l: { x: 0.12, z: 0.1, yaw: 10 } }, hip: 0.86, lean: 3, spine: [0, 0, 0, 0, 0], neck: [0, 0, 0] }, log), sh = b.joint('upper_arm_r');
    waist(b, log);
    girdle(b, { protraction: 8, elevation: -2 }, ['r']);
    const x = 1.2, z = sh.z + 0.42, turn = Math.round(Math.atan2(-x, 0.4 - 0.42) * 180 / Math.PI), S = facing({ at: [round(x - Math.sin(rad(turn)) * 0.107), round(z - Math.cos(rad(turn)) * 0.107)], turn, pulley: 1.5, r: HANDLE, side: 'r', picked: 3 });
    const u = V(-0.02, -0.3, 1).normalize(), m = square(u, V(1, 0.12, 0));
    return extend(b, log, {
      only: true, rhythm: bent(), levels: { ...RIGHT, 'deltoid_anterior@r': 0.3 }, arm: (k) => ({ u, m, bend: lerp(113, STRAIGHT, k), twist: 90 }),
      gear: (frames) => [S.gear(b, frames)],
      check: (frames) => clear(b, frames, log, oneLine(S.wheel)),
    });
  },

  // ---------- из-за головы ----------
  // Канат от нижнего ролика: плечи отвесно рядом с головой, кисти опускаются за затылок
  'n126': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, CORD, 6)), { feet: SPLIT, hip: 0.845, lean: 6, spine: [0, 0, 0, 0, 0], neck: [0, 0, 0] }, log), C = { kind: 'column', z: -1.02, pulley: 0.3, face: 1, hold: 'rope', r: CORD };
    girdle(b, OVERHEAD);
    return extend(b, log, {
      rhythm: bent(), levels: LONG_HEAD,
      arm: (k) => ({ u: UP, m: square(UP, V(lerp(0.16, 0.02, k), 0, -1)), bend: lerp(128, STRAIGHT, k), twist: lerp(6, -16, k ** 2) }),
      gear: (frames) => [{ ...C, rope: rope(C, frames.map((f) => ropeEnd(C, b.hand('r', f.world), 0.26).end)) }],
      check: (frames) => clear(b, frames, log, ropeLines(C)),
    });
  },

  // В кулаке сам трос, без рукояти: его держит шарик за мизинцем
  'n1425': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, BARE, 6)), { feet: SPLIT, hip: 0.845, lean: 4, spine: [0, 0, 0, 0, 0], neck: [0, 0, 0] }, log), C = { kind: 'cabbare', x: -0.16, z: -1.02, pulley: 0.3, face: 1, r: BARE, picked: 2 }, out = (h) => h.hold.clone().addScaledVector(h.dir, -0.05);
    waist(b, log);
    girdle(b, OVERHEAD, ['r']);
    return extend(b, log, {
      only: true, rhythm: bent(), levels: { 'triceps_long@r': 1, 'triceps@r': 0.85 }, arm: (k) => ({ u: UP, m: square(UP, V(lerp(0.06, 0.02, k), 0, -1)), bend: lerp(128, STRAIGHT, k), twist: lerp(4, -10, k) }),
      gear: (frames) => [{ ...C, rope: rope(C, frames.map((f) => out(b.hand('r', f.world)))) }],
      check: (frames) => clear(b, frames, log, (h) => ({ трос: [out(h), wheelAt(C)] })),
    });
  },

  // Скоба от нижнего ролика, ладонь вперёд; левая рука придерживает правую у локтя
  'n777': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log)), { feet: SPLIT, hip: 0.845, lean: 4, spine: [0, 0, 0, 0, 0], neck: [0, 0, 0] }, log), C = { kind: 'pushcable', x: -0.19, z: -1.02, pulley: 0.3, face: 1, hold: 'single', r: HANDLE, picked: 2 };
    girdle(b, OVERHEAD, ['r']);
    girdle(b, { protraction: 12, elevation: 6 }, ['l']);
    const arm = (k) => ({ u: UP, m: square(UP, V(0.04, 0, -1)), bend: lerp(128, STRAIGHT, k), twist: -82 });
    b.aim('r', arm(0.5));
    for (let i = 0; i < 6; i++) elbowOnly(b, 'r', arm(0.5));
    const h = b.hand('r'), to = h.elbow.clone().lerp(h.shoulder, 0.3).add(V(0.01, 0, 0.05));
    lay(b, 'l', { host: /^(upper_arm|forearm|radius)(_ease\d)?_r/, hold: 'upper_arm_r', to, n: V(0.35, 0, 1), dir: V(-1, 0.25, 0.1), pole: V(0.6, -0.4, 1), wrist: 0, flex: [30, 35], thumb: [0, 25, 10], near: [0.2, 0.15, 0.15] }, log);
    return extend(b, log, {
      only: true, rhythm: bent(), levels: { 'triceps_long@r': 1, 'triceps@r': 0.85 }, arm,
      gear: (frames) => [{ ...C, rope: rope(C, frames.map((f) => singleEnd(C, b.hand('r', f.world)))) }],
      check: (frames) => clear(b, frames, log, oneLine(wheelAt(C)), /^(spine|scapula|clavicle|pelvis|neck|head|thigh|upper_arm_l|forearm_l|radius_l|hand_l)/),
    });
  },

  // Ролик вверху за спиной: рука разгибается вперёд и вверх мимо головы
  'n1455': (fig, log) => {
    const b = new Body(fig, held(fig, log)), C = { kind: 'pushcable', x: -0.24, z: -0.95, pulley: 1.86, face: 1, hold: 'single', r: HANDLE, picked: 3 };
    stand(b, { feet: { r: { x: 0.11, z: -0.3, yaw: 10, heel: 28 }, l: { x: 0.11, z: 0.14, yaw: 6 } }, hip: 0.825, lean: 24, spine: [1, 1, 1, 0, 0], neck: [-3, -3, -3] }, log);
    waist(b, log);
    girdle(b, { protraction: 4, elevation: 6 }, ['r']);
    const u = V(-0.05, Math.sin(rad(42)), Math.cos(rad(42))).normalize();
    return extend(b, log, {
      only: true, rhythm: bent(), levels: { 'triceps_long@r': 1, 'triceps@r': 0.85 }, arm: (k) => ({ u, m: square(u, V(0.02, 1, -1)), bend: lerp(122, STRAIGHT, k), twist: -82 }),
      gear: (frames) => [{ ...C, rope: rope(C, frames.map((f) => singleEnd(C, b.hand('r', f.world)))) }],
      check: (frames) => clear(b, frames, log, oneLine(wheelAt(C)), /^(spine|scapula|clavicle|pelvis|neck|head|upper_arm|thigh)/),
    });
  },

  // Петля продета под балку скамьи за спиной: быстрое разгибание, спокойный возврат
  'n728': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, 0.012, 8)), { feet: { x: 0.14, z: 0, yaw: 8 }, hip: 0.868, lean: 2, spine: [0, 0, 0, 0, 0], neck: [0, 0, 0] }, log), z = -1.06, beam = [0, 0.034, z, 0, 0, -0.70711, 0.70711];
    girdle(b, OVERHEAD);
    const u = V(-0.08, 1, 0.17).normalize();
    return extend(b, log, {
      rhythm: bent([{ id: 'up', dur: 0.8 }, { id: 'top', dur: 0.3 }, { id: 'down', dur: 1.1 }, { id: 'touch', dur: 0.2 }]), levels: LONG_HEAD, arm: (k) => ({ u, m: square(u, V(lerp(0.09, 0.03, k), 0, -1)), bend: lerp(120, STRAIGHT, k), twist: -80 }),
      gear: (frames, tracks) => [{ kind: 'bench', top: 0.43, width: 0.29, length: 1.2, thick: 0.075, from: -0.6, alone: true, at: [0, z, 90] }, strip(frames, tracks, { over: [{ fist: 'r' }, { at: beam, r: 0.032 }, { fist: 'l' }], width: 0.03, thick: 0.0045, tight: 1.15 }, log)],
      check: (frames) => clear(b, frames, log, (h) => ({ лента: [h.hold.clone().addScaledVector(h.dir, -0.047), V(...beam.slice(0, 3))] })),
    });
  },

  // ---------- лёжа ----------
  // Головой к нижнему ролику: плечи смотрят в потолок, предплечья — от блока к вертикали
  'n434': (fig, log) => {
    const b = flat(new Body(fig, held(fig, log, CORD, 6)), log), C = { kind: 'column', z: -1.02, pulley: 0.3, face: 1, hold: 'rope', r: CORD }, u = V(-0.02, 1, 0.01).normalize();
    return extend(b, log, {
      rhythm: bent(HOLD), levels: TRI, arm: (k) => ({ u, m: square(u, V(lerp(0.22, 0.03, k), 0, -1)), bend: lerp(94, STRAIGHT, k), twist: lerp(4, -20, k ** 2) }),
      gear: (frames) => [{ kind: 'bench', ...FLAT, alone: true }, { ...C, rope: rope(C, frames.map((f) => ropeEnd(C, b.hand('r', f.world), 0.26).end)) }],
      check: (frames) => clear(b, frames, log, ropeLines(C)),
    });
  },

  // Прямая рукоять опускается ко лбу
  'n121': (fig, log) => {
    const b = flat(new Body(fig, { slant: 14 }), log), C = { kind: 'column', z: -1.02, pulley: 0.3, face: 1, hold: 'bar', r: CORD, width: 0.4 }, u = V(0.02, 1, 0.06).normalize(), m = square(u, V(0, 0, -1));
    const spec = (bend) => ({ u, m, bend, twist: -90, axis: X.clone().negate(), half: 0.12, wrist: -6 }), low = until(b, spec, b.patch('лицо', /^(head|neck)/), CORD + 0.001, [70, 146], log);
    return extend(b, log, {
      rhythm: bent(HOLD), levels: TRI, arm: (k) => spec(lerp(low, STRAIGHT, k)),
      gear: (frames) => [{ kind: 'bench', ...FLAT, alone: true }, { ...C, rope: shortest(C, frames.map((f) => barEnd(C, b.hand('r', f.world).hold))) }],
      check: (frames) => clear(b, frames, log, (h) => ({ гриф: [V(-0.2, h.hold.y, h.hold.z), V(0.2, h.hold.y, h.hold.z)], трос: [barEnd(C, h.hold), wheelAt(C)] })),
    });
  },

  // На наклонной спинке, верхний ролик за головой: локти у боков, рукоять идёт по дуге вперёд и вниз
  'n117': (fig, log) => {
    const bench = { top: 0.41, width: 0.29, thick: 0.075, tilt: 52, back: 0.84, seat: 0.36, rise: 5 }, C = { kind: 'column', z: -0.84, pulley: 1.98, face: 1, hold: 'bar', r: CORD, width: 0.42 };
    const b = onBench(new Body(fig, { slant: 14 }), { bench, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.018 }, spine: [-1, -1, 0, 1, 1], feet: { x: 0.27, z: 0.78, yaw: 20 } }, log);
    girdle(b, { protraction: 0, elevation: -4 });
    const a = rad(24), u = V(0, -Math.sin(a), Math.cos(a)).normalize(), m = square(u, V(0, 1, 0));
    return extend(b, log, {
      rhythm: bent(HOLD), levels: TRI, arm: (k) => ({ u, m, bend: lerp(130, STRAIGHT, k), twist: -90, axis: X.clone().negate(), half: 0.14, wrist: -6 }),
      gear: (frames) => [inclineGear(b, bench, { adjust: true }), { ...C, rope: shortest(C, frames.map((f) => barEnd(C, b.hand('r', f.world).hold))) }],
      check: (frames) => clear(b, frames, log, (h) => ({ гриф: [V(-0.2, h.hold.y, h.hold.z), V(0.2, h.hold.y, h.hold.z)], трос: [barEnd(C, h.hold), wheelAt(C)] })),
    });
  },

  // На коленях спиной к верхнему ролику, скамья поперёк: лоб и плечи лежат на ней, предплечья идут по полукругу вперёд
  'n399': (fig, log) => {
    const top = FLAT.top, b = new Body(fig, { slant: 14 }), K = onKnees(b, { floor: MAT.thick, half: 0.1 }), u = V(0.03, -0.06, 1).normalize(), m = square(u, Y);
    const arm = (bend) => ({ u, m, bend, twist: -90, axis: X.clone().negate(), half: 0.08, wrist: -6 }), under = b.patch('плечи снизу', /^(upper_arm|forearm)(_ease\d)?_r/, (p) => p[1] < 1.3 && p[1] > 1.09), brow = b.patch('лоб', /^head/);
    b.spine = { flexion: [-2, -2, -1, 0, 0] };
    girdle(b, { protraction: 2, elevation: 16 });
    b.pitch = 80;
    K.set(-10);
    // корпус опускается, пока плечи не лягут на подушку, потом голова — пока её не коснётся лоб
    const find = (set, lo, hi) => { for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (set(mid) > 0) lo = mid; else hi = mid; } return lo; };
    find((v) => { b.pitch = v; K.legs(); b.aim('r', arm(90)); b.mirror('r', ['arm']); return b.gap(under, Y, top) + 0.012; }, 60, 100);
    find((v) => { b.neck.flexion = v; return b.gap(brow, Y, top) + 0.006; }, -14, 20);
    const h = b.hand('r'), z = round(h.elbow.z + 0.035 - FLAT.width / 2), C = { kind: 'column', z: round(h.shoulder.z - 1.24), pulley: 1.98, face: 1, hold: 'bar', r: CORD, width: 0.36 }, w = wheelAt(C);
    const reach = 180 - Math.atan2(w.y - h.elbow.y, h.elbow.z - w.z) * 180 / Math.PI; // в начале предплечья смотрят на ролик
    log(`корпус ${b.pitch.toFixed(1)}°, шея ${Number(b.neck.flexion).toFixed(1)}°, таз ${b.hips().toArray().map(cm).join(' ')}, плечи ${h.shoulder.toArray().map(cm).join(' ')}, середина скамьи z ${cm(z)}, на ролик смотрит сгиб ${reach.toFixed(0)}°`);
    return extend(b, log, {
      rhythm: bent(HOLD), levels: TRI, arm: (k) => arm(lerp(Math.min(reach, 132), STRAIGHT, k)),
      gear: (frames) => [{ kind: 'bench', ...FLAT, from: -0.6, alone: true, at: [0, z, 90] }, { ...MAT, length: 0.8, z: round(K.knee.z - 0.2) }, { ...C, rope: shortest(C, frames.map((f) => barEnd(C, b.hand('r', f.world).hold))) }],
      check: (frames) => clear(b, frames, log, (e) => ({ гриф: [V(-0.18, e.hold.y, e.hold.z), V(0.18, e.hold.y, e.hold.z)], трос: [barEnd(C, e.hold), w] })),
    });
  },

  // Резина продета за основание стойки: на одной линии с головой
  'n40': (fig, log) => {
    const b = flat(new Body(fig, held(fig, log, 0.012, 8)), log), post = { kind: 'post', x: 0, z: -1, r: 0.038, height: 1.9 }, y = 0.1, u = V(-0.02, 1, 0).normalize();
    return extend(b, log, {
      rhythm: bent([{ id: 'up', dur: 1.3 }, { id: 'top', dur: 0.7 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.3 }]), levels: TRI, arm: (k) => ({ u, m: square(u, V(lerp(0.16, 0.02, k), 0, -1)), bend: lerp(104, STRAIGHT, k), twist: -60 }),
      gear: (frames, tracks) => [{ kind: 'bench', ...FLAT, alone: true }, post, strip(frames, tracks, { over: [{ fist: 'r' }, { at: [0, y, post.z], r: post.r }, { fist: 'l' }], width: 0.03, thick: 0.0045, tight: 1.12 }, log)],
      check: (frames) => clear(b, frames, log, (h) => ({ лента: [h.hold.clone().addScaledVector(h.dir, -0.047), V(0, y, post.z)] })),
    });
  },
};

/** Лечь на прямую скамью, руки свободны. */
function flat(b, log) {
  onBench(b, { bench: FLAT, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log);
  girdle(b, { protraction: 0, elevation: -2 });
  return b;
}
