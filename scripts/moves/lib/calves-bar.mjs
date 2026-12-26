// Штанга на верху спины: гриф лежит на трапеции и задней части плеч, кисти держат его с боков.
import { V } from './kit.mjs';
import { along, at, cm, elbowTo, toLine } from './body.mjs';
import { OVER } from './hang.mjs';

/**
 * Положить гриф на спину и взяться за него. Корпус уже стоит как надо; работает правая рука, левая — отражение.
 * high — ось грифа выше плечевых суставов, м; half — кисть от середины; pole — куда смотрят локти; press — насколько гриф вдавлен в мышцы.
 * Возвращает [высота, z] оси грифа.
 */
export function barOnBack(b, { high = 0.045, half = 0.32, pole = V(-0.7, -1, -0.35), wrist = -16, r = 0.014, press = 0.002, protraction = -14, elevation = 4 }, log) {
  for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction, elevation });
  const part = b.patch('shelf', /^(spine|scapula|clavicle|upper_arm|neck)/), sh = () => b.joint('upper_arm_r');
  const touch = (y) => { // гриф подводится сзади, пока не ляжет на мышцы
    const P = b.surface(part);
    let z = sh().z - 0.25;
    for (let i = 0; i < 40; i++) z += (toLine(P, V(-0.24, y, z), V(0.24, y, z)).gap - r + press) * 0.9;
    return z;
  };
  let bar = V(0, sh().y + high, sh().z - 0.1), res;
  b.aimAt('r', V(-half, bar.y - 0.08, bar.z - 0.03), pole, 0); // плечо развёрнуто наружу, поэтому предплечье почти в среднем положении
  for (let i = 0; i < 8; i++) {
    const p = V(-half, bar.y, bar.z);
    res = b.reach('r', (h) => [at(h.hold, p), along(h.dir, OVER), elbowTo(h, pole, 160)], { wrist, stiff: 2, iters: 120 });
    b.mirror('r', ['arm']);
    const y = sh().y + high;
    bar = V(0, y, touch(y));
  }
  const h = b.hand('r');
  log?.(`гриф на спине: ${cm(bar.y - sh().y)} см выше плечевых суставов и на ${cm(sh().z - bar.z)} см позади, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${res.error.toFixed(1)}, ${b.text()}`);
  return bar;
}
