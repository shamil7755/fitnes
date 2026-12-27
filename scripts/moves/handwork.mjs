// Кисти, хват и предплечья: рычаги с грузом на одном конце, пронация и супинация, удержания, резинки, гибкий стержень, рис.
import { BENCH, HOLD, LIFTS, V, X, Y, along, breath, breathing, cm, deg, flexLap, frameOf, lerp, lever, oneArm, rad, right, tempo, turnHand } from './lib/handwork.mjs';
import { Body } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';

/** Кисть к большому пальцу поднимают сгибатель и разгибатели у лучевой кости, к мизинцу — у локтевой. */
const RADIAL = { flexor_carpi_radialis: 1, extensor_carpi_radialis_longus: 1, extensor_carpi_radialis_brevis: 1, thumb_extensors: 0.6, flexor_digitorum_superficialis: 0.5, flexor_digitorum_profundus: 0.5, brachioradialis: 0.4 };
const ULNAR = { flexor_carpi_ulnaris: 1, extensor_carpi_ulnaris: 1, flexor_digitorum_superficialis: 0.5, flexor_digitorum_profundus: 0.5 };
const FLEXORS = { flexor_carpi_radialis: 1, palmaris_longus: 1, flexor_carpi_ulnaris: 1, flexor_digitorum_superficialis: 1 };
const EXTENSORS = { extensor_carpi_radialis_longus: 1, extensor_carpi_radialis_brevis: 1, extensor_carpi_ulnaris: 1, extensor_digitorum: 1 };
/** Кисть и предплечье поворачивают: вниз — пронаторы, вверх — супинатор, а лёгкий груз всё время держат пальцы. */
const TURNERS = { pronator_teres: 1, supinator: 1, brachioradialis: 0.7, flexor_carpi_radialis: 0.6, flexor_digitorum_superficialis: 0.5, biceps: 0.3 };
/** Гибкий стержень: вниз — медленно, около трёх секунд. */
const SLOW = [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 3 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }];
const BAR = 0.0145; // радиус рукояти гантели с блинами на одном конце, м
const held = (fig, log, r, slant) => new Body(fig, { ...gripFor(fig, r, slant, log), slant });
const bell = (side, plates) => ({ kind: 'leverbell', r: BAR, side, long: 0.21, plates });

export const moves = {
  // Рука опущена, блины впереди: кисть поднимает их к большому пальцу
  'n1697': (fig, log) => lever(fig, log, { b: held(fig, log, BAR, 5), range: [32, -24], toe: -1, load: [0.05, 0.24], rhythm: tempo(LIFTS), levels: right(RADIAL), gear: () => [bell(-1, [2.5, 1.25])] }),
  // То же, но наверху стоит неподвижно
  'n1698': (fig, log) => lever(fig, log, { b: held(fig, log, BAR, 5), range: [32, -24], toe: -1, load: [0.05, 0.24], rhythm: tempo(HOLD), levels: right(RADIAL), gear: () => [bell(-1, [2.5, 1.25])] }),
  // Блины сзади: кисть поднимает их за спиной, к мизинцу. Рукоять чуть развёрнута наружу, чтобы блины проходили мимо бедра
  'n1711': (fig, log) => lever(fig, log, { b: held(fig, log, BAR, 16), arm: { fore: -0.02, palm: V(1, 0, -0.17).normalize() }, range: [-24, 32], toe: 1, load: [0.05, 0.24], rhythm: tempo(LIFTS), levels: right(ULNAR), gear: () => [bell(1, [2.5, 1.25])] }),
  // Кувалда за нижний край рукояти: головка описывает дугу перед телом
  'n1710': (fig, log) => lever(fig, log, { b: held(fig, log, 0.016, 5), range: [32, -24], toe: -1, load: [0.05, 0.6], rhythm: tempo(LIFTS), levels: right(RADIAL), gear: () => [{ kind: 'sledgehammer', r: 0.016, side: -1, long: 0.6, kg: 4 }] }),

  // Предплечье на бедре, кисть согнута до упора и стоит; потом гантель опускается и поднимается снова
  'n1701': (fig, log) => {
    const b = held(fig, log, KNURL, 10), L = oneArm(b, { up: true, wrist: [0.21, 0.025], elbow: 0.18, slope: 26, free: 11 }, log), breathe = breathing(b);
    const pose = (u, t = 0) => { breathe(breath(t)); turnHand(b, L.hand(lerp(-36, 46, u))); return { at: { r: b.hand('r').hold.clone() }, tracks: {} }; };
    return cycle(b, log, { rhythm: tempo(HOLD), pose, levels: right({ ...FLEXORS, flexor_digitorum_profundus: 1, flexor_pollicis_longus: 0.6 }), gear: (frames) => [...dumbbells(8, { only: 'r' })(b, frames), BENCH], grips: 'r', warm: false });
  },

  // Предплечье на бедре и лежит на месте, поворачивается вокруг себя: гиря висит под кулаком, в середине пути выходит вперёд
  'n1699': (fig, log) => {
    const b = held(fig, log, 0.015, 10), L = oneArm(b, { up: true, wrist: [0.205, 0.045], elbow: 0.18, slope: 22, free: 0 }, log), a = b.arm.r;
    Object.assign(a, { hand: 0, deviation: 0, fixed: undefined });
    const h0 = b.hand('r'), fore = h0.wrist.clone().sub(h0.elbow).setY(0).normalize(), top = a.supination;
    log(`ладонь вверх: ${b.text()}, рукоять к полу под ${deg(Math.asin(h0.dir.y)).toFixed(0)}°`);
    const pose = (u) => {
      const k = Math.sin(Math.PI * u);
      a.supination = lerp(-172, top, u); a.deviation = 9 * k;
      const h = b.hand('r'), across = (v) => v.clone().addScaledVector(h.dir, -v.dot(h.dir)), down = across(V(0, -1, 0)).addScaledVector(across(fore), 0.9 * k).normalize();
      return { at: { r: h.hold.clone() }, tracks: { bell: frameOf(h.hold, h.dir, down.negate()) } };
    };
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const { tracks } = pose(u), h = b.hand('r'), q = tracks.bell; log(`${u}: рукоять ${h.hold.toArray().map(cm).join(' ')}, к полу под ${deg(Math.asin(h.dir.y)).toFixed(0)}°, ладонь ${h.palm.toArray().map((v) => v.toFixed(2)).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, поворот ${q.slice(3).join(' ')}`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2 }]), pose, levels: right(TURNERS), gear: () => [{ kind: 'kettlebell', kg: 8 }, BENCH], grips: '', warm: false });
  },

  // Гибкий стержень: левая рука держит конец на месте, правая кисть разгибается и скручивает его
  'n1656': (fig, log) => flexLap(fig, log, { up: false, lap: { wrist: [0.13, 0.03], elbow: 0.185, slope: 21, press: 0.008 }, range: [36, -42], still: 0.5, share: 0.4, rhythm: tempo(SLOW), levels: right(EXTENSORS) }),
  // То же ладонями вверх: кисть сгибается
  'n1657': (fig, log) => flexLap(fig, log, { up: true, slant: 18, lap: { wrist: [0.085, 0.025], elbow: 0.125, slope: 26 }, range: [-44, 38], rhythm: tempo(SLOW), levels: right(FLEXORS) }),
};
