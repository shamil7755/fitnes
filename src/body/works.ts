// Какие мышцы и насколько работают в упражнении. Кто главный, а кто помогает, записано для каждого силового упражнения каталога
// (roles.json, сверено по технике, собирает scripts/moves/roles.mjs): по этому считают подходы, вес и проценты. Подробнее, по отдельным
// мышцам фигуры, — по анимации (levels.json, готовит scripts/moves/levels.mjs), а если её нет — тоже по ролям.
import data from './levels.json';
import table from './roles.json';
import { MUSCLES_3D } from './muscles3d';
import { moveOf } from './shows';
import { GROUPS, musclesOf } from '../data/catalog';
import type { Exercise } from '../data/db';

/** Мышца объёмной фигуры (MUSCLES_3D) или группа → насколько работает, 0…1. */
export type Levels = Record<string, number>;
type Ex = Pick<Exercise, 'name' | 'groups' | 'catalogId'>;

const MOVES = data.moves as Record<string, string>, num = (c: number) => c - 35 - (c > 92 ? 1 : 0);
const byPart: Record<string, string[]> = {};
for (const [m, [, part]] of Object.entries(MUSCLES_3D)) (byPart[part] ??= []).push(m);
const memo = new Map<string, Levels>(), keyOf = (e: Ex) => `${e.catalogId ?? e.name}|${e.groups.join()}`;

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

/** Коэффициенты: главная мышца — целый подход, помогающая — половина. */
const MAIN = 1, HELP = 0.5;
/** Упражнение (номер в каталоге, у стартовых — название) → роли групп; null — не силовое, хотя и стоит среди силовых. */
const ROLES = new Map<number | string, Levels | null>();
for (const [role, ids] of Object.entries(table as Record<string, (number | string)[]>)) {
  const [main, help] = role.split('|').map((x) => x.split(',').filter(Boolean));
  const roles = role === '-' ? null : Object.fromEntries([...main.map((g) => [g, MAIN]), ...help.map((g) => [g, HELP])]);
  for (const id of ids) ROLES.set(id, roles);
}
const roleOf = (e: Ex) => ROLES.get(e.catalogId ?? e.name);
/** Разделы, где мышцы работают, но подход не силовой: ростом его не измеряют. */
export const SOFT = ['stretch', 'mobility', 'yoga', 'cardio', 'endurance', 'athletics', 'martial', 'dance', 'games', 'pelvic'];
export const isStrength = (e: Ex) => { const r = roleOf(e); return r === undefined ? !SOFT.includes(e.groups[0]) : r !== null; };

/** Роли по списку мышц — для своих упражнений и несиловых: первая мышца главная, остальные помогают. */
function listed(e: Ex): Levels {
  const own = [...new Set(e.groups.map((g) => ({ obliques: 'abs', abductors: 'glutes' })[g] ?? g))].filter((g) => LOAD_GROUPS.includes(g));
  if (own.length) return Object.fromEntries(own.map((g, i) => [g, i ? HELP : MAIN]));
  const parts = musclesOf(e.groups.slice(0, 1));
  return Object.fromEntries(GROUPS.filter((g) => LOAD_GROUPS.includes(g.id) && g.muscles.some((p) => parts.includes(p))).map((g) => [g.id, HELP]));
}

/** Насколько работает каждая мышца фигуры: для подсветки и для «Чем заменить». */
export function worksOf(e: Ex): Levels {
  const key = keyOf(e), known = memo.get(key);
  if (known) return known;
  const out: Levels = {}, code = MOVES[moveOf(e)?.id ?? ''], role = roleOf(e) ?? (code ? null : listed(e));
  if (code) for (let i = 0; i < code.length; i += 2) out[data.muscles[num(code.charCodeAt(i))]] = num(code.charCodeAt(i + 1)) / 20;
  // Анимация знает подробности, но кто главный, решают роли: иначе фигура и числа говорили бы разное.
  if (role) for (const g of LOAD_GROUPS) {
    const list = GROUP_MUSCLES[g], v = role[g] ?? 0, top = Math.max(0, ...list.map((m) => out[m] ?? 0));
    if (v && top < (v === MAIN ? 0.7 : 0.4)) for (const m of list) out[m] = top ? Math.min(1, ((out[m] ?? 0) / top) * v) : v;
    if (!v && top >= 0.4) for (const m of list) if (out[m]) out[m] *= 0.35 / top;
  }
  memo.set(key, out);
  return out;
}

const roles = new Map<string, Levels>();
/** Роли групп мышц в любом упражнении, и в силовом, и нет: 1 — главная, 0,5 — помогает. */
export function rolesOf(e: Ex): Levels {
  const key = keyOf(e), known = roles.get(key);
  if (known) return known;
  let out = roleOf(e) ?? undefined;
  if (!out && MOVES[moveOf(e)?.id ?? '']) {
    const w = worksOf(e);
    out = Object.fromEntries(LOAD_GROUPS.map((g) => [g, Math.max(0, ...GROUP_MUSCLES[g].map((m) => w[m] ?? 0))] as const).filter(([, v]) => v >= 0.4).map(([g, v]) => [g, v >= 0.7 ? MAIN : HELP]));
  }
  out ??= listed(e);
  roles.set(key, out);
  return out;
}
const NONE: Levels = {};
/** Сколько подхода достаётся каждой группе мышц: главной — целый, помогающей — половина. Растяжка, йога, кардио и игры подходов не дают. */
export const sharesOf = (e: Ex): Levels => (isStrength(e) ? rolesOf(e) : NONE);
/** Работает ли часть фигуры (abs, gluteal…) в упражнении заметно, а не чуть-чуть. */
export const usesPart = (e: Ex, part: string) => (partsOf(worksOf(e))[part] ?? 0) >= 0.4;
const partShares = new Map<string, number>();
/** Сколько подхода достаётся части фигуры. Спереди и сзади у плеч разное: жим лёжа — только передней дельте. */
export function shareOf(e: Ex, part: string): number {
  const key = `${part}|${keyOf(e)}`, known = partShares.get(key);
  if (known !== undefined) return known;
  const group = GROUPS.find((g) => LOAD_GROUPS.includes(g.id) && g.muscles.includes(part)), v = group ? (sharesOf(e)[group.id] ?? 0) : 0;
  const out = v && (usesPart(e, part) || !group!.muscles.some((p) => usesPart(e, p))) ? v : 0;
  partShares.set(key, out);
  return out;
}
