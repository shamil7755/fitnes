// Средняя и задняя часть плеч: подъёмы рук в стороны сидя, в наклоне, лёжа, на блоке и в тренажёре. Решения для гантелей — из delts.mjs.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, Z, along, at, cm, elbowTo } from './lib/body.mjs';
import { onBench, sit, stand } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';
import { raise, reachOut } from './lib/delts-raise.mjs';
import { dress, openHand } from './lib/hands.mjs';
import { LOOSE } from './lib/posterior-arms.mjs';
import { chestDown } from './lib/raises-chest.mjs';
import { oneArm } from './lib/raises-one.mjs';
import { prone, raiseT } from './lib/raises-prone.mjs';
import { SITTING } from './pec-deck.mjs';

/** Цикл начинается наверху: это кадр для картинки. */
const RAISE = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.3 }];
const SIDE = { deltoid_lateral: 1, deltoid_anterior: 0.5, supraspinatus: 0.5, trapezius_upper: 0.4, serratus_anterior: 0.3 };
const REAR = { deltoid_posterior: 1, trapezius_middle: 0.5, rhomboids: 0.45, infraspinatus: 0.4, teres_minor: 0.4, deltoid_lateral: 0.35 };
const held = (fig, slant, log) => ({ ...gripFor(fig, KNURL, slant, log), slant });

/** Рука идёт по дуге от low до out (направления от плеча к запястью, правая сторона), локоть смотрит вверх-назад по ходу дуги. */
const arc = (low, out, back = 0) => {
  const a = low.clone().normalize(), b = out.clone().normalize(), all = Math.acos(a.dot(b)), side = b.addScaledVector(a, -b.dot(a)).normalize();
  return (u) => { const c = Math.cos(all * u), s = Math.sin(all * u); return { d: a.clone().multiplyScalar(c).addScaledVector(side, s), pole: side.clone().multiplyScalar(c).addScaledVector(a, -s).setZ(-back) }; };
};

