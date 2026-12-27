// «Собрать программу»: ответы опроса → подходящие упражнения по популярности → дни программы.
import { isStrength } from '../body/works';
import { useSyncExternalStore } from 'react';
import { iconGroup } from './catalog';
import type { Exercise } from './db';
import { addPlan, type Plan } from './plans';
import { trackOf } from './kind';
import { POPULAR } from './popular';
import { some } from './say';
import { TWINS } from './twins';
import { known } from './known';

// ── Ответы ──

export type Where = 'gym' | 'home' | 'street';
export type Goal = 'mass' | 'power' | 'endure' | 'slim' | 'keep' | 'yoga' | 'pilates' | 'stretch';
export interface Answers {
  where?: Where;
  kit: string[];
  goal?: Goal;
  who?: 'man' | 'woman' | 'any';
  level?: 'novice' | 'middle' | 'pro';
  /** Что выбрали: всё тело, верх, низ или свой набор мышц. */
  part?: 'all' | 'top' | 'low' | 'own';
  muscles: string[];
  accent: string[];
  days: number;
  /** Упражнений на мышцу за тренировку; если minutes — считаем сами из времени. */
  per: number;
  minutes?: number;
  sets: number;
  /** Повторений в подходе, если человек вписал своё число; нет — подскажем для каждого упражнения. */
  reps?: number;
  /** Отмеченные упражнения по мышцам — номера в базе. */
  picks: Record<string, number[]>;
}

const EMPTY: Answers = { kit: [], muscles: [], accent: [], days: 1, per: 1, sets: 3, picks: {} };
const KEY = 'fitnes.builder', ls = new Set<() => void>();
/** Ответы хранятся на телефоне: закрыли приложение посреди опроса — начинать заново не придётся. */
let st: Answers = (() => { try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return EMPTY; } })();
export const useAnswers = () => useSyncExternalStore((l) => (ls.add(l), () => ls.delete(l)), () => st);
export function answer(p: Partial<Answers>) {
  st = { ...st, ...p };
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* хранилище недоступно */ }
  ls.forEach((l) => l());
}
/** Сколько подходов советуем: на первых тренировках хватает двух, дальше больше. */
export const LEVELS = [
  { id: 'novice', name: 'Начинающий', about: 'Первые месяцы или долгий перерыв', sets: 2, hint: '2' },
  { id: 'middle', name: 'Средний', about: 'Занимаюсь от полугода', sets: 3, hint: '3–4' },
  { id: 'pro', name: 'Продвинутый', about: 'Занимаюсь регулярно больше двух лет', sets: 5, hint: '5' },
] as const;
/** Сколько повторений советуем под цель; mid — если выбрать одним нажатием. */
export const REPS = [
  { goal: 'power', name: 'Сила', hint: '4–6', mid: 5 },
  { goal: 'mass', name: 'Масса', hint: '8–12', mid: 10 },
  { goal: 'endure', name: 'Выносливость', hint: '15–20', mid: 18 },
] as const;
export const restart = () => answer({ ...EMPTY, where: undefined, goal: undefined, who: undefined, level: undefined, reps: undefined, part: undefined, minutes: undefined });

// ── Снаряды ──

