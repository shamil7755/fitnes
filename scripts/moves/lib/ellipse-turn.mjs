// Круговое движение на кардиотренажёре: левая сторона повторяет правую через пол-оборота, поэтому считается только правая.
import { V, deg, rad, round } from './kit.mjs';
import { cycle } from './cycle.mjs';

/**
 * Оборот из count кадров (чётное число), повторённый turns раз; from — фаза первого кадра, ° (он виден на картинке в списке). right(φ) ставит корпус и правую сторону для фазы φ (радианы) и возвращает
 * { at, tracks }: at — где рукоять в правой руке, tracks — числа для тренажёра. Корпус в фазе φ + π обязан быть зеркалом корпуса в фазе φ:
 * тогда левая рука и левая нога — точное отражение правых, взятых через пол-оборота.
 */
export function turning(b, log, { count, turns = 1, from = 0, phases, right, levels, gear }) {
  const half = count / 2, phase = (i) => rad(from + i * 360 / count), keep = () => ({ arm: { ...b.arm.r }, leg: { ...b.leg.r } });
  for (let i = -count; i < 0; i++) right(phase(i)); // разгон: подбор руки сходится к повторяющемуся кругу
  const own = Array.from({ length: count }, (_, i) => { const r = right(phase(i)); return { ...keep(), at: r?.at }; });
  const total = round(count * turns / 15);
  return cycle(b, log, {
    rhythm: { total, phases: phases(total), u: () => 1 }, levels, gear, warm: false,
    pose: (_, t) => {
      const i = Math.round(t * 15) % count, mine = own[i], far = own[(i + half) % count], { tracks } = right(phase(i));
      const put = (o) => { b.arm.r = { ...o.arm }; b.leg.r = { ...o.leg }; }; // копии: следующий кадр меняет углы лопатки прямо в них
      put(far);
      b.mirror('r');
      put(mine);
      return { at: { r: mine.at, l: V(-far.at.x, far.at.y, far.at.z) }, tracks };
    },
  });
}

/**
 * Механизм эллипса: кривошип сзади (crank: [высота, z, радиус]), спереди рычаг качается на оси pivot [высота, z] и держит шарнир на длине arm,
 * между ними шатун длиной rod. Педаль — в seat метрах от шарнира назад, её верх на lift выше оси шатуна.
 * link(φ): φ = 0 — кривошип вверху, дальше он идёт вперёд. lever — угол рычага, радианы (плюс — низ впереди), tilt — наклон педали, ° (плюс — носок выше),
 * y, z — точка на педали под голеностопом.
 */
export function linkage({ crank: [yc, zc, r], pivot: [yp, zp], arm, rod, seat, lift }) {
  return (f) => {
    const pin = [yc + r * Math.cos(f), zc + r * Math.sin(f)], dy = yp - pin[0], dz = zp - pin[1], d = Math.hypot(dy, dz);
    const t = Math.atan2(dy, dz) - Math.acos((d * d + rod * rod - arm * arm) / (2 * d * rod)), c = Math.cos(t), s = Math.sin(t);
    const joint = [pin[0] + rod * s, pin[1] + rod * c];
    return { pin, joint, tilt: deg(t), lever: Math.atan2(joint[1] - zp, yp - joint[0]), y: joint[0] - seat * s + lift * c, z: joint[1] - seat * c - lift * s };
  };
}
