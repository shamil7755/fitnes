import type { View } from '../stage';

/** Упражнение с показом в 3D: картинка для списка, ракурсы и подписи к окну с техникой. */
export interface MoveInfo {
  id: string;
  /** Для чтения вслух: что нарисовано. */
  alt: string;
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
export type Moves = Record<string | number, MoveInfo>;

/** Сначала усилие (вверх), потом возврат. */
export const LIFT: MoveInfo['beats'] = [{ text: 'Вверх — выдох', phases: ['up', 'top'] }, { text: 'Вниз — вдох', phases: ['down', 'touch'] }];
/** Сначала опускание, потом усилие. */
export const LOWER: MoveInfo['beats'] = [{ text: 'Вниз — вдох', phases: ['down', 'touch'] }, { text: 'Вверх — выдох', phases: ['up', 'top'] }];
