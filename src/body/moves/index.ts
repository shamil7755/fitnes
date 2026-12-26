import type { Exercise } from '../../data/db';
import type { Move, View } from '../stage';

// Упражнения, у которых есть показ в 3D и картинка для списка.
// Как добавить упражнение:
//   1) scripts/moves/<id>.mjs — техника числами (образец — bench-press.mjs), снаряды — src/body/gear.ts;
//   2) node scripts/moves/bake.mjs <id> — рассчитать движение, снимки для проверки — scripts/moves/shoot.mjs;
//   3) запись в MOVES ниже;
//   4) node scripts/moves/pictures.mjs <id> — картинки для списка во всех темах.

export interface MoveInfo {
  id: string;
  /** Для чтения вслух: что нарисовано. */
  alt: string;
  load: () => Promise<Move>;
  /** Ракурсы; первый — тот, что на картинке и при открытии. */
  views: { name: string; view: View }[];
  /** Ход повторения: подпись и какие отрезки движения (phases) она закрывает. */
  beats: { text: string; phases: string[] }[];
  /** Что работает: главные мышцы (на фигуре ярче) и помощники. */
  works: [string, string];
  /** Как правильно: по пункту на строку. */
  tips: string[];
}

/** Ключ — номер в каталоге, а у стартовых упражнений — название (как в POPULAR). */
export const MOVES: Record<string | number, MoveInfo> = {
  'Жим штанги лёжа': {
    id: 'bench-press',
    alt: 'Человек лежит на прямой скамье и держит штангу над грудью',
    load: () => import('./bench-press.json').then((m) => m.default as unknown as Move),
    views: [
      { name: 'Общий вид', view: { az: 44, el: 28 } },
      { name: 'Сбоку', view: { az: 90, el: 9 } },
      { name: 'Сверху', view: { az: 180, el: 66 } },
    ],
    beats: [
      { text: 'Вниз — вдох', phases: ['down', 'touch'] },
      { text: 'Вверх — выдох', phases: ['up', 'top'] },
    ],
    works: ['Грудь', 'Трицепс и передняя часть плеч'],
    tips: [
      'Лягте так, чтобы глаза были под грифом. Сведите лопатки, стопы целиком на полу.',
      'Хват шире плеч: внизу предплечья стоят отвесно, гриф лежит над запястьем.',
      'Опускайте гриф к низу груди около двух секунд. Локти — под углом около 60° к корпусу, а не в стороны.',
      'Коснитесь груди без отскока и выжмите вверх и чуть к голове. Таз не отрывайте.',
      'С тяжёлым весом жмите только со страхующим.',
    ],
  },
};

export const moveOf = (e: Pick<Exercise, 'name' | 'catalogId'>): MoveInfo | undefined => MOVES[e.catalogId ?? e.name];

/** Готовая картинка упражнения в цветах темы. */
export const movePicture = (m: MoveInfo, theme: string) => `${import.meta.env.BASE_URL}moves/${m.id}-${theme}.webp`;
