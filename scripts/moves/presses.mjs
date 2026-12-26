// Жимы и разводки: скамья вниз головой, широкий и нейтральный хват, жимы с пола, жимы на трицепс.
import * as THREE from 'three';
import { V, lerp, rad, round, tempo } from './lib/kit.mjs';
import { Body, X, Y, Z, along, cm, elbowTo } from './lib/body.mjs';
import { elbowOnly, onBench, square } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { matGear } from './lib/supine.mjs';
import { armsUp, blades, DUMBBELL, handleAxis, hexToChest, onDecline, onFloor, press, toChest, toFloor } from './lib/presses.mjs';
import { barbellPress, dumbbellPress, fly } from './lib/lying.mjs';
import { FLAT, LYING } from './bench-press.mjs';
import { INCLINE, SITTING } from './incline-bench-press.mjs';

const RACK = { width: 1.12, z: -0.3, below: 0.09 }, KNURL = 0.0165;
const DOWN = [{ id: 'down', dur: 2.1 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.35 }, { id: 'top', dur: 0.55 }];
/** То же, но цикл начинается внизу: там упражнение узнаётся лучше всего. */
const RISE = [...DOWN.slice(1), DOWN[0]];

/** Скамья вниз головой: высота подушки под плечами, наклон, край у головы. */
const DECK = { top: 0.47, tilt: 15, width: 0.29, thick: 0.075, head: -0.42, length: 1.2 };
const LOW_CHEST = { pectoralis_major_abdominal: 1, pectoralis_major_sternocostal: 1, pectoralis_major_clavicular: 0.35, triceps: 0.45, deltoid_anterior: 0.4 };
const FROM = { u: V(-0.8, -0.3, 0.5).normalize(), m: V(0, 1, 0.1), bend: 95, twist: -90 };
const body = (fig, slant, r, log) => blades(armsUp(new Body(fig, { ...(r ? gripFor(fig, r, slant, log) : {}), slant })), [-10]);
/** На прямой скамье, стопы на полу. */
const flat = (b, log) => onBench(b, { bench: FLAT, sink: LYING.sink, spine: LYING.arch, feet: LYING.feet }, log);
const bar = (h, u, p) => ({ bar: [round(p.y), round(p.z)] });
const dumbbells = (b, frames, kg) => ({ kind: 'dumbbells', kg, r: KNURL, spin: b.upright('r', frames[0].world) });
const MAT = matGear(0.3, { width: 1, length: 1.7 }), FLOOR = 0.012, FEET = { x: 0.17, z: 0.42, yaw: 10 };

