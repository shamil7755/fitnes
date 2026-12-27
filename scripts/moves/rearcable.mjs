// Задние дельты на блоках, с резиной и с санями.
import { V, deg, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, cm } from './lib/body.mjs';
import { sit, square, stand } from './lib/base.mjs';
import { onWaist } from './lib/cablecurls-hold.mjs';
import { arc, cables } from './lib/cablefly.mjs';
import { SEAT, atLow } from './lib/cablats2.mjs';
import { ring, strap } from './lib/bands-ring.mjs';
import { cycle } from './lib/cycle.mjs';
import { raise, reachOut } from './lib/delts-raise.mjs';
import { elbows } from './lib/elbow.mjs';
import { FIST } from './lib/gait.mjs';
import { oneArm } from './lib/raises-one.mjs';
import { strip } from './lib/rotators-band.mjs';
import { bent, rests } from './lib/still-rows.mjs';
import { Blades, HANDLE, REAR, REAR_TRAPS, evenly, fromTop, held, number, right, step, swing, through } from './lib/rearcable.mjs';
import { ropePull } from './lib/rearcable-rope.mjs';
import { tubeGear, tubeTracks, underSole } from './lib/rearcable-bands.mjs';
import { SLED, sledFly, sledWalk } from './lib/rearcable-sled.mjs';

/** Стойка с одной ногой впереди: так тяжелее потерять равновесие, когда трос тянет вперёд. */
const SPLIT = { r: { x: 0.12, z: -0.27, yaw: 14 }, l: { x: 0.11, z: 0.12, yaw: 8 } }, EVEN = { x: 0.13, z: 0, yaw: 10 };
const ROPE = 0.0145;
/** Тяги каната сидя: задняя дельта и трапеция — главные, помогают широчайшие и сгибатели локтя. */
const ROPES = { deltoid_posterior: 1, trapezius_middle: 1, rhomboids: 0.8, trapezius_lower: 0.6, infraspinatus: 0.5, teres_minor: 0.5, latissimus_dorsi: 0.4, biceps: 0.4, brachialis: 0.4 };
/** Правая рука чуть выше левой: скрещённые тросы не задевают друг друга. */
const apart = (s, k = 0.04) => (s === 'r' ? k : -k);

