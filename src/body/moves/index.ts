import type { Exercise } from '../../data/db';
import type { Move } from '../stage';
import { biceps } from './biceps';
import { chest } from './chest';
import { lats } from './lats';
import { triceps } from './triceps';
import type { MoveInfo, Moves } from './types';

export type { MoveInfo } from './types';

// Упражнения, у которых есть показ в 3D и картинка для списка; тексты — в файле своей группы мышц.
// Как добавить упражнение:
//   1) scripts/moves/<группа>.mjs — техника числами, снаряды и тренажёры — src/body/gear/;
//   2) node scripts/moves/bake.mjs <id> — рассчитать движение, снимки для проверки — scripts/moves/shoot.mjs,
//      не проходит ли тело сквозь снаряды — scripts/moves/clash.mjs;
//   3) запись в файле группы рядом (chest.ts, biceps.ts, …);
//   4) node scripts/moves/pictures.mjs <id> — картинки для списка во всех темах.
export const MOVES: Moves = { ...chest, ...biceps, ...triceps, ...lats };

export const moveOf = (e: Pick<Exercise, 'name' | 'catalogId'>): MoveInfo | undefined => MOVES[e.catalogId ?? e.name];

/** Готовая картинка упражнения в цветах темы. */
export const movePicture = (m: MoveInfo, theme: string) => `${import.meta.env.BASE_URL}moves/${m.id}-${theme}.webp`;

/** Рассчитанное движение: у каждого упражнения свой файл, загружается при открытии окна. */
const DATA = import.meta.glob<{ default: unknown }>('./*.json');
export const loadMove = (m: MoveInfo) => DATA[`./${m.id}.json`]().then((d) => d.default as Move);
