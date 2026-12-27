// Стойки на руках, планш, медвежья походка.
import { burpee } from './lib/handstand-burpee.mjs';
import { devilPress } from './lib/handstand-devil.mjs';
import { elbowLever, frogStand, plancheLean, tuckPlanche } from './lib/handstand-level.mjs';
import { bearCrawl, bearDrag, plankJacks, plankRow } from './lib/handstand-plank.mjs';
import { boxPress, freeStand, pikeHold, wallPress } from './lib/handstand-up.mjs';

/** Свободная кисть: пальцы чуть согнуты. */
const LOOSE = {
  index_01: { flexion: 14 }, index_02: { flexion: 18 }, index_03: { flexion: 10 }, middle_01: { flexion: 17 }, middle_02: { flexion: 20 }, middle_03: { flexion: 11 },
  ring_01: { flexion: 20 }, ring_02: { flexion: 22 }, ring_03: { flexion: 12 }, little_01: { flexion: 23 }, little_02: { flexion: 22 }, little_03: { flexion: 12 },
  thumb_01: { flexion: 4, abduction: 8, rotation: 6 }, thumb_02: { flexion: 12 }, thumb_03: { flexion: 14 },
};

export const moves = {
  'n314': wallPress,
  'n1650': boxPress,
  'n1355': freeStand,
  'n1689': pikeHold,

  'n1204': frogStand,
  'n1568': tuckPlanche,
  'n1628': plancheLean,
  'n1627': elbowLever,

  'n1336': plankJacks,
  'n1134': plankRow,
  'n889': bearCrawl,
  'n1431': bearDrag,

  'n1114': (fig, log) => burpee(fig, log, LOOSE),
  'n1115': (fig, log) => burpee(fig, log, LOOSE, { jump: true }),
  'n1373': devilPress,
};
