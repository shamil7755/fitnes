// Сгибания со штангой и на блоке, армрестлинг на блоке.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Z, cm } from './lib/body.mjs';
import { onBench, onThigh, square, stand } from './lib/base.mjs';
import { onWaist } from './lib/cablecurls-hold.mjs';
import { arc, cables } from './lib/cablefly.mjs';
import { deskGear, onDesk } from './lib/chainbench.mjs';
import { BI, curling, hang, held, right } from './lib/dbcurls1.mjs';
import { KNURL, toThighs } from './lib/elbow.mjs';
import { INNER, backwards, barClear, ezHold, faceDown, straight, underOneFoot } from './lib/curlsmix.mjs';
import { clocked, curlUnder, standing } from './lib/curlsmix-body.mjs';
import { atFootrest, cableClear, elbowsDown, onCable } from './lib/curlsmix-cable.mjs';
import { backPressure, cupping, strapTurn } from './lib/curlsmix-wrestle.mjs';
import { STANCE } from './biceps.mjs';
import { FLAT, LYING } from './bench-press.mjs';

const PALMS_UP = { supination: [-175, 20], deviation: [-28, 32] };
/** Наверху — секунда: этого просит почти каждое описание. */
const HOLD = [{ id: 'top', dur: 1 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.35 }];
/** Бицепс и предплечья работают наравне. */
const BOTH = { biceps_brachii_long: 0.9, biceps_brachii_short: 0.9, brachialis: 1, brachioradialis: 1, extensor_carpi_radialis_longus: 0.8, extensor_carpi_radialis_brevis: 0.8, extensor_carpi_ulnaris: 0.8, extensor_digitorum: 0.8 };
/** Держат груз пальцы и сгибатели кисти, помогают плечи, бицепс и трапеция. */
const HOLDING = { flexor_carpi_radialis: 1, palmaris_longus: 1, flexor_carpi_ulnaris: 1, flexor_digitorum_superficialis: 1, brachioradialis: 0.8, extensor_carpi_radialis_longus: 0.8, extensor_carpi_radialis_brevis: 0.8, extensor_digitorum: 0.8, biceps_brachii_long: 0.5, biceps_brachii_short: 0.5, brachialis: 0.5, deltoid_anterior: 0.5, deltoid_lateral: 0.4, deltoid_posterior: 0.5, trapezius_middle: 0.5, trapezius_lower: 0.5 };
/** Раскрытые пальцы: рукоять висит на последних фалангах, большой палец лежит рядом (как в grips.mjs). */
const OPEN = { open: [[8, 30, 46], [12, 38, 46], [10, 36, 46], [8, 32, 44]], thumb: { thumb_01: { flexion: -6, abduction: 6, rotation: 4 }, thumb_02: { flexion: 10 }, thumb_03: { flexion: 14 } } };
/** Ремень для поворотов предплечья и стойка с ним: человек стоит прямо, левая рука на поясе. */
const STRAP = { width: 0.036, long: 0.3, out: [0.058, 0.062] };
const TURN = [{ id: 'top', dur: 0.9 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.35 }, { id: 'up', dur: 1.75 }];
function turning(fig, log, set) {
  const r = 0.0145, b = stand(new Body(fig, held(fig, 4, log, r)), { feet: { x: 0.15, z: 0, yaw: 11 }, hip: 0.868, lean: 1, spine: 0, neck: [1, 1, 0] }, log);
  onWaist(b, log);
  Object.assign(b.arm.r, { protraction: -3, elevation: -3 });
  return strapTurn(b, log, { u: V(-0.08, -1, 0.03).normalize(), r, strap: STRAP, rhythm: tempo(TURN), ...set, levels: right(set.levels) });
}
const DESK = { top: 0.37, width: 0.27, thick: 0.07, back: 0.88, seat: 0.36, rise: 4, tilt: 45 };

const curls = (fig, log, set) => curling(fig, log, { rhythm: tempo(HOLD), levels: BI, grips: '', ...set });
/** Тело, у которого руки свободно висят перед грудью: лопатки поданы вперёд. */
function drooping(fig, slant = 14) {
  const b = new Body(fig, { slant, lim: PALMS_UP });
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 10, elevation: 0 });
  return b.setArms({ flexion: 45, abduction: 6, elbow: 10, supination: -10 });
}
/** Гриф за весь повтор: сколько до тела. */
const clear = (b, bend, more) => (_, frames) => barClear(b, frames, frames.map((f) => { const { hold } = b.hand('r', f.world); return [hold.y, hold.z]; }), bend, more);

