import { EXTRA_GROUPS } from './extra';
export interface Group {
  id: string;
  name: string;
  muscles: string[];
}

export const GROUPS: Group[] = [
  { id: 'neck', name: 'Шея', muscles: ['neck'] },
  { id: 'shoulders', name: 'Плечи', muscles: ['front_deltoids', 'back_deltoids'] },
  { id: 'biceps', name: 'Бицепс', muscles: ['biceps', 'brachialis'] },
  { id: 'triceps', name: 'Трицепс', muscles: ['triceps'] },
  { id: 'forearm', name: 'Предплечья', muscles: ['forearm'] },
  { id: 'chest', name: 'Грудь', muscles: ['chest'] },
  { id: 'abs', name: 'Пресс', muscles: ['abs', 'obliques'] },
  { id: 'traps', name: 'Трапеция', muscles: ['trapezius'] },
  { id: 'lats', name: 'Спина (широчайшие)', muscles: ['upper_back', 'teres'] },
  { id: 'lowerback', name: 'Разгибатели спины', muscles: ['lower_back'] },
  { id: 'glutes', name: 'Ягодицы', muscles: ['gluteal'] },
  { id: 'quads', name: 'Квадрицепс', muscles: ['quadriceps'] },
  { id: 'hams', name: 'Бицепс бедра', muscles: ['hamstring'] },
  { id: 'adductors', name: 'Внутренняя и внешняя поверхность бедра', muscles: ['abductors'] },
  { id: 'calves', name: 'Икры', muscles: ['calves', 'soleus'] },
  ...EXTRA_GROUPS,
  { id: 'cardio', name: 'Кардио', muscles: [] },
  { id: 'stretch', name: 'Растяжка', muscles: [] },
  { id: 'plyo', name: 'Кроссфит и прыжки', muscles: [] },
];

export const groupById = (id: string) => GROUPS.find((g) => g.id === id);
/** Короткие названия мышц: для подписей у полосок и меток, где длинные не помещаются. */
const SHORT: Record<string, string> = { lats: 'Спина', lowerback: 'Поясница', adductors: 'Приводящие' };
export const groupShort = (id: string) => SHORT[id] ?? groupById(id)?.name ?? 'Мышцы';

export const musclesOf = (groupIds: string[]) => groupIds.flatMap((g) => groupById(g)?.muscles ?? []);

/** Группа, чьей картинкой обозначено упражнение: главная, а у йоги, пилатеса, кардио — первая мышечная. */
export function iconGroup(groups: string[]) {
  const style = new Set(['yoga', 'pilates', 'women', 'stretch', 'cardio', 'plyo', 'mat', 'dance', 'mobility', 'calisthenics', 'martial', 'athletics', 'games', 'endurance']);
  const g = groups.find((x) => !style.has(x)) ?? groups[0] ?? 'all';
  return g === 'obliques' ? 'abs' : g === 'abductors' ? 'adductors' : g; // в extra.ts есть и такие, отдельных групп для них нет
}

export interface SeedExercise {
  slug: string;
  name: string;
  groups: string[];
  equipment: string;
  howTo: string;
}

export const SEED_EXERCISES: SeedExercise[] = [
  {
    slug: 'bench-press',
    name: 'Жим штанги лёжа',
    groups: ['chest', 'shoulders', 'triceps'],
    equipment: 'Штанга',
    howTo: 'Лопатки сведены, стопы в пол. Опустите гриф к низу груди и выжмите вверх, не отрывая таз.',
  },
  {
    slug: 'back-squat',
    name: 'Приседания со штангой на плечах',
    groups: ['quads', 'glutes', 'hams', 'lowerback'],
    equipment: 'Штанга',
    howTo: 'Гриф на трапециях, спина ровная. Присядьте до параллели бёдер с полом и встаньте, колени смотрят по носкам.',
  },
  {
    slug: 'deadlift',
    name: 'Становая тяга',
    groups: ['lowerback', 'glutes', 'hams', 'traps', 'lats'],
    equipment: 'Штанга',
    howTo: 'Гриф над серединой стопы. С прямой спиной поднимите штангу, разгибая ноги и таз одновременно.',
  },
  {
    slug: 'pull-up',
    name: 'Подтягивания',
    groups: ['lats', 'biceps', 'forearm'],
    equipment: 'Турник',
    howTo: 'Хват чуть шире плеч. Тянитесь грудью к перекладине, опускайтесь до прямых рук без рывков.',
  },
  {
    slug: 'overhead-press',
    name: 'Жим штанги стоя',
    groups: ['shoulders', 'triceps', 'traps'],
    equipment: 'Штанга',
    howTo: 'Пресс и ягодицы напряжены. Выжмите гриф от груди над головой, не прогибаясь в пояснице.',
  },
];

