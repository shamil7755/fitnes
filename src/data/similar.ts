// Чем заменить упражнение, когда тренажёр занят: те же мышцы, известные упражнения, по возможности на другом снаряде.
import { kitFor, needs, offers, type Answers } from './builder';
import { iconGroup } from './catalog';
import type { Exercise } from './db';
import { restKind, trackOf } from './kind';
import { moveOf } from '../body/moves';
import { stillOf } from '../body/stills';
import { worksOf, type Levels } from '../body/works';

/** Насколько похожа работа мышц: 1 — точно так же, 0 — ничего общего. */
function like(a: Levels, b: Levels): number {
  let ab = 0, aa = 0, bb = 0;
  for (const [m, v] of Object.entries(a)) { aa += v * v; ab += v * (b[m] ?? 0); }
  for (const v of Object.values(b)) bb += v * v;
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}

/** Похожие упражнения, самые подходящие — первыми. a — ответы опроса «Собрать программу»: по ним знаем, какие есть снаряды. */
export function similar(all: Exercise[], e: Exercise, a: Answers, count = 24): Exercise[] {
  const gym: Answers = { ...a, where: 'gym', kit: kitFor('gym') }, mine = worksOf(e), need = JSON.stringify(needs(e)), group = iconGroup(e.groups);
  const rank = (from: Answers) => offers(all, group, from).filter((x) => x.id !== e.id && trackOf(x) === trackOf(e)).map((x, i) => {
    // Популярные — выше; на том же снаряде — ниже: он как раз и занят.
    const v = like(mine, worksOf(x)) - Math.min(i, 60) * 0.003 - (need !== '[]' && JSON.stringify(needs(x)) === need ? 0.12 : 0) - (restKind(x) === restKind(e) ? 0 : 0.12) - (moveOf(x) || stillOf(x) ? 0 : 0.15);
    return { x, v };
  }).filter((r) => r.v > 0.3).sort((p, q) => q.v - p.v).map((r) => r.x);
  const first = rank(a.where ? a : gym);
  return (first.length >= 8 || !a.where || a.where === 'gym' ? first : [...first, ...rank(gym).filter((x) => !first.includes(x))]).slice(0, count);
}