export interface Thing { id: string; name: string }
export interface Shelf { title: string; hint?: string; at: Where[]; things: Thing[] }
export const KIT: Shelf[] = [
  { title: 'Свободные веса и опоры', at: ['gym'], things: [
    { id: 'barbell', name: 'Штанга' }, { id: 'dumbbells', name: 'Гантели' }, { id: 'kettlebell', name: 'Гири' }, { id: 'bench', name: 'Скамья с наклоном' }, { id: 'scott', name: 'Скамья Скотта' }, { id: 'bar', name: 'Турник' }, { id: 'dips', name: 'Брусья' }, { id: 'hyper', name: 'Скамья для гиперэкстензии' }] },
  { title: 'Тренажёры для ног', at: ['gym'], things: [
    { id: 'smith', name: 'Машина Смита' }, { id: 'legpress', name: 'Жим ногами' }, { id: 'hack', name: 'Гакк-машина' }, { id: 'legext', name: 'Разгибание ног' }, { id: 'legcurl', name: 'Сгибание ног' }, { id: 'thigh', name: 'Сведение и разведение ног' }, { id: 'glute', name: 'Отведение ноги назад' }, { id: 'calf', name: 'Тренажёр для икр' }] },
  { title: 'Тренажёры для верха', at: ['gym'], things: [
    { id: 'cable', name: 'Блоки, кроссовер' }, { id: 'hammer', name: 'Хаммеры: жимы и тяги' }, { id: 'peck', name: '«Бабочка»' }, { id: 'tbar', name: 'Тяга Т-грифа' }, { id: 'gravitron', name: 'Гравитрон' }, { id: 'other', name: 'Тренажёры для пресса и рук' }] },
  { title: 'Снаряды', at: ['home', 'street'], things: [
    { id: 'dumbbells', name: 'Гантели' }, { id: 'barbell', name: 'Штанга' }, { id: 'kettlebell', name: 'Гиря' }, { id: 'bar', name: 'Турник' }, { id: 'dips', name: 'Брусья' }, { id: 'bench', name: 'Скамья' }, { id: 'cable', name: 'Тренажёр с блоками' }] },
  { title: 'Резинки и мелочи', at: ['gym', 'home', 'street'], things: [
    { id: 'band', name: 'Резиновая лента или петля' }, { id: 'mini', name: 'Фитнес-резинка на ноги' }, { id: 'tube', name: 'Эспандер с ручками' }, { id: 'grip', name: 'Кистевой эспандер' }, { id: 'trx', name: 'Петли TRX или кольца' }, { id: 'cuffs', name: 'Утяжелители на ноги' }, { id: 'ball', name: 'Фитбол' }, { id: 'roller', name: 'Ролик для пресса' }] },
  { title: 'Чем заменить вес', hint: 'Бутылки с водой заменят лёгкие гантели, рюкзак с книгами — вес для ног и спины.', at: ['home', 'street'], things: [{ id: 'bottles', name: 'Бутылки с водой' }, { id: 'backpack', name: 'Рюкзак' }] },
  { title: 'Мебель', hint: 'Отмечайте только то, что стоит прочно и не скользит.', at: ['home'], things: [{ id: 'chair', name: 'Стул' }, { id: 'armchair', name: 'Кресло' }, { id: 'sofa', name: 'Диван или кровать' }, { id: 'table', name: 'Крепкий стол' }, { id: 'door', name: 'Дверь' }, { id: 'step', name: 'Ступенька, порог' }] },
  { title: 'Чтобы лечь на пол', at: ['home', 'street'], things: [{ id: 'mat', name: 'Коврик' }, { id: 'mattress', name: 'Матрас' }] },
];
/** В зале обычно есть почти всё: отмечено заранее, человек снимает лишнее. */
export const kitFor = (w: Where) => (w === 'gym' ? KIT.filter((k) => k.at.includes('gym')).flatMap((k) => k.things.map((t) => t.id)).filter((x) => x !== 'grip' && x !== 'cuffs') : []);
/** Какой именно тренажёр нужен: по названию упражнения. */
const MACHINES: [RegExp, string][] = [
  [/смит/, 'smith'], [/гравитрон/, 'gravitron'], [/гакк/, 'hack'], [/жим[ае]?м? (одной )?ног|жим носками/, 'legpress'], [/скотта/, 'scott'], [/т-грифа/, 'tbar'], [/гиперэкст|\(ghr\)/, 'hyper'], [/бабочк/, 'peck'],
  [/сведение б|разведение ног|приведение|отведение бедра/, 'thigh'], [/отведение ног|глют-драйв|ягодичн/, 'glute'], [/носк|для икр/, 'calf'], [/разгибани[ея] (одной )?ног/, 'legext'], [/сгибани[ея] (одной )?ног/, 'legcurl'],
  [/рычажн|жим|тяга|пуловер|разведени|шраги|присед|разгибание спины/, 'hammer'],
];
const machine = (n: string) => MACHINES.find(([r]) => r.test(n))?.[1] ?? 'other';
const THING = new Map([...KIT].reverse().flatMap((k) => k.things).map((t) => [t.id, t.name]));

