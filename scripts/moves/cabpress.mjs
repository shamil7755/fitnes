// Грудь на блоках: кресты, сведения и жимы между двумя башнями — стоя, в наклоне, сидя и лёжа.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, Z, cm } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { inclineGear, onBench, stand } from './lib/base.mjs';
import { arc, cables } from './lib/cablefly.mjs';
import { around, lengthOf, onDuo, spread, tugs } from './lib/cabpress.mjs';
import { facing } from './lib/cablats2-more.mjs';
import { onWaist } from './lib/calves3-hold.mjs';
import { turnsHigh } from './lib/dbbench.mjs';
import { wayTracks } from './lib/deads4-bands.mjs';
import { BENCH, seated } from './lib/delts-press.mjs';
import { turnOut } from './lib/rotators-turn.mjs';
import { grab } from './lib/still-chest.mjs';
import { FLAT, LYING } from './bench-press.mjs';

const HANDLE = 0.0165;
const FLY = [{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.8 }, { id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.3 }];
const PRESS = [{ id: 'up', dur: 1.4 }, { id: 'top', dur: 0.7 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.3 }];
/** С какого положения начинается повтор (это картинка в списке): с растянутой груди или с рук, сведённых вместе. */
const wide = (p) => tempo(p), shut = (p) => tempo([p[1], p[2], p[3], p[0]]);
/** Стойка между башнями: одна нога впереди. */
const STEP = { r: { x: 0.12, z: -0.3, yaw: 16 }, l: { x: 0.11, z: 0.1, yaw: 8 } };
const held = (fig, log, slant = 22) => ({ ...gripFor(fig, HANDLE, slant, log), slant });
/** Лопатки: руки в стороны — сведены, руки вместе — чуть вперёд; в жиме плечи вперёд не уходят. */
const GIRDLE = [{ protraction: -10, elevation: -4 }, { protraction: 10, elevation: -4 }], SHUT = [{ protraction: -10, elevation: -4 }, { protraction: 6, elevation: -4 }];
const MIDDLE = { pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.8, pectoralis_major_abdominal: 0.8, deltoid_anterior: 0.45 };
const UPPER = { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.55, pectoralis_major_abdominal: 0.3, deltoid_anterior: 0.55 };
const PUSH = { chest: 1, triceps: 0.5, deltoid_anterior: 0.5 };

