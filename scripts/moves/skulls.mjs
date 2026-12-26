// Французские жимы над головой и лёжа, подъёмы штанги на бицепс разным хватом и вдоль корпуса.
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, X, Z, cm, toLine } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { ezAxis, ezBar, inclineGear, onBench, square, stand } from './lib/base.mjs';
import { KNURL, dumbbells, elbows, toThighs } from './lib/elbow.mjs';
import { BENCH, seated } from './lib/delts-press.mjs';
import { row } from './lib/row.mjs';
import { STANCE } from './biceps.mjs';
import { FLAT, LYING } from './bench-press.mjs';
import { SITTING } from './incline-bench-press.mjs';
import { frontOf, loose, palmOnThigh } from './lib/skulls.mjs';

const TRI = { triceps: 1 }, TRI_R = { 'triceps@r': 1 };
const BI = { biceps_brachii_long: 1, biceps_brachii_short: 1, brachialis: 0.7, brachioradialis: 0.4 };
/** Разгибание: начинается с согнутых рук. */
const LOW = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }];
/** Сгибание: начинается наверху. */
const CURL = [{ id: 'top', dur: 0.45 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.3 }];
/** Хват снизу: предплечье может повернуться чуть дальше положения «ладонь вперёд». */
const PALMS_UP = { supination: [-175, 20], deviation: [-28, 32] };
const hang = (side, fore) => V(-side, -1, fore).normalize();
const BACK = Z.clone().negate();
/** Внутренние изгибы EZ-грифа, хват сверху. */
const EZ = { x: 0.108, y: -0.026, slope: -0.4483 };
const girdle = (b, a, sides = ['r', 'l']) => { for (const s of sides) Object.assign(b.arm[s], a); return b; };

/** Рука с EZ-грифом хватом сверху: плечо вдоль u, предплечье уходит за голову. */
function skull(u, m) {
  const out = (bend) => m.clone().multiplyScalar(Math.cos(rad(bend))).addScaledVector(u, -Math.sin(rad(bend))).setX(0).normalize();
  const spec = (bend, wrist = -8) => { const o = out(bend - 4), a = ezAxis(o, EZ.slope).multiplyScalar(-1); return { u, m, bend, twist: -65, axis: a.setX(-Math.abs(a.x)), half: EZ.x, wrist, o }; };
  return { spec, track: (bendOf) => ({ hold }, k) => ({ bar: ezBar(hold, spec(bendOf(k)).o, EZ.y).map((v) => round(v)) }) };
}
/** Сколько от грифа или рукояти до головы в нескольких положениях. */
const toHead = (b, log, half = 0.1, r = 0.014) => (at) => {
  const part = b.patch('skull', /^(head|neck)/);
  for (const k of [0, 1]) { const { world } = at(k), h = b.hand('r', world); log(`${k ? 'наверху' : 'внизу'} до головы ${cm(toLine(b.surface(part, world), V(-half, h.hold.y, h.hold.z), V(half, h.hold.y, h.hold.z)).gap - r)} см`); }
};

