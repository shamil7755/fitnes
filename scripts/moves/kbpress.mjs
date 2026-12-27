// Жимы гирь: две гири, поворот кисти, в сторону, сидя на полу, «качели», по очереди, швунги; гало; маятник; лэндмайн.
import { V, lerp, round, s5 } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { stand } from './lib/base.mjs';
import { dipped, drive } from './lib/overhead.mjs';
import { stance } from './lib/squat-body.mjs';
import { cruise, step } from './lib/dbpress.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { Doll, bellGrip, look } from './lib/dbpress-rig.mjs';
import { loose } from './lib/skulls.mjs';
import { shifted } from './lib/swings.mjs';
import { openHand } from './lib/hands.mjs';
import { onLap } from './lib/yoga-floor.mjs';
import { armText, handTo, longLeg, mat, sitDown } from './lib/yoga4.mjs';
import { along, from, press, route, timed } from './lib/kbpress.mjs';
import { ring, track } from './lib/kbpress-halo.mjs';

const FRONT = { deltoid_anterior: 1, deltoid_lateral: 0.8, triceps: 0.6, trapezius_upper: 0.35, serratus_anterior: 0.35 };
/** Работает одна правая рука, живот удерживает корпус от наклона. */
const ONE = { ...Object.fromEntries(Object.entries(FRONT).map(([k, v]) => [k + '@r', v])), obliques: 0.35 };
const REP = { touch: { id: 'touch', dur: 0.4 }, up: { id: 'up', dur: 1.6, to: 1 }, top: { id: 'top', dur: 0.6 }, down: { id: 'down', dur: 2.0, to: 0 } };
/** Повтор: цикл начинается наверху или у плеча. */
const fromTop = (r = REP) => route([r.top, r.down, r.touch, r.up], 1), fromLow = (r = REP) => route([r.touch, r.up, r.top, r.down], 0);
/** Тот же повтор, но цикл начинается через t0 секунд. */
const later = (r, t0) => ({ ...shifted(r, t0), at: (t) => r.at(t + t0) });
/** Стоит ровно, центр тяжести вместе с гирями — над серединой стоп; части веса тела — на гирю. */
const standing = (b, { feet, hip = 0.872, lean = () => 0, neck = () => 0, share }) => (v, p) => stand(b, { feet, hip, lean: lean(v), spine: 0, neck: neck(v), load: [[share, V(0, p.y - 0.1, p.z - 0.05)]] });

/** Путь двух гирь: от рёбер вверх и чуть в сторону, предплечья отвесны. */
const PATH = { up: (v) => lerp(-64, 71, v), out: along([[0, 58], [0.5, 42], [1, 20]]), tip: (v) => [lerp(2, 3, v), lerp(12, 0, step(0, 0.8, v))], palm: (v) => lerp(66, 12, step(0, 0.9, v)) };
/** Жимовой швунг: подсед, толчок ногами, дожать руками, опустить с мягкими коленями. На картинке — низ подседа. */
const jerk = (b, { feet = stance({ x: 0.17, yaw: 14, knee: 18 }), dip = 44 } = {}) => {
  const D = drive({ stand: 5, dip, soft: 20 }), mid = b.arch(feet);
  b.hipsAt(V(0, 0.87, mid - 0.05)); b.steps(feet);
  const pose = (knee, v, load) => { b.spine = { ...b.spine, flexion: 0 }; b.neck = { ...b.neck, flexion: lerp(0, -1, v) }; return dipped(b, { feet, knee, lean: lerp(-2, 1.5, step(0.3, 1, v)), load }); };
  return { rhythm: { total: D.total, phases: D.phases, u: D.u }, hands: (t) => ({ r: D.u(t), l: D.u(t) }), still: (load) => pose(5, 0, load), body: (t, load) => pose(D.knee(t), D.u(t), load), quick: true };
};
const JERK = { quadriceps: 0.8, gluteus_maximus: 0.5, trapezius_upper: 0.45 };

