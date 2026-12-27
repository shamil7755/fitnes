// Тренажёры для ног: варианты гакк-приседаний и жима ногами, жим лёжа, жим в машине Смита, становая тяга в рычажном тренажёре, сгибания и разгибания голени.
import { round, tempo } from './lib/kit.mjs';
import { Body } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { corner } from './lib/hinge-bar.mjs';
import { breath } from './lib/yoga-floor.mjs';
import { bandCurl, legsCrossed, partnerCurl, standingCurl } from './lib/legmach-curls.mjs';
import { leverLift } from './lib/legmach-lever.mjs';
import { lyingSled, smithPress } from './lib/legmach-lying.mjs';
import { hackSquat, legPress } from './lib/legmach-sled.mjs';

/** Жим: начинается внизу, с согнутых ног. */
const PUSH = [{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 2.1 }];
const HAMS = { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.35, 'gastrocnemius_lateral@r': 0.35 };
const LEGS = { quadriceps: 1, gluteus_maximus: 0.55, adductor_magnus: 0.4, hamstring: 0.25, soleus: 0.25 };

export const moves = {
  // Каретка останавливается внизу на полторы секунды, вес не лежит на упорах
  'n1313': (fig, log) => hackSquat(fig, log, {
    x: 0.155, yaw: 12, bend: [101, 10], levels: LEGS,
    rhythm: tempo([{ id: 'touch', dur: 1.6 }, { id: 'up', dur: 1.3 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 2.1 }]),
  }),

  // Стопы почти рядом: между ними около 8 см
  'n477': (fig, log) => hackSquat(fig, log, { x: 0.065, yaw: 9, knees: 13, bend: [97, 10], levels: { ...LEGS, gluteus_maximus: 0.45 }, rhythm: tempo(PUSH) }),

  // Стопы параллельно, между ними поместилась бы третья; внизу — без паузы
  'n975': (fig, log) => legPress(fig, log, { x: 0.092, yaw: 0, knees: 12, levels: LEGS, rhythm: tempo([{ id: 'up', dur: 1.4 }, { id: 'top', dur: 0.35 }, { id: 'down', dur: 2.0 }]) }),

  // Пятки почти рядом, носки врозь
  'n478': (fig, log) => legPress(fig, log, { x: 0.064, yaw: 22, knees: 22, levels: LEGS, rhythm: tempo(PUSH) }),

  // Работает правая нога, левая стоит на полу рядом с тренажёром
  'n1677': (fig, log) => legPress(fig, log, {
    x: 0.095, yaw: 8, one: { x: 0.2, z: 0.395, yaw: 16, seat: [0.12, 30] }, plates: [20], rhythm: tempo(PUSH),
    levels: { 'quadriceps@r': 1, 'gluteus_maximus@r': 0.6, 'adductor_magnus@r': 0.4, 'hamstring@r': 0.3, 'soleus@r': 0.25 },
  }),

  // Лёжа под грифом: он лежит под сводом стоп и ходит отвесно над тазом
  'n713': (fig, log) => smithPress(fig, log, { x: 0.13, yaw: 12, bend: [98, 11], tip: [25, 6], over: 0.03, spine: [4, 4, 3, 1, 0], plates: [20], levels: LEGS, rhythm: tempo([{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 0.7 }, { id: 'down', dur: 2.1 }]) }),

  // Платформа стоит, отъезжает каретка с человеком; вдали от платформы — пауза в секунду
  'n454': (fig, log) => lyingSled(fig, log, { x: 0.15, yaw: 12, bend: [95, 10], levels: LEGS, rhythm: tempo([{ id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4 }, { id: 'top', dur: 1.0 }, { id: 'down', dur: 2.1 }]) }),

  // Рычаги по бокам, их ось позади: руки держат нижнюю пару рукоятей
  'n420': (fig, log) => {
    const r = 0.0165, b = new Body(fig, { ...gripFor(fig, r, 14, log), slant: 14 }), top = 0.05, half = 0.32, arm = 1.2, drop = 0.1;
    return leverLift(b, log, {
      feet: { x: 0.125, z: 0, y: top, yaw: 10 }, half, axle: [0.7, 0.04], arm, drop, from: top + 0.31,
      path: (low) => { const knee = corner(low, 40, 4, 1.2), lean = corner(46, 45, 0, 1.4); return (s) => ({ knee: knee(s), lean: lean(s) }); },
      over: [0.004, -0.006], share: 0.9, spine: [0, 0, 0, 0, 0], neck: [[-9, -1], [-9, 0], [-9, 0]], girdle: [[6, 0], [2, 1]],
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.65 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.0 }]),
      levels: { quadriceps: 1, gluteus_maximus: 1, hamstring: 0.6, lower_back: 0.5, trapezius: 0.45, forearm: 0.35, adductor_magnus: 0.35 },
      gear: ({ axle, from, mid }) => [{ kind: 'leverdead', top, z: round(mid), axle, arm, drop, half, r, from, plates: [20, 20] }],
    });
  },

  // Корпус почти отвесный, живот у подушки; наверху — пауза в секунду
  'n974': (fig, log) => standingCurl(fig, log, { z: 0.27, lean: 9, hand: [0.22, 0.27, 0.34, 55], levels: HAMS, rhythm: tempo([{ id: 'top', dur: 1.0 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.35 }]) }),

  // Петля за голенями тянет стопы вперёд к стойке у пола, руки держат скамью за бока
  'n624': (fig, log) => bandCurl(fig, log, { bend: [7, 98], foot: [4, 10], thigh: 3, spine: [1, 1, 1, 0, 0], anchor: [0.1, 1.5], levels: { hamstring: 1, gastrocnemius_medial: 0.35, gastrocnemius_lateral: 0.35 }, rhythm: tempo([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 2.0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.35 }]) }),

  // Рука партнёра лежит на пятке и давит навстречу всё движение; левая нога лежит прямо
  'n562': (fig, log) => partnerCurl(fig, log, { end: 104, levels: HAMS, rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }]) }),

  // Голени скрещены: правая давит вперёд, левая её не пускает, поэтому колено не двигается
  'n1630': (fig, log) => legsCrossed(fig, log, {
    spine: [1, 1, 1, 0, 0], breathe: (t) => breath(t, 4), rhythm: tempo([{ id: 'hold', dur: 4 }, { id: 'down', dur: 1.6 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 1.6 }]),
    levels: { 'rectus_femoris@r': 1, 'vastus_lateralis@r': 1, 'vastus_medialis@r': 1, 'vastus_intermedius@r': 1, 'hamstring@l': 0.45 },
  }),
};