export const moves = {
  // ---------- штанга и EZ-гриф ----------
  // Стоя, хват за внутренние изгибы: кисти почти рядом, ладони чуть внутрь
  'n175': (fig, log) => {
    const b = stand(new Body(fig, { slant: 14 }), STANCE, log), u = hang(0.1, 0.05), way = ezHold(INNER.under, { u, m: square(u, Z), bend: (k) => lerp(15, 130, k) });
    return curls(fig, log, { b, ...way, gear: () => [{ kind: 'ezbar', plates: [10], flip: true }], near: (at, f) => { toThighs(b, log)(at); clear(b, log)(at, f); } });
  },

  // То же с резиной: лента от концов грифа проходит под стопой, которая стоит впереди
  'n173': (fig, log) => {
    const feet = { r: { x: 0.05, z: 0.1, yaw: 4 }, l: { x: 0.14, z: -0.13, yaw: 15 } }, b = stand(new Body(fig, { slant: 14 }), { ...STANCE, feet, hip: 0.862 }, log);
    const u = hang(0.1, 0.05), way = ezHold(INNER.under, { u, m: square(u, Z), bend: (k) => lerp(17, 130, k) });
    const res = curls(fig, log, { b, ...way, gear: () => [{ kind: 'ezbar', plates: [5], flip: true }], near: (at, f) => { toThighs(b, log)(at); clear(b, log)(at, f); } });
    return underOneFoot(res, { x: 0.318, foot: [-0.055, round(b.arch(feet.r))], gap: 0.021 }, log);
  },

  // Грудью на наклонной скамье, руки со штангой висят отвесно
  'n45': (fig, log) => {
    const b = onDesk(drooping(fig), DESK, { over: 0.06, feet: { x: 0.33, yaw: 14, heel: 52, knee: 5 } }, log), u = hang(0.05, 0.02), m = square(u, Z);
    return curls(fig, log, {
      b, arm: (k) => ({ u, m, bend: lerp(8, 126, k), twist: 90, axis: X, half: 0.185, wrist: 2 }), track: straight, near: clear(b, log),
      gear: () => [{ kind: 'barbell', plates: [10] }, deskGear(DESK)],
    });
  },

  // Лицом вниз на высокой прямой скамье: верх груди за её краем, штанга висит перед ним
  'n452': (fig, log) => {
    const bench = { top: 0.8, width: 0.29, length: 1.22, thick: 0.075 }, edge = -0.06, b = drooping(fig);
    b.neck = { flexion: [-12, -12, -12] };
    faceDown(b, { ...bench, edge }, log);
    const u = hang(0.04, 0), m = square(u, Z);
    return curls(fig, log, {
      b, arm: (k) => ({ u, m, bend: lerp(8, 114, k), twist: 90, axis: X, half: 0.185, wrist: 2 }), track: straight, near: clear(b, log),
      gear: () => [{ kind: 'barbell', plates: [10] }, { kind: 'bench', ...bench, from: round(edge - bench.length), alone: true }],
    });
  },

  // Обратная посадка на скамье Скотта: грудь на скате, локти на крутой стороне, узкий хват сверху
  'n1081': (fig, log) => {
    const pad = { slope: 52, length: 0.25, steep: 80, drop: 0.2, width: 0.56, thick: 0.045 }, lean = 13, b = drooping(fig);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 14, elevation: 2 });
    const u = V(-0.02, -Math.cos(lean * Math.PI / 180), Math.sin(lean * Math.PI / 180)).normalize(), way = ezHold(INNER.over, { u, m: square(u, Z), bend: (k) => lerp(14, 118, k), lean, wrist: -8 });
    const { gear, deep } = backwards(b, { pad, top: 0.84, arm: way.arm, press: 0.01, spine: [2, 3, 3, 3, 2], neck: [-7, -7, -7], feet: { x: 0.3, z: 0.22, yaw: 22 }, seat: { tilt: 20, sink: 0.02, width: 0.29, from: -0.17, length: 0.26 } }, log);
    return curls(fig, log, {
      b, ...way, levels: BOTH, gear: () => [{ kind: 'ezbar', plates: [5] }, gear],
      near: (at, frames) => { clear(b, log)(at, frames); log(`локти в крутой стороне: ${frames.filter((_, i) => i % 6 === 0).map((f) => (deep(f.world) * 1000).toFixed(0)).join(' ')} мм`); },
    });
  },

  // ---------- блок, обе руки ----------
  // Нижний блок, изогнутая рукоять хватом сверху: большие пальцы выше мизинцев
  'n1082': (fig, log) => {
    const G = { x: 0.205, y: 0.0163, slope: -0.25, twist: -76 }, C = { kind: 'curlez', z: 0.72, pulley: 0.2, r: 0.0145, wave: 0.0163 };
    const b = stand(new Body(fig, { slant: 14 }), { ...STANCE, lean: -1 }, log), u = hang(0.13, 0.1), way = ezHold(G, { u, m: square(u, Z), bend: (k) => lerp(18, 124, k), lean: 5, wrist: -8 });
    /** Середина рукояти: руки держат её на скосах, чуть выше середины. */
    const mid = ({ hold, dir }) => hold.clone().addScaledVector(dir.clone().setX(0).normalize(), 0.0163).setX(0);
    return curls(fig, log, { b, arm: way.arm, grips: 'r', levels: BOTH, near: toThighs(b, log), gear: (body, frames) => [onCable(C, mid)(body, frames)] });
  },

  // Плечи всё время впереди на уровне плеч, рукоять идёт ко лбу
  'n991': (fig, log) => {
    const C = { kind: 'column', z: 1.5, pulley: 1.5, hold: 'bar', r: 0.0145, width: 0.5 };
    const b = stand(new Body(fig, { slant: 14 }), { feet: { r: { x: 0.12, z: -0.13, yaw: 12 }, l: { x: 0.12, z: 0.15, yaw: 6 } }, hip: 0.858, lean: -3, spine: [0, 1, 1, 1, 0], neck: [1, 1, 1] }, log);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 10, elevation: -2 });
    const u = V(-0.03, 0.02, 1).normalize(), m = square(u, V(0, 1, 0));
    return curls(fig, log, {
      b, grips: 'r', levels: BOTH, rhythm: tempo([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.35 }]),
      arm: (k) => ({ u, m, bend: lerp(12, 104, k), twist: -90, axis: X.clone().negate(), half: 0.175, wrist: -6 }),
      gear: (body, frames) => [onCable(C)(body, frames)], near: (_, frames) => cableClear(C, b, frames, log),
    });
  },

  // Лёжа на скамье головой к верхнему блоку: плечи отвесны, рукоять идёт полукругом ко лбу, голова свешена за край
  'n443': (fig, log) => {
    const C = { kind: 'column', z: -0.66, pulley: 1.98, face: 1, hold: 'bar', r: 0.0145, width: 0.44 }, bench = { ...FLAT, from: -0.075, length: 1.18 };
    const b = onBench(new Body(fig, { slant: 18, lim: PALMS_UP }), { bench, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet, head: -13 }, log);
    const u = V(-0.02, 1, 0).normalize(), m = square(u, V(0, 0, -1));
    return curls(fig, log, {
      b, grips: 'r', arm: (k) => ({ u, m, bend: lerp(12, 126, k), twist: 90, axis: X, half: 0.125, wrist: 2 }),
      gear: (body, frames) => [onCable(C)(body, frames), { kind: 'bench', ...bench, alone: true }], near: (_, frames) => cableClear(C, b, frames, log, { half: 0.22 }),
    });
  },

  // Лёжа на коврике ногами к нижнему блоку: стопы упираются в раму, локти на коврике у боков
  'n441': (fig, log) => {
    const floor = 0.012, b = new Body(fig, { slant: 14, lim: PALMS_UP }), rest = atFootrest(b, { floor, foot: { x: 0.12, z: 0.856, yaw: 6, up: 84 } }, log);
    const C = { kind: 'column', z: round(rest.z + 0.1), pulley: 0.33, hold: 'bar', r: 0.0145, width: 0.5 }, bend = [40, 130];
    const arm = (u, m, a) => ({ u, m, bend: a, twist: 90, axis: X, half: 0.19, wrist: 2 }), { u, m } = elbowsDown(b, { floor, side: 0.16, arm: (p, q) => arm(p, q, bend[0]) }, log);
    return curls(fig, log, {
      b, grips: 'r', arm: (k) => arm(u, m, lerp(bend[0], bend[1], k)),
      gear: (body, frames) => [rest.mat, { kind: 'footrest', z: rest.z, x: [0.055, 0.19], y: [0.03, 0.27], base: C.z }, onCable(C)(body, frames)], near: (_, frames) => cableClear(C, b, frames, log),
    });
  },

  // ---------- двигается всё тело ----------
  // Под перекладиной хватом снизу: тело прямое на пятках, локти высоко, гриф приходит ко лбу
  'n1397': (fig, log) => {
    const r = 0.016, b = new Body(fig, held(fig, 12, log, r));
    return curlUnder(b, log, {
      high: 41, bend: [7, 112], half: 0.19, r, protraction: [10, 6], elevation: [4, 2], spine: [0, -1, -1, -1, 0], neck: [1, 1, 1], wrist: 0,
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.7 }]), levels: { ...BI, brachioradialis: 0.5 },
      gear: (height) => [{ kind: 'lowbar', height, z: 0, half: 0.6, r }],
    });
  },

  // Лицом к двум башням: из наклона с вытянутыми руками рукояти идут к поясу, и одновременно выпрямляется спина
  'n1557': (fig, log) => {
    const b = new Body(fig, held(fig, 14, log)), P = { x: 1.13, y: 1.12, z: 1.5 }, girdle = (u) => ({ protraction: lerp(16, -14, u), elevation: lerp(2, -6, u) });
    const near = V(-0.12, -0.31, 0.12), { body, shoulder } = standing(b, {
      feet: { x: 0.16, z: 0, yaw: 10 }, girdle, hands: [V(-0.36, -0.02, 0.42), near],
      from: { hip: 0.8, lean: 42, spine: [0, 1, 2, 2, 1], neck: -9 }, to: { hip: 0.864, lean: -4, spine: [0, 0, 0, 0, 0], neck: 0 },
    }, log), far = V(-P.x, P.y, P.z).sub(shoulder(0)).normalize();
    return cables(b, log, {
      way: (u) => ({ p: shoulder(u).addScaledVector(arc(far, near, u), lerp(0.58, near.length(), u)), pole: arc(V(-0.5, -0.8, -0.2), V(-0.3, 0.1, -1), u), axis: V(0, -1, 0) }),
      body, pulley: P, shoulders: [girdle(0), girdle(1)], rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.6 }, { id: 'top', dur: 0.6 }, { id: 'down', dur: 2.2 }]),
      levels: { latissimus_dorsi: 1, teres_major: 0.8, deltoid_posterior: 0.5, biceps_brachii_long: 0.5, biceps_brachii_short: 0.5, brachialis: 0.4, trapezius_middle: 0.5, trapezius_lower: 0.5, rhomboids: 0.5, lower_back: 0.6, gluteus_maximus: 0.3 },
    });
  },

  // Между двумя башнями: руки разведены и чуть согнуты, оба троса натянуты — и так держать
  'n950': (fig, log) => {
    const b = stand(new Body(fig, held(fig, 14, log)), { feet: { x: 0.18, z: 0, yaw: 14 }, hip: 0.856, lean: 0, spine: [0, 0, 0, 0, 0], neck: 0 }, log), z = b.joint('upper_arm_r').z, HOLD_FOR = 3.4;
    const rhythm = clocked(tempo([{ id: 'hold', dur: HOLD_FOR }, { id: 'down', dur: 1.1 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.1 }]));
    /** Вдох и выдох за время удержания; вместе с ним руки чуть уступают тросам и возвращаются. */
    const wave = () => (rhythm.t < HOLD_FOR ? (1 - Math.cos((2 * Math.PI * rhythm.t) / HOLD_FOR)) / 2 : 0);
    return cables(b, log, {
      way: (u) => ({ dir: arc(V(-1, -0.1, 0.02), V(-1, -0.14, 0.1), u), elbow: lerp(8, 30 - 5 * wave(), u), pole: V(0, -0.6, -1), axis: V(0, -1, -0.15) }),
      body: () => { const k = wave(); b.spine.flexion = [0, -0.4 * k, -0.9 * k, -0.9 * k, -0.4 * k]; b.neck = { flexion: 0.6 * k }; },
      pulley: { x: 1.36, y: 1.26, z: round(z) }, shoulders: [{ protraction: 2, elevation: 4 }, { protraction: -4, elevation: -5 }], rhythm, levels: HOLDING, picked: 8,
    });
  },

  // ---------- армрестлинг ----------
  // Стойка армрестлера, правый бок к блоку: рукоять идёт к правому плечу, кисть всё время согнута к себе
  'n1706': (fig, log) => {
    const b = new Body(fig, held(fig, 12, log));
    return backPressure(b, log, {
      turn: 45, far: 0.86, pulley: 1.27, feet: { r: { x: 0.25, z: 0.15, yaw: 34 }, l: { x: 0.1, z: -0.17, yaw: 4 } }, high: 0.838, hips: [0.03, -0.045], lean: [6, -7],
      raise: [42, -4], bend: [88, 118], aside: [0.05, 0.12], inward: 10, twist: 78, wrist: 24, girdle: [10, -8], r: KNURL, rest: (body) => onWaist(body, log),
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.7 }, { id: 'down', dur: 2.1 }]),
      levels: right({ latissimus_dorsi: 1, biceps_brachii_long: 1, biceps_brachii_short: 1, brachialis: 0.8, teres_major: 0.8, deltoid_posterior: 0.5, rhomboids: 0.5, trapezius_middle: 0.4, brachioradialis: 0.5, flexor_carpi_radialis: 0.6, palmaris_longus: 0.6, flexor_carpi_ulnaris: 0.6 }),
    });
  },

  // Сидя у нижнего блока, предплечье на бедре: рукоять с кончиков пальцев закатывается в кулак, потом гнётся запястье
  'n1705': (fig, log) => {
    const slant = 10, closed = held(fig, slant, log), b = new Body(fig, closed), seat = 0.43, front = 0.1;
    return cupping(fig, b, log, {
      lap: { up: true, seat, front, feet: { x: 0.22, z: 0.42, yaw: 13 }, spine: [4, 5, 5, 5, 4], neck: [-6, -6, -6], wrist: [0.21, 0.03], elbow: 0.18, slope: 26, free: 11 },
      range: [-36, 48], r: KNURL, closed, slant: [slant, slant], ...OPEN, rest: (body) => onThigh(body, 'l', { k: 0.72, up: V(0.15, 1, 0), pole: V(1, 0.1, -0.6), slant: 0 }, log),
      rhythm: tempo([{ id: 'top', dur: 1 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5 }]),
      levels: right({ flexor_digitorum_superficialis: 1, flexor_carpi_radialis: 1, palmaris_longus: 1, flexor_carpi_ulnaris: 1 }),
      C: { kind: 'lowcable', x: -0.212, z: 0.9, pulley: 0.15, hold: 'handle' }, gear: [{ kind: 'bench', top: seat, width: 0.28, length: 1.1, thick: 0.08, from: -0.55, alone: true, at: [0, round(front - 0.14), 90] }],
    });
  },

  // Блок справа: ремень огибает тыл кисти и тянет ладонь вверх, предплечье поворачивает её вниз
  'n1708': (fig, log) => turning(fig, log, { from: 8, to: 172, side: -1, far: 0.94, levels: { pronator_teres: 1, pronator_quadratus: 1, flexor_carpi_radialis: 0.6, brachioradialis: 0.5, flexor_digitorum_superficialis: 0.5 } }),
  // Блок слева: ремень идёт поверх пальцев и тянет ладонь вниз, предплечье поворачивает её вверх
  'n1709': (fig, log) => turning(fig, log, { from: 172, to: 8, side: 1, far: 0.86, levels: { supinator: 1, brachioradialis: 0.8, extensor_carpi_radialis_longus: 0.5, extensor_carpi_radialis_brevis: 0.5, extensor_digitorum: 0.5, biceps_brachii_long: 0.5, biceps_brachii_short: 0.5 } }),
};