/** Путь гири вокруг головы для гало: от верха груди мимо уха за голову. */
const RING = {
  path: {
    x: [[0, 0, -0.56], [0.25, -0.145], [0.5, -0.24], [0.75, -0.165], [1, 0, 0.8]], y: [[0, -0.11, 0], [0.25, 0.05], [0.5, 0.21], [0.75, 0.31], [1, 0.2, 0]], z: [[0, 0.275, 0], [0.25, 0.22], [0.5, 0.03], [0.75, -0.15], [1, -0.2, 0]],
    tip: [[0, 12, 0], [0.25, 45], [0.5, 92], [0.75, 140], [1, 182, 0]], roll: [[0, 0, 110], [0.25, 27], [0.5, 42], [0.75, 30], [1, 0, -140]],
  },
  near: { protraction: [[0, 6], [0.5, -4], [1, 4]], elevation: [[0, -2], [0.5, 4], [1, 12]] }, far: { protraction: [[0, 6], [0.5, 14], [1, 4]], elevation: [[0, -2], [0.5, 9], [1, 12]] },
  pole: (s, at) => (s === 'r' ? V(-0.45, -1, 0.1).lerp(V(-1, -0.2, -0.3), step(0, 0.5, at)).lerp(V(-0.35, 1, 0.5), step(0.5, 1, at)) : V(-0.45, -1, 0.1).lerp(V(-0.2, 0.2, 1), step(0, 0.5, at)).lerp(V(-0.35, 1, 0.5), step(0.5, 1, at))),
};