export const moves = {
  'decline-bench-press': (fig, log) => {
    const b = body(fig, 12), G = onDecline(b, { deck: DECK, sink: LYING.sink, spine: LYING.arch }, log);
    return press(b, log, {
      from: { ...FROM, y: 0.75 }, low: { x: 0.375, z: 0.15, until: toChest() }, high: { z: 0.02 }, back: 1.2, wrist: -20, rhythm: tempo(DOWN), levels: LOW_CHEST, track: bar,
      gear: ({ top }) => [G, { kind: 'rack', width: RACK.width, z: RACK.z, hook: round(top - RACK.below) }, { kind: 'barbell', plates: [20, 5] }],
    });
  },

  'decline-dumbbell-press': (fig, log) => {
    const b = body(fig, 10, KNURL, log), G = onDecline(b, { deck: DECK, sink: LYING.sink, spine: LYING.arch }, log);
    return press(b, log, {
      from: { ...FROM, y: 0.74 }, low: { x: null, z: 0.14, y: 0.745 }, high: { x: 0.165, z: 0.02 }, axis: (u) => handleAxis(lerp(32, 10, u)), wrist: -14, lockout: 9,
      rhythm: tempo(DOWN), levels: LOW_CHEST, grips: 'r', gear: ({ frames }) => [G, dumbbells(b, frames, 20)],
    });
  },

  // Локти под углом около 45° к корпусу мягко ложатся на пол
  'floor-press': (fig, log) => {
    const b = body(fig, 12);
    onFloor(b, { floor: FLOOR, feet: FEET }, log);
    return press(b, log, {
      from: { ...FROM, y: 0.4 }, low: { x: 0.3, z: 0.195, until: toFloor(FLOOR) }, high: { z: 0.03 }, back: 1.2, wrist: -18, rhythm: tempo(DOWN), track: bar,
      levels: { triceps: 1, chest: 0.6, deltoid_anterior: 0.4 },
      gear: ({ top }) => [MAT, { kind: 'lowrack', width: 1.12, z: -0.3, hook: round(top - 0.08) }, { kind: 'barbell', plates: [20] }],
    });
  },

  'dumbbell-floor-press': (fig, log) => {
    const b = body(fig, 10, KNURL, log);
    onFloor(b, { floor: FLOOR, feet: FEET }, log);
    return press(b, log, {
      from: { u: V(-0.75, 0, 0.6).normalize(), m: V(0, 1, 0), bend: 95, twist: -45, y: 0.4 }, low: { x: null, z: 0.19, until: toFloor(FLOOR) }, high: { x: 0.165, z: 0.03 }, axis: (u) => handleAxis(lerp(45, 20, u)), wrist: -10, lockout: 9,
      rhythm: tempo(DOWN), levels: { triceps: 1, chest: 0.6, deltoid_anterior: 0.4 }, grips: 'r', gear: ({ frames }) => [MAT, dumbbells(b, frames, 16)],
    });
  },

  // Кисти далеко за плечами: внизу предплечья расходятся вверх и наружу
  'wide-grip-bench-press': (fig, log) => barbellPress(fig, log, {
    bench: FLAT, plates: [20, 5], rack: RACK, free: true,
    tech: { ...LYING, half: 0.43, touch: 0.115, over: 0.02, lockout: 8, wrist: -18, slant: 18 },
    rhythm: tempo(DOWN), levels: { chest: 1, triceps: 0.35, deltoid_anterior: 0.5 },
  }),

  // Ладони друг к другу, локти ближе к корпусу
  'neutral-dumbbell-press': (fig, log) => dumbbellPress(fig, log, {
    bench: FLAT, kg: 20, handle: KNURL,
    tech: { ...LYING, low: { y: 0.7, z: 0.165 }, over: 0.02, together: 0.12, turn: [80, 88], lockout: 9, wrist: -6, slant: 10 },
    rhythm: tempo(DOWN), levels: { chest: 1, triceps: 0.55, deltoid_anterior: 0.45 },
  }),

  'incline-dumbbell-fly': (fig, log) => fly(fig, log, {
    bench: INCLINE, kg: 10, handle: KNURL,
    tech: { ...SITTING, open: [84, -10], line: [0.07, 0.05], elbow: [38, 27], turn: [-5, 3], wrist: -6, slant: 14 },
    rhythm: tempo([{ id: 'up', dur: 1.7 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.3 }]),
    levels: { pectoralis_major_clavicular: 1, pectoralis_major_sternocostal: 0.55, pectoralis_major_abdominal: 0.3, deltoid_anterior: 0.5 },
  }),

  // Гантели всё время прижаты друг к другу гранями
  'hex-press': (fig, log) => {
    const kg = 16, b = flat(body(fig, 5, KNURL, log), log), r = DUMBBELL[kg][0], half = r + 0.0004;
    return press(b, log, {
      from: { u: V(-0.6, -0.1, 0.75).normalize(), m: V(0.3, 1, 0), bend: 100, twist: -20, y: 0.78 }, low: { x: half, z: 0.12, until: hexToChest(kg) }, high: { x: half, z: 0.03 },
      axis: () => Z, elbow: (h) => [elbowTo(h, V(-1, -0.45, 0.65), 60), along(h.palm, X, 4)], wrist: -6, stiff: 2, lockout: 12, rhythm: tempo(RISE), levels: { chest: 1, triceps: 0.55, deltoid_anterior: 0.4 }, grips: 'r',
      gear: ({ frames, tracks }) => {
        // гантель не поворачивается вместе с кистью: грани остаются вплотную, рукоять чуть проворачивается в ладони
        const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Z, X, Y)), o = new THREE.Quaternion(), roll = tracks.grip.map((g) => o.set(...g.slice(3)).angleTo(q) * 180 / Math.PI);
        log(`поворот рукояти в ладони: от ${Math.min(...roll).toFixed(0)} до ${Math.max(...roll).toFixed(0)}°`);
        for (const g of tracks.grip) q.toArray().forEach((v, i) => { g[3 + i] = round(v, 1e5); });
        return [{ kind: 'bench', ...FLAT, alone: true }, { kind: 'dumbbells', kg, r: KNURL, spin: round(Math.PI / 2 - Math.PI / 6) }];
      },
    });
  },

  // Гриф идёт к шее, локти — вперёд, к ногам: на полпути между жимом и французским жимом
  'jm-press': (fig, log) => press(flat(body(fig, 12), log), log, {
    from: { u: V(-0.15, 0.6, 0.75).normalize(), m: V(0, 0.4, -1), bend: 115, twist: -90, y: 0.73 }, low: { x: 0.2, z: -0.035, y: 0.735 }, high: { z: 0.045 },
    elbow: (h, u) => elbowTo(h, V(-0.3, -0.2, 1), 60), wrist: -14, stiff: 3, rhythm: tempo(RISE), track: bar, levels: { triceps: 1, chest: 0.45, deltoid_anterior: 0.4 },
    gear: ({ top }) => [{ kind: 'bench', ...FLAT }, { kind: 'rack', width: RACK.width, z: RACK.z, hook: round(top - RACK.below) }, { kind: 'barbell', plates: [15] }],
  }),

  // Локти в стороны, гантели опускаются внутренними концами к верху груди
  'tate-press': (fig, log) => {
    const kg = 10, b = flat(body(fig, 8, KNURL, log), log);
    const arm = (k) => { // open — плечо от отвеса, rise — предплечье от горизонтали внутрь
      const open = rad(lerp(57, 21, k)), u = V(-Math.sin(open), Math.cos(open), lerp(0.03, 0.05, k)).normalize();
      return { u, m: square(u, V(1, 0, lerp(0.02, 0, k))), bend: lerp(105.2, 18, k), twist: 0, wrist: 0 };
    };
    b.aim('r', arm(1));
    const pose = (k) => { blades(b, [lerp(-14, -10, k)]); elbowOnly(b, 'r', arm(k)); b.mirror('r', ['arm']); };
    const res = cycle(b, log, { rhythm: tempo(RISE), pose, levels: { triceps: 1, chest: 0.4, deltoid_anterior: 0.35 }, grips: 'r', gear: (frames) => [{ kind: 'bench', ...FLAT, alone: true }, dumbbells(b, frames, kg)] });
    for (const k of [1, 0]) { pose(k); const h = b.hand('r'); log(`${k ? 'верх' : 'низ'}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ${b.text()}`); }
    return res;
  },
};
