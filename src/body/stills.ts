import type { Exercise } from '../data/db';
import type { View } from './stage';

/** Упражнение только с картинкой: в списке и в окне «?», без анимации. Позы считает scripts/moves/still-<пакет>.mjs, картинки рисует scripts/moves/still.mjs. */
export interface Still { alt: string; view: View; /** Имя картинки; обычно не нужно: s<номер>. */ id?: string }
/** Ключ — номер в каталоге. */
export type Stills = Record<number, Still>;

const ALL = Object.assign({}, ...Object.values(import.meta.glob<Stills>('./stills/*.ts', { eager: true, import: 'stills' }))) as Stills;
export const STILLS = Object.fromEntries(Object.entries(ALL).map(([n, s]) => [n, { ...s, id: s.id ?? `s${n}` }])) as Record<number, Still & { id: string }>;

/** То же упражнение под другим номером: картинка общая. */
export const STILL_SAME: Record<number, number> = {
  1526: 312, // Раскатка бицепса бедра на ролике
  1529: 577, // Раскатка квадрицепса на ролике
  1528: 335, // Раскатка подвздошно-большеберцового тракта на ролике
};

export const stillOf = (e: Pick<Exercise, 'catalogId'>) => { const n = e.catalogId ?? -1; return STILLS[n] ?? STILLS[STILL_SAME[n]]; };
export const stillPicture = (s: { id: string }, theme: string) => `${import.meta.env.BASE_URL}stills/${s.id}-${theme}.webp`;