export const moves = {
  // Гантели проходят по бокам головы, ладони всё время друг к другу
  'lying-dumbbell-extension': (fig, log) => {
    const b = onBench(new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), { bench: FLAT, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log);
    girdle(b, { protraction: -4, elevation: -4 });
    const u = V(-0.05, Math.cos(rad(9)), -Math.sin(rad(9))).normalize(), m = square(u, V(-0.07, 0, -1)); // чуть наружу: гантели не задевают голову
    return elbows(fig, log, {
      b, grips: 'r', rhythm: tempo(LOW), levels: TRI, arm: (k) => ({ u, m, bend: lerp(118, 19, k), twist: 0, wrist: 0 }),
      gear: (body, frames) => [{ kind: 'bench', ...FLAT, alone: true }, ...dumbbells(8)(body, frames)],
    });
  },

  // Спинка 45°: гриф уходит за голову, трицепс растягивается сильнее, чем на прямой скамье
  'incline-skull-crusher': (fig, log) => {
    const bench = { top: 0.43, width: 0.29, thick: 0.07, tilt: 45, back: 0.84, seat: 0.36, rise: 8 };
    const b = onBench(new Body(fig, { slant: 14 }), { bench, sink: { ...SITTING.sink, seat: 0.013 }, spine: [-2, -3, -3, -2, 0], feet: { x: 0.27, z: 0.8, yaw: 22 } }, log);
    girdle(b, { protraction: 0, elevation: 2 });
    const u = V(-0.01, Math.cos(rad(16)), -Math.sin(rad(16))).normalize(), { spec, track } = skull(u, square(u, BACK)), bend = (k) => lerp(108, 19, k);
    return elbows(fig, log, {
      b, rhythm: tempo(LOW), levels: TRI, arm: (k) => spec(bend(k)), track: track(bend), near: toHead(b, log),
      gear: (body) => [{ kind: 'ezbar', plates: [10] }, inclineGear(body, bench, { adjust: true })],
    });
  },

  // Стоя, одна рука: гантель опускается за голову, свободная рука висит вдоль тела
  'one-arm-overhead-extension': (fig, log) => {
    const b = stand(new Body(fig, { ...gripFor(fig, KNURL, 8, log), slant: 8 }), { ...STANCE, feet: { x: 0.14, z: 0, yaw: 10 }, load: [[0.12, V(-0.12, 1.6, -0.15)]] }, log);
    girdle(b, { protraction: 6, elevation: 6 }, ['r']);
    loose(b, 'l');
    const u = V(-0.04, 1, 0.06).normalize(), m = square(u, V(0.22, 0, -1));
    return elbows(fig, log, {
      b, only: true, grips: 'r', rhythm: tempo(LOW), levels: { ...TRI_R, 'deltoid_anterior@r': 0.3, abs: 0.2 },
      arm: (k) => ({ u, m, bend: lerp(120, 20, k), twist: -70, wrist: -4 }), gear: dumbbells(8, { only: 'r' }), near: toHead(b, log, 0.1, 0.05),
    });
  },

  // Сидя у низкой спинки, свободная рука лежит на бедре
  'seated-one-arm-extension': (fig, log) => {
    const bench = { ...BENCH, back: 0.5 }, b = seated(new Body(fig, { ...gripFor(fig, KNURL, 8, log), slant: 8 }), { bench }, log);
    girdle(b, { protraction: 6, elevation: 6 }, ['r']);
    palmOnThigh(b, {}, log);
    const u = V(-0.04, 1, 0.06).normalize(), m = square(u, V(0.22, 0, -1));
    return elbows(fig, log, {
      b, only: true, grips: 'r', rhythm: tempo(LOW), levels: { ...TRI_R, 'deltoid_anterior@r': 0.3, abs: 0.2 },
      arm: (k) => ({ u, m, bend: lerp(120, 20, k), twist: -70, wrist: -4 }), near: toHead(b, log, 0.1, 0.05),
      gear: (body, frames) => [...dumbbells(8, { only: 'r' })(body, frames), { kind: 'upright', ...bench, z: round(body.hinge) }],
    });
  },

  // Стоя: EZ-гриф опускается за голову, плечи стоят почти отвесно
  'standing-overhead-extension': (fig, log) => {
    const b = stand(new Body(fig, { slant: 14 }), { ...STANCE, feet: { x: 0.14, z: 0, yaw: 10 }, neck: [2, 2, 2], load: [[0.3, V(0, 1.7, -0.1)]] }, log);
    girdle(b, { protraction: 8, elevation: 6 });
    const u = V(-0.02, 1, 0.08).normalize(), { spec, track } = skull(u, square(u, BACK)), bend = (k) => lerp(118, 19, k);
    return elbows(fig, log, {
      b, rhythm: tempo(LOW), levels: { ...TRI, deltoid_anterior: 0.3, abs: 0.2 }, arm: (k) => spec(bend(k)), track: track(bend), near: toHead(b, log), gear: () => [{ kind: 'ezbar', plates: [10] }],
    });
  },

  // Гриф скользит вверх по корпусу, локти уходят назад
  'drag-curl': (fig, log) => {
    const b = stand(new Body(fig, { slant: 16, lim: PALMS_UP }), { ...STANCE, load: [[0.25, V(0, 1, 0.13)]] }, log), front = frontOf(b, 0.018), half = 0.25, top = 1.11;
    const far = V(-half, 0.8, 0);
    return row(b, log, {
      far, out: V(0, -1, 0), path: (v, f) => { const y = lerp(f.y, top, v); return { p: V(-half, y, front(y)), axis: X }; },
      pole: [V(-0.25, -0.1, -1), V(-0.15, -0.2, -1)], twist: 90, wrist: [2, 2], stiff: 4, protraction: [2, -10], elevation: [0, 0], straight: 14,
      rhythm: tempo(CURL), track: (_, v, p) => ({ bar: [round(p.y), round(p.z)] }), gear: () => [{ kind: 'barbell', plates: [10] }],
      levels: { ...BI, deltoid_posterior: 0.35 },
    });
  },

  'wide-grip-curl': (fig, log) => barCurl(fig, log, { half: 0.32, side: 0.17, slant: 8 }),
  'close-grip-curl': (fig, log) => barCurl(fig, log, { half: 0.09, side: 0.1, slant: 24 }),
};

/** Подъём штанги стоя: half — от середины грифа до середины ладони, side — насколько плечи отведены в стороны. */
function barCurl(fig, log, { half, side, slant }) {
  const b = stand(new Body(fig, { slant, lim: PALMS_UP }), STANCE, log), u = hang(side, 0.05), m = square(u, Z);
  return elbows(fig, log, {
    b, rhythm: tempo(CURL), levels: BI, arm: (k) => ({ u, m, bend: lerp(18, 132, k), twist: 90, axis: X, half, wrist: 2 }),
    track: ({ hold }) => ({ bar: [round(hold.y), round(hold.z)] }), gear: () => [{ kind: 'barbell', plates: [10] }], near: (at) => { toThighs(b, log)(at); log(`наверху: ${b.text()}`); },
  });
}
