// Раскатка на ролике и мяче, растяжка с резиной.
import { V, tempo } from './lib/kit.mjs';
import { F, backRoll, ballSeat, groinRoll, lyingBand, proneRoll, pulledBack, reachLeg, seatRoll, shinRoll, sideRoll, stairs, toeStretch } from './lib/rollers2.mjs';
import { limberLoop } from './lib/rollers2-limber.mjs';
import { breath, hold } from './lib/stretch-pose.mjs';
import { cycle } from './lib/cycle.mjs';
import { moves as calves3 } from './calves3.mjs';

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

  // Полувыпад на одном колене: лента от низа стойки тянет голеностоп передней ноги назад, колено идёт вперёд за носок
  'n1536': (fig, log) => {
    const res = calves3['n1495'](fig, log);
    return pulledBack(fig, log, { ...res, extra: { ...res.extra, levels: { 'soleus@r': 1, 'gastrocnemius_medial@r': 0.6, 'gastrocnemius_lateral@r': 0.6, 'tibialis_anterior@r': 0.4 } } }, {});
  },

  // Лёжа на спине: прямая нога поднята, резина на стопе, на каждом выдохе нога приближается ещё немного
  'n1540': (fig, log) => {
    const M = lyingBand(fig, log, {});
    const rhythm = stairs([['hold', 2.6, 1], ['down', 1.8, 0], ['touch', 0.4, 0], ['up', 1.4, 0.45], ['rest', 1.2, 0.42], ['up', 1.3, 0.78], ['rest', 1.2, 0.75], ['up', 1.3, 1]]);
    return cycle(M.b, log, { rhythm, grips: 'rl', pose: (u, t) => M.pose(u - (t < 2.6 ? 0.03 * Math.sin((Math.PI * t) / 2.6) ** 2 : 0)), levels: { 'hamstring@r': 1, 'gastrocnemius_medial@r': 0.6, 'gastrocnemius_lateral@r': 0.6 }, gear: M.gear });
  },

  // Комплекс: три его части по кругу — «скалолаз», «лягушка», «пожарный гидрант»; ладони всё время на полу
  'n1588': (fig, log) => limberLoop(fig, log, {
    levels: { abductors: 1, iliacus: 0.9, psoas_major: 0.9, gluteus_medius: 0.8, gluteus_minimus: 0.7, gluteus_maximus: 0.5, quadriceps: 0.5, tensor_fasciae_latae: 0.5, abs: 0.35 },
    mat: { width: 1.14, length: 1.66, z: -0.53 },
    roll: { at: [0.72, 0.075, -0.68, 0.4], gear: { kind: 'foamroll', r: 0.075, length: 0.45, turn: 90 } }, ball: { at: [0.68, 0.032, -0.3, 0.5], gear: { kind: 'massball', r: 0.032 } },
  }),

  // Сидя, нога вытянута: резина охватывает верх стопы, концы тянут под пяткой назад, носок уходит от себя
  'n1225': (fig, log) => {
    const M = toeStretch(fig, log);
    return cycle(M.b, log, { rhythm: hold(1.8), grips: 'rl', pose: (u, t) => M.pose(u - 0.03 * breath(t)), levels: { 'tibialis_anterior@r': 1, 'extensor_digitorum_longus@r': 0.8, 'extensor_hallucis_longus@r': 0.8 }, gear: M.gear });
  },
};