export const moves = {
  // Две гири: ладони от плеч доворачиваются вперёд; когда гири проходят голову, грудь подаётся под них
  'n839': (fig, log) => {
    const b = new Body(fig, bellGrip(fig, log)), feet = { x: 0.16, z: 0, yaw: 12 };
    return press(b, log, {
      both: true, kg: 16, levels: FRONT, road: fromTop(), body: standing(b, { feet, share: 0.44, lean: (v) => lerp(-2, 3, step(0.4, 1, v)), neck: (v) => lerp(1, -1, step(0.4, 1, v)) }),
      up: (v) => lerp(-64, 71, v), out: along([[0, 58], [0.5, 50], [1, 20]]), tip: (v) => [lerp(2, 3, v), lerp(12, 0, step(0, 0.8, v))], palm: (v) => lerp(52, 14, step(0, 0.9, v)),
    });
  },

  // Ладонь у плеча смотрит к телу и по пути вверх разворачивается вперёд
  'n374': (fig, log) => {
    const b = loose(new Body(fig, bellGrip(fig, log)), 'l'), feet = { x: 0.15, z: 0, yaw: 10 };
    return press(b, log, {
      kg: 16, levels: ONE, road: fromLow(), body: standing(b, { feet, share: 0.22 }),
      up: (v) => lerp(-70, 71, v), out: along([[0, 76], [0.5, 48], [1, 20]]), tip: (v) => [lerp(8, 3, v), lerp(12, 0, step(0, 0.8, v))], palm: (v) => lerp(125, 4, step(0.05, 0.95, v)),
    });
  },

  // Стойка шире, локоть в стороне: гиря идёт вверх дугой далеко сбоку
  'n497': (fig, log) => {
    const b = loose(new Body(fig, bellGrip(fig, log)), 'l'), feet = { x: 0.26, z: 0, yaw: 16 };
    b.aim('l', { u: V(0.6, -0.8, 0.06).normalize(), m: V(-0.1, 0, 1), bend: 14, twist: 0 });
    return press(b, log, {
      kg: 16, levels: { ...ONE, 'deltoid_lateral@r': 1 }, road: later(fromLow(), 1.2), body: standing(b, { feet, hip: 0.857, share: 0.22 }),
      up: (v) => lerp(-52, 71, v), out: (v) => lerp(18, 8, v), tip: (v) => [lerp(4, 3, v), lerp(8, 0, step(0, 0.7, v))], palm: (v) => lerp(18, 6, v),
    });
  },

  // Ладонь всё время смотрит внутрь, взгляд провожает гирю
  'n496': (fig, log) => {
    const b = loose(new Doll(fig, bellGrip(fig, log)), 'l'), feet = { x: 0.17, z: 0, yaw: 10 }, body = standing(b, { feet, share: 0.22 });
    return press(b, log, {
      kg: 16, levels: ONE, road: fromTop(), body: (v, p) => { body(v, p); look(b, p.clone().add(V(-0.08, -0.05, 0)), { weight: 0.8 }); },
      up: (v) => lerp(-68, 71, v), out: along([[0, 62], [0.5, 32], [1, 20]]), tip: (v) => [lerp(5, 3, v), lerp(12, 0, step(0, 0.8, v))], palm: () => 88,
    });
  },

  // «Качели»: одна гиря идёт вверх, другая в это же время вниз; корпус чуть отклоняется от поднятой руки
  'n386': (fig, log) => {
    const b = new Body(fig, bellGrip(fig, log)), feet = { x: 0.18, z: 0, yaw: 12 }, go = 1.8, stay = 0.3, half = go + stay, T = 2 * half, t0 = 0.9;
    /** 1 — правая наверху, 0 — у плеча. */
    const swing = (t) => { const x = ((t % T) + T) % T, k = Math.min(1, Math.max(0, (x % half - stay) / go)), w = s5(k); return x < half ? 1 - w : w; };
    const body = (w, load) => {
      const side = 6 * (2 * w - 1);
      b.pelvis = { side_bend: 0.15 * side }; b.spine = { ...b.spine, side_bend: [0.2, 0.2, 0.17, 0.15, 0.13].map((k) => k * side) }; b.neck = { ...b.neck, side_bend: -0.13 * side };
      stand(b, { feet, hip: 0.868, lean: 0, spine: 0, neck: 0, load }); b.shift.x -= 0.018 * (2 * w - 1);
      return b.steps(feet);
    };
    const phases = [['r', 'l', 0], ['l', 'r', half]].flatMap(([a, z, t]) => [{ id: 'top', side: a, from: t, to: t + stay }, { id: 'touch', side: z, from: t, to: t + stay }, { id: 'down', side: a, from: t + stay, to: t + half }, { id: 'up', side: z, from: t + stay, to: t + half }]);
    return timed(b, log, { path: PATH, still: (load) => body(0.5, load), hands: (t) => ({ r: swing(t + t0), l: swing(t + t0 + half) }), body: (t, load) => body(swing(t + t0), load), rhythm: from({ total: round(T), phases }, t0), levels: { ...FRONT, obliques: 0.35 } });
  },

  // По очереди: вторая гиря ждёт у плеча, корпус неподвижен
  'n17': (fig, log) => {
    const b = new Body(fig, bellGrip(fig, log)), feet = { x: 0.16, z: 0, yaw: 12 }, one = [['up', 1.5], ['top', 0.4], ['down', 1.7], ['touch', 0.3]], half = one.reduce((s, p) => s + p[1], 0), T = 2 * half, t0 = 1.5;
    const hand = (t) => { const x = ((t % T) + T) % T; return x < 1.5 ? s5(x / 1.5) : x < 1.9 ? 1 : x < 3.6 ? 1 - s5((x - 1.9) / 1.7) : 0; };
    const phases = ['r', 'l'].flatMap((side, i) => { let t = i * half; return one.map(([id, dur]) => ({ id, side, from: round(t), to: round(t += dur) })); });
    const body = (load) => stand(b, { feet, hip: 0.872, lean: 0, spine: 0, neck: 0, load }).steps(feet);
    return timed(b, log, { path: { ...PATH, palm: (v) => lerp(84, 6, step(0, 0.9, v)) }, still: body, hands: (t) => ({ r: hand(t + t0), l: hand(t + t0 + half) }), body: (_, load) => body(load), rhythm: from({ total: round(T), phases }, t0), levels: { ...FRONT, obliques: 0.35 } });
  },

  // Швунг одной рукой: короткий подсед с отвесным корпусом, толчок ногами, рука дожимает
  'n498': (fig, log) => {
    const b = loose(new Body(fig, bellGrip(fig, log)), 'l');
    return timed(b, log, { both: false, path: { ...PATH, palm: (v) => lerp(52, 10, step(0, 0.9, v)) }, ...jerk(b), levels: { ...ONE, 'triceps@r': 0.8, ...JERK } });
  },

  // То же с двумя гирями
  'n214': (fig, log) => {
    const b = new Body(fig, bellGrip(fig, log));
    return timed(b, log, { path: PATH, ...jerk(b), levels: { ...FRONT, triceps: 0.8, ...JERK } });
  },

  // Гиря вверх дном идёт вокруг неподвижной головы: круг в одну сторону, потом в другую
  'n377': (fig, log) => {
    const kg = 8, slant = 10, b = new Body(fig, { ...gripFor(fig, 0.015, slant, log), slant }), feet = { x: 0.11, z: 0, yaw: 8 };
    stand(b, { feet, hip: 0.875, lean: 0, spine: 0, neck: 0, load: [[0.05, V(0, 1.4, 0.2)]] });
    const R = ring(b, log, { kg, ...RING }), turn = 4.4, rest = 0.4, T = 2 * (turn + rest), ease = cruise(0.35);
    return cycle(b, log, {
      rhythm: { total: T, u: () => 0, phases: [{ id: 'hold', from: 0, to: rest }, { id: 'right', from: rest, to: rest + turn }, { id: 'hold', from: rest + turn, to: 2 * rest + turn }, { id: 'left', from: 2 * rest + turn, to: T }].map((p) => ({ ...p, from: round(p.from), to: round(p.to) })) },
      levels: { front_deltoids: 0.9, deltoid_lateral: 0.9, back_deltoids: 0.6, triceps: 0.5, trapezius: 0.5, serratus_anterior: 0.35, abs: 0.3 }, gear: () => [{ kind: 'kettlebell', kg }],
      pose: (_, time) => { const t = ((time % T) + T) % T, half = turn + rest, x = 2 * ease(Math.max(0, (t % half - rest) / turn)), way = t < half ? 1 : -1, { hold, bell } = R.at(x < 1 ? x : 2 - x, x < 1 ? way : -way); return { at: hold, tracks: { bell: track(bell) } }; },
    });
  },

  // Сидя на полу, ноги врозь: корпус держится сам
  'n385': (fig, log) => {
    const b = loose(new Body(fig, bellGrip(fig, log)), 'l');
    b.pitch = 0; b.spine = { flexion: [1, 0, 0, 0, 0] };
    const legs = () => { const l = longLeg(b, 'r', { open: 30, toe: 10, roll: 6 }); b.mirror('r', ['leg']); return l; }, H = openHand(fig, { spread: 3, curl: [14, 14, 8] });
    sitDown(b, legs);
    // свободная ладонь лежит на бедре: на пол она не опирается
    const ASIDE = V(-0.6, -0.2, -0.7);
    const { p, q } = onLap(b, H, 0.62, { out: -0.75, sink: 0.004 });
    b.aimAt('r', p, ASIDE, -60);
    for (let i = 0; i < 4; i++) handTo(b, 'r', { p, q }, ASIDE, { iters: 120 });
    b.mirror('r', ['arm']); b.fingers.l = H.fingers;
    log(armText({ ...handTo(b, 'r', { p, q }, ASIDE), s: 'ладонь на бедре' })); b.arm.r.fixed = undefined;
    return press(b, log, {
      kg: 16, levels: { ...ONE, abs: 0.35 }, road: fromTop(), gear: () => [mat(0.36, 1.6, 1.3)],
      up: (v) => lerp(-64, 71, v), out: along([[0, 55], [0.5, 30], [1, 18]]), tip: (v) => [lerp(2, 3, v), lerp(12, 0, step(0, 0.8, v))], palm: (v) => lerp(52, 12, step(0, 0.9, v)),
    });
  },
};
