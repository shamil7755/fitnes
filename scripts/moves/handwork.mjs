// Кисти, хват и предплечья: рычаги с грузом на одном конце, пронация и супинация, удержания, резинки, гибкий стержень, рис.
import { LIFTS, HOLD, V, lever, right, tempo } from './lib/handwork.mjs';
import { Body } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';

/** Кисть к большому пальцу поднимают сгибатель и разгибатели у лучевой кости, к мизинцу — у локтевой. */
const RADIAL = { flexor_carpi_radialis: 1, extensor_carpi_radialis_longus: 1, extensor_carpi_radialis_brevis: 1, thumb_extensors: 0.6, flexor_digitorum_superficialis: 0.5, flexor_digitorum_profundus: 0.5, brachioradialis: 0.4 };
const ULNAR = { flexor_carpi_ulnaris: 1, extensor_carpi_ulnaris: 1, flexor_digitorum_superficialis: 0.5, flexor_digitorum_profundus: 0.5 };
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
};