const SEAT = ['bench', 'chair', 'sofa', 'armchair'], RAISED = ['bench', 'chair', 'sofa', 'step'];
/** Рюкзак годится там, где вес держат у груди, на спине или в опущенных руках. */
const PACK = /присед|выпад|тяга (гантел|двух)|румын|станов|хип-траст|мост|носк|шраг|зашаг/;
/** Что нужно для упражнения: каждая строка — одно требование, в ней — что подойдёт. 'gym' есть только в зале. */
const OWN: Record<number, string[][]> = {
  357: [['bar', 'table', 'trx']], 100728: [['bar', 'table']], 100693: [['bar', 'table'], RAISED], 1078: [['sofa', 'bench']], 276: [['sofa', 'bench']], 1279: [['bench']], 1416: [['hammer']], 1084: [['smith'], ['bench']],
  1412: [['dumbbells', 'backpack'], ['bench', 'sofa']], 1565: [['bench', 'sofa']], 1345: [['dumbbells', 'backpack']], 1510: [], 817: [['barbell']], 1019: [], 1427: [], 974: [['legcurl']], 333: [['hyper', 'bench']],
  1677: [['legpress']], 1176: [['other']], 1335: [['hyper']], 332: [['hyper']], 976: [['legpress']], 890: [['legext']], 1263: [['hammer']], 948: [['grip']], 1362: [['glute']], 1284: [['other']], 1459: [['hammer']], 910: [['hack']], 1068: [['dumbbells']], 1155: [['bar']], 995: [], 1061: [], 1250: [], 100415: [], 917: [], 547: [], 1277: [],
  177: [['dumbbells']], 1211: [['bar']], 1474: [['bar']], 920: [['bar']], 100694: [RAISED], 1640: [['chair', 'table', 'bench', 'sofa']], 1028: [['dumbbells', 'bottles']], 1100: [['gym']], 1024: [], 983: [], 1687: [], 926: [SEAT],
};
// Сверено с описаниями и рисунками: подпись «свой вес» или «гантели» в каталоге бывает неполной.
const DB = ['dumbbells', 'bottles'], ANCHOR = ['door', 'table', 'sofa', 'bar'], HOLD_ON = ['chair', 'table', 'sofa', 'bench', 'door'];
Object.assign(OWN, {
  1237: [['legcurl']], 1361: [['hack']], 1469: [['legpress']], 279: [['bench', 'sofa']], 999: [['barbell']], 1007: [['gym']], 328: [['band'], ['gym']],
  1251: [DB, ['bench']], 447: [DB, ['bench']], 819: [DB, ['bench']], 1240: [DB, ['bench']], 338: [DB, ['bench']], 73: [['band', 'tube'], ['bench']],
  365: [['barbell'], ['bench']], 1369: [['barbell'], ['bench']], 23: [['barbell'], ['bench']], 105: [['barbell'], SEAT], 733: [['barbell'], ['bench']], 448: [['barbell'], ['bench']], 449: [['barbell'], ['bench']],
  25: [DB, SEAT], 181: [DB, SEAT], 1248: [DB, SEAT], 488: [[...DB, 'backpack'], [...SEAT, 'table']], 1443: [[...DB, 'backpack'], [...SEAT, 'table']], 650: [SEAT],
  1675: [['dips']], 395: [['dips']], 100725: [['bench']], 100724: [['bench']], 1673: [['barbell', 'dumbbells'], ['bench']], 1619: [['band', 'tube'], ANCHOR], 1694: [HOLD_ON], 40: [['band', 'tube'], ['bench']], 561: [['barbell'], ['bench']], 234: [DB, ['bench', 'sofa']], 684: [['gym']],
  1258: [['step', 'bench']], 483: [RAISED], 203: [RAISED], 854: [SEAT, ['barbell', 'dumbbells', 'backpack']], 100492: [['mini', 'band'], HOLD_ON], 37: [['band', 'tube'], ANCHOR], 30: [['band', 'tube'], ANCHOR],
  118: [['cable'], ['bench']], 705: [['smith'], ['bench']], 711: [['smith'], ['bench']], 708: [['smith'], ['bench']], 1159: [['cable'], SEAT], 133: [['cable'], SEAT], 659: [['cable'], SEAT], 129: [['cable'], SEAT],
  784: [DB, HOLD_ON], 509: [DB, HOLD_ON], 1452: [DB, HOLD_ON], 1594: [SEAT], 1665: [SEAT], 1595: [RAISED], 399: [['cable'], ['bench']], 121: [['cable'], ['bench']], 728: [['band', 'tube'], ['bench', 'door', 'table', 'sofa', 'bar']], 1702: [['bar'], ['bench', 'chair', 'step']], 1356: [['barbell'], SEAT], 595: [DB, ['bench']], 1644: [RAISED], 130: [['cable'], SEAT], 1705: [['cable'], SEAT], 443: [['cable'], ['bench']], 110: [['cable'], ['bench']], 1573: [['cable'], SEAT], 858: [[...DB, 'barbell', 'backpack'], HOLD_ON], 1052: [['cable'], SEAT], 632: [['cable'], SEAT], 480: [['cable'], RAISED], 1630: [SEAT], 624: [['band', 'tube'], SEAT, ANCHOR], 100695: [HOLD_ON], 416: [HOLD_ON], 326: [['band', 'tube'], ANCHOR], 38: [['band', 'tube'], ANCHOR], 1207: [['band', 'tube'], ANCHOR], 100493: [['mini', 'band'], ANCHOR], 1289: [['band', 'tube'], ANCHOR], 100494: [['cuffs'], SEAT], 100719: [['mini', 'band'], SEAT],
  729: [['barbell'], RAISED, ['band']],
} satisfies typeof OWN);
const memo = new Map<string, string[][]>();
export function needs(e: Exercise): string[][] {
  if (e.custom) return [];
  if (e.catalogId !== undefined && OWN[e.catalogId]) return OWN[e.catalogId];
  const key = e.name + e.equipment, had = memo.get(key);
  if (had) return had;
  const n = e.name.toLowerCase().replace(/ё/g, 'е'), out: string[][] = [], add = (...x: string[]) => { out.push(x); }, light = ['dumbbells', 'bottles', ...(PACK.test(n) ? ['backpack'] : [])];
  let weight = false;
  for (const k of e.equipment.toLowerCase().replace(/ё/g, 'е').split(', ')) {
    if (/^(свой вес|коврик|без снаряда|стена|полотенце|палка|гимнастическая палка|мат|слайдеры|)$/.test(k)) continue;
    if (k === 'машина смита') add('smith'); else if (/^(петли|кольца)/.test(k)) add('trx'); else if (k === 'римский стул') add('hyper'); else if (/^гравитрон/.test(k)) add('gravitron'); else if (k === 'кистевой эспандер') add('grip'); else if (k === 'пояс с грузом') add('barbell', 'dumbbells', 'backpack');
    else if (/гантел/.test(k)) { add(...light); weight = true; } else if (/^штанга$|ez-гриф|блин/.test(k)) { add('barbell'); weight = true; } else if (k === 'гиря') add('kettlebell');
    else if (k === 'резинка') add('mini', 'band'); else if (k === 'резина') { if (/петл/.test(n)) add('band', 'mini'); else add('band', 'tube'); } else if (k === 'утяжелители') add('cuffs'); else if (k === 'турник') add('bar'); else if (k === 'брусья') add('dips');
    else if (k === 'наклонная скамья') add('bench'); else if (k === 'скамья') add(...SEAT); else if (k === 'фитбол') add('ball'); else if (k === 'ролик для пресса') add('roller');
    else if (k === 'стул') add('chair'); else if (k === 'стол') add('table'); else if (k === 'опора') add('chair', 'table', 'sofa'); else if (k === 'дверной проем') add('door'); else if (k === 'степ-платформа') add(...RAISED); else if (k === 'рюкзак') add('backpack');
    else if (k === 'блок') add('cable'); else if (k === 'тренажер') add(machine(n)); else add('gym');
  }
  if (/кроссовер|блоке|блока/.test(n)) add('cable');
  else if (/тренажер|гравитрон|гакк|смит|машине|глют-драйв|т-грифа|скотта|жим ногами/.test(n)) add(machine(n));
  if (/трэп-гриф|йок|саней|покрышк|канат|атласа|медбол|упряж|белт|ролл для|камни|мячом|боевые/.test(n)) add('gym');
  if (/скотта/.test(n)) add('scott');
  else if (/наклонной скамье|головой вниз/.test(n)) add('bench');
  else if (weight && /лежа|пуловер|разводка гантелей$/.test(n) && !/на полу|на боку|шеи/.test(n)) add('bench');
  else if (weight && /сидя/.test(n)) add(...SEAT);
  else if (/скамь|от стула|болгарск/.test(n)) add(...SEAT);
  if (/хип-траст/.test(n)) add('bench', 'sofa');
  if (/возвышени|подставк|платформ|ступеньк|плинт|ящик/.test(n)) add(...RAISED);
  if (/подтягивания(?! коленей| ног)|в висе|перекладин|турник|вис$|-левер/.test(n) && !/австралийские/.test(n)) add('bar');
  if (/брусь|капитанск|в упоре на предплечьях/.test(n)) add('dips');
  if (/петлях|trx|кольцах/.test(n) && !/резинов/.test(n)) add('trx');
  if (/ блин|штанг/.test(n) && !weight) add('barbell');
  if (/гантел/.test(n) && !weight) add(...light);
  if (/рюкзак/.test(n)) add('backpack');
  if (/перевернутом висе/.test(n)) add('bar');
  if (/сани|санями|цеп[яе]|кувалд|фингерборд|слопер|flexbar|флексбар|рисом|партнер|борд|толстым гриф|мешк|кегов|рикша|ведр|по ступеням|цирков|весла/.test(n)) add('gym');
  // Снаряд в каталоге не указан и из названия не ясен — вне зала не предлагаем.
  if (!e.equipment && !out.length) add('gym');
  if (/\sгир(ь|я|и|е)/.test(n)) add('kettlebell');
  if (/эспандер|резин|с лентой/.test(n) && !out.some((x) => x.includes('band'))) add('band', 'tube');
  if (/фитбол|на мяче/.test(n)) add('ball');
  if (/дверн/.test(n)) add('door');
  if (/с отягощением|с весом$/.test(n)) add('barbell', 'dumbbells', 'backpack');
  const list = [...new Map(out.map((x) => [x.join(), x])).values()];
  memo.set(key, list);
  return list;
}
/** Чего не хватает, словами: «Гантели» или «Скамья». Пусто — упражнение подходит. */
export function lacks(e: Exercise, a: Answers): string[] {
  const have = new Set([...a.kit, ...(a.where === 'gym' ? ['chair', 'step', 'table', 'mat', 'door', 'gym'] : a.where === 'street' ? ['step'] : [])]);
  return needs(e).filter((x) => !x.some((t) => have.has(t))).map((x) => THING.get(x[0]) ?? 'Особый снаряд');
}
/** Чем заменяют гантели, если их нет. */
export function instead(e: Exercise, a: Answers): string {
  if (a.where === 'gym' || a.kit.includes('dumbbells')) return '';
  const row = needs(e).find((x) => x[0] === 'dumbbells');
  if (!row) return '';
  if (row.includes('backpack') && a.kit.includes('backpack')) return 'с рюкзаком вместо гантелей';
  return row.includes('bottles') && a.kit.includes('bottles') ? 'с бутылками вместо гантелей' : '';
}

