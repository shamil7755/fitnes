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
import { pushups } from './pushups';
import { presses } from './presses';
import { cablefly } from './cablefly';
import { pushdowns } from './pushdowns';
import { skulls } from './skulls';
import { freecurls } from './freecurls';
import { cablecurls } from './cablecurls';
import { trx } from './trx';
import { hangs } from './hangs';
import { muscleup } from './muscleup';
import { pulldowns } from './pulldowns';
import { rows } from './rows';
import { smith } from './smith';
import { overhead } from './overhead';
import { raises } from './raises';
import { rotators } from './rotators';
import { situps } from './situps';
import { deadbug } from './deadbug';
import { absgear } from './absgear';
import { bridges } from './bridges';
import { quadruped } from './quadruped';
import { sidelying } from './sidelying';
import { lunges2 } from './lunges2';
import { lunges3 } from './lunges3';
import { squats2 } from './squats2';
import { deads2 } from './deads2';
import { deads3 } from './deads3';
import { swings } from './swings';
import { legs2 } from './legs2';
import { posterior2 } from './posterior2';
import { calves2 } from './calves2';
import { wrists2 } from './wrists2';
import { grips } from './grips';
import { neck2 } from './neck2';
import { neck3 } from './neck3';
import { yoga2 } from './yoga2';
import { yoga3 } from './yoga3';
import { yoga4 } from './yoga4';
import { pilates3 } from './pilates3';
import { pilates4 } from './pilates4';
import { stretch3 } from './stretch3';
import { stretch4 } from './stretch4';
import { rollers } from './rollers';
import { walks } from './walks';
import { cardio3 } from './cardio3';
import { boxing } from './boxing';
import { outdoor } from './outdoor';
import { balls } from './balls';
import { plyo } from './plyo';
import { dance } from './dance';
import { sidesteps } from './sidesteps';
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
  ...pushups,
  ...presses,
  ...cablefly,
  ...pushdowns,
  ...skulls,
  ...freecurls,
  ...cablecurls,
  ...trx,
  ...hangs,
  ...muscleup,
  ...pulldowns,
  ...rows,
  ...smith,
  ...overhead,
  ...raises,
  ...rotators,
  ...situps,
  ...deadbug,
  ...absgear,
  ...bridges,
  ...quadruped,
  ...sidelying,
  ...lunges2,
  ...lunges3,
  ...squats2,
  ...deads2,
  ...deads3,
  ...swings,
  ...legs2,
  ...posterior2,
  ...calves2,
  ...wrists2,
  ...grips,
  ...neck2,
  ...neck3,
  ...yoga2,
  ...yoga3,
  ...yoga4,
  ...pilates3,
  ...pilates4,
  ...stretch3,
  ...stretch4,
  ...rollers,
  ...walks,
  ...cardio3,
  ...boxing,
  ...outdoor,
  ...balls,
  ...plyo,
  ...dance,
  ...sidesteps,
};

/** Показ упражнения: свой или — если в каталоге это то же самое под другим названием — общий. */
export const moveOf = (e: Pick<Exercise, 'name' | 'catalogId'>): MoveInfo | undefined => MOVES[e.catalogId ?? e.name] ?? MOVES[SAME[e.catalogId ?? e.name]];

/** Готовая картинка упражнения в цветах темы. */
export const movePicture = (m: MoveInfo, theme: string) => `${import.meta.env.BASE_URL}moves/${m.id}-${theme}.webp`;

/** Рассчитанное движение: у каждого упражнения свой файл, загружается при открытии окна. */
const DATA = import.meta.glob<{ default: unknown }>('./*.json');
export const loadMove = (m: MoveInfo) => DATA[`./${m.id}.json`]().then((d) => d.default as Move);