export const moves = {
  // Ролики на самом верху: руки идут от лба вниз и в стороны, тросы скрещены над головой
  'n1321': (fig, log) => {
    const b = stand(new Blades(fig, held(fig, log)), { feet: SPLIT, hip: 0.846, lean: 3, spine: 0, neck: [-1, -1, -1] }, log), z = b.joint('upper_arm_r').z;
    return cables(b, log, {
      way: (u, s, sh) => ({
        dir: arc(V(-0.27 - sh.x, 0.27 + apart(s, 0.045), 0.5), V(-1, -0.05 + apart(s, 0.045), 0.06), u), elbow: 16,
        pole: arc(V(-1, -0.7, 0), V(0, -0.5, -1), u), axis: V(0, -1, lerp(0.5, 0.75, u)),
      }),
      pulley: { x: 1.13, y: 2.12, z: z + 0.7 }, cross: true, own: true, picked: 3,
      shoulders: [{ protraction: 10, elevation: 2 }, { protraction: -14, elevation: -5 }], rhythm: fromTop(), levels: REAR,
    });
  },

  // Четыре буквы подряд: от вытянутых вперёд рук — T, Y, W и L
  'n1447': (fig, log) => {
    const b = stand(new Blades(fig, held(fig, log)), { feet: EVEN, hip: 0.862, lean: 3, spine: 0, neck: [-1, -1, -1] }, log), z = b.joint('upper_arm_r').z;
    const FRONT = (s, sh) => V(-0.28 - sh.x, 0.01 + apart(s), 0.56).normalize();
    // куда ведёт каждая буква: направления от плеча к рукояти, сгиб локтя, куда смотрит локоть, как лежит рукоять, лопатки
    const LETTERS = {
      w: { keys: [[0.5, V(-0.62, 0.2, 0.7)], [1, V(-0.95, 0.32, -0.05)]], elbow: [[0, 14], [0.5, 62], [1, 98]], pole: V(-0.35, -1, -0.35), axis: V(-0.49, -0.2, 0.85), blades: { pull: -20, lift: -4, upward: 6 } },
      l: { keys: [[0.5, V(-0.27, -0.44, 0.82)], [1, V(-0.74, -0.6, 0.36)]], elbow: [[0, 14], [0.5, 66], [1, 90]], pole: V(-0.1, -1, -0.5), axis: V(0, -1, 0.1), blades: { pull: -16, lift: -6, upward: 0 } },
      t: { keys: [[1, V(-1, -0.02, 0.08)]], elbow: [[0, 14], [1, 12]], pole: V(0, -0.45, -1), axis: V(0, -1, 0), blades: { pull: -22, lift: -4, upward: 4 } },
      y: { keys: [[1, V(-0.62, 0.78, 0.1)]], elbow: [[0, 14], [1, 12]], pole: V(-0.8, -0.45, 0.35), axis: V(-0.49, -0.5, 0.71), blades: { pull: -14, lift: 8, upward: 26 } },
    };
    const order = ['w', 'l', 't', 'y'], OUT = 1.4, STAY = 0.8, BACK = 1.4, WAIT = 0.2, one = OUT + STAY + BACK + WAIT;
    // повтор начинается с готовой буквы W; номер буквы — десятки, доля пути — от 0 до 1
    const clock = (t) => { const x = (t + OUT) % (4 * one), n = Math.floor(x / one), y = x - n * one; return n * 10 + (y < OUT ? step(0, OUT, y) : y < OUT + STAY ? 1 : y < OUT + STAY + BACK ? 1 - step(0, BACK, y - OUT - STAY) : 0); };
    const phases = []; let from = 0;
    const add = (id, dur) => { phases.push({ id, from: round(from), to: round(from += dur) }); };
    order.forEach((id, n) => { if (n) add(id, OUT); add(id === 'w' ? 'hold' : id + '2', STAY); add(id + '3', BACK + WAIT); });
    add('w', OUT);
    const rhythm = { total: 4 * one, phases, u: clock, rising: () => true };
    const letter = (u) => { const n = Math.min(3, Math.floor(u / 10 + 1e-6)); return [order[n], u - n * 10]; };
    const route = (id, s, sh) => {
      const L = LETTERS[id], keys = [[0, FRONT(s, sh)], ...L.keys.map(([k, d]) => [k, d.clone().normalize().add(V(0, apart(s, 0.06), 0)).normalize()])];
      return (k) => ({ dir: keys.length === 2 ? arc(keys[0][1], keys[1][1], k) : through(keys, k).normalize(), elbow: number(L.elbow, k) });
    };
    const even = {};
    const way = (u, s, sh) => {
      const [id, k] = letter(u), L = LETTERS[id], go = route(id, s, sh), x = (even[id + s] ??= evenly(go))(k);
      return { ...go(x), pole: arc(V(-1, -0.45, 0), L.pole, step(0, 1, x)), axis: arc(V(0, -1, 0), L.axis, x) };
    };
    const res = cables(b, log, {
      way, pulley: { x: 1.13, y: 1.3, z: z + 0.8 }, cross: true, own: true, picked: 2,
      shoulders: [{ protraction: 8, elevation: 0 }, { protraction: 8, elevation: 0 }],
      body: (u) => { const [id, k] = letter(u), B = LETTERS[id].blades; b.blades({ pull: B.pull * k, lift: B.lift * k, upward: B.upward * k }); },
      rhythm, levels: { ...REAR_TRAPS, deltoid_lateral: 0.35 },
    });
    res.extra.fit = [0.4, 1, 2, 3].map((n) => round(n * one + 0.01));
    return res;
  },

  // Сидя на краю скамьи между нижними роликами: корпус лежит на бёдрах, тросы скрещены перед голенями
  'n130': (fig, log) => {
    const seat = 0.43, b = new Blades(fig, held(fig, log, 14));
    sit(b, { top: seat, z: 0, lean: 60, spine: [3, 4, 4, 4, 3], neck: [-9, -9, -7], feet: { x: 0.085, z: 0.34, yaw: 5 }, seat: [-0.2, 0.1] }, log);
    const S = b.joint('upper_arm_r');
    log(`плечи ${S.toArray().map(cm).join(' ')}, колени ${b.joint('shin_r').toArray().map(cm).join(' ')}`);
    // правая рука идёт чуть впереди левой: трос каждой проходит мимо чужой рукояти
    return cables(b, log, {
      way: (u, s) => ({ dir: arc(V(-0.02, -1, 0.125 + apart(s, 0.115)), V(-1, 0, 0.03 + apart(s, 0.06)), u), elbow: 18, pole: arc(V(-1, 0, 0), V(0, 1, 0), u), axis: V(0, 0.1, -1) }),
      pulley: { x: 1.13, y: 0.2, z: S.z + 0.06 }, cross: true, own: true, picked: 2,
      shoulders: [{ protraction: 10, elevation: 0 }, { protraction: -6, elevation: 0 }], rhythm: fromTop({ top: 1 }), levels: REAR,
      gear: [{ kind: 'bench', top: seat, width: 0.28, length: 1.1, thick: 0.08, from: -1.0, alone: true }],
    });
  },

  // Нижние ролики, тросы скрещены перед бёдрами: почти прямые руки поднимаются в большую букву Y
  'n1483': (fig, log) => {
    const b = stand(new Blades(fig, held(fig, log)), { feet: EVEN, hip: 0.866, lean: 3, spine: 0, neck: [-1, -1, -1] }, log), z = b.joint('upper_arm_r').z;
    return cables(b, log, {
      way: (u, s) => ({
        dir: arc(V(-0.05, -1, 0.42 + apart(s, 0.065)), V(-0.56, 0.83, 0.06 + apart(s, 0.03)), u), elbow: lerp(18, 14, u),
        pole: through([[0, V(-0.55, 0, -0.85)], [0.5, V(-0.5, -0.85, -0.3)], [1, V(-0.8, -0.45, 0.4)]], u), axis: through([[0, V(0.28, -0.18, -0.94)], [0.5, V(-0.1, -1, 0.1)], [1, V(-0.5, -0.5, 0.7)]], u),
      }),
      pulley: { x: 1.13, y: 0.25, z: z + 0.8 }, cross: true, own: true, picked: 2,
      shoulders: [{ protraction: 6, elevation: -2 }, { protraction: -8, elevation: 4 }], body: (u) => b.blades({ upward: lerp(0, 28, u) }),
      rhythm: fromTop({ top: 0.8, down: 2.3, touch: 0.3, up: 1.6 }),
      levels: { deltoid_lateral: 0.9, deltoid_posterior: 0.8, trapezius_lower: 1, trapezius_middle: 0.8, supraspinatus: 0.5, serratus_anterior: 0.45, infraspinatus: 0.4, deltoid_anterior: 0.35 },
    });
  },

  // Одной рукой в наклоне: корпус почти параллелен полу, левая ладонь на бедре у колена, трос идёт от левой стойки под грудью
  'n81': (fig, log) => {
    const b = bent(new Body(fig, held(fig, log, 14)), log, { feet: { x: 0.15, z: 0, yaw: 10 }, hip: 0.8, lean: 70, neck: [-7, -7, -6], share: 0.1, high: 0.5 });
    rests(b, log, { k: 0.8 });
    const z = b.joint('upper_arm_r').z, way = swing(V(-0.04, -1, 0.04), V(-1, 0.02, 0.12), 0);
    return oneArm(b, log, {
      post: { at: [0.98, round(z + 0.03)], turn: -90, pulley: 0.2, r: HANDLE, side: 'r', picked: 2 }, rhythm: fromTop({ top: 0.7 }), protraction: [10, -8], begin: 60,
      arm: (u) => ({ ...way(u), bend: 17, axis: V(lerp(-0.04, 0.1, u), 0.1, -1) }), levels: { ...right(REAR), lower_back: 0.3 },
    });
  },

  // Боком к блоку на высоте плеча: рука от левого плеча широкой дугой уходит в сторону и назад
  'n1582': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, 16)), { feet: { x: 0.14, z: 0, yaw: 10 }, hip: 0.87, lean: 1, spine: 0, neck: 0 }, log);
    onWaist(b, log);
    const z = b.joint('upper_arm_r').z, way = swing(V(0.62, -0.03, 0.78), V(-1, -0.03, -0.05));
    return oneArm(b, log, {
      post: { at: [1.05, round(z + 0.42)], turn: -90, pulley: 1.36, r: HANDLE, side: 'r', picked: 2 }, rhythm: fromTop({ top: 0.7, down: 2.4, touch: 0.3, up: 1.8 }), protraction: [14, -14], elevation: [0, -3], begin: 0,
      arm: (u) => ({ ...way(u), bend: 16, axis: V(0, -1, 0) }), levels: right(REAR),
    });
  },

  // Боком к блоку на высоте пояса: рука от левого бедра идёт перед животом наружу
  'n967': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, 16)), { feet: { x: 0.14, z: 0, yaw: 10 }, hip: 0.87, lean: 1, spine: 0, neck: 0 }, log);
    onWaist(b, log);
    const z = b.joint('upper_arm_r').z, way = swing(V(0.42, -0.82, 0.42), V(-0.8, -0.6, -0.12), 0.2);
    return oneArm(b, log, {
      post: { at: [1.05, round(z + 0.5)], turn: -90, pulley: 0.98, r: HANDLE, side: 'r', picked: 2 }, rhythm: fromTop({ top: 0.7, down: 2, touch: 0.3, up: 1.3 }), protraction: [10, -12], elevation: [0, -3], begin: 0,
      arm: (u) => ({ ...way(u), bend: 14, axis: V(lerp(0.2, 0.3, u), lerp(-0.35, -0.2, u), -0.92) }), levels: { ...right(REAR), 'deltoid_lateral@r': 0.6 },
    });
  },

  // Сидя у нижнего блока: канат к шее, кисти почти у ушей, локти в стороны на высоте плеч
  'n435': (fig, log) => {
    const slant = 6, b = atLow(new Blades(fig, held(fig, log, slant, ROPE)), log, { lean: 1, spine: [0, 0, -1, -1, 0], neck: [0, 0, 0] });
    return ropePull(b, log, {
      C: { kind: 'lowcable', x: 0, z: SEAT.to, pulley: 0.62, hold: 'rope', r: ROPE }, far: [0.06, -0.1], near: (o) => { const h = o.joint('head'); return V(-0.175, h.y + 0.03, h.z + 0.06); },
      axis: [V(-0.45, -0.9, 0.1), V(-0.3, -0.35, 0.88)], pole: [V(-1, -0.25, 0), V(-1, 0, -0.4)], level: 0.01, twist: -30,
      girdle: [{ protraction: 14, elevation: 0, upward: 0 }, { protraction: -16, elevation: -2, upward: 6 }], rhythm: fromTop({ top: 1, down: 2, touch: 0.3, up: 1.4 }), levels: ROPES, gear: [SEAT],
    });
  },

  // Там же, но канат идёт к верху груди: предплечья параллельны полу, локти чуть за линией спины
  'n127': (fig, log) => {
    const slant = 6, b = atLow(new Blades(fig, held(fig, log, slant, ROPE)), log, { lean: 3, spine: [0, 0, -1, -1, 0], neck: [-1, -1, -1] });
    return ropePull(b, log, {
      C: { kind: 'column', z: SEAT.to, pulley: 0.62, hold: 'rope', r: ROPE }, far: [0.07, -0.08], near: (o) => { const S = o.joint('upper_arm_r'); return V(-0.2, S.y - 0.005, S.z + 0.175); },
      axis: [V(-1, 0.1, -0.1), V(-0.85, 0.15, 0.4)], pole: [V(-1, -0.12, 0), V(-1, 0, -0.6)], level: 0.0, twist: -60,
      girdle: [{ protraction: 20, elevation: 0, upward: 0 }, { protraction: -20, elevation: -3, upward: 2 }], rhythm: fromTop({ top: 0.7, down: 2.1, touch: 0.4, up: 1.4 }), levels: ROPES, gear: [SEAT],
    });
  },

  // Блок на высоте груди, шаговая стойка: концы каната расходятся у лба, большие пальцы смотрят назад
  'n934': (fig, log) => {
    const slant = 6, b = stand(new Blades(fig, held(fig, log, slant, ROPE)), { feet: { r: { x: 0.12, z: -0.24, yaw: 14 }, l: { x: 0.11, z: 0.16, yaw: 6 } }, hip: 0.83, lean: -5, spine: [1, 1, 1, 1, 0], neck: [1, 1, 1], over: -0.05 }, log);
    return ropePull(b, log, {
      C: { kind: 'lowcable', x: 0, z: 1.3, pulley: 1.2, hold: 'rope', r: ROPE }, far: [0.06, -0.05], near: (o) => { const h = o.joint('head'); return V(-0.21, h.y + 0.1, h.z + 0.04); },
      axis: [V(-0.2, -1, 0.15), V(-0.15, -0.05, 1)], pole: [V(-1, -0.5, 0), V(-1, -0.1, -0.3)], level: -0.03, twist: 0,
      girdle: [{ protraction: 14, elevation: 0, upward: 0 }, { protraction: -18, elevation: 0, upward: 8 }], rhythm: fromTop({ top: 1, down: 2, touch: 0.3, up: 1.5 }), levels: { ...REAR_TRAPS, infraspinatus: 0.8, teres_minor: 0.8 },
    });
  },

  // Трубка с рукоятями пропущена вокруг стойки: прямые руки расходятся от груди в стороны
  'n30': (fig, log) => {
    const b = stand(new Blades(fig, held(fig, log, 16)), { feet: { x: 0.17, z: 0, yaw: 10 }, hip: 0.872, lean: -2, spine: 0, neck: [1, 0, 0] }, log), S = b.joint('upper_arm_r'), POST = { kind: 'post', x: 0, z: round(S.z + 1.62), r: 0.03, height: 1.9 };
    const way = swing(V(-0.03, -0.01, 1), V(-1, -0.02, 0.05));
    const res = raise(b, log, {
      arm: (u) => ({ ...way(u), bend: 9, axis: V(0, -1, 0) }), protraction: [12, -16], elevation: [0, -4], begin: 0, rhythm: fromTop({ top: 0.8, down: 2.1, touch: 0.3, up: 1.5 }), levels: REAR,
      gear: (frames) => { const from = V(0, 0, POST.z), long = frames.map((f) => { const h = b.hand('r', f.world).hold; return 2 * Math.hypot(h.x - from.x, h.z - from.z) - 0.34 + 0.09; }), rest = round(Math.min(...long) / 1.08); log(`трубка: ${cm(Math.min(...long))}…${cm(Math.max(...long))} см, в покое ${cm(rest)}, растягивается до ${(Math.max(...long) / rest).toFixed(2)}`); return [POST, { kind: 'posttube', post: [round(b.hand('r', frames[0].world).hold.y), POST.z, POST.r], r: 0.0085, rest, grip: HANDLE }]; },
    });
    return res;
  },

  // Стоя на трубке: руки поднимаются через стороны чуть выше плеч, мизинец наверху выше большого пальца
  'n411': (fig, log) => {
    const feet = { x: 0.13, z: 0, yaw: 8 }, b = stand(new Blades(fig, held(fig, log, 8)), { feet, hip: 0.872, lean: 2, spine: 0, neck: [-1, -1, 0] }, log), foot = underSole(b, feet, log);
    const res = raise(b, log, {
      arm: (u) => ({ d: reachOut(lerp(13, 95, u), lerp(24, 14, u)), bend: 13, axis: V(lerp(-0.1, -0.16, u), lerp(-0.05, 0.24, u), -1), pole: V(lerp(-0.7, 0, u), lerp(0, 0.4, u), lerp(-0.7, -1, u)) }),
      body: (u) => b.blades({ upward: lerp(0, 14, u) }), protraction: [6, 2], elevation: [-2, 1], begin: -30, rhythm: fromTop({ top: 1, down: 2.1, touch: 0.3, up: 1.4 }),
      levels: { deltoid_lateral: 1, deltoid_anterior: 0.35, supraspinatus: 0.5, trapezius_upper: 0.45, trapezius_middle: 0.4 },
      gear: (frames) => [tubeGear(b, frames, foot, log)],
    });
    res.extra.tracks = { ...res.extra.tracks, ...tubeTracks(b, res.frames, foot) };
    return res;
  },

  // Петля от стойки надета на правую руку над локтем: локоть и плечо уходят назад, лопатка — к позвоночнику
  'n1545': (fig, log) => {
    const b = stand(new Blades(fig), { feet: { r: { x: 0.13, z: -0.16, yaw: 12 }, l: { x: 0.12, z: 0.12, yaw: 6 } }, hip: 0.86, lean: 0, spine: 0, neck: 0, over: -0.03 }, log);
    b.fingers.r = FIST;
    onWaist(b, log);
    const from = V(-0.2, -0.74, 0.64).normalize(), to = V(-0.3, -0.86, -0.42).normalize(), fore = [V(0.06, -0.06, 1), V(0.1, -0.03, 1)];
    const place = (u) => {
      Object.assign(b.arm.r, { protraction: lerp(16, -24, u), elevation: lerp(1, -4, u) });
      const d = arc(from, to, u), f = arc(fore[0], fore[1], u);
      b.aim('r', { u: d, m: square(d, f), bend: deg(d.angleTo(f)), twist: 10 });
    };
    place(0.5);
    const R = ring(b, 'r', 'arm', { above: 0.085, reach: 0.045 }), c = R.pose(b.world()), POST = { kind: 'post', x: round(c[0], 100), z: round(b.joint('upper_arm_r').z + 1.35), r: 0.03, height: 1.6 };
    const loop = strap('loop', [R, { at: [POST.x, 1.37, POST.z], r: POST.r }], { width: 0.045, loop: true, tight: 1.25 });
    const res = cycle(b, log, {
      rhythm: fromTop({ top: 1, down: 2, touch: 0.4, up: 1.4 }), pose: (u) => { place(u); return { tracks: loop.tracks(b.world()) }; },
      levels: right({ trapezius_middle: 1, trapezius_lower: 0.8, rhomboids: 1, deltoid_posterior: 0.6, infraspinatus: 0.35, teres_minor: 0.35 }),
      gear: (_, tracks) => [POST, loop.gear(tracks, log)],
    });
    loop.drift(res.frames, log);
    for (const u of [0, 1]) { place(u); const h = b.hand('r'); log(`u ${u}: плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, кисть ${h.wrist.toArray().map(cm).join(' ')}, сгиб ${h.a.elbow.toFixed(0)}`); }
    return res;
  },

  // Локти прижаты к бокам и согнуты под прямым углом, ладони вверх: предплечья расходятся, лента растягивается перед животом
  'n1503': (fig, log) => {
    const b = stand(new Blades(fig, held(fig, log, 16, 0.008)), { feet: { x: 0.16, z: 0, yaw: 10 }, hip: 0.873, lean: 0, spine: 0, neck: 0 }, log), u = V(-0.13, -1, -0.03).normalize();
    return elbows(fig, log, {
      b, grips: 'r', rhythm: fromTop({ top: 1.4, down: 1.9, touch: 0.3, up: 1.5 }),
      arm: (k) => { const a = rad(lerp(-4, 54, k)); for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(4, -16, k), elevation: lerp(0, -5, k) }); return { u, m: square(u, V(-Math.sin(a), 0, Math.cos(a))), bend: 90, twist: 80, wrist: 0 }; },
      levels: { infraspinatus: 1, teres_minor: 1, deltoid_posterior: 0.8, rhomboids: 0.35, trapezius_middle: 0.35, trapezius_lower: 0.35 },
      gear: (body, frames, tracks) => [strip(frames, tracks, { over: [{ fist: 'r' }, { fist: 'l' }], width: 0.045, thick: 0.004, tight: 1.05 }, log)],
    });
  },

  // Руки расходятся от пояса в стороны и подтягивают сани, потом три коротких шага назад — и верёвки снова вытянуты
  'n700': (fig, log) => {
    const feet = { x: 0.14, z: 0.03, y: SLED.top, yaw: 10 }, b = stand(new Blades(fig, held(fig, log, 14)), { feet, hip: 0.842 + SLED.top, lean: -5, spine: [1, 1, 1, 1, 0], neck: [1, 1, 1], over: 0.045 }, log);
    const way = swing(V(-0.1, -0.62, 0.78), V(-1, 0, 0.08), 0.4);
    return sledFly(b, log, {
      feet, long: 1.82, arm: (u) => ({ ...way(u), bend: 10, axis: arc(V(0, -0.78, -0.62), V(0, -0.92, -0.4), u) }),
      girdle: [{ protraction: 12, elevation: 0, upward: 0 }, { protraction: -16, elevation: -3, upward: 4 }], rhythm: fromTop({ top: 0.8, down: 3.2, touch: 0.4, up: 1.6 }),
      walk: [['r', 0, 0.23, 0, 1 / 3], ['l', 0.23, 0.5, 0, 2 / 3], ['r', 0.5, 0.77, 1 / 3, 1], ['l', 0.77, 1, 2 / 3, 1]], lift: 0.035, heel: 12, kg: [10], levels: REAR,
    });
  },

  // Прямые руки над головой держат рукояти, ноги идут назад короткими шагами, сани едут следом
  'n697': (fig, log) => {
    const period = 1.6, strides = 3, res = sledWalk(new Blades(fig, held(fig, log, 14)), log, {
      walk: { step: 0.3, duty: 0.64, width: 0.085, yaw: 6, ahead: 0.38, heel: 9, flat: 0.11, off: 0.42, toe: 24, clear: 0.018 }, period, strides, first: 0.5, hip: 0.846 + SLED.top, bob: 0.005, sway: 0.02, turn: 3, drop: 1.6, lean: -5, spine: [1, 1, 1, 0, 0], neck: 2, breath: 0.3,
      hold: { d: V(-0.13, 1, 0.02), bend: 6, axis: V(-1, 0, 0), pole: V(-0.7, 0, 0.7), girdle: { protraction: 2, elevation: 4, upward: 28 } }, long: 2.3, kg: [15],
      rhythm: tempo([{ id: 'hold', dur: period * strides }]), levels: { deltoid_anterior: 0.9, deltoid_lateral: 1, deltoid_posterior: 0.8, quadriceps: 0.45, trapezius_upper: 0.5, trapezius_lower: 0.4, triceps: 0.25, calves: 0.12, gluteal: 0.12, hamstring: 0.12 },
    });
    res.extra.fit = [0.4, 0.8, 1.2];
    return res;
  },
};
