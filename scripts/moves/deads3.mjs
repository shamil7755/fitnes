// Тяги и наклоны со штангой, часть вторая: с помоста, с упоров, рывковым хватом, с лентами, трэп-гриф, гудморнинги с упоров, с лентой и сидя.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, X, along, at, cm, elbowTo, spin } from './lib/body.mjs';
import { sit } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { SHAFT, carry, corner, onFeet, pull } from './lib/hinge-bar.mjs';
import { strap } from './lib/bands-ring.mjs';
import { trap } from './lib/deads3-trap.mjs';
import { barOnBack, stance } from './lib/squat-body.mjs';
import { banded, overNape } from './lib/deads3-band.mjs';

/** Цикл начинается внизу: это кадр для картинки. */
const FROM_LOW = [{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }];
const BACK = { lower_back: 1, hamstring: 1, gluteus_maximus: 1 }, HELD = { ...BACK, trapezius: 0.35, forearm: 0.35 }, LIFTED = { ...HELD, quadriceps: 0.5, trapezius: 0.45 };
const POLE = [V(-0.55, 0, -0.85), V(-0.45, 0, -0.9)];
const FLAT = { spine: [0, 0, -1, -1, -1], neck: [[-6, 0], [-6, 0], [-6, 0]], girdle: [[10, 0], [-4, -3]], pole: POLE };
const CARRIED = { ...BACK, trapezius: 0.3, abs: 0.3 };
const barbell = (...plates) => ({ kind: 'barbell', plates });

