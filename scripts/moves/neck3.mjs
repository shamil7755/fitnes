// Растяжка шеи: наклоны головы с рукой и без неё, удержание с полотенцем.
import { V, rad, s5 } from './lib/kit.mjs';
import { Body, along, at, cm, elbowTo } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { sit, stand } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { skull } from './lib/neck-skull.mjs';
import { tangent } from './lib/neck-hands.mjs';
import { behindBack, lock, loose, mix, onFloor, onHead, breath, hold, headSkin, onLap, stretch, swapArms, towelLength, towelTrack } from './lib/neck3.mjs';

const SEAT = { top: 0.43, width: 0.28, length: 1.1, thick: 0.08, from: -1.0 }, BENCH = { kind: 'bench', ...SEAT, alone: true };
const FEET = { x: 0.2, z: 0.42, yaw: 14 };
const CHAIR = { kind: 'neckchair', top: 0.45, half: 0.21, from: -0.25, to: 0.17, thick: 0.034, back: 0.86 };
const onChair = (fig, log) => sit(new Body(fig), { top: CHAIR.top, feet: { x: 0.16, z: 0.42, yaw: 10 }, seat: [CHAIR.from, CHAIR.to] }, log);
const onBench = (fig, log) => sit(new Body(fig), { top: SEAT.top, feet: FEET, seat: [-0.2, 0.1] }, log);
const upright = (fig, log) => stand(new Body(fig), { feet: { x: 0.11, z: 0, yaw: 9 }, hip: 0.872 }, log);

/** Шея сбоку: наклон к стороне s; растягивается другая сторона. */
const SIDE = (o) => ({ [`trapezius_upper@${o}`]: 1, [`scalenes@${o}`]: 1, [`levator_scapulae@${o}`]: 0.8, [`sternocleidomastoid@${o}`]: 0.8, [`splenius@${o}`]: 0.5 });
/** Место ладони, перекинутой через макушку: side — на сколько ° от макушки к другому уху, back — назад. */
const over = (S, { side = 24, back = 8, turn = 0 }) => {
  const a = rad(side), at = S.along(V(Math.sin(a), Math.cos(a), -Math.sin(rad(back))));
  return { at, dir: V(Math.cos(a), -Math.sin(a), Math.sin(rad(turn))) };
};

