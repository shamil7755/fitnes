// Какие мышцы и насколько работают в упражнении. Точно — по его анимации (levels.json, готовит scripts/moves/levels.mjs),
// а если её нет — по группам мышц из каталога: главная целиком, остальные наполовину.
import data from './levels.json';
import { MUSCLES_3D } from './muscles3d';
import { moveOf } from './moves';
import { musclesOf } from '../data/catalog';
import type { Exercise } from '../data/db';

/** Мышца объёмной фигуры (MUSCLES_3D) → насколько работает, 0…1. */
export type Levels = Record<string, number>;
type Ex = Pick<Exercise, 'name' | 'groups' | 'catalogId'>;

const MOVES = data.moves as Record<string, string>, num = (c: number) => c - 35 - (c > 92 ? 1 : 0);
const byPart: Record<string, string[]> = {};
for (const [m, [, part]] of Object.entries(MUSCLES_3D)) (byPart[part] ??= []).push(m);
const memo = new Map<string, Levels>();

export function worksOf(e: Ex): Levels {
  const key = `${e.catalogId ?? e.name}|${e.groups.join()}`, known = memo.get(key);
  if (known) return known;
  const out: Levels = {}, code = MOVES[moveOf(e)?.id ?? ''];
  if (code) for (let i = 0; i < code.length; i += 2) out[data.muscles[num(code.charCodeAt(i))]] = num(code.charCodeAt(i + 1)) / 20;
  else e.groups.forEach((g, i) => { for (const part of musclesOf([g])) for (const m of byPart[part] ?? []) out[m] = Math.max(out[m] ?? 0, i ? 0.5 : 1); });
  memo.set(key, out);
  return out;
}

/** То же по частям плоской фигуры: chest, front_deltoids… */
export function partsOf(levels: Levels): Levels {
  const out: Levels = {};
  for (const [m, v] of Object.entries(levels)) { const p = MUSCLES_3D[m]?.[1] ?? m; out[p] = Math.max(out[p] ?? 0, v); }
  return out;
}

/** По каким мышцам считают подходы группы. Сгибатели бедра и голень спереди сюда не входят: они работают почти везде. */
export const GROUP_MUSCLES: Record<string, string[]> = {
  neck: ['sternocleidomastoid', 'scalenes', 'splenius', 'semispinalis_capitis'],
  shoulders: ['deltoid_anterior', 'deltoid_lateral', 'deltoid_posterior'],
  biceps: ['biceps_brachii_long', 'biceps_brachii_short', 'brachialis'],
  triceps: ['triceps_long', 'triceps_lateral', 'triceps_medial'],
  forearm: byPart.forearm,
  chest: ['pectoralis_major_clavicular', 'pectoralis_major_sternocostal', 'pectoralis_major_abdominal'],
  abs: ['rectus_abdominis', 'external_oblique', 'internal_oblique', 'transversus_abdominis'],
  traps: ['trapezius_upper', 'trapezius_middle', 'trapezius_lower', 'rhomboids'],
  lats: ['latissimus_dorsi', 'teres_major'],
  lowerback: ['erector_spinae', 'deep_spinal_muscles'],
  glutes: ['gluteus_maximus', 'gluteus_medius'],
  quads: ['vastus_lateralis', 'vastus_medialis', 'vastus_intermedius'],
  hams: byPart.hamstring,
  adductors: byPart.abductors,
  calves: ['gastrocnemius_medial', 'gastrocnemius_lateral', 'soleus'],
};
/** Группы мышц в том порядке, в каком их показывают. */
export const LOAD_GROUPS = ['chest', 'lats', 'shoulders', 'biceps', 'triceps', 'quads', 'hams', 'glutes', 'calves', 'abs', 'traps', 'lowerback', 'forearm', 'adductors', 'neck'];
const shares = new Map<string, Levels>();
/** Сколько подхода достаётся каждой группе мышц: работает в полную силу — целый, помогает — половина. */
export function sharesOf(e: Ex): Levels {
  const key = `${e.catalogId ?? e.name}|${e.groups.join()}`, known = shares.get(key);
  if (known) return known;
  const w = worksOf(e), out: Levels = {};
  for (const g of LOAD_GROUPS) {
    const v = e.groups[0] === g ? 1 : Math.max(0, ...GROUP_MUSCLES[g].map((m) => w[m] ?? 0));
    if (v >= 0.4) out[g] = v >= 0.7 ? 1 : 0.5;
  }
  shares.set(key, out);
  return out;
}
/** Работает ли часть фигуры (abs, gluteal…) в упражнении заметно, а не чуть-чуть. */
export const usesPart = (e: Ex, part: string) => (partsOf(worksOf(e))[part] ?? 0) >= 0.4;