// ── Упражнения по популярности ──

/** Мышцы в том порядке, в каком о них спрашивают и в каком они идут в тренировке. */
export const MUSCLES: { id: string; name: string; low?: boolean; /** Входит во «Всё тело», «Верх» и «Низ». */ main?: boolean }[] = [
  { id: 'quads', name: 'Квадрицепс', low: true, main: true }, { id: 'hams', name: 'Бицепс бедра', low: true, main: true }, { id: 'glutes', name: 'Ягодицы', low: true }, { id: 'adductors', name: 'Бёдра внутри', low: true }, { id: 'calves', name: 'Икры', low: true, main: true },
  { id: 'lats', name: 'Спина', main: true }, { id: 'chest', name: 'Грудь', main: true }, { id: 'shoulders', name: 'Плечи', main: true }, { id: 'biceps', name: 'Бицепс', main: true }, { id: 'triceps', name: 'Трицепс', main: true },
  { id: 'traps', name: 'Трапеция' }, { id: 'lowerback', name: 'Поясница' }, { id: 'forearm', name: 'Предплечья' }, { id: 'abs', name: 'Пресс', main: true }, { id: 'neck', name: 'Шея' },
];
const STYLE: Record<string, string> = { yoga: 'Йога', pilates: 'Пилатес', stretch: 'Растяжка' };
export const muscleName = (id: string) => MUSCLES.find((m) => m.id === id)?.name ?? STYLE[id] ?? '';
/** «Упражнения на …» */
export const onMuscle = (id: string) => ({ quads: 'квадрицепс', hams: 'бицепс бедра', glutes: 'ягодицы', adductors: 'внутреннюю и внешнюю сторону бедра', calves: 'икры', lats: 'спину', chest: 'грудь', shoulders: 'плечи', biceps: 'бицепс', triceps: 'трицепс', traps: 'трапецию', lowerback: 'поясницу', forearm: 'предплечья', abs: 'пресс', neck: 'шею' })[id] ?? '';
export const styled = (g?: Goal) => g === 'yoga' || g === 'pilates' || g === 'stretch';
export const preset = (part: Answers['part'], who: Answers['who']) => MUSCLES.filter((m) => (m.main || (m.id === 'glutes' && who === 'woman')) && (part === 'all' || (part === 'low' ? m.low : !m.low))).map((m) => m.id);
/** О каких мышцах спрашивать упражнения. */
export const asked = (a: Answers) => (styled(a.goal) ? [a.goal as string] : MUSCLES.filter((m) => a.muscles.includes(m.id)).map((m) => m.id));