export const moves = {
  // Руки буквой «Т» против верхних роликов: прямые руки идут вниз к бёдрам
  'n119': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log)), { feet: { x: 0.13, z: 0, yaw: 10 }, hip: 0.866, lean: 2, spine: [0, 0, 0, 0, 0], neck: [0, 0, 0] }, log), z = b.joint('upper_arm_r').z;
    return cables(b, log, {
      way: (u) => ({ dir: arc(V(-1, 0.02, 0.05), V(-0.34, -1, 0.1), u), elbow: 12, pole: V(0, 0, -1), axis: V(0, 0, -1) }),
      pulley: { x: 1.13, y: 1.96, z }, shoulders: [{ protraction: -4, elevation: 2 }, { protraction: 0, elevation: -8 }], rhythm: wide(FLY),
      levels: { pectoralis_major_sternocostal: 1, pectoralis_major_abdominal: 1, pectoralis_major_clavicular: 0.5, latissimus_dorsi: 0.55, teres_major: 0.5 },
    });
  },

  // Ролики у пола, ладони вперёд: прямые руки поднимаются к подбородку
  'n1238': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log)), { feet: STEP, hip: 0.846, lean: 5, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1] }, log), z = b.joint('upper_arm_r').z;
    return cables(b, log, {
      way: (u, s, sh) => ({ dir: arc(V(-0.5, -0.86, -0.12), V(-0.085 - sh.x, 0.11, 0.5), u), elbow: lerp(14, 20, u), pole: arc(V(-0.1, 0, -1), V(-0.5, -1, 0), u), axis: arc(V(0.6, -0.77, 0), V(0.8, -0.6, 0), u) }),
      pulley: { x: 1.13, y: 0.32, z: z - 0.2 }, shoulders: [{ protraction: -8, elevation: -6 }, { protraction: 10, elevation: 0 }], rhythm: shut(FLY), firm: 12,
      levels: { ...UPPER, deltoid_anterior: 0.6 },
    });
  },

  // Ролики на высоте плеч: кисти проходят друг мимо друга, правая выше левой
  'n962': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log)), { feet: STEP, hip: 0.846, lean: 7, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1] }, log), z = b.joint('upper_arm_r').z;
    return cables(b, log, {
      way: (u, s, sh) => ({ dir: arc(V(-1, -0.03, 0.08), V(0.07 - sh.x, -0.07 + (s === 'r' ? 0.1 : -0.1), 0.53), u), elbow: 21, pole: arc(V(0, 0.05, -1), V(-1, -0.1, -0.2), u), axis: V(0, -1, 0) }),
      pulley: { x: 1.13, y: 1.32, z: z - 0.12 }, own: true, shoulders: [{ protraction: -10, elevation: -4 }, { protraction: 14, elevation: -4 }], rhythm: shut(FLY), levels: MIDDLE,
    });
  },

  // Корпус наклонён, грудь смотрит в пол: руки сходятся под грудью
  'n1317': (fig, log) => {
    const lean = 62, b = stand(new Body(fig, held(fig, log)), { feet: { x: 0.15, z: 0, yaw: 10 }, hip: 0.81, lean, spine: [-1, -1, 0, 0, 0], neck: [-7, -7, -7] }, log), z = b.joint('upper_arm_r').z;
    const c = Math.cos(rad(lean)), n = Math.sin(rad(lean)), front = V(0, -n, c), up = V(0, c, n);
    return cables(b, log, {
      way: (u, s, sh) => ({ dir: arc(V(-1, 0, 0).addScaledVector(front, 0.1), V(-0.06 - sh.x, 0, 0).addScaledVector(front, 0.56).addScaledVector(up, -0.05), u), elbow: lerp(18, 14, u), pole: arc(up.clone().multiplyScalar(-0.2).addScaledVector(front, -1), V(-1, 0, 0).addScaledVector(front, -0.1), u), axis: up.clone().negate() }),
      pulley: { x: 1.13, y: 1.96, z: z + 0.28 }, shoulders: GIRDLE, rhythm: wide(FLY), levels: MIDDLE,
    });
  },

  // Сидя у отвесной спинки, ролики на высоте плеч
  'n1573': (fig, log) => {
    const b = seated(new Body(fig, held(fig, log)), { bench: BENCH }, log), sh = b.joint('upper_arm_r');
    return cables(b, log, {
      way: (u, s, sh) => ({ dir: arc(V(-1, -0.03, 0.08), V(-0.055 - sh.x, -0.1, 0.56), u), elbow: lerp(24, 28, u), pole: arc(V(0, 0.05, -1), V(-1, 0.05, -0.2), u), axis: V(0, -1, 0) }),
      pulley: { x: 1.13, y: 0.98, z: sh.z - 0.2 }, shoulders: SHUT, rhythm: wide(FLY), levels: MIDDLE,
      gear: [{ kind: 'upright', ...BENCH, z: round(b.hinge) }],
    });
  },

  // Лёжа на прямой скамье: тросы поднимаются от пола по бокам
  'n272': (fig, log) => {
    const b = onBench(new Body(fig, held(fig, log, 14)), { bench: FLAT, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log);
    return cables(b, log, {
      way: (u, s, sh) => ({ dir: arc(V(-1, -0.04, 0.12), V(-0.08 - sh.x, 0.56, 0.05), u), elbow: lerp(26, 17, u), pole: arc(V(0, -1, 0.15), V(-0.75, 0.1, 0.8), u), axis: Z }),
      pulley: { x: 1.13, y: 0.32, z: 0.06 }, shoulders: SHUT, rhythm: wide([{ id: 'up', dur: 1.5 }, { id: 'top', dur: 1.0 }, { id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.3 }]), picked: 4, gear: [{ kind: 'bench', ...FLAT, alone: true }], levels: { ...MIDDLE, biceps: 0.2 },
    });
  },

  // Сидя спиной к почти отвесной спинке: жим вперёд
  'n110': (fig, log) => {
    const bench = { top: 0.43, width: 0.29, thick: 0.075, tilt: 80, back: 0.8, seat: 0.36, rise: 0 };
    const b = onBench(new Body(fig, held(fig, log, 16)), { bench, sink: { hips: 0.012, back: 0.008, seat: 0.02, foot: 0.002 }, spine: [-1, -1, 0, 1, 1], head: -3, feet: { x: 0.21, z: 0.46, yaw: 14 } }, log);
    return cables(b, log, {
      way: (u, s, sh) => ({ p: V(lerp(-0.36, -0.09, u), sh.y + lerp(-0.12, -0.07, u), lerp(0.18, 0.56, u)), pole: arc(V(-0.8, -0.55, -0.7), V(-1, -0.45, 0), u), axis: V(-0.35, -1, 0) }),
      pulley: { x: 1.13, y: 0.95, z: -0.2 }, shoulders: SHUT, rhythm: shut(PRESS), gear: [inclineGear(b, bench, { adjust: true })], levels: PUSH,
    });
  },

  // Наклонная спинка, ролики сзади и ниже: жим от верха груди
  'n339': (fig, log) => {
    const tilt = 40, bench = { top: 0.43, width: 0.29, thick: 0.075, tilt, back: 0.88, seat: 0.36, rise: 4 };
    const b = onBench(new Body(fig, held(fig, log, 16)), { bench, sink: { hips: 0.012, back: 0.01, head: 0.004, seat: 0.018 }, spine: [-1, -1, 0, 1, 1], feet: { x: 0.27, z: 0.76, yaw: 20 } }, log);
    const n = V(0, Math.cos(rad(tilt)), Math.sin(rad(tilt))), down = V(0, -n.z, n.y), at = (sh, x, k, d) => V(-x, sh.y, sh.z).addScaledVector(n, k).addScaledVector(down, d);
    return cables(b, log, {
      way: (u, s, sh) => ({ p: at(sh, lerp(0.34, 0.1, u), lerp(0.13, 0.56, u), lerp(0.1, 0.03, u)), pole: arc(V(-0.55, 0, 0).addScaledVector(down, 0.8).addScaledVector(n, -0.7), V(-0.7, 0, 0).addScaledVector(down, 0.8), u), axis: down.clone().add(V(-0.3, 0, 0)) }),
      pulley: { x: 1.13, y: 0.5, z: -0.1 }, shoulders: SHUT, rhythm: shut(PRESS), picked: 4, gear: [inclineGear(b, bench, { adjust: true })], levels: { ...UPPER, triceps: 0.5 },
    });
  },

  // Обе кисти впереди; правая рука уходит в сторону и возвращается, потом то же делает левая
  'n680': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log)), { feet: STEP, hip: 0.843, lean: 14, spine: [1, 1, 1, 0, -1], neck: [-6, -6, -6] }, log), z = b.joint('upper_arm_r').z, pulley = [1.13, 1.96, round(z - 0.1)];
    const way = (u, sh) => ({ dir: arc(V(-0.97, -0.02, 0.1), V(-0.058 - sh.x, -0.27, 0.51), u), elbow: 25, pole: arc(V(0, 0.1, -1), V(-1, 0.1, -0.2), u), axis: V(0, -1, 0) });
    return tugs(b, log, {
      sides: { r: { way, wheel: V(-pulley[0], pulley[1], pulley[2]), shoulders: GIRDLE }, l: { way, wheel: V(...pulley), shoulders: GIRDLE } },
      rhythm: turnsHigh([{ id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 1.0 }], { first: 1 }),
      levels: { pectoralis_major_abdominal: 1, pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.45, deltoid_anterior: 0.4 },
      gear: (rope) => [{ kind: 'pulleys', pulley, r: HANDLE, rope: Math.min(rope.r, rope.l) }],
    });
  },

  // Справа ролик вверху, слева у пола: одна рука идёт вниз через тело, другая — вверх
  'n1332': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log)), { feet: STEP, hip: 0.846, lean: 7, spine: [0, 0, 0, 0, 0], neck: [-2, -2, -2] }, log), z = b.joint('upper_arm_r').z, y = [1.96, 0.32], at = [0, round(z - 0.2)];
    return tugs(b, log, {
      sides: {
        r: { wheel: V(-1.13, y[0], at[1]), shoulders: GIRDLE, way: (u, sh) => ({ dir: arc(V(-0.88, 0.4, 0.12), V(0.015 - sh.x, -0.33, 0.5), u), elbow: lerp(24, 26, u), pole: arc(V(0, -0.2, -1), V(-1, -0.4, -0.2), u), axis: V(0, -1, 0) }) },
        l: { wheel: V(1.13, y[1], at[1]), shoulders: [{ protraction: -10, elevation: -4 }, { protraction: 10, elevation: 0 }], way: (u, sh) => ({ dir: arc(V(-0.56, -0.8, -0.06), V(0.03 - sh.x, 0.08, 0.5), u), elbow: lerp(22, 30, u), pole: arc(V(-0.25, 0, -1), V(-0.7, -1, 0), u), axis: arc(V(0.1, -0.1, -1), V(0.4, -0.85, 0.1), u) }) },
      },
      rhythm: wide(FLY),
      levels: { 'pectoralis_major_abdominal@r': 1, 'pectoralis_major_sternocostal@r': 0.9, 'pectoralis_major_clavicular@r': 0.35, 'pectoralis_major_clavicular@l': 1, 'pectoralis_major_sternocostal@l': 0.6, 'pectoralis_major_abdominal@l': 0.3, 'deltoid_anterior@r': 0.4, 'deltoid_anterior@l': 0.55 },
      gear: (rope) => [{ kind: 'cabduo', at, turn: 0, side: 1.13, y, r: HANDLE, rope: [rope.r, rope.l], picked: [6, 4] }],
    });
  },

  // Свободная рука держится за поручень: жим вперёд и чуть вниз
  'n1417': (fig, log) => oneArm(fig, log, { wheel: [-1.05, 1.94, -0.6], from: [-0.2, -0.15, 0.17], to: [-0.03, -0.25, 0.485], pole: [V(-0.5, -0.9, -0.6), V(-0.4, -1, -0.3)], axis: [V(-0.75, -0.6, 0.25), V(-0.75, -0.6, 0.25)], lean: 9, levels: { 'pectoralis_major_abdominal@r': 1, 'pectoralis_major_sternocostal@r': 1, 'pectoralis_major_clavicular@r': 0.5, 'triceps@r': 0.5, 'deltoid_anterior@r': 0.45 } }),
  // То же, но ролик у пола, и жим вперёд и чуть вверх
  'n1421': (fig, log) => oneArm(fig, log, { wheel: [-0.85, 0.4, -0.65], from: [-0.2, -0.17, 0.17], to: [-0.02, -0.02, 0.54], pole: [V(-0.8, -0.6, -0.6), V(-1, -0.3, -0.3)], axis: [V(-0.75, -0.2, 0.6), V(-0.83, -0.1, 0.5)], lean: 5, levels: { 'pectoralis_major_clavicular@r': 1, 'pectoralis_major_sternocostal@r': 0.8, 'pectoralis_major_abdominal@r': 0.3, 'triceps@r': 0.5, 'deltoid_anterior@r': 0.55 } }),

  // Спиной к ролику вполоборота, левая рука держится за вторую башню: жим наискось через середину тела
  'n1308': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, 18)), { feet: STEP, hip: 0.846, lean: 5, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1] }, log), sh = b.joint('upper_arm_l'), z = sh.z;
    const duo = { at: [-0.583, round(z - 0.168)], turn: -16 }, y = [1.23, 1.86], rail = { y: 1.17, half: 0.1, out: 0.065, r: HANDLE };
    Object.assign(b.arm.l, { protraction: 2, elevation: -4 });
    grab(b, 'l', { p: onDuo(duo, V(1.205, rail.y, 0.035 + rail.out)), axis: V(0, -1, 0), pole: V(0.5, -1, -0.2) }, log);
    return tugs(b, log, {
      sides: { r: { wheel: onDuo(duo, V(-1.13, y[0], 0)), shoulders: SHUT, way: (u, sh) => ({ p: V(lerp(-0.2, 0.09, u), sh.y + lerp(-0.17, -0.06, u), sh.z + lerp(0.16, 0.49, u)), pole: arc(V(-0.5, -1, -0.5), V(-0.35, -1, -0.2), u).add(V(-0.9, 0.45, 0).multiplyScalar(u * (1 - u))), axis: arc(V(-0.05, -1, 0), V(-0.12, -1, 0.22), u) }), fore: 14, firm: 26, stiff: 2 } },
      rhythm: shut(PRESS), levels: { 'chest@r': 1, 'triceps@r': 0.5, 'deltoid_anterior@r': 0.5 },
      gear: (rope) => [{ kind: 'cabduo', ...duo, side: 1.13, y, r: HANDLE, rope: [rope.r, null], picked: [5, 5], rail }],
    });
  },

  // Боком к ролику, локоть прижат к боку: предплечье давит внутрь через живот, корпус чуть помогает
  'n1707': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log, 12)), { feet: { r: { x: 0.13, z: 0.12, yaw: 10 }, l: { x: 0.14, z: -0.2, yaw: 18 } }, hip: 0.85, lean: 3, spine: [0, 0, 0, 0, 0], neck: [0, 0, 0] }, log);
    const hand = onWaist(b, 'l', {}, log), body = (k) => { b.spine.rotation = lerp(-1.4, 1.8, k); b.neck.rotation = lerp(0.6, -0.8, k); hand(14); };
    body(0);
    Object.assign(b.arm.r, { protraction: 0, elevation: -4 });
    const res = turnOut(b, log, {
      from: 42, to: -54, u: V(-0.14, -1, 0.12).normalize(), side: -1, far: 1.2, ahead: 0.3, body, rhythm: wide([{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.3 }]),
      levels: { 'chest@r': 1, 'latissimus_dorsi@r': 0.55, 'teres_major@r': 0.5, 'subscapularis@r': 0.5, 'deltoid_anterior@r': 0.55, 'forearm@r': 0.3 },
    });
    res.extra.gear[0].pulley = 1.16; // чуть выше кисти: на уровне груди
    return res;
  },

  // Эспандер вокруг стойки за спиной: трубка огибает плечо, когда руки сходятся
  'n184': (fig, log) => {
    const b = stand(new Body(fig, held(fig, log)), { feet: STEP, hip: 0.846, lean: 6, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1] }, log), z = b.joint('upper_arm_r').z;
    const post = { x: 0, z: round(z - 1.05), r: 0.038, height: 1.9 }, y = 1.32, r = 0.0075, count = 14, ring = [], R = post.r + r, long = [];
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI; ring.push(-(R - 1e-4) * Math.sin(a) + r * Math.sin(a), y, post.z + (R - r) * Math.cos(a)); }
    const skin = b.patch('band side', /^(spine|scapula|clavicle|neck|upper_arm|forearm|radius)/, (p) => p[0] < 0.01), end = V(0, y, post.z - R);
    return tugs(b, log, {
      sides: { r: { wheel: V(-R, y, post.z), shoulders: GIRDLE, way: (u, sh) => ({ dir: arc(V(-1, -0.03, 0.05), V(-0.06 - sh.x, -0.08, 0.56), u), elbow: lerp(20, 26, u), pole: arc(V(0, 0.05, -1), V(-1, 0.05, -0.2), u), axis: V(0, -1, 0) }), firm: 30 } },
      mirror: true, rhythm: wide([{ id: 'up', dur: 1.5 }, { id: 'top', dur: 1.0 }, { id: 'down', dur: 2.3 }, { id: 'touch', dur: 0.3 }]), levels: MIDDLE,
      tracks: () => {
        const w = b.world(), { hold } = b.hand('r', w), P = b.surface(skin, w), all = new Float32Array(P.length + ring.length);
        all.set(P); all.set(ring, P.length);
        const way = around(hold, end, all, (v) => { const d = v.distanceTo(hold); return v.x > 0.001 || d < 0.095 ? null : d < 0.23 ? 0.0135 : r; }), path = spread(way, count, { from: 0.17 });
        long.push(lengthOf(path));
        return wayTracks('tube', path);
      },
      gear: () => { const rest = Math.min(...long) / 1.15; log(`трубка: половина от ${cm(Math.min(...long))} до ${cm(Math.max(...long))} см, в покое ${cm(rest)}`); return [{ kind: 'cabtube', track: 'tube', count, r, rest: round(rest), grip: HANDLE }, { kind: 'post', ...post }]; },
    });
  },
};

