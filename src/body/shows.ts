// Показы упражнений в 3D. При запуске нужно только знать, у кого он есть: это маленький список list.json (номер → показ, по файлам),
// его пересобирает scripts/moves/levels.mjs. Подписи и советы — в moves/<пакет>.ts, движение — в moves/<id>.json:
// их загружает открытая карточка. Тексты хранятся вместе с программой (scripts/offline.mjs) и без интернета тоже есть.
import type { Exercise } from '../data/db';
import list from './list.json';
import { SAME } from './moves/same';
import type { MoveInfo, Moves } from './moves/types';
import type { Move } from './stage';

export type { MoveInfo } from './moves/types';
/** Показ: имя картинок и движения, ключ в своём файле с текстами и сам файл. */
export interface Show { id: string; key: string; pack: string }

const SHOWS = new Map<string | number, Show>();
for (const [pack, own] of Object.entries(list as Record<string, Record<string, string>>)) for (const [key, id] of Object.entries(own)) SHOWS.set(key, { id, key, pack });

/** Показ упражнения: свой или — если в каталоге это то же самое под другим названием — общий. */
export const moveOf = (e: Pick<Exercise, 'name' | 'catalogId'>): Show | undefined => {
  const key = String(e.catalogId ?? e.name);
  return SHOWS.get(key) ?? SHOWS.get(String(SAME[key]));
};

/** Готовая картинка упражнения в цветах темы. */
export const movePicture = (m: Pick<Show, 'id'>, theme: string) => `${import.meta.env.BASE_URL}moves/${m.id}-${theme}.webp`;

const TEXTS = import.meta.glob<Record<string, Moves>>(['./moves/*.ts', '!./moves/{index,same,types}.ts']);
const read = new Map<Show, MoveInfo>();
/** Подписи и советы, если они уже загружены. */
export const infoNow = (m?: Show) => m && read.get(m);
export const loadInfo = async (m: Show): Promise<MoveInfo> => {
  const info = read.get(m) ?? (await TEXTS[`./moves/${m.pack}.ts`]())[m.pack][m.key];
  read.set(m, info);
  return info;
};

/** Рассчитанное движение. */
export const loadMove = async (m: Show) => (await (await import('./motions')).MOTIONS[`./moves/${m.id}.json`]()).default as Move;
