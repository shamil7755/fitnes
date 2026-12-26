// Вращение плеча: локоть прижат к боку и согнут под прямым углом, предплечье ходит как дверь на петлях. Рукоять тянет трос от стойки сбоку (src/body/gear/rotators.ts).
import { V, lerp, rad, round } from './kit.mjs';
import { cm } from './body.mjs';
import { elbowOnly, square } from './base.mjs';
import { cycle } from './cycle.mjs';
import { KNURL } from './elbow.mjs';

const LINE = 0.062, WHEEL = 0.045, OFF = 0.009, HOOK = 0.262; // те же размеры, что в cable.ts и cablecurls.ts

/**
 * Повтор правой рукой. from и to — куда смотрит предплечье внизу и наверху, °: 0 — вперёд, плюс — наружу, минус — к животу. u — направление плеча.
 * side — где стойка: 1 — слева, −1 — справа; far — как далеко её передняя труба, ahead — на сколько ролик впереди локтя.
 */
export function turnOut(b, log, { from, to, u, side, far, ahead, rhythm, levels, gear = [], body }) {
  const axis = V(0, -1, 0), way = (k) => { const a = rad(lerp(from, to, k)); return { u, m: square(u, V(-Math.sin(a), 0, Math.cos(a))), bend: 90, twist: 0, axis, wrist: 0 }; };
  b.aim('r', way(0));
  for (let i = 0; i < 3; i++) elbowOnly(b, 'r', { ...way(0), iters: 150 });
  const say = (k) => { const h = b.hand('r'); log(`${k ? 'конец' : 'начало'}: рукоять ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ${b.text()}`); };
  const E = b.hand('r').elbow.clone();
  let worst = 0, drift = 0;
  say(0);
  for (let i = 1; i <= 12; i++) elbowOnly(b, 'r', way(i / 12));
  say(1);
  const y = b.hand('r').hold.y, wheel = V(side * (far - LINE - WHEEL), round(y, 100), round(E.z + ahead)), ends = [];
  const res = cycle(b, log, {
    rhythm, levels, grips: 'r', gear: () => [],
    pose: (k) => {
      body?.(k);
      const { error } = elbowOnly(b, 'r', way(k)), h = b.hand('r'), d = wheel.clone().sub(h.hold);
      worst = Math.max(worst, error); drift = Math.max(drift, h.elbow.distanceTo(E));
      d.addScaledVector(h.dir, -d.dot(h.dir)).normalize();
      ends.push(h.hold.clone().addScaledVector(h.dir, OFF).addScaledVector(d, HOOK).distanceTo(wheel));
    },
  });
  log(`ошибка подбора до ${worst.toFixed(1)}, локоть сдвигается до ${cm(drift)} см, трос от ${cm(Math.min(...ends))} до ${cm(Math.max(...ends))} см`);
  res.extra.gear = [{ kind: 'sidecable', side, far, z: wheel.z, pulley: wheel.y, r: KNURL, rope: round(Math.sqrt(Math.min(...ends) ** 2 - WHEEL ** 2)) }, ...gear];
  return res;
}