export const moves = {
  // Как стоя, но человек сидит на краю скамьи: раскачаться и помочь ногами нельзя
  'seated-lateral-raise': (fig, log) => {
    const seat = 0.45, b = new Body(fig, held(fig, 8, log));
    b.setArms({ abduction: 14, elbow: 12 });
    sit(b, { top: seat, z: 0, lean: 2, spine: [0, 0, 0, 0, 0], neck: [-1, -1, 0], feet: { x: 0.13, z: 0.4, yaw: 10 }, seat: [-0.2, 0.12] }, log);
    return raise(b, log, {
      arm: (u) => ({ d: reachOut(lerp(14, 90, u), lerp(8, 14, u)), bend: 15, axis: V(-lerp(0.1, 0.36, u), lerp(0, 0.12, u), -1).normalize(), pole: V(lerp(-0.6, 0, u), lerp(0, 0.45, u), -1), wrist: 0 }),
      protraction: [2, 2], elevation: [-2, 0], rhythm: tempo(RAISE), levels: SIDE,
      gear: (frames) => [...dumbbells(8)(b, frames), { kind: 'bench', top: seat, width: 0.28, length: 1.1, thick: 0.08, from: -0.95, alone: true }],
    });
  },

  // Стоя в наклоне, спина прямая; руки от отвеса идут точно в стороны до высоты плеч
  'bent-over-raise': (fig, log) => {
    const b = new Body(fig, held(fig, 8, log)), load = V(0, 0.5, 0.2);
    b.setArms({ flexion: 60, elbow: 14, supination: -80 });
    for (let i = 0; i < 3; i++) { stand(b, { feet: { x: 0.14, z: 0, yaw: 10 }, hip: 0.81, lean: 73, spine: [0, 0, -1, -1, -1], neck: [-7, -7, -6], load: [[0.12, load]] }, i > 1 ? log : null); load.z = b.joint('upper_arm_r').z; }
    const way = arc(V(-0.08, -1, 0.02), V(-1, 0, 0.04), 0.6);
    return raise(b, log, {
      arm: (u) => ({ ...way(u), bend: 17, axis: V(lerp(-0.04, 0.1, u), lerp(0.2, 0.06, u), -1).normalize(), wrist: 0 }),
      protraction: [10, -6], begin: 60, rhythm: tempo(RAISE), levels: { ...REAR, erector_spinae: 0.3, hamstring: 0.2 }, gear: (frames) => dumbbells(8)(b, frames),
    });
  },

  // Грудь лежит на скамье, поэтому корпус не помогает
  'incline-rear-delt-raise': (fig, log) => {
    const bench = { top: 0.41, width: 0.27, thick: 0.07, tilt: 38, back: 0.88, seat: 0.36, rise: 4 }, b = new Body(fig, held(fig, 8, log));
    b.setArms({ flexion: 52, abduction: 6, elbow: 14, supination: -80, protraction: 10 });
    chestDown(b, bench, { over: 0.02, spine: [0, -1, -1, -1, 0], neck: [-5, -5, -5] }, log);
    const way = arc(V(-0.1, -1, 0.04), V(-1, 0, 0.06), 0.6);
    return raise(b, log, {
      arm: (u) => ({ ...way(u), bend: 15, axis: V(lerp(-0.04, 0.1, u), lerp(0.15, 0.06, u), -1).normalize(), wrist: 0 }),
      protraction: [10, -8], begin: 60, rhythm: tempo(RAISE), levels: REAR, gear: (frames) => [...dumbbells(8)(b, frames), { ...bench, kind: 'curlincline', z: 0, turned: true }],
    });
  },

  // Руки прямые, идут на треть вперёд от боков, большие пальцы смотрят вверх
  'scaption': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 8, log)), { feet: { x: 0.125, z: 0, yaw: 10 }, hip: 0.872, lean: 2, spine: 0, neck: [-1, -1, 0] }, log), ahead = rad(33), way = arc(reachOut(15, 30), reachOut(90, 33));
    return raise(b, log, {
      // большой палец впереди по ходу дуги; внизу кисть чуть довёрнута вперёд — так рука висит свободно
      arm: (u) => { const w = way(u), t = V(lerp(-0.12, -Math.cos(ahead), u), 0, 1).normalize(); return { d: w.d, bend: 5, axis: u < 0.999 ? w.pole.clone().setY(0).lerp(t, 1 - u).setY(w.pole.y).normalize().negate() : w.pole.clone().negate(), pole: V(-0.2, 0, -1).lerp(V(0, -1, -0.5), u), wrist: 0 }; },
      protraction: [2, 6], elevation: [-2, 0], begin: 0, rhythm: tempo(RAISE), gear: (frames) => dumbbells(8)(b, frames),
      levels: { deltoid_lateral: 1, deltoid_anterior: 0.8, supraspinatus: 0.7, serratus_anterior: 0.45, trapezius_upper: 0.35, trapezius_lower: 0.35 },
    });
  },

  // Стойка слева, трос идёт перед корпусом; левая рука держится за поручень
  'cable-lateral-raise': (fig, log) => {
    const r = 0.0165, post = { at: [0.76, 0.24], turn: -90, pulley: 0.2, r, side: 'r', picked: 2, rail: { y: 1.02, out: 0.16, half: 0.29, r: 0.0155 } };
    const b = stand(new Body(fig, { ...gripFor(fig, r, 8, log), slant: 8 }), { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.872, lean: 2, spine: 0, neck: [-1, -1, 0] }, log);
    const P = V(post.at[0] - post.rail.out, post.rail.y, 0.08), pole = V(0.1, -1, -0.5);
    b.arm.l.elevation = 1;
    b.aimAt('l', P.clone().add(V(-0.06, 0.05, 0)), pole, -60);
    let e;
    for (let i = 0; i < 4; i++) e = b.reach('l', (h) => [at(h.hold, P), along(h.dir, V(0, 0, -1)), elbowTo(h, pole, 160)], { iters: 150, stiff: 2, lim: { hand: [-32, 32] } });
    log(`левая рука на поручне: ошибка ${e.error.toFixed(2)}, ${b.text('l')}`);
    const way = arc(V(0.4, -1, 0.34), reachOut(89, 16));
    return oneArm(b, log, {
      post, rhythm: tempo(RAISE), protraction: [6, 2], elevation: [-2, 0], begin: -30,
      arm: (u) => ({ d: way(u).d, bend: 15, axis: V(lerp(-0.5, -0.3, u), lerp(-0.35, 0.1, u), -1), pole: V(lerp(-1, 0, u), lerp(0, 0.45, u), lerp(-0.6, -1, u)) }),
      levels: { 'deltoid_lateral@r': 1, 'deltoid_anterior@r': 0.45, 'supraspinatus@r': 0.5, 'trapezius_upper@r': 0.4, 'serratus_anterior@r': 0.3 },
    });
  },

  // Спиной к стойке: трос идёт снизу вдоль бедра
  'cable-front-raise': (fig, log) => {
    const r = 0.0165, b = stand(new Body(fig, { ...gripFor(fig, r, 10, log), slant: 10 }), { feet: { x: 0.125, z: 0, yaw: 9 }, hip: 0.872, lean: 2, spine: 0, neck: [-1, -1, 0] }, log);
    dress(b, openHand(fig, LOOSE), ['l']);
    b.setArm('l', { flexion: 1, abduction: 6, elbow: 14, supination: -95 });
    return oneArm(b, log, {
      post: { at: [-0.31, -0.7], turn: 0, pulley: 0.2, r, side: 'r', picked: 2 }, rhythm: tempo(RAISE), protraction: [4, 6], elevation: [-2, 0], begin: -70,
      arm: (u) => { const a = rad(lerp(16, 93, u)); return { d: V(-lerp(0.18, 0.03, u), -Math.cos(a), Math.sin(a)), bend: 12, axis: V(-1, lerp(0, -0.1, u), lerp(-0.2, 0, u)), pole: V(-1, lerp(0, -0.35, u), lerp(-0.5, 0, u)) }; },
      levels: { 'deltoid_anterior@r': 1, 'deltoid_lateral@r': 0.4, 'pectoralis_major_clavicular@r': 0.45, 'trapezius_upper@r': 0.3, 'serratus_anterior@r': 0.35 },
    });
  },

  // Рычаги качаются вокруг плеч: локти согнуты под прямым углом, валики лежат снаружи на предплечьях
  'lateral-raise-machine': (fig, log) => {
    const seat = { top: 0.41, width: 0.27, thick: 0.07, tilt: 85, back: 0.74, seat: 0.36, rise: 0 }, r = 0.0165, T = { low: 13, high: 88 };
    const b = onBench(new Body(fig, { ...gripFor(fig, r, 8, log), slant: 8 }), { bench: seat, sink: SITTING.sink, spine: SITTING.spine, head: -3, feet: SITTING.feet }, log);
    const girdle = (u) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(-2, -4, u), elevation: lerp(-4, 1, u) }); };
    const hinge = round(b.hinge), ray = (a) => V(-Math.sin(rad(a)), -Math.cos(rad(a)), 0), out = (a) => V(-Math.cos(rad(a)), Math.sin(rad(a)), 0);
    // сначала рука идёт свободно: по ней ставятся ось рычага, рукоять и валик
    const free = [], hold = (a) => { girdle((a - T.low) / (T.high - T.low)); return b.reach('r', (h) => [along(h.elbow.clone().sub(h.shoulder).normalize(), ray(a), 60), along(h.wrist.clone().sub(h.elbow).normalize(), Z, 60), along(h.dir, ray(a))], { stiff: 2, lim: { hand: [-32, 32] } }); };
    b.aim('r', { u: ray(T.low), m: Z, bend: 90, twist: 0 });
    for (let i = 0; i < 4; i++) hold(T.low);
    for (let i = 0; i <= 10; i++) { const a = lerp(T.low, T.high, i / 10), e = hold(a); free.push({ ...b.hand('r'), a, e: e.error }); }
    const mean = (f) => free.reduce((s, h) => s + f(h), 0) / free.length, pivot = V(round(mean((h) => h.shoulder.x)), round(mean((h) => h.shoulder.y)), 0);
    const own = (p, a) => { const d = p.clone().sub(pivot); return [d.dot(ray(a)), d.dot(out(a))]; };
    const hand = [round(mean((h) => own(h.hold, h.a)[0])), round(mean((h) => own(h.hold, h.a)[1])), round(mean((h) => h.hold.z))], elbow = [mean((h) => own(h.elbow, h.a)[0]), mean((h) => h.elbow.z)];
    const spot = (a) => pivot.clone().addScaledVector(ray(a), hand[0]).addScaledVector(out(a), hand[1]).setZ(hand[2]);
    log(`ось рычага ${pivot.toArray().map(cm).join(' ')}, рукоять от неё ${hand.map(cm).join(' ')}, локоть ${elbow.map(cm).join(' ')}, свободная рука: ошибка до ${Math.max(...free.map((h) => h.e)).toFixed(1)}`);
    const pose = (u) => {
      const a = lerp(T.low, T.high, u);
      girdle(u);
      b.reach('r', (h) => [at(h.hold, spot(a)), along(h.dir, ray(a)), elbowTo(h, ray(a).addScaledVector(Z, -1), 160)], { stiff: 2, iters: 40, lim: { hand: [-32, 32] } });
      b.mirror('r', ['arm']);
      return { at: { r: spot(a) }, tracks: { lever: round(rad(a), 1e5) } };
    };
    for (let i = 10; i >= 0; i--) pose(i / 10);
    // валик: снаружи на предплечье сразу за локтем
    const zp = round(elbow[1] + 0.075), fore = b.patch('fore', /^(forearm|radius)(_ease\d)?_r/), skin = [];
    for (let i = 0; i <= 10; i++) { pose(i / 10); const a = lerp(T.low, T.high, i / 10), P = b.surface(fore); let m = -1; for (let k = 0; k < P.length; k += 3) if (Math.abs(P[k + 2] - zp) < 0.07) m = Math.max(m, own(V(P[k], P[k + 1], P[k + 2]), a)[1]); skin.push(m); }
    const pad = [round(elbow[0]), round(Math.max(...skin) - 0.012), zp];
    log(`кожа под валиком: ${skin.map((v) => cm(v)).join(' ')} см`);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }]), pose, levels: { deltoid_lateral: 1, deltoid_anterior: 0.4, supraspinatus: 0.5, trapezius_upper: 0.35, serratus_anterior: 0.3 },
      gear: () => [{ kind: 'lateralraise', seat: { ...seat, z: hinge }, pivot: [round(-pivot.x), pivot.y], hand, pad, r, from: round(rad(T.low), 1e4) }],
    });
  },

  // Лёжа на животе, руки в стороны, большие пальцы вверх
  'prone-t-raise': (fig, log) => {
    const b = new Body(fig), M = { width: 0.78, length: 1.86, thick: 0.012 };
    prone(b, M.thick, {}, log);
    return raiseT(b, log, {
      up: 8, ahead: 0, protraction: [2, -14], elevation: [2, -4], rhythm: tempo([{ id: 'top', dur: 2 }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.2 }]),
      levels: { trapezius_middle: 1, deltoid_posterior: 1, rhomboids: 0.8, trapezius_lower: 0.6, infraspinatus: 0.5, teres_minor: 0.5 }, gear: () => [{ kind: 'mat', ...M, z: -0.6 }],
    });
  },
};