export const moves = {
  // Сидя: правая ладонь сверху чуть помогает голове наклониться к правому плечу, левое плечо опущено
  'neck-side-press': (fig, log) => {
    const S = skull(fig), b = onBench(fig, log);
    const neck = (u) => ({ neck: { side_bend: mix([[0, 0, 0], [-13, -12, -9]], u), flexion: 0 }, spine: { side_bend: mix([[0, 0, 0, 0, 0], [0, 0, 0, 0, -2]], u) } });
    return stretch(b, S, log, {
      neck, arms: [
        onHead(b, S, 'r', { ...over(S, {}), pole: V(-1, 0.25, 0.1), girdle: { elevation: 8, protraction: 4 } }, log),
        onLap(b, 'l', { girdle: { elevation: [-2, -6] } }, log),
      ], levels: SIDE('l'), gear: [BENCH],
    });
  },

  // Стоя: правая рука слегка тянет голову к плечу, левая висит и тянется вниз
  'neck-side-stretch': (fig, log) => {
    const S = skull(fig), b = upright(fig, log);
    const neck = (u) => ({ neck: { side_bend: mix([[0, 0, 0], [-13, -12, -9]], u), flexion: 0 }, spine: { side_bend: mix([[0, 0, 0, 0, 0], [0, 0, 0, 0, -2]], u) } });
    return stretch(b, S, log, {
      neck, arms: [
        onHead(b, S, 'r', { ...over(S, { side: 36 }), pole: V(-1, 0.25, 0.1), girdle: { elevation: 8, protraction: 4 } }, log),
        loose(b, 'l', { elevation: [-2, -7] }),
      ], levels: SIDE('l'), gear: [],
    });
  },

  // Стоя: правая кисть за спиной, голова наклонена к левому плечу
  'trap-stretch-hand-behind': (fig, log) => {
    const S = skull(fig), b = upright(fig, log);
    const neck = (u) => ({ neck: { side_bend: mix([[0, 0, 0], [13, 12, 9]], u), flexion: mix([0, 2], u) }, spine: { side_bend: mix([[0, 0, 0, 0, 0], [0, 0, 0, 0, 2]], u) } });
    return stretch(b, S, log, { neck, arms: [behindBack(b, 'r', { girdle: { elevation: [-2, -6] } }, log), loose(b, 'l')], levels: { ...SIDE('r'), 'sternocleidomastoid@r': 0.6 }, gear: [] });
  },

  // Сидя на стуле: руки на бёдрах, правое плечо тянется вниз, голова уходит влево и чуть назад, подбородок немного вверх
  'scalene-stretch': (fig, log) => {
    const S = skull(fig), b = onChair(fig, log);
    const neck = (u) => ({ neck: { side_bend: mix([[0, 0, 0], [12, 11, 8]], u), rotation: mix([[0, 0, 0], [-5, -5, -5]], u), flexion: mix([[0, 0, 0], [-4, -4, -5]], u) }, spine: { side_bend: mix([[0, 0, 0, 0, 0], [0, 0, 0, 1, 2]], u) } });
    return stretch(b, S, log, {
      neck, arms: [onLap(b, 'r', { girdle: { elevation: [-3, -8] } }, log), onLap(b, 'l', {}, log)],
      levels: { 'scalenes@r': 1, 'sternocleidomastoid@r': 0.7, 'trapezius_upper@r': 0.6, 'levator_scapulae@r': 0.4 }, gear: [CHAIR],
    });
  },

  // Сидя: лицо повёрнуто вправо, подбородок идёт к правому плечу, левое плечо тянется вниз
  'scm-stretch': (fig, log) => {
    const S = skull(fig), b = onBench(fig, log);
    const neck = (u) => ({ neck: { rotation: mix([[0, 0, 0], [-19, -19, -18]], u), flexion: mix([[0, 0, 0], [5, 5, 6]], u), side_bend: mix([[0, 0, 0], [-1, -1, -2]], u) }, spine: { rotation: mix([[0, 0, 0, 0, 0], [0, 0, 0, -1, -2]], u) } });
    return stretch(b, S, log, {
      neck, arms: [onLap(b, 'r', {}, log), onLap(b, 'l', { girdle: { elevation: [-2, -7] } }, log)],
      levels: { sternocleidomastoid: 1, 'scalenes@l': 0.5, 'trapezius_upper@l': 0.5, 'splenius@l': 0.5 }, gear: [BENCH], out: 2,
    });
  },

  // Сидя: нос тянется к правой подмышке, правая ладонь лежит на затылке, левое плечо опущено
  'diagonal-neck-stretch': (fig, log) => {
    const S = skull(fig), b = onChair(fig, log);
    const neck = (u) => ({ neck: { rotation: mix([[0, 0, 0], [-12, -12, -12]], u), flexion: mix([[0, 0, 0], [13, 12, 9]], u), side_bend: mix([[0, 0, 0], [-6, -5, -4]], u) }, spine: { flexion: mix([[0, 0, 0, 0, 0], [0, 0, 0, 1, 3]], u) } });
    return stretch(b, S, log, {
      neck, arms: [
        onHead(b, S, 'r', { at: S.at(150, 0.07), dir: tangent(150, 90), pole: V(-1, 0.1, 0.8), wrist: -10, girdle: { elevation: 7, protraction: [2, 6] } }, log),
        onLap(b, 'l', { girdle: { elevation: [-2, -7] } }, log),
      ], levels: { 'levator_scapulae@l': 1, 'trapezius_upper@l': 1, 'splenius@l': 0.8, 'semispinalis_capitis@l': 0.6, 'rhomboids@l': 0.3 }, gear: [CHAIR],
    });
  },

  // Сидя на полу: пальцы в замке на затылке, локти смотрят вперёд, подбородок опускается к груди
  'chin-to-chest-stretch': (fig, log) => {
    const S = skull(fig), M = { kind: 'mat', width: 0.66, length: 1.1, thick: 0.012, z: 0.18 }, b = onFloor(new Body(fig), { floor: M.thick }, log), H = lock(fig, S, {}, log), base = b.spine.flexion;
    const neck = (u) => ({ neck: { flexion: mix([[0, 0, 0], [16, 14, 10]], u) }, spine: { flexion: base.map((v, i) => v + u * [0, 0, 1, 3, 5][i]) } });
    const hand = (s) => onHead(b, S, s, { held: H[s], pole: [V(-0.75, -0.2, 1), V(-0.35, -0.5, 1)], wrist: -10, girdle: { elevation: [6, 4], protraction: [4, 12] } }, log);
    return stretch(b, S, log, { neck, arms: [hand('r'), hand('l')], levels: { splenius: 1, semispinalis_capitis: 1, trapezius_upper: 0.8, levator_scapulae: 0.6, erector_spinae: 0.25 }, gear: [M] });
  },

  // Сидя на стуле: обе ладони на затылке слегка тянут голову вниз; на выходе локти расходятся в стороны и плечи раскрываются
  'back-neck-stretch': (fig, log) => {
    const S = skull(fig), b = onChair(fig, log);
    const neck = (u) => ({ neck: { flexion: mix([[-1, -1, 0], [15, 13, 9]], u) }, spine: { flexion: mix([[0, 0, 0, -1, -1], [0, 0, 1, 2, 4]], u) } });
    const right = onHead(b, S, 'r', { at: S.at(134, 0.075), dir: tangent(134, 72), pole: [V(-1, 0, 0.5), V(-0.8, -0.35, 1)], wrist: -10, girdle: { elevation: [2, 5], protraction: [-8, 10] } }, log), left = onHead(b, S, 'l', { held: right.state.H, pole: [V(-1, 0, 0.5), V(-0.8, -0.35, 1)], wrist: -10, girdle: { elevation: [2, 5], protraction: [-8, 10] } }, log);
    return stretch(b, S, log, { neck, arms: [right, left], levels: { splenius: 1, semispinalis_capitis: 1, trapezius_upper: 0.8, levator_scapulae: 0.6 }, gear: [CHAIR] });
  },

  // Стоя: голова медленно уходит назад, руки в замке поддерживают затылок
  'front-neck-stretch': (fig, log) => {
    const S = skull(fig), b = upright(fig, log), H = lock(fig, S, { y: 0.055 }, log);
    const neck = (u) => ({ neck: { flexion: mix([[0, 0, 0], [-10, -10, -11]], u) }, spine: { flexion: mix([[0, 0, 0, 0, 0], [0, 0, 0, -2, -3]], u) } });
    const hand = (s) => onHead(b, S, s, { held: H[s], pole: [V(-1, 0, 0.6), V(-1, 0, 0.5)], wrist: -10, girdle: { elevation: 5, protraction: [2, -2] } }, log);
    return stretch(b, S, log, { neck, arms: [hand('r'), hand('l')], levels: { sternocleidomastoid: 1, infrahyoid_muscles: 1, scalenes: 0.6 }, gear: [], out: 2.2 });
  },

  // Стоя: голова наклонена к плечу, рука через макушку давит на неё, а голова — на руку; потом то же в другую сторону
  'neck-isometric-tilt': (fig, log) => {
    const S = skull(fig), b = upright(fig, log), STAY = 2.6, GO = 2.4, half = STAY + 2 * GO, total = half * 2, LAG = 0.35, MOVE = 3;
    const ph = (id, side, from, to) => ({ id, side, from, to }), r1 = (v) => Math.round(v * 1e4) / 1e4;
    const rhythm = { total, u: () => 1, phases: [ph('hold', 'l', 0, STAY), ph('down', 'l', STAY, STAY + GO), ph('up', 'r', STAY + GO, half), ph('hold', 'r', half, half + STAY), ph('down', 'r', half + STAY, half + STAY + GO), ph('up', 'l', half + STAY + GO, total)].map((p) => ({ ...p, from: r1(p.from), to: r1(p.to) })) };
    const go = (x) => s5(Math.min(1, Math.max(0, x))), local = (t, s) => ((s === 'r' ? t : t + half) % total);
    // сначала одна рука уходит с головы, потом поднимается другая: у головы они не встречаются; ложится рука раньше, чем голова дойдёт до наклона
    const reachUp = (t, s) => { const x = local(t, s); return x < STAY + LAG ? 1 : x < half ? 1 - go((x - STAY - LAG) / MOVE) : x > total - LAG ? 1 : go((x - (total - LAG - MOVE)) / MOVE); };
    const tilt = (t) => { const f = (x) => (x < STAY ? 1 : x < STAY + GO ? 1 - go((x - STAY) / GO) : x > total - GO ? go((x - total + GO) / GO) : 0); return f(local(t, 'l')) - f(local(t, 'r')); };
    const arms = swapArms(b, S, over(S, { side: 32 }), { pole: V(-1, 0.25, 0.1) }, log);
    const pose = (_, t) => {
      const k = tilt(t);
      b.neck = { side_bend: [11 * k, 10 * k, 8 * k] }; b.spine = { side_bend: [0, 0, 0, 0, k], flexion: [0, 0, 0, 0, 0] };
      for (const s of ['r', 'l']) arms.put(s, reachUp(t, s));
      return {};
    };
    arms.start((t) => pose(1, t), total);
    return arms.finish(cycle(b, log, { rhythm, pose, levels: { sternocleidomastoid: 1, scalenes: 1, levator_scapulae: 1, splenius: 0.5, semispinalis_capitis: 0.5, trapezius_upper: 0.6 }, gear: () => [] }));
  },

  // Сидя: полотенце за затылком, концы в кулаках; руки тянут вперёд, голова упирается назад и стоит на месте
  'towel-neck-isometric': (fig, log) => {
    const S = skull(fig), b = onBench(fig, log), R = 0.011, HOLD = V(-0.13, -0.01, 0.32);
    const T = { y: 0.055, width: 0.1, thick: 0.007 }, skin = headSkin(S, T.y), { grip, offset } = gripFor(fig, R, 0);
    b.grasp({ grip, offset });
    const pose = (u, t) => {
      const air = -0.35 * breath(t);
      b.neck = { flexion: 0 }; b.spine = { flexion: [0, 0, 0, air, air] };
      Object.assign(b.arm.r, { protraction: mix([4, 1], u), elevation: mix([-2, 0], u) });
      const m = b.world()[S.joint], o = V(0, 0, 0).setFromMatrixPosition(m), p = o.clone().add(HOLD).add(V(0, mix([-0.03, 0], u), mix([-0.045, 0], u))), axis = V(-0.15, -0.55, 0.82);
      b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis, 10), elbowTo(h, V(-0.45, -1, 0), 100)], { iters: 40, wrist: 0, stiff: 2, lim: { hand: [-32, 32] } });
      b.mirror('r', ['arm']);
      return { at: { r: p }, tracks: { towel: towelTrack(m, S, T.y) } };
    };
    b.setArm('r', { flexion: 60, abduction: 10, elbow: 90, supination: -80 });
    for (let i = 0; i < 8; i++) pose(1, 0);
    const res = cycle(b, log, {
      rhythm: hold(1.4), pose, grips: 'r', levels: { splenius: 1, semispinalis_capitis: 1, trapezius_upper: 0.6, levator_scapulae: 0.5 },
      gear: (_, tracks) => [BENCH, { kind: 'necktowel', skin, width: T.width, thick: T.thick, rest: towelLength(skin, T, tracks), tail: 0.13 }],
    });
    for (const u of [1, 0]) { pose(u, 0); pose(u, 0); const h = b.hand('r'); log(`${u}: локоть ${h.elbow.toArray().map(cm).join(' ')}, рукоять ${h.hold.toArray().map(cm).join(' ')}, вдоль ${h.dir.toArray().map((v) => v.toFixed(2)).join(' ')}, ${b.text()}`); }
    return res;
  },
};
