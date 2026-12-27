// Йога стоя: стойки, скрутки, балансы на одной ноге. Решения — в lib/yogstand-*.mjs, общее — lib/yogstand.mjs.
import { moonBow, revolvedMoon, standingBow, standingSplit } from './lib/yogstand-balance.mjs';
import { goddess, highLunge, humbleWarrior, reverseWarrior, swayingPalm } from './lib/yogstand-lunge.mjs';
import { revolvedAngle, revolvedChair, revolvedLunge, revolvedTriangle } from './lib/yogstand-twist.mjs';
import { boundFold, eagle } from './lib/yogstand-wrap.mjs';

export const moves = {
  'n100012': swayingPalm, // Качающаяся пальма (Тиряка Тадасана)
  'n100014': highLunge, // Высокий выпад (Ашта Чандрасана)
  'n100000': reverseWarrior, // Обратный воин (Випарита Вирабхадрасана)
  'n100020': humbleWarrior, // Смиренный воин (Баддха Вирабхадрасана)
  'n100006': goddess, // Поза богини (Утката Конасана)
  'n100002': revolvedAngle, // Перевёрнутый боковой угол (Паривритта Паршваконасана)
  'n100015': revolvedLunge, // Скручивание в низком выпаде (Паривритта Анджанейасана)
  'n100016': revolvedChair, // Скручивание в позе стула (Паривритта Уткатасана)
  'n100001': revolvedTriangle, // Перевёрнутый треугольник (Паривритта Триконасана)
  'n100013': standingBow, // Лук стоя (Дандаяманна Дханурасана)
  'n100018': moonBow, // Полумесяц с луком (Ардха Чандра Чапасана)
  'n100005': revolvedMoon, // Перевёрнутый полумесяц (Паривритта Ардха Чандрасана)
  'n100017': standingSplit, // Стоячий шпагат (Урдхва Прасарита Эка Падасана)
  'n90038': eagle, // Поза орла (Гарудасана)
  'n100019': boundFold, // Наклон в полулотосе стоя (Ардха Баддха Падмоттанасана)
};
