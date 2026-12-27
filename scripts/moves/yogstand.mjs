// Йога стоя: стойки, скрутки, балансы на одной ноге. Решения — в lib/yogstand-*.mjs, общее — lib/yogstand.mjs.
import { goddess, highLunge, humbleWarrior, reverseWarrior, swayingPalm } from './lib/yogstand-lunge.mjs';

export const moves = {
  'n100012': swayingPalm, // Качающаяся пальма (Тиряка Тадасана)
  'n100014': highLunge, // Высокий выпад (Ашта Чандрасана)
  'n100000': reverseWarrior, // Обратный воин (Випарита Вирабхадрасана)
  'n100020': humbleWarrior, // Смиренный воин (Баддха Вирабхадрасана)
  'n100006': goddess, // Поза богини (Утката Конасана)
};
