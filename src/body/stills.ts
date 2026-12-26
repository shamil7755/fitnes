import type { Exercise } from '../data/db';
import type { View } from './stage';

/** Упражнение только с картинкой: в списке и в окне «?», без анимации. Позы считает scripts/moves/stills.mjs, картинки рисует scripts/moves/still.mjs. */
export interface Still { id: string; alt: string; view: View }

/** Ключ — номер в каталоге. */
export const STILLS: Record<number, Still> = {
  800: { id: 'dumbbell-pullover-straight', alt: 'Человек лежит лопатками поперёк скамьи, стопы на полу, прямые руки держат одну гантель за головой', view: { az: 52, el: 18 } },
  680: { id: 'one-arm-crossover', alt: 'Человек стоит в кроссовере между двумя стойками: одна рука с рукоятью отведена в сторону, другая перед грудью', view: { az: 26, el: 12 } },
};

export const stillOf = (e: Pick<Exercise, 'catalogId'>): Still | undefined => STILLS[e.catalogId ?? -1];
export const stillPicture = (s: Still, theme: string) => `${import.meta.env.BASE_URL}stills/${s.id}-${theme}.webp`;