export const MEASURES = [
  { id: 'weight', name: 'Вес тела', unit: 'mass', how: 'Утром после туалета, до еды и воды, без одежды, на тех же весах на ровном твёрдом полу (не на ковре). Взвешивайтесь 3–7 раз в неделю и смотрите на среднее за неделю: вес «гуляет» на 0,5–1,5 кг из-за воды, соли и углеводов. После тренировки и тяжёлого ужина не взвешивайтесь.' },
  { id: 'fat', name: 'Процент жира', unit: 'percent', how: 'Весы с анализом состава тела сильно зависят от воды — меряйте всегда утром натощак. Точнее — калипер по 3–7 точкам или DEXA. Важна не точная цифра, а тренд одним и тем же способом.' },
  { id: 'neck', name: 'Шея', unit: 'length', how: 'Лента горизонтально чуть ниже кадыка, плечи опущены, взгляд прямо. Не втягивайте шею и не пережимайте лентой.' },
  { id: 'shoulders', name: 'Плечи (обхват)', unit: 'length', how: 'Стоя, руки свободно вдоль тела. Лента по самым выступающим точкам дельт, горизонтально, проходит через верх груди и лопатки. Не напрягайте и не расправляйте плечи нарочно.' },
  { id: 'chest', name: 'Грудь', unit: 'length', how: 'Лента по самым выступающим точкам груди (у мужчин — по соскам), под мышками, горизонтально на спине. Меряйте на спокойном выдохе, руки опущены.' },
  { id: 'biceps', name: 'Бицепс', unit: 'length', how: 'Самое широкое место плеча. Договоритесь с собой об одном способе: расслабленная рука вдоль тела или напряжённая, согнутая под 90°. Всегда одна и та же рука или обе по очереди.' },
  { id: 'forearm', name: 'Предплечье', unit: 'length', how: 'Самое широкое место ниже локтя, рука прямая, ладонь вверх, кулак расслаблен.' },
  { id: 'wrist', name: 'Запястье', unit: 'length', how: 'Сразу над косточкой запястья (ближе к локтю). Почти не меняется — по нему видно тип телосложения: у мужчин меньше 17 см — тонкая кость, больше 20 — крупная.' },
  { id: 'waist', name: 'Талия', unit: 'length', how: 'Самое узкое место между рёбрами и тазом (обычно на 2–3 см выше пупка). Стоя, живот не втягивать, меряйте на спокойном выдохе. Главный замер на похудении: талия падает раньше веса.' },
  { id: 'abdomen', name: 'Живот (по пупку)', unit: 'length', how: 'Лента горизонтально точно по пупку, на спокойном выдохе, живот не втягивать. Утром натощак — вечером цифра больше на 1–3 см.' },
  { id: 'hips', name: 'Бёдра (таз)', unit: 'length', how: 'Стопы вместе, лента по самым выступающим точкам ягодиц, строго горизонтально — проверьте в зеркале сбоку.' },
  { id: 'thigh', name: 'Бедро', unit: 'length', how: 'Стоя, вес на обеих ногах. Самое широкое место бедра, сразу под ягодичной складкой. Мышцы расслаблены.' },
  { id: 'calf', name: 'Икра', unit: 'length', how: 'Стоя, вес на обеих ногах, самое широкое место голени. Мышцы расслаблены.' },
] as const;

/** Общие правила замеров. */
export const MEASURE_RULES = [
  'Меряйте раз в 1–2 недели, в один и тот же день и время — лучше утром натощак, до тренировки.',
  'Мягкая сантиметровая лента прилегает к коже плотно, но не пережимает её. Лучше лента с фиксатором.',
  'Без одежды или в тонком белье, мышцы расслаблены, стоите прямо, дышите спокойно.',
  'Каждый замер — 2 раза; если разница больше 0,5 см, третий раз и среднее.',
  'Для симметрии меряйте одну и ту же сторону (обычно правую) или обе по очереди.',
];

export type MeasureId = (typeof MEASURES)[number]['id'];
