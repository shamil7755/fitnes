// Картинки групп мышц — та же фигура, что на главной, снятая заранее: src/body/MusclePicture.tsx показывает, а рисует
//   node scripts/body/group-pictures.mjs [группа …]
// После любой правки ракурса, кадра или мышц картинку группы нужно нарисовать заново.

export interface GroupShot {
  /** Взгляд, градусы: az — поворот вокруг человека (0 — спереди, 90 — с его правого бока, 180 — сзади), el — насколько смотрим сверху. */
  az: number; el?: number;
  /** Кадр — квадрат со стороной size: середина — вправо от оси тела (на картинке) и по высоте, м. Рост фигуры — от −0,07 до 1,64. */
  at: [number, number]; size: number;
  /** Что выделено: части фигуры (PART_NAMES) или отдельные мышцы (MUSCLES_3D). */
  muscles: string[];
  /** Мышца внутри, снаружи её не видно: свечение на этой высоте. */
  inside?: number;
  /**
   * Вместо фигуры — картинка настоящего упражнения: его id из src/body/moves, например 'pull-up'.
   * Только в списке категорий: у упражнений без своей картинки остаётся фигура.
   */
  move?: string;
}

/** Человек целиком — у видов тренировок. */
const WHOLE = { at: [0, 0.773] as [number, number], size: 1.83 };

export const GROUP_SHOTS: Record<string, GroupShot> = {
  /** «Все упражнения» и группы, у которых мышцы не указаны: у них один и тот же файл. */
  all: { az: 22, ...WHOLE, muscles: [] },

  neck: { az: 30, el: -6, at: [0, 1.44], size: 0.5, muscles: ['neck'] },
  shoulders: { az: 22, at: [0, 1.33], size: 0.7, muscles: ['front_deltoids', 'back_deltoids'] },
  biceps: { az: 25, at: [-0.1, 1.17], size: 0.5, muscles: ['biceps', 'brachialis'] },
  triceps: { az: 150, at: [0.1, 1.17], size: 0.5, muscles: ['triceps'] },
  forearm: { az: 25, at: [-0.12, 0.96], size: 0.54, muscles: ['forearm'] },
  chest: { az: 22, at: [0, 1.31], size: 0.72, muscles: ['chest'] },
  abs: { az: 22, at: [0, 1.06], size: 0.7, muscles: ['abs', 'obliques'] },
  traps: { az: 158, at: [0, 1.31], size: 0.72, muscles: ['trapezius'] },
  lats: { az: 158, at: [0, 1.29], size: 0.76, muscles: ['upper_back', 'teres'] },
  lowerback: { az: 158, at: [0, 1.05], size: 0.7, muscles: ['lower_back'] },
  glutes: { az: 150, at: [0, 0.86], size: 0.7, muscles: ['gluteus_maximus', 'gluteus_medius', 'gluteus_minimus'] },
  quads: { az: 22, at: [0, 0.62], size: 0.8, muscles: ['rectus_femoris', 'vastus_lateralis', 'vastus_medialis', 'vastus_intermedius'] },
  hams: { az: 158, at: [0, 0.62], size: 0.8, muscles: ['hamstring'] },
  adductors: { az: 35, at: [0, 0.66], size: 0.78, muscles: ['abductors', 'gluteus_medius', 'tensor_fasciae_latae', 'iliotibial_tract'] },
  calves: { az: 155, at: [0, 0.22], size: 0.66, muscles: ['calves', 'soleus'] },

  pelvic: { az: 22, at: [0, 0.88], size: 0.6, muscles: ['pelvic_floor'], inside: 0.8 },
  yoga: { az: 158, ...WHOLE, muscles: ['abs', 'lower_back', 'hamstring'] },
  pilates: { az: 22, ...WHOLE, muscles: ['abs', 'obliques', 'lower_back'] },
  women: { az: 150, ...WHOLE, muscles: ['gluteal', 'abductors', 'hamstring'] },
  mat: { az: 35, ...WHOLE, muscles: ['abs', 'obliques', 'gluteal'] },
  dance: { az: 35, ...WHOLE, muscles: ['quadriceps', 'calves', 'gluteal'] },
  mobility: { az: 158, ...WHOLE, muscles: ['lower_back', 'upper_back', 'hamstring'] },
  calisthenics: { az: 22, ...WHOLE, muscles: ['upper_back', 'biceps', 'chest'] },
  martial: { az: 22, ...WHOLE, muscles: ['front_deltoids', 'obliques', 'quadriceps'] },
  athletics: { az: 60, ...WHOLE, muscles: ['quadriceps', 'hamstring', 'calves'] },
  games: { az: 22, ...WHOLE, muscles: ['quadriceps', 'calves', 'abductors'] },
  endurance: { az: 35, ...WHOLE, muscles: ['upper_back', 'quadriceps', 'calves'] },
  cardio: { az: 22, ...WHOLE, muscles: [] },
  stretch: { az: 22, ...WHOLE, muscles: [] },
  plyo: { az: 22, ...WHOLE, muscles: [] },
};

/** Фигура спереди и сзади (public/pair): ширина картинки относительно высоты. */
export const PAIR_ASPECT = 0.94;
