import type { Exercise } from '../../data/db';
import type { Move } from '../stage';
import { biceps } from './biceps';
import { chest } from './chest';
import { lats } from './lats';
import { triceps } from './triceps';
import { hinge } from './hinge';
import { posterior } from './posterior';
import { traps } from './traps';
import { absfloor } from './absfloor';
import { core } from './core';
import { delts } from './delts';
import { stations } from './stations';
import { squat } from './squat';
import { lunge } from './lunge';
import { legs } from './legs';
import { calves } from './calves';
import { wrists } from './wrists';
import { neck } from './neck';
import { yoga } from './yoga';
import { asana } from './asana';
import { pilates } from './pilates';
import { pilates2 } from './pilates2';
import { stretch } from './stretch';
import { stretch2 } from './stretch2';
import { cardio } from './cardio';
import { cardio2 } from './cardio2';
import { curls } from './curls';
import { thighs } from './thighs';
import { jumps } from './jumps';
import { flow } from './flow';
import { ellipse } from './ellipse';
import { kick } from './kick';
import { bands } from './bands';
import { SAME } from './same';
import type { MoveInfo, Moves } from './types';

export type { MoveInfo } from './types';

// Упражнения, у которых есть показ в 3D и картинка для списка; тексты — в файле своей группы мышц.
// Как добавить упражнение (подробно — scripts/moves/GUIDE.md):
//   1) scripts/moves/<группа>.mjs — техника числами, снаряды и тренажёры — src/body/gear/;
//   2) node scripts/moves/bake.mjs <id> — рассчитать движение, снимки для проверки — scripts/moves/shoot.mjs,
//      не проходит ли тело сквозь снаряды — scripts/moves/clash.mjs;
//   3) запись в файле группы рядом (chest.ts, biceps.ts, …);
//   4) node scripts/moves/pictures.mjs <id> — картинки для списка во всех темах.
export const MOVES: Moves = {
  ...chest,
  ...biceps,
  ...triceps,
  ...lats,
  ...hinge,
  ...posterior,
  ...traps,
  ...absfloor,
  ...core,
  ...delts,
  ...stations,
  ...squat,
  ...lunge,
  ...legs,
  ...calves,
  ...wrists,
  ...neck,
  ...yoga,
  ...asana,
  ...pilates,
  ...pilates2,
  ...stretch,
  ...stretch2,
  ...cardio,
  ...cardio2,
  ...curls,
  ...thighs,
  ...jumps,
  ...flow,
  ...ellipse,
  ...kick,
  ...bands,
};

/** Показ упражнения: свой или — если в каталоге это то же самое под другим названием — общий. */
export const moveOf = (e: Pick<Exercise, 'name' | 'catalogId'>): MoveInfo | undefined => MOVES[e.catalogId ?? e.name] ?? MOVES[SAME[e.catalogId ?? e.name]];

/** Готовая картинка упражнения в цветах темы. */
export const movePicture = (m: MoveInfo, theme: string) => `${import.meta.env.BASE_URL}moves/${m.id}-${theme}.webp`;

/** Рассчитанное движение: у каждого упражнения свой файл, загружается при открытии окна. */
const DATA = import.meta.glob<{ default: unknown }>('./*.json');
export const loadMove = (m: MoveInfo) => DATA[`./${m.id}.json`]().then((d) => d.default as Move);
