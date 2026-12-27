// Стойки на руках, планш, медвежья походка.
import { elbowLever, frogStand, plancheLean, tuckPlanche } from './lib/handstand-level.mjs';
import { bearCrawl, bearDrag, plankJacks, plankRow } from './lib/handstand-plank.mjs';
import { boxPress, freeStand, pikeHold, wallPress } from './lib/handstand-up.mjs';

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
};
