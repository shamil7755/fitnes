// Ходьба и бег: на беговой дорожке и по улице. Шаг считает lib/gait.mjs, здесь — по чему человек идёт и с какого мгновения начинается показ.
import { RUN, WALK, gait } from './lib/gait.mjs';

/** Полотно дорожки над полом, м. */
const DECK = 0.17;
const treadmill = (marks, speed) => (loop) => [{ kind: 'treadmill', deck: DECK, loop, marks, speed }];

const WALKING = { calves: 1, soleus: 0.9, quadriceps: 0.85, hamstring: 0.7, gluteal: 0.7, tibialis_anterior: 0.4, iliacus: 0.35, psoas_major: 0.35 };
const RUNNING = { quadriceps: 1, calves: 1, soleus: 1, hamstring: 0.7, gluteal: 0.7, tibialis_anterior: 0.4, iliacus: 0.4, psoas_major: 0.4 };

/** Дорога: полоса под бегуном. */
const ROAD = { kind: 'road', length: 1.8, width: 0.86, top: 0.014 };

export const moves = {
  // первый кадр — длинный шаг: пятка впереди касается полотна, сзади нога отталкивается носком
  'treadmill-walk': (fig, log) => gait(fig, log, { ...WALK, ground: DECK, cycles: 3, from: 0, levels: WALKING, gear: treadmill(12, '5,0') }),
  // первый кадр — отрыв: дальняя нога оттолкнулась, ближняя вынесена вперёд, руки разведены навстречу
  'treadmill-run': (fig, log) => gait(fig, log, { ...RUN, ground: DECK, cycles: 3, from: 0.85, levels: RUNNING, gear: treadmill(16, '9,5') }),
  // по улице чуть быстрее, поэтому шаг длиннее
  'running': (fig, log) => gait(fig, log, { ...RUN, speed: 10 / 3.6, ground: ROAD.top, cycles: 3, from: 0.85, levels: RUNNING, gear: (loop) => [{ ...ROAD, loop, marks: 9 }] }),
};