/** Популярное вне зала, где нет стойки со штангой и блоков. Порядок — от самых распространённых. */
const HOME: Record<string, (number | string)[]> = {
  quads: [94, 1116, 1106, 247, 230, 928, 1109, 739, 240, 1047, 303, 1065, 283, 1108, 1277, 548, 1104, 249, 1183, 100694, 1640, 995],
  hams: [1265, 1414, 547, 1256, 797, 100430, 34, 36, 1119, 1143, 380, 1078, 1175, 1510, 276, 1470],
  glutes: [946, 691, 1412, 90069, 1399, 302, 90079, 1565, 326, 1110, 90073, 1517, 100488, 954, 100426, 963, 1345, 1558, 100427, 1353],
  adductors: [1184, 100482, 38, 90081, 472, 1108, 100434, 1394, 1647],
  calves: [1133, 1061, 1662, 760, 1403, 138, 1208, 243, 1182],
  lats: ['Подтягивания', 357, 488, 84, 160, 1655, 1438, 1053, 815, 1439, 35, 85, 499, 1190, 1343, 18, 100728, 1001, 1560],
  chest: [1371, 90091, 348, 222, 566, 227, 203, 1251, 209, 984, 813, 345, 1107, 1372, 73, 100423, 100425, 1068],
  shoulders: [761, 671, 244, 994, 291, 628, 25, 664, 30, 1146, 1201, 298, 39, 747, 1395, 100446, 1609, 1192, 1651, 314],
  biceps: [224, 310, 1127, 181, 221, 160, 1719, 1094, 100509, 762, 1198, 878, 183, 1098, 1099, 357],
  triceps: [567, 70, 1487, 828, 1248, 1117, 447, 782, 210, 226, 751, 236, 984, 750],
  traps: [245, 846, 387, 1395, 1609, 1024, 621],
  lowerback: [1560, 1093, 1250, 100352, 100365, 852, 333, 100366, 36],
  forearm: [639, 638, 269, 652, 651, 920],
  abs: [189, 544, 7, 593, 979, 668, 619, 192, 1101, 320, 3, 917, 1118, 1687, 100396, 483, 1019, 182, 956, 1281, 650, 693],
};
/** Растяжка, раскатка, рывки и прыжки лежат в тех же разделах, но в силовую программу сами не предлагаются. */
const NOT_STRENGTH = /круговые вращения|вращение плечами|скольжение рук|покачивани|баланс|рок-бэк|пассивн|втягивание|махи ногой поперек|растяж|раскатк|стретч|мобилиз|ротаци|касанием носков|наклон сидя|наклон стоя|шпагат|поза |выкрут|рывок|взятие|толчок|толкание|швунг|трастер|девил|турецк|атласа|покрышк|йок|боевые|пого|уолл-бол|лазание|конькобеж|книга»|активный вис|махи прямой|высоким подниманием|гало |медвежья/;
/** Новичку такое рано: в список попадает, но в конец. */
const HARD = /пистолет|уголок|«угол»|планш|стойк[аеи] на|в стойке|выход силой|на одной руке|левер|флаг|лучник|хлопком|взрывн|нордическ|подтягивания (широким|с отяг|на полот|за голову|обратн)|отягощением|глют-хэм|копенгаген|зерхера|над головой \(|со штангой над головой|дефицит|бэк|ренегат|арабеск|казачьи|драгон|складка|«дворники»|негативн/;

const keyOf = (e: Exercise) => e.catalogId ?? e.name;
let last: { all: Exercise[]; id: string; key: string; list: Exercise[] } | null = null;
/** Подходящие упражнения на мышцу (или стиль), от самых популярных. */
export function offers(all: Exercise[], id: string, a: Answers): Exercise[] {
  const key = [a.where, a.level, a.kit].join();
  if (last?.all === all && last.id === id && last.key === key) return last.list;
  const home = a.where !== 'gym', order = new Map<number | string, number>(), style = id in STYLE;
  for (const k of [...(home ? HOME[id] ?? [] : []), ...(POPULAR[id] ?? [])]) if (!order.has(k)) order.set(k, order.size);
  const soft = !home || a.kit.includes('mat') || a.kit.includes('mattress');
  const list = all.flatMap((e) => {
    const at = order.get(keyOf(e)), own = e.groups[0] === id || (iconGroup(e.groups) === id && !['yoga', 'pilates', 'stretch', 'martial', 'dance', 'games', 'endurance', 'athletics', 'cardio', 'plyo', 'mobility'].includes(e.groups[0]));
    if ((at === undefined && !own) || (e.catalogId !== undefined && e.catalogId in TWINS && !e.custom) || lacks(e, a).length) return [];
    const n = e.name.toLowerCase().replace(/ё/g, 'е');
    if (!style && id !== 'neck' && at === undefined && (!isStrength(e) || NOT_STRENGTH.test(n))) return [];
    // Сначала популярные по порядку, затем свои, классика и вариации. Лежать не на чем — упражнения на полу ниже.
    let score = at ?? (e.custom ? 100 : (e.catalogId ?? 0) < 880 ? 200 : 300);
    if (!e.custom && !known(e)) score += 500;
    if (a.level === 'novice' && !style && HARD.test(n)) score += 60;
    if (!soft && (e.equipment === 'Коврик' || /лежа|мостик|скручив|супермен/.test(n))) score += 15;
    if (instead(e, a)) score += 4;
    return [{ e, score }];
  }).sort((x, y) => x.score - y.score || x.e.name.localeCompare(y.e.name, 'ru')).map((x) => x.e);
  last = { all, id, key, list };
  return list;
}

// ── Сколько и как ──

export { some };
const REST: Record<string, number> = { mass: 1.5, power: 2.5, endure: 1, slim: 1, keep: 1.25 };
/** Минут на одно упражнение: подход, отдых и минута на то, чтобы подойти к снаряду. */
const each = (a: Answers) => (styled(a.goal) ? (a.goal === 'pilates' ? 3 : 2) : a.sets * (0.7 + REST[a.goal ?? 'mass']) + 1);
const WARM = 7;
/** Упражнений на одну мышцу за тренировку, если задано время. */
export function perOf(a: Answers): number {
  if (!a.minutes || styled(a.goal)) return a.per;
  const most = Math.max(1, ...splitDays(a).map((d) => d.muscles.length));
  return Math.min(4, Math.max(1, Math.floor((a.minutes - WARM) / each(a) / most + 0.15)));
}
/** Сколько упражнений на эту мышцу за одну тренировку: с акцентом — на одно больше. */
export const needOf = (a: Answers, id: string) => (styled(a.goal) ? a.per : perOf(a) + (a.accent.includes(id) ? 1 : 0));
export const minutesOfDay = (a: Answers, count: number) => Math.round(((styled(a.goal) ? 3 : WARM) + count * each(a)) / 5) * 5;
/** Самая длинная тренировка: сколько в ней упражнений. */
export const longest = (a: Answers) => Math.max(...splitDays(a).map((d) => d.muscles.reduce((n, m) => n + needOf(a, m), 0)));
/** Не укладывается во время — на сколько дней разделить, чтобы уложиться. */
export function splitToFit(a: Answers): number | undefined {
  if (!a.minutes || minutesOfDay(a, longest(a)) <= a.minutes + 5) return undefined;
  return [2, 3, 4, 5].find((days) => days > a.days && days <= asked(a).length && minutesOfDay(a, longest({ ...a, days })) <= a.minutes! + 5);
}
/** Больше разных тренировок не делаем: до некоторых очередь не дойдёт месяцами. */
export const MOST = 5;

export interface SplitDay { name: string; muscles: string[] }
const T: Record<number, [string, string[]][]> = {
  1: [['Всё тело', MUSCLES.map((m) => m.id)]],
  2: [['Верх', ['lats', 'chest', 'shoulders', 'biceps', 'triceps', 'traps', 'forearm', 'neck']], ['Низ и пресс', ['quads', 'hams', 'glutes', 'adductors', 'calves', 'lowerback', 'abs']]],
  3: [['Грудь, плечи и трицепс', ['chest', 'shoulders', 'triceps', 'neck']], ['Спина и бицепс', ['lats', 'traps', 'lowerback', 'biceps', 'forearm']], ['Ноги и пресс', ['quads', 'hams', 'glutes', 'adductors', 'calves', 'abs']]],
  4: [['Грудь и трицепс', ['chest', 'triceps']], ['Спина и бицепс', ['lats', 'lowerback', 'biceps', 'forearm']], ['Ноги', ['quads', 'hams', 'glutes', 'adductors', 'calves']], ['Плечи и пресс', ['shoulders', 'traps', 'neck', 'abs']]],
  5: [['Грудь', ['chest']], ['Спина', ['lats', 'lowerback', 'traps']], ['Ноги', ['quads', 'hams', 'glutes', 'adductors', 'calves']], ['Плечи и пресс', ['shoulders', 'neck', 'abs']], ['Руки', ['biceps', 'triceps', 'forearm']]],
};
const title = (ids: string[]) => { const n = ids.map((x, i) => (i ? muscleName(x).toLowerCase() : muscleName(x))); return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} и ${n.at(-1)}`; };
/** Мышцы по дням. Дней столько, сколько просили, если хватает мышц. */
export function splitDays(a: Answers): SplitDay[] {
  const ids = asked(a);
  if (styled(a.goal) || ids.length === 0) return [{ name: muscleName(ids[0] ?? ''), muscles: ids }];
  const n = Math.min(a.days, ids.length);
  if (n === 1 && (a.part === 'top' || a.part === 'low')) return [{ name: a.part === 'top' ? 'Верх тела' : 'Низ тела', muscles: ids }];
  let days = T[n > 5 ? 5 : n].map(([name, m]) => ({ name, muscles: ids.filter((x) => m.includes(x)), full: m })).filter((d) => d.muscles.length);
  while (days.length < n) { // набор мышц неполный — делим самый большой день
    const big = days.reduce((x, y) => (y.muscles.length > x.muscles.length ? y : x)), half = Math.ceil(big.muscles.length / 2);
    days = days.flatMap((d) => (d === big ? [{ ...d, muscles: d.muscles.slice(0, half) }, { ...d, muscles: d.muscles.slice(half) }] : [d]));
  }
  // Готовое название — только если в дне все мышцы, о которых оно говорит.
  return days.map(({ name, muscles, full }) => ({ muscles, name: MUSCLES.filter((m) => m.main && full.includes(m.id)).every((m) => muscles.includes(m.id)) ? name : muscles.length > 3 ? (muscles.every((x) => MUSCLES.find((m) => m.id === x)!.low) ? 'Ноги' : 'Свой набор') : title(muscles) }));
}

const SIDES = /одной ног|одной рук|одну рук|на носок|болгарск|сплит|выпад|реверанс|зашаг|птица-собака|мертвый жук|поочеред|попеременн|отведение (прямой )?ног|приведение|ракушк|«ослик» на чет|гидрант|боковая планка|концентрированные|концентрированный подъем гантели|скалолаз/;
const BIG = /жим(?! ладон)|присед|тяга(?! к лицу)|станов|румын|выпад|хип-траст/;
/** Подходы и повторения для упражнения под цель. */
export function planOf(e: Exercise, a: Answers): string {
  const n = e.name.toLowerCase().replace(/ё/g, 'е'), g = a.goal ?? 'mass', sets = some(a.sets, 'подход', 'подхода', 'подходов'), side = SIDES.test(n) ? ' на каждую сторону' : '';
  const held = trackOf(e) === 'time'; // план — в том же, чем упражнение записывают
  if (g === 'yoga') return held ? '30–60 секунд, дышите ровно' : '8–10 повторений, дышите ровно';
  if (g === 'pilates') return held ? '30–45 секунд медленно' : '8–10 повторений медленно';
  if (g === 'stretch') return held ? '2 подхода по 30–45 секунд' : '2 подхода по 10–12 повторений';
  const how = instead(e, a), tail = how ? `, ${how}` : '';
  if (e.groups[0] === 'neck' && held) return `${sets} по 15–20 секунд без рывков`;
  if (e.groups[0] === 'neck') return `${sets} по 10–15 повторений без рывков`;
  if (held) return `${sets} по ${a.level === 'novice' ? '20–30' : '30–60'} секунд${side}`;
  if (a.reps) return `${sets} по ${some(a.reps, 'повторению', 'повторения', 'повторений')}${side}${tail}`;
  if (/подтягивания(?! коленей)|отжимания/.test(n) && !/гравитрон|австрал/.test(n)) return `${sets}, оставляя 1–2 повторения в запасе`;
  const own = !needs(e).some((x) => ['dumbbells', 'barbell', 'kettlebell', 'scott', 'smith', 'legpress', 'hack', 'legext', 'legcurl', 'thigh', 'glute', 'calf', 'cable', 'hammer', 'peck', 'tbar', 'gravitron', 'other', 'gym', 'band', 'tube', 'mini', 'cuffs'].includes(x[0])) || /бутылк/.test(how);
  const small = !BIG.test(n.replace(/французский жим/g, '')), reps = /calves|abs|forearm/.test(e.groups[0]) || own ? (g === 'power' ? '10–15' : '15–20') : g === 'endure' ? '15–20' : g === 'power' ? (small ? '8–10' : '4–6') : g === 'slim' ? (small ? '15–20' : '12–15') : g === 'keep' ? (small ? '12–15' : '10–12') : small ? '10–12' : '8–10';
  return `${sets} по ${reps} повторений${side}${tail}`;
}

export interface Ready { name: string; days: { name: string; items: { e: Exercise; plan: string; muscle: string }[] }[] }
/**
 * Ответы → дни программы. Отметили больше, чем нужно за раз, — тренировок станет несколько, и упражнения в них чередуются:
 * просили одно на квадрицепс, выбрали три — будет три тренировки, в каждой своё.
 */
export function assemble(all: Exercise[], a: Answers): Ready {
  const by = new Map(all.map((e) => [e.id, e])), days: Ready['days'] = [];
  const base = splitDays(a).map((d) => {
    const picked = d.muscles.map((m) => ({ m, need: needOf(a, m), list: (a.picks[m] ?? []).flatMap((i) => by.get(i) ?? []) })).filter((x) => x.list.length);
    return { ...d, picked, count: Math.max(0, ...picked.map((x) => Math.ceil(x.list.length / x.need))) };
  });
  for (let v = 0; v < MOST; v++) for (const d of base) {
    if (v >= d.count) continue;
    const used = new Set<number>(), items = d.picked.flatMap(({ m, need, list }) => Array.from({ length: Math.min(need, list.length) }, (_, j) => list[(v * need + j) % list.length]).filter((e) => !used.has(e.id) && used.add(e.id)).map((e) => ({ e, muscle: m, plan: planOf(e, a) })));
    days.push({ name: d.count > 1 ? `${base.length > 1 ? d.name : 'Тренировка'} ${v + 1}` : d.name, items });
  }
  const where = a.where === 'home' ? ' дома' : a.where === 'street' ? ' на улице' : '';
  const what = styled(a.goal) ? muscleName(a.goal!) : base.length > 1 ? `Сплит на ${some(base.length, 'день', 'дня', 'дней')}` : base[0]?.name || 'Моя программа';
  return { name: what + where, days };
}

/** Отметить за человека самые популярные: столько, сколько нужно за одну тренировку. Уже отмеченное не трогаем. */
export function autoPick(all: Exercise[], a: Answers, only?: string): Answers['picks'] {
  const picks = { ...a.picks };
  for (const m of only ? [only] : asked(a)) {
    if (picks[m]?.length) continue;
    const taken = new Set(Object.values(picks).flat());
    picks[m] = offers(all, m, a).filter((e) => !taken.has(e.id)).slice(0, needOf(a, m)).map((e) => e.id);
  }
  return picks;
}

const NOTE: Record<string, string> = {
  mass: 'Разминка 5–10 минут. Отдых между подходами 1,5–2 минуты. Когда все подходы идут по верхней границе повторений, добавьте вес.',
  power: 'Разминка 5–10 минут и 2–3 лёгких подхода перед первым упражнением. Отдых между подходами 2–3 минуты.',
  endure: 'Разминка 5–10 минут. Отдых между подходами 45–60 секунд. Вес берите такой, чтобы до конца подхода держать ровный темп.',
  slim: 'Разминка 5–10 минут. Отдых между подходами около минуты.',
  keep: 'Разминка 5 минут. Отдых между подходами 1–1,5 минуты. Заканчивайте подход, когда остаётся 2–3 повторения в запасе.',
  yoga: 'Двигайтесь медленно, дышите носом. Боли быть не должно.', pilates: 'Выдох на усилии, живот подтянут, движения медленные.', stretch: 'Тянитесь на тёплые мышцы, до лёгкого натяжения, без боли и рывков.',
};
/** Сохранить как обычную программу. Возвращает её номер. */
export function saveReady(r: Ready, name: string, a: Answers) {
  const plan: Plan = { id: '', name, where: '', about: '', days: r.days.map((d) => ({ name: d.name, note: NOTE[a.goal ?? 'mass'], items: d.items.map((x) => [x.e.id, x.plan]) })) };
  const by = new Map(r.days.flatMap((d) => d.items).map((x) => [x.e.id, x.e]));
  return addPlan(plan, (id) => by.get(id as number));
}