/**
 * Жим одной рукой стоя, левая держится за поручень впереди. wheel — ролик от плечевого сустава по x и z, y — от пола; from и to — рукоять у груди и в конце: [x, выше сустава, впереди него]; pole и axis — куда смотрит локоть и как лежит рукоять там и там.
 */
function oneArm(fig, log, { wheel, from, to, pole, axis, lean, levels }) {
  const b = stand(new Body(fig, held(fig, log, 18)), { feet: STEP, hip: 0.846, lean, spine: [0, 0, 0, 0, 0], neck: [-1, -1, -1] }, log), z = b.joint('upper_arm_l').z, [x, y, back] = wheel;
  const turn = Math.round(Math.atan2(-0.1 - x, 0.3 - back) * 180 / Math.PI), S = facing({ at: [round(x - Math.sin(rad(turn)) * 0.107), round(z + back - Math.cos(rad(turn)) * 0.107)], turn, pulley: y, r: HANDLE, side: 'r', picked: 5 });
  const rail = { kind: 'handrail', x: 0.555, z: round(z + 0.35), half: 0.3, height: 1.02, r: 0.02 }, slant = 14;
  b.grasp({ ...gripFor(fig, rail.r, slant, log), slant }, ['l']);
  Object.assign(b.arm.l, { protraction: 0, elevation: -2 });
  grab(b, 'l', { p: V(0.435, rail.height, rail.z), axis: V(1, 0, 0), pole: V(0.9, -0.2, -0.6), wrist: -12 }, log);
  return tugs(b, log, {
    sides: { r: { wheel: S.wheel, shoulders: SHUT, way: (u, sh) => ({ p: V(lerp(from[0], to[0], u), sh.y + lerp(from[1], to[1], u), sh.z + lerp(from[2], to[2], u)), pole: arc(...pole, u), axis: arc(...axis, u) }), fore: 20, firm: 14 } },
    rhythm: shut(PRESS), levels, gear: (_, frames) => [S.gear(b, frames), rail],
  });
}
