// Ползание и ходьба на четвереньках и «крабом»: пакет matcrawl.
import { Crawler, V, bones, bound, sideways, elbow, flats, forearms, gait, instep, onElbows, own, ownQ, palm, palms, ring, shins, toes } from './lib/matcrawl.mjs';
import { CRAB, CRABBY, crabArms, crabHold, crabKick, crabReach } from './lib/matcrawl-crab.mjs';
import { kickThrough } from './lib/matcrawl-through.mjs';

const CORE = { rectus_abdominis: 0.5, transversus_abdominis: 0.5, external_oblique: 0.5, internal_oblique: 0.5 };

export const moves = {
  // «Медведь» назад: ладонь и противоположная стопа переставляются к ногам вместе, колени низко, спина ровная
  'n100443': (fig, log) => {
    const H = palm(fig, log, 6), b = new Crawler(fig, { hand: H }), wave = (f) => Math.cos(2 * Math.PI * f);
    b.pitch = 88;
    return gait(b, log, {
      way: -0.5, period: 2.4, first: 0.42, calm: 0.06, mark: 0.125, belt: { z: -0.35, length: 1.66, width: 0.76 },
      hand: { at: 0.5, duty: 0.58, land: -0.13 }, foot: { at: 0, duty: 0.58, land: -1.03 },
      trunk: (f) => ({ at: V(-0.025 * wave(f - 0.79), 0.533, 0), hip: 0.505, yaw: 1.5 * wave(f - 0.3), twist: -4.5 * wave(f - 0.79), spine: [0, 1, 1, 0, 0], neck: [-3, -3, -3], blades: 7 }),
      arm: palms(b, H, { x: 0.19, how: { straight: elbow(28), bent: elbow(40) }, bend: 9, fold: 46, tilt: 5 }),
      leg: toes(b, { x: 0.115, yaw: 5, sole: ring([[0, 68], [0.3, 56], [0.58, 50], [0.8, 66]]), high: 0.04, knee: [V(-0.13, 0.1, -0.3), V(-0.12, -0.75, 0.75)], near: (m) => 1 - m.u }),
      levels: { ...CORE, deltoid_anterior: 1, deltoid_lateral: 0.6, quadriceps: 0.9, serratus_anterior: 0.35, triceps: 0.3 },
    });
  },
  // «Ящерица»: грудь на ладонь от пола, колено выходит наружу к локтю своей стороны, другая рука впереди
  'n100449': (fig, log) => {
    const H = palm(fig, log, 4), b = new Crawler(fig, { hand: H }), wave = (f) => Math.cos(2 * Math.PI * f);
    b.pitch = 88;
    return gait(b, log, {
      way: 0.88, period: 4, first: 0, mark: 0.11, belt: { z: -0.33, length: 1.94, width: 1 },
      hand: { at: 0.5, duty: 0.62, land: 0.35 }, foot: { at: 0, duty: 0.62, land: -0.62 },
      trunk: (f) => ({ at: V(-0.03 * wave(f - 0.81), 0.25, 0), hip: 0.27, yaw: 9 * wave(f), side: -22 * wave(f), look: { side: 8 * wave(f) }, spine: [1, 1, 1, 1, 1], neck: [-5, -5, -5], blades: 5 }),
      arm: palms(b, H, { x: 0.3, how: { straight: V(-0.8, 0.2, -0.6), bent: V(-1, 0.3, -0.35) }, bend: null, high: 0.03, tilt: 12 }),
      leg: toes(b, { x: 0.37, yaw: 25, sole: ring([[0, 48], [0.3, 52], [0.62, 70], [0.8, 60]]), high: 0.03, out: 0.03, low: ring([[0, 0.2], [0.3, 0.17], [0.62, 0.13], [0.8, 0.19]]) }),
      free: ['y'],
      levels: { ...CORE, chest: 0.5, deltoid_anterior: 1, triceps: 0.5, quadriceps: 0.8, serratus_anterior: 0.35 },
    });
  },
  // «Леопард»: на предплечьях и носках, предплечье и противоположная нога идут вместе, колени и таз низко
  'n100451': (fig, log) => {
    const A = onElbows(fig, log, { half: 0.18 }), b = new Crawler(fig, { hand: A.hand }), wave = (f) => Math.cos(2 * Math.PI * f);
    b.pitch = 88;
    return gait(b, log, {
      way: 0.44, period: 2.8, first: 0, calm: 0.05, mark: 0.11, belt: { z: -0.21, length: 1.78, width: 0.76 },
      hand: { at: 0.5, duty: 0.6, land: 0.14 }, foot: { at: 0, duty: 0.6, land: -0.7 },
      trunk: (f) => ({ at: V(-0.02 * wave(f - 0.8), 0.315, 0), hip: 0.375, yaw: 4 * wave(f), side: -9 * wave(f), look: { side: 4 * wave(f) }, spine: [1, 1, 1, 0, 0], neck: [-5, -5, -5], blades: 6 }),
      arm: forearms(b, A, { x: 0.19, turn: 0, high: 0.035 }),
      leg: toes(b, { x: 0.23, yaw: 14, sole: ring([[0, 56], [0.3, 58], [0.6, 70], [0.8, 62]]), high: 0.03, out: 0.02, low: ring([[0, 0.125], [0.3, 0.115], [0.6, 0.11], [0.8, 0.125]]) }),
      levels: { ...CORE, deltoid_anterior: 1, deltoid_lateral: 0.6, quadriceps: 0.8, serratus_anterior: 0.35 },
    });
  },
  // «Тюлень»: прямые руки шагают, прямые ноги волочатся на тыле стоп
  'n100462': (fig, log) => {
    const H = palm(fig, log, 6), b = new Crawler(fig, { hand: H }), wave = (f) => Math.cos(2 * Math.PI * f), O = instep(fig, { x: 0.085, z: 0, phi: 122 }), L = bones(fig, 'leg', 'r').span(4), LINE = 0.505, leg = (s) => {
      const hip = b.joint('thigh_' + s), p = own(s, O.p), dy = hip.y - p.y, dx = hip.x - p.x;
      p.z = hip.z - Math.sqrt(L * L - dy * dy - dx * dx);
      return (b.info.legs[s] = b.legTo(s, { p, q: ownQ(s, O.q), toes: ownQ(s, O.toes), pole: V(0, -1, 0.3) }));
    };
    b.pitch = 72;
    return gait(b, log, {
      way: 0.46, period: 2.4, first: 0.05, calm: 0.05, mark: 0.115, belt: { z: -0.53, length: 1.9, width: 0.74 },
      hand: { at: 0.5, duty: 0.58, land: 0.13 }, foot: { at: 0, duty: 0.6, land: 0 },
      trunk: (f) => { const y = 0.55; return { at: V(-0.03 * wave(f - 0.79), y, 0), hip: O.p.y + ((y - O.p.y) * L) / (L + LINE) + 0.012, yaw: 2 * wave(f - 0.3), spine: [-1, -1, 0, 0, 1], neck: [-3, -3, -3], blades: 8 }; },
      arm: palms(b, H, { x: 0.2, how: { straight: elbow(28), bent: elbow(40) }, bend: 6, fold: 48, tilt: 5 }), leg,
      levels: { ...CORE, rectus_abdominis: 1, transversus_abdominis: 0.8, external_oblique: 0.6, internal_oblique: 0.6, deltoid_anterior: 1, deltoid_lateral: 0.6, chest: 0.5, triceps: 0.5, serratus_anterior: 0.35 },
    });
  },
  // «Лягушка»: колени широко на коврике, голени параллельны; колено подтягивается к ладони своей стороны, потом уходит вперёд ладонь, потом — другая сторона
  'n100459': (fig, log) => {
    const H = palm(fig, log, 6), b = new Crawler(fig, { hand: H }), wave = (f) => Math.cos(2 * Math.PI * f);
    b.pitch = 65; b.trunk({ at: V(0, 0.56, 0), hip: 0.33, spine: [0, 0, 1, 1, 0] });
    const S = shins(b, { x: 0.385, out: 0.02, toe: 0.12, high: 0.03 });
    log(`колено и голеностоп лёжа: ${JSON.stringify(S.fit(-0.45))}`);
    return gait(b, log, {
      way: 0.32, period: 4, first: 0, mark: 0.08, belt: { z: -0.34, length: 1.52, width: 1.3 },
      hand: { at: 0.25, duty: 0.75, land: 0.13 }, foot: { at: 0, duty: 0.75, land: -0.33 },
      trunk: () => ({ at: V(0, 0.56, 0), hip: 0.33, yaw: 0, spine: [0, 0, 1, 1, 0], neck: [-4, -5, -5], blades: 6 }),
      arm: palms(b, H, { x: 0.21, how: { straight: elbow(28), bent: elbow(40) }, bend: 9, fold: 46, tilt: 5 }),
      leg: S.put, kneel: S.need, free: ['x', 'y', 'hip', 'twist', 'pr', 'pl'],
      levels: { deltoid_anterior: 0.6, adductor_longus: 0.8, adductor_brevis: 0.8, adductor_magnus: 0.8, gluteal: 0.5 },
    });
  },
  // По-пластунски: живот на полу, вперёд идут локоть и колено одной стороны
  'n100452': (fig, log) => {
    const A = onElbows(fig, log, { fists: true, half: 0.18 }), b = new Crawler(fig, { hand: A.hand }), wave = (f) => Math.cos(2 * Math.PI * f), spine = [0, -1, -2, -2, -1];
    b.pitch = 85; b.trunk({ at: V(0, 0.2, 0), hip: 0.135, twist: -8, spine });
    const S = shins(b, { x: 0.5, out: 0.0, toe: 0.12, high: 0.022, sink: 0 });
    log(`колено и голеностоп лёжа: ${JSON.stringify(S.fit(-0.5))}`);
    return gait(b, log, {
      way: 0.44, period: 3.2, first: 0, calm: 0.06, mark: 0.11, belt: { z: -0.37, length: 1.72, width: 1.44 },
      hand: { at: 0, duty: 0.55, land: 0.121 }, foot: { at: 0, duty: 0.7, land: -0.39 },
      trunk: (f) => ({ at: V(0.011 * wave(f - 0.28), 0.2, 0), hip: 0.137, twist: -8 * wave(f - 0.23), spine, neck: [-7, -8, -8], blades: 4, lift: { r: -2 + 7 * wave(f), l: -2 - 7 * wave(f) } }),
      arm: forearms(b, A, { x: 0.392, turn: 32, high: 0.022 }),
      leg: S.put, free: ['x', 'y', 'yaw', 'twist', 'turn', 'pr', 'pl'],
      levels: { deltoid_anterior: 1, deltoid_lateral: 0.8, deltoid_posterior: 0.8, latissimus_dorsi: 0.6, abs: 0.5 },
    });
  },
  // «Медведь» вбок: сначала рука и нога одной стороны, потом другой; таз не раскачивается
  'n100444': (fig, log) => {
    const H = palm(fig, log, 6), b = new Crawler(fig, { hand: H });
    b.pitch = 88;
    return sideways(b, log, {
      step: 0.2, one: 1.2, count: 2, rest: 0.4, start: 0.8, calm: 0.1, lean: 0.03, mat: { width: 1.24, length: 1.34, z: -0.35 },
      order: [['arm r', 0, 0.46], ['leg r', 0.04, 0.5], ['arm l', 0.5, 0.96], ['leg l', 0.54, 1]],
      trunk: ({ away }) => ({ at: V(0, 0.535, 0), hip: 0.51, twist: -1.5 * away, spine: [0, 1, 1, 0, 0], neck: [-3, -3, -3], blades: 7 }),
      arm: palms(b, H, { x: 0.19, how: { straight: elbow(28), bent: elbow(40) }, bend: 9, fold: 46, tilt: 5 }), leg: toes(b, { x: 0.125, z: -0.87, yaw: 5, sole: () => 68, high: 0.035, knee: [V(-0.13, 0.1, -0.3), V(-0.12, -0.75, 0.75)], near: () => 0 }),
      levels: { ...CORE, deltoid_anterior: 1, deltoid_lateral: 0.8, quadriceps: 0.9, gluteus_medius: 0.35, serratus_anterior: 0.35, triceps: 0.3 },
    });
  },
  // «Обезьяна»: глубокий присед, ладони между стопами; ладони уходят вперёд, потом обе стопы мягко прыгают к ним
  'n100450': (fig, log) => {
    const H = palm(fig, log, 8), b = new Crawler(fig, { hand: H }), way = 0.5, ball = -0.1, z = ring([[0, -0.02], [0.12, -0.02], [0.28, 0.0], [0.45, 0.02], [0.65, 0.06], [0.82, 0.05], [0.92, 0.02]]), y = ring([[0, 0.542], [0.07, 0.542], [0.17, 0.552], [0.28, 0.54], [0.45, 0.505], [0.65, 0.525], [0.82, 0.54], [0.92, 0.545]]), hip = ring([[0, 0.38], [0.1, 0.33], [0.25, 0.32], [0.45, 0.385], [0.65, 0.46], [0.82, 0.52], [0.91, 0.5]]);
    b.pitch = 60;
    return bound(b, log, {
      way, period: 2.4, first: 0.4, mark: 0.125, belt: { length: 1.34, width: 0.76, z: -0.08 }, free: ['pr'],
      hand: { at: 0.45, duty: 0.6, land: ball + 0.02 + 0.55 * way }, foot: { at: 0, duty: 0.82, land: ball },
      trunk: (f) => ({ at: V(0, y(f), z(f)), hip: hip(f), spine: [8, 8, 8, 7, 6], neck: [-6, -8, -10], blades: 8 }),
      arm: palms(b, H, { x: 0.115, how: { straight: V(-0.2, 0.05, -1), bent: V(-0.16, 0.05, -1) }, bend: null, high: 0.05, tilt: 14 }),
      leg: toes(b, { x: 0.19, yaw: 32, sole: ring([[0, 32], [0.1, 10], [0.25, 5], [0.45, 20], [0.65, 42], [0.82, 60], [0.92, 48]]), high: 0.07, knee: [V(0, 0, 0), V(-0.9, 0.75, 0.45)], near: () => 0 }),
      phases: (f) => (f >= 0.1 && f < 0.45 ? 'up' : f >= 0.45 && f < 0.78 ? 'top' : 'down'),
      levels: { quadriceps: 0.9, gluteal: 0.9, deltoid_anterior: 0.6, deltoid_lateral: 0.4, triceps: 0.35, abs: 0.35, calves: 0.35 },
    });
  },
  // «Краб» вперёд: ладонь и противоположная стопа вместе, таз высоко
  'n100447': (fig, log) => crab(fig, log, { way: 0.44, first: 0 }),
  'n100460': (fig, log) => crab(fig, log, { way: -0.4, first: 0 }),
  // «Краб» вбок: ладонь и стопа одной стороны, потом другой
  'n100476': (fig, log) => {
    const H = palm(fig, log, 14), b = new Crawler(fig, { hand: H }); b.pitch = -76;
    return sideways(b, log, {
      step: 0.18, one: 2, count: 2, rest: 0.4, start: 1.2, calm: 0.13, lean: 0.03, mat: { width: 1.28, length: 1.34, z: 0.51 },
      order: [['arm r', 0, 0.27], ['leg r', 0.23, 0.5], ['arm l', 0.5, 0.77], ['leg l', 0.73, 1]],
      trunk: ({ away }) => ({ ...CRAB, at: V(0, 0.55, 0), twist: 2 * away }), arm: crabArms(b, H), leg: flats(b, { x: 0.125, z: 0.88, yaw: 6, high: 0.045 }), free: ['y', 'twist', 'pr', 'pl'],
      levels: CRABBY,
    });
  },
  // «Краб» на месте: таз на линии плеч и коленей
  'n100474': (fig, log) => crabHold(fig, log, { levels: CRABBY, mat: { kind: 'mat', width: 0.86, length: 1.75, thick: 0.012, z: 0.36 } }),
  // Прямая нога поднимается отвесно, таз остаётся высоко
  'n100461': (fig, log) => crabKick(fig, log, { levels: { ...CRABBY, rectus_femoris: 0.35, iliacus: 0.35, psoas_major: 0.35 }, mat: { kind: 'mat', width: 0.86, length: 1.7, thick: 0.012, z: 0.4 } }),
  // Ладонь касается противоположного бедра у колена
  'n100448': (fig, log) => crabReach(fig, log, { levels: { ...CRABBY, abs: 0.35 }, mat: { kind: 'mat', width: 0.86, length: 1.6, thick: 0.012, z: 0.38 } }),
  // Правая нога проходит под корпусом влево и выпрямляется, корпус раскрывается
  'n100454': (fig, log) => kickThrough(fig, log, { levels: { abs: 1, deltoid_anterior: 0.6, deltoid_lateral: 0.5, quadriceps: 0.6, triceps: 0.35, serratus_anterior: 0.35 }, mat: { kind: 'mat', width: 1.36, length: 1.36, thick: 0.012, z: -0.38 } }),
};

/** «Краб» — ходьба вперёд (way > 0) или назад. */
function crab(fig, log, { way, first }) {
  const H = palm(fig, log, 14), b = new Crawler(fig, { hand: H }), wave = (f) => Math.cos(2 * Math.PI * f), back = way < 0, duty = 0.6, span = Math.abs(way) * duty;
  b.pitch = -70;
  return gait(b, log, {
    way, period: 2.4, first, calm: 0.05, mark: Math.abs(way) / 4, belt: { z: 0.49, length: 1.62, width: 0.84 },
    hand: { at: 0.5, duty, land: back ? -span + 0.07 : 0.07 }, foot: { at: 0, duty, land: back ? 0.75 : 0.75 + span },
    trunk: (f) => ({ ...CRAB, at: V(-0.03 * wave(f - 0.8), 0.55, 0), yaw: 2 * wave(f - 0.3) }),
    arm: crabArms(b, H),
    leg: flats(b, { x: 0.12, yaw: 6, high: 0.05 }),
    levels: CRABBY,
  });
}