export const moves = {
  // Стоя на помосте: штанга опускается ниже, чем в обычной румынской, — до середины голеней
  'deficit-romanian-deadlift': (fig, log) => {
    const top = 0.1;
    return pull(new Body(fig, { slant: 10 }), log, {
      ...FLAT, feet: { x: 0.11, z: 0, y: top, yaw: 7 }, half: 0.25, path: (s) => ({ knee: lerp(27, 14, s), lean: lerp(87, 0, s) }),
      share: 1, over: [0.01, 0.04], line: [0.03, 0.05], rhythm: tempo(FROM_LOW), levels: HELD, gear: () => [{ kind: 'deck', top, width: 0.8, from: -0.2, to: 0.32 }, barbell(15)],
    });
  },

  // Стопы выше пола, штанга на полу: колени и таз согнуты сильнее
  'deficit-deadlift': (fig, log) => {
    const top = 0.075, lean = corner(70, 74, 0, 1.7);
    return pull(new Body(fig, { slant: 10 }), log, {
      ...FLAT, feet: { x: 0.11, z: 0, y: top, yaw: 9 }, half: 0.25, floor: 0.225, path: (low) => { const knee = corner(low, 21, 3, 1.7); return (s) => ({ knee: knee(s), lean: lean(s) }); },
      share: 1, over: [0.02, 0.04], line: [0.04, 0.05], rhythm: tempo(FROM_LOW), levels: LIFTED, gear: () => [{ kind: 'deck', top, width: 0.8, from: -0.2, to: 0.32 }, barbell(25)],
    });
  },

  // Гриф лежит на упорах чуть ниже колен: короткая верхняя часть становой
  'rack-pull': (fig, log) => {
    const y = 0.43, lean = corner(56, 50, 0, 1);
    return pull(new Body(fig, { slant: 10 }), log, {
      ...FLAT, feet: { x: 0.11, z: 0, yaw: 9 }, half: 0.25, floor: y, path: (low) => { const knee = corner(low - 50, 18, 3, 1); return (s) => ({ knee: knee(s), lean: lean(s) }); },
      share: 1.3, over: [0.02, 0.04], line: [0.04, 0.05], rhythm: tempo([{ id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.2 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 1.8 }]), levels: { ...HELD, trapezius: 0.5, quadriceps: 0.3 },
      gear: () => [{ kind: 'stands', top: round(y - SHAFT), half: 0.55, z: 0.02, depth: 0.66 }, barbell(25, 25)],
    });
  },

  // Очень широкий хват: таз ниже, корпус наклонён сильнее
  'snatch-grip-deadlift': (fig, log) => {
    const lean = corner(72, 77, 0, 1.7);
    return pull(new Body(fig, { ...gripFor(fig, SHAFT, 20, log), slant: 20 }), log, {
      ...FLAT, pole: [V(-0.5, 0, -0.85), V(-0.4, 0, -0.9)], feet: { x: 0.11, z: 0, yaw: 14 }, half: 0.42, floor: 0.225, path: (low) => { const knee = corner(low, 21, 3, 1.7); return (s) => ({ knee: knee(s), lean: lean(s) }); },
      share: 0.9, over: [0.02, 0.04], line: [0.04, 0.05], rhythm: tempo(FROM_LOW), levels: { ...LIFTED, trapezius: 0.6 }, gear: () => [barbell(20)],
    });
  },

  // Лента перекинута через гриф с обеих сторон и прижата стопами к полу: чем выше штанга, тем тяжелее
  'band-deadlift': (fig, log) => {
    const lean = corner(66, 70, 0, 1.7), feet = { x: 0.11, z: 0, yaw: 9 };
    return banded(pull(new Body(fig, { slant: 10 }), log, {
      ...FLAT, feet, half: 0.245, floor: 0.225, path: (low) => { const knee = corner(low, 19, 3, 1.7); return (s) => ({ knee: knee(s), lean: lean(s) }); },
      share: 1, over: [0.02, 0.04], line: [0.04, 0.05], rhythm: tempo(FROM_LOW), levels: LIFTED, gear: () => [barbell(20)],
    }), { x: 0.37, foot: feet.x, z: 0.065, gap: 0.028 }, log);
  },

  // Человек стоит внутри шестигранной рамы, ладони друг к другу, корпус прямее, колени согнуты сильнее
  'trap-bar-deadlift': (fig, log) => {
    const r = 0.0145, G = { kind: 'trapbar', half: 0.32, rise: 0.08, r, plates: [25] }, lean = corner(47, 46, 0, 1.4);
    return trap(new Body(fig, { ...gripFor(fig, r, 14, log), slant: 14 }), log, {
      feet: { x: 0.12, z: 0, yaw: 10 }, half: G.half, rise: G.rise, floor: 0.225, path: (low) => { const knee = corner(low, 40, 4, 1.2); return (s) => ({ knee: knee(s), lean: lean(s) }); },
      over: [0, 0], share: 1, spine: [0, 0, -1, -1, -1], neck: [[-8, 0], [-7, 0], [-6, 0]], girdle: [[6, -3], [-4, -3]], rhythm: tempo(FROM_LOW),
      levels: { quadriceps: 1, gluteus_maximus: 1, hamstring: 0.6, lower_back: 0.5, trapezius: 0.45, forearm: 0.35 }, gear: () => [G],
    });
  },

  // Каждый повтор начинается с упоров: штанга лежит на них, пока корпус почти параллелен полу
  'pin-good-morning': (fig, log) => carry(new Body(fig, { ...gripFor(fig, SHAFT, 30, log), slant: 30 }), log, {
    feet: { x: 0.17, z: 0, yaw: 12 }, half: 0.37, high: -0.03, path: (s) => ({ knee: lerp(20, 6, s), lean: lerp(80, 6, s) }),
    spine: FLAT.spine, neck: FLAT.neck, girdle: [-12, 0], pole: V(-1, -1, -0.4), share: 0.6, over: [0.035, 0.035],
    rhythm: tempo([{ id: 'touch', dur: 0.7 }, { id: 'up', dur: 1.5 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.1 }]), levels: CARRIED,
    gear: (frames, { bar }) => {
      const low = bar.reduce((p, q) => (q[0] < p[0] ? q : p));
      log(`упоры: гриф лежит на ${cm(low[0])} см, z ${cm(low[1])}`);
      return [{ kind: 'stands', top: round(low[0] - SHAFT), half: 0.56, z: round(low[1] - 0.1), depth: 0.7 }, barbell(15)];
    },
  }),

  // Таз неподвижно сидит на ящике, наклоняется только корпус; ноги широко, чтобы он прошёл между бёдрами
  'seated-good-morning': (fig, log) => {
    const b = new Body(fig, { slant: 18 }), top = 0.42, z = 0.15, feet = stance({ x: 0.31, z: 0.37, yaw: 32, knee: 36 });
    const pose = (u) => {
      sit(b, { top, z: 0, lean: lerp(58, 5, u), spine: [0, 0, 0, -1, -1], neck: [lerp(-7, 0, u), lerp(-7, 0, u), lerp(-7, 0, u)], feet, seat: [-0.3, z - 0.01], half: 0.24, sink: 0.014 });
    };
    pose(1);
    const bar = barOnBack(b, { up: 0.02, half: 0.36, pole: V(-1.2, -1, -0.4) }, log), own = b.hand('r').hold.sub(bar());
    log(`кисть от середины грифа ${own.toArray().map(cm).join(' ')}`);
    return cycle(b, log, {
      rhythm: tempo(FROM_LOW), levels: { lower_back: 1, gluteus_maximus: 0.8, hamstring: 0.4, trapezius: 0.3, abs: 0.35 },
      pose: (u) => { pose(u); const p = bar(); return { at: { r: p.clone().setX(-0.36) }, tracks: { bar: [round(p.y), round(p.z)] } }; },
      gear: (frames, { bar: way }) => {
        const low = way.reduce((p, q) => (q[0] < p[0] ? q : p));
        log(`гриф внизу ${low.map(cm).join(' ')}, вверху ${way.reduce((p, q) => (q[0] > p[0] ? q : p)).map(cm).join(' ')}`);
        return [{ kind: 'squatbox', top, width: 0.46, depth: 0.42, z }, { kind: 'stands', top: round(low[0] - SHAFT - 0.03), half: 0.56, z: round(low[1] - 0.2), depth: 0.7 }, barbell(10)];
      },
    });
  },

  // Лента-петля под стопами и за шеей, кулаки придерживают её у плеч
  'band-good-morning': (fig, log) => {
    const wide = 0.044, b = new Body(fig, { slant: 0 }), feet = { x: 0.15, z: 0, yaw: 8 }, stand = onFeet(b, feet), mid = b.arch(feet);
    let hz = 0;
    const place = (u, times = 6) => {
      b.pitch = lerp(76, 5, u); b.spine = { flexion: FLAT.spine }; b.neck = { flexion: [-4, -3, -3] };
      let legs;
      for (let i = 0; i < times; i++) { legs = stand(lerp(13, 5, u), hz); hz += (mid - b.com().z) * 0.85; }
      legs = stand(lerp(13, 5, u), hz);
      return legs;
    };
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 2, elevation: 0 });
    place(1, 14);
    // руки ставятся один раз и дальше едут вместе с грудью
    const turn = spin(X, b.pitch), from = (x, y, z) => V(x, y, z).applyQuaternion(turn), S = b.joint('upper_arm_r').setX(0);
    const fist = S.clone().add(from(-0.115, -0.06, 0.15)), dir = from(0.05, -1, 0.1).normalize(), pole = from(-0.5, -1, -0.1);
    b.aimAt('r', fist.clone().add(from(-0.05, -0.02, -0.02)), pole, 0);
    let e;
    for (let i = 0; i < 3; i++) { e = b.reach('r', (h) => [at(h.hold, fist), along(h.dir, dir), elbowTo(h, pole, 60)], { iters: 200, lim: { hand: [-45, 45] } }); b.mirror('r', ['arm']); }
    const held = b.hand('r').hold;
    log(`кулак у плеча: ошибка ${e.error.toFixed(1)}, промах ${(held.distanceTo(fist) * 1000).toFixed(1)} мм, ${b.text()}`);
    const nape = overNape(b, { hold: held, fist: held.clone().addScaledVector(dir, -0.045), top: b.joint('neck_01').add(from(0, 0.03, 0)), width: 0.038 }, log), foot = (s) => ({ at: [s * feet.x, 0.004, round(mid)], half: 0.052 });
    const loop = strap('loop', [{ fist: 'r', half: 0.03 }, foot(-1), foot(1), { fist: 'l', half: 0.03 }], { width: wide, tight: 1.12, loop: false });
    return cycle(b, log, {
      rhythm: tempo(FROM_LOW), grips: 'r', levels: { hamstring: 1, gluteus_maximus: 1, lower_back: 0.8, trapezius: 0.25, abs: 0.3 },
      pose: (u) => { place(u); return { tracks: nape.tracks(b.world()) }; },
      gear: (frames, tracks) => [loop.gear(tracks, log), nape.gear],
    });
  },
};
