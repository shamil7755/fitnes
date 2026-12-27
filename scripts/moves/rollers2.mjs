// Раскатка на ролике и мяче, растяжка с резиной.
import { V, tempo } from './lib/kit.mjs';
import { F, backRoll, ballSeat, groinRoll, proneRoll, reachLeg, seatRoll, shinRoll, sideRoll } from './lib/rollers2.mjs';

const SIDES = ['r', 'l'];

export const moves = {
  // Сидя, руки сзади, таз на весу: прямые ноги едут по валику от ягодиц почти до коленей
  'n1526': (fig, log) => seatRoll(fig, log, { off: [-0.36, 0.07], near: 0.105, reach: 0.505, legs: (b) => SIDES.map((s) => reachLeg(b, s, { lift: -2, side: 0.015 })), levels: { hamstring: 1, gluteus_maximus: 0.35, triceps: 0.25 } }),

  // Сидя на валике обеими ягодицами, стопы на полу, руки сзади
  'n1530': (fig, log) => {
    const foot = { x: 0.13, z: 0.9, yaw: 7, y: F, pole: V(-0.06, 1, 0.5) };
    return seatRoll(fig, log, { off: [-0.12, 0.05], near: -0.055, hip: 0.255, legs: (b) => b.steps(foot), levels: { gluteus_maximus: 1, gluteus_medius: 0.6, piriformis: 0.6, triceps: 0.2 }, mat: [0.42, 1.5] });
  },

  // Сидя на мяче правой ягодицей, стопы на полу, руки сзади: на болезненной точке — задержка
  'n1590': (fig, log) => ballSeat(fig, log, {
    feet: { r: { x: 0.12, z: 0.47, yaw: 8, y: F, pole: V(-0.08, 1, 0.5) }, l: { x: 0.14, z: 0.45, yaw: 8, y: F, pole: V(0.08, 1, 0.5) } },
    rhythm: tempo([{ id: 'top', dur: 1.8 }, { id: 'down', dur: 2.4 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 2.4 }]),
    levels: { 'gluteus_maximus@r': 1, 'gluteus_medius@r': 0.6, 'piriformis@r': 1, 'deep_hip_rotators@r': 0.7 },
  }),

  // Лёжа спиной на гладком чёрном валике, ладони держат голову, таз на весу
  'n1254': (fig, log) => backRoll(fig, log, { foot: { x: 0.13, z: 0.86, yaw: 7, y: F, pole: V(-0.1, 1, 0.5) }, roll: { kind: 'foamroll', r: 0.075, length: 0.45, smooth: true }, levels: { latissimus_dorsi: 1, trapezius_middle: 1, trapezius_lower: 1, rhomboids: 0.8, teres_major: 0.6, gluteus_maximus: 0.3 } }),

  // Лицом вниз на предплечьях: прямое тело едет по валику передней стороной бёдер
  'n1529': (fig, log) => proneRoll(fig, log, { levels: { quadriceps: 1, abs: 0.3, front_deltoids: 0.2 } }),

  // На боку на предплечье: наружная сторона бедра едет по валику от тазобедренного сустава почти до колена
  'n1528': (fig, log) => sideRoll(fig, log, { levels: { 'iliotibial_tract@r': 1, 'tensor_fasciae_latae@r': 0.8, 'vastus_lateralis@r': 0.8, 'gluteus_maximus@r': 0.5 } }),

  // Ладони на полу, голени на валике: колени едут вперёд и назад
  'n1527': (fig, log) => shinRoll(fig, log, { levels: { tibialis_anterior: 1, extensor_digitorum_longus: 0.8, fibularis_longus: 0.4 } }),

  // Лицом вниз на предплечьях, бедро отведено: тело едет вбок, валик лежит вдоль тела под внутренней стороной бедра
  'n1531': (fig, log) => groinRoll(fig, log, { levels: { 'abductors@r': 1 } }),
};
