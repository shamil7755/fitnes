// В зале часто нет сети. Поэтому картинки и анимации своих упражнений (из программ и недавних) скачиваются заранее,
// пока сеть есть: хранит их sw.js, и повторно они не скачиваются.
import { db } from './data/db';
import { GROUPS } from './data/catalog';
import { getSettings } from './data/settings';
import { groupLink } from './body/MusclePicture';
import { loadMove, moveOf, movePicture } from './body/shows';
import { stillOf, stillPicture } from './body/stills';

const MANY = 80;

async function warm() {
  const slow = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (!navigator.onLine || slow || !navigator.serviceWorker?.controller) return;
  const { theme } = getSettings(), [items, sets] = await Promise.all([db.dayItems.toArray(), db.sets.orderBy('date').reverse().limit(400).toArray()]);
  const ids = [...new Set([...items.map((x) => x.exerciseId), ...sets.map((x) => x.exerciseId)])].slice(0, MANY);
  const mine = (await db.exercises.bulkGet(ids)).filter((e) => !!e), moves = mine.flatMap((e) => moveOf(e) ?? []);
  const links = [...['all', ...GROUPS.map((g) => g.id)].flatMap((id) => [groupLink(id, theme, true), groupLink(id, theme)]), ...moves.map((m) => movePicture(m, theme)), ...mine.flatMap((e) => { const s = !moveOf(e) && stillOf(e); return s ? stillPicture(s, theme) : []; })];
  if (moves.length) links.unshift(`${import.meta.env.BASE_URL}models/body-rig.glb`);
  // По очереди и не спеша: сеть нужнее тому, что человек делает сейчас.
  for (const link of new Set(links)) await fetch(link).catch(() => {});
  for (const m of new Set(moves)) await loadMove(m).catch(() => {});
}

/** Через полминуты после запуска, когда всё уже нарисовано. */
export const warmLater = () => { setTimeout(() => void warm().catch(() => {}), 30000); };
