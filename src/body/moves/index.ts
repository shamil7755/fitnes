// Все показы сразу — для программ из scripts/moves. Приложение их так не загружает: ему нужен список, а тексты — по одному (../shows.ts).
// Как добавить упражнение (подробно — scripts/moves/GUIDE.md):
//   1) scripts/moves/<пакет>.mjs — техника числами, снаряды и тренажёры — src/body/gear/;
//   2) node scripts/moves/bake.mjs <id> — рассчитать движение, снимки для проверки — scripts/moves/review.mjs,
//      не проходит ли тело сквозь снаряды — scripts/moves/clash.mjs;
//   3) запись в файле пакета рядом: имя списка — как у файла, новый файл подключать никуда не нужно;
//   4) node scripts/moves/pictures.mjs <id> — картинки для списка во всех темах;
//   5) node scripts/moves/levels.mjs — внести в общий список и нагрузку на мышцы.
import type { Moves } from './types';

const PACKS = import.meta.glob<Record<string, Moves>>(['./*.ts', '!./{index,same,types}.ts'], { eager: true });
export const MOVES: Moves = Object.assign({}, ...Object.entries(PACKS).map(([file, m]) => m[file.slice(2, -3)]));
